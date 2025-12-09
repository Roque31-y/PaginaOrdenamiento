from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import backtracking
from pathlib import Path

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

@app.route('/api/generar-horario', methods=['POST'])
def generar_horario():
    """
    Endpoint para generar horario usando el algoritmo de backtracking en Cython.
    
    Espera un JSON con:
    {
        "solicitudes": [...],
        "docentes": [...],
        "grupos": [...],
        "days": ["Lunes", "Martes", ...]
    }
    
    Retorna:
    {
        "success": bool,
        "horario": [...]
    }
    """
    try:
        print("\n🔄 Recibiendo solicitud de generación de horario...")
        data = request.get_json()
        
        # Validar datos de entrada
        if not data or 'solicitudes' not in data:
            print("❌ Datos inválidos recibidos")
            return jsonify({'error': 'Datos inválidos'}), 400
        
        print(f"📋 Procesando {len(data.get('solicitudes', []))} solicitudes para {len(data.get('grupos', []))} grupos...")
        
        # Convertir a JSON string para Cython
        data_json = json.dumps(data)
        
        # Llamar a la función de Cython
        print("⚙️  Ejecutando algoritmo de backtracking...")
        resultado_json = backtracking.generar_horario_cython(data_json)
        resultado = json.loads(resultado_json)
        
        # Imprimir estadísticas en consola para análisis
        stats = resultado.get('stats', {})
        print("\n" + "="*80)
        print("📊 RESULTADO DE GENERACIÓN:")
        print(f"  ✓ Sesiones asignadas: {stats.get('sesiones_asignadas', 0)}/{stats.get('sesiones_requeridas', 0)}")
        print(f"  ✓ Cobertura: {stats.get('porcentaje_completitud', 0):.1f}%")
        print(f"  ✓ Grupos con horario: {stats.get('grupos_cubiertos', 0)}/{stats.get('total_grupos', 0)}")
        print(f"  ✓ Total sesiones generadas: {len(resultado.get('horario', []))}")
        print(f"  ✓ Success: {resultado.get('success', False)}")
        print("="*80 + "\n")
        
        # Guardar resultado en archivo para análisis
        with open('ultimo_resultado.json', 'w', encoding='utf-8') as f:
            json.dump(resultado, f, indent=2, ensure_ascii=False)
        print("💾 Resultado guardado en ultimo_resultado.json\n")
        
        return jsonify(resultado)
    
    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}\n")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'engine': 'Cython'})

@app.route('/')
def index():
    """Servir la página principal"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Servir archivos estáticos (CSS, JS, JSON, etc.)"""
    return send_from_directory('.', path)

if __name__ == '__main__':
    print("🚀 Servidor Flask + Cython iniciado")
    print("📍 Página principal: http://localhost:5000")
    print("📍 API Backtracking: http://localhost:5000/api/generar-horario")
    app.run(debug=True, host='0.0.0.0', port=5000)
