import json
import sys
import io

# Configurar salida UTF-8
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

# Cargar los datos
with open('seed_data.json', 'r', encoding='utf-8') as f:
    seed_data = json.load(f)

print("=" * 100)
print("ANÁLISIS DETALLADO DE GENERACIÓN DE HORARIOS")
print("=" * 100)

# Intentar leer desde archivo primero
import os
if os.path.exists('ultimo_resultado.json'):
    print("\n✅ Encontrado archivo 'ultimo_resultado.json', cargando datos...")
    with open('ultimo_resultado.json', 'r', encoding='utf-8') as f:
        resultado = json.load(f)
else:
    # Solicitar al usuario que pegue el resultado JSON del backend
    print("\n📋 No se encontró 'ultimo_resultado.json'.")
    print("Por favor, pega el JSON que devuelve el backend (desde { hasta }) y presiona Enter dos veces:")
    print("-" * 100)

    lines = []
    while True:
        try:
            line = input()
            if line.strip() == "" and len(lines) > 0:
                break
            lines.append(line)
        except EOFError:
            break

    if not lines:
        print("❌ No se proporcionó ningún JSON. Ejecutando análisis de datos base...")
        resultado = {'horario': [], 'stats': {'sesiones_asignadas': 0, 'sesiones_requeridas': 0}}
    else:
        json_text = '\n'.join(lines)
        try:
            resultado = json.loads(json_text)
        except json.JSONDecodeError as e:
            print(f"❌ Error al parsear JSON: {e}")
            sys.exit(1)

# Extraer datos
horario_generado = resultado.get('horario', [])
stats = resultado.get('stats', {})

print("\n" + "=" * 100)
print("📊 ESTADÍSTICAS GENERALES")
print("=" * 100)

sesiones_asignadas = stats.get('sesiones_asignadas', len(horario_generado))
sesiones_requeridas = stats.get('sesiones_requeridas', 0)
porcentaje = stats.get('porcentaje_completitud', 0)
grupos_cubiertos = stats.get('grupos_cubiertos', 0)
total_grupos = stats.get('total_grupos', 5)

print(f"✅ Sesiones asignadas: {sesiones_asignadas}/{sesiones_requeridas}")
print(f"📈 Porcentaje completitud: {porcentaje}%")
print(f"👥 Grupos con horario: {grupos_cubiertos}/{total_grupos}")

# Analizar por grupo
print("\n" + "=" * 100)
print("📋 ANÁLISIS POR GRUPO")
print("=" * 100)

grupos = seed_data['catalogos']['grupos']
solicitudes = seed_data['solicitudes']

# Agrupar solicitudes por grupo
solicitudes_por_grupo = {}
for sol in solicitudes:
    grupo_id = sol['grupoId']
    if grupo_id not in solicitudes_por_grupo:
        solicitudes_por_grupo[grupo_id] = []
    solicitudes_por_grupo[grupo_id].append(sol)

# Agrupar horario generado por grupo
horario_por_grupo = {}
for sesion in horario_generado:
    grupo_id = sesion['grupoId']
    if grupo_id not in horario_por_grupo:
        horario_por_grupo[grupo_id] = []
    horario_por_grupo[grupo_id].append(sesion)

for grupo in grupos:
    grupo_id = grupo['id']
    grupo_nombre = grupo['clave']
    
    print(f"\n{'─' * 100}")
    print(f"🎓 GRUPO: {grupo_nombre}")
    print(f"{'─' * 100}")
    
    # Solicitudes del grupo
    sols_grupo = solicitudes_por_grupo.get(grupo_id, [])
    horas_requeridas = sum(s['horas'] for s in sols_grupo)
    
    # Horario generado para el grupo
    sesiones_grupo = horario_por_grupo.get(grupo_id, [])
    horas_asignadas = len(sesiones_grupo)
    
    porcentaje_grupo = (horas_asignadas / horas_requeridas * 100) if horas_requeridas > 0 else 0
    
    print(f"  📊 Resumen:")
    print(f"     • Solicitudes: {len(sols_grupo)}")
    print(f"     • Horas requeridas: {horas_requeridas}")
    print(f"     • Horas asignadas: {horas_asignadas}")
    print(f"     • Cobertura: {porcentaje_grupo:.1f}%")
    
    # Analizar solicitudes asignadas vs no asignadas
    solicitudes_asignadas = set(s['solicitudId'] for s in sesiones_grupo)
    
    print(f"\n  ✅ SOLICITUDES ASIGNADAS ({len(solicitudes_asignadas)}/{len(sols_grupo)}):")
    for sol in sols_grupo:
        if sol['id'] in solicitudes_asignadas:
            sesiones_sol = [s for s in sesiones_grupo if s['solicitudId'] == sol['id']]
            materia = next((m['nombre'] for m in seed_data['catalogos']['materias'] if m['id'] == sol['materiaId']), 'Desconocida')
            docente = next((d['nombre'] for d in seed_data['catalogos']['docentes'] if d['id'] == sol['docenteId']), 'Desconocido')
            print(f"     ✓ {materia[:40]:40} | {docente[:30]:30} | {len(sesiones_sol):2}/{sol['horas']:2} horas")
    
    print(f"\n  ❌ SOLICITUDES NO ASIGNADAS O PARCIALES ({len(sols_grupo) - len([s for s in sols_grupo if s['id'] in solicitudes_asignadas and len([x for x in sesiones_grupo if x['solicitudId'] == s['id']]) == s['horas']])}):")
    for sol in sols_grupo:
        sesiones_sol = [s for s in sesiones_grupo if s['solicitudId'] == sol['id']]
        if sol['id'] not in solicitudes_asignadas or len(sesiones_sol) < sol['horas']:
            materia = next((m['nombre'] for m in seed_data['catalogos']['materias'] if m['id'] == sol['materiaId']), 'Desconocida')
            docente_nombre = next((d['nombre'] for d in seed_data['catalogos']['docentes'] if d['id'] == sol['docenteId']), 'Desconocido')
            docente_obj = next((d for d in seed_data['catalogos']['docentes'] if d['id'] == sol['docenteId']), None)
            asignadas = len(sesiones_sol)
            print(f"     ✗ {materia[:40]:40} | {docente_nombre[:30]:30} | {asignadas:2}/{sol['horas']:2} horas | Faltan {sol['horas']-asignadas}")
            
            # Analizar por qué falló
            if docente_obj:
                print(f"       🔍 Restricciones:")
                print(f"          Días preferidos: {', '.join(sol['dias'])}")
                print(f"          Horario: {sol['desde']} - {sol['hasta']}")
                print(f"          Días disponibles docente: {', '.join(docente_obj.get('dias', []))}")
                print(f"          Horario docente: {docente_obj.get('desde', 'N/A')} - {docente_obj.get('hasta', 'N/A')}")

# Analizar conflictos potenciales
print("\n" + "=" * 100)
print("🔍 ANÁLISIS DE CONFLICTOS Y RESTRICCIONES")
print("=" * 100)

# Docentes compartidos entre grupos
print("\n📌 DOCENTES COMPARTIDOS ENTRE GRUPOS:")
docentes_grupos = {}
for sol in solicitudes:
    docente_id = sol['docenteId']
    grupo_id = sol['grupoId']
    if docente_id not in docentes_grupos:
        docentes_grupos[docente_id] = set()
    docentes_grupos[docente_id].add(grupo_id)

docentes_compartidos = {d: grupos for d, grupos in docentes_grupos.items() if len(grupos) > 1}
for docente_id, grupos_set in sorted(docentes_compartidos.items(), key=lambda x: len(x[1]), reverse=True)[:5]:
    docente = next((d['nombre'] for d in seed_data['catalogos']['docentes'] if d['id'] == docente_id), docente_id)
    grupos_nombres = [next((g['clave'] for g in grupos if g['id'] == gid), gid) for gid in grupos_set]
    print(f"  • {docente[:40]:40} → {len(grupos_set)} grupos: {', '.join(grupos_nombres)}")

# Materias con más horas
print("\n📚 MATERIAS QUE REQUIEREN MÁS HORAS (Top 10):")
materias_horas = {}
for sol in solicitudes:
    materia_id = sol['materiaId']
    if materia_id not in materias_horas:
        materia = next((m['nombre'] for m in seed_data['catalogos']['materias'] if m['id'] == materia_id), 'Desconocida')
        materias_horas[materia_id] = {'nombre': materia, 'horas': 0}
    materias_horas[materia_id]['horas'] += sol['horas']

for materia_id, data in sorted(materias_horas.items(), key=lambda x: x[1]['horas'], reverse=True)[:10]:
    print(f"  • {data['nombre'][:50]:50} → {data['horas']:3} horas totales")

# Disponibilidad de slots
print("\n⏰ ANÁLISIS DE DISPONIBILIDAD DE HORARIOS:")
print("  Horario disponible: 7:00 - 21:00 (14 horas/día)")
print("  Días disponibles: Lunes a Viernes (5 días)")
print(f"  Total slots disponibles: {14 * 5} slots por grupo")
print(f"  Total grupos: {len(grupos)}")
print(f"  Total slots sistema: {14 * 5 * len(grupos)} slots")

ocupacion_por_grupo = {}
for grupo in grupos:
    grupo_id = grupo['id']
    horas_req = sum(s['horas'] for s in solicitudes_por_grupo.get(grupo_id, []))
    ocupacion = (horas_req / 70) * 100
    ocupacion_por_grupo[grupo['clave']] = ocupacion
    print(f"  • {grupo['clave']:20} → {horas_req:3}/70 slots ({ocupacion:.1f}% ocupación)")

print("\n" + "=" * 100)
print("💡 RECOMENDACIONES PARA ALCANZAR 100%")
print("=" * 100)

recomendaciones = []

# Analizar problemas específicos
if porcentaje < 100:
    if grupos_cubiertos < total_grupos:
        recomendaciones.append(f"⚠️  Solo {grupos_cubiertos}/{total_grupos} grupos tienen horario. Verificar restricciones de los grupos sin asignar.")
    
    avg_ocupacion = sum(ocupacion_por_grupo.values()) / len(ocupacion_por_grupo)
    if avg_ocupacion > 85:
        recomendaciones.append(f"⚠️  Ocupación promedio muy alta ({avg_ocupacion:.1f}%). Considerar reducir horas o ampliar horarios.")
    
    if len(docentes_compartidos) > 10:
        recomendaciones.append(f"⚠️  Muchos docentes compartidos ({len(docentes_compartidos)}). Esto genera conflictos de horario.")
    
    recomendaciones.append("✓ Reducir umbral de solución parcial de 50% a 30% para intentar asignar más")
    recomendaciones.append("✓ Aumentar el límite de clases del mismo docente por día de 4 a 6")
    recomendaciones.append("✓ Ampliar horarios matutinos hasta las 7 PM y vespertinos desde las 8 AM")
    recomendaciones.append("✓ Permitir solapamiento de 15 minutos entre clases si es necesario")

for i, rec in enumerate(recomendaciones, 1):
    print(f"{i}. {rec}")

print("\n" + "=" * 100)
