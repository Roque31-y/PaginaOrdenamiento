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
    cdef int dH = int(desde.split(':')[0])
    cdef int hH = int(hasta.split(':')[0])
    return hour >= dH and hour < hH

cdef bint respeta_turno(dict grupo, int hour):
    if grupo['turno'] == 'matutino':
        return hour < 15
    return hour >= 12

cdef bint check_conflicts(list horario_actual, list parcial, dict slot, str docente_id, str grupo_id, str aula_id):
    """
    Valida que no haya conflictos:
    - Un docente no puede dar dos clases al mismo tiempo
    - Un grupo no puede tener dos clases al mismo tiempo
    - Un aula no puede estar ocupada por dos clases al mismo tiempo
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
            # Conflicto de aula: no puede estar ocupada al mismo tiempo
            if h['aulaId'] == aula_id:
                return True
    
    # Validar que un grupo no tenga más de una clase del mismo docente en el mismo día
    # (evita que un profesor dé más de 2 clases seguidas al mismo grupo)
    for h in conflictos:
        if h['day_idx'] == slot['day_idx'] and h['grupoId'] == grupo_id and h['docenteId'] == docente_id:
            same_time_count_grupo += 1
            if same_time_count_grupo >= 2:  # Máximo 2 clases por día del mismo docente al mismo grupo
                return True
    
    return False

cdef bint backtrack_session(list candidatos, int start_idx, int sesiones, int horas_requeridas,
                            list horario_actual, list parcial, dict sol, int* result_count):
    if sesiones == horas_requeridas:
        horario_actual.extend(parcial)
        result_count[0] = len(parcial)
        return True
    
    cdef int i
    cdef dict slot
    cdef bint has_conflict
    
    for i in range(start_idx, len(candidatos)):
        slot = candidatos[i]
        
        has_conflict = check_conflicts(horario_actual, parcial, slot, 
                                       sol['docenteId'], sol['grupoId'], sol['aulaId'])
        
        if has_conflict:
            continue
        
        session = {
            'id': f"session-{len(horario_actual) + len(parcial)}",
            'solicitudId': sol['id'],
            'grupoId': sol['grupoId'],
            'materiaId': sol['materiaId'],
            'docenteId': sol['docenteId'],
            'aulaId': sol['aulaId'],
            'day_idx': slot['day_idx'],
            'hour': slot['hour']
        }
        
        parcial.append(session)
        
        if backtrack_session(candidatos, i + 1, sesiones + 1, horas_requeridas,
                           horario_actual, parcial, sol, result_count):
            return True
        
        parcial.pop()
    
    return False

cdef bint try_assign(int index, list solicitudes, list horario_actual, 
                     dict docentes_map, dict grupos_map, list days_names):
    if index >= len(solicitudes):
        return True
    
    cdef dict sol = solicitudes[index]
    cdef dict docente = docentes_map[sol['docenteId']]
    cdef dict grupo = grupos_map[sol['grupoId']]
    
    cdef list candidatos = []
    cdef int day_idx, hour
    cdef str day_name
    
    for day_idx in range(len(days_names)):
        day_name = days_names[day_idx]
        
        if day_name not in sol['dias']:
            continue
        if day_name not in docente['dias']:
            continue
        
        for hour in range(8, 21):
            if not is_within_window(hour, sol['desde'], sol['hasta']):
                continue
            if not is_within_window(hour, docente['desde'], docente['hasta']):
                continue
            if not respeta_turno(grupo, hour):
                continue
            
            candidatos.append({'day_idx': day_idx, 'hour': hour})
    
    import random
    random.shuffle(candidatos)
    
    cdef list parcial = []
    cdef int result_count[1]
    result_count[0] = 0
    
    if not backtrack_session(candidatos, 0, 0, sol['horas'], 
                            horario_actual, parcial, sol, result_count):
        return False
    
    return try_assign(index + 1, solicitudes, horario_actual, docentes_map, grupos_map, days_names)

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
    
    # Ordenar solicitudes por horas (descendente)
    solicitudes.sort(key=lambda x: x['horas'], reverse=True)
    
    # Crear mapas para acceso rápido
    cdef dict docentes_map = {d['id']: d for d in docentes}
    cdef dict grupos_map = {g['id']: g for g in grupos}
    
    cdef list horario_resultado = []
    cdef bint exito = try_assign(0, solicitudes, horario_resultado, 
                                 docentes_map, grupos_map, days_names)
    
    # Convertir day_idx a nombre de día
    for sesion in horario_resultado:
        sesion['day'] = days_names[sesion['day_idx']]
        del sesion['day_idx']
    
    resultado = {
        'success': exito,
        'horario': horario_resultado
    }
    
    return json.dumps(resultado)
