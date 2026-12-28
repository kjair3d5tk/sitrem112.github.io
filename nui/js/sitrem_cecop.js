(function () {
    'use strict';

    const legacy = {
        selectIncident: window.seleccionarIncidenteCECOP,
        renderArchive: window.renderRegistroCECOP,
    };

    const state = {
        built: false,
        selectedIncidentId: '',
        selectedTypification: null,
        statusFilter: '',
        incidentQuery: '',
        incidentOrder: 'desc',
        activeView: 'expedientes',
        activeUnits: {},
        activeCall: null,
        positions: [],
        posts: [],
        postRows: [],
        permissions: { view: true },
        callingResource: '',
        selectedResource: '',
        resourceCatalogQuery: '',
        resourceCatalogSelection: '',
        typificationIncidentId: '',
        editingIncidentId: '',
        confirmAction: null,
        renderTimer: null,
        clockTimer: null,
    };

    const TYPOLOGIES = [
        {
            label: '1. INCENDIO', children: [
                {
                    label: 'EXTERIOR', children: [
                        'General Incendio Exterior, Vía Pública',
                        { label: 'Elementos en exterior, vía pública', children: ['Contenedor, papelera...', 'Instalación - Equipo eléctrico', 'Kiosco, caseta', 'Otros'] },
                        { label: 'Vehículos - Transporte', children: ['Vehículo ligero', 'Vehículo pesado', 'Tren', 'Aeronave', 'Otros'] },
                        { label: 'Vegetación', children: ['Agrícola', 'Forestal', 'Urbana', 'En vial', 'Otros'] },
                        { label: 'Actividad Industrial - Agrícola', children: ['Basurero - Vertedero', 'Almacén', 'Desguace - Chatarrería', 'Pajar al aire libre', 'Otros'] },
                        'Revisión de humo',
                        'OTROS Incendios',
                    ],
                },
                {
                    label: 'INTERIOR', children: [
                        'General Incendio Interior',
                        { label: 'Vivienda', children: ['Interior', 'Chimenea - Cubierta', 'Trastero (SR)', 'Infravivienda'] },
                        { label: 'Uso Público', children: ['Administrativo', 'Comercial', 'Cultural y docente', 'Espectáculos y reunión', 'Hospitalario', 'Residencial', 'Centro penitenciario'] },
                        { label: 'Túnel - Galería', children: ['Túnel de ferrocarril', 'Túnel de carretera', 'Galería'] },
                        'Garaje - Aparcamiento - Trastero (BR) - Sótano',
                        { label: 'Actividad Industrial - Agrícola - Ganadera', children: ['Nave de uso agrícola y/o ganadero', 'Nave industrial', 'Taller', 'Almacén', 'Otros'] },
                        'Revisión - Conato',
                        'Instalación - Equipo eléctrico',
                        'Revisión de humo',
                        'OTROS Incendios',
                    ],
                },
            ],
        },
        {
            label: '2. SALVAMENTO', children: [
                {
                    label: 'RESCATE', children: [
                        'General Rescate',
                        { label: 'En Edificio - Obra - Estructura', children: ['En domicilio', 'En ascensor', 'Rescate en altura', 'Atrapados maquinaria', 'Otros'] },
                        'Galería - Túnel - Cavidad - Pozo',
                        'En montaña',
                        'En medio acuático',
                        'Animales',
                        'Tentativa de suicidio por precipitación',
                        'Recuperación de cadáver',
                        { label: 'Accidente de tráfico', children: ['Carretera', 'Ferroviario', 'Aéreo'] },
                        'OTROS',
                    ],
                },
                { label: 'BÚSQUEDA', children: ['En medio acuático', 'En montaña', 'OTROS'] },
            ],
        },
        {
            label: '3. ASISTENCIA TÉCNICA', children: [
                'General Asistencia Técnica',
                'Abejas',
                { label: 'Saneamiento - Aseguramiento', children: ['Limpieza de calzada', 'Árboles', 'OTROS'] },
                { label: 'Revisión', children: ['Elemento constructivo', 'Alarma incendio', 'Olor alarmante (gas)', 'Otras revisiones'] },
                'Hundimiento - Derrumbamiento',
                { label: 'Incidentes con MMPP', children: ['Fuga de Gas (Natural - Butano - Propano)', 'Fuga - Derrame MMPP', 'Resto riesgos con MMPP'] },
                'Entrada en domicilio',
                'Agua - Inundación - Achique',
                'Desinfección Edificio - Instalación',
                { label: 'Accidente tráfico sin atrapados', children: ['Carretera', 'Ferroviario', 'Aéreo'] },
                'OTROS',
            ],
        },
        {
            label: '4. PREVENCIÓN - DIVULGACIÓN', children: [
                {
                    label: 'Actividad de Prevención', children: [
                        { label: 'Retén preventivo', children: ['Acto social/deportivo', 'Fuegos artificiales', 'OTROS Retenes'] },
                        { label: 'Ruta', children: ['Ruta forestal', 'Ruta reconocimiento entorno urbano'] },
                        'Simulacro',
                        'Visita a riesgo de la zona',
                        'OTROS',
                    ],
                },
                {
                    label: 'Actividad de Divulgación', children: [
                        'Visita a Parque del CBCM',
                        'Visita a colegio',
                        'Visita a centro de mayores',
                        'Visita. OTROS',
                        'Sesión coordinación grupos emergencia',
                        'OTROS actos de divulgación y representación',
                    ],
                },
            ],
        },
        { label: '5. MANIOBRA', children: ['Parque', 'RBQ', 'GERA', 'USAR', 'Barcas', 'Forestal', 'Conducción', 'Motosierra', 'Apertura de puertas', 'Plasma', 'Drones', 'ERIC', 'Actividad de Capacitación'] },
        { label: '6. OTROS', children: ['Colaboración con otros organismos', 'Emergencia Aeropuerto', 'Falsa alarma', 'OTROS'] },
        {
            label: '7. CECOP', children: [
                'Ajeno CM',
                { label: 'Anulado', children: ['Incidente por viento', 'Incidente por agua', 'OTROS'] },
                'Asistencia técnica',
                'Columna de humo',
                'Consulta',
                { label: 'Incendio', children: ['Actividades controladas con fuego', 'Quema vegetal controlada', 'OTROS'] },
                'Prueba',
                'Salvamento',
                'OTROS',
            ],
        },
    ];

    function byId(id) {
        return document.getElementById(id);
    }

    function isModuleVisible() {
        const module = byId('cbcm-cecop-module');
        return Boolean(module && !module.classList.contains('hidden'));
    }

    function post(endpoint, payload) {
        return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload || {}),
        }).then(response => response.json());
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function normalize(value) {
        return String(value == null ? '' : value)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toUpperCase();
    }

    function parseNotes(raw) {
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) return Object.assign({ log: [], states: {}, unidades_asignadas: [], claves: {} }, raw);
        try {
            const parsed = JSON.parse(raw || '{}');
            if (Array.isArray(parsed)) return { log: parsed, states: {}, unidades_asignadas: [], claves: {} };
            return Object.assign({ log: [], states: {}, unidades_asignadas: [], claves: {} }, parsed || {});
        } catch (error) {
            return { log: [], states: {}, unidades_asignadas: [], claves: {} };
        }
    }

    function incidentAgencies(incident) {
        let agencies = incident && (incident.agencias != null ? incident.agencias : incident.agencia);
        if (Array.isArray(agencies)) return agencies.map(String);
        if (typeof agencies === 'string') {
            try {
                const parsed = JSON.parse(agencies);
                if (Array.isArray(parsed)) return parsed.map(String);
            } catch (error) {}
            return agencies.split(',').map(item => item.trim()).filter(Boolean);
        }
        return [];
    }

    function isFireIncident(incident) {
        return incidentAgencies(incident).some(agency => normalize(agency).includes('BOMBER'));
    }

    function allFireIncidents() {
        const merged = new Map();
        const append = list => (Array.isArray(list) ? list : []).forEach(item => {
            if (item && item.id != null && isFireIncident(item) && !parseNotes(item.notas).cecop_deleted) merged.set(String(item.id), item);
        });
        append(window.registro112Local);
        append(window.avisosTASLocal);
        return Array.from(merged.values()).sort((left, right) => incidentSortValue(right) - incidentSortValue(left));
    }

    function incidentSortValue(incident) {
        const raw = incident && (incident.fecha || incident.created_at || incident.hora || incident.id);
        if (typeof raw === 'number') return raw;
        const text = String(raw || '');
        const sqlMatch = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
        if (sqlMatch) return new Date(Number(sqlMatch[1]), Number(sqlMatch[2]) - 1, Number(sqlMatch[3]), Number(sqlMatch[4]), Number(sqlMatch[5]), Number(sqlMatch[6] || 0)).getTime();
        const esMatch = text.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+|-)?(\d{2})?[:.]?(\d{2})?/);
        if (esMatch) return new Date(Number(esMatch[3]), Number(esMatch[2]) - 1, Number(esMatch[1]), Number(esMatch[4] || 0), Number(esMatch[5] || 0)).getTime();
        const trailingMatch = text.match(/(\d+)(?!.*\d)/);
        const trailing = Number((trailingMatch && trailingMatch[1]) || 0);
        return trailing;
    }

    function incidentStatus(incident) {
        const notes = parseNotes(incident && incident.notas);
        const globalState = normalize(notes.estado_global || incident.estado || '');
        if (document.body.dataset.mdtProgram === 'cecop'
            && (incident.closed === true || /^FINALIZ/.test(normalize(incidentAgencyState(incident))))) return 'closed';
        if (notes.archivado_cecop === true || notes.archivado_cecop === 1 || notes.cecop_inbox_archived === true || globalState.includes('FINALIZ')) return 'closed';
        if (!isCecopClassified(incident)) return 'pending';

        const units = cecopAssignedResources(incident);
        if (units.length && units.every(unit => resourceKeys(unit, incident).C6)) return 'closed';

        const fireState = Object.keys(notes.states || {}).filter(key => normalize(key).includes('BOMBER')).map(key => {
            const entry = notes.states[key];
            return normalize(typeof entry === 'object' ? entry.estado : entry);
        }).join(' ');
        if (units.length) return 'active';
        if (/(NO ENVIO|NO ACEPT|PENDIENTE)/.test(fireState)) return 'pending';
        if (/(ACTIV|EN TIEMPO)/.test(globalState) || /(ASIGN|ACTIV|ENVIO|LUGAR|INTERV|CONTROL)/.test(fireState)) return 'active';
        return 'pending';
    }

    function statusLabel(status) {
        if (status === 'closed') return 'CERRADO';
        if (status === 'active') return 'ACTIVO';
        return 'PENDIENTE';
    }

    function typificationDisplay(value) {
        const parts = Array.isArray(value)
            ? value
            : String(value || '').split(/\s*>\s*/);
        return parts
            .map(part => String(part || '').replace(/^\s*\d+\.\s*/, '').trim())
            .filter(Boolean)
            .join(' > ');
    }

    function cecopTypification(incident) {
        const notes = parseNotes(incident && incident.notas);
        const value = notes.cecop_tipificacion || notes.tipificacion_cecop || '';
        return typificationDisplay(value);
    }

    function isCecopClassified(incident) {
        const notes = parseNotes(incident && incident.notas);
        return Boolean(cecopTypification(incident) || notes.cecop_admitido === true || notes.cecop_directo === true || normalize(notes.origen).includes('CECOP'));
    }

    function incidentDescription(incident) {
        const notes = parseNotes(incident && incident.notas);
        return String(notes.descripcion || notes.resolucion || notes.comentarios_op || incident.descripcion || incident.detalles || incident.tipo || 'Sin descripción');
    }

    function incidentPriority(incident) {
        const notes = parseNotes(incident && incident.notas);
        let priority = notes.prioridad;
        if (priority == null || priority === '') priority = notes.priority;
        if (priority == null || priority === '') priority = incident.prioridad;
        if (priority == null || priority === '') priority = incident.priority;
        if (priority == null) priority = '';
        priority = String(priority).trim().toUpperCase();
        if (/^[0-2]$/.test(priority)) priority = `P${priority}`;
        return priority || 'S/P';
    }

    function formatDateTime(raw) {
        if (raw == null || raw === '') return '--/--/---- - --:--';
        if (typeof raw === 'number' || /^\d{10,13}$/.test(String(raw))) {
            const numeric = Number(raw);
            const date = new Date(numeric < 100000000000 ? numeric * 1000 : numeric);
            if (!Number.isNaN(date.getTime())) return date.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' -');
        }
        const text = String(raw).trim();
        const sqlMatch = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
        if (sqlMatch) return `${sqlMatch[3]}/${sqlMatch[2]}/${sqlMatch[1]} - ${sqlMatch[4]}:${sqlMatch[5]}`;
        const esMatch = text.match(/(\d{2}\/\d{2}\/\d{4})[ T-]*(\d{2}:\d{2})/);
        if (esMatch) return `${esMatch[1]} - ${esMatch[2]}`;
        return text;
    }

    function incidentDateTime(incident) {
        const notes = parseNotes(incident && incident.notas);
        return formatDateTime(notes.fecha_hora || notes.fecha || incident.fecha || incident.created_at || incident.hora_aviso || incident.hora);
    }

    function incidentTimestamp(incident) {
        const notes = parseNotes(incident && incident.notas);
        const raw = notes.fecha_hora || notes.fecha || incident.fecha || incident.created_at || incident.hora_aviso || incident.hora;
        if (raw == null || raw === '') return 0;
        if (typeof raw === 'number' || /^\d{10,13}$/.test(String(raw))) {
            const numeric = Number(raw);
            return numeric < 100000000000 ? numeric * 1000 : numeric;
        }
        const text = String(raw).trim();
        const sql = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
        if (sql) return new Date(Number(sql[1]), Number(sql[2]) - 1, Number(sql[3]), Number(sql[4]), Number(sql[5]), Number(sql[6] || 0)).getTime();
        const es = text.match(/(\d{2})\/(\d{2})\/(\d{4})[ T-]*(\d{2}):(\d{2})(?::(\d{2}))?/);
        if (es) return new Date(Number(es[3]), Number(es[2]) - 1, Number(es[1]), Number(es[4]), Number(es[5]), Number(es[6] || 0)).getTime();
        const parsed = Date.parse(text);
        return Number.isNaN(parsed) ? 0 : parsed;
    }

    function incidentLocation(incident) {
        const notes = parseNotes(incident && incident.notas);
        const direct = String(incident.ubicacion || notes.ubicacion || notes.direccion_completa || '').trim();
        if (direct) return direct;
        const street = [notes.tipo_via, notes.nombre_via].filter(Boolean).join(' ');
        const number = [notes.tipo_num, notes.numero || notes.num].filter(Boolean).join(' ');
        const extras = [notes.bloque && `BLQ ${notes.bloque}`, notes.escalera && `ESC ${notes.escalera}`, notes.piso && `PISO ${notes.piso}`, notes.puerta && `PTA ${notes.puerta}`].filter(Boolean);
        return [street, number, ...extras, notes.municipio].filter(Boolean).join(', ') || 'Ubicación pendiente';
    }

    function incidentCaller(incident) {
        const notes = parseNotes(incident && incident.notas);
        return String(notes.nombre_alertante || notes.nombre || incident.nombre_alertante || incident.alertante || 'No identificado');
    }

    function incidentPhone(incident) {
        const notes = parseNotes(incident && incident.notas);
        return String(notes.telefono_alertante || notes.telefono || notes.ani || incident.telefono_alertante || incident.telefono || incident.ani || 'No disponible');
    }

    function incidentSource(incident) {
        const notes = parseNotes(incident && incident.notas);
        const included = Array.isArray(notes.llamadas_incluidas) ? notes.llamadas_incluidas[0] : null;
        return String(notes.origen_id || notes.sourceId || notes.origen_identifier || (included && (included.sourceId || included.identifier)) || 'N/A');
    }

    function incidentOrigin(incident) {
        const notes = parseNotes(incident && incident.notas);
        return String(notes.origen || notes.origin || incident.origen || 'TAS');
    }

    function incidentAgencyState(incident) {
        const notes = parseNotes(incident && incident.notas);
        const key = Object.keys(notes.states || {}).find(item => normalize(item).includes('BOMBER'));
        if (!key) return 'PENDIENTE';
        const value = notes.states[key];
        return String(typeof value === 'object' ? value.estado : value || 'PENDIENTE');
    }

    function findIncident(id) {
        const wanted = String(id || '');
        return allFireIncidents().find(item => String(item.id) === wanted) || null;
    }

    function can(permission) {
        return permission === 'view' || state.permissions[permission] === true;
    }

    function selectedIncident() {
        return state.selectedIncidentId ? findIncident(state.selectedIncidentId) : null;
    }

    function applyIncidentUpdate(updated) {
        if (!updated || updated.id == null) return;
        const id = String(updated.id);
        let found = false;
        [window.registro112Local, window.avisosTASLocal].forEach(list => {
            if (!Array.isArray(list)) return;
            const index = list.findIndex(item => item && String(item.id) === id);
            if (index >= 0) {
                list[index] = Object.assign({}, list[index], updated);
                found = true;
            }
        });
        if (!found) {
            if (!Array.isArray(window.registro112Local)) window.registro112Local = [];
            window.registro112Local.push(updated);
        }
    }

    async function mutateIncident(action, payload, incident = selectedIncident()) {
        if (!incident) return { ok: false, reason: 'Selecciona primero un expediente.' };
        const result = await post('sitremCbcmMutateIncident', Object.assign({ action, id: incident.id }, payload || {}));
        if (result && result.incident) applyIncidentUpdate(result.incident);
        if (result && result.deleted) {
            [window.registro112Local, window.avisosTASLocal].forEach(list => {
                if (!Array.isArray(list)) return;
                const index = list.findIndex(item => item && String(item.id) === String(incident.id));
                if (index >= 0) list.splice(index, 1);
            });
            state.selectedIncidentId = '';
            window.incidenteSeleccionadoBomberos = null;
        }
        renderAll();
        return result || { ok: false, reason: 'El servidor no ha confirmado la operación.' };
    }

    function tableRow(incident, inbox) {
        const id = String(incident.id);
        const status = incidentStatus(incident);
        const selected = String(state.selectedIncidentId) === id ? ' is-selected' : '';
        if (inbox) {
            return `<tr class="${selected}" data-cecop-incident="${escapeHtml(id)}"><td class="cecop-col-indicator"><i class="cecop-row-indicator is-${status}"></i></td><td title="${escapeHtml(id)}"><strong>${escapeHtml(id)}</strong></td><td>${escapeHtml(incidentDateTime(incident))}</td><td title="${escapeHtml(incidentLocation(incident))}">${escapeHtml(incidentLocation(incident))}</td><td title="${escapeHtml(incidentDescription(incident))}">${escapeHtml(incidentDescription(incident))}</td><td class="cecop-v2-state-cell">${escapeHtml(incidentPriority(incident))}</td><td class="cecop-v2-state-cell is-${status}">${escapeHtml(incidentAgencyState(incident))}</td></tr>`;
        }
        const type = cecopTypification(incident) || 'PENDIENTE DE TIPIFICAR';
        return `<tr class="${selected}" data-cecop-incident="${escapeHtml(id)}"><td class="cecop-col-indicator"><i class="cecop-row-indicator is-${status}"></i></td><td title="${escapeHtml(id)}"><strong>${escapeHtml(id)}</strong></td><td>${escapeHtml(incidentDateTime(incident))}</td><td title="${escapeHtml(incidentDescription(incident))}">${escapeHtml(incidentDescription(incident))}</td><td class="cecop-v2-typification-cell">${escapeHtml(type)}</td><td class="cecop-v2-state-cell is-${status}">${statusLabel(status)}</td><td title="${escapeHtml(incidentLocation(incident))}">${escapeHtml(incidentLocation(incident))}</td></tr>`;
    }

    function wireIncidentRows(container) {
        if (!container) return;
        container.querySelectorAll('tr[data-cecop-incident]').forEach(row => {
            row.addEventListener('click', () => selectIncident(row.dataset.cecopIncident));
            row.addEventListener('dblclick', () => window.cecopV2OpenIncident(row.dataset.cecopIncident));
        });
    }

    function updateCounters(incidents) {
        const counts = { pending: 0, active: 0, closed: 0 };
        incidents.forEach(incident => { counts[incidentStatus(incident)] += 1; });
        Object.keys(counts).forEach(key => {
            const element = byId(`cecop-count-${key}`);
            if (element) element.textContent = counts[key];
        });
        const light = byId('cecop-saturation-light');
        if (light) light.className = `cecop-v2-traffic-light ${counts.pending >= 7 ? 'is-red' : (counts.pending >= 3 ? 'is-amber' : 'is-green')}`;
    }

    function activeUnitEntries() {
        const source = (typeof window.getCecopActiveUnits === 'function' && window.getCecopActiveUnits()) || state.activeUnits || {};
        if (Array.isArray(source)) return source.filter(Boolean);
        return Object.keys(source || {}).map(key => Object.assign({ src: key }, source[key] || {})).filter(item => item.callsign);
    }

    const CECOP_EXCLUDED_RESOURCE_CODES = new Set([
        'PARQUE 5',
        'PARQUE 8',
        'CO-51',
        'BO-51',
        'ET-51',
        'CO-81',
        'BO-81',
        'ET-81',
        'EM-81',
        'AP-81',
        'SR-08',
        'OSCAR-8'
    ]);

    const CECOP_CBCM_FALLBACK_RESOURCES = [
        'PARQUE 41', '41.11 (BRP)', '41.21 (BFP)', '41.30 (AEA)', '41.31 (FSV)',
        '41.36 (RBO)', '41.37 (VAT)', 'PARQUE 47', '47.11 (BRP)', '47.21 (BFP)',
        '47.30 (AEA)', '47.31 (FSV)', '47.37 (VAT)', 'J-3.4', 'J-2.1',
        '46.38 (RESC)', 'GERA E-1', 'GERA E-2', 'GERA E-3', 'HD.1'
    ];

    function isCecopExcludedResource(callsign) {
        const value = normalize(callsign)
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\s+-\s*$/, '');
        if (CECOP_EXCLUDED_RESOURCE_CODES.has(value)) return true;

        const codeMatch = value.match(/\(([^)]+)\)/);
        return Boolean(codeMatch && CECOP_EXCLUDED_RESOURCE_CODES.has(codeMatch[1].trim()));
    }

    function configuredResources() {
        if (document.body.dataset.mdtProgram === "cecop") return Object.values(state.activeUnits || {}).map(row => row.callsign).filter(Boolean);
        const categories = typeof window.getUnitChannelCategories === 'function' ? window.getUnitChannelCategories('firefighter') : [];
        const list = [];
        (Array.isArray(categories) ? categories : []).filter(category => {
            const name = normalize(category && (category.cat || category.name)).replace(/\.$/, '');
            return name === 'BOMBEROS C.M' || name === 'BOMBEROS CM';
        }).forEach(category => (category.list || []).forEach(callsign => {
            const value = String(callsign || '').trim();
            if (!value || normalize(value).includes('ESPERANDO ASIG') || normalize(value).includes('CECOP/CENTRAL') || isCecopExcludedResource(value)) return;
            if (!list.includes(value)) list.push(value);
        }));
        return list.length ? list : CECOP_CBCM_FALLBACK_RESOURCES.slice();
    }

    function cecopAssignmentUnits(notes) {
        if (Array.isArray(notes && notes.cecop_unidades_asignadas)) return notes.cecop_unidades_asignadas;
        return Array.isArray(notes && notes.unidades_asignadas) ? notes.unidades_asignadas : [];
    }

    function cecopAssignmentKeys(notes) {
        if (notes && notes.cecop_claves && typeof notes.cecop_claves === 'object' && !Array.isArray(notes.cecop_claves)) return notes.cecop_claves;
        return notes && notes.claves && typeof notes.claves === 'object' && !Array.isArray(notes.claves) ? notes.claves : {};
    }

    function cecopAssignedResources(incident) {
        if (!incident || !isCecopClassified(incident)) return [];
        const catalog = new Map(configuredResources().map(callsign => [normalize(callsign), callsign]));
        const assigned = cecopAssignmentUnits(parseNotes(incident.notas));
        const seen = new Set();
        return (Array.isArray(assigned) ? assigned : []).reduce((result, callsign) => {
            const key = normalize(callsign);
            const configured = catalog.get(key);
            if (configured && key && !seen.has(key)) {
                seen.add(key);
                result.push(configured);
            }
            return result;
        }, []);
    }

    function resourceType(callsign) {
        const parenthetical = String(callsign).match(/\(([^)]+)\)/);
        if (parenthetical) return parenthetical[1].trim().toUpperCase();
        const prefix = String(callsign).match(/^([A-ZÁÉÍÓÚÑ]+(?:\s+[A-ZÁÉÍÓÚÑ]+)?)/i);
        return prefix ? prefix[1].trim().toUpperCase() : 'OTROS';
    }

    function resourceAssignment(callsign, incidents) {
        return incidents.find(incident => {
            if (!isCecopClassified(incident) || incidentStatus(incident) === 'closed') return false;
            const units = cecopAssignedResources(incident);
            const assigned = units.some(unit => normalize(unit) === normalize(callsign));
            if (!assigned) return false;

            const keys = resourceKeys(callsign, incident);
            return !keys.C5 && !keys.C6;
        }) || null;
    }

    function resourceKeys(callsign, incident) {
        if (!incident) return {};
        const keys = cecopAssignmentKeys(parseNotes(incident.notas));
        return keys[callsign] || Object.keys(keys).reduce((found, key) => found || (normalize(key) === normalize(callsign) ? keys[key] : null), null) || {};
    }

    function resourceOccupants() {
        const occupants = new Map();
        activeUnitEntries().forEach(unit => {
            const key = normalize(unit.callsign);
            if (!key) return;
            if (!occupants.has(key)) occupants.set(key, []);
            occupants.get(key).push(unit);
        });
        return occupants;
    }

    function buildResourceRecords(resources, occupants, incident) {
        const incidents = allFireIncidents();
        const assigned = new Set(cecopAssignedResources(incident).map(normalize));
        return resources.map(callsign => {
            const crew = occupants.get(normalize(callsign)) || [];
            const assignedHere = assigned.has(normalize(callsign));
            const otherIncident = assignedHere ? null : resourceAssignment(callsign, incidents);
            return { callsign, crew, assignedHere, otherIncident };
        });
    }

    function resourcePark(callsign) {
        if (document.body.dataset.mdtProgram === 'cecop') {
            const resource = Object.values(state.activeUnits || {}).find(row => row.callsign === callsign);
            return resource?.baseName || resource?.base || 'Sin parque';
        }
        const value = String(callsign || '').trim();
        const numeric = value.match(/^(\d{2})[.\s-]/);
        if (numeric) return `PARQUE ${numeric[1]}`;
        if (/^GERA/i.test(value)) return 'GERA';
        if (/^(J[-.\s]?|JOTA|HD)/i.test(value)) return 'JEFATURA';
        return 'CBCM';
    }

    function crewRoleCount(crew, patterns) {
        return crew.filter(person => {
            const text = normalize([person.rango, person.category, person.categoria, person.role].filter(Boolean).join(' '));
            return patterns.some(pattern => text.includes(pattern));
        }).length;
    }

    function keyCell(callsign, keyName, value, interactive) {
        const classes = `${value ? `has-key is-${String(keyName).toLowerCase()}` : 'is-empty'}${interactive ? '' : ' is-locked'}`;
        const title = value ? `${keyName}: ${value}` : (interactive ? `Marcar ${keyName}` : 'Recurso no asignado al expediente seleccionado');
        const data = interactive ? ` data-cecop-key="${escapeHtml(keyName)}" data-cecop-unit="${escapeHtml(callsign)}"` : '';
        return `<td class="cecop-v2-key-cell ${classes}"${data} title="${escapeHtml(title)}">${escapeHtml(value || '')}</td>`;
    }

    function renderResources() {
        const body = byId('cecop-resource-body');
        if (!body) return;
        const incident = selectedIncident();
        const occupants = resourceOccupants();
        const managedIncident = Boolean(incident && isCecopClassified(incident));
        const assignedResources = managedIncident ? cecopAssignedResources(incident) : [];
        const records = buildResourceRecords(assignedResources, occupants, incident);
        const addButton = byId('cecop-resource-add');
        const removeButton = byId('cecop-resource-remove');
        const label = byId('cecop-resource-incident-label');
        if (label) label.textContent = incident
            ? (managedIncident ? `EXPEDIENTE ${incident.id}` : `TAS ${incident.id} - PENDIENTE DE INCORPORAR`)
            : 'SELECCIONA UN EXPEDIENTE';

        const locked = !managedIncident || incidentStatus(incident) === 'closed' || !can('resources');
        if (addButton) addButton.disabled = locked;
        if (state.selectedResource && !assignedResources.some(unit => normalize(unit) === normalize(state.selectedResource))) {
            state.selectedResource = '';
        }
        if (removeButton) removeButton.disabled = locked || !state.selectedResource;

        if (!records.length) {
            const message = !incident
                ? 'Selecciona un expediente para consultar sus recursos.'
                : (!managedIncident
                    ? 'Tipifica y envía el aviso a SITREM antes de activar recursos.'
                    : 'Sin recursos asignados. Utiliza Añadir recurso para abrir el catálogo.');
            body.innerHTML = `<tr><td colspan="13" class="cecop-v2-empty">${escapeHtml(message)}</td></tr>`;
            return;
        }

        const notes = parseNotes(incident.notas);
        body.innerHTML = records.map(record => {
            const { callsign, crew } = record;
            const keys = resourceKeys(callsign, incident);
            const comments = notes.cecop_resource_comments || {};
            const commentKey = Object.keys(comments).find(key => normalize(key) === normalize(callsign));
            const comment = commentKey ? comments[commentKey] : '';
            const of = crewRoleCount(crew, ['OFICIAL', 'OF ']);
            const j3 = crewRoleCount(crew, ['J3', 'JEFE DE GRUPO', 'JEFE GRUPO']);
            const bc = crewRoleCount(crew, ['BC', 'CONDUCTOR']);
            let be = crewRoleCount(crew, ['BE', 'BOMBERO ESPECIALISTA']);
            if (!be) be = Math.max(0, crew.length - of - j3 - bc);
            const canSelect = Boolean(!locked);
            return `<tr class="is-assigned-here${state.selectedResource === callsign ? ' is-resource-selected' : ''}" data-cecop-resource="${escapeHtml(callsign)}" ${canSelect ? `data-cecop-resource-choice="${escapeHtml(callsign)}"` : ''}>
                <td title="${escapeHtml(resourcePark(callsign))}">${escapeHtml(resourcePark(callsign))}</td>
                <td><strong>${escapeHtml(callsign)}</strong></td>
                <td>${escapeHtml(resourceType(callsign))}</td>
                ${keyCell(callsign, 'Alarma', keys.Alarma, can('keys'))}
                ${keyCell(callsign, 'C2', keys.C2, can('keys'))}
                ${keyCell(callsign, 'C3', keys.C3, can('keys'))}
                ${keyCell(callsign, 'C5', keys.C5, can('keys'))}
                ${keyCell(callsign, 'C6', keys.C6, can('keys'))}
                <td class="cecop-v2-resource-comment"><input type="text" maxlength="500" value="${escapeHtml(comment)}" data-cecop-resource-comment="${escapeHtml(callsign)}" ${can('resources') ? '' : 'disabled'}></td>
                <td class="cecop-v2-crew-count">${of}</td><td class="cecop-v2-crew-count">${j3}</td><td class="cecop-v2-crew-count">${bc}</td><td class="cecop-v2-crew-count">${be}</td>
            </tr>`;
        }).join('');

        const applySelection = callsign => {
            const selected = records.find(record => normalize(record.callsign) === normalize(callsign)) || null;
            state.selectedResource = selected ? selected.callsign : '';
            body.querySelectorAll('[data-cecop-resource]').forEach(row => row.classList.toggle('is-resource-selected', row.dataset.cecopResource === state.selectedResource));
            if (removeButton) removeButton.disabled = locked || !selected;
        };
        body.querySelectorAll('[data-cecop-resource-choice]').forEach(row => row.addEventListener('click', event => {
            if (event.target.closest('input, button, [data-cecop-key]')) return;
            applySelection(row.dataset.cecopResourceChoice);
        }));
        if (state.selectedResource) applySelection(state.selectedResource);
        body.querySelectorAll('[data-cecop-key]').forEach(cell => cell.addEventListener('click', () => {
            if (!can('keys')) return;
            window.cecopV2SetResourceKey(cell.dataset.cecopUnit, cell.dataset.cecopKey);
        }));
        body.querySelectorAll('[data-cecop-resource-comment]').forEach(input => input.addEventListener('change', () => {
            if (!can('resources')) return;
            window.cecopV2SaveResourceComment(input.dataset.cecopResourceComment, input.value);
        }));
    }

    function renderResourceCatalog() {
        const body = byId('cecop-resource-catalog-body');
        const confirm = byId('cecop-resource-catalog-confirm');
        const summary = byId('cecop-resource-catalog-summary');
        if (!body) return;

        const incident = selectedIncident();
        const resources = configuredResources();
        const records = buildResourceRecords(resources, resourceOccupants(), incident);
        const query = normalize(state.resourceCatalogQuery);
        const visible = records.filter(record => {
            if (!query) return true;
            const assignment = record.assignedHere
                ? 'ASIGNADO ESTE EXPEDIENTE'
                : (record.otherIncident ? `ASIGNADO ${record.otherIncident.id}` : 'DISPONIBLE');
            return normalize([record.callsign, resourcePark(record.callsign), resourceType(record.callsign), assignment].join(' ')).includes(query);
        });

        if (summary) summary.textContent = `${visible.length} de ${records.length} recursos`;
        if (!visible.length) {
            body.innerHTML = '<tr><td colspan="6" class="cecop-v2-empty">No hay recursos que coincidan con la búsqueda.</td></tr>';
            state.resourceCatalogSelection = '';
            if (confirm) confirm.disabled = true;
            return;
        }

        body.innerHTML = visible.map(record => {
            const available = !record.assignedHere && !record.otherIncident;
            const crewText = record.crew.length ? `${record.crew.length} EN DOTACIÓN` : 'SIN PERSONAL';
            const status = record.assignedHere
                ? 'YA ASIGNADO A ESTE INCIDENTE'
                : (record.otherIncident ? `ASIGNADO A ${record.otherIncident.id}` : 'DISPONIBLE');
            const selected = normalize(state.resourceCatalogSelection) === normalize(record.callsign);
            return `<tr class="${available ? 'is-catalog-available' : 'is-catalog-locked'}${selected ? ' is-selected' : ''}" ${available ? `data-cecop-catalog-resource="${escapeHtml(record.callsign)}"` : ''}>
                <td><input type="radio" name="cecop-resource-catalog-choice" ${selected ? 'checked' : ''} ${available ? '' : 'disabled'} aria-label="Seleccionar ${escapeHtml(record.callsign)}"></td>
                <td>${escapeHtml(resourcePark(record.callsign))}</td>
                <td><strong>${escapeHtml(record.callsign)}</strong></td>
                <td>${escapeHtml(resourceType(record.callsign))}</td>
                <td>${escapeHtml(crewText)}</td>
                <td class="cecop-v2-state-cell ${available ? 'is-closed' : 'is-pending'}">${escapeHtml(status)}</td>
            </tr>`;
        }).join('');

        body.querySelectorAll('[data-cecop-catalog-resource]').forEach(row => row.addEventListener('click', () => {
            state.resourceCatalogSelection = row.dataset.cecopCatalogResource;
            renderResourceCatalog();
        }));
        const selectedAvailable = visible.some(record => !record.assignedHere && !record.otherIncident && normalize(record.callsign) === normalize(state.resourceCatalogSelection));
        if (!selectedAvailable) state.resourceCatalogSelection = '';
        if (confirm) confirm.disabled = !state.resourceCatalogSelection || !can('resources');
    }

    function isOperationalJota(callsign) {
        const value = normalize(callsign).replace(/\s+/g, '');
        return /^J(?:OTA)?[-.\d]/.test(value) || /^J\d/.test(value) || /^HD[.\d]/.test(value);
    }

    function renderJotas() {
        const body = byId('cecop-jotas-body');
        if (!body) return;
        const grouped = new Map();
        activeUnitEntries().forEach(unit => {
            if (normalize(unit.job) !== 'FIREFIGHTER' || !isOperationalJota(unit.callsign)) return;
            const key = normalize(unit.callsign);
            if (!grouped.has(key)) grouped.set(key, { callsign: unit.callsign, crew: [] });
            grouped.get(key).crew.push(unit);
        });
        const rows = Array.from(grouped.values()).sort((a, b) => String(a.callsign).localeCompare(String(b.callsign), 'es'));
        if (!rows.length) {
            body.innerHTML = '<tr><td colspan="5" class="cecop-v2-empty">No hay jefaturas operativas conectadas.</td></tr>';
            return;
        }
        body.innerHTML = rows.map(item => {
            const names = item.crew.map(person => person.nombre || person.tip || `ID ${person.src}`).join(', ');
            const placing = normalize(state.callingResource) === normalize(item.callsign);
            return `<tr><td><strong>${escapeHtml(item.callsign)}</strong></td><td>${escapeHtml(resourcePark(item.callsign))}</td><td title="${escapeHtml(names)}">${escapeHtml(names)}</td><td class="cecop-v2-state-cell is-closed">OPERATIVO</td><td><button type="button" data-cecop-call-resource="${escapeHtml(item.callsign)}" ${placing || !can('calls') ? 'disabled' : ''}><i class="fa-solid fa-phone"></i> ${placing ? 'Llamando...' : 'Llamar'}</button></td></tr>`;
        }).join('');
        body.querySelectorAll('[data-cecop-call-resource]').forEach(button => button.addEventListener('click', () => window.cecopV2CallResource(button.dataset.cecopCallResource)));
    }

    function renderPosts() {
        const choices = byId('cecop-post-choices');
        const activeBody = byId('cecop-active-posts-body');
        const permissions = byId('cecop-permission-summary');
        const posts = Array.isArray(state.posts) ? state.posts : [];
        if (choices) {
            choices.innerHTML = posts.length
                ? posts.map(postName => `<label class="cecop-v2-post-choice"><input type="checkbox" value="${escapeHtml(postName)}" ${state.positions.includes(postName) ? 'checked' : ''}><span>${escapeHtml(postName)}</span></label>`).join('')
                : '<div class="cecop-v2-empty">No tienes perfiles CECOP autorizados.</div>';
        }
        if (activeBody) {
            activeBody.innerHTML = state.postRows.length ? state.postRows.map(row => `<tr><td>${escapeHtml(row.plate || '---')}</td><td>${escapeHtml(row.name || 'Sin identificar')}</td><td>${escapeHtml((row.positions || []).join(' / ') || 'SIN PUESTO')}</td><td>${row.loginAt ? new Date(Number(row.loginAt) * 1000).toLocaleTimeString('es-ES') : '--:--:--'}</td></tr>`).join('') : '<tr><td colspan="4" class="cecop-v2-empty">No hay puestos CECOP registrados.</td></tr>';
        }
        if (permissions) {
            const labels = [
                ['create', 'Crear expedientes'], ['tas_convert', 'Importar TAS'], ['typify', 'Tipificar'],
                ['resources', 'Gestionar recursos'], ['keys', 'Dar claves'], ['notes', 'Anotaciones'], ['calls', 'Comunicaciones'], ['edit', 'Modificar'], ['delete', 'Borrar']
            ];
            permissions.innerHTML = labels.map(([key, label]) => `<span class="${can(key) ? 'is-enabled' : 'is-disabled'}">${escapeHtml(label)}</span>`).join('');
        }
    }

    function applyPermissionState() {
        document.querySelectorAll('#cecop-v2-root [data-cecop-requires]').forEach(element => {
            const allowed = can(element.dataset.cecopRequires);
            element.disabled = !allowed;
            element.classList.toggle('is-permission-disabled', !allowed);
        });
        const readOnly = byId('cecop-readonly-banner');
        if (readOnly) readOnly.classList.toggle('hidden', state.positions.length > 0 && Object.keys(state.permissions).some(key => key !== 'view' && state.permissions[key]));
    }

    function renderAll() {
        if (!state.built || !isModuleVisible()) return;
        const incidents = allFireIncidents();
        updateCounters(incidents);

        let listed = incidents.filter(isCecopClassified);
        if (state.statusFilter) listed = listed.filter(incident => incidentStatus(incident) === state.statusFilter);
        if (state.incidentQuery) {
            const query = normalize(state.incidentQuery);
            listed = listed.filter(incident => normalize([
                incident.id,
                incidentDescription(incident),
                cecopTypification(incident),
                incidentLocation(incident),
            ].join(' ')).includes(query));
        }
        listed.sort((left, right) => {
            const direction = state.incidentOrder === 'asc' ? 1 : -1;
            const delta = incidentTimestamp(left) - incidentTimestamp(right);
            return delta === 0 ? String(left.id || '').localeCompare(String(right.id || ''), 'es') * direction : delta * direction;
        });
        const inbox = incidents.filter(incident => !isCecopClassified(incident) && incidentStatus(incident) !== 'closed');
        const listBody = byId('cecop-incidentes-body');
        const inboxBody = byId('cecop-tas-inbox-body');
        if (listBody) listBody.innerHTML = listed.length ? listed.map(incident => tableRow(incident, false)).join('') : '<tr><td colspan="7" class="cecop-v2-empty">Sin expedientes para mostrar.</td></tr>';
        if (inboxBody) inboxBody.innerHTML = inbox.length ? inbox.map(incident => tableRow(incident, true)).join('') : '<tr><td colspan="7" class="cecop-v2-empty">No hay avisos TAS pendientes de tipificar.</td></tr>';
        const summary = byId('cecop-inbox-summary');
        if (summary) summary.textContent = `${inbox.length} ${inbox.length === 1 ? 'entrada' : 'entradas'}`;
        wireIncidentRows(listBody);
        wireIncidentRows(inboxBody);
        renderPosts();
        applyPermissionState();
        renderResources();
        renderJotas();
        const resourceCatalog = byId('cecop-resource-catalog-dialog');
        if (resourceCatalog && !resourceCatalog.classList.contains('hidden')) renderResourceCatalog();
        updateSession();
        const detail = byId('cecop-detail-view');
        if (state.selectedIncidentId && detail && !detail.classList.contains('hidden')) fillDetail(findIncident(state.selectedIncidentId));
    }

    function selectIncident(id) {
        const nextId = String(id || '');
        if (state.selectedIncidentId !== nextId) {
            state.selectedResource = '';
            state.resourceCatalogSelection = '';
            state.selectedTypification = null;
            state.typificationIncidentId = nextId;
        }
        state.selectedIncidentId = nextId;
        const incident = findIncident(state.selectedIncidentId);
        window.incidenteSeleccionadoBomberos = incident ? incident.id : state.selectedIncidentId;
        if (typeof legacy.selectIncident === 'function') legacy.selectIncident(window.incidenteSeleccionadoBomberos);
        renderAll();
    }

    function fillDetail(incident) {
        if (!incident) return;
        const status = incidentStatus(incident);
        const notes = parseNotes(incident.notas);
        const managedIncident = isCecopClassified(incident);
        const values = {
            'cecop-detail-id': incident.id,
            'cecop-detail-datetime': incidentDateTime(incident),
            'cecop-detail-priority': incidentPriority(incident),
            'cecop-detail-origin': incidentOrigin(incident),
            'cecop-detail-agencies': incidentAgencies(incident).join(', ') || 'Sin agencias',
            'cecop-detail-location': incidentLocation(incident),
            'cecop-detail-caller': incidentCaller(incident),
            'cecop-detail-phone': incidentPhone(incident),
            'cecop-detail-source': incidentSource(incident),
            'cecop-detail-type': cecopTypification(incident) || incident.tipo || 'SIN TIPIFICAR',
            'cecop-detail-description': incidentDescription(incident),
        };
        Object.keys(values).forEach(id => { const element = byId(id); if (element) element.textContent = values[id]; });
        const tag = byId('cecop-detail-status');
        if (tag) {
            tag.textContent = statusLabel(status);
            tag.className = `cecop-v2-status-tag is-${status}`;
        }
        const callButton = byId('cecop-detail-call');
        if (callButton) callButton.disabled = !can('calls') || (incidentSource(incident) === 'N/A' && !notes.origen_identifier && !/^900\d{6}$/.test(incidentPhone(incident)));
        const admitButton = byId('cecop-detail-admit');
        if (admitButton) {
            const allowAdmit = document.body.dataset.mdtProgram === 'cecop' && !managedIncident && status !== 'closed' && can('tas_convert');
            admitButton.classList.toggle('hidden', !allowAdmit);
            admitButton.disabled = !allowAdmit;
        }
        const typifyButton = byId('cecop-detail-typify');
        if (typifyButton) {
            const alreadyTypified = Boolean(cecopTypification(incident));
            typifyButton.innerHTML = managedIncident
                ? '<i class="fa-solid fa-list-check"></i> Modificar tipificación'
                : '<i class="fa-solid fa-paper-plane"></i> ENVIAR A SITREM';
            typifyButton.disabled = !can('typify') || (managedIncident ? (alreadyTypified && !can('edit')) : !state.selectedTypification);
            typifyButton.title = alreadyTypified && !can('edit') ? 'Solo J2 CECOP y JS CECOP pueden modificar una tipificación confirmada.' : '';
        }
        const editButton = byId('cecop-detail-edit');
        if (editButton) {
            editButton.classList.toggle('hidden', !managedIncident);
            editButton.disabled = !can('edit');
        }
        const deleteButton = byId('cecop-detail-delete');
        if (deleteButton) {
            deleteButton.classList.toggle('hidden', !managedIncident && document.body.dataset.mdtProgram !== 'cecop');
            deleteButton.disabled = !can('delete');
        }
        const archiveButton = byId('cecop-detail-archive');
        if (archiveButton) {
            archiveButton.classList.toggle('hidden', !managedIncident && document.body.dataset.mdtProgram !== 'cecop');
            archiveButton.disabled = !can('edit') || (document.body.dataset.mdtProgram === 'cecop' && status === 'closed');
        }
        const operations = document.querySelector('#cecop-detail-view .cecop-v2-detail-operations');
        const unitsPanel = byId('cecop-detail-resources-panel');
        const keysPanel = byId('cecop-detail-keys-panel');
        const typificationPanel = byId('cecop-detail-typification-panel');
        if (operations) operations.classList.toggle('is-typifying', !managedIncident);
        if (unitsPanel) unitsPanel.classList.toggle('hidden', !managedIncident);
        if (keysPanel) keysPanel.classList.toggle('hidden', !managedIncident);
        if (typificationPanel) typificationPanel.classList.toggle('hidden', managedIncident);
        if (!managedIncident) renderInlineTypification((byId('cecop-inline-typification-search') || {}).value || '');
        renderIncidentOperations(incident, notes);
    }

    function renderIncidentOperations(incident, notes) {
        notes = notes || parseNotes(incident && incident.notas);
        const log = byId('cecop-log');
        if (log) {
            const entries = [];
            if (notes.comentarios_op) entries.push(`<div><strong>OPERADOR 112</strong><span>${escapeHtml(notes.comentarios_op)}</span></div>`);
            (Array.isArray(notes.log) ? notes.log : []).forEach(entry => entries.push(`<div><strong>${escapeHtml(entry.author || 'SISTEMA')}</strong><small>${escapeHtml(entry.time || '')}</small><span>${escapeHtml(entry.text || '')}</span></div>`));
            log.innerHTML = entries.length ? entries.join('') : '<div class="cecop-v2-empty">Sin anotaciones registradas.</div>';
            log.scrollTop = log.scrollHeight;
        }

        const units = cecopAssignedResources(incident);
        const assign = byId('cecop-detail-unit-select');
        if (assign && document.body.dataset.mdtProgram === 'cecop') {
            const previous = assign.value;
            const free = Object.values(state.activeUnits || {}).filter(item => item.status === 'Disponible' && !units.includes(item.callsign));
            assign.replaceChildren(new Option('Selecciona recurso', ''), ...free.map(item => new Option(item.callsign, item.callsign)));
            if (free.some(item => item.callsign === previous)) assign.value = previous;
            assign.disabled = !isCecopClassified(incident) || incidentStatus(incident) === 'closed' || !can('resources');
            assign.nextElementSibling.disabled = assign.disabled || !free.length;
        }
        const unitsContainer = byId('cecop-unidades-asignadas');
        if (unitsContainer) {
            unitsContainer.innerHTML = units.length ? units.map(unit => `<div class="cecop-v2-assigned-unit"><strong><i class="fa-solid fa-truck-fire"></i> ${escapeHtml(unit)}</strong></div>`).join('') : '<div class="cecop-v2-empty">Sin recursos asignados.</div>';
        }

        const keySelect = byId('cecop-select-clave-unidad');
        if (keySelect) {
            const previous = keySelect.value;
            keySelect.innerHTML = units.map(unit => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`).join('');
            if (units.includes(previous)) keySelect.value = previous;
            keySelect.disabled = !can('keys') || !units.length;
        }
        const keyBody = byId('cecop-claves-body');
        if (keyBody) {
            keyBody.innerHTML = units.length ? units.map(unit => {
                const values = resourceKeys(unit, incident);
                return `<tr><td><strong>${escapeHtml(unit)}</strong></td><td>${escapeHtml(values.Alarma || '-')}</td><td>${escapeHtml(values.C2 || '-')}</td><td>${escapeHtml(values.C3 || '-')}</td><td>${escapeHtml(values.C5 || '-')}</td><td>${escapeHtml(values.C6 || '-')}</td></tr>`;
            }).join('') : '<tr><td colspan="6" class="cecop-v2-empty">Sin tiempos registrados.</td></tr>';
        }
    }

    function sessionInfo() {
        return typeof window.sitremCbcmGetSession === 'function' ? (window.sitremCbcmGetSession() || {}) : {};
    }

    function updateSession() {
        const session = sessionInfo();
        const plate = byId('cecop-session-plate');
        const post = byId('cecop-session-post');
        const since = byId('cecop-session-since');
        if (plate) plate.textContent = session.plate || '---';
        if (post) post.textContent = session.post || 'PUESTO CECOP';
        if (since) since.textContent = session.loginAt ? new Date(session.loginAt).toLocaleTimeString('es-ES') : '--:--:--';
    }

    function updateClock() {
        const target = byId('cecop-reloj');
        if (!target) return;
        const now = new Date();
        target.innerHTML = `${now.toLocaleDateString('es-ES')}<br>${now.toLocaleTimeString('es-ES')}`;
    }

    function startClock() {
        updateClock();
        if (!state.clockTimer) state.clockTimer = window.setInterval(updateClock, 1000);
    }

    function setLine(status, data) {
        state.activeCall = status === 'idle' ? null : Object.assign({ status }, data || {});
        const label = byId('cecop-line-label');
        const button = byId('cecop-line-action');
        if (!label || !button) return;
        if (status === 'incoming') {
            label.textContent = (data && (data.callerName || data.peerName)) || 'Llamada entrante';
            button.disabled = false;
            button.classList.remove('is-hangup');
            button.innerHTML = '<i class="fa-solid fa-phone"></i> Contestar';
        } else if (status === 'outgoing') {
            label.textContent = `Llamando a ${(data && (data.peerName || data.targetName)) || 'alertante'}`;
            button.disabled = false;
            button.classList.add('is-hangup');
            button.innerHTML = '<i class="fa-solid fa-phone-slash"></i> Colgar';
        } else if (status === 'connected') {
            label.textContent = `En línea con ${(data && (data.peerName || data.callerName)) || 'alertante'}`;
            button.disabled = false;
            button.classList.add('is-hangup');
            button.innerHTML = '<i class="fa-solid fa-phone-slash"></i> Colgar';
        } else {
            label.textContent = (data && data.reason) || 'Sin comunicación';
            button.disabled = true;
            button.classList.remove('is-hangup');
            button.innerHTML = '<i class="fa-solid fa-phone"></i> Contestar';
        }
    }

    function handleLineAction() {
        const call = state.activeCall;
        if (!call || !call.callId) return;
        const endpoint = call.status === 'incoming' ? 'tabletPhoneAccept' : 'tabletPhoneHang';
        fetch(`https://${GetParentResourceName()}/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ callId: call.callId }) }).catch(() => {});
    }

    function syncTypificationSelection() {
        const selectedPath = state.selectedTypification ? typificationDisplay(state.selectedTypification) : 'NINGUNA';
        ['cecop-typification-selected', 'cecop-inline-typification-selected', 'cecop-new-typification-selected'].forEach(id => {
            const label = byId(id);
            if (label) label.textContent = selectedPath;
        });
        document.querySelectorAll('#cecop-v2-root button[data-cecop-typology]').forEach(button => {
            let path = null;
            try { path = JSON.parse(decodeURIComponent(button.dataset.cecopTypology)); } catch (error) {}
            button.classList.toggle('is-selected', Boolean(path && state.selectedTypification && path.join('\u0000') === state.selectedTypification.join('\u0000')));
        });
        const confirm = byId('cecop-typification-confirm');
        if (confirm) confirm.disabled = !state.selectedTypification;
        const send = byId('cecop-detail-typify');
        const incident = selectedIncident();
        if (send && incident && !isCecopClassified(incident)) send.disabled = !can('typify') || !state.selectedTypification;
    }

    function renderTreeInto(containerId, query) {
        const container = byId(containerId);
        if (!container) return;
        const wanted = normalize(query || '');
        const leaves = [];
        const collect = (nodes, path) => nodes.forEach(node => {
            if (typeof node === 'string') leaves.push(path.concat(node));
            else collect(node.children || [], path.concat(node.label));
        });
        collect(TYPOLOGIES, []);

        if (wanted) {
            const matching = leaves.filter(path => normalize(path.join(' > ')).includes(wanted));
            container.innerHTML = matching.length ? matching.map(path => typologyButton(path, true)).join('') : '<div class="cecop-v2-empty">No se han encontrado tipificaciones.</div>';
        } else {
            const renderNodes = (nodes, path, level) => nodes.map(node => {
                if (typeof node === 'string') return typologyButton(path.concat(node), false);
                const nextPath = path.concat(node.label);
                return `<details ${level === 0 ? 'open' : ''}><summary>${escapeHtml(typificationDisplay(node.label))}</summary>${renderNodes(node.children || [], nextPath, level + 1)}</details>`;
            }).join('');
            container.innerHTML = renderNodes(TYPOLOGIES, [], 0);
        }

        container.querySelectorAll('button[data-cecop-typology]').forEach(button => button.addEventListener('click', () => {
            try { state.selectedTypification = JSON.parse(decodeURIComponent(button.dataset.cecopTypology)); }
            catch (error) { state.selectedTypification = null; }
            syncTypificationSelection();
        }));
        syncTypificationSelection();
    }

    function renderTree(query) {
        renderTreeInto('cecop-typification-tree', query);
    }

    function renderInlineTypification(query) {
        renderTreeInto('cecop-inline-typification-tree', query);
    }

    function renderNewIncidentTypification(query) {
        renderTreeInto('cecop-new-typification-tree', query);
    }

    function typologyButton(path, showPath) {
        const value = encodeURIComponent(JSON.stringify(path));
        const label = showPath ? typificationDisplay(path) : typificationDisplay(path[path.length - 1]);
        return `<button type="button" data-cecop-typology="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
    }

    function showMessage(title, text) {
        const overlay = byId('cecop-module-message');
        if (!overlay) return;
        byId('cecop-module-message-title').textContent = title || 'SITREM CECOP';
        byId('cecop-module-message-text').textContent = text || '';
        overlay.classList.remove('hidden');
    }

    function requestConfirmation(title, text, action) {
        const dialog = byId('cecop-confirm-dialog');
        if (!dialog) return;
        byId('cecop-confirm-title').textContent = title || 'Confirmación';
        byId('cecop-confirm-text').textContent = text || '';
        state.confirmAction = typeof action === 'function' ? action : null;
        dialog.classList.remove('hidden');
    }

    function buildInterface() {
        const body = document.querySelector('#cbcm-cecop-module .cbcm-module-window-body');
        if (!body || state.built) return;
        body.className = 'cbcm-module-window-body cecop-v2';
        body.id = 'cecop-v2-root';
        body.innerHTML = `
            <nav class="cecop-v2-menubar" aria-label="Accesos SITREM CECOP">
                <button type="button" data-cecop-menu="gis">GIS</button><button type="button" data-cecop-menu="parques">Gestión Parque</button><button type="button" data-cecop-menu="almacen">Almacén</button><button type="button" data-cecop-menu="jefatura">Jefatura de guardia</button><button type="button" data-cecop-menu="gesparques">Gestión Gesparques</button><span></span><button type="button" data-cecop-menu="modules"><i class="fa-solid fa-arrow-left"></i> Módulos</button>
            </nav>
            <section class="cecop-v2-commandbar">
                <div class="cecop-v2-primary-actions"><button id="btn-cecop-activo" type="button" class="is-active" data-cecop-section="expedientes"><i class="fa-solid fa-folder-open"></i><span>Listado de expedientes</span></button><button type="button" data-cecop-section="llamadas"><i class="fa-solid fa-phone-volume"></i><span>Llamadas</span></button><button type="button" data-cecop-section="puesto"><i class="fa-solid fa-tower-broadcast"></i><span>Puesto CECOP</span></button></div>
                <div class="cecop-v2-brand-gap" aria-label="CECOP"><span>CECOP</span></div>
                <div class="cecop-v2-load-status"><div id="cecop-saturation-light" class="cecop-v2-traffic-light is-green"><i class="cecop-light-red"></i><i class="cecop-light-amber"></i><i class="cecop-light-green"></i></div><div class="cecop-v2-counters"><button type="button" data-cecop-status-filter="pending"><span>Pendientes</span><strong id="cecop-count-pending">0</strong></button><button type="button" data-cecop-status-filter="active"><span>Activos</span><strong id="cecop-count-active">0</strong></button><button type="button" data-cecop-status-filter="closed"><span>Cerrados</span><strong id="cecop-count-closed">0</strong></button></div></div>
                <div class="cecop-v2-line-panel"><span>LÍNEA ACTIVA</span><strong id="cecop-line-label">Sin comunicación</strong><button id="cecop-line-action" type="button" disabled><i class="fa-solid fa-phone"></i> Contestar</button></div>
                <div class="cecop-v2-clock-panel"><span>FECHA / HORA</span><strong id="cecop-reloj">--/--/----<br>--:--:--</strong></div>
                <div class="cecop-v2-session-panel"><dl><dt>Identificador</dt><dd id="cecop-session-plate">---</dd><dt>Puesto</dt><dd id="cecop-session-post">CECOP</dd><dt>Inicio</dt><dd id="cecop-session-since">--:--:--</dd></dl><img src="img/sitremcecop/parchecbcm.png" alt="CBCM"></div>
            </section>
            <main id="cecop-area-activa" class="cecop-v2-workspace">
                <section id="cecop-view-expedientes" class="cecop-v2-view is-active" data-cecop-view="expedientes">
                    <div id="cecop-readonly-banner" class="cecop-v2-readonly-banner">Modo consulta. Selecciona un puesto CECOP para habilitar funciones operativas.</div>
                    <section id="cecop-expedientes-section" class="cecop-v2-band cecop-v2-expedient-list"><header><strong>Expedientes matizados en CECOP</strong><div><button type="button" onclick="window.cecopV2ClearStatusFilter()"><i class="fa-solid fa-list"></i> Todos</button><button id="btn-cecop-buscar" type="button" onclick="window.switchCecopTab('buscar')"><i class="fa-solid fa-box-archive"></i> Archivo histórico</button><button id="cecop-new-incident" type="button" data-cecop-requires="create" onclick="window.cecopV2OpenNewIncident()"><i class="fa-solid fa-file-circle-plus"></i> Nuevo</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th class="cecop-col-indicator"></th><th>Expediente</th><th>Fecha / hora</th><th>Descripción de incidencia</th><th>Tipificación CECOP</th><th>Estado</th><th>Situación</th></tr></thead><tbody id="cecop-incidentes-body"></tbody></table></div></section>
                    <section id="cecop-llamadas-section" class="cecop-v2-band cecop-v2-tas-inbox"><header><strong>Avisos recibidos desde TAS pendientes de importar</strong><div><span id="cecop-inbox-summary">0 entradas</span><button type="button" onclick="window.cecopV2Refresh()"><i class="fa-solid fa-arrows-rotate"></i> Actualizar</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th class="cecop-col-indicator"></th><th>Expediente TAS</th><th>Entrada</th><th>Localización</th><th>Descripción</th><th>Prioridad</th><th>Estado agencia</th></tr></thead><tbody id="cecop-tas-inbox-body"></tbody></table></div></section>
                    <section id="cecop-recursos-section" class="cecop-v2-band cecop-v2-assigned-resources"><header><strong>Recursos y prestación de servicio - <span id="cecop-resource-incident-label">SELECCIONA UN EXPEDIENTE</span></strong><div class="cecop-v2-resource-tools"><button id="cecop-resource-add" type="button" data-cecop-requires="resources" onclick="window.cecopV2OpenResourceCatalog()"><i class="fa-solid fa-plus"></i> Añadir recurso</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table cecop-v2-resource-table"><thead><tr><th>Parque</th><th>Indicativo</th><th>Tipo de recurso</th><th>Alarma</th><th>C2</th><th>C3</th><th>C5</th><th>C6</th><th>Comentarios</th><th>OF</th><th>J3</th><th>BC</th><th>BE</th></tr></thead><tbody id="cecop-resource-body"></tbody></table></div></section>
                </section>
                <section id="cecop-view-llamadas" class="cecop-v2-view hidden" data-cecop-view="llamadas">
                    <section class="cecop-v2-band cecop-v2-jotas"><header><strong>Jefaturas operativas</strong><div><button type="button" onclick="window.cecopV2Refresh()"><i class="fa-solid fa-arrows-rotate"></i> Actualizar</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th>Indicativo</th><th>Ubicación funcional</th><th>Componentes conectados</th><th>Estado</th><th>Comunicación</th></tr></thead><tbody id="cecop-jotas-body"></tbody></table></div></section>
                </section>
                <section id="cecop-view-puesto" class="cecop-v2-view hidden" data-cecop-view="puesto">
                    <section class="cecop-v2-post-console"><header><strong>Inicio de puestos CECOP</strong><span>Una misma sesión puede asumir varios puestos.</span></header><div id="cecop-post-choices" class="cecop-v2-post-choices"></div><button id="cecop-apply-posts" type="button" onclick="window.cecopV2ApplyPosts()"><i class="fa-solid fa-id-card-clip"></i> Aplicar puestos seleccionados</button><div><strong>Permisos resultantes</strong><div id="cecop-permission-summary" class="cecop-v2-permission-summary"></div></div></section>
                    <section class="cecop-v2-band cecop-v2-active-posts"><header><strong>Puestos CECOP actualmente conectados</strong><div><button type="button" onclick="window.cecopV2LoadPosts()"><i class="fa-solid fa-arrows-rotate"></i> Actualizar</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th>Placa</th><th>Profesional</th><th>Puestos asumidos</th><th>Inicio de sesión</th></tr></thead><tbody id="cecop-active-posts-body"></tbody></table></div></section>
                </section>
            </main>
            <section id="cecop-area-buscar" class="cecop-v2-archive hidden"><header><button type="button" onclick="window.switchCecopTab('activo')"><i class="fa-solid fa-arrow-left"></i> Volver</button><strong>Registro de intervenciones CECOP</strong><div><input type="search" id="buscador-cecop" oninput="window.filtrarRegistroCECOP()" placeholder="Buscar por expediente, tipificación o ubicación"><button type="button" onclick="window.cecopV2RequestArchive()"><i class="fa-solid fa-arrows-rotate"></i> Actualizar</button></div></header><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th>ID</th><th>Fecha / hora</th><th>Tipificación</th><th>Ubicación</th><th>Unidades asignadas</th><th>Acción</th></tr></thead><tbody id="cecop-registro-list"></tbody></table></div></section>
            <section id="cecop-detail-view" class="cecop-v2-detail hidden"><header class="cecop-v2-detail-title"><strong>Ficha completa del aviso <span id="cecop-detail-id">---</span></strong><div><span id="cecop-detail-status" class="cecop-v2-status-tag">PENDIENTE</span><button type="button" onclick="window.cecopV2CloseDetail()"><i class="fa-solid fa-xmark"></i></button></div></header><div class="cecop-v2-detail-summary"><div><span>Fecha / hora</span><strong id="cecop-detail-datetime">---</strong></div><div><span>Prioridad</span><strong id="cecop-detail-priority">---</strong></div><div><span>Origen</span><strong id="cecop-detail-origin">TAS</strong></div><div><span>Agencias</span><strong id="cecop-detail-agencies">---</strong></div></div><div class="cecop-v2-detail-grid"><section class="cecop-v2-detail-data"><fieldset><legend>Localización del incidente</legend><div class="cecop-v2-address" id="cecop-detail-location">---</div></fieldset><fieldset><legend>Datos de la llamada</legend><dl><dt>Alertante</dt><dd id="cecop-detail-caller">---</dd><dt>Teléfono / ANI</dt><dd id="cecop-detail-phone">---</dd><dt>Identificador de origen</dt><dd id="cecop-detail-source">---</dd></dl><button id="cecop-detail-call" type="button" onclick="window.cecopV2CallAlertant()"><i class="fa-solid fa-phone"></i> Llamar al alertante</button></fieldset><fieldset class="cecop-v2-description"><legend>Información del aviso</legend><strong id="cecop-detail-type">SIN TIPIFICAR</strong><p id="cecop-detail-description">Sin descripción.</p></fieldset></section><section class="cecop-v2-detail-operations"><div class="cecop-v2-subpanel cecop-v2-log-panel"><header>Bitácora de evolución</header><div id="cecop-log">Selecciona un incidente para consultar su bitácora.</div><footer><textarea id="cecop-input" placeholder="Escribir novedad..."></textarea><button type="button" data-cecop-requires="notes" onclick="window.enviarComentarioCECOP()">Añadir</button></footer></div><div class="cecop-v2-subpanel cecop-v2-units-panel"><header>Recursos asignados</header><div class="cecop-v2-unit-add"><select id="cecop-detail-unit-select"></select><button type="button" data-cecop-requires="resources" onclick="window.cecopV2AssignDetailResource()">Asignar</button></div><div id="cecop-unidades-asignadas">Sin recursos asignados.</div></div><div class="cecop-v2-subpanel cecop-v2-keys-panel"><header>Control de intervención</header><div class="cecop-v2-key-controls"><select id="cecop-select-clave-unidad"></select><button type="button" data-cecop-requires="keys" onclick="window.cecopV2SetSelectedKey('Alarma')">ALARMA</button><button type="button" data-cecop-requires="keys" onclick="window.cecopV2SetSelectedKey('C2')">C2</button><button type="button" data-cecop-requires="keys" onclick="window.cecopV2SetSelectedKey('C3')">C3</button><button type="button" data-cecop-requires="keys" onclick="window.cecopV2SetSelectedKey('C5')">C5</button><button type="button" data-cecop-requires="keys" onclick="window.cecopV2SetSelectedKey('C6')">C6</button></div><div class="cecop-v2-table-scroll"><table class="cecop-v2-table"><thead><tr><th>Recurso</th><th>Alarma</th><th>C2</th><th>C3</th><th>C5</th><th>C6</th></tr></thead><tbody id="cecop-claves-body"></tbody></table></div></div></section></div><footer class="cecop-v2-detail-actions"><button type="button" onclick="window.cecopV2CloseDetail()"><i class="fa-solid fa-arrow-left"></i> Volver</button><button id="cecop-detail-admit" type="button" data-cecop-requires="tas_convert" onclick="window.cecopV2AdmitIncident()"><i class="fa-solid fa-file-import"></i> Incorporar TAS</button><button id="cecop-detail-edit" type="button" data-cecop-requires="edit" onclick="window.cecopV2OpenEditIncident()"><i class="fa-solid fa-pen-to-square"></i> Modificar</button><button id="cecop-detail-delete" type="button" class="cecop-v2-danger" data-cecop-requires="delete" onclick="window.cecopV2DeleteIncident()"><i class="fa-solid fa-trash"></i> Borrar</button><button id="cecop-detail-archive" type="button" data-cecop-requires="edit" onclick="window.archivarIncidenteCECOP()"><i class="fa-solid fa-box-archive"></i> Finalizar / archivar</button><button id="cecop-detail-typify" type="button" data-cecop-requires="typify" class="cecop-v2-primary" onclick="window.cecopV2OpenTypification()"><i class="fa-solid fa-list-check"></i> Tipificar aviso</button></footer></section>
            <div id="cecop-incident-dialog" class="cecop-v2-overlay hidden"><form id="cecop-incident-form" class="cecop-v2-dialog cecop-v2-incident-dialog"><header><strong id="cecop-incident-dialog-title">Nuevo expediente CECOP</strong><button type="button" onclick="window.cecopV2CloseIncidentForm()">&times;</button></header><div class="cecop-v2-incident-form-grid"><label>Prioridad<select id="cecop-form-priority"><option value="0">P0 - Emergente</option><option value="1" selected>P1 - Urgente</option><option value="2">P2 - Demorable</option></select></label><label>Municipio<input id="cecop-form-municipality" type="text" maxlength="100"></label><label>Alertante<input id="cecop-form-caller" type="text" maxlength="120"></label><label>Teléfono / ANI<input id="cecop-form-phone" type="text" maxlength="40"></label><label>Tipo de vía<select id="cecop-form-street-type"><option value="">-</option><option>CALLE</option><option>AVENIDA</option><option>CARRETERA</option><option>CAMINO</option><option>PLAZA</option><option>RONDA</option><option>TRAVESIA</option><option>ACCESO</option><option>TERMINAL</option></select></label><label class="cecop-v2-form-wide">Nombre de vía<input id="cecop-form-street-name" type="text" maxlength="180"></label><label>Tipo núm.<select id="cecop-form-number-type"><option value="NUM">NUM</option><option value="KM">KM</option><option value="S/N">S/N</option></select></label><label>Número<input id="cecop-form-number" type="text" maxlength="30"></label><label>Bloque<input id="cecop-form-block" type="text" maxlength="30"></label><label>Escalera<input id="cecop-form-stair" type="text" maxlength="30"></label><label>Piso<input id="cecop-form-floor" type="text" maxlength="30"></label><label>Puerta<input id="cecop-form-door" type="text" maxlength="30"></label><label class="cecop-v2-form-full">Descripción del incidente<textarea id="cecop-form-description" maxlength="2000" required></textarea></label><p id="cecop-form-error" class="cecop-v2-form-error"></p></div><footer><button type="button" onclick="window.cecopV2CloseIncidentForm()">Cancelar</button><button id="cecop-form-save" type="submit" class="cecop-v2-primary">Guardar expediente</button></footer></form></div>
            <div id="cecop-confirm-dialog" class="cecop-v2-overlay hidden"><div class="cecop-v2-dialog cecop-v2-confirm-dialog"><header><strong id="cecop-confirm-title">Confirmación</strong><button type="button" onclick="window.cecopV2ResolveConfirmation(false)">&times;</button></header><p id="cecop-confirm-text"></p><footer><button type="button" onclick="window.cecopV2ResolveConfirmation(false)">Cancelar</button><button type="button" class="cecop-v2-danger" onclick="window.cecopV2ResolveConfirmation(true)">Confirmar</button></footer></div></div>
            <div id="cecop-typification-dialog" class="cecop-v2-overlay hidden"><div class="cecop-v2-dialog"><header><strong>Tipificación del aviso</strong><button type="button" onclick="window.cecopV2CloseTypification()">&times;</button></header><div class="cecop-v2-dialog-toolbar"><label for="cecop-typification-search">Buscar tipificación</label><input id="cecop-typification-search" type="search" placeholder="Incendio, rescate, asistencia..."><span>Selección: <strong id="cecop-typification-selected">NINGUNA</strong></span></div><div id="cecop-typification-tree" class="cecop-v2-typification-tree"></div><footer><button type="button" onclick="window.cecopV2CloseTypification()">Cancelar</button><button id="cecop-typification-confirm" type="button" class="cecop-v2-primary" onclick="window.cecopV2ConfirmTypification()" disabled>Confirmar tipificación</button></footer></div></div>
            <div id="cecop-module-message" class="cecop-v2-overlay hidden"><div class="cecop-v2-dialog cecop-v2-message-dialog"><header><strong id="cecop-module-message-title">SITREM CECOP</strong><button type="button" onclick="window.cecopV2CloseMessage()">&times;</button></header><p id="cecop-module-message-text"></p><footer><button type="button" onclick="window.cecopV2CloseMessage()">Aceptar</button></footer></div></div>`;

        const expedientTools = body.querySelector('#cecop-expedientes-section > header > div');
        if (expedientTools) {
            expedientTools.classList.add('cecop-v2-expedient-tools');
            expedientTools.insertAdjacentHTML('afterbegin', '<input id="cecop-incident-search" type="search" placeholder="Buscar expediente, dirección o tipificación" aria-label="Buscar expedientes"><button id="cecop-incident-order" type="button" title="Ordenar por fecha"><i class="fa-solid fa-arrow-down-wide-short"></i> Recientes</button>');
        }
        const resourceTools = body.querySelector('.cecop-v2-resource-tools');
        if (resourceTools) resourceTools.insertAdjacentHTML('beforeend', '<button id="cecop-resource-remove" type="button" data-cecop-requires="resources" onclick="window.cecopV2RemoveSelectedResource()"><i class="fa-solid fa-minus"></i> Retirar recurso</button>');
        const legacyAdmitButton = byId('cecop-detail-admit');
        if (legacyAdmitButton) legacyAdmitButton.remove();
        const detailUnitsHeader = body.querySelector('.cecop-v2-units-panel > header');
        if (detailUnitsHeader) detailUnitsHeader.textContent = 'Recursos asignados';
        const detailUnitsPanel = body.querySelector('.cecop-v2-units-panel');
        const detailKeysPanel = body.querySelector('.cecop-v2-keys-panel');
        const detailLogPanel = body.querySelector('.cecop-v2-log-panel');
        if (detailUnitsPanel) detailUnitsPanel.id = 'cecop-detail-resources-panel';
        if (detailKeysPanel) detailKeysPanel.id = 'cecop-detail-keys-panel';
        if (detailLogPanel) detailLogPanel.insertAdjacentHTML('afterend', `
            <div id="cecop-detail-typification-panel" class="cecop-v2-subpanel cecop-v2-inline-typification hidden">
                <header>Tipificar aviso antes de enviarlo a SITREM</header>
                <div class="cecop-v2-inline-typification-toolbar">
                    <input id="cecop-inline-typification-search" type="search" placeholder="Buscar tipificación">
                    <span>Selección: <strong id="cecop-inline-typification-selected">NINGUNA</strong></span>
                </div>
                <div id="cecop-inline-typification-tree" class="cecop-v2-typification-tree"></div>
            </div>`);

        const incidentForm = byId('cecop-incident-form');
        const incidentFormGrid = incidentForm && incidentForm.querySelector('.cecop-v2-incident-form-grid');
        if (incidentFormGrid) incidentFormGrid.insertAdjacentHTML('afterend', `
            <section id="cecop-new-typification-panel" class="cecop-v2-new-typification">
                <header>Tipificación CECOP</header>
                <div class="cecop-v2-inline-typification-toolbar">
                    <input id="cecop-new-typification-search" type="search" placeholder="Buscar tipificación">
                    <span>Selección: <strong id="cecop-new-typification-selected">NINGUNA</strong></span>
                </div>
                <div id="cecop-new-typification-tree" class="cecop-v2-typification-tree"></div>
            </section>`);

        body.insertAdjacentHTML('beforeend', `
            <div id="cecop-resource-catalog-dialog" class="cecop-v2-overlay hidden">
                <div class="cecop-v2-dialog cecop-v2-resource-catalog-dialog">
                    <header><strong>Catálogo de recursos CBCM</strong><button type="button" onclick="window.cecopV2CloseResourceCatalog()">&times;</button></header>
                    <div class="cecop-v2-dialog-toolbar cecop-v2-resource-catalog-toolbar">
                        <label for="cecop-resource-catalog-search">Buscar recurso</label>
                        <input id="cecop-resource-catalog-search" type="search" placeholder="Indicativo, parque o tipo de recurso">
                        <span id="cecop-resource-catalog-summary">0 recursos</span>
                    </div>
                    <div class="cecop-v2-table-scroll">
                        <table class="cecop-v2-table cecop-v2-resource-catalog-table"><thead><tr><th></th><th>Parque</th><th>Indicativo</th><th>Tipo de recurso</th><th>Dotación</th><th>Situación</th></tr></thead><tbody id="cecop-resource-catalog-body"></tbody></table>
                    </div>
                    <footer><button type="button" onclick="window.cecopV2CloseResourceCatalog()">Cancelar</button><button id="cecop-resource-catalog-confirm" type="button" class="cecop-v2-primary" onclick="window.cecopV2ConfirmResourceCatalog()" disabled>Activar para el incidente</button></footer>
                </div>
            </div>`);

        state.built = true;
        byId('cecop-line-action').addEventListener('click', handleLineAction);
        byId('cecop-typification-search').addEventListener('input', event => renderTree(event.target.value));
        byId('cecop-inline-typification-search').addEventListener('input', event => renderInlineTypification(event.target.value));
        byId('cecop-new-typification-search').addEventListener('input', event => renderNewIncidentTypification(event.target.value));
        byId('cecop-resource-catalog-search').addEventListener('input', event => {
            state.resourceCatalogQuery = event.target.value;
            renderResourceCatalog();
        });
        byId('cecop-incident-search').addEventListener('input', event => {
            state.incidentQuery = event.target.value;
            renderAll();
        });
        byId('cecop-incident-order').addEventListener('click', event => {
            state.incidentOrder = state.incidentOrder === 'desc' ? 'asc' : 'desc';
            event.currentTarget.innerHTML = state.incidentOrder === 'desc'
                ? '<i class="fa-solid fa-arrow-down-wide-short"></i> Recientes'
                : '<i class="fa-solid fa-arrow-up-wide-short"></i> Antiguos';
            renderAll();
        });
        byId('cecop-incident-form').addEventListener('submit', event => {
            event.preventDefault();
            window.cecopV2SaveIncidentForm();
        });
        body.querySelectorAll('[data-cecop-section]').forEach(button => button.addEventListener('click', () => window.cecopV2ShowSection(button.dataset.cecopSection)));
        body.querySelectorAll('[data-cecop-status-filter]').forEach(button => button.addEventListener('click', () => {
            state.statusFilter = button.dataset.cecopStatusFilter;
            body.querySelectorAll('[data-cecop-status-filter]').forEach(item => item.classList.toggle('is-active', item === button));
            window.cecopV2ShowSection('expedientes');
            renderAll();
        }));
        body.querySelectorAll('[data-cecop-menu]').forEach(button => button.addEventListener('click', () => handleMenu(button.dataset.cecopMenu)));
        setLine('idle');
        renderAll();
    }

    function handleMenu(menu) {
        if (menu !== 'gis') byId('cecop-gis-close')?.click();
        if (menu === 'gis') {
            if (window.mdtOpenCecopMap) window.mdtOpenCecopMap(byId('cecop-v2-root'));
            else if (typeof window.changeTab === 'function') window.changeTab('gemmagis');
            return;
        }
        if (menu === 'parques') {
            if (typeof window.sitremCbcmOpenModule === 'function') window.sitremCbcmOpenModule('parques');
            return;
        }
        if (menu === 'modules') {
            if (typeof window.sitremCbcmShowLauncher === 'function') window.sitremCbcmShowLauncher();
            return;
        }
        const labels = { almacen: 'Almacén', jefatura: 'Jefatura de guardia', gesparques: 'Gestión Gesparques' };
        showMessage(labels[menu] || 'SITREM CECOP', 'El módulo seleccionado no tiene todavía una sesión operativa asociada.');
    }

    window.renderListaCECOP = renderAll;
    window.seleccionarIncidenteCECOP = selectIncident;
    window.archivarIncidenteCECOP = function () {
        if (!can('edit')) {
            showMessage('Permiso insuficiente', 'Solo J2 CECOP y JS CECOP pueden finalizar o archivar expedientes.');
            return;
        }
        const incident = selectedIncident();
        if (!incident) return;
        requestConfirmation('Finalizar expediente', document.body.dataset.mdtProgram === 'cecop'
            ? 'Se cerrará el expediente ' + incident.id + ' en CECOP y se liberarán los recursos de Bomberos C.M. asignados. ¿Continuar?'
            : `¿Deseas finalizar y archivar el expediente ${incident.id}?`, async () => {
            const result = await mutateIncident('archive', {}, incident).catch(() => null);
            if (!result || !result.ok) {
                showMessage('Finalizar expediente', (result && result.reason) || 'No se ha podido archivar el expediente.');
                return;
            }
            state.selectedIncidentId = '';
            window.incidenteSeleccionadoBomberos = null;
            const detail = byId('cecop-detail-view');
            if (detail) detail.classList.add('hidden');
            renderAll();
        });
    };

    window.cecopV2Open = function () {
        buildInterface();
        const session = sessionInfo();
        if (session.cecopAccess !== true) {
            if (typeof window.sitremCbcmShowLauncher === 'function') window.sitremCbcmShowLauncher();
            return;
        }
        startClock();
        fetch(`https://${GetParentResourceName()}/getUnitChannels`, { method: 'POST', body: '{}' }).catch(() => {});
        window.switchCecopTab('activo');
        state.positions = Array.isArray(session.positions) ? session.positions.slice() : state.positions;
        state.posts = Array.isArray(session.posts) ? session.posts.slice() : state.posts;
        state.permissions = Object.assign({ view: true }, session.permissions || state.permissions);
        updateSession();
        renderAll();
        window.cecopV2LoadPosts();
    };

    window.cecopV2Suspend = function () {
        if (state.clockTimer) window.clearInterval(state.clockTimer);
        state.clockTimer = null;
        if (state.renderTimer) window.clearTimeout(state.renderTimer);
        state.renderTimer = null;
    };

    window.cecopV2Refresh = function () {
        fetch(`https://${GetParentResourceName()}/pedirRegistro112`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
        renderAll();
    };

    window.cecopV2RequestArchive = function () {
        fetch(`https://${GetParentResourceName()}/pedirHistorialCECOP`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    };

    window.switchCecopTab = function (tab) {
        buildInterface();
        const active = byId('cecop-area-activa');
        const archive = byId('cecop-area-buscar');
        const detail = byId('cecop-detail-view');
        if (detail) detail.classList.add('hidden');
        if (tab === 'buscar') {
            active.classList.add('hidden');
            archive.classList.remove('hidden');
            window.cecopV2RequestArchive();
            if (typeof legacy.renderArchive === 'function') legacy.renderArchive();
        } else {
            archive.classList.add('hidden');
            active.classList.remove('hidden');
            renderAll();
        }
    };

    window.cecopV2ShowSection = function (section) {
        window.switchCecopTab('activo');
        state.activeView = ['expedientes', 'llamadas', 'puesto'].includes(section) ? section : 'expedientes';
        document.querySelectorAll('#cecop-v2-root [data-cecop-section]').forEach(button => button.classList.toggle('is-active', button.dataset.cecopSection === section));
        document.querySelectorAll('#cecop-v2-root [data-cecop-view]').forEach(view => {
            const active = view.dataset.cecopView === state.activeView;
            view.classList.toggle('hidden', !active);
            view.classList.toggle('is-active', active);
        });
        if (state.activeView === 'puesto') window.cecopV2LoadPosts();
        renderAll();
    };

    window.cecopV2ClearStatusFilter = function () {
        state.statusFilter = '';
        document.querySelectorAll('#cecop-v2-root [data-cecop-status-filter]').forEach(button => button.classList.remove('is-active'));
        renderAll();
    };

    window.cecopV2OpenIncident = function (id) {
        buildInterface();
        selectIncident(id);
        const incident = findIncident(id);
        if (!incident) return;
        fillDetail(incident);
        byId('cecop-detail-view').classList.remove('hidden');
    };

    window.cecopV2CloseDetail = function () {
        const detail = byId('cecop-detail-view');
        if (detail) detail.classList.add('hidden');
        renderAll();
    };

    window.cecopV2OpenTypification = async function () {
        if (!can('typify')) {
            showMessage('Permiso insuficiente', 'El puesto activo no permite tipificar avisos.');
            return;
        }
        const incident = selectedIncident();
        if (!incident) {
            showMessage('Tipificación', 'Selecciona primero un aviso de la bandeja.');
            return;
        }
        if (!isCecopClassified(incident)) {
            if (!state.selectedTypification) {
                showMessage('Tipificación', 'Selecciona una tipificación antes de enviar el aviso a SITREM.');
                return;
            }
            await window.cecopV2ConfirmTypification();
            return;
        }
        state.selectedTypification = null;
        const notes = parseNotes(incident.notas);
        if (Array.isArray(notes.cecop_tipificacion_niveles)) state.selectedTypification = notes.cecop_tipificacion_niveles.slice();
        const selected = byId('cecop-typification-selected');
        const confirm = byId('cecop-typification-confirm');
        const search = byId('cecop-typification-search');
        if (selected) selected.textContent = state.selectedTypification ? state.selectedTypification.join(' > ') : 'NINGUNA';
        if (confirm) confirm.disabled = !state.selectedTypification;
        if (search) search.value = '';
        renderTree('');
        byId('cecop-typification-dialog').classList.remove('hidden');
    };

    window.cecopV2CloseTypification = function () {
        const dialog = byId('cecop-typification-dialog');
        if (dialog) dialog.classList.add('hidden');
    };

    window.cecopV2ConfirmTypification = async function () {
        const incident = selectedIncident();
        if (!incident || !state.selectedTypification || !can('typify')) return;
        const wasPendingTas = !isCecopClassified(incident);
        const confirm = byId('cecop-typification-confirm');
        const send = byId('cecop-detail-typify');
        if (confirm) confirm.disabled = true;
        if (send) send.disabled = true;
        const result = await mutateIncident('typification', { path: state.selectedTypification.slice() }).catch(() => null);
        if (!result || !result.ok) {
            showMessage('Error de tipificación', (result && result.reason) || 'No se ha podido confirmar la tipificación en el servidor.');
            if (confirm) confirm.disabled = false;
            if (send) send.disabled = false;
            return;
        }
        window.cecopV2CloseTypification();
        window.cecopV2CloseDetail();
        window.cecopV2ShowSection('expedientes');
        if (wasPendingTas) showMessage('Aviso enviado a SITREM', `El aviso ${incident.id} ya figura en el listado de expedientes CECOP.`);
    };

    window.cecopV2OpenResourceCatalog = function () {
        if (!can('resources')) {
            showMessage('Permiso insuficiente', 'El puesto activo no permite gestionar recursos.');
            return;
        }
        if (!state.selectedIncidentId) {
            showMessage('Asignación de recurso', 'Selecciona primero un expediente o una llamada.');
            return;
        }
        const incident = findIncident(state.selectedIncidentId);
        if (!incident || incidentStatus(incident) === 'closed') {
            showMessage('Asignación de recurso', 'No se pueden añadir recursos a un expediente cerrado.');
            return;
        }
        if (!isCecopClassified(incident)) {
            showMessage('Asignación de recurso', 'Envía primero el aviso TAS al listado de expedientes CECOP.');
            return;
        }
        state.resourceCatalogQuery = '';
        state.resourceCatalogSelection = '';
        const search = byId('cecop-resource-catalog-search');
        if (search) search.value = '';
        renderResourceCatalog();
        byId('cecop-resource-catalog-dialog').classList.remove('hidden');
    };

    window.cecopV2CloseResourceCatalog = function () {
        const dialog = byId('cecop-resource-catalog-dialog');
        if (dialog) dialog.classList.add('hidden');
        state.resourceCatalogSelection = '';
    };

    window.cecopV2ConfirmResourceCatalog = async function () {
        const callsign = state.resourceCatalogSelection;
        if (!callsign || !can('resources')) return;
        const confirm = byId('cecop-resource-catalog-confirm');
        if (confirm) confirm.disabled = true;
        const result = await mutateIncident('assign_resource', { unit: callsign }).catch(() => null);
        if (!result || !result.ok) {
            window.cecopV2CloseResourceCatalog();
            showMessage('Asignación de recurso', (result && result.reason) || 'No se ha podido asignar el recurso.');
            return;
        }
        state.selectedResource = callsign;
        window.cecopV2CloseResourceCatalog();
        renderResources();
    };

    window.cecopV2AssignSelectedResource = window.cecopV2OpenResourceCatalog;

    window.cecopV2RemoveSelectedResource = async function () {
        const incident = selectedIncident();
        const callsign = state.selectedResource;
        if (!incident || !isCecopClassified(incident) || !callsign || !can('resources') || incidentStatus(incident) === 'closed') return;
        const assigned = cecopAssignedResources(incident).some(unit => normalize(unit) === normalize(callsign));
        if (!assigned) return;
        const result = await mutateIncident('remove_resource', { unit: callsign }).catch(() => null);
        if (!result || !result.ok) showMessage('Retirada de recurso', (result && result.reason) || 'No se ha podido retirar el recurso.');
    };

    window.cecopV2ApplySession = function (payload) {
        payload = payload || {};
        state.posts = Array.isArray(payload.posts) ? payload.posts.slice() : state.posts;
        state.positions = Array.isArray(payload.positions) ? payload.positions.slice() : [];
        state.permissions = Object.assign({ view: true }, payload.permissions || {});
        updateSession();
        renderAll();
    };

    window.cecopV2LoadPosts = async function () {
        const result = await post('sitremCbcmGetPosts', {}).catch(() => null);
        if (!result || !result.ok) return;
        state.postRows = Array.isArray(result.rows) ? result.rows : [];
        state.posts = Array.isArray(result.posts) ? result.posts : state.posts;
        if (result.session) {
            state.positions = Array.isArray(result.session.positions) ? result.session.positions.slice() : [];
            state.permissions = Object.assign({ view: true }, result.session.permissions || {});
            if (typeof window.sitremCbcmApplyCecopSession === 'function') window.sitremCbcmApplyCecopSession(result.session, result.posts);
        }
        renderPosts();
        applyPermissionState();
        renderResources();
        renderJotas();
        updateSession();
    };

    window.cecopV2ApplyPosts = async function () {
        const button = byId('cecop-apply-posts');
        const positions = Array.from(document.querySelectorAll('#cecop-post-choices input:checked')).map(input => input.value);
        if (button) button.disabled = true;
        const result = await post('sitremCbcmSetPositions', { positions }).catch(() => null);
        if (button) button.disabled = false;
        if (!result || !result.ok) {
            showMessage('Puesto CECOP', (result && result.reason) || 'No se han podido aplicar los puestos seleccionados.');
            return;
        }
        state.positions = Array.isArray(result.session && result.session.positions) ? result.session.positions.slice() : [];
        state.permissions = Object.assign({ view: true }, (result.session && result.session.permissions) || {});
        state.posts = Array.isArray(result.posts) ? result.posts : state.posts;
        if (typeof window.sitremCbcmApplyCecopSession === 'function') window.sitremCbcmApplyCecopSession(result.session, result.posts);
        renderAll();
        window.cecopV2LoadPosts();
    };

    function setIncidentFormValue(id, value) {
        const element = byId(id);
        if (element) element.value = value == null ? '' : String(value);
    }

    function resetIncidentForm() {
        const form = byId('cecop-incident-form');
        if (form) form.reset();
        setIncidentFormValue('cecop-form-priority', '1');
        const search = byId('cecop-new-typification-search');
        if (search) search.value = '';
        const error = byId('cecop-form-error');
        if (error) error.textContent = '';
    }

    window.cecopV2OpenNewIncident = function () {
        if (!can('create')) {
            showMessage('Permiso insuficiente', 'El puesto activo no permite abrir expedientes nuevos.');
            return;
        }
        state.editingIncidentId = '';
        state.selectedTypification = null;
        resetIncidentForm();
        byId('cecop-incident-dialog-title').textContent = 'Nuevo expediente CECOP';
        byId('cecop-form-save').textContent = 'ENVIAR A SITREM';
        byId('cecop-incident-form').classList.remove('is-editing');
        renderNewIncidentTypification('');
        byId('cecop-incident-dialog').classList.remove('hidden');
    };

    window.cecopV2OpenEditIncident = function () {
        const incident = selectedIncident();
        if (!incident || !can('edit')) return;
        const notes = parseNotes(incident.notas);
        state.editingIncidentId = String(incident.id);
        resetIncidentForm();
        setIncidentFormValue('cecop-form-priority', String(incidentPriority(incident)).replace(/^P/i, '') || '1');
        setIncidentFormValue('cecop-form-municipality', notes.municipio || '');
        setIncidentFormValue('cecop-form-caller', incidentCaller(incident) === 'No identificado' ? '' : incidentCaller(incident));
        setIncidentFormValue('cecop-form-phone', incidentPhone(incident) === 'No disponible' ? '' : incidentPhone(incident));
        setIncidentFormValue('cecop-form-street-type', notes.tipo_via || '');
        setIncidentFormValue('cecop-form-street-name', notes.nombre_via || (!notes.tipo_via ? incident.ubicacion || '' : ''));
        setIncidentFormValue('cecop-form-number-type', notes.tipo_num || 'NUM');
        setIncidentFormValue('cecop-form-number', notes.numero || notes.num || '');
        setIncidentFormValue('cecop-form-block', notes.bloque || '');
        setIncidentFormValue('cecop-form-stair', notes.escalera || '');
        setIncidentFormValue('cecop-form-floor', notes.piso || '');
        setIncidentFormValue('cecop-form-door', notes.puerta || '');
        setIncidentFormValue('cecop-form-description', incidentDescription(incident));
        byId('cecop-incident-dialog-title').textContent = `Modificar expediente ${incident.id}`;
        byId('cecop-form-save').textContent = 'Guardar cambios';
        byId('cecop-incident-form').classList.add('is-editing');
        byId('cecop-incident-dialog').classList.remove('hidden');
    };

    window.cecopV2CloseIncidentForm = function () {
        const dialog = byId('cecop-incident-dialog');
        if (dialog) dialog.classList.add('hidden');
        const form = byId('cecop-incident-form');
        if (form) form.classList.remove('is-editing');
        if (!state.editingIncidentId) state.selectedTypification = null;
        state.editingIncidentId = '';
    };

    function collectIncidentForm() {
        const value = id => String((byId(id) && byId(id).value) || '').trim();
        const data = {
            priority: value('cecop-form-priority'), municipality: value('cecop-form-municipality'),
            caller: value('cecop-form-caller'), phone: value('cecop-form-phone'),
            streetType: value('cecop-form-street-type'), streetName: value('cecop-form-street-name'),
            numberType: value('cecop-form-number-type'), number: value('cecop-form-number'),
            block: value('cecop-form-block'), stair: value('cecop-form-stair'),
            floor: value('cecop-form-floor'), door: value('cecop-form-door'),
            description: value('cecop-form-description'),
            typificationPath: state.selectedTypification ? state.selectedTypification.slice() : []
        };
        const street = [data.streetType, data.streetName].filter(Boolean).join(' ');
        const number = [data.numberType, data.number].filter(Boolean).join(' ');
        data.location = [street, number, data.block && `BLQ ${data.block}`, data.stair && `ESC ${data.stair}`, data.floor && `PISO ${data.floor}`, data.door && `PTA ${data.door}`, data.municipality].filter(Boolean).join(', ');
        return data;
    }

    window.cecopV2SaveIncidentForm = async function () {
        const data = collectIncidentForm();
        const error = byId('cecop-form-error');
        const save = byId('cecop-form-save');
        if (!data.description) {
            if (error) error.textContent = 'Escribe una descripción del incidente.';
            return;
        }
        if (!state.editingIncidentId && (!data.municipality || !data.streetName)) {
            if (error) error.textContent = 'Indica al menos el municipio y el nombre de la vía.';
            return;
        }
        if (!state.editingIncidentId && !data.typificationPath.length) {
            if (error) error.textContent = 'Selecciona la tipificación CECOP antes de enviar el expediente.';
            return;
        }
        if (save) save.disabled = true;
        let result;
        if (state.editingIncidentId) {
            result = await mutateIncident('edit', data).catch(() => null);
        } else {
            result = await post('sitremCbcmCreateIncident', data).catch(() => null);
            if (result && result.incident) applyIncidentUpdate(result.incident);
        }
        if (save) save.disabled = false;
        if (!result || !result.ok) {
            if (error) error.textContent = (result && result.reason) || 'No se ha podido guardar el expediente.';
            return;
        }
        const createdId = result.incident && result.incident.id;
        window.cecopV2CloseIncidentForm();
        window.cecopV2ShowSection('expedientes');
        if (createdId) selectIncident(createdId);
        renderAll();
    };

    window.cecopV2AdmitIncident = async function () {
        if (!can('tas_convert')) return;
        const result = await mutateIncident('admit').catch(() => null);
        if (!result || !result.ok) {
            showMessage('Incorporar aviso TAS', (result && result.reason) || 'No se ha podido incorporar el aviso.');
            return;
        }
        const incident = selectedIncident();
        if (incident) fillDetail(incident);
        if (can('typify')) window.cecopV2OpenTypification();
    };

    window.cecopV2DeleteIncident = function () {
        const incident = selectedIncident();
        if (!incident || !can('delete')) return;
        requestConfirmation('Borrar expediente', document.body.dataset.mdtProgram === 'cecop'
            ? 'Se borrará el expediente ' + incident.id + ' de CECOP y se liberarán sus recursos. Se conservará el registro en SIGE y TAS. ¿Continuar?'
            : `¿Deseas borrar definitivamente el expediente ${incident.id}?`, async () => {
            const result = await mutateIncident('delete', {}, incident).catch(() => null);
            if (!result || !result.ok) {
                showMessage('Borrar expediente', (result && result.reason) || 'No se ha podido borrar el expediente.');
                return;
            }
            const detail = byId('cecop-detail-view');
            if (detail) detail.classList.add('hidden');
        });
    };

    window.cecopV2SetResourceKey = async function (unit, key) {
        if (!can('keys')) return;
        const result = await mutateIncident('key', { unit, key }).catch(() => null);
        if (!result || !result.ok) showMessage('Control de intervención', (result && result.reason) || 'No se ha podido registrar la clave.');
        const incident = selectedIncident();
        if (incident && byId('cecop-detail-view') && !byId('cecop-detail-view').classList.contains('hidden')) fillDetail(incident);
    };

    window.cecopV2RemoveResource = async function (unit) {
        if (!can('resources') || !unit) return;
        const result = await mutateIncident('remove_resource', { unit }).catch(() => null);
        if (!result || !result.ok) {
            showMessage('Retirada de recurso', (result && result.reason) || 'No se ha podido retirar el recurso.');
            return;
        }
        const incident = selectedIncident();
        if (incident && byId('cecop-detail-view') && !byId('cecop-detail-view').classList.contains('hidden')) fillDetail(incident);
    };

    window.cecopV2AssignDetailResource = async function () {
        const unit = byId('cecop-detail-unit-select')?.value;
        if (!unit || !can('resources')) return;
        const result = await mutateIncident('assign_resource', { unit }).catch(() => null);
        if (!result?.ok) showMessage('Asignación de recurso', result?.reason || 'No se pudo asignar el recurso.');
    };
    window.cecopV2SetSelectedKey = function (key) {
        const select = byId('cecop-select-clave-unidad');
        if (select && select.value) window.cecopV2SetResourceKey(select.value, key);
    };

    window.cecopV2SaveResourceComment = async function (unit, comment) {
        if (!can('resources')) return;
        const result = await mutateIncident('resource_comment', { unit, comment }).catch(() => null);
        if (!result || !result.ok) showMessage('Comentario del recurso', (result && result.reason) || 'No se ha podido guardar el comentario.');
    };

    window.enviarComentarioCECOP = async function () {
        if (!can('notes')) return;
        const input = byId('cecop-input');
        const comment = String(input && input.value || '').trim();
        if (!comment) return;
        const result = await mutateIncident('comment', { comment }).catch(() => null);
        if (!result || !result.ok) {
            showMessage('Anotación CECOP', (result && result.reason) || 'No se ha podido guardar la anotación.');
            return;
        }
        if (input) input.value = '';
        const incident = selectedIncident();
        if (incident) fillDetail(incident);
    };

    window.cecopV2CallResource = async function (callsign) {
        if (!callsign || state.callingResource || !can('calls')) return;
        state.callingResource = callsign;
        renderJotas();
        if (typeof window.startCallingTone === 'function') window.startCallingTone();
        const result = await post('sitremCbcmCallResource', { callsign }).catch(() => null);
        if (!result || !result.ok) {
            state.callingResource = '';
            if (typeof window.stopCallingTone === 'function') window.stopCallingTone();
            renderJotas();
            showMessage('Llamada a jefatura', (result && (result.reason || result.message)) || 'No se ha podido iniciar la llamada.');
            return;
        }
        setLine('outgoing', { callId: result.callId, peerName: result.callsign || callsign });
        if (typeof window.recursosLateralShowOutgoingPhone === 'function') {
            window.recursosLateralShowOutgoingPhone({ callId: result.callId, peerName: result.callsign || callsign, callerName: result.callerName || 'CECOP CBCM' });
        }
        state.callingResource = '';
        renderJotas();
    };

    window.cecopV2ResolveConfirmation = function (confirmed) {
        const dialog = byId('cecop-confirm-dialog');
        if (dialog) dialog.classList.add('hidden');
        const action = state.confirmAction;
        state.confirmAction = null;
        if (confirmed && typeof action === 'function') action();
    };

    window.cecopV2CallAlertant = function () {
        if (!can('calls')) {
            showMessage('Permiso insuficiente', 'El puesto activo solo permite consultar información.');
            return;
        }
        const incident = findIncident(state.selectedIncidentId);
        if (incident && document.body.dataset.mdtProgram === "cecop" && window.parent.opsRecall(incidentPhone(incident))) return;
        if (!incident) return;
        const notes = parseNotes(incident.notas);
        const source = incidentSource(incident);
        const numericSource = /^\d+$/.test(source) ? Number(source) : null;
        const identifier = notes.origen_identifier || (!numericSource && source !== 'N/A' ? source : '');
        if (!numericSource && !identifier) {
            showMessage('Llamada al alertante', 'El aviso no contiene un identificador conectado al que se pueda rellamar.');
            return;
        }
        setLine('outgoing', { peerName: incidentCaller(incident), incidentId: incident.id });
        fetch(`https://${GetParentResourceName()}/rellamadaOperador`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ sourceId: numericSource, identifier, targetName: incidentCaller(incident), callerName: 'CECOP CBCM', incidentId: incident.id }),
        }).catch(() => setLine('idle', { reason: 'Error de comunicación' }));
    };

    window.cecopV2CloseMessage = function () {
        const overlay = byId('cecop-module-message');
        if (overlay) overlay.classList.add('hidden');
    };

    window.cecopV2UpdateSession = updateSession;

    window.addEventListener('message', event => {
        const data = event.data || {};
        const hasUnitList = data.units !== null && typeof data.units === 'object';
        if (data.action === 'sync_units' && hasUnitList) state.activeUnits = data.units;
        if (data.action === 'cecop_posts_sync') {
            state.postRows = Array.isArray(data.rows) ? data.rows : [];
            if (isModuleVisible()) renderPosts();
        }
        if (['sync_units', 'cargar_registro_112', 'actualizar_aviso', 'aviso_eliminado', 'sync_tas_estado'].includes(data.action)
            && (data.action !== 'sync_units' || hasUnitList)) {
            window.clearTimeout(state.renderTimer);
            if (isModuleVisible()) state.renderTimer = window.setTimeout(renderAll, 30);
        }
        if (data.action === 'cargar_historial_cecop' && isModuleVisible() && typeof legacy.renderArchive === 'function') window.setTimeout(legacy.renderArchive, 0);
        if (data.action === 'tablet_phone_incoming') setLine('incoming', data.data || {});
        if (data.action === 'tablet_phone_outgoing') setLine('outgoing', data.data || {});
        if (data.action === 'tablet_phone_connected') {
            state.callingResource = '';
            setLine('connected', data.data || {});
        }
        if (['tablet_phone_cancelled', 'tablet_phone_ended'].includes(data.action)) {
            state.callingResource = '';
            setLine('idle');
        }
        if (data.action === 'tablet_phone_failed') {
            state.callingResource = '';
            setLine('idle', { reason: data.reason || 'Llamada no atendida' });
        }
    });

    window.addEventListener('unitChannelsUpdated', () => {
        if (isModuleVisible()) renderAll();
    });
    window.addEventListener('sitremCbcmShellReady', buildInterface);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildInterface);
    else buildInterface();
})();
