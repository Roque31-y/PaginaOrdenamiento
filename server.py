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
        data = request.get_json()
        
        # Validar datos de entrada
        if not data or 'solicitudes' not in data:
            return jsonify({'error': 'Datos inválidos'}), 400
        
        # Convertir a JSON string para Cython
        data_json = json.dumps(data)
        
        # Llamar a la función de Cython
        resultado_json = backtracking.generar_horario_cython(data_json)
        resultado = json.loads(resultado_json)
        
        return jsonify(resultado)
    
    except Exception as e:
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
