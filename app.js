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
        if (catalog === 'grupos') return item.clave;
        return '';
    }

    function updateSelects() {
        el('vista-id').innerHTML = '';
        const tipo = el('vista-tipo').value;
        let items = [];
        if (tipo === 'grupo') items = state.grupos;
        if (tipo === 'docente') items = state.docentes;
        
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
        if (!state.grupos.length || !state.materias.length || !state.docentes.length) {
            Swal.fire('Error', 'Primero debes crear catálogos de grupos, materias y docentes', 'error');
            return;
        }
        
        openModal('Nueva Solicitud de Horario', [
            { label: 'Grupo', name: 'grupo', type: 'select', required: true, options: state.grupos.map(g => ({ value: g.id, label: g.clave })) },
            { label: 'Materia', name: 'materia', type: 'select', required: true, options: state.materias.map(m => ({ value: m.id, label: `${m.clave} - ${m.nombre}` })) },
            { label: 'Docente', name: 'docente', type: 'select', required: true, options: state.docentes.map(d => ({ value: d.id, label: d.nombre })) },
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
                   <small style="color:#94a3b8">El algoritmo garantiza que no haya conflictos de horarios entre docentes y grupos</small>`,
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

            // Llamar al servidor Python/Cython con timeout de 30 segundos
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000);
            
            const response = await fetch('http://localhost:5000/api/generar-horario', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error('Error en el servidor de backtracking');
            }

            const resultado = await response.json();
            
            Swal.close();
            
            // Aceptar soluciones parciales
            if (resultado.horario && resultado.horario.length > 0) {
                state.horario = resultado.horario;
                renderHorario();
                validarConflictos();
                updateStats();
                
                // Usar estadísticas del backend si están disponibles
                const stats = resultado.stats || {};
                const sesionesGeneradas = stats.sesiones_asignadas || resultado.horario.length;
                const sesionesRequeridas = stats.sesiones_requeridas || state.solicitudes.reduce((sum, s) => sum + s.horas, 0);
                const porcentajeCobertura = stats.porcentaje_completitud || Math.round((sesionesGeneradas / sesionesRequeridas) * 100);
                const solicitudesAsignadas = new Set(resultado.horario.map(h => h.solicitudId)).size;
                const totalSolicitudes = state.solicitudes.length;
                
                // Calcular grupos con horario
                const gruposConHorario = new Set(resultado.horario.map(h => h.grupoId));
                const totalGrupos = state.grupos.length;
                
                if (resultado.success && porcentajeCobertura >= 95) {
                    Swal.fire({
                        title: '✅ Horario generado exitosamente',
                        html: `
                            <div style="text-align:left;padding:10px;">
                                <p><strong>📊 Resumen de asignación:</strong></p>
                                <ul style="list-style:none;padding:0;">
                                    <li>👥 Grupos con horario: <strong>${gruposConHorario.size}/${totalGrupos}</strong></li>
                                    <li>✅ Solicitudes asignadas: <strong>${solicitudesAsignadas}/${totalSolicitudes}</strong></li>
                                    <li>📅 Sesiones generadas: <strong>${sesionesGeneradas}/${sesionesRequeridas}</strong></li>
                                    <li>📈 Cobertura: <strong style="color:#10b981;">${porcentajeCobertura}%</strong></li>
                                </ul>
                            </div>
                        `,
                        icon: 'success',
                        confirmButtonText: 'Ver horario generado'
                    });
                } else {
                    // Mostrar resultado parcial con detalles
                    Swal.fire({
                        title: '⚠️ Solución parcial generada',
                        html: `
                            <div style="text-align:left;padding:10px;">
                                <p><strong>📊 Resumen de asignación:</strong></p>
                                <ul style="list-style:none;padding:0;">
                                    <li>👥 Grupos con horario: <strong>${gruposConHorario.size}/${totalGrupos}</strong></li>
                                    <li>✅ Solicitudes asignadas: <strong>${solicitudesAsignadas}/${totalSolicitudes}</strong></li>
                                    <li>📅 Sesiones generadas: <strong>${sesionesGeneradas}/${sesionesRequeridas}</strong></li>
                                    <li>📈 Cobertura: <strong style="color:#${porcentajeCobertura >= 70 ? 'f59e0b' : 'ef4444'};">${porcentajeCobertura}%</strong></li>
                                </ul>
                                <p style="margin-top:15px;color:#64748b;font-size:0.9rem;">
                                    El algoritmo no pudo asignar todas las solicitudes debido a restricciones de disponibilidad, turnos o conflictos de horario.
                                </p>
                                <p style="color:#64748b;font-size:0.9rem;">
                                    <strong>Sugerencia:</strong> Revisa la disponibilidad de los docentes y las restricciones de turno en la sección de Validación.
                                </p>
                            </div>
                        `,
                        icon: 'warning',
                        confirmButtonText: 'Ver horario generado'
                    });
                }
            } else {
                Swal.fire({
                    title: '❌ No se pudo generar ningún horario',
                    text: 'Las restricciones son demasiado estrictas. Verifica la disponibilidad de docentes, días y horarios.',
                    icon: 'error'
                });
            }
        } catch (error) {
            Swal.close();
            console.error('Error al generar horario:', error);
            
            // Mostrar error si el servidor no está disponible
            const errorMsg = error.name === 'AbortError' 
                ? 'El proceso tardó más de 30 segundos. Intenta reducir el número de solicitudes o verifica las restricciones.'
                : 'El servidor de backtracking no está disponible. Asegúrate de que el servidor Flask esté corriendo en http://localhost:5000';
            
            Swal.fire({
                title: 'Error al generar horario',
                text: errorMsg,
                icon: 'error',
                confirmButtonText: 'Entendido'
            });
        }
    }





    // ========== Validation ===========
    function validarConflictos() {
        const incidencias = [];
        const mapa = {};

        state.horario.forEach(h => {
            const key = `${h.day}-${h.hour}`;
            if (!mapa[key]) mapa[key] = { docentes: {}, grupos: {}, slots: [] };
            mapa[key].slots.push(h);
            mapa[key].docentes[h.docenteId] = (mapa[key].docentes[h.docenteId] || 0) + 1;
            mapa[key].grupos[h.grupoId] = (mapa[key].grupos[h.grupoId] || 0) + 1;
        });

        Object.entries(mapa).forEach(([key, m]) => {
            const dups = [
                ...Object.entries(m.docentes).filter(([, c]) => c > 1).map(([id]) => `Docente ${getNombre('docentes', id)}`),
                ...Object.entries(m.grupos).filter(([, c]) => c > 1).map(([id]) => `Grupo ${getNombre('grupos', id)}`)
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
            catalogos: { materias: state.materias, docentes: state.docentes, grupos: state.grupos },
            solicitudes: state.solicitudes,
            horario: state.horario
        };
        download('horario.json', JSON.stringify(data, null, 2));
        showSuccess('JSON exportado');
    }

    function exportCSV() {
        const header = 'dia,hora,grupo,materia,docente';
        const rows = state.horario.map(h => [
            h.day, h.hour,
            getNombre('grupos', h.grupoId),
            getNombre('materias', h.materiaId),
            getNombre('docentes', h.docenteId)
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

            // ==================== ENCABEZADO SUPERIOR CON ESTILO ====================
            // Banda superior con color institucional
            doc.setFillColor(0, 51, 102); // Azul oscuro
            doc.rect(0, 0, 280, 25, 'F');
            
            // Logo y títulos en blanco
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(16);
            doc.setFont(undefined, 'bold');
            doc.text('UNIVERSIDAD POLITÉCNICA DE VICTORIA', 140, 9, { align: 'center' });
            
            doc.setFontSize(11);
            doc.setFont(undefined, 'normal');
            doc.text('Secretaría de Educación Pública', 140, 15, { align: 'center' });
            
            doc.setFontSize(13);
            doc.setFont(undefined, 'bold');
            doc.text('HORARIO DE CLASES', 140, 21, { align: 'center' });

            // ==================== INFORMACIÓN DEL GRUPO EN CAJA ====================
            const startInfoY = 30;
            
            // Caja de información con fondo gris claro
            doc.setFillColor(245, 245, 245);
            doc.setDrawColor(200, 200, 200);
            doc.setLineWidth(0.3);
            doc.rect(14, startInfoY, 252, 28, 'FD');
            
            // Información en grid de 2 columnas
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(10);
            const infoStartX = 18;
            const infoStartY = startInfoY + 6;
            const colGap = 126;
            
            // Columna izquierda
            doc.setFont(undefined, 'bold');
            doc.text('Grupo:', infoStartX, infoStartY);
            doc.setFont(undefined, 'normal');
            doc.text(grupo.clave, infoStartX + 25, infoStartY);
            
            doc.setFont(undefined, 'bold');
            doc.text('Turno:', infoStartX, infoStartY + 7);
            doc.setFont(undefined, 'normal');
            doc.text(grupo.turno.charAt(0).toUpperCase() + grupo.turno.slice(1), infoStartX + 25, infoStartY + 7);
            
            doc.setFont(undefined, 'bold');
            doc.text('Cuatrimestre:', infoStartX, infoStartY + 14);
            doc.setFont(undefined, 'normal');
            doc.text(grupo.semestre.toString(), infoStartX + 25, infoStartY + 14);
            
            // Columna derecha
            doc.setFont(undefined, 'bold');
            doc.text('Periodo:', infoStartX + colGap, infoStartY);
            doc.setFont(undefined, 'normal');
            doc.text('Enero-Abril 2025', infoStartX + colGap + 25, infoStartY);
            
            doc.setFont(undefined, 'bold');
            doc.text('Programa:', infoStartX + colGap, infoStartY + 7);
            doc.setFont(undefined, 'normal');
            const programaText = doc.splitTextToSize('Ingeniería en TI', 90);
            doc.text(programaText, infoStartX + colGap + 25, infoStartY + 7);
            
            doc.setFont(undefined, 'bold');
            doc.text('Sede:', infoStartX + colGap, infoStartY + 14);
            doc.setFont(undefined, 'normal');
            doc.text('Victoria, Tamaulipas', infoStartX + colGap + 25, infoStartY + 14);

            // ==================== TABLA DE HORARIOS MEJORADA ====================
            const tableStartY = startInfoY + 34;
            const cellHeight = 12;
            const colWidths = {
                materia: 55,
                profesor: 45,
                lunes: 24,
                martes: 24,
                miercoles: 24,
                jueves: 24,
                viernes: 24
            };

            // Encabezados de la tabla con degradado
            doc.setFillColor(70, 130, 180); // Azul acero
            doc.setDrawColor(50, 50, 50);
            doc.setLineWidth(0.4);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(9);
            doc.setTextColor(255, 255, 255);

            const headers = [
                { text: 'Materia', width: colWidths.materia },
                { text: 'Docente', width: colWidths.profesor },
                { text: 'Lunes', width: colWidths.lunes },
                { text: 'Martes', width: colWidths.martes },
                { text: 'Miércoles', width: colWidths.miercoles },
                { text: 'Jueves', width: colWidths.jueves },
                { text: 'Viernes', width: colWidths.viernes }
            ];

            let currentX = 14;
            headers.forEach(header => {
                doc.rect(currentX, tableStartY, header.width, cellHeight, 'FD');
                doc.text(header.text, currentX + (header.width / 2), tableStartY + 8, { align: 'center' });
                currentX += header.width;
            });

            // Agrupar horario por materia
            const materiaMap = {};
            horarioGrupo.forEach(h => {
                const key = `${h.materiaId}-${h.docenteId}`;
                if (!materiaMap[key]) {
                    materiaMap[key] = {
                        materia: getNombre('materias', h.materiaId),
                        docente: getNombre('docentes', h.docenteId),
                        dias: { Lunes: [], Martes: [], Miércoles: [], Jueves: [], Viernes: [] }
                    };
                }
                materiaMap[key].dias[h.day].push(h.hour);
            });

            // Renderizar filas con colores alternados
            let currentY = tableStartY + cellHeight;
            doc.setFont(undefined, 'normal');
            doc.setFontSize(8);
            doc.setTextColor(0, 0, 0);
            let rowIndex = 0;

            Object.values(materiaMap).forEach(item => {
                currentX = 14;
                
                // Alternar color de fondo
                const bgColor = rowIndex % 2 === 0 ? [255, 255, 255] : [250, 250, 250];
                rowIndex++;

                // Materia
                doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
                doc.rect(currentX, currentY, colWidths.materia, cellHeight, 'FD');
                const materiaLines = doc.splitTextToSize(item.materia, colWidths.materia - 4);
                doc.setFont(undefined, 'bold');
                doc.text(materiaLines.slice(0, 2), currentX + 2, currentY + 5);
                doc.setFont(undefined, 'normal');
                currentX += colWidths.materia;

                // Profesor
                doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
                doc.rect(currentX, currentY, colWidths.profesor, cellHeight, 'FD');
                const profLines = doc.splitTextToSize(item.docente, colWidths.profesor - 4);
                doc.setFontSize(7);
                doc.text(profLines.slice(0, 2), currentX + 2, currentY + 5);
                doc.setFontSize(8);
                currentX += colWidths.profesor;

                // Días de la semana
                ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].forEach(dia => {
                    const diaKey = dia.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                    const width = colWidths[diaKey];
                    doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
                    doc.rect(currentX, currentY, width, cellHeight, 'FD');
                    
                    if (item.dias[dia] && item.dias[dia].length > 0) {
                        const horas = item.dias[dia].sort((a, b) => a - b);
                        doc.setFontSize(7);
                        doc.setFont(undefined, 'bold');
                        doc.setTextColor(0, 51, 102); // Azul para horarios
                        let textY = currentY + 4;
                        horas.slice(0, 3).forEach(h => {
                            const horaInicio = `${h}:00`.padStart(5, '0');
                            const horaFin = `${h + 1}:00`.padStart(5, '0');
                            doc.text(`${horaInicio}`, currentX + (width / 2), textY, { align: 'center' });
                            textY += 3;
                        });
                        doc.setTextColor(0, 0, 0);
                        doc.setFont(undefined, 'normal');
                        doc.setFontSize(8);
                    }
                    
                    currentX += width;
                });

                currentY += cellHeight;
            });

            // ==================== PIE DE PÁGINA ====================
            const footerY = 195;
            doc.setDrawColor(200, 200, 200);
            doc.setLineWidth(0.3);
            doc.line(14, footerY, 266, footerY);
            
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.setFont(undefined, 'italic');
            const fecha = new Date().toLocaleDateString('es-MX', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            doc.text(`Generado el ${fecha}`, 14, footerY + 5);
            doc.text(`Página ${index + 1} de ${state.grupos.length}`, 266, footerY + 5, { align: 'right' });
            
            // Total de materias
            const totalMaterias = Object.keys(materiaMap).length;
            doc.setFont(undefined, 'bold');
            doc.setTextColor(0, 51, 102);
            doc.text(`Total de materias: ${totalMaterias}`, 140, footerY + 5, { align: 'center' });
            doc.setTextColor(0, 0, 0);
            doc.setFont(undefined, 'normal');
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
            state.grupos = cat.grupos || [];
            state.solicitudes = data.solicitudes || [];
            // No cargar horarios automáticamente
            state.horario = [];
            
            console.log('✅ Datos cargados:', {
                materias: state.materias.length,
                docentes: state.docentes.length,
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
        el('btn-visualizar-grafo').addEventListener('click', visualizarGrafo);
        
        document.querySelectorAll('input[name="role"]').forEach(r => {
            r.addEventListener('change', (e) => setRole(e.target.value));
        });
        
        el('modal-close').addEventListener('click', closeModal);
        el('modal-main').addEventListener('click', (e) => {
            if (e.target.id === 'modal-main') closeModal();
        });

        // Modal de grafo
        el('modal-grafo-close').addEventListener('click', () => {
            el('modal-grafo').style.display = 'none';
        });
        el('modal-grafo').addEventListener('click', (e) => {
            if (e.target.id === 'modal-grafo') el('modal-grafo').style.display = 'none';
        });
        
        setRole('coordinacion');
    }

    // ==================== VISUALIZACIÓN DE GRAFO ====================
    let grafoSimulation = null;

    function visualizarGrafo() {
        if (!state.horario || state.horario.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin Datos',
                text: 'No hay horarios generados para visualizar',
                confirmButtonColor: '#4A90E2'
            });
            return;
        }

        el('modal-grafo').style.display = 'flex';
        renderGrafo();
    }

    function renderGrafo() {
        const container = el('grafo-container');
        container.innerHTML = '';

        const width = container.clientWidth;
        const height = container.clientHeight;

        // Crear datos del grafo
        const nodes = [];
        const links = [];
        const nodeMap = new Map();

        // Agregar nodos de grupos
        state.grupos.forEach(grupo => {
            const node = {
                id: `grupo-${grupo.id}`,
                label: grupo.clave,
                type: 'grupo',
                data: grupo
            };
            nodes.push(node);
            nodeMap.set(node.id, node);
        });

        // Agregar nodos de materias
        state.materias.forEach(materia => {
            const node = {
                id: `materia-${materia.id}`,
                label: materia.nombre,
                type: 'materia',
                data: materia
            };
            nodes.push(node);
            nodeMap.set(node.id, node);
        });

        // Agregar nodos de docentes
        state.docentes.forEach(docente => {
            const node = {
                id: `docente-${docente.id}`,
                label: docente.nombre,
                type: 'docente',
                data: docente
            };
            nodes.push(node);
            nodeMap.set(node.id, node);
        });

        // Crear enlaces basados en el horario
        const linkSet = new Set();
        state.horario.forEach(sesion => {
            const grupoId = `grupo-${sesion.grupoId}`;
            const materiaId = `materia-${sesion.materiaId}`;
            const docenteId = `docente-${sesion.docenteId}`;

            // Grupo -> Materia
            const gmKey = `${grupoId}-${materiaId}`;
            if (!linkSet.has(gmKey)) {
                links.push({
                    source: grupoId,
                    target: materiaId,
                    type: 'grupo-materia'
                });
                linkSet.add(gmKey);
            }

            // Materia -> Docente
            const mdKey = `${materiaId}-${docenteId}`;
            if (!linkSet.has(mdKey)) {
                links.push({
                    source: materiaId,
                    target: docenteId,
                    type: 'materia-docente'
                });
                linkSet.add(mdKey);
            }
        });

        // Configurar SVG
        const svg = d3.select(container)
            .append('svg')
            .attr('width', width)
            .attr('height', height)
            .call(d3.zoom()
                .scaleExtent([0.1, 4])
                .on('zoom', (event) => {
                    g.attr('transform', event.transform);
                })
            );

        const g = svg.append('g');

        // Simulación de fuerzas
        grafoSimulation = d3.forceSimulation(nodes)
            .force('link', d3.forceLink(links).id(d => d.id).distance(150))
            .force('charge', d3.forceManyBody().strength(-800))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(50));

        // Dibujar enlaces
        const link = g.append('g')
            .selectAll('line')
            .data(links)
            .enter()
            .append('line')
            .attr('class', d => `link-${d.type}`)
            .attr('stroke', '#999')
            .attr('stroke-opacity', 0.6)
            .attr('stroke-width', 2);

        // Dibujar nodos
        const node = g.append('g')
            .selectAll('g')
            .data(nodes)
            .enter()
            .append('g')
            .attr('class', d => `node-${d.type}`)
            .call(d3.drag()
                .on('start', dragstarted)
                .on('drag', dragged)
                .on('end', dragended)
            );

        // Círculos de nodos
        node.append('circle')
            .attr('r', d => d.type === 'grupo' ? 25 : d.type === 'materia' ? 20 : 18)
            .attr('fill', d => {
                if (d.type === 'grupo') return '#4A90E2';
                if (d.type === 'materia') return '#E94B3C';
                return '#50C878';
            })
            .attr('stroke', '#fff')
            .attr('stroke-width', 3)
            .style('cursor', 'pointer');

        // Etiquetas
        node.append('text')
            .text(d => {
                if (d.type === 'grupo') return d.label;
                if (d.type === 'materia') {
                    // Abreviar nombre de materia
                    const words = d.label.split(' ');
                    return words.length > 2 ? words.slice(0, 2).join(' ') + '...' : d.label;
                }
                // Abreviar nombre de docente
                const parts = d.label.split(' ');
                return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : d.label;
            })
            .attr('text-anchor', 'middle')
            .attr('dy', d => d.type === 'grupo' ? 40 : d.type === 'materia' ? 35 : 33)
            .attr('font-size', '11px')
            .attr('font-weight', 'bold')
            .attr('fill', '#333')
            .style('pointer-events', 'none');

        // Tooltip
        const tooltip = d3.select('body')
            .append('div')
            .style('position', 'absolute')
            .style('background', 'rgba(0, 0, 0, 0.8)')
            .style('color', '#fff')
            .style('padding', '8px 12px')
            .style('border-radius', '4px')
            .style('font-size', '12px')
            .style('pointer-events', 'none')
            .style('opacity', 0)
            .style('z-index', 10000);

        node.on('mouseover', function(event, d) {
            tooltip.transition().duration(200).style('opacity', 1);
            let content = `<strong>${d.label}</strong><br>`;
            if (d.type === 'grupo') {
                content += `Turno: ${d.data.turno}<br>`;
                content += `Programa: ${d.data.programa}`;
            } else if (d.type === 'materia') {
                content += `Horas: ${d.data.horas}<br>`;
                content += `Días: ${d.data.dias.join(', ')}`;
            } else if (d.type === 'docente') {
                const sesiones = state.horario.filter(h => h.docenteId === d.data.id).length;
                content += `Sesiones asignadas: ${sesiones}`;
            }
            tooltip.html(content)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        })
        .on('mouseout', function() {
            tooltip.transition().duration(200).style('opacity', 0);
        });

        // Actualizar posiciones en cada tick
        grafoSimulation.on('tick', () => {
            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node.attr('transform', d => `translate(${d.x},${d.y})`);
        });

        // Funciones de arrastre
        function dragstarted(event, d) {
            if (!event.active) grafoSimulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        }

        function dragged(event, d) {
            d.fx = event.x;
            d.fy = event.y;
        }

        function dragended(event, d) {
            if (!event.active) grafoSimulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        }

        // Filtros de visualización
        el('grafo-toggle-grupos').addEventListener('change', updateVisibility);
        el('grafo-toggle-materias').addEventListener('change', updateVisibility);
        el('grafo-toggle-docentes').addEventListener('change', updateVisibility);
        el('btn-reset-grafo').addEventListener('click', () => {
            grafoSimulation.alpha(1).restart();
            svg.transition().duration(750).call(
                d3.zoom().transform,
                d3.zoomIdentity
            );
        });

        function updateVisibility() {
            const showGrupos = el('grafo-toggle-grupos').checked;
            const showMaterias = el('grafo-toggle-materias').checked;
            const showDocentes = el('grafo-toggle-docentes').checked;

            node.style('display', d => {
                if (d.type === 'grupo' && !showGrupos) return 'none';
                if (d.type === 'materia' && !showMaterias) return 'none';
                if (d.type === 'docente' && !showDocentes) return 'none';
                return 'block';
            });

            link.style('display', d => {
                const sourceNode = nodeMap.get(typeof d.source === 'object' ? d.source.id : d.source);
                const targetNode = nodeMap.get(typeof d.target === 'object' ? d.target.id : d.target);
                
                if (sourceNode.type === 'grupo' && !showGrupos) return 'none';
                if (targetNode.type === 'grupo' && !showGrupos) return 'none';
                if (sourceNode.type === 'materia' && !showMaterias) return 'none';
                if (targetNode.type === 'materia' && !showMaterias) return 'none';
                if (sourceNode.type === 'docente' && !showDocentes) return 'none';
                if (targetNode.type === 'docente' && !showDocentes) return 'none';
                
                return 'block';
            });
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
