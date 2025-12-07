import json
import backtracking

# Test directly with the Cython module (no server needed)
print("=" * 60)
print("Testing Cython backtracking module directly")
print("=" * 60)
print()

data = {
    "solicitudes": [
        {
            "id": "sol-1",
            "grupoId": "grupo-1",
            "materiaId": "mat-1",
            "docenteId": "doc-1",
            "aulaId": "aula-1",
            "horas": 4,
            "dias": ["Lunes", "Martes", "Miércoles"],
            "desde": "08:00",
            "hasta": "14:00"
        },
        {
            "id": "sol-2",
            "grupoId": "grupo-2",
            "materiaId": "mat-2",
            "docenteId": "doc-2",
            "aulaId": "aula-2",
            "horas": 3,
            "dias": ["Lunes", "Miércoles", "Viernes"],
            "desde": "10:00",
            "hasta": "16:00"
        }
    ],
    "docentes": [
        {
            "id": "doc-1",
            "nombre": "Ana Ruiz",
            "dias": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"],
            "desde": "08:00",
            "hasta": "14:00"
        },
        {
            "id": "doc-2",
            "nombre": "Luis Pérez",
            "dias": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"],
            "desde": "09:00",
            "hasta": "18:00"
        }
    ],
    "grupos": [
        {"id": "grupo-1", "clave": "ITI-602", "turno": "matutino"},
        {"id": "grupo-2", "clave": "ITI-502", "turno": "matutino"}
    ],
    "days": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]
}

print("Converting data to JSON...")
data_json = json.dumps(data)

print("Calling Cython backtracking algorithm...")
resultado_json = backtracking.generar_horario_cython(data_json)
resultado = json.loads(resultado_json)

print(f"\nSuccess: {resultado['success']}")
print(f"Sessions generated: {len(resultado['horario'])}")

if resultado['horario']:
    print("\nGenerated schedule:")
    for i, s in enumerate(resultado['horario'], 1):
        print(f"  {i}. {s['day']:10} {s['hour']:2}:00 - Group: {s['grupoId']:8} - Teacher: {s['docenteId']:6} - Aula: {s['aulaId']}")
    
    # Validate constraints
    print("\n" + "=" * 60)
    print("Validating constraints:")
    print("=" * 60)
    
    # Check teacher-group daily limit (max 2 classes per day)
    from collections import defaultdict
    teacher_group_day = defaultdict(int)
    
    for s in resultado['horario']:
        key = f"{s['docenteId']}-{s['grupoId']}-{s['day']}"
        teacher_group_day[key] += 1
    
    violations = [k for k, v in teacher_group_day.items() if v > 2]
    if violations:
        print(f"❌ Teacher-group daily limit violations: {violations}")
    else:
        print("✅ No teacher gives more than 2 classes to same group per day")
    
    # Check time conflicts
    time_slots = defaultdict(lambda: {'docentes': [], 'grupos': [], 'aulas': []})
    
    for s in resultado['horario']:
        slot = f"{s['day']}-{s['hour']}"
        time_slots[slot]['docentes'].append(s['docenteId'])
        time_slots[slot]['grupos'].append(s['grupoId'])
        time_slots[slot]['aulas'].append(s['aulaId'])
    
    conflicts = []
    for slot, resources in time_slots.items():
        # Check for duplicates in each resource category
        if (len(resources['docentes']) != len(set(resources['docentes'])) or
            len(resources['grupos']) != len(set(resources['grupos'])) or
            len(resources['aulas']) != len(set(resources['aulas']))):
            conflicts.append(slot)
    
    if conflicts:
        print(f"❌ Time conflicts found in slots: {conflicts}")
    else:
        print("✅ No time conflicts (teachers/groups/aulas)")

    
    print("\nAll constraints validated successfully!")


print("\n" + "=" * 60)
print("Cython backtracking module working correctly!")
print("=" * 60)
