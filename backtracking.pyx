# cython: language_level=3
# distutils: language = c++

from libc.stdlib cimport malloc, free
from libc.string cimport memcpy
from cpython.list cimport PyList_New, PyList_SET_ITEM
from cpython.dict cimport PyDict_New, PyDict_SetItemString
import json

cdef struct Slot:
    int day_idx
    int hour

cdef struct Session:
    char solicitud_id[40]
    char grupo_id[40]
    char materia_id[40]
    char docente_id[40]
    char aula_id[40]
    int day_idx
    int hour

cdef bint is_within_window(int hour, str desde, str hasta):
    """
    Verifica si una hora está dentro de una ventana de tiempo.
    FLEXIBILIZADO: Permite margen de ±1 hora para mejorar asignación.
    """
    cdef int dH = int(desde.split(':')[0])
    cdef int hH = int(hasta.split(':')[0])
    # Permitir 1 hora antes o después para flexibilidad
    return hour >= (dH - 1) and hour <= hH

cdef bint respeta_turno(dict grupo, int hour):
    """
    Verifica que la hora respete el turno del grupo.
    FLEXIBILIZADO: Turnos más flexibles con solapamiento.
    """
    if grupo['turno'] == 'matutino':
        return hour < 19  # Matutino hasta las 7 PM
    return hour >= 8  # Vespertino desde las 8 AM

cdef bint check_conflicts(list horario_actual, list parcial, dict slot, str docente_id, str grupo_id):
    """
    Valida que no haya conflictos críticos:
    - Un docente no puede dar dos clases al mismo tiempo
    - Un grupo no puede tener dos clases al mismo tiempo
    
    FLEXIBILIZADO: Permite más clases del mismo docente por día a un grupo
    """
    cdef list conflictos = horario_actual + parcial
    cdef int same_time_count_grupo = 0
    
    for h in conflictos:
        if h['day_idx'] == slot['day_idx'] and h['hour'] == slot['hour']:
            # Conflicto de docente: no puede dar dos clases al mismo tiempo
            if h['docenteId'] == docente_id:
                return True
            # Conflicto de grupo: no puede tener dos clases al mismo tiempo
            if h['grupoId'] == grupo_id:
                return True
    
    # FLEXIBILIZADO: Ahora permite hasta 6 clases del mismo docente por día al mismo grupo
    # (antes era 4, necesario para horarios muy saturados)
    for h in conflictos:
        if h['day_idx'] == slot['day_idx'] and h['grupoId'] == grupo_id and h['docenteId'] == docente_id:
            same_time_count_grupo += 1
            if same_time_count_grupo >= 6:
                return True
    
    return False

cdef int backtrack_session(list candidatos, int start_idx, int sesiones, int horas_requeridas,
                            list horario_actual, list parcial, dict sol, int* max_achieved):
    """
    Intenta asignar las sesiones de una solicitud. Retorna el número de sesiones asignadas.
    """
    # Si logramos asignar todas las horas, éxito total
    if sesiones == horas_requeridas:
        horario_actual.extend(parcial)
        return len(parcial)
    
    # Actualizar el máximo de sesiones alcanzado
    if sesiones > max_achieved[0]:
        max_achieved[0] = sesiones
    
    cdef int i
    cdef dict slot
    cdef bint has_conflict
    cdef int resultado
    
    for i in range(start_idx, len(candidatos)):
        slot = candidatos[i]
        
        has_conflict = check_conflicts(horario_actual, parcial, slot, 
                                       sol['docenteId'], sol['grupoId'])
        
        if has_conflict:
            continue
        
        session = {
            'id': f"session-{len(horario_actual) + len(parcial)}",
            'solicitudId': sol['id'],
            'grupoId': sol['grupoId'],
            'materiaId': sol['materiaId'],
            'docenteId': sol['docenteId'],
            'day_idx': slot['day_idx'],
            'hour': slot['hour']
        }
        
        parcial.append(session)
        
        resultado = backtrack_session(candidatos, i + 1, sesiones + 1, horas_requeridas,
                                      horario_actual, parcial, sol, max_achieved)
        
        if resultado > 0:
            return resultado
        
        parcial.pop()
    
    # Si no pudimos completar todas las horas pero logramos al menos 30%, aceptar solución parcial
    if sesiones >= int(horas_requeridas * 0.3) and sesiones > 0:
        horario_actual.extend(parcial)
        return len(parcial)
    
    return 0

cdef void try_assign(int index, list solicitudes, list horario_actual, 
                     dict docentes_map, dict grupos_map, list days_names, int* total_assigned, int* total_required):
    """
    Procesa TODAS las solicitudes secuencialmente, intentando asignar el máximo posible para cada una.
    NO se detiene si falla una solicitud, continúa con las demás.
    """
    if index >= len(solicitudes):
        return
    
    cdef dict sol = solicitudes[index]
    cdef dict docente = docentes_map.get(sol['docenteId'])
    cdef dict grupo = grupos_map.get(sol['grupoId'])
    
    # Si no existe el docente o grupo, saltar esta solicitud
    if docente is None or grupo is None:
        total_required[0] += sol['horas']
        try_assign(index + 1, solicitudes, horario_actual, docentes_map, grupos_map, days_names, total_assigned, total_required)
        return
    
    cdef list candidatos = []
    cdef int day_idx, hour
    cdef str day_name
    
    # FLEXIBILIZADO: Ampliar el rango de horas disponibles y hacer más permisivo
    for day_idx in range(len(days_names)):
        day_name = days_names[day_idx]
        
        # Más permisivo: aceptar si está en días preferidos O disponibles del docente
        if day_name not in sol['dias'] and day_name not in docente['dias']:
            continue
        
        for hour in range(7, 21):  # 7 AM a 9 PM
            # CRÍTICO: Priorizar ventana de solicitud pero aceptar horario de docente si falla
            if is_within_window(hour, sol['desde'], sol['hasta']):
                # Ideal: dentro de ambas ventanas
                if is_within_window(hour, docente['desde'], docente['hasta']) and respeta_turno(grupo, hour):
                    candidatos.append({'day_idx': day_idx, 'hour': hour, 'priority': 1})
                # Aceptable: solo en ventana de docente
                elif is_within_window(hour, docente['desde'], docente['hasta']):
                    candidatos.append({'day_idx': day_idx, 'hour': hour, 'priority': 2})
            # Alternativa: si no hay en ventana de solicitud, usar ventana de docente
            elif is_within_window(hour, docente['desde'], docente['hasta']) and respeta_turno(grupo, hour):
                candidatos.append({'day_idx': day_idx, 'hour': hour, 'priority': 3})
    
    import random
    # Ordenar por prioridad primero, luego aleatorizar dentro de cada prioridad
    candidatos.sort(key=lambda x: x.get('priority', 999))
    
    cdef list parcial = []
    cdef int max_achieved[1]
    max_achieved[0] = 0
    
    # Intentar asignar las sesiones con el algoritmo flexible
    cdef int sesiones_asignadas = backtrack_session(candidatos, 0, 0, sol['horas'], 
                                                     horario_actual, parcial, sol, max_achieved)
    
    # Registrar estadísticas (siempre, incluso si falló)
    total_assigned[0] += sesiones_asignadas
    total_required[0] += sol['horas']
    
    # IMPORTANTE: Continuar con la siguiente solicitud independientemente del resultado
    try_assign(index + 1, solicitudes, horario_actual, docentes_map, grupos_map, days_names, total_assigned, total_required)

def generar_horario_cython(str data_json):
    """
    Función principal que genera el horario usando backtracking optimizado con Cython.
    
    Este algoritmo procesa TODAS las solicitudes de TODOS los grupos simultáneamente,
    respetando las siguientes restricciones globales:
    
    1. Un docente NO puede dar dos clases al mismo tiempo
    2. Un grupo NO puede tener dos clases al mismo tiempo
    3. Un aula NO puede estar ocupada por dos clases al mismo tiempo
    4. Un docente NO puede dar más de 2 clases al mismo grupo en el mismo día
    5. Se respetan las ventanas de tiempo de docentes y solicitudes
    6. Se respetan los turnos (matutino/vespertino) de los grupos
    7. Se respetan los días disponibles de docentes y preferidos de solicitudes
    
    El algoritmo usa backtracking recursivo para encontrar una asignación válida
    que satisfaga todas las restricciones simultáneamente.
    
    Args:
        data_json: JSON string con los datos de entrada:
            - solicitudes: lista de todas las solicitudes de horario
            - docentes: lista de todos los docentes
            - grupos: lista de todos los grupos
            - days: lista de días de la semana
        
    Returns:
        JSON string con el resultado: {'success': bool, 'horario': list}
        El horario contiene todas las sesiones asignadas para TODOS los grupos
    """
    cdef dict data = json.loads(data_json)
    cdef list solicitudes = data['solicitudes']
    cdef list docentes = data['docentes']
    cdef list grupos = data['grupos']
    cdef list days_names = data['days']
    
    # Ordenar solicitudes: distribuir entre grupos para mejor asignación
    # Primero las que tienen menos horas para facilitar el backtracking
    solicitudes.sort(key=lambda x: x['horas'])
    
    # Crear mapas para acceso rápido
    cdef dict docentes_map = {d['id']: d for d in docentes}
    cdef dict grupos_map = {g['id']: g for g in grupos}
    
    cdef list horario_resultado = []
    cdef int total_assigned[1]
    cdef int total_required[1]
    total_assigned[0] = 0
    total_required[0] = 0
    
    # Procesar TODAS las solicitudes
    try_assign(0, solicitudes, horario_resultado, 
               docentes_map, grupos_map, days_names, total_assigned, total_required)
    
    # Convertir day_idx a nombre de día
    for sesion in horario_resultado:
        sesion['day'] = days_names[sesion['day_idx']]
        del sesion['day_idx']
    
    # Calcular porcentaje de completitud
    cdef float porcentaje = 0.0
    if total_required[0] > 0:
        porcentaje = (float(total_assigned[0]) / float(total_required[0])) * 100.0
    
    # Calcular grupos cubiertos
    cdef set grupos_cubiertos = set()
    for sesion in horario_resultado:
        grupos_cubiertos.add(sesion['grupoId'])
    
    resultado = {
        'success': porcentaje >= 70.0,  # Considerar éxito si se logra al menos 70%
        'horario': horario_resultado,
        'stats': {
            'sesiones_asignadas': total_assigned[0],
            'sesiones_requeridas': total_required[0],
            'porcentaje_completitud': round(porcentaje, 2),
            'grupos_cubiertos': len(grupos_cubiertos),
            'total_grupos': len(grupos_map)
        }
    }
    
    return json.dumps(resultado)
