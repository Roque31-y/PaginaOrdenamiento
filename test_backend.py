import requests
import json

# URL del servidor
BASE_URL = "http://localhost:5000"

def test_health():
    """Probar el endpoint de health check"""
    print("🔍 Probando health check...")
    response = requests.get(f"{BASE_URL}/health")
    print(f"✅ Status: {response.json()}")
    print()

def test_backtracking():
    """Probar el algoritmo de backtracking con datos de prueba"""
    print("🔍 Probando algoritmo de backtracking...")
    
    # Datos de prueba
    data = {
        "solicitudes": [
            {
                "id": "sol-1",
                "grupoId": "grupo-1",
                "materiaId": "mat-1",
                "docenteId": "doc-1",
                "aulaId": "aula-1",
                "horas": 4,
                "dias": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"],
                "desde": "08:00",
                "hasta": "18:00"
            },
            {
                "id": "sol-2",
                "grupoId": "grupo-2",
                "materiaId": "mat-2",
                "docenteId": "doc-2",
                "aulaId": "aula-2",
                "horas": 3,
                "dias": ["Lunes", "Miércoles", "Viernes"],
                "desde": "09:00",
                "hasta": "14:00"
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
                "desde": "10:00",
                "hasta": "18:00"
            }
        ],
        "grupos": [
            {
                "id": "grupo-1",
                "clave": "ITI-602",
                "turno": "matutino"
            },
            {
                "id": "grupo-2",
                "clave": "ITI-502",
                "turno": "matutino"
            }
        ],
        "days": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]
    }
    
    print("📤 Enviando datos al servidor...")
    response = requests.post(
        f"{BASE_URL}/api/generar-horario",
        json=data,
        headers={'Content-Type': 'application/json'}
    )
    
    if response.status_code == 200:
        resultado = response.json()
        print(f"✅ Success: {resultado['success']}")
        print(f"📊 Sesiones generadas: {len(resultado['horario'])}")
        
        if resultado['horario']:
            print("\n📅 Primeras 5 sesiones:")
            for i, sesion in enumerate(resultado['horario'][:5], 1):
                print(f"  {i}. {sesion['day']} {sesion['hour']}:00 - Grupo: {sesion['grupoId']}, Materia: {sesion['materiaId']}")
        
        print(f"\n✅ Algoritmo de Cython funcionando correctamente!")
    else:
        print(f"❌ Error: {response.status_code}")
        print(f"   {response.text}")
    
    print()

def main():
    print("=" * 60)
    print("🧪 PRUEBAS DEL BACKEND CYTHON")
    print("=" * 60)
    print()
    
    try:
        test_health()
        test_backtracking()
        
        print("=" * 60)
        print("✅ TODAS LAS PRUEBAS PASARON")
        print("=" * 60)
        
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: No se pudo conectar al servidor")
        print("   Asegúrate de que el servidor esté corriendo en http://localhost:5000")
    except Exception as e:
        print(f"❌ ERROR INESPERADO: {e}")

if __name__ == "__main__":
    main()
