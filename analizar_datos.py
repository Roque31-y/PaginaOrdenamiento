import pandas as pd
import json

# Cargar el Excel
excel_file = "Horarios EneAbr18.xlsx"
df_iti = pd.read_excel(excel_file, sheet_name="ITI", header=None)

print("=" * 80)
print("ANÁLISIS DE DATOS DEL EXCEL vs SEED_DATA.JSON")
print("=" * 80)

# Analizar grupos en el Excel
print("\n1. GRUPOS EN EXCEL (Hoja ITI):")
print("-" * 80)
grupos_excel = []
for col in [0, 7, 14, 21, 28]:
    grupo = df_iti.iloc[1, col]
    if pd.notna(grupo) and isinstance(grupo, str) and "ITI" in grupo.upper():
        grupos_excel.append(grupo.strip())
        print(f"  - {grupo}")

print(f"\nTotal grupos ITI en Excel: {len(grupos_excel)}")

# Cargar seed_data.json
with open("seed_data.json", "r", encoding="utf-8") as f:
    seed_data = json.load(f)

print("\n2. GRUPOS EN SEED_DATA.JSON:")
print("-" * 80)
grupos_seed = seed_data["catalogos"]["grupos"]
print(f"Total grupos: {len(grupos_seed)}")
for g in grupos_seed:
    print(f"  - {g['clave']} (semestre {g['semestre']})")

print("\n3. SOLICITUDES EN SEED_DATA.JSON:")
print("-" * 80)
solicitudes = seed_data["solicitudes"]
print(f"Total solicitudes: {len(solicitudes)}")

# Agrupar por grupo
solicitudes_por_grupo = {}
for sol in solicitudes:
    grupo_id = sol["grupoId"]
    if grupo_id not in solicitudes_por_grupo:
        solicitudes_por_grupo[grupo_id] = []
    solicitudes_por_grupo[grupo_id].append(sol)

print("\nSolicitudes por grupo:")
for grupo_id, sols in solicitudes_por_grupo.items():
    grupo_name = next((g["clave"] for g in grupos_seed if g["id"] == grupo_id), grupo_id)
    total_horas = sum(s["horas"] for s in sols)
    print(f"  - {grupo_name}: {len(sols)} solicitudes, {total_horas} horas totales")

print("\n4. ANÁLISIS DE HORAS REQUERIDAS:")
print("-" * 80)
print("Horario disponible: 7:00 AM - 8:00 PM (14 horas por día)")
print("Días disponibles: Lunes a Viernes (5 días)")
print("Total slots disponibles por semana: 14 horas × 5 días = 70 slots\n")

for grupo_id, sols in solicitudes_por_grupo.items():
    grupo_name = next((g["clave"] for g in grupos_seed if g["id"] == grupo_id), grupo_id)
    total_horas = sum(s["horas"] for s in sols)
    porcentaje = (total_horas / 70) * 100
    print(f"{grupo_name}:")
    print(f"  Horas requeridas: {total_horas}")
    print(f"  Porcentaje de ocupación: {porcentaje:.1f}%")
    print(f"  Materias: {len(sols)}")
    
print("\n5. VERIFICAR CONFLICTOS POTENCIALES:")
print("-" * 80)

# Verificar docentes compartidos
docentes_grupos = {}
for sol in solicitudes:
    docente_id = sol["docenteId"]
    grupo_id = sol["grupoId"]
    if docente_id not in docentes_grupos:
        docentes_grupos[docente_id] = set()
    docentes_grupos[docente_id].add(grupo_id)

docentes_compartidos = {d: grupos for d, grupos in docentes_grupos.items() if len(grupos) > 1}
print(f"\nDocentes que dan clases a múltiples grupos: {len(docentes_compartidos)}")
for docente_id, grupos in list(docentes_compartidos.items())[:10]:
    docente_name = next((d["nombre"] for d in seed_data["catalogos"]["docentes"] if d["id"] == docente_id), docente_id)
    grupos_names = [next((g["clave"] for g in grupos_seed if g["id"] == gid), gid) for gid in grupos]
    print(f"  - {docente_name}: {', '.join(grupos_names)}")

print("\n6. GRUPOS SIN SOLICITUDES:")
print("-" * 80)
grupos_con_solicitudes = set(sol["grupoId"] for sol in solicitudes)
grupos_sin_solicitudes = [g for g in grupos_seed if g["id"] not in grupos_con_solicitudes]

if grupos_sin_solicitudes:
    print("⚠️ PROBLEMA: Los siguientes grupos NO tienen solicitudes:")
    for g in grupos_sin_solicitudes:
        print(f"  - {g['clave']} (ID: {g['id']})")
else:
    print("✓ Todos los grupos tienen solicitudes")

print("\n" + "=" * 80)
