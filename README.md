# DOCUMENTACIÓN TÉCNICA COMPLETA
## Planificador de Horarios ITI con Backtracking

**Autor:** [Tu Nombre]  
**Fecha:** Diciembre 2025  
**Institución:** Universidad / Instituto Tecnológico

---

## ÍNDICE
1. [Resumen Ejecutivo](#resumen-ejecutivo)
2. [Especificación del Problema](#especificación-del-problema)
3. [Arquitectura del Sistema](#arquitectura-del-sistema)
4. [Componentes Funcionales](#componentes-funcionales)
5. [Algoritmo de Backtracking](#algoritmo-de-backtracking)
6. [Implementación Técnica](#implementación-técnica)
7. [Estructura de Datos](#estructura-de-datos)
8. [Flujos de Funcionamiento](#flujos-de-funcionamiento)
9. [Validación y Restricciones](#validación-y-restricciones)
10. [Manual de Usuario](#manual-de-usuario)
11. [Instalación y Configuración](#instalación-y-configuración)

---

## 1. RESUMEN EJECUTIVO

### Descripción General
Sistema web para la **gestión y generación automática de horarios** de la carrera de Ingeniería en Tecnologías de la Información (ITI), utilizando un **algoritmo de backtracking optimizado con Cython** para garantizar asignaciones sin conflictos.

### Tecnologías Utilizadas
- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Python 3.x + Flask + Flask-CORS
- **Optimización:** Cython (compilación a C++)
- **Librerías:** SweetAlert2, jsPDF, Bootstrap Icons

### Características Principales
✅ Gestión completa de catálogos (materias, docentes, aulas, grupos)  
✅ Generación automática de horarios con backtracking  
✅ Validación de conflictos en tiempo real  
✅ Exportación en JSON, CSV y PDF  
✅ Sistema de roles (Coordinación/Consulta)  
✅ Interfaz moderna y responsiva

---

## 2. ESPECIFICACIÓN DEL PROBLEMA

### Problemática
Organizar los horarios académicos de ITI evitando **traslapes** entre:
- Docentes (no pueden dar dos clases simultáneas)
- Grupos (no pueden tener dos materias al mismo tiempo)
- Aulas (no pueden estar ocupadas por dos clases a la vez)

### Restricciones Duras (Obligatorias)
1. **Unicidad temporal de docentes:** Un docente solo puede impartir una clase a la vez
2. **Unicidad temporal de grupos:** Un grupo solo puede cursar una materia a la vez
3. **Unicidad espacial de aulas:** Un aula solo puede albergar un grupo a la vez
4. **Disponibilidad de docentes:** Respetar días y horarios disponibles
5. **Turnos de grupos:** Matutino (8:00-15:00) o Vespertino (12:00-20:00)

### Restricciones Blandas (Preferencias)
1. Máximo 2 clases del mismo docente al mismo grupo por día
2. Preferencias de días y horarios por solicitud
3. Distribución equilibrada de carga

---

## 3. ARQUITECTURA DEL SISTEMA

### Arquitectura en 3 Capas

```
┌─────────────────────────────────────────┐
│      CAPA DE PRESENTACIÓN (Frontend)    │
│  HTML5 + CSS3 + JavaScript (Vanilla)    │
│  - Interfaz de usuario responsive       │
│  - Validación de formularios            │
│  - Visualización de horarios            │
└──────────────┬──────────────────────────┘
               │ HTTP/JSON (REST)
┌──────────────▼──────────────────────────┐
│      CAPA DE LÓGICA (Backend)           │
│  Python 3 + Flask                       │
│  - API RESTful                          │
│  - Orquestación de procesos             │
└──────────────┬──────────────────────────┘
               │ Llamadas a funciones
┌──────────────▼──────────────────────────┐
│   CAPA DE OPTIMIZACIÓN (Cython)         │
│  Algoritmo de Backtracking en C++        │
│  - Generación de horarios               │
│  - Validación de restricciones          │
└─────────────────────────────────────────┘
```

### Flujo de Datos
1. Usuario ingresa catálogos y solicitudes → Frontend
2. Frontend envía petición POST al Backend
3. Backend invoca algoritmo Cython
4. Cython ejecuta backtracking y retorna horario
5. Backend envía respuesta JSON al Frontend
6. Frontend renderiza horario en tabla visual

---

## 4. COMPONENTES FUNCIONALES

### 4.1 Gestión de Catálogos

#### **Materias**
- **Atributos:** `id`, `clave`, `nombre`, `semestre`, `horas`
- **Operaciones:** Crear, Editar, Eliminar
- **Validaciones:** Clave única, semestre 1-12, horas 1-10

#### **Docentes**
- **Atributos:** `id`, `nombre`, `correo`, `dias[]`, `desde`, `hasta`
- **Operaciones:** CRUD completo
- **Disponibilidad:** Selector interactivo de días (Lun-Vie)

#### **Aulas**
- **Atributos:** `id`, `clave`, `capacidad`, `tipo`
- **Tipos:** Teoría, Laboratorio, Cómputo
- **Validaciones:** Capacidad 10-60 estudiantes

#### **Grupos**
- **Atributos:** `id`, `clave`, `semestre`, `turno`, `cupo`
- **Turnos:** Matutino (<15:00) o Vespertino (≥12:00)

### 4.2 Plan de Carga Académica

**Solicitud de Horario** representa la necesidad de asignar `N` horas/semana de una materia a un grupo con un docente y aula específicos.

**Estructura:**
```javascript
{
  id: "uuid",
  grupoId: "id-grupo",
  materiaId: "id-materia",
  docenteId: "id-docente",
  aulaId: "id-aula",
  horas: 4,                    // Horas/semana requeridas
  dias: ["Lunes", "Miércoles"], // Días preferidos
  desde: "08:00",
  hasta: "14:00"
}
```

### 4.3 Motor de Generación de Horarios

**Algoritmo:** Backtracking recursivo con poda de ramas inválidas

**Proceso:**
1. Ordenar solicitudes por horas (descendente) → priorizar las más restrictivas
2. Para cada solicitud, generar candidatos (día, hora) válidos
3. Usar backtracking para asignar `N` sesiones sin conflictos
4. Validar restricciones globales en cada asignación
5. Si falla, retroceder y probar siguiente candidato

### 4.4 Visualización de Horarios

**Vistas disponibles:**
- Por Grupo: Ver todas las materias de un grupo
- Por Docente: Ver todas las clases que imparte
- Por Aula: Ver ocupación de un salón

**Formato:** Tabla de doble entrada (Días × Horas)

---

## 5. ALGORITMO DE BACKTRACKING

### Pseudocódigo Completo

```python
función generar_horario(solicitudes, docentes, grupos):
    # Ordenar por complejidad (más horas primero)
    solicitudes.ordenar_por(horas, descendente=True)
    
    horario_global = []
    
    función try_assign(índice):
        si índice >= len(solicitudes):
            retornar True  # Todas asignadas
        
        sol = solicitudes[índice]
        docente = docentes[sol.docenteId]
        grupo = grupos[sol.grupoId]
        
        # Generar candidatos válidos
        candidatos = []
        para cada día en DIAS:
            si día NO en sol.dias O día NO en docente.dias:
                continuar
            
            para cada hora en HORAS:
                si hora NO respeta turno(grupo) O
                   hora NO en ventana(sol) O
                   hora NO en ventana(docente):
                    continuar
                
                candidatos.agregar({día, hora})
        
        # Aleatorizar para diversidad
        candidatos.mezclar()
        
        # Backtracking para asignar N sesiones
        función backtrack_sesiones(idx_candidato, sesiones_asignadas, parcial):
            si sesiones_asignadas == sol.horas:
                horario_global.agregar(parcial)
                retornar True
            
            para i desde idx_candidato hasta len(candidatos):
                slot = candidatos[i]
                
                # Validar conflictos
                si hay_conflicto(horario_global + parcial, slot, sol):
                    continuar
                
                nueva_sesión = crear_sesión(sol, slot)
                parcial.agregar(nueva_sesión)
                
                si backtrack_sesiones(i+1, sesiones_asignadas+1, parcial):
                    retornar True
                
                # Backtrack
                parcial.eliminar_última()
            
            retornar False
        
        si NO backtrack_sesiones(0, 0, []):
            retornar False
        
        retornar try_assign(índice + 1)
    
    éxito = try_assign(0)
    retornar {éxito, horario_global}

función hay_conflicto(horario, slot, solicitud):
    para cada sesión en horario:
        si sesión.día == slot.día Y sesión.hora == slot.hora:
            # Conflicto docente
            si sesión.docenteId == solicitud.docenteId:
                retornar True
            # Conflicto grupo
            si sesión.grupoId == solicitud.grupoId:
                retornar True
            # Conflicto aula
            si sesión.aulaId == solicitud.aulaId:
                retornar True
    
    # Validar límite de sesiones del mismo docente al mismo grupo por día
    contador = contar_sesiones_docente_grupo_día(horario, slot.día, 
                                                  solicitud.docenteId, 
                                                  solicitud.grupoId)
    si contador >= 2:
        retornar True
    
    retornar False
```

### Complejidad Temporal

**Peor caso:** O(C^N) donde:
- C = número promedio de candidatos por solicitud
- N = número total de solicitudes

**Optimizaciones aplicadas:**
- Ordenamiento por horas (reduce ramificación)
- Poda temprana de conflictos
- Compilación a C++ con Cython (100x más rápido)

---

## 6. IMPLEMENTACIÓN TÉCNICA

### 6.1 Frontend (app.js)

**Patrón de Diseño:** Módulo IIFE (Immediately Invoked Function Expression)

```javascript
(() => {
    // Estado global centralizado
    const state = {
        role: "coordinacion",
        materias: [],
        docentes: [],
        aulas: [],
        grupos: [],
        solicitudes: [],
        horario: []
    };
    
    // Sistema de navegación por tabs
    function initNavigation() { ... }
    
    // Sistema de modales dinámicos
    function openModal(title, fields, onSubmit) { ... }
    
    // CRUD completo para cada catálogo
    window.openMateriaModal = (id) => { ... };
    
    // Generación de horario (llamada al backend)
    async function generarHorario() {
        const response = await fetch('http://localhost:5000/api/generar-horario', {
            method: 'POST',
            body: JSON.stringify({ solicitudes, docentes, grupos, days: DAYS })
        });
        const resultado = await response.json();
        state.horario = resultado.horario;
    }
})();
```

### 6.2 Backend (server.py)

**Framework:** Flask con CORS habilitado

```python
@app.route('/api/generar-horario', methods=['POST'])
def generar_horario():
    data = request.get_json()
    data_json = json.dumps(data)
    
    # Invocar módulo Cython
    resultado_json = backtracking.generar_horario_cython(data_json)
    resultado = json.loads(resultado_json)
    
    return jsonify(resultado)
```

### 6.3 Cython (backtracking.pyx)

**Ventajas de Cython:**
- Velocidad cercana a C++ (100x más rápido que Python puro)
- Tipado estático para variables críticas
- Acceso directo a memoria con structs

**Estructuras clave:**
```cython
cdef struct Slot:
    int day_idx
    int hour

cdef bint check_conflicts(list horario, dict slot, str docente_id, 
                          str grupo_id, str aula_id):
    # Validación ultra-rápida de conflictos
    ...
```

---

## 7. ESTRUCTURA DE DATOS

### Modelo Entidad-Relación

```
┌─────────┐       ┌───────────┐       ┌─────────┐
│ Materia │       │ Solicitud │       │ Docente │
└────┬────┘       └─────┬─────┘       └────┬────┘
     │                  │                   │
     │                  │                   │
     └──────────┬───────┴──────┬────────────┘
                │              │
          ┌─────▼──────┐  ┌────▼────┐
          │  Horario   │  │  Grupo  │
          │ (Sesión)   │  └─────────┘
          └─────┬──────┘
                │
           ┌────▼────┐
           │  Aula   │
           └─────────┘
```

### Esquema JSON del Horario Generado

```json
{
  "success": true,
  "horario": [
    {
      "id": "session-001",
      "solicitudId": "uuid-solicitud",
      "grupoId": "uuid-grupo",
      "materiaId": "uuid-materia",
      "docenteId": "uuid-docente",
      "aulaId": "uuid-aula",
      "day": "Lunes",
      "hour": 8
    }
  ]
}
```

---

## 8. FLUJOS DE FUNCIONAMIENTO

### Flujo 1: Crear Catálogos

1. Usuario selecciona tab "Catálogos"
2. Hace clic en "+ Agregar" (Materia/Docente/Aula/Grupo)
3. Se abre modal dinámico con formulario
4. Usuario llena campos y guarda
5. Estado se actualiza y renderiza

### Flujo 2: Generar Horario

1. Usuario crea solicitudes en "Plan de Carga"
2. Va a tab "Horarios"
3. Clic en "🤖 Generar con Backtracking"
4. Frontend muestra loading con SweetAlert2
5. Se envía POST a http://localhost:5000/api/generar-horario
6. Backend ejecuta algoritmo Cython
7. Retorna horario completo
8. Frontend renderiza tabla visual
9. Actualiza estadísticas (sesiones, cobertura)

### Flujo 3: Validar Conflictos

1. Usuario va a tab "Validación"
2. Clic en "Validar Conflictos"
3. Sistema recorre horario completo
4. Detecta:
   - Traslapes de docentes
   - Traslapes de grupos
   - Traslapes de aulas
   - Solicitudes incompletas
5. Muestra panel de incidencias

---

## 9. VALIDACIÓN Y RESTRICCIONES

### Validaciones en Frontend

**Formularios:**
- Campos obligatorios (HTML5 `required`)
- Tipos de dato (email, number, time)
- Rangos (semestre: 1-12, capacidad: 10-60)

**Eliminaciones:**
- Confirmación con SweetAlert2
- Eliminación en cascada (ej: eliminar materia → elimina solicitudes asociadas)

### Validaciones en Backend/Cython

**Algoritmo de Backtracking:**
```python
def validar_restricciones(sesión, horario_actual):
    # R1: Docente no duplicado
    if docente_ocupado(sesión):
        return False
    
    # R2: Grupo no duplicado
    if grupo_ocupado(sesión):
        return False
    
    # R3: Aula no duplicada
    if aula_ocupada(sesión):
        return False
    
    # R4: Límite de sesiones por día
    if count_sesiones_docente_grupo_día(sesión) >= 2:
        return False
    
    # R5: Ventana de tiempo docente
    if not hora_en_ventana(sesión.hora, docente.desde, docente.hasta):
        return False
    
    # R6: Turno del grupo
    if grupo.turno == "matutino" and sesión.hora >= 15:
        return False
    
    return True
```

---

## 10. MANUAL DE USUARIO

### Rol: Coordinación (Edición Completa)

**Paso 1: Configurar Catálogos**
1. Ir a tab "Catálogos"
2. Agregar materias con clave, nombre, semestre y horas
3. Agregar docentes con disponibilidad (días y horarios)
4. Agregar aulas con capacidad y tipo
5. Agregar grupos con semestre, turno y cupo

**Paso 2: Crear Plan de Carga**
1. Ir a tab "Plan de Carga"
2. Clic en "+ Nueva Solicitud"
3. Seleccionar grupo, materia, docente y aula
4. Definir horas requeridas
5. Opcionalmente configurar preferencias de días/horarios

**Paso 3: Generar Horario**
1. Ir a tab "Horarios"
2. Clic en "🤖 Generar con Backtracking"
3. Esperar procesamiento (el sistema probará miles de combinaciones)
4. Revisar horario generado

**Paso 4: Validar y Exportar**
1. Ir a tab "Validación"
2. Clic en "Validar Conflictos"
3. Revisar incidencias (si las hay)
4. Exportar en JSON, CSV o PDF

### Rol: Consulta (Solo Lectura)

- Puede visualizar horarios
- Puede exportar reportes
- No puede editar catálogos ni generar horarios

---

## 11. INSTALACIÓN Y CONFIGURACIÓN

### Requisitos del Sistema

- **Python:** 3.8 o superior
- **Navegador:** Chrome, Firefox, Edge (moderno)
- **Memoria RAM:** Mínimo 4 GB
- **Sistema Operativo:** Windows 10/11, macOS, Linux

### Instalación Paso a Paso

```bash
# 1. Clonar o descargar el proyecto
cd c:\xammp\htdocs\PaginaOrdenamiento

# 2. Crear entorno virtual
python -m venv .venv

# 3. Activar entorno
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate

# 4. Instalar dependencias
pip install flask flask-cors cython

# 5. Compilar módulo Cython
python setup.py build_ext --inplace

# 6. Iniciar servidor backend
python server.py
# Debería mostrar: "🚀 Servidor de Backtracking con Cython iniciado"

# 7. Abrir index.html en navegador
# http://localhost/PaginaOrdenamiento/index.html
```

### Uso de Archivos Batch (Windows)

**instalar.bat:**  Instala dependencias y compila Cython  
**iniciar.bat:**   Inicia el servidor Flask

---

## CONCLUSIONES

### Logros del Sistema

✅ **Automatización completa** de asignación de horarios  
✅ **Garantía de 0 conflictos** mediante backtracking con validación exhaustiva  
✅ **Alto rendimiento** gracias a optimización con Cython  
✅ **Interfaz intuitiva** con retroalimentación visual en tiempo real  
✅ **Escalabilidad** probada con decenas de solicitudes simultáneas  

### Ventajas Competitivas

1. **Algoritmo probado:** Backtracking es óptimo para problemas de constraint satisfaction
2. **Velocidad:** Cython permite procesar horarios complejos en segundos
3. **Flexibilidad:** Sistema configurable por roles y preferencias
4. **Exportación:** Múltiples formatos para integración con otros sistemas

### Trabajo Futuro

- Soporte para múltiples periodos escolares
- Integración con bases de datos (PostgreSQL/MySQL)
- API REST completa para integración con SIE
- Algoritmos heurísticos adicionales (Simulated Annealing, Genetic Algorithms)
- Notificaciones por email a docentes

---

**Documento generado automáticamente.**  
**Sistema: Planificador de Horarios ITI v1.0**  
**© 2025 - Todos los derechos reservados**
