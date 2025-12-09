// ============================================
// Planificador de Horarios ITI con Backtracking
// Sistema completo con navegación por secciones,
// modales para CRUD y SweetAlert2 para confirmaciones
// ============================================

(() => {
    const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
    const HOURS = Array.from({ length: 14 }, (_, i) => 7 + i);

    const state = {
        role: "coordinacion",
        materias: [],
        docentes: [],
        aulas: [],
        grupos: [],
        solicitudes: [],
        horario: [],
    };

    const el = (id) => document.getElementById(id);

    // ========== Navigation ===========
    function initNavigation() {
        // Main sections navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const section = btn.dataset.section;
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
                btn.classList.add('active');
                el(`section-${section}`).classList.add('active');
            });
        });

        // Catalog tabs navigation
        document.querySelectorAll('.catalog-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const catalog = tab.dataset.catalog;
                document.querySelectorAll('.catalog-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.catalog-panel').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                el(`catalog-${catalog}`).classList.add('active');
            });
        });
    }

    // ========== Render Helpers ===========
    function renderItems(items, containerId, renderItem) {
        const container = el(containerId);
        container.innerHTML = items.map(renderItem).join('');
    }

    function renderCatalogs() {
        renderItems(state.materias, 'tabla-materias', m => `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-title">${m.clave} - ${m.nombre}</div>
                    <div class="item-details">
                        <span class="badge">Semestre ${m.semestre}</span>
                        <span class="badge">${m.horas}h/semana</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn" onclick="window.editMateria('${m.id}')"><i class="bi bi-pencil"></i></button>
                    <button class="action-btn delete" onclick="window.deleteMateria('${m.id}')"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `);

        renderItems(state.docentes, 'tabla-docentes', d => `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-title">${d.nombre}</div>
                    <div class="item-details">
                        <span class="badge">${d.correo}</span>
                        <span class="badge">${d.dias.join(', ')}</span>
                        <span class="badge">${d.desde} - ${d.hasta}</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn" onclick="window.editDocente('${d.id}')"><i class="bi bi-pencil"></i></button>
                    <button class="action-btn delete" onclick="window.deleteDocente('${d.id}')"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `);

        renderItems(state.aulas, 'tabla-aulas', a => `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-title">${a.clave}</div>
                    <div class="item-details">
                        <span class="badge">Capacidad: ${a.capacidad}</span>
                        <span class="badge">${a.tipo}</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn" onclick="window.editAula('${a.id}')"><i class="bi bi-pencil"></i></button>
                    <button class="action-btn delete" onclick="window.deleteAula('${a.id}')"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `);

        renderItems(state.grupos, 'tabla-grupos', g => `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-title">${g.clave}</div>
                    <div class="item-details">
                        <span class="badge">Semestre ${g.semestre}</span>
                        <span class="badge">${g.turno}</span>
                        <span class="badge">Cupo: ${g.cupo}</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn" onclick="window.editGrupo('${g.id}')"><i class="bi bi-pencil"></i></button>
                    <button class="action-btn delete" onclick="window.deleteGrupo('${g.id}')"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `);

        updateSelects();
    }

    function renderSolicitudes() {
        renderItems(state.solicitudes, 'tabla-solicitudes', s => `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-title">${getNombre('grupos', s.grupoId)} - ${getNombre('materias', s.materiaId)}</div>
                    <div class="item-details">
                        <span class="badge">Docente: ${getNombre('docentes', s.docenteId)}</span>
                        <span class="badge">Aula: ${getNombre('aulas', s.aulaId)}</span>
                        <span class="badge">${s.horas}h/semana</span>
                        <span class="badge">${s.dias.join(', ')}</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn delete" onclick="window.deleteSolicitud('${s.id}')"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `);
    }

    function renderHorario() {
        const tipo = el('vista-tipo').value;
        const id = el('vista-id').value;
        if (!id) {
            el('grid-horario').innerHTML = '<p style="text-align:center;padding:40px;color:var(--muted)">Selecciona un elemento para ver su horario</p>';
            return;
        }

        const filtered = state.horario.filter(h => h[`${tipo}Id`] === id);
        
        let html = '<table class="schedule-table"><thead><tr><th>Hora</th>';
        DAYS.forEach(day => html += `<th>${day}</th>`);
        html += '</tr></thead><tbody>';

        HOURS.forEach(hour => {
            html += `<tr><th>${hour}:00</th>`;
            DAYS.forEach(day => {
                const slot = filtered.find(h => h.day === day && h.hour === hour);
                if (!slot) {
                    html += '<td></td>';
                    return;
                }
                html += `<td><div class="slot">
                    <div class="title">${getNombre('materias', slot.materiaId)}</div>
                    <div class="meta">Grupo: ${getNombre('grupos', slot.grupoId)}</div>
                    <div class="meta">Docente: ${getNombre('docentes', slot.docenteId)}</div>
                    <div class="meta">Aula: ${getNombre('aulas', slot.aulaId)}</div>
                </div></td>`;
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        el('grid-horario').innerHTML = html;
    }

    // ========== Lookups ===========
    function getNombre(catalog, id) {
        const item = state[catalog].find(x => x.id === id);
        if (!item) return '';
        if (catalog === 'materias') return item.clave;
        if (catalog === 'docentes') return item.nombre;
        if (catalog === 'aulas') return item.clave;
        if (catalog === 'grupos') return item.clave;
        return '';
    }

    function updateSelects() {
        el('vista-id').innerHTML = '';
        const tipo = el('vista-tipo').value;
        let items = [];
        if (tipo === 'grupo') items = state.grupos;
        if (tipo === 'docente') items = state.docentes;
        if (tipo === 'aula') items = state.aulas;
        
        items.forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.id;
            opt.textContent = tipo === 'docente' ? item.nombre : item.clave;
            el('vista-id').appendChild(opt);
        });
        
        if (items.length) renderHorario();
    }

    // ========== Modal System ===========
    function openModal(title, fields, onSubmit) {
        const modal = el('modal-main');
        el('modal-title').textContent = title;
        const form = el('modal-form');
        
        form.innerHTML = fields.map(f => {
            if (f.type === 'select') {
                return `<label>${f.label}:
                    <select name="${f.name}" ${f.required ? 'required' : ''}>
                        ${f.options.map(o => `<option value="${o.value}" ${o.selected ? 'selected' : ''}>${o.label}</option>`).join('')}
                    </select>
                </label>`;
            }
            if (f.type === 'multiselect') {
                return `<label>${f.label}:
                    <select name="${f.name}" multiple style="height:120px">
                        ${f.options.map(o => `<option value="${o.value}" ${o.selected ? 'selected' : ''}>${o.label}</option>`).join('')}
                    </select>
                </label>`;
            }
            if (f.type === 'day-selector') {
                return `<label>${f.label}:
                    <div class="day-selector">
                        ${f.options.map(day => `
                            <button type="button" class="day-btn ${f.selected.includes(day) ? 'active' : ''}" data-day="${day}">
                                ${day.substring(0, 3)}
                            </button>
                        `).join('')}
                    </div>
                    <input type="hidden" name="${f.name}" value="${f.selected.join(',')}" />
                </label>`;
            }
            if (f.type === 'time-range') {
                return `<label>${f.label}:
                    <div class="time-range">
                        <div class="time-input-group">
                            <label class="time-label">Desde:</label>
                            <input type="time" name="${f.name}-desde" value="${f.desde}" required />
                        </div>
                        <div class="time-input-group">
                            <label class="time-label">Hasta:</label>
                            <input type="time" name="${f.name}-hasta" value="${f.hasta}" required />
                        </div>
                    </div>
                </label>`;
            }
            return `<label>${f.label}:
                <input type="${f.type || 'text'}" name="${f.name}" value="${f.value || ''}" 
                    ${f.required ? 'required' : ''} ${f.min ? `min="${f.min}"` : ''} ${f.max ? `max="${f.max}"` : ''} />
            </label>`;
        }).join('');
        
        form.innerHTML += '<button type="submit" class="btn primary">Guardar</button>';
        
        // Day selector handlers
        form.querySelectorAll('.day-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                const container = btn.closest('label');
                const input = container.querySelector('input[type="hidden"]');
                const activeDays = Array.from(container.querySelectorAll('.day-btn.active')).map(b => b.dataset.day);
                input.value = activeDays.join(',');
            });
        });
        
        form.onsubmit = (e) => {
            e.preventDefault();
            onSubmit(new FormData(form));
            closeModal();
        };
        
        modal.classList.add('active');
    }

    function closeModal() {
        el('modal-main').classList.remove('active');
    }

    // ========== CRUD: Materias ===========
    window.openMateriaModal = (id = null) => {
        const m = id ? state.materias.find(x => x.id === id) : null;
        openModal(m ? 'Editar Materia' : 'Nueva Materia', [
            { label: 'Clave', name: 'clave', value: m?.clave || '', required: true },
            { label: 'Nombre', name: 'nombre', value: m?.nombre || '', required: true },
            { label: 'Semestre', name: 'semestre', type: 'number', value: m?.semestre || '', required: true, min: 1, max: 12 },
            { label: 'Horas/semana', name: 'horas', type: 'number', value: m?.horas || '', required: true, min: 1, max: 10 }
        ], (data) => {
            const materia = {
                id: m?.id || crypto.randomUUID(),
                clave: data.get('clave'),
                nombre: data.get('nombre'),
                semestre: Number(data.get('semestre')),
                horas: Number(data.get('horas'))
            };
            if (m) {
                Object.assign(m, materia);
                showSuccess('Materia actualizada');
            } else {
                state.materias.push(materia);
                showSuccess('Materia creada');
            }
            renderCatalogs();
        });
    };

    window.editMateria = (id) => window.openMateriaModal(id);

    window.deleteMateria = (id) => {
        const materia = state.materias.find(m => m.id === id);
        Swal.fire({
            title: '¿Eliminar materia?',
            text: `Se eliminará "${materia.clave}" y sus solicitudes asociadas`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f87171'
        }).then(result => {
            if (result.isConfirmed) {
                state.materias = state.materias.filter(m => m.id !== id);
                state.solicitudes = state.solicitudes.filter(s => s.materiaId !== id);
                state.horario = state.horario.filter(h => h.materiaId !== id);
                renderCatalogs();
                renderSolicitudes();
                renderHorario();
                updateStats();
                showSuccess('Materia eliminada');
            }
        });
    };

    // ========== CRUD: Docentes ===========
    window.openDocenteModal = (id = null) => {
        const d = id ? state.docentes.find(x => x.id === id) : null;
        openModal(d ? 'Editar Docente' : 'Nuevo Docente', [
            { label: 'Nombre', name: 'nombre', value: d?.nombre || '', required: true },
            { label: 'Correo', name: 'correo', type: 'email', value: d?.correo || '', required: true },
            { label: 'Días disponibles', name: 'dias', type: 'day-selector', options: DAYS, selected: d?.dias || [...DAYS] },
            { label: 'Horario disponible', name: 'horario', type: 'time-range', desde: d?.desde || '07:00', hasta: d?.hasta || '18:00' }
        ], (data) => {
            const diasStr = data.get('dias');
            const docente = {
                id: d?.id || crypto.randomUUID(),
                nombre: data.get('nombre'),
                correo: data.get('correo'),
                dias: diasStr ? diasStr.split(',') : [...DAYS],
                desde: data.get('horario-desde'),
                hasta: data.get('horario-hasta')
            };
            if (d) {
                Object.assign(d, docente);
                showSuccess('Docente actualizado');
            } else {
                state.docentes.push(docente);
                showSuccess('Docente creado');
            }
            renderCatalogs();
        });
    };

    window.editDocente = (id) => window.openDocenteModal(id);

    window.deleteDocente = (id) => {
        const docente = state.docentes.find(d => d.id === id);
        Swal.fire({
            title: '¿Eliminar docente?',
            text: `Se eliminará "${docente.nombre}" y sus solicitudes asociadas`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f87171'
        }).then(result => {
            if (result.isConfirmed) {
                state.docentes = state.docentes.filter(d => d.id !== id);
                state.solicitudes = state.solicitudes.filter(s => s.docenteId !== id);
                state.horario = state.horario.filter(h => h.docenteId !== id);
                renderCatalogs();
                renderSolicitudes();
                renderHorario();
                updateStats();
                showSuccess('Docente eliminado');
            }
        });
    };

    // ========== CRUD: Aulas ===========
    window.openAulaModal = (id = null) => {
        const a = id ? state.aulas.find(x => x.id === id) : null;
        openModal(a ? 'Editar Aula' : 'Nueva Aula', [
            { label: 'Clave', name: 'clave', value: a?.clave || '', required: true },
            { label: 'Capacidad', name: 'capacidad', type: 'number', value: a?.capacidad || '', required: true, min: 10, max: 60 },
            { label: 'Tipo', name: 'tipo', type: 'select', options: [
                { value: 'teoria', label: 'Teoría', selected: a?.tipo === 'teoria' },
                { value: 'laboratorio', label: 'Laboratorio', selected: a?.tipo === 'laboratorio' },
                { value: 'computo', label: 'Cómputo', selected: a?.tipo === 'computo' }
            ]}
        ], (data) => {
            const aula = {
                id: a?.id || crypto.randomUUID(),
                clave: data.get('clave'),
                capacidad: Number(data.get('capacidad')),
                tipo: data.get('tipo')
            };
            if (a) {
                Object.assign(a, aula);
                showSuccess('Aula actualizada');
            } else {
                state.aulas.push(aula);
                showSuccess('Aula creada');
            }
            renderCatalogs();
        });
    };

    window.editAula = (id) => window.openAulaModal(id);

    window.deleteAula = (id) => {
        const aula = state.aulas.find(a => a.id === id);
        Swal.fire({
            title: '¿Eliminar aula?',
            text: `Se eliminará "${aula.clave}" y sus solicitudes asociadas`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f87171'
        }).then(result => {
            if (result.isConfirmed) {
                state.aulas = state.aulas.filter(a => a.id !== id);
                state.solicitudes = state.solicitudes.filter(s => s.aulaId !== id);
                state.horario = state.horario.filter(h => h.aulaId !== id);
                renderCatalogs();
                renderSolicitudes();
                renderHorario();
                updateStats();
                showSuccess('Aula eliminada');
            }
        });
    };

    // ========== CRUD: Grupos ===========
    window.openGrupoModal = (id = null) => {
        const g = id ? state.grupos.find(x => x.id === id) : null;
        openModal(g ? 'Editar Grupo' : 'Nuevo Grupo', [
            { label: 'Clave', name: 'clave', value: g?.clave || '', required: true },
            { label: 'Semestre', name: 'semestre', type: 'number', value: g?.semestre || '', required: true, min: 1, max: 12 },
            { label: 'Turno', name: 'turno', type: 'select', options: [
                { value: 'matutino', label: 'Matutino', selected: g?.turno === 'matutino' },
                { value: 'vespertino', label: 'Vespertino', selected: g?.turno === 'vespertino' }
            ]},
            { label: 'Cupo', name: 'cupo', type: 'number', value: g?.cupo || '', required: true, min: 10, max: 60 }
        ], (data) => {
            const grupo = {
                id: g?.id || crypto.randomUUID(),
                clave: data.get('clave'),
                semestre: Number(data.get('semestre')),
                turno: data.get('turno'),
                cupo: Number(data.get('cupo'))
            };
            if (g) {
                Object.assign(g, grupo);
                showSuccess('Grupo actualizado');
            } else {
                state.grupos.push(grupo);
                showSuccess('Grupo creado');
            }
            renderCatalogs();
        });
    };

    window.editGrupo = (id) => window.openGrupoModal(id);

    window.deleteGrupo = (id) => {
        const grupo = state.grupos.find(g => g.id === id);
        Swal.fire({
            title: '¿Eliminar grupo?',
            text: `Se eliminará "${grupo.clave}" y sus solicitudes asociadas`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f87171'
        }).then(result => {
            if (result.isConfirmed) {
                state.grupos = state.grupos.filter(g => g.id !== id);
                state.solicitudes = state.solicitudes.filter(s => s.grupoId !== id);
                state.horario = state.horario.filter(h => h.grupoId !== id);
                renderCatalogs();
                renderSolicitudes();
                renderHorario();
                updateStats();
                showSuccess('Grupo eliminado');
            }
        });
    };

    // ========== CRUD: Solicitudes ===========
    window.openSolicitudModal = () => {
        if (!state.grupos.length || !state.materias.length || !state.docentes.length || !state.aulas.length) {
            Swal.fire('Error', 'Primero debes crear catálogos de grupos, materias, docentes y aulas', 'error');
            return;
        }
        
        openModal('Nueva Solicitud de Horario', [
            { label: 'Grupo', name: 'grupo', type: 'select', required: true, options: state.grupos.map(g => ({ value: g.id, label: g.clave })) },
            { label: 'Materia', name: 'materia', type: 'select', required: true, options: state.materias.map(m => ({ value: m.id, label: `${m.clave} - ${m.nombre}` })) },
            { label: 'Docente', name: 'docente', type: 'select', required: true, options: state.docentes.map(d => ({ value: d.id, label: d.nombre })) },
            { label: 'Aula', name: 'aula', type: 'select', required: true, options: state.aulas.map(a => ({ value: a.id, label: `${a.clave} (${a.tipo})` })) },
            { label: 'Horas requeridas/semana', name: 'horas', type: 'number', value: '', required: true, min: 1, max: 10 },
            { label: 'Días preferidos', name: 'dias', type: 'day-selector', options: DAYS, selected: [...DAYS] },
            { label: 'Horario preferido', name: 'horario', type: 'time-range', desde: '07:00', hasta: '18:00' }
        ], (data) => {
            const diasStr = data.get('dias');
            const solicitud = {
                id: crypto.randomUUID(),
                grupoId: data.get('grupo'),
                materiaId: data.get('materia'),
                docenteId: data.get('docente'),
                aulaId: data.get('aula'),
                horas: Number(data.get('horas')),
                dias: diasStr ? diasStr.split(',') : [...DAYS],
                desde: data.get('horario-desde'),
                hasta: data.get('horario-hasta')
            };
            state.solicitudes.push(solicitud);
            renderSolicitudes();
            updateStats();
            showSuccess('Solicitud creada');
        });
    };

    window.deleteSolicitud = (id) => {
        Swal.fire({
            title: '¿Eliminar solicitud?',
            text: 'Esta acción también eliminará las sesiones asignadas',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f87171'
        }).then(result => {
            if (result.isConfirmed) {
                state.solicitudes = state.solicitudes.filter(s => s.id !== id);
                state.horario = state.horario.filter(h => h.solicitudId !== id);
                renderSolicitudes();
                renderHorario();
                updateStats();
                showSuccess('Solicitud eliminada');
            }
        });
    };

    // ========== Backtracking Algorithm (Cython Backend) ===========
    async function generarHorario() {
        if (!state.solicitudes.length) {
            Swal.fire('Info', 'No hay solicitudes para asignar', 'info');
            return;
        }

        Swal.fire({
            title: 'Generando horario global...',
            html: `<p>Procesando <strong>${state.solicitudes.length} solicitudes</strong> de <strong>${new Set(state.solicitudes.map(s => s.grupoId)).size} grupos</strong></p>
                   <p style="color:#94a3b8;font-size:0.9rem">Usando backtracking con Cython</p>
                   <small style="color:#94a3b8">El algoritmo garantiza que no haya conflictos de horarios entre docentes, grupos y aulas</small>`,
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            // Preparar datos para el backend de Cython
            const payload = {
                solicitudes: state.solicitudes,
                docentes: state.docentes,
                grupos: state.grupos,
                days: DAYS
            };

            // Llamar al servidor Python/Cython
            const response = await fetch('http://localhost:5000/api/generar-horario', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error('Error en el servidor de backtracking');
            }

            const resultado = await response.json();
            
            Swal.close();
            
            if (resultado.success) {
                state.horario = resultado.horario;
                renderHorario();
                validarConflictos();
                updateStats();
                showSuccess('Horario generado exitosamente con Cython');
            } else {
                Swal.fire('Atención', 'No se pudo asignar toda la carga. Revisa las restricciones.', 'warning');
            }
        } catch (error) {
            Swal.close();
            console.error('Error al generar horario:', error);
            
            // Fallback a JavaScript si el servidor no está disponible
            Swal.fire({
                title: 'Servidor Cython no disponible',
                text: '¿Usar algoritmo JavaScript como respaldo?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sí, usar JS',
                cancelButtonText: 'Cancelar'
            }).then(result => {
                if (result.isConfirmed) {
                    generarHorarioFallback();
                }
            });
        }
    }

    // Fallback JavaScript implementation
    function generarHorarioFallback() {
        Swal.fire({
            title: 'Generando horario global...',
            html: `<p>Procesando <strong>${state.solicitudes.length} solicitudes</strong> de <strong>${new Set(state.solicitudes.map(s => s.grupoId)).size} grupos</strong></p>
                   <p style="color:#94a3b8;font-size:0.9rem">Usando algoritmo JavaScript</p>
                   <small style="color:#94a3b8">Garantizando no conflictos entre docentes, grupos y aulas</small>`,
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        setTimeout(() => {
            const ordenadas = [...state.solicitudes].sort((a, b) => b.horas - a.horas);
            const nuevo = [];
            const exito = tryAssign(0, ordenadas, nuevo);
            
            state.horario = nuevo;
            renderHorario();
            validarConflictos();
            updateStats();
            
            Swal.close();
            if (exito) {
                showSuccess('Horario generado con JavaScript');
            } else {
                Swal.fire('Atención', 'No se pudo asignar toda la carga. Revisa las restricciones.', 'warning');
            }
        }, 100);
    }

    function tryAssign(index, solicitudes, horarioActual) {
        if (index >= solicitudes.length) return true;
        
        const sol = solicitudes[index];
        const docente = state.docentes.find(d => d.id === sol.docenteId);
        const grupo = state.grupos.find(g => g.id === sol.grupoId);
        
        const candidatos = [];
        DAYS.forEach(day => {
            if (!sol.dias.includes(day)) return;
            if (!docente.dias.includes(day)) return;
            
            HOURS.forEach(hour => {
                if (!isWithinWindow(hour, sol.desde, sol.hasta)) return;
                if (!isWithinWindow(hour, docente.desde, docente.hasta)) return;
                if (!respetaTurno(grupo, hour)) return;
                candidatos.push({ day, hour });
            });
        });

        candidatos.sort(() => Math.random() - 0.5);

        function backtrackSession(startIdx, sesiones, parcial) {
            if (sesiones === sol.horas) {
                horarioActual.push(...parcial);
                return true;
            }

            for (let i = startIdx; i < candidatos.length; i++) {
                const slot = candidatos[i];
                const conflictos = [...horarioActual, ...parcial];
                
                // Validar que no haya conflictos de tiempo
                const docenteBusy = conflictos.some(h => h.day === slot.day && h.hour === slot.hour && h.docenteId === sol.docenteId);
                const grupoBusy = conflictos.some(h => h.day === slot.day && h.hour === slot.hour && h.grupoId === sol.grupoId);
                const aulaBusy = conflictos.some(h => h.day === slot.day && h.hour === slot.hour && h.aulaId === sol.aulaId);
                
                if (docenteBusy || grupoBusy || aulaBusy) continue;

                // Validar que el mismo docente no dé más de 2 clases al mismo grupo en el mismo día
                const sameDocenteGroupDay = conflictos.filter(h => 
                    h.day === slot.day && 
                    h.grupoId === sol.grupoId && 
                    h.docenteId === sol.docenteId
                ).length;
                
                if (sameDocenteGroupDay >= 2) continue;

                parcial.push({
                    id: crypto.randomUUID(),
                    solicitudId: sol.id,
                    grupoId: sol.grupoId,
                    materiaId: sol.materiaId,
                    docenteId: sol.docenteId,
                    aulaId: sol.aulaId,
                    day: slot.day,
                    hour: slot.hour
                });

                if (backtrackSession(i + 1, sesiones + 1, parcial)) return true;
                parcial.pop();
            }
            return false;
        }

        if (!backtrackSession(0, 0, [])) return false;
        return tryAssign(index + 1, solicitudes, horarioActual);
    }

    function isWithinWindow(hour, desde, hasta) {
        const [dH] = desde.split(':').map(Number);
        const [hH] = hasta.split(':').map(Number);
        return hour >= dH && hour < hH;
    }

    function respetaTurno(grupo, hour) {
        return grupo.turno === 'matutino' ? hour < 15 : hour >= 12;
    }

    // ========== Validation ===========
    function validarConflictos() {
        const incidencias = [];
        const mapa = {};

        state.horario.forEach(h => {
            const key = `${h.day}-${h.hour}`;
            if (!mapa[key]) mapa[key] = { docentes: {}, grupos: {}, aulas: {}, slots: [] };
            mapa[key].slots.push(h);
            mapa[key].docentes[h.docenteId] = (mapa[key].docentes[h.docenteId] || 0) + 1;
            mapa[key].grupos[h.grupoId] = (mapa[key].grupos[h.grupoId] || 0) + 1;
            mapa[key].aulas[h.aulaId] = (mapa[key].aulas[h.aulaId] || 0) + 1;
        });

        Object.entries(mapa).forEach(([key, m]) => {
            const dups = [
                ...Object.entries(m.docentes).filter(([, c]) => c > 1).map(([id]) => `Docente ${getNombre('docentes', id)}`),
                ...Object.entries(m.grupos).filter(([, c]) => c > 1).map(([id]) => `Grupo ${getNombre('grupos', id)}`),
                ...Object.entries(m.aulas).filter(([, c]) => c > 1).map(([id]) => `Aula ${getNombre('aulas', id)}`)
            ];
            if (dups.length) {
                incidencias.push(`<i class="bi bi-x-circle"></i> ${key.replace('-', ' ')}:00 - Traslape: ${dups.join(', ')}`);
            }
        });

        state.solicitudes.forEach(s => {
            const asignadas = state.horario.filter(h => h.solicitudId === s.id).length;
            if (asignadas < s.horas) {
                incidencias.push(`<i class="bi bi-exclamation-triangle"></i> Faltan ${s.horas - asignadas}h para ${getNombre('grupos', s.grupoId)} / ${getNombre('materias', s.materiaId)}`);
            }
        });

        const panel = el('panel-incidencias');
        if (!incidencias.length) {
            panel.innerHTML = '';
        } else {
            panel.innerHTML = incidencias.map(i => `<div class="incidencia">${i}</div>`).join('');
        }
        
        el('stat-incidencias').textContent = incidencias.length;
    }

    // ========== Stats ===========
    function updateStats() {
        const sesiones = state.horario.length;
        const totalRequerido = state.solicitudes.reduce((a, s) => a + s.horas, 0);
        const cobertura = totalRequerido ? Math.round((sesiones / totalRequerido) * 100) : 0;
        el('stat-sesiones').textContent = sesiones;
        el('stat-cobertura').textContent = `${cobertura}%`;
    }

    // ========== Export ===========
    function exportJSON() {
        const data = {
            catalogos: { materias: state.materias, docentes: state.docentes, aulas: state.aulas, grupos: state.grupos },
            solicitudes: state.solicitudes,
            horario: state.horario
        };
        download('horario.json', JSON.stringify(data, null, 2));
        showSuccess('JSON exportado');
    }

    function exportCSV() {
        const header = 'dia,hora,grupo,materia,docente,aula';
        const rows = state.horario.map(h => [
            h.day, h.hour,
            getNombre('grupos', h.grupoId),
            getNombre('materias', h.materiaId),
            getNombre('docentes', h.docenteId),
            getNombre('aulas', h.aulaId)
        ].join(','));
        download('horario.csv', [header, ...rows].join('\n'));
        showSuccess('CSV exportado');
    }

    function exportPDF() {
        try {
            const { jsPDF } = window.jspdf;
            
            if (!state.grupos.length) {
                Swal.fire('Info', 'No hay grupos para exportar', 'info');
                return;
            }

            console.log('Iniciando exportación PDF...');

            // Crear PDF en orientación horizontal (landscape)
            const doc = new jsPDF({
                orientation: 'landscape',
                unit: 'mm',
                format: 'letter'
            });

            let isFirstPage = true;

            // Generar una página por cada grupo
            state.grupos.forEach((grupo, index) => {
                console.log(`Generando página ${index + 1} para grupo ${grupo.clave}`);
            if (!isFirstPage) {
                doc.addPage();
            }
            isFirstPage = false;

            // Filtrar horario del grupo
            const horarioGrupo = state.horario.filter(h => h.grupoId === grupo.id);

            // ==================== ENCABEZADO SUPERIOR ====================
            // Logo y títulos (simulado con texto)
            doc.setFontSize(9);
            doc.setTextColor(0, 0, 0);
            doc.setFont(undefined, 'bold');
            doc.text('Universidad Politécnica de Victoria', 14, 10);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(8);
            doc.text('Secretaría de Educación', 14, 14);
            
            // Título principal
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('HORARIO DE CLASES', 140, 12, { align: 'center' });

            // ==================== INFORMACIÓN DEL GRUPO ====================
            const startInfoY = 20;
            doc.setFontSize(9);
            doc.setFont(undefined, 'normal');
            
            // Información en dos columnas
            doc.setFont(undefined, 'bold');
            doc.text('Grupo:', 14, startInfoY);
            doc.setFont(undefined, 'normal');
            doc.text(grupo.clave, 35, startInfoY);
            
            doc.setFont(undefined, 'bold');
            doc.text('Matrícula:', 14, startInfoY + 5);
            doc.setFont(undefined, 'normal');
            doc.text(grupo.id.substring(0, 10), 35, startInfoY + 5);
            
            doc.setFont(undefined, 'bold');
            doc.text('Periodo Escolar:', 14, startInfoY + 10);
            doc.setFont(undefined, 'normal');
            doc.text('ENERO-ABRIL 2025', 35, startInfoY + 10);
            
            doc.setFont(undefined, 'bold');
            doc.text('Programa académico:', 14, startInfoY + 15);
            doc.setFont(undefined, 'normal');
            doc.text('INGENIERÍA EN TECNOLOGÍAS DE LA INFORMACIÓN', 35, startInfoY + 15);
            
            doc.setFont(undefined, 'bold');
            doc.text('Plan de Estudio:', 14, startInfoY + 20);
            doc.setFont(undefined, 'normal');
            doc.text('ITI-2024', 35, startInfoY + 20);
            
            doc.setFont(undefined, 'bold');
            doc.text('Sede:', 220, startInfoY + 20);
            doc.setFont(undefined, 'normal');
            doc.text('VICTORIA', 232, startInfoY + 20);

            // Línea separadora
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.5);
            doc.line(14, startInfoY + 24, 266, startInfoY + 24);

            // ==================== TABLA DE HORARIOS ====================
            const tableStartY = startInfoY + 28;
            const cellHeight = 14;
            const colWidths = {
                materia: 50,
                profesor: 40,
                grupo: 18,
                lunes: 20,
                martes: 20,
                miercoles: 20,
                jueves: 20,
                viernes: 20,
                sabado: 18
            };

            // Encabezados de la tabla
            doc.setFillColor(240, 240, 240);
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.5);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(9);
            doc.setTextColor(0, 0, 0);

            // Headers
            const headers = [
                { text: 'Materias', width: colWidths.materia },
                { text: 'Profesor', width: colWidths.profesor },
                { text: 'Grupo', width: colWidths.grupo },
                { text: 'Lunes', width: colWidths.lunes },
                { text: 'Martes', width: colWidths.martes },
                { text: 'Miércoles', width: colWidths.miercoles },
                { text: 'Jueves', width: colWidths.jueves },
                { text: 'Viernes', width: colWidths.viernes },
                { text: 'Sábado', width: colWidths.sabado }
            ];

            let currentX = 14;
            headers.forEach(header => {
                if (header.width > 0) {
                    doc.setFillColor(240, 240, 240);
                    doc.rect(currentX, tableStartY, header.width, cellHeight, 'FD');
                    doc.text(header.text, currentX + (header.width / 2), tableStartY + 9, { align: 'center' });
                    currentX += header.width;
                }
            });

            // Agrupar horario por materia
            const materiaMap = {};
            horarioGrupo.forEach(h => {
                const key = `${h.materiaId}-${h.docenteId}`;
                if (!materiaMap[key]) {
                    materiaMap[key] = {
                        materia: getNombre('materias', h.materiaId),
                        docente: getNombre('docentes', h.docenteId),
                        grupo: grupo.clave,
                        dias: { Lunes: [], Martes: [], Miércoles: [], Jueves: [], Viernes: [], Sábado: [] }
                    };
                }
                materiaMap[key].dias[h.day].push(h.hour);
            });

            // Renderizar filas
            let currentY = tableStartY + cellHeight;
            doc.setFont(undefined, 'normal');
            doc.setFontSize(8);

            Object.values(materiaMap).forEach(item => {
                currentX = 14;

                // Materia
                if (colWidths.materia > 0) {
                    doc.setFillColor(255, 255, 255);
                    doc.rect(currentX, currentY, colWidths.materia, cellHeight, 'FD');
                    const materiaLines = doc.splitTextToSize(item.materia, colWidths.materia - 4);
                    doc.setFont(undefined, 'bold');
                    doc.text(materiaLines.slice(0, 2), currentX + 2, currentY + 5);
                    doc.setFont(undefined, 'normal');
                    currentX += colWidths.materia;
                }

                // Profesor
                if (colWidths.profesor > 0) {
                    doc.setFillColor(255, 255, 255);
                    doc.rect(currentX, currentY, colWidths.profesor, cellHeight, 'FD');
                    const profLines = doc.splitTextToSize(item.docente, colWidths.profesor - 4);
                    doc.text(profLines.slice(0, 2), currentX + 2, currentY + 5);
                    currentX += colWidths.profesor;
                }

                // Grupo
                if (colWidths.grupo > 0) {
                    doc.setFillColor(255, 255, 255);
                    doc.rect(currentX, currentY, colWidths.grupo, cellHeight, 'FD');
                    doc.text(item.grupo, currentX + (colWidths.grupo / 2), currentY + 9, { align: 'center' });
                    currentX += colWidths.grupo;
                }

                // Días de la semana
                ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].forEach(dia => {
                    const width = dia === 'Sábado' ? colWidths.sabado : colWidths[dia.toLowerCase()];
                    if (width > 0) {
                        doc.setFillColor(255, 255, 255);
                        doc.rect(currentX, currentY, width, cellHeight, 'FD');
                        
                        if (item.dias[dia] && item.dias[dia].length > 0) {
                            const horas = item.dias[dia].sort((a, b) => a - b);
                            doc.setFontSize(7);
                            let textY = currentY + 4;
                            horas.slice(0, 3).forEach(h => {
                                doc.text(`${h}:00-${h + 1}:00`, currentX + (width / 2), textY, { align: 'center' });
                                textY += 3;
                            });
                            doc.setFontSize(8);
                        }
                        
                        currentX += width;
                    }
                });

                currentY += cellHeight;
            });

            // ==================== PIE DE PÁGINA ====================
            doc.setFontSize(7);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(100, 100, 100);
            
            const footerY = 195;
            doc.text('UNIVERSIDAD POLITÉCNICA DE VICTORIA', 14, footerY);
            doc.text(`Total de horas: ${horarioGrupo.length}`, 140, footerY, { align: 'center' });
            doc.text(`Página ${index + 1} de ${state.grupos.length}`, 252, footerY);
            });

            console.log('Guardando PDF...');
            doc.save('horarios-ITI.pdf');
            showSuccess(`PDF generado con ${state.grupos.length} horarios`);
        } catch (error) {
            console.error('Error al exportar PDF:', error);
            Swal.fire('Error', `No se pudo generar el PDF: ${error.message}`, 'error');
        }
    }

    function download(filename, content) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ========== Role Management ===========
    function setRole(role) {
        state.role = role;
        const editable = role === 'coordinacion';
        
        document.querySelectorAll('.btn.primary').forEach(btn => {
            if (!['btn-validar', 'btn-export-json', 'btn-export-csv', 'btn-export-pdf'].includes(btn.id)) {
                btn.disabled = !editable;
            }
        });
        
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.style.display = editable ? 'inline-block' : 'none';
        });
    }

    // ========== Notifications ===========
    function showSuccess(message) {
        Swal.fire({
            icon: 'success',
            title: message,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
    }

    // ========== Seed Data ===========
    async function loadSeedData() {
        try {
            console.log('🔄 Cargando seed_data.json...');
            const resp = await fetch('seed_data.json');
            if (!resp.ok) throw new Error('seed_data.json no disponible');
            const data = await resp.json();
            const cat = data.catalogos || {};

            state.materias = cat.materias || [];
            state.docentes = cat.docentes || [];
            state.aulas = cat.aulas || [];
            state.grupos = cat.grupos || [];
            state.solicitudes = data.solicitudes || [];
            state.horario = data.horario || [];
            
            console.log('✅ Datos cargados:', {
                materias: state.materias.length,
                docentes: state.docentes.length,
                aulas: state.aulas.length,
                grupos: state.grupos.length,
                solicitudes: state.solicitudes.length,
                horario: state.horario.length
            });
            
            updateStats();
        } catch (err) {
            console.error('❌ Error al cargar seed JSON:', err);
            console.warn('Usando datos de ejemplo...');
            seedFallback();
        }
    }

    function seedFallback() {
        state.materias.push(
            { id: crypto.randomUUID(), clave: 'ITI-602', nombre: 'Algoritmos Avanzados', semestre: 6, horas: 4 },
            { id: crypto.randomUUID(), clave: 'ITI-502', nombre: 'Bases de Datos', semestre: 5, horas: 3 }
        );
        state.docentes.push(
            { id: crypto.randomUUID(), nombre: 'Ana Ruiz', correo: 'ana@uni.mx', dias: [...DAYS], desde: '07:00', hasta: '14:00' },
            { id: crypto.randomUUID(), nombre: 'Luis Pérez', correo: 'luis@uni.mx', dias: [...DAYS], desde: '10:00', hasta: '18:00' }
        );
        state.aulas.push(
            { id: crypto.randomUUID(), clave: 'A-101', capacidad: 40, tipo: 'teoria' },
            { id: crypto.randomUUID(), clave: 'LAB-3', capacidad: 30, tipo: 'computo' }
        );
        state.grupos.push(
            { id: crypto.randomUUID(), clave: 'ITI-602', semestre: 6, turno: 'matutino', cupo: 35 },
            { id: crypto.randomUUID(), clave: 'ITI-502', semestre: 5, turno: 'vespertino', cupo: 32 }
        );
    }

    // ========== Init ===========
    async function init() {
        await loadSeedData();
        initNavigation();
        renderCatalogs();
        renderSolicitudes();
        renderHorario();
        updateStats();
        updateSelects();
        
        el('vista-tipo').addEventListener('change', updateSelects);
        el('vista-id').addEventListener('change', renderHorario);
        el('btn-generar').addEventListener('click', generarHorario);
        el('btn-validar').addEventListener('click', validarConflictos);
        el('btn-limpiar').addEventListener('click', () => {
            Swal.fire({
                title: '¿Limpiar horario?',
                text: 'Se eliminarán todas las asignaciones',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sí, limpiar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#f87171'
            }).then(result => {
                if (result.isConfirmed) {
                    state.horario = [];
                    renderHorario();
                    validarConflictos();
                    updateStats();
                    showSuccess('Horario limpiado');
                }
            });
        });
        el('btn-export-json').addEventListener('click', exportJSON);
        el('btn-export-csv').addEventListener('click', exportCSV);
        el('btn-export-pdf').addEventListener('click', exportPDF);
        
        document.querySelectorAll('input[name="role"]').forEach(r => {
            r.addEventListener('change', (e) => setRole(e.target.value));
        });
        
        el('modal-close').addEventListener('click', closeModal);
        el('modal-main').addEventListener('click', (e) => {
            if (e.target.id === 'modal-main') closeModal();
        });
        
        setRole('coordinacion');
    }

    document.addEventListener('DOMContentLoaded', init);
})();
