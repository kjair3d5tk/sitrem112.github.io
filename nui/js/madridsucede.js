(function() {
    const RESOURCE_STATUSES = [
        'Disponible', 'Asignado', 'En camino', 'En lugar', 'Traslado',
        'En hospital', 'Movilizacion', 'Salida lugar', 'Hospital',
        'No guardia', 'Guardia', 'Clave 12', 'No disponible', 'Fuera de servicio'
    ];
    const INCIDENT_STATES = ['Pendiente', 'Asignado', 'En curso', 'En traslado', 'En hospital', 'Pendiente de cierre', 'Finalizado'];
    const INCIDENT_CODES = window.MdtMadridSamurIncidentCodes || [];
    window.SAMUR_INCIDENT_CODES = INCIDENT_CODES;

    window.madridSucede = window.madridSucede || {
        primary: 'fichas',
        secondary: 'activos',
        adminSection: 'recursos',
        incidents: [],
        storedResources: [],
        crew: [],
        config: [],
        personnel: [],
        steResources: [],
        samurReports: [],
        permissions: {},
        positions: {},
        map: null,
        mapImage: null,
        mapLayer: null,
        mapMarkers: null,
        mapRenderTimer: null,
        mapPopupOpen: false,
        mapBounds: [[-5115.5, -6634.2], [9996.0, 5043.0]],
        mapFilters: {
            activeIncidents: true,
            finalizedIncidents: true,
            resources: true,
            bases: true
        },
        showFleetPark: true,
        filters: {},
        renderDeferred: null,
        editingUntil: 0
    };

    const state = window.madridSucede;
    state.renderDeferred = state.renderDeferred || null;
    state.editingUntil = Number(state.editingUntil || 0);
    state.mapFilters = {
        activeIncidents: true,
        finalizedIncidents: true,
        resources: true,
        bases: true,
        ...(state.mapFilters || {})
    };
    state.mapMarkers = state.mapMarkers || {
        incidents: new Map(),
        resources: new Map(),
        bases: new Map()
    };

    function effectivePermissions() {
        if (state.permissions && typeof state.permissions.canAdmin === 'boolean') {
            return state.permissions;
        }

        const job = typeof currentJob !== 'undefined' ? currentJob : '';
        const grade = Number(typeof agenteRango !== 'undefined' ? agenteRango : 0);
        const allowed = window.madridSucedeCanAccess(job, grade);
        const admin = allowed && job !== 'police';

        return {
            profile: admin ? 'Administrador' : allowed ? 'Operativo' : 'Sin perfil',
            canOperate: allowed,
            canSupervise: admin,
            canAdmin: admin,
            job,
            grade
        };
    }

    function currentSucedeFaction() {
        const job = String((typeof currentJob !== 'undefined' && currentJob) || effectivePermissions().job || '').toLowerCase();
        if (job === 'ambulance') return 'SAMUR-PC';
        if (job === 'firefighter') return 'BOMBEROS';
        if (job === 'police') return PMM;
        return 'OTROS';
    }

    function post(endpoint, payload) {
        return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
            method: 'POST',
            body: JSON.stringify(payload || {})
        }).catch(() => {});
    }

    function sucedeIsTextInput(target) {
        return target && target.closest && target.closest('.sucede-app')
            && (target.matches('input, textarea, select') || target.isContentEditable);
    }

    function sucedeIsEditingNow() {
        return Date.now() < Number(state.editingUntil || 0) || sucedeIsTextInput(document.activeElement);
    }

    function refreshActiveTables() {
        renderSession();
        renderActiveIncidents();
        renderResources();
    }

    function flushDeferredRender() {
        if (!state.renderDeferred || sucedeIsEditingNow()) return;
        const pending = state.renderDeferred;
        state.renderDeferred = null;
        if (pending === 'map') scheduleMapRender();
        else if (pending === 'fichas') renderFichas();
        else if (pending === 'active') refreshActiveTables();
        else if (pending === 'admin') renderAdmin();
        else renderPrimary();
    }

    function renderPrimaryWhenIdle(kind) {
        if (sucedeIsEditingNow()) {
            state.renderDeferred = kind || 'primary';
            return;
        }
        state.renderDeferred = null;
        if (kind === 'map') scheduleMapRender();
        else if (kind === 'fichas') renderFichas();
        else if (kind === 'active') refreshActiveTables();
        else if (kind === 'admin') renderAdmin();
        else renderPrimary();
    }

    document.addEventListener('focusin', function(event) {
        if (!sucedeIsTextInput(event.target)) return;
        state.editingUntil = Date.now() + 60000;
        try { fetch(`https://${GetParentResourceName()}/bloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {}); } catch (e) {}
    }, true);

    document.addEventListener('focusout', function(event) {
        if (!sucedeIsTextInput(event.target)) return;
        state.editingUntil = Date.now() + 250;
        setTimeout(flushDeferredRender, 300);
    }, true);

    document.addEventListener('input', function(event) {
        if (!sucedeIsTextInput(event.target)) return;
        state.editingUntil = Date.now() + 60000;
    }, true);

    document.addEventListener('change', function(event) {
        if (!sucedeIsTextInput(event.target)) return;
        state.editingUntil = Date.now() + 1000;
    }, true);

    document.addEventListener('keydown', function(event) {
        if (!sucedeIsTextInput(event.target)) return;
        event.stopPropagation();
    }, true);

    function esc(value) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function key(value) {
        return encodeURIComponent(String(value || ''));
    }

    function decodeKey(value) {
        try { return decodeURIComponent(value); } catch (e) { return value; }
    }

    function normalizeCallsign(value) {
        let text = String(value || '').toUpperCase();
        const alias = text.match(/\(([^)]+)\)/);
        if (alias && alias[1]) text = alias[1];
        text = text
            .replace(/^COCHE[\s-]*/, 'CO-')
            .replace(/^BOMBA[\s-]*/, 'BO-')
            .replace(/^ESCALA[\s-]*/, 'ET-')
            .replace(/^EMERGENCIA[\s-]*/, 'EM-')
            .replace(/^APEOS[\s-]*/, 'AP-')
            .replace(/^SIERRA[\s-]*/, 'SR-');
        if (/^JOTA\s*0?1/.test(text)) text = 'OSCAR-8';
        return text.replace(/[^A-Z0-9]/g, '');
    }

    function normalizeText(value) {
        return String(value || '').toUpperCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    const SUCEDE_FIRE_RESOURCES = [
        'CECOP/CENTRAL', 'PARQUE 5', 'CO-51', 'BO-51', 'ET-51', 'PARQUE 8',
        'CO-81', 'BO-81', 'ET-81', 'EM-81', 'AP-81', 'SR-08', 'OSCAR-8'
    ];
    const PMM = 'P. MUNICIPAL MADRID';
    const SUCEDE_PMM_RESOURCES = [
        'VICTOR-0/CECOM', 'FERROL 3', 'MADRID-03', 'PUERTO-301', 'PUERTO-310',
        'PUERTO-311', 'PUERTO-312', 'PUERTO-313', 'PUERTO-314', 'PUERTO-315',
        'PUERTO-399', 'COSTA-301', 'COSTA-310', 'COSTA-311', 'RETIRO-30',
        'RETIRO-33', 'CIMA-6101', 'CIMA-6110', 'CIMA-6111', 'ITE-6210',
        'OMEGA-3501', 'OMEGA-3510', 'OMEGA-3520', 'CAN-3510', 'ECO-5610'
    ];
    const EDITABLE_FACTIONS = ['BOMBEROS', PMM, 'OTROS'];
    const RESOURCE_SECTIONS = [
        { id: 'samur', faction: 'SAMUR-PC', label: 'SAMUR-PC' },
        { id: 'public', faction: 'BOMBEROS', label: 'BOMBEROS' },
        { id: 'pmm', faction: PMM, label: 'POLICÍA MUNICIPAL DE MADRID' }
    ];
    const PUBLIC_RESOURCE_CATALOG = [
        ...SUCEDE_FIRE_RESOURCES.map(callsign => ({ callsign, faction: 'BOMBEROS' })),
        ...SUCEDE_PMM_RESOURCES.map(callsign => ({ callsign, faction: PMM }))
    ];

    function resourceSections() {
        const faction = currentSucedeFaction();
        return [...RESOURCE_SECTIONS].sort((a, b) => Number(b.faction === faction) - Number(a.faction === faction));
    }

    function canOpenSteSamur() {
        return currentSucedeFaction() === 'SAMUR-PC';
    }

    function isSteResource(resource) {
        return Boolean(resource && (resource.ste_owned || resource.faction === 'SAMUR-PC'));
    }

    function steIncident(incident) {
        return parseAgencies(incident).some(agency => /^SAMUR(?:[ -]?PC)?$/.test(normalizeText(agency)));
    }

    function canUpdateIncidentStatus(incident) {
        const faction = currentSucedeFaction();
        if (faction === 'SAMUR-PC') return false;
        if (!steIncident(incident)) return true;
        const agencies = parseAgencies(incident).map(normalizeText);
        return faction === 'BOMBEROS' ? agencies.some(agency => agency.startsWith('BOMBEROS'))
            : faction === PMM && agencies.some(agency => [PMM, 'PMM', 'POLICIA MUNICIPAL'].includes(agency));
    }

    function parseNotes(incident) {
        const notes = incident && (incident.notas || incident.seguimiento);
        if (notes && typeof notes === 'object') return notes;
        if (window.parseNotas) return window.parseNotas(notes);
        try { return JSON.parse(notes || '{}') || {}; } catch (e) { return {}; }
    }

    function parseAgencies(incident) {
        let raw = incident && (incident.agencias || incident.agencia);
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) {}
            return raw.split(',').map(v => v.trim()).filter(Boolean);
        }
        return [];
    }

    function normalizeIncident(incident) {
        if (!incident || typeof incident !== 'object') return null;
        const normalized = { ...incident };

        if (!normalized.notas && normalized.seguimiento) {
            normalized.notas = typeof normalized.seguimiento === 'string'
                ? normalized.seguimiento
                : JSON.stringify(normalized.seguimiento);
        }
        if (!normalized.fecha) normalized.fecha = new Date().toISOString();
        return normalized;
    }

    function upsertIncident(incident) {
        const normalized = normalizeIncident(incident);
        if (!normalized || normalized.id === undefined || normalized.id === null) return;

        const id = String(normalized.id);
        const index = state.incidents.findIndex(current => String(current.id) === id);
        if (index === -1) state.incidents.unshift(normalized);
        else state.incidents[index] = { ...state.incidents[index], ...normalized };
    }

    function mergeIncidents(incidents) {
        if (!Array.isArray(incidents)) return;
        incidents.forEach(upsertIncident);
        state.incidents.sort((a, b) => String(b.fecha || b.id || '').localeCompare(String(a.fecha || a.id || '')));
    }

    function renderIncidentChanges() {
        if (typeof currentActiveTab === 'undefined' || currentActiveTab !== 'madridsucede') return;
        if (state.primary === 'emergencias') renderPrimaryWhenIdle('map');
        else if (state.primary === 'fichas') renderPrimaryWhenIdle('fichas');
    }

    function parseDateTimeValue(value) {
        if (!value) return null;
        if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

        if (typeof value === 'number' && Number.isFinite(value)) {
            let stamp = value;
            if (stamp > 9999999999999) {
                while (stamp > 9999999999999) stamp = Math.floor(stamp / 1000);
            } else if (stamp <= 9999999999) {
                stamp = stamp * 1000;
            }
            const date = new Date(stamp);
            return Number.isNaN(date.getTime()) ? null : date;
        }

        const text = String(value).trim();
        if (!text) return null;
        const timestampMatch = text.match(/^(\d{10,16})(?:\D|$)/);
        if (timestampMatch) {
            let stamp = Number(timestampMatch[1]);
            if (stamp > 9999999999999) {
                while (stamp > 9999999999999) stamp = Math.floor(stamp / 1000);
            } else if (stamp <= 9999999999) {
                stamp = stamp * 1000;
            }
            const date = new Date(stamp);
            return Number.isNaN(date.getTime()) ? null : date;
        }
        if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(text)) return new Date(text.replace(' ', 'T'));
        if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return new Date(text);

        return null;
    }
    function madridDateParts(value) {
        const date = parseDateTimeValue(value);
        if (!date) return null;
        const parts = new Intl.DateTimeFormat('es-ES', {
            timeZone: 'Europe/Madrid',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }).formatToParts(date);
        const byType = {};
        parts.forEach(part => { if (part.type !== 'literal') byType[part.type] = part.value; });
        return byType;
    }

    function timeText(value) {
        if (!value) return '--:--';
        const parts = madridDateParts(value);
        if (parts) return `${parts.hour}:${parts.minute}`;
        const text = String(value);
        const match = text.match(/(\d{1,2}:\d{2})/);
        return match ? match[1] : text.slice(0, 5);
    }

    function dateText(value) {
        if (!value) return '--/--/----';
        const parts = madridDateParts(value);
        if (parts) return `${parts.day}/${parts.month}/${parts.year}`;
        return String(value).split(' ')[0];
    }

    function dateTimeText(value) {
        if (!value) return '-';
        const parts = madridDateParts(value);
        if (parts) return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
        return String(value);
    }

    function incidentTimestamp(incident) {
        const notes = parseNotes(incident);
        const candidates = [
            notes.timestamp, notes.created_at, notes.createdAt, notes.fecha, notes.fecha_creacion,
            incident && incident.fecha, incident && incident.created_at, incident && incident.updated_at,
            incident && incident.hora, notes.hora
        ];
        for (const value of candidates) {
            const parsed = parseDateTimeValue(value);
            if (parsed) return parsed;
        }

        const timeOnly = String((incident && incident.hora) || notes.hora || '').match(/^(\d{1,2}):(\d{2})/);
        if (timeOnly) {
            const date = new Date();
            date.setHours(Number(timeOnly[1]), Number(timeOnly[2]), 0, 0);
            if (date.getTime() - Date.now() > 5 * 60000) date.setDate(date.getDate() - 1);
            return date;
        }
        return null;
    }

    function incidentAgeMinutes(incident) {
        const date = incidentTimestamp(incident);
        if (!date) return null;
        return (Date.now() - date.getTime()) / 60000;
    }

    function isRecentIncident(incident, minutes) {
        const age = incidentAgeMinutes(incident);
        return age !== null && age >= -5 && age <= minutes;
    }

    function incidentMunicipality(incident) {
        const notes = parseNotes(incident);
        return notes.municipio || incident.municipio || notes.localidad || incident.localidad || notes.city || incident.city || 'MADRID';
    }

    function isMadridMunicipality(incident) {
        const municipality = normalizeText(incidentMunicipality(incident));
        if (!municipality) return true;
        return municipality.includes('MADRID') && !/MAJAD|BOADILLA/.test(municipality);
    }

    function tableCellText(header, value) {
        if (value === undefined || value === null || value === '') return '-';
        const label = String(header || '').toLowerCase();
        if (/actualizado|entrada|salida|cierre|fecha.*hora/.test(label)) return dateTimeText(value);
        if (/^hora$|hora contacto|hora finalizacion|llegada hospital/.test(label)) return timeText(value);
        if (/^fecha$/.test(label)) return dateText(value);
        return value;
    }

    function nowHHMM() {
        if (window.mdtNowHHMM) return window.mdtNowHHMM();
        return new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    }

    function incidentState(incident) {
        const notes = parseNotes(incident);
        const ownStatus = notes.sucede_statuses && notes.sucede_statuses[currentSucedeFaction()];
        if (ownStatus) return ownStatus;
        if (notes.estado_global) return notes.estado_global;
        const states = Object.values(notes.states || {}).filter(Boolean);
        const values = states.map(v => String(v.estado || ''));
        if (values.length && values.every(v => v === 'Finalizado')) return 'Finalizado';
        if (values.some(v => /hospital/i.test(v))) return 'En hospital';
        if (values.some(v => /traslado|retirada/i.test(v))) return 'En traslado';
        if (values.some(v => /lugar|intervencion|curso/i.test(v))) return 'En curso';
        if ((notes.unidades_asignadas || []).length) return 'Asignado';
        return incident.estado || 'Pendiente';
    }

    function isFinalized(incident) {
        const status = normalizeText(incidentState(incident));
        return /FINALIZADO|RESUELTO|CERRADO/.test(status);
    }

    function isCanceledOrRejected(incident) {
        const status = normalizeText(incidentState(incident));
        return /NO ENVIO RECURSO|NO ACEPTADO|CANCELADO|ARCHIVADO/.test(status);
    }

    function incidentInfo(incident) {
        const notes = parseNotes(incident);
        const address = incident.ubicacion || notes.calle || 'SIN DIRECCION';
        return {
            id: String(incident.id || ''),
            date: dateText(incident.fecha),
            time: timeText(notes.hora || incident.fecha || incident.hora),
            district: notes.distrito || notes.district || notes.municipio || 'MADRID',
            address,
            type: incident.tipo || 'NO TIPIFICADO',
            description: notes.descripcion || notes.comentarios_op || notes.observaciones || 'Sin descripcion',
            status: incidentState(incident),
            resources: Array.isArray(notes.unidades_asignadas) ? notes.unidades_asignadas : [],
            hospital: notes.hospital || '',
            result: notes.resultado || notes.resultado_final || '',
            closed: notes.hora_cierre || notes.cierre || '',
            notes
        };
    }

    function incidentAgencyRows(incident, notes) {
        const rows = new Map();
        const setAgency = (value, { status = 'Pendiente', change = '', operator = '', comment = '' } = {}) => {
            const agency = window.normalizarAgencia112 ? window.normalizarAgencia112(value) : String(value || '').trim();
            if (!agency) return;
            rows.set(normalizeText(agency), { agency, status, change, operator, comment });
        };

        parseAgencies(incident).forEach(agency => setAgency(agency));
        for (const states of [notes.states, notes.tas_states]) {
            if (!states || typeof states !== 'object') continue;
            Object.entries(states).forEach(([agency, entry]) => {
                if (typeof entry === 'string') {
                    setAgency(agency, { status: entry });
                } else if (entry && typeof entry === 'object') {
                    setAgency(entry.agencia || agency, {
                        status: entry.estado,
                        change: entry.cambio || entry.tiempo,
                        operator: entry.operador,
                        comment: entry.comentario
                    });
                }
            });
        }
        return [...rows.values()];
    }

    function finalizationReasonText(item) {
        if (!item) return '';
        if (typeof item === 'string') return item;
        return item.motivo || item.reason || item.resultado || '';
    }

    function assignedResourceControls(info) {
        const notes = info.notes || {};
        const completed = notes.recursos_finalizados && typeof notes.recursos_finalizados === 'object' ? notes.recursos_finalizados : {};
        const reasons = notes.recursos_motivos_finalizacion && typeof notes.recursos_motivos_finalizacion === 'object' ? notes.recursos_motivos_finalizacion : {};
        if (!info.resources.length) return '-';
        return `<div class="sucede-assigned-resource-list">${info.resources.map(callsign => {
            const resource = findResource(callsign) || {};
            const done = completed[callsign] === true;
            const reason = finalizationReasonText(reasons[callsign]);
            const imported = isSteResource(resource);
            return `<span class="sucede-assigned-resource ${done ? 'finalized' : ''}">
                <b>${esc(callsign)}</b>
                ${done ? `<small>${esc(reason || 'Finalizado')}</small>` : ''}
                ${!done && !imported ? `<button title="Retirar recurso del aviso" onclick="window.sucedeConfirmRemoveResource('${key(info.id)}','${key(callsign)}')">RETIRAR</button>` : ''}
                ${!done && imported ? '<small>STE-SAMUR</small>' : ''}
            </span>`;
        }).join('')}</div>`;
    }

    function historicalResourceSummary(notes) {
        const removed = Array.isArray(notes.recursos_desasignados) ? notes.recursos_desasignados : [];
        const reasons = notes.recursos_motivos_finalizacion && typeof notes.recursos_motivos_finalizacion === 'object' ? notes.recursos_motivos_finalizacion : {};
        const finalizedRows = Object.entries(reasons).map(([callsign, data]) => ({
            callsign,
            type: 'Finalizacion CISEM',
            time: data && data.time,
            detail: finalizationReasonText(data) || '-'
        }));
        const removedRows = removed.map(data => ({
            callsign: data && data.callsign,
            type: data && data.reason ? data.reason : 'Retirada',
            time: data && data.time,
            detail: data && data.operator ? `Operador: ${data.operator}` : '-'
        }));
        const rows = [...finalizedRows, ...removedRows].filter(row => row.callsign);
        if (!rows.length) return '';
        return `<table class="sucede-table" style="margin-bottom:7px"><thead><tr><th>Recurso</th><th>Tipo</th><th>Hora</th><th>Detalle guardado</th></tr></thead><tbody>
            ${rows.map(row => `<tr><td>${esc(row.callsign)}</td><td>${esc(row.type)}</td><td>${esc(row.time ? timeText(row.time) : '-')}</td><td>${esc(row.detail)}</td></tr>`).join('')}
        </tbody></table>`;
    }
    function activeIncidents() {
        return state.incidents.filter(incident => !isFinalized(incident));
    }

    function visibleActiveIncidents() {
        return activeIncidents().filter(incident =>
            isMadridMunicipality(incident) &&
            isRecentIncident(incident, 30)
        );
    }

    function mapIncidents() {
        return state.incidents.filter(incident => {
            const notes = parseNotes(incident);
            if (notes.borrador === true || notes.archivado_sige === true) return false;
            if (String(notes.sige_status || '').toUpperCase() === 'BORRADOR') return false;
            if (isCanceledOrRejected(incident)) return false;
            if (!isRecentIncident(incident, 60)) return false;

            const info = incidentInfo(incident);
            if (!info.resources.length) return false;

            const finalized = isFinalized(incident);
            if (finalized && !state.mapFilters.finalizedIncidents) return false;
            if (!finalized && !state.mapFilters.activeIncidents) return false;
            return true;
        });
    }

    function finalizedIncidents() {
        return state.incidents.filter(isFinalized);
    }

    function activeUnitsArray() {
        const source = typeof activeUnitsDB !== 'undefined' ? activeUnitsDB : {};
        if (Array.isArray(source)) return source.filter(Boolean);
        return Object.keys(source || {}).map(src => {
            const unit = source[src];
            if (!unit) return null;
            return { ...unit, src: unit.src || src };
        }).filter(Boolean);
    }

    function factionFrom(job, callsign, fallback) {
        if (fallback) return fallback;
        const cs = String(callsign || '').toUpperCase();
        if (job === 'police') return PMM;
        if (job === 'ambulance' || /SAMUR|SUMMA|ALFA|UVI|VIR|UPR|SCU|CHARLY|DELTA|LIMA/.test(cs)) return 'SAMUR-PC';
        if (job === 'firefighter' || /BOMBA|COCHE|ESCALA|PARQUE|BRP|BFP|AEA|FSV|VAT|GERA|CECOP/.test(cs)) return 'BOMBEROS';
        return 'OTROS';
    }

    function factionClass(faction, callsign) {
        const value = `${faction || ''} ${callsign || ''}`.toUpperCase();
        if (/JEF|MANDO|CECOP|CENTRAL|SUPERVISOR|VICTOR-0/.test(value)) return 'sucede-faction-command';
        if (/SAMUR|SUMMA/.test(value)) return 'sucede-faction-samur';
        if (/BOMBER/.test(value)) return 'sucede-faction-fire';
        if (faction === PMM) return 'sucede-faction-police';
        return 'sucede-faction-other';
    }

    function defaultResourceType(faction, callsign) {
        const cs = String(callsign || '').toUpperCase();
        if (/BOMBA|BRP|BFP/.test(cs)) return 'Bomba';
        if (/ESCALA|AEA/.test(cs)) return 'Autoescala';
        if (/UVI|VIR/.test(cs)) return 'SVA';
        if (/ALFA|SAMUR|UPR/.test(cs)) return 'SVB';
        if (faction === PMM) return /CECOM|CENTRAL/.test(cs) ? 'Coordinación' : 'Patrulla';
        if (/JEF|CENTRAL|CECOP|SUPERVISOR/.test(cs)) return 'Coordinacion';
        return faction === 'BOMBEROS' ? 'Vehiculo operativo' : 'Recurso operativo';
    }

    function activeResourceAssignments() {
        const assignments = new Map();
        for (const incident of activeIncidents()) {
            const info = incidentInfo(incident);
            const completed = info.notes.recursos_finalizados || {};
            for (const callsign of info.resources) {
                const id = normalizeCallsign(callsign);
                if (id && !completed[callsign] && !assignments.has(id)) assignments.set(id, info);
            }
        }
        return assignments;
    }

    function resourceRows(showFleetPark = state.showFleetPark) {
        const rows = new Map(PUBLIC_RESOURCE_CATALOG.map(resource => [normalizeCallsign(resource.callsign), resource]));
        state.storedResources.forEach(resource => {
            if (!isSteResource(resource)) rows.set(normalizeCallsign(resource.callsign), resource);
        });
        for (const resource of state.steResources) rows.set(normalizeCallsign(resource.callsign), resource);

        const assignments = activeResourceAssignments();
        const activeByCallsign = new Map();
        for (const unit of activeUnitsArray()) {
            if (!['firefighter', 'police'].includes(unit.job) || !unit.callsign || /ESPERANDO|----/i.test(unit.callsign)) continue;
            const id = normalizeCallsign(unit.callsign);
            if (!rows.has(id)) rows.set(id, { callsign: unit.callsign, faction: factionFrom(unit.job, unit.callsign) });
            if (!activeByCallsign.has(id)) activeByCallsign.set(id, []);
            activeByCallsign.get(id).push(unit);
        }

        return [...rows.values()].map(resource => {
            const id = normalizeCallsign(resource.callsign);
            if (isSteResource(resource)) {
                const activeCrew = Array.isArray(resource.activeCrew) ? resource.activeCrew : [];
                const sourceIds = [resource.positionSource, ...activeCrew.map(person => person.src)].filter(Boolean).map(String);
                return { ...resource, activeCrew, occupants: [], sourceIds };
            }
            const occupants = activeByCallsign.get(id) || [];
            const linkedInfo = assignments.get(id);
            return {
                ...resource,
                resource_type: resource.resource_type || defaultResourceType(resource.faction, resource.callsign),
                district: resource.district || (occupants.length ? 'MADRID' : 'FLOTA Y PARQUE'),
                incident_id: linkedInfo?.id || resource.incident_id || '',
                incident_address: linkedInfo?.address || resource.incident_address || '',
                status: resource.status || (linkedInfo ? 'Asignado' : occupants.length ? 'Disponible' : 'En parque'),
                occupants,
                activeCrew: state.crew.filter(item => Number(item.active) === 1 && normalizeCallsign(item.resource_callsign) === id),
                sourceIds: occupants.map(unit => String(unit.src || unit.source || '')).filter(Boolean)
            };
        }).filter(row => showFleetPark || row.district !== 'FLOTA Y PARQUE')
            .sort((a, b) => (a.district === 'MADRID' ? -1 : 0) - (b.district === 'MADRID' ? -1 : 0)
                || a.district.localeCompare(b.district) || a.callsign.localeCompare(b.callsign, 'es', { numeric: true }));
    }

    function stateClass(value) {
        const stateValue = String(value || '').toLowerCase();
        if (stateValue.includes('clave 12') || stateValue.includes('no disponible') || stateValue.includes('fuera')
            || normalizeText(stateValue).includes('NO ENVIO RECURSO')) return 'sucede-state-clave12';
        if (stateValue.includes('final')) return 'sucede-state-finalizado';
        if (stateValue.includes('hospital')) return 'sucede-state-hospital';
        if (stateValue.includes('traslado')) return 'sucede-state-traslado';
        if (stateValue.includes('cierre')) return 'sucede-state-cierre';
        if (stateValue.includes('curso') || stateValue.includes('lugar')) return 'sucede-state-curso';
        if (stateValue.includes('asign')) return 'sucede-state-asignado';
        return 'sucede-state-pendiente';
    }

    function updateNav() {
        document.querySelectorAll('[data-sucede-primary]').forEach(button => {
            button.classList.toggle('active', button.dataset.sucedePrimary === state.primary);
        });
        document.querySelectorAll('[data-sucede-secondary]').forEach(button => {
            button.classList.toggle('active', button.dataset.sucedeSecondary === state.secondary);
        });
        document.querySelectorAll('[data-sucede-admin]').forEach(button => {
            button.classList.toggle('active', button.dataset.sucedeAdmin === state.adminSection);
        });

        const secondary = document.getElementById('sucede-secondary-nav');
        if (secondary) secondary.classList.toggle('sucede-hidden', state.primary !== 'fichas');
        const adminNav = document.getElementById('sucede-admin-nav');
        if (adminNav) adminNav.classList.toggle('sucede-hidden', state.primary !== 'admin');
    }

    function renderSession() {
        const el = document.getElementById('sucede-session');
        if (!el) return;
        const p = effectivePermissions();
        el.textContent = resourceSections().find(section => section.faction === currentSucedeFaction())?.label || '';

        const adminButton = document.querySelector('[data-sucede-primary="admin"]');
        if (adminButton) adminButton.classList.toggle('sucede-hidden', !p.canAdmin);
        document.getElementById('sucede-ste-garage')?.classList.toggle('sucede-hidden', !canOpenSteSamur());
    }

    function incidentRow(incident, plusMode) {
        const info = incidentInfo(incident);
        return `
            <tr ondblclick="window.sucedeOpenIncident('${key(info.id)}')" title="Doble clic para abrir el aviso">
                ${plusMode ? `<td class="sucede-center"><button class="sucede-icon-button" title="Asignar recurso" onclick="window.sucedeOpenIncidentAssign('${key(info.id)}')"><img src="img/sucede/add.png" alt="+"></button></td>` : ''}
                <td title="${esc(info.id)}">${esc(info.id)}</td>
                <td>${esc(info.time)}</td>
                <td title="${esc(info.district)}">${esc(info.district)}</td>
                <td title="${esc(info.address)}">${esc(info.address)}</td>
                <td title="${esc(info.type)}">${esc(info.type)}</td>
                <td title="${esc(info.description)}">${esc(info.description)}</td>
                <td><span class="sucede-state ${stateClass(info.status)}">${esc(info.status)}</span></td>
                <td title="${esc(info.resources.join(', '))}">${esc(info.resources.join(', ') || '-')}</td>
            </tr>`;
    }

    function renderActiveIncidents() {
        const incidents = visibleActiveIncidents();
        const body = document.getElementById('sucede-active-incidents');
        const count = document.getElementById('sucede-active-count');
        if (count) count.textContent = String(incidents.length);
        if (!body) return;
        body.innerHTML = incidents.length
            ? incidents.map(incident => incidentRow(incident, true)).join('')
            : '<tr><td colspan="9" class="sucede-empty">No hay avisos activos de Madrid de los ultimos 30 minutos.</td></tr>';
    }

    function editableCell(resource, field, value, title) {
        if (isSteResource(resource)) return `<td title="${esc(title || value)}">${esc(value)}</td>`;
        return `<td contenteditable="true" title="${esc(title || value)}"
            onkeydown="window.sucedeEditableKey(event)"
            onblur="window.sucedeCellSave('${key(resource.callsign)}','${field}',this)">${esc(value)}</td>`;
    }

    function keyCell(resource, field, value, label) {
        return `<td class="sucede-center"><button class="sucede-key-button ${value ? 'marked' : ''}"
            title="Marcar ${label} con la hora actual"
            onclick="window.sucedeMarkKey('${key(resource.callsign)}','${field}')">${esc(value || label)}</button></td>`;
    }

    function isFireResource(resource) {
        const faction = String(resource && resource.faction || '').toUpperCase();
        const callsign = String(resource && resource.callsign || '').toUpperCase();
        return /BOMBER/.test(faction)
            || /^(PARQUE|COCHE|BOMBA|ESCALA|EMERGENCIA|APEOS|SIERRA|JOTA)/.test(callsign);
    }

    function resourceStatusSelect(resource) {
        if (isSteResource(resource)) return esc(resource.status);
        return `<select class="sucede-status-select" onchange="window.sucedeStatusSave('${key(resource.callsign)}',this.value)">
            ${RESOURCE_STATUSES.map(status => `<option value="${esc(status)}" ${status === resource.status ? 'selected' : ''}>${esc(status)}</option>`).join('')}
        </select>`;
    }

    function crewCell(resource) {
        const names = resource.activeCrew.map(person => person.name || person.person_name)
            .concat(resource.occupants.map(person => person.nombre)).filter(Boolean);
        return `<td class="sucede-center"><button type="button" class="sucede-icon-button" title="${esc(names.join(', ') || 'Consultar dotación')}"
            onclick="window.sucedeOpenCrew('${key(resource.callsign)}')"><img src="img/sucede/person.png" alt="Dotación"></button></td>`;
    }

    function resourceBaseCells(resource) {
        return `
            <td class="sucede-center"><button type="button" class="sucede-icon-button" title="Asignar a aviso" onclick="window.sucedeOpenResourceAssign('${key(resource.callsign)}')"><img src="img/sucede/add.png" alt="+"></button></td>
            ${crewCell(resource)}
            <td class="sucede-callsign ${factionClass(resource.faction, resource.callsign)}" title="${esc(resource.faction)}">${esc(resource.callsign)}</td>
            ${editableCell(resource, 'resource_type', resource.resource_type)}
            ${editableCell(resource, 'resource_number', resource.resource_number)}
            ${editableCell(resource, 'tetra1', resource.tetra1)}
            ${editableCell(resource, 'tetra2', resource.tetra2)}
        `;
    }

    function samurResourceRow(resource) {
        const values = [resource.callsign, resource.resource_type, resource.resource_number, resource.tetra1,
            resource.tetra2, resource.mobile, resource.incident_code, resource.report_number,
            resource.incident_address, resource.base_name, resource.alert_time, resource.c2_time, resource.c3_time,
            resource.c4_time, resource.c5_time, resource.hospital, resource.help, resource.status];
        return `<tr data-ste-resource="${esc(resource.callsign)}" class="${stateClass(resource.status)}">
            ${crewCell(resource)}
            ${values.map((value, i) => `<td ${i === 0 ? 'class="sucede-callsign sucede-faction-samur"' : ''} title="${esc(value)}">${esc(value || '')}</td>`).join('')}
        </tr>`;
    }

    function publicSafetyResourceRow(resource) {
        return `<tr class="${stateClass(resource.status)}">
            ${resourceBaseCells(resource)}
            <td title="${esc(resource.incident_address)}">${esc(resource.incident_address || '-')}</td>
            ${editableCell(resource, 'base_name', resource.base_name)}
            ${keyCell(resource, 'alert_time', resource.alert_time, 'Alarma')}
            ${keyCell(resource, 'c3_time', resource.c3_time, 'Llegada')}
            ${keyCell(resource, 'c4_time', resource.c4_time, 'Retorno')}
            ${keyCell(resource, 'c5_time', resource.c5_time, 'Finalizacion')}
            ${editableCell(resource, 'hospital', resource.hospital)}
            <td>${resourceStatusSelect(resource)}</td>
        </tr>`;
    }

    function groupedResourceRows(rows, renderer, colspan, emptyText) {
        if (!rows.length) return `<tr><td colspan="${colspan}" class="sucede-empty">${esc(emptyText)}</td></tr>`;
        let currentDistrict = null;
        let html = '';
        rows.forEach(resource => {
            const district = resource.district || 'MADRID';
            if (district !== currentDistrict) {
                currentDistrict = district;
                html += `<tr class="sucede-group-row"><td colspan="${colspan}">${esc(String(district).toUpperCase())}</td></tr>`;
            }
            html += renderer(resource);
        });
        return html;
    }

    const SAMUR_COLUMNS = ['Dotación', 'Indicativo', 'Tipo', 'N.º recurso', 'TETRA 1', 'TETRA 2', 'Móvil', 'Código', 'N.º informe', 'Dirección asignada', 'Base', 'C1', 'C2', 'C3', 'C4', 'C5', 'Hospital', 'Comentarios', 'Estado'];
    const PUBLIC_COLUMNS = ['+', 'Dotación', 'Indicativo', 'Tipo recurso', 'N.º recurso', 'TETRA 1', 'TETRA 2', 'Dirección asignada', 'Base', 'Alarma', 'Llegada', 'Retorno', 'Finalización', 'Comentarios', 'Estado'];

    function resourceTable(section) {
        const samur = section.id === 'samur';
        const columns = samur ? SAMUR_COLUMNS : PUBLIC_COLUMNS;
        const widths = samur ? [52,120,56,85,80,80,100,60,78,180,112,65,65,65,65,65,125,155,146]
            : [28,52,118,112,76,80,80,185,112,68,68,68,84,144,146];
        return `<div class="sucede-resource-subtable" data-sucede-resource-section="${section.id}">
            <div class="sucede-resource-subtitle">${section.label} <span id="sucede-${section.id}-resource-count" class="count">0</span></div>
            <div class="sucede-table-scroll">
                <table class="sucede-table sucede-resource-table ${samur ? 'sucede-samur-resource-table' : 'sucede-public-resource-table'}">
                    <colgroup>${widths.map(width => `<col style="width:${width}px">`).join('')}</colgroup>
                    <thead><tr>${columns.map(column => `<th scope="col">${column}</th>`).join('')}</tr></thead>
                    <tbody id="sucede-${section.id}-resource-body"></tbody>
                </table>
            </div>
        </div>`;
    }

    function renderResources() {
        const rows = resourceRows();
        const count = document.getElementById('sucede-resource-count');
        if (count) count.textContent = String(rows.length);
        for (const section of RESOURCE_SECTIONS) {
            const body = document.getElementById(`sucede-${section.id}-resource-body`);
            const sectionCount = document.getElementById(`sucede-${section.id}-resource-count`);
            if (!body || !sectionCount) continue;
            const matching = rows.filter(row => row.faction === section.faction || (section.id === 'public' && row.faction === 'OTROS'));
            const samur = section.id === 'samur';
            sectionCount.textContent = String(matching.length);
            body.innerHTML = groupedResourceRows(matching, samur ? samurResourceRow : publicSafetyResourceRow,
                samur ? SAMUR_COLUMNS.length : PUBLIC_COLUMNS.length, 'Sin recursos para esta vista.');
        }
    }

    function renderActiveView() {
        const target = document.getElementById('sucede-fichas-content');
        if (!target) return;
        target.innerHTML = `
            <div class="sucede-split">
                <section class="sucede-table-block">
                    <div class="sucede-table-title">
                        Avisos activos <span id="sucede-active-count" class="count">0</span>
                        <button class="sucede-mini-toggle" onclick="window.sucedeOpenCreateIncident()">Crear incidente</button>
                    </div>
                    <div class="sucede-table-scroll">
                        <table class="sucede-table">
                            <colgroup><col style="width:30px"><col style="width:105px"><col style="width:55px"><col style="width:100px"><col style="width:180px"><col style="width:145px"><col style="width:190px"><col style="width:115px"><col style="width:180px"></colgroup>
                            <thead><tr><th>+</th><th>N Incidente</th><th>Hora</th><th>Distrito</th><th>Direccion</th><th>Tipificacion</th><th>Descripcion</th><th>Estado</th><th>Recursos asignados</th></tr></thead>
                            <tbody id="sucede-active-incidents"></tbody>
                        </table>
                    </div>
                </section>
                <section class="sucede-table-block">
                    <div class="sucede-table-title">
                        Recursos operativos <span id="sucede-resource-count" class="count">0</span>
                        <button class="sucede-mini-toggle" onclick="window.sucedeToggleFleetPark()">${state.showFleetPark ? 'Ocultar flota/parque' : 'Mostrar flota/parque'}</button>
                    </div>
                    <div class="sucede-resource-tables">
                        ${resourceSections().map(resourceTable).join('')}
                    </div>
                </section>
            </div>`;
        renderActiveIncidents();
        renderResources();
    }

    function renderFinalized() {
        const incidents = finalizedIncidents();
        const target = document.getElementById('sucede-fichas-content');
        if (!target) return;
        target.innerHTML = `
            <section class="sucede-table-block" style="height:100%">
                <div class="sucede-table-title">Avisos finalizados <span class="count">${incidents.length}</span></div>
                <div class="sucede-table-scroll">
                    <table class="sucede-table">
                        <thead><tr><th>N Incidente</th><th>Fecha</th><th>Hora entrada</th><th>Distrito</th><th>Direccion</th><th>Tipificacion</th><th>Recursos</th><th>Resultado</th><th>Hora cierre</th></tr></thead>
                        <tbody>${incidents.length ? incidents.map(incident => {
                            const info = incidentInfo(incident);
                            return `<tr onclick="window.sucedeOpenIncident('${key(info.id)}')">
                                <td>${esc(info.id)}</td><td>${esc(info.date)}</td><td>${esc(info.time)}</td><td>${esc(info.district)}</td>
                                <td title="${esc(info.address)}">${esc(info.address)}</td><td>${esc(info.type)}</td>
                                <td>${esc(info.resources.join(', ') || '-')}</td><td>${esc(info.result || '-')}</td><td>${esc(info.closed || '-')}</td>
                            </tr>`;
                        }).join('') : '<tr><td colspan="9" class="sucede-empty">No hay avisos finalizados.</td></tr>'}</tbody>
                    </table>
                </div>
            </section>`;
    }

    function filterValue(id) {
        const el = document.getElementById(id);
        return el ? String(el.value || '').trim().toLowerCase() : '';
    }

    function renderAllResults() {
        const body = document.getElementById('sucede-all-body');
        if (!body) return;
        const resources = resourceRows();
        const filtered = state.incidents.filter(incident => {
            const info = incidentInfo(incident);
            const crewNames = state.crew.filter(c => info.resources.includes(c.resource_callsign)).map(c => c.person_name).join(' ');
            const agencies = parseAgencies(incident).join(' ');
            const haystack = {
                date: info.date, district: info.district, status: info.status, type: info.type,
                resource: info.resources.join(' '), person: crewNames, hospital: info.hospital,
                faction: agencies, id: info.id
            };
            return (!filterValue('sucede-filter-date') || haystack.date.toLowerCase().includes(filterValue('sucede-filter-date'))) &&
                (!filterValue('sucede-filter-district') || haystack.district.toLowerCase().includes(filterValue('sucede-filter-district'))) &&
                (!filterValue('sucede-filter-state') || haystack.status.toLowerCase().includes(filterValue('sucede-filter-state'))) &&
                (!filterValue('sucede-filter-type') || haystack.type.toLowerCase().includes(filterValue('sucede-filter-type'))) &&
                (!filterValue('sucede-filter-resource') || haystack.resource.toLowerCase().includes(filterValue('sucede-filter-resource'))) &&
                (!filterValue('sucede-filter-person') || haystack.person.toLowerCase().includes(filterValue('sucede-filter-person'))) &&
                (!filterValue('sucede-filter-hospital') || haystack.hospital.toLowerCase().includes(filterValue('sucede-filter-hospital'))) &&
                (!filterValue('sucede-filter-faction') || haystack.faction.toLowerCase().includes(filterValue('sucede-filter-faction'))) &&
                (!filterValue('sucede-filter-id') || haystack.id.toLowerCase().includes(filterValue('sucede-filter-id')));
        });

        body.innerHTML = filtered.length ? filtered.map(incident => {
            const info = incidentInfo(incident);
            return `<tr onclick="window.sucedeOpenIncident('${key(info.id)}')">
                <td>${esc(info.id)}</td><td>${esc(info.date)}</td><td>${esc(info.time)}</td><td>${esc(info.district)}</td>
                <td>${esc(info.address)}</td><td>${esc(info.type)}</td><td><span class="sucede-state ${stateClass(info.status)}">${esc(info.status)}</span></td>
                <td>${esc(info.resources.join(', ') || '-')}</td><td>${esc(info.hospital || '-')}</td><td>${esc(parseAgencies(incident).join(', ') || '-')}</td>
            </tr>`;
        }).join('') : '<tr><td colspan="10" class="sucede-empty">No hay resultados para los filtros seleccionados.</td></tr>';
    }

    function renderAll() {
        const target = document.getElementById('sucede-fichas-content');
        if (!target) return;
        target.innerHTML = `
            <div class="sucede-panel">
                <div class="sucede-filters">
                    <input id="sucede-filter-date" placeholder="Fecha" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-district" placeholder="Distrito" oninput="window.sucedeFilterAll()">
                    <select id="sucede-filter-state" onchange="window.sucedeFilterAll()"><option value="">Todos los estados</option>${INCIDENT_STATES.map(v => `<option>${v}</option>`).join('')}</select>
                    <input id="sucede-filter-type" placeholder="Tipificacion" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-resource" placeholder="Recurso" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-person" placeholder="Persona" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-hospital" placeholder="Hospital" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-faction" placeholder="Cuerpo interviniente" oninput="window.sucedeFilterAll()">
                    <input id="sucede-filter-id" placeholder="N Incidente" oninput="window.sucedeFilterAll()">
                </div>
                <section class="sucede-table-block" style="height:calc(100% - 74px)">
                    <div class="sucede-table-title">Todos los avisos</div>
                    <div class="sucede-table-scroll">
                        <table class="sucede-table">
                            <thead><tr><th>N Incidente</th><th>Fecha</th><th>Hora</th><th>Distrito</th><th>Direccion</th><th>Tipificacion</th><th>Estado</th><th>Recursos</th><th>Hospital</th><th>Cuerpo</th></tr></thead>
                            <tbody id="sucede-all-body"></tbody>
                        </table>
                    </div>
                </section>
            </div>`;
        renderAllResults();
    }

    function averageResponse(items) {
        const values = [];
        items.forEach(incident => {
            const notes = parseNotes(incident);
            Object.values(notes.claves || {}).forEach(keys => {
                if (!keys || !keys.Alarma || !keys.C3) return;
                const parse = value => {
                    const parts = String(value).split(':').map(Number);
                    return (parts[0] || 0) * 60 + (parts[1] || 0);
                };
                let diff = parse(keys.C3) - parse(keys.Alarma);
                if (diff < 0) diff += 1440;
                values.push(diff);
            });
        });
        if (!values.length) return '-';
        return `${Math.round(values.reduce((a, b) => a + b, 0) / values.length)} min`;
    }

    function statsTable(title, headers, rows) {
        return `<section class="sucede-table-block">
            <div class="sucede-table-title">${esc(title)}</div>
            <div class="sucede-table-scroll"><table class="sucede-table" style="min-width:650px">
                <thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                <tbody>${rows.length ? rows.map(row => `<tr>${row.map((cell, index) => `<td>${esc(tableCellText(headers[index], cell))}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${headers.length}" class="sucede-empty">Sin datos.</td></tr>`}</tbody>
            </table></div>
        </section>`;
    }

    function renderStats() {
        const byDate = {};
        const byDistrict = {};
        state.incidents.forEach(incident => {
            const info = incidentInfo(incident);
            byDate[info.date] = byDate[info.date] || [];
            byDate[info.date].push(incident);
            byDistrict[info.district] = byDistrict[info.district] || [];
            byDistrict[info.district].push(incident);
        });
        const resourceData = resourceRows();
        const personData = {};
        state.crew.forEach(item => {
            personData[item.person_identifier] = personData[item.person_identifier] || { name: item.person_name, faction: item.faction, services: new Set(), resources: new Set(), hours: 0 };
            const entry = parseDateTimeValue(item.entry_at);
            const exit = item.exit_at ? parseDateTimeValue(item.exit_at) : new Date();
            if (entry && exit && !Number.isNaN(entry.getTime()) && !Number.isNaN(exit.getTime())) personData[item.person_identifier].hours += Math.max(0, exit - entry) / 3600000;
            personData[item.person_identifier].resources.add(item.resource_callsign);
            try { JSON.parse(item.services || '[]').forEach(service => personData[item.person_identifier].services.add(service)); } catch (e) {}
        });

        const target = document.getElementById('sucede-fichas-content');
        if (!target) return;
        target.innerHTML = `<div class="sucede-panel sucede-stats-grid">
            ${statsTable('Servicios por dia', ['Fecha', 'N servicios', 'Activos', 'Finalizados', 'Tiempo medio respuesta'], Object.entries(byDate).map(([date, list]) => [date, list.length, list.filter(i => !isFinalized(i)).length, list.filter(isFinalized).length, averageResponse(list)]))}
            ${statsTable('Servicios por distrito', ['Distrito', 'N servicios', 'Tipologia mas frecuente', 'Tiempo medio respuesta'], Object.entries(byDistrict).map(([district, list]) => {
                const types = {};
                list.forEach(i => { const type = incidentInfo(i).type; types[type] = (types[type] || 0) + 1; });
                const common = Object.entries(types).sort((a, b) => b[1] - a[1])[0];
                return [district, list.length, common ? common[0] : '-', averageResponse(list)];
            }))}
            ${statsTable('Actividad por recurso', ['Recurso', 'Tipo', 'Cuerpo', 'Servicios realizados', 'Estado', 'Tiempo medio respuesta'], resourceData.map(resource => {
                const services = state.incidents.filter(i => incidentInfo(i).resources.includes(resource.callsign));
                return [resource.callsign, resource.resource_type, resource.faction, services.length, resource.status, averageResponse(services)];
            }))}
            ${statsTable('Actividad por persona', ['Persona', 'Cuerpo', 'Horas realizadas', 'Servicios realizados', 'Recursos'], Object.values(personData).map(person => [person.name, person.faction, person.hours.toFixed(1), person.services.size, [...person.resources].join(', ') || '-']))}
            ${statsTable('Actividad por cuerpo', ['Cuerpo', 'Servicios', 'Recursos activados', 'Tiempo medio respuesta'], resourceSections().map(({ faction }) => {
                const factionResources = resourceData.filter(r => r.faction === faction);
                const callsigns = factionResources.map(r => r.callsign);
                const services = state.incidents.filter(i => incidentInfo(i).resources.some(r => callsigns.includes(r)));
                return [faction, services.length, factionResources.length, averageResponse(services)];
            }))}
        </div>`;
    }

    function renderFichas() {
        if (state.secondary === 'finalizados') renderFinalized();
        else if (state.secondary === 'todos') renderAll();
        else if (state.secondary === 'estadisticas') renderStats();
        else renderActiveView();
    }

    function hashPoint(seed) {
        let hash = 0;
        String(seed || '').split('').forEach(char => { hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0; });
        hash = Math.abs(hash);
        const south = state.mapBounds[0][0];
        const west = state.mapBounds[0][1];
        const north = state.mapBounds[1][0];
        const east = state.mapBounds[1][1];
        return [south + ((hash % 1000) / 1000) * (north - south), west + (((hash / 13) % 1000) / 1000) * (east - west)];
    }

    function incidentPoint(incident) {
        const notes = parseNotes(incident);
        const pos = notes.sige_pos || notes.gemma_pos || notes.gemmaPos || notes.gps || notes.gps_pos || notes.coords || notes.coordenadas || (
            incident && incident.x !== undefined && incident.y !== undefined ? incident : null
        );
        return window.mdtMadridMap.point(pos);
    }

    function markerIcon(type, faction) {
        let className = 'incident';
        if (type === 'base') className = 'base';
        if (type === 'incident-finalized') className = 'incident-finalized';
        if (type === 'resource') {
            className = /BOMBER/.test(faction) ? 'fire' : 'samur';
        }
        return L.divIcon({
            className: '',
            html: `<div class="sucede-marker ${type} ${className}"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9]
        });
    }

    function resetMapState(removeMap) {
        if (state.mapRenderTimer) {
            clearTimeout(state.mapRenderTimer);
            state.mapRenderTimer = null;
        }
        if (removeMap && state.map) state.map.remove();
        state.map = null;
        state.mapImage = null;
        state.mapLayer = null;
        state.mapPopupOpen = false;
        state.mapMarkers = {
            incidents: new Map(),
            resources: new Map(),
            bases: new Map()
        };
    }

    function scheduleMapRender(delay) {
        if (state.primary !== 'emergencias') return;
        if (state.mapRenderTimer) return;
        state.mapRenderTimer = setTimeout(() => {
            state.mapRenderTimer = null;
            renderMap();
        }, Number(delay) || 250);
    }

    function syncMapMarkers(groupName, entries) {
        if (!state.mapLayer || !state.mapMarkers[groupName]) return;
        const markers = state.mapMarkers[groupName];
        const visible = new Set();

        entries.forEach(entry => {
            if (!entry || !entry.id || !window.mdtMadridMap.point(entry.point)) return;
            const lat = Number(entry.point[0]);
            const lng = Number(entry.point[1]);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

            const id = String(entry.id);
            visible.add(id);
            let marker = markers.get(id);
            if (!marker) {
                marker = L.marker([lat, lng], { icon: markerIcon(entry.type, entry.faction || '') })
                    .addTo(state.mapLayer)
                    .bindPopup(entry.popup || '');
                marker._sucedeIconKey = entry.iconKey || '';
                marker._sucedePopup = entry.popup || '';
                marker.on('popupopen', () => { state.mapPopupOpen = true; });
                marker.on('popupclose', () => { state.mapPopupOpen = false; });
                markers.set(id, marker);
            } else {
                const current = marker.getLatLng();
                if (!current || current.lat !== lat || current.lng !== lng) marker.setLatLng([lat, lng]);
                if (marker._sucedeIconKey !== (entry.iconKey || '')) {
                    marker.setIcon(markerIcon(entry.type, entry.faction || ''));
                    marker._sucedeIconKey = entry.iconKey || '';
                }
                if (marker._sucedePopup !== (entry.popup || '')) {
                    marker.setPopupContent(entry.popup || '');
                    marker._sucedePopup = entry.popup || '';
                }
            }
            if (entry.tooltip && marker.getTooltip()?.getContent() !== esc(entry.tooltip)) {
                marker.bindTooltip(esc(entry.tooltip), { direction: 'top' });
            }
        });

        markers.forEach((marker, id) => {
            if (visible.has(id)) return;
            state.mapLayer.removeLayer(marker);
            markers.delete(id);
        });
    }

    function renderMap() {
        const container = document.getElementById('sucede-map');
        if (!container || typeof L === 'undefined') return;

        if (state.map && state.map.getContainer() !== container) resetMapState(true);
        const opening = !state.map;
        if (opening) {
            state.mapBounds = window.mdtMadridMap.bounds;
            state.map = window.mdtMadridMap.create(container);
            state.mapLayer = L.layerGroup().addTo(state.map);
            setTimeout(() => {
                if (state.map) state.map.invalidateSize(false);
            }, 60);
        }

        const incidentEntries = mapIncidents().map(incident => {
            const info = incidentInfo(incident);
            const finalized = isFinalized(incident);
            return {
                id: `incident:${info.id}`,
                type: finalized ? 'incident-finalized' : 'incident',
                iconKey: finalized ? 'incident-finalized' : 'incident-active',
                point: incidentPoint(incident),
                popup: `<b>Aviso ${esc(info.id)}</b><br>${esc(info.address)}<br>${esc(info.type)}<br>Estado: ${esc(info.status)}<br>Recursos: ${esc(info.resources.join(', ') || '-')}<br>${esc(info.description)}<br><button class="sucede-command-button" onclick="window.sucedeOpenIncident('${key(info.id)}')">Abrir ficha</button>`
            };
        });
        syncMapMarkers('incidents', incidentEntries);

        const baseEntries = configRows('bases').map(base => {
            let value = {};
            try { value = JSON.parse(base.value_json || '{}'); } catch (e) {}
            const x = Number(value.x);
            const y = Number(value.y);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
            return {
                id: `base:${base.config_key}`,
                type: 'base',
                iconKey: 'base',
                point: [y, x],
                popup: `<b>${esc(base.label || base.config_key)}</b><br>Base / parque operativo<br>${esc(value.text || '')}`
            };
        }).filter(Boolean);
        syncMapMarkers('bases', state.mapFilters.bases ? baseEntries : []);

        const rows = resourceRows();
        const shownSources = new Set();
        const resourceEntries = [];
        const parked = new Map();
        rows.forEach(resource => {
            const source = resource.sourceIds.find(src => state.positions[src]);
            const pos = source && state.positions[source];
            if (!pos) return;
            shownSources.add(String(source));
            const crew = resource.activeCrew.map(c => c.person_name).join(', ') || resource.occupants.map(o => o.nombre).join(', ');
            const entry = {
                id: `resource:${resource.callsign}`,
                type: 'resource',
                tooltip: resource.callsign,
                faction: resource.faction,
                iconKey: `resource:${resource.faction}`,
                point: [Number(pos.y), Number(pos.x)],
                popup: `<b>${esc(resource.callsign)}</b><br>${esc(resource.resource_type)} / ${esc(resource.faction)}<br>Estado: ${esc(resource.status)}<br>Aviso: ${esc(resource.incident_id || '-')}<br>Direccion: ${esc(resource.incident_address || '-')}<br>Dotacion: ${esc(crew || '-')}<br>TETRA: ${esc(resource.tetra1 || '-')} / ${esc(resource.tetra2 || '-')}<br>Base: ${esc(resource.base_name || '-')}`
            };
            // Varias dotaciones pueden compartir coordenadas en una misma base o aviso.
            if (resource.positionSource) {
                const key = entry.point.join(',');
                const shared = parked.get(key);
                if (shared) {
                    shared.tooltip += ' · ' + entry.tooltip;
                    shared.popup += '<hr>' + entry.popup;
                    return;
                }
                parked.set(key, entry);
            }
            resourceEntries.push(entry);
        });

        Object.entries(state.positions || {}).forEach(([src, pos]) => {
            if (shownSources.has(String(src))) return;
            const y = Number(pos && pos.y);
            const x = Number(pos && pos.x);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            const faction = pos.faction || factionFrom(pos.job, '', '');
            resourceEntries.push({
                id: `person:${src}`,
                type: 'resource',
                faction,
                iconKey: `resource:${faction}`,
                point: [y, x],
                popup: `<b>${esc(pos.name || ('ID ' + src))}</b><br>${esc(faction || pos.job || 'Recurso')}<br>${esc(pos.street || 'SIN VIA')}<br>ID: ${esc(src)}`
            });
        });
        syncMapMarkers('resources', state.mapFilters.resources ? resourceEntries : []);
        if (opening && state.mapMarkers.resources.size) {
            const markers = Object.values(state.mapMarkers).flatMap(group => [...group.values()]);
            state.map.fitBounds(markers.map(marker => marker.getLatLng()), { padding: [40, 40], maxZoom: 13, animate: false });
        }
    }

    function renderEmergencyView() {
        const target = document.getElementById('sucede-primary-content');
        if (!target) return;
        if (target.querySelector('#sucede-map')) {
            scheduleMapRender(20);
            return;
        }
        if (state.map) resetMapState(true);
        target.innerHTML = `
            <div class="sucede-view">
                <div class="sucede-table-title">Visor de Emergencias | Recursos e incidentes geolocalizados</div>
                <div class="sucede-map-shell">
                    <div id="sucede-map"></div>
                    <div class="sucede-map-legend">
                        <label><input type="checkbox" ${state.mapFilters.activeIncidents ? 'checked' : ''} onchange="window.sucedeToggleMapFilter('activeIncidents',this.checked)"><span class="sucede-map-dot" style="background:#f08b1d"></span>Avisos con recurso &lt; 1h</label>
                        <label><input type="checkbox" ${state.mapFilters.finalizedIncidents ? 'checked' : ''} onchange="window.sucedeToggleMapFilter('finalizedIncidents',this.checked)"><span class="sucede-map-dot" style="background:#8f969c"></span>Finalizados &lt; 1h</label>
                        <label><input type="checkbox" ${state.mapFilters.resources ? 'checked' : ''} onchange="window.sucedeToggleMapFilter('resources',this.checked)"><span class="sucede-map-dot" style="background:#f2cc18"></span>Recursos</label>
                        <label><input type="checkbox" ${state.mapFilters.bases ? 'checked' : ''} onchange="window.sucedeToggleMapFilter('bases',this.checked)"><span class="sucede-map-dot" style="background:#fff;border-color:#176b3a"></span>Bases / parques</label>
                    </div>
                </div>
            </div>`;
        scheduleMapRender(30);
    }

    function configRows(category) {
        return state.config.filter(item => item.category === category);
    }

    function renderAdminResources() {
        const faction = currentSucedeFaction();
        const rows = resourceRows(true).sort((a, b) => Number(b.faction === faction) - Number(a.faction === faction));
        return `
            <div class="sucede-admin-form">
                <input id="sucede-admin-callsign" placeholder="Indicativo">
                <select id="sucede-admin-faction">${EDITABLE_FACTIONS.map(faction => `<option>${faction}</option>`).join('')}</select>
                <input id="sucede-admin-type" placeholder="Tipo de recurso">
                <input id="sucede-admin-district" placeholder="Distrito" value="MADRID">
                <input id="sucede-admin-base" placeholder="Base / parque">
                <button class="sucede-command-button" onclick="window.sucedeAdminCreateResource()">GUARDAR RECURSO</button>
            </div>
            <section class="sucede-table-block" style="height:calc(100% - 48px)">
                <div class="sucede-table-title">Catalogo de recursos</div>
                <div class="sucede-table-scroll">
                    <table class="sucede-table">
                        <thead><tr><th>Indicativo</th><th>Cuerpo</th><th>Tipo</th><th>Distrito</th><th>Base</th><th>TETRA 1</th><th>TETRA 2</th><th>Estado</th></tr></thead>
                        <tbody>${rows.length ? rows.map(resource => `<tr>
                            <td class="${factionClass(resource.faction, resource.callsign)}">${esc(resource.callsign)}</td>
                            <td>${isSteResource(resource) ? esc(resource.faction) : `<select class="sucede-status-select" onchange="window.sucedeAdminResourceField('${key(resource.callsign)}','faction',this.value)">
                                ${EDITABLE_FACTIONS.map(faction => `<option ${faction === resource.faction ? 'selected' : ''}>${faction}</option>`).join('')}
                            </select>`}</td>
                            ${editableCell(resource, 'resource_type', resource.resource_type)}
                            ${editableCell(resource, 'district', resource.district)}
                            ${editableCell(resource, 'base_name', resource.base_name)}
                            ${editableCell(resource, 'tetra1', resource.tetra1)}
                            ${editableCell(resource, 'tetra2', resource.tetra2)}
                            <td>${resourceStatusSelect(resource)}</td>
                        </tr>`).join('') : '<tr><td colspan="8" class="sucede-empty">Sin recursos configurados.</td></tr>'}</tbody>
                    </table>
                </div>
            </section>`;
    }

    function renderAdminUsers() {
        return statsTable('Usuarios conectados y permisos', ['Nombre', 'Identificador', 'Job', 'Grade', 'Perfil MadridSucede', 'Canal', 'Estado'], state.personnel.map(person => {
            const minimum = person.job === 'ambulance' ? 3 : 2;
            const level = Number(person.grade) - minimum;
            const profile = level >= 2 ? 'Administrador' : (level >= 1 ? 'Supervisor' : (level >= 0 ? 'Operador' : 'Sin acceso'));
            return [person.name, person.identifier, person.job, person.grade, profile, person.radioChannel || '-', person.radioActive ? 'En radio' : 'Sin canal'];
        }));
    }

    function renderAdminConfig(category, title) {
        const rows = configRows(category);
        const valuePlaceholder = category === 'bases' ? 'Coordenadas X,Y' : 'Valor / descripcion';
        return `
            <div class="sucede-admin-form">
                <input id="sucede-config-key" placeholder="Clave">
                <input id="sucede-config-label" placeholder="Nombre visible">
                <input id="sucede-config-value" placeholder="${valuePlaceholder}">
                <button class="sucede-command-button" onclick="window.sucedeAdminSaveConfig('${category}')">GUARDAR</button>
            </div>
            ${statsTable(title, ['Clave', 'Nombre', 'Configuracion', 'Activo', 'Actualizado'], rows.map(row => [row.config_key, row.label, row.value_json || '{}', Number(row.active) === 1 ? 'Si' : 'No', row.updated_at || '-']))}`;
    }

    function renderAdminHistory() {
        const personHistory = statsTable('Historico por persona y dotacion', ['Persona', 'Cuerpo', 'Recurso', 'Rol', 'Canal', 'Entrada', 'Salida', 'Servicios', 'Companeros', 'Estado'], state.crew.map(item => {
            let services = [];
            let peers = [];
            try { services = JSON.parse(item.services || '[]'); } catch (e) {}
            try { peers = JSON.parse(item.peers || '[]'); } catch (e) {}
            return [
                item.person_name, item.faction, item.resource_callsign, item.role_name, item.radio_channel || '-',
                dateTimeText(item.entry_at), item.exit_at ? dateTimeText(item.exit_at) : '-', services.join(', ') || '-', peers.join(', ') || '-',
                Number(item.active) === 1 ? 'Activo' : 'Finalizado'
            ];
        }));
        const resourceHistory = statsTable('Historico por recurso', ['Recurso', 'Cuerpo', 'Tipo', 'Servicios', 'Avisos'], resourceRows().map(resource => {
            const services = state.incidents.filter(incident => incidentInfo(incident).resources.includes(resource.callsign));
            return [resource.callsign, resource.faction, resource.resource_type, services.length, services.map(i => i.id).join(', ') || '-'];
        }));
        return `<div class="sucede-stats-grid">${personHistory}${resourceHistory}</div>`;
    }

    function samurReportData(report) {
        if (!report) return {};
        if (typeof report.data_json === 'object' && report.data_json) return report.data_json;
        try { return JSON.parse(report.data_json || '{}') || {}; } catch (e) { return {}; }
    }

    function samurReportStatus(report) {
        if (report && report.status === 'closed' && Number(report.edit_authorized) === 1) return 'Cerrado / editable';
        return report && report.status === 'closed' ? 'Cerrado' : 'Borrador';
    }

    function samurReportSearchText(report) {
        const data = samurReportData(report);
        const patient = data.paciente || {};
        const suceso = data.suceso || {};
        const values = [
            report.id, report.report_no, report.callsign, report.player_name, report.report_type,
            report.incident_id, report.patient_no, report.status, suceso.lugar, suceso.tipificacion,
            patient.nombre, patient.apellidos, patient.dni, patient.telefono1, patient.telefono2
        ];
        return values.map(value => String(value || '').toLowerCase()).join(' ');
    }

    function reportDateTime(value) {
        if (!value) return '-';
        return dateTimeText(value);
    }

    function reportActionButtons(report) {
        if (!report) return '';
        const id = key(report.id);
        const canEdit = Number(report.edit_authorized) === 1;
        const closed = report.status === 'closed';
        return `
            <button class="sucede-command-button secondary" onclick="event.stopPropagation();window.sucedeSamurReportAction('${id}','authorize_edit')" ${canEdit ? 'disabled' : ''}>DEVOLVER EDICION</button>
            <button class="sucede-command-button danger" onclick="event.stopPropagation();window.sucedeSamurReportAction('${id}','force_close')" ${closed && !canEdit ? 'disabled' : ''}>FORZAR CIERRE</button>
        `;
    }

    function renderAdminReports() {
        const query = String(state.reportFilter || '').toLowerCase().trim();
        const reports = (state.samurReports || []).filter(report => !query || samurReportSearchText(report).includes(query));
        return `
            <div class="sucede-panel sucede-reports-panel">
                <div class="sucede-filters sucede-report-filters">
                    <input id="sucede-report-search" placeholder="Buscar informe, recurso, persona, incidente, paciente..." value="${esc(state.reportFilter || '')}" oninput="window.sucedeFilterReports(this.value)">
                    <button class="sucede-command-button secondary" onclick="window.sucedeReloadReports()">ACTUALIZAR</button>
                    <div class="sucede-report-counter">${reports.length} / ${(state.samurReports || []).length} informes</div>
                </div>
                <section class="sucede-table-block" style="height:calc(100% - 35px)">
                    <div class="sucede-table-title">Informes asistenciales SAMUR <span class="count">${reports.length}</span></div>
                    <div class="sucede-table-scroll">
                        <table class="sucede-table sucede-reports-table">
                            <colgroup><col style="width:120px"><col style="width:120px"><col style="width:90px"><col style="width:120px"><col style="width:70px"><col style="width:95px"><col style="width:80px"><col style="width:105px"><col style="width:120px"><col style="width:210px"></colgroup>
                            <thead><tr><th>Informe</th><th>Actualizado</th><th>Recurso</th><th>Persona</th><th>Tipo</th><th>Incidente</th><th>Paciente</th><th>Estado</th><th>Cierre</th><th>Acciones</th></tr></thead>
                            <tbody>${reports.length ? reports.map(report => `
                                <tr onclick="window.sucedeOpenSamurReport('${key(report.id)}')">
                                    <td>${esc(report.report_no || report.id || '-')}</td>
                                    <td>${esc(reportDateTime(report.updated_at || report.created_at))}</td>
                                    <td>${esc(report.callsign || '-')}</td>
                                    <td>${esc(report.player_name || '-')}</td>
                                    <td>${esc(report.report_type || '-')}</td>
                                    <td>${esc(report.incident_id || '-')}</td>
                                    <td>${esc(report.patient_no || '-')}</td>
                                    <td><span class="sucede-state ${report.status === 'closed' ? 'sucede-state-finalizado' : 'sucede-state-pendiente'}">${esc(samurReportStatus(report))}</span></td>
                                    <td>${esc(report.closed_at ? reportDateTime(report.closed_at) : '-')}</td>
                                    <td class="sucede-report-actions">${reportActionButtons(report)}</td>
                                </tr>`).join('') : '<tr><td colspan="10" class="sucede-empty">No hay informes asistenciales disponibles.</td></tr>'}</tbody>
                        </table>
                    </div>
                </section>
            </div>`;
    }

    function renderAdmin() {
        const target = document.getElementById('sucede-admin-content');
        if (!target) return;
        if (!effectivePermissions().canAdmin) {
            target.innerHTML = '<div class="sucede-empty sucede-danger">Administracion requiere perfil Administrador.</div>';
            return;
        }
        if (state.adminSection === 'usuarios') target.innerHTML = renderAdminUsers();
        else if (state.adminSection === 'canales') target.innerHTML = renderAdminConfig('canales', 'Canales y frecuencias por faccion');
        else if (state.adminSection === 'bases') target.innerHTML = renderAdminConfig('bases', 'Bases y parques');
        else if (state.adminSection === 'distritos') target.innerHTML = renderAdminConfig('distritos', 'Distritos');
        else if (state.adminSection === 'tipificaciones') target.innerHTML = renderAdminConfig('tipificaciones', 'Tipificaciones');
        else if (state.adminSection === 'historico') target.innerHTML = renderAdminHistory();
        else if (state.adminSection === 'informes') target.innerHTML = renderAdminReports();
        else target.innerHTML = renderAdminResources();
    }

    function renderPrimary() {
        updateNav();
        renderSession();
        const content = document.getElementById('sucede-primary-content');
        if (!content) return;

        if (state.primary !== 'emergencias' && state.map) {
            resetMapState(true);
        }

        if (state.primary === 'emergencias') {
            renderEmergencyView();
            return;
        }
        if (state.primary === 'admin') {
            content.innerHTML = '<div class="sucede-view"><div id="sucede-admin-content" class="sucede-admin-body"></div></div>';
            renderAdmin();
            return;
        }
        content.innerHTML = '<div class="sucede-view"><div id="sucede-fichas-content" class="sucede-panel"></div></div>';
        renderFichas();
    }

    function findResource(callsign) {
        const id = normalizeCallsign(callsign);
        return resourceRows(true).find(resource => normalizeCallsign(resource.callsign) === id);
    }

    function saveResource(resource) {
        if (!resource || isSteResource(resource) || isSteResource(findResource(resource.callsign))) return;
        const clean = { ...resource };
        delete clean.occupants;
        delete clean.activeCrew;
        delete clean.sourceIds;

        const index = state.storedResources.findIndex(row => String(row.callsign) === String(clean.callsign));
        if (index === -1) state.storedResources.push({ ...clean });
        else state.storedResources[index] = { ...state.storedResources[index], ...clean };

        post('sucedeSaveResource', clean);
    }

    function saveResourcePatch(callsign, patch) {
        if (!callsign || !patch || isSteResource(findResource(callsign))) return;
        const current = findResource(callsign);
        const clean = { callsign, faction: current?.faction || 'OTROS', _partial: true, ...patch };
        const index = state.storedResources.findIndex(row => String(row.callsign) === String(callsign));
        if (index === -1) state.storedResources.push({ ...current, ...patch, callsign, faction: clean.faction });
        else state.storedResources[index] = { ...state.storedResources[index], ...patch };
        post('sucedeSaveResource', clean);
    }

    function modal(title, content, actions, windowClass = '') {
        const root = document.getElementById('sucede-modal');
        if (!root) return;
        const footer = actions === null ? '' : `
            <div class="sucede-modal-actions">${actions || '<button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CERRAR</button>'}</div>`;
        root.innerHTML = `
            <div class="sucede-modal-window ${windowClass}" role="dialog" aria-modal="true" aria-labelledby="sucede-modal-heading">
                <div class="sucede-modal-title"><span id="sucede-modal-heading">${esc(title)}</span><button type="button" aria-label="Cerrar" onclick="window.sucedeCloseModal()">X</button></div>
                <div class="sucede-modal-content">${content}</div>
                ${footer}
            </div>`;
        root.classList.remove('sucede-hidden');
    }

    window.sucedeCloseModal = function() {
        const root = document.getElementById('sucede-modal');
        if (root) {
            root.classList.add('sucede-hidden');
            root.innerHTML = '';
        }
    };
    window.sucedeFilterReports = function(value) {
        state.reportFilter = value || '';
        renderAdmin();
        const input = document.getElementById('sucede-report-search');
        if (input) {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        }
    };

    window.sucedeReloadReports = function() {
        post('sucedeRequestData', {});
    };

    window.sucedeOpenSamurReport = function(encodedId) {
        const id = decodeKey(encodedId);
        const report = (state.samurReports || []).find(item => String(item.id) === String(id));
        if (!report) return;
        if (!report.data_json) {
            modal(`Informe asistencial ${report.report_no || report.id}`, '<div class="sucede-empty">Cargando informe asistencial...</div>', `
                <button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CERRAR</button>
            `);
            if (!report._loadingDetail) {
                report._loadingDetail = true;
                post('sucedeRequestSamurReport', { id });
            }
            return;
        }
        const data = samurReportData(report);
        const suceso = data.suceso || {};
        const paciente = data.paciente || {};
        const resolucion = data.resolucion || data.transferencia || {};
        const anamnesis = data.anamnesis || data.historia || {};
        const tables = data.tables || {};

        const summaryRows = [
            ['Informe', report.report_no || suceso.report_no || report.id || '-'],
            ['Estado', samurReportStatus(report)],
            ['Tipo', report.report_type || '-'],
            ['Recurso', report.callsign || suceso.unidad || '-'],
            ['Profesional', report.player_name || '-'],
            ['Incidente', report.incident_id || suceso.incident_id || '-'],
            ['Paciente', report.patient_no || suceso.patient_no || '-'],
            ['Actualizado', reportDateTime(report.updated_at || report.created_at)],
            ['Cierre', report.closed_at ? reportDateTime(report.closed_at) : '-']
        ];

        const section = (title, rows) => `
            <section class="sucede-report-section">
                <div class="sucede-report-section-title">${esc(title)}</div>
                <table class="sucede-table sucede-report-detail-table"><tbody>
                    ${rows.map(row => `<tr><th>${esc(row[0])}</th><td>${esc(row[1] || '-')}</td></tr>`).join('')}
                </tbody></table>
            </section>`;

        const tableSection = (title, rows) => {
            rows = Array.isArray(rows) ? rows : [];
            return `<section class="sucede-report-section">
                <div class="sucede-report-section-title">${esc(title)} (${rows.length})</div>
                <div class="sucede-table-scroll sucede-report-mini-scroll">
                    <table class="sucede-table sucede-report-mini-table"><tbody>
                        ${rows.length ? rows.map(row => `<tr>${(Array.isArray(row) ? row : [row]).map(cell => `<td>${esc(cell || '-')}</td>`).join('')}</tr>`).join('') : '<tr><td class="sucede-empty">Sin registros.</td></tr>'}
                    </tbody></table>
                </div>
            </section>`;
        };

        const content = `
            <div class="sucede-report-detail">
                ${section('Resumen', summaryRows)}
                ${section('Suceso', [
                    ['Fecha', suceso.fecha ? dateText(suceso.fecha) : '-'],
                    ['Hora contacto', suceso.hora_contacto ? timeText(suceso.hora_contacto) : '-'],
                    ['Lugar', suceso.lugar || '-'],
                    ['Direccion', suceso.direccion || suceso.lugar || '-'],
                    ['Codigo inicial', suceso.codigo_inicial || '-'],
                    ['Codigo final', suceso.codigo_final || '-'],
                    ['Tipificacion', suceso.tipificacion || '-'],
                    ['Descripcion', suceso.descripcion || '-']
                ])}
                ${section('Paciente', [
                    ['Nombre', [paciente.nombre, paciente.apellidos].filter(Boolean).join(' ') || '-'],
                    ['Documento', paciente.dni || paciente.nif || '-'],
                    ['Sexo', paciente.sexo || '-'],
                    ['Edad', paciente.edad || paciente.edad_aproximada || '-'],
                    ['Telefono', [paciente.telefono1, paciente.telefono2].filter(Boolean).join(' / ') || '-'],
                    ['Direccion', paciente.direccion || '-']
                ])}
                ${section('Anamnesis / actuacion', [
                    ['Motivo', anamnesis.motivo || anamnesis.historia || '-'],
                    ['Antecedentes', anamnesis.antecedentes || '-'],
                    ['Tratamiento', anamnesis.tratamiento || '-'],
                    ['Alergias', anamnesis.alergias || '-'],
                    ['Actuacion', (data.actuacion && (data.actuacion.texto || data.actuacion.descripcion)) || (data.evolucion && data.evolucion.texto) || '-']
                ])}
                ${section('Resolucion', [
                    ['Resultado', resolucion.resultado || '-'],
                    ['Hospital destino', resolucion.hospital || resolucion.hospital_destino || '-'],
                    ['Llegada hospital', (resolucion.c5 || resolucion.hospital_llegada) ? timeText(resolucion.c5 || resolucion.hospital_llegada) : '-'],
                    ['Hora finalizacion', resolucion.hora_fin ? timeText(resolucion.hora_fin) : '-'],
                    ['Observaciones', resolucion.observaciones || '-']
                ])}
                ${tableSection('Constantes', tables.constantes || tables.monitorizacion)}
                ${tableSection('Medicacion', tables.medicacion)}
                ${tableSection('Analitica', tables.analitica)}
            </div>`;

        modal(`Informe asistencial ${report.report_no || report.id}`, content, `
            ${reportActionButtons(report)}
            <button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CERRAR</button>
        `);
    };

    window.sucedeSamurReportAction = function(encodedId, action) {
        const id = decodeKey(encodedId);
        const report = (state.samurReports || []).find(item => String(item.id) === String(id));
        if (!report) return;

        if (action === 'authorize_edit') {
            report.edit_authorized = 1;
        } else if (action === 'force_close') {
            report.status = 'closed';
            report.edit_authorized = 0;
            report.closed_at = report.closed_at || new Date().toISOString();
        }
        renderAdmin();
        post('sucedeSamurReportAction', { id, action });
    };

    window.sucedeOpenIncidentAssign = function(encodedId) {
        const incidentId = decodeKey(encodedId);
        const resources = resourceRows().filter(r => !isSteResource(r) && r.status !== 'Fuera de servicio');
        const content = `<table class="sucede-table">
            <thead><tr><th>Seleccionar</th><th>Indicativo</th><th>Tipo</th><th>Cuerpo</th><th>Estado</th><th>Incidente actual</th></tr></thead>
            <tbody>${resources.map(resource => `<tr>
                <td class="sucede-center"><input type="radio" name="sucede-resource-choice" value="${esc(resource.callsign)}"></td>
                <td class="${factionClass(resource.faction, resource.callsign)}">${esc(resource.callsign)}</td><td>${esc(resource.resource_type)}</td>
                <td>${esc(resource.faction)}</td><td>${esc(resource.status)}</td><td>${esc(resource.incident_id || '-')}</td>
            </tr>`).join('')}</tbody></table>`;
        modal(`Asignar recurso al aviso ${incidentId}`, content, `<button class="sucede-command-button" onclick="window.sucedeConfirmIncidentAssign('${key(incidentId)}')">ASIGNAR</button><button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CANCELAR</button>`);
    };

    window.sucedeConfirmIncidentAssign = function(encodedId) {
        const selected = document.querySelector('input[name="sucede-resource-choice"]:checked');
        if (!selected) return;
        const resource = findResource(selected.value);
        if (!resource || isSteResource(resource)) return;
        post('sucedeAssignResource', { incidentId: decodeKey(encodedId), callsign: selected.value, faction: resource && resource.faction });
        window.sucedeCloseModal();
    };

    window.sucedeOpenResourceAssign = function(encodedCallsign) {
        const callsign = decodeKey(encodedCallsign);
        const resource = findResource(callsign);
        if (!resource || isSteResource(resource)) return;
        const incidents = activeIncidents();
        const content = `<table class="sucede-table">
            <thead><tr><th>Seleccionar</th><th>N Incidente</th><th>Hora</th><th>Distrito</th><th>Direccion</th><th>Tipificacion</th><th>Estado</th></tr></thead>
            <tbody>${incidents.map(incident => {
                const info = incidentInfo(incident);
                return `<tr><td class="sucede-center"><input type="radio" name="sucede-incident-choice" value="${esc(info.id)}"></td>
                    <td>${esc(info.id)}</td><td>${esc(info.time)}</td><td>${esc(info.district)}</td><td>${esc(info.address)}</td><td>${esc(info.type)}</td><td>${esc(info.status)}</td></tr>`;
            }).join('')}</tbody></table>`;
        modal(`Asignar ${callsign} a un aviso`, content, `<button class="sucede-command-button" onclick="window.sucedeConfirmResourceAssign('${key(callsign)}')">ASIGNAR</button><button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CANCELAR</button>`);
    };

    window.sucedeConfirmResourceAssign = function(encodedCallsign) {
        const selected = document.querySelector('input[name="sucede-incident-choice"]:checked');
        if (!selected) return;
        const callsign = decodeKey(encodedCallsign);
        const resource = findResource(callsign);
        if (!resource || isSteResource(resource)) return;
        post('sucedeAssignResource', { incidentId: selected.value, callsign, faction: resource && resource.faction });
        window.sucedeCloseModal();
    };

    window.sucedeOpenCreateIncident = function() {
        const content = `
            <div class="sucede-form-grid">
                <label><span>Prioridad</span><select id="sucede-new-priority">
                    <option value="1">1</option><option value="2" selected>2</option><option value="3">3</option>
                </select></label>
                <label><span>Distrito</span><input id="sucede-new-district" value="MADRID" maxlength="100"></label>
                <label class="wide"><span>Direccion completa</span><input id="sucede-new-address" placeholder="CALLE, NUMERO, MUNICIPIO, REFERENCIAS" maxlength="255"></label>
                <label class="wide"><span>Tipificacion</span><input id="sucede-new-type" placeholder="NO TIPIFICADO" maxlength="255"></label>
                <label class="wide"><span>Descripcion</span><textarea id="sucede-new-description" rows="4" maxlength="800" placeholder="Descripcion breve del aviso"></textarea></label>
                <div class="wide sucede-check-row">
                    <label><input type="checkbox" class="sucede-new-agency" value="SAMUR-PC" checked> SAMUR-PC</label>
                    <label><input type="checkbox" class="sucede-new-agency" value="BOMBEROS"> Bomberos</label>
                    <label><input type="checkbox" class="sucede-new-agency" value="P. NACIONAL"> Policía Nacional</label>
                    <label><input type="checkbox" class="sucede-new-agency" value="GUARDIA CIVIL"> Guardia Civil</label>
                    <label><input type="checkbox" class="sucede-new-agency" value="P. MUNICIPAL MADRID"> Policía Municipal de Madrid</label>
                </div>
            </div>`;
        modal('Crear incidente manual', content, `<button class="sucede-command-button" onclick="window.sucedeCreateIncident()">CREAR INCIDENTE</button><button class="sucede-command-button secondary" onclick="window.sucedeCloseModal()">CANCELAR</button>`);
        const address = document.getElementById('sucede-new-address');
        if (address) address.focus();
    };

    window.sucedeCreateIncident = function() {
        const address = document.getElementById('sucede-new-address');
        const type = document.getElementById('sucede-new-type');
        const district = document.getElementById('sucede-new-district');
        const priority = document.getElementById('sucede-new-priority');
        const description = document.getElementById('sucede-new-description');
        const agencies = Array.from(document.querySelectorAll('.sucede-new-agency:checked')).map(input => input.value);
        const payload = {
            ubicacion: address ? address.value.trim() : '',
            tipo: type && type.value.trim() ? type.value.trim() : 'NO TIPIFICADO',
            distrito: district && district.value.trim() ? district.value.trim() : 'MADRID',
            prioridad: priority ? priority.value : '2',
            descripcion: description ? description.value.trim() : '',
            agencies
        };
        if (!payload.ubicacion) {
            if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Indica la direccion del incidente.', 'error');
            return;
        }
        post('sucedeCreateIncident', payload);
        window.sucedeCloseModal();
    };

    window.sucedeOpenSteGarage = function(encodedCallsign) {
        if (!canOpenSteSamur()) return;
        window.sucedeCloseModal();
        window.steSamurOpenGarage(decodeKey(encodedCallsign || ''));
    };

    window.sucedeOpenCrew = function(encodedCallsign) {
        const resource = findResource(decodeKey(encodedCallsign));
        if (!resource) return;
        const imported = isSteResource(resource);
        const occupants = resource.occupants.filter(unit => !resource.activeCrew.some(person =>
            String(person.source_id || person.src) === String(unit.src || unit.source)));
        const rows = [...resource.activeCrew.map(person => [person.name || person.person_name, person.plate, person.role || person.role_name]),
            ...occupants.map(person => [person.nombre || person.name, '', person.rango || person.grade])];
        const content = statsTable(imported ? 'Equipo de STE-SAMUR' : 'Dotación actual', ['Nombre', 'Placa', 'Puesto'], rows);
        const actions = imported && canOpenSteSamur()
            ? `<button type="button" class="sucede-command-button" onclick="window.sucedeOpenSteGarage('${key(resource.callsign)}')">Abrir Garaje en STE-SAMUR</button>`
            : undefined;
        modal(`Dotación de ${resource.callsign}`, content, actions);
    };

    window.sucedeConfirmRemoveResource = function(encodedId, encodedCallsign) {
        const id = decodeKey(encodedId);
        const callsign = decodeKey(encodedCallsign);
        const incident = state.incidents.find(item => String(item.id) === String(id));
        if (!incident || !callsign || isSteResource(findResource(callsign))) return;
        const notes = parseNotes(incident);
        const now = nowHHMM();
        notes.unidades_asignadas = Array.isArray(notes.unidades_asignadas)
            ? notes.unidades_asignadas.filter(unit => String(unit) !== String(callsign))
            : [];
        notes.recursos_finalizados = notes.recursos_finalizados && typeof notes.recursos_finalizados === 'object' ? notes.recursos_finalizados : {};
        delete notes.recursos_finalizados[callsign];
        notes.recursos_desasignados = Array.isArray(notes.recursos_desasignados) ? notes.recursos_desasignados : [];
        notes.recursos_desasignados.push({ callsign, time: now, operator: 'CISEM', reason: 'Retirada desde MadridSucede' });
        notes.log = Array.isArray(notes.log) ? notes.log : [];
        notes.log.push({ time: now, author: 'CISEM', text: `Recurso ${callsign} retirado del incidente.` });
        if (!isFinalized(incident) && !notes.unidades_asignadas.length) notes.estado_global = 'Pendiente';
        incident.notas = JSON.stringify(notes);
        upsertIncident(incident);

        const resource = findResource(callsign);
        if (resource) {
            Object.assign(resource, {
                incident_id: '', incident_address: '', alert_time: '', c2_time: '', c3_time: '',
                c4_time: '', c5_time: '', hospital: '', status: 'Disponible'
            });
            const stored = state.storedResources.find(row => String(row.callsign) === String(callsign));
            if (stored) Object.assign(stored, resource);
        }

        post('sucedeRemoveIncidentResource', { incidentId: id, callsign, reason: 'Retirada desde MadridSucede' });
        window.sucedeOpenIncident(encodedId, true);
        renderIncidentChanges();
    };

    window.sucedeShowIncidentSection = function(section) {
        const detail = document.querySelector('#sucede-modal .sucede-incident-detail');
        if (!detail || (section !== 'info' && section !== 'tas')) return;
        detail.querySelectorAll('[data-sucede-incident-section]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.sucedeIncidentSection === section));
        });
        detail.querySelectorAll('[data-sucede-incident-panel]').forEach(panel => {
            panel.hidden = panel.dataset.sucedeIncidentPanel !== section;
        });
        detail.closest('.sucede-modal-content').scrollTop = 0;
    };

    window.sucedeOpenIncident = function(encodedId, showResources = false) {
        const id = decodeKey(encodedId);
        const incident = state.incidents.find(item => String(item.id) === String(id));
        if (!incident) return;

        const info = incidentInfo(incident);
        const agencies = incidentAgencyRows(incident, info.notes);
        const crew = info.resources.flatMap(callsign => {
            const resource = findResource(callsign);
            return isSteResource(resource) ? resource.activeCrew.map(person => ({
                person_name: person.name, role_name: person.role, resource_callsign: callsign
            })) : state.crew.filter(item => item.resource_callsign === callsign);
        });
        const statusReadOnly = !canUpdateIncidentStatus(incident);
        const steLabel = statusReadOnly && steIncident(incident) ? ' · STE-SAMUR' : '';
        const log = Array.isArray(info.notes.log) ? info.notes.log.filter(Boolean) : [];
        const resourceHistory = historicalResourceSummary(info.notes);
        const statuses = ['Abierto', 'Pendiente', 'Resuelto', 'Cerrado'];
        const currentStatus = statuses.find(status => normalizeText(status) === normalizeText(info.status));
        const statusOptions = statuses.map(status =>
            `<option value="${key(status)}" ${status === currentStatus ? 'selected' : ''}>${esc(status)}</option>`
        ).join('');
        const agencyList = agencies.map(agency => {
            const update = [agency.change && agency.change !== '-' ? timeText(agency.change) : '', agency.operator]
                .filter(value => value && value !== '-').join(' · ');
            return `
                <li class="sucede-tas-agency">
                    <div class="sucede-tas-agency-main">
                        <strong>${esc(agency.agency)}</strong>
                        ${update ? `<small>${esc(update)}</small>` : ''}
                        ${agency.comment ? `<p>${esc(agency.comment)}</p>` : ''}
                    </div>
                    <span class="sucede-state ${stateClass(agency.status)}">${esc(agency.status)}</span>
                </li>`;
        }).join('');

        const content = `
            <div class="sucede-incident-detail">
                <div class="sucede-incident-switch" role="group" aria-label="Vista del aviso">
                    <button type="button" data-sucede-incident-section="info" aria-pressed="true" aria-controls="sucede-incident-info" onclick="window.sucedeShowIncidentSection('info')">Información del incidente</button>
                    <button type="button" data-sucede-incident-section="tas" aria-pressed="false" aria-controls="sucede-incident-tas" onclick="window.sucedeShowIncidentSection('tas')">TAS</button>
                </div>

                <section id="sucede-incident-info" class="sucede-incident-panel" data-sucede-incident-panel="info" aria-label="Información del incidente">
                    <div class="sucede-incident-heading">
                        <div>
                            <h2>${esc(info.address)}</h2>
                            <p>${esc(info.type)}</p>
                        </div>
                        <label class="sucede-incident-status">
                            <span>Estado del incidente</span>
                            ${statusReadOnly ? `<strong>${esc(info.status + steLabel)}</strong>` : `<select onchange="window.sucedeSetIncidentStatus('${key(info.id)}', this.value)">
                                ${currentStatus ? '' : `<option disabled selected>${esc(info.status)}</option>`}
                                ${statusOptions}
                            </select>`}
                        </label>
                    </div>
                    <dl class="sucede-incident-meta">
                        <div><dt>Fecha y hora</dt><dd>${esc(info.date)} · ${esc(info.time)}</dd></div>
                        <div><dt>Distrito</dt><dd>${esc(info.district)}</dd></div>
                        ${info.hospital ? `<div><dt>Hospital</dt><dd>${esc(info.hospital)}</dd></div>` : ''}
                    </dl>
                    <div class="sucede-incident-description">
                        <h3>Descripción</h3>
                        <p>${esc(info.description)}</p>
                    </div>
                    ${info.result ? `<div class="sucede-incident-description"><h3>Resultado</h3><p>${esc(info.result)}</p></div>` : ''}
                    <details class="sucede-incident-extra" ${showResources ? 'open' : ''}>
                        <summary>Recursos asignados (${info.resources.length})</summary>
                        ${info.resources.length ? assignedResourceControls(info) : '<p>Sin recursos asignados.</p>'}
                        ${crew.length ? `<ul class="sucede-incident-crew">${crew.map(item => `
                            <li>${esc(item.person_name)} · ${esc(item.resource_callsign)}${item.role_name ? ` (${esc(item.role_name)})` : ''}</li>
                        `).join('')}</ul>` : ''}
                    </details>
                    ${log.length || resourceHistory ? `
                        <details class="sucede-incident-extra">
                            <summary>Historial</summary>
                            ${resourceHistory}
                            ${log.length ? `<ul class="sucede-incident-log">${log.map(item => `
                                <li><small>${esc([item.time ? timeText(item.time) : '', item.author].filter(Boolean).join(' · '))}</small><p>${esc(item.text || '')}</p></li>
                            `).join('')}</ul>` : ''}
                        </details>` : ''}
                </section>

                <section id="sucede-incident-tas" class="sucede-incident-panel" data-sucede-incident-panel="tas" aria-label="TAS" hidden>
                    ${info.notes.tas_status ? `<div class="sucede-tas-status"><span>Estado TAS</span><strong class="sucede-state ${stateClass(info.notes.tas_status)}">${esc(info.notes.tas_status)}</strong></div>` : ''}
                    <h2>Estado por agencia</h2>
                    ${agencyList ? `<ul class="sucede-tas-agencies">${agencyList}</ul>` : '<p>Sin agencias vinculadas al aviso.</p>'}
                </section>
            </div>`;
        modal(`Aviso ${info.id}`, content, null, 'sucede-incident-window');
    };

    window.sucedeSetIncidentStatus = function(encodedId, encodedStatus) {
        const id = decodeKey(encodedId);
        const status = decodeKey(encodedStatus);
        const incident = state.incidents.find(item => String(item.id) === String(id));
        if (!incident || !canUpdateIncidentStatus(incident)) return;
        const notes = parseNotes(incident);
        const faction = currentSucedeFaction();
        notes.sucede_statuses = notes.sucede_statuses && typeof notes.sucede_statuses === 'object'
            ? notes.sucede_statuses : {};
        notes.sucede_closed_at = notes.sucede_closed_at && typeof notes.sucede_closed_at === 'object'
            ? notes.sucede_closed_at : {};
        notes.sucede_statuses[faction] = status;
        if (status === 'Cerrado' || status === 'Resuelto') notes.sucede_closed_at[faction] = nowHHMM();
        else delete notes.sucede_closed_at[faction];
        incident.notas = JSON.stringify(notes);
        upsertIncident(incident);
        post('sucedeSetIncidentStatus', { incidentId: id, status });
        window.sucedeOpenIncident(encodedId);
        renderIncidentChanges();
    };

    window.sucedeFinalizeIncident = function(encodedId) {
        const id = decodeKey(encodedId);
        const incident = state.incidents.find(item => String(item.id) === String(id));
        if (!incident) return;
        const notes = parseNotes(incident);
        const faction = currentSucedeFaction();
        notes.sucede_statuses = notes.sucede_statuses && typeof notes.sucede_statuses === 'object'
            ? notes.sucede_statuses : {};
        notes.sucede_closed_at = notes.sucede_closed_at && typeof notes.sucede_closed_at === 'object'
            ? notes.sucede_closed_at : {};
        notes.sucede_statuses[faction] = 'Finalizado';
        notes.sucede_closed_at[faction] = nowHHMM();
        incident.notas = JSON.stringify(notes);
        upsertIncident(incident);
        post('sucedeFinalizeIncident', { incidentId: id });
        window.sucedeCloseModal();
        renderIncidentChanges();
    };

    window.sucedeEditableKey = function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
        }
    };

    window.sucedeCellSave = function(encodedCallsign, field, element) {
        const resource = findResource(decodeKey(encodedCallsign));
        if (!resource || isSteResource(resource)) return;
        const value = String(element.innerText || '').trim();
        resource[field] = value;
        saveResourcePatch(resource.callsign, { [field]: value });
    };

    window.sucedeStatusSave = function(encodedCallsign, value) {
        const resource = findResource(decodeKey(encodedCallsign));
        if (!resource || isSteResource(resource)) return;
        resource.status = value;
        saveResourcePatch(resource.callsign, { status: value });
    };

    window.sucedeToggleFleetPark = function() {
        state.showFleetPark = !state.showFleetPark;
        renderActiveView();
    };

    window.sucedeToggleMapFilter = function(filter, enabled) {
        state.mapFilters[filter] = !!enabled;
        scheduleMapRender(10);
    };

    window.sucedeMarkKey = function(encodedCallsign, field) {
        const resource = findResource(decodeKey(encodedCallsign));
        if (!resource || isSteResource(resource)) return;
        if (field === 'c5_time' && (isFireResource(resource) || resource.faction === PMM)) {
            const incidentId = resource.incident_id || '';
            Object.assign(resource, {
                incident_id: '', incident_address: '', alert_time: '',
                c2_time: '', c3_time: '', c4_time: '', c5_time: '',
                hospital: '', status: 'Disponible'
            });
            const stored = state.storedResources.find(row => row.callsign === resource.callsign);
            if (stored) Object.assign(stored, resource);
            post('sucedeFinalizeResource', { callsign: resource.callsign, incidentId });
            renderResources();
            return;
        }
        resource[field] = nowHHMM();
        saveResourcePatch(resource.callsign, { [field]: resource[field] });
        const stored = state.storedResources.find(row => row.callsign === resource.callsign);
        if (stored) stored[field] = resource[field];
        renderResources();
    };

    window.sucedeFilterAll = renderAllResults;

    window.sucedeAdminCreateResource = function() {
        const callsign = document.getElementById('sucede-admin-callsign').value.trim();
        if (!callsign) return;
        saveResource({
            callsign,
            faction: document.getElementById('sucede-admin-faction').value,
            resource_type: document.getElementById('sucede-admin-type').value,
            district: document.getElementById('sucede-admin-district').value || 'MADRID',
            base_name: document.getElementById('sucede-admin-base').value,
            status: 'Disponible'
        });
    };

    window.sucedeAdminResourceField = function(encodedCallsign, field, value) {
        const resource = findResource(decodeKey(encodedCallsign));
        if (!resource || isSteResource(resource)) return;
        resource[field] = value;
        saveResource(resource);
        renderAdmin();
    };

    window.sucedeAdminSaveConfig = function(category) {
        const configKey = document.getElementById('sucede-config-key').value.trim();
        if (!configKey) return;
        const rawValue = document.getElementById('sucede-config-value').value.trim();
        let value = { text: rawValue };
        if (category === 'bases') {
            const coords = rawValue.split(',').map(part => Number(part.trim()));
            value = { text: rawValue, x: coords[0], y: coords[1] };
        }
        post('sucedeSaveConfig', {
            category,
            key: configKey,
            label: document.getElementById('sucede-config-label').value.trim() || configKey,
            value,
            active: true
        });
    };

    window.sucedeSetPrimary = function(value) {
        if (value === 'admin' && !effectivePermissions().canAdmin) return;
        state.primary = value;
        renderPrimary();
    };

    window.sucedeSetSecondary = function(value) {
        state.secondary = value;
        updateNav();
        renderFichas();
    };

    window.sucedeSetAdmin = function(value) {
        state.adminSection = value;
        updateNav();
        renderAdmin();
    };

    window.madridSucedeCanAccess = function(job, grade) {
        const g = Number(grade || 0);
        return (job === 'ambulance' && g >= 3) || job === 'firefighter' || job === 'police';
    };

    window.madridSucedeClose = function() {
        window.sucedeCloseModal();
        window.mdtResetDesktopWindow('madridsucede');
        window.changeTab('home');
    };

    window.madridSucedeEscape = function() {
        const panel = document.getElementById('sucede-modal');
        if (panel && !panel.classList.contains('sucede-hidden')) window.sucedeCloseModal();
        else window.madridSucedeClose();
    };

    window.madridSucedeOpen = function() {
        if (!window.madridSucedeCanAccess(
            typeof currentJob !== 'undefined' ? currentJob : '',
            typeof agenteRango !== 'undefined' ? agenteRango : 0
        )) return;
        post('sucedeRequestData', {});
        post('pedirRegistro112', {});
        renderPrimary();
    };

    window.addEventListener('unitChannelsUpdated', function() {
        if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'madridsucede') {
            renderPrimaryWhenIdle();
        }
    });

    window.addEventListener('message', function(event) {
        const data = event.data || {};
        if (data.action === 'sucede_data') {
            const payload = data.payload || {};
            const previousJob = state.permissions.job;
            state.incidents = [];
            mergeIncidents(payload.incidents || []);
            state.storedResources = Array.isArray(payload.resources) ? payload.resources : [];
            state.crew = Array.isArray(payload.crew) ? payload.crew : [];
            state.config = payload.config || [];
            state.personnel = payload.personnel || [];
            state.steResources = Array.isArray(payload.steResources) ? payload.steResources : [];
            state.samurReports = payload.samurReports || [];
            state.permissions = payload.permissions || {};
            state.positions = payload.positions || state.positions || {};
            if (state.primary === 'emergencias' && document.getElementById('sucede-map')) {
                if (sucedeIsEditingNow()) {
                    state.renderDeferred = 'map';
                } else {
                    updateNav();
                    renderSession();
                    scheduleMapRender();
                }
            } else if (state.primary === 'fichas' && state.secondary === 'activos' && previousJob === state.permissions.job
                && document.getElementById('sucede-active-incidents')) {
                renderPrimaryWhenIdle('active');
            } else {
                renderPrimaryWhenIdle();
            }
        } else if (data.action === 'sucede_positions') {
            if (Array.isArray(data.steResources)) state.steResources = data.steResources;
            state.positions = data.positions || {};
            if (state.primary === 'emergencias') scheduleMapRender();
        } else if (data.action === 'sucede_position') {
            const src = String(data.src || '');
            if (src) {
                if (data.position && data.position.removed === true) delete state.positions[src];
                else state.positions[src] = data.position || {};
            }
            if (state.primary === 'emergencias') scheduleMapRender();
        } else if (data.action === 'sucede_positions_delta') {
            Object.entries(data.updates || {}).forEach(([src, position]) => {
                if (position && position.removed === true) delete state.positions[String(src)];
                else state.positions[String(src)] = position || {};
            });
            if (state.primary === 'emergencias') scheduleMapRender();
        } else if (data.action === 'sucede_resources_reset') {
            const resetCallsigns = new Set((data.callsigns || []).map(value => normalizeCallsign(value)));
            state.storedResources.forEach(resource => {
                if (!resetCallsigns.has(normalizeCallsign(resource.callsign))) return;
                Object.assign(resource, {
                    incident_id: '', incident_address: '', alert_time: '',
                    c2_time: '', c3_time: '', c4_time: '', c5_time: '',
                    hospital: '', status: 'Disponible'
                });
            });
            if (state.primary === 'emergencias') renderPrimaryWhenIdle('map');
            else renderPrimaryWhenIdle();
        } else if (data.action === 'sucede_refresh') {
            if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'madridsucede') post('sucedeRequestData', {});
        } else if (data.action === 'sucede_notice') {
            if (window.mostrarNotificacion) window.mostrarNotificacion(data.message || '', data.kind || 'info');
        } else if (data.action === 'sucede_samur_report_detail') {
            const report = data.report || {};
            const id = String(report.id || '');
            if (id) {
                const index = state.samurReports.findIndex(item => String(item.id) === id);
                if (index === -1) state.samurReports.unshift(report);
                else state.samurReports[index] = { ...state.samurReports[index], ...report, _loadingDetail: false };
                window.sucedeOpenSamurReport(key(id));
            }
        } else if (data.action === 'sync_units') {
            if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'madridsucede') {
                if (state.primary === 'emergencias') renderPrimaryWhenIdle('map');
                else renderPrimaryWhenIdle();
            }
        } else if (data.action === 'nuevo_aviso_tas' || data.action === 'actualizar_aviso') {
            upsertIncident(data.aviso);
            renderIncidentChanges();
        } else if (data.action === 'cargar_registro_112') {
            mergeIncidents(data.datos || []);
            renderIncidentChanges();
        } else if (data.action === 'sync_tas_estado') {
            const incident = state.incidents.find(item => String(item.id) === String(data.id));
            if (incident) {
                const notes = parseNotes(incident);
                const status = data.estado || {};
                notes.states = notes.states || {};
                notes.tas_states = notes.tas_states || {};
                if (status.agencia) {
                    notes.states[status.agencia] = status;
                    notes.tas_states[status.agencia] = status;
                }
                incident.notas = JSON.stringify(notes);
                renderIncidentChanges();
            }
        } else if (data.action === 'aviso_eliminado') {
            state.incidents = state.incidents.filter(item => String(item.id) !== String(data.id));
            renderIncidentChanges();
        }
    });
})();
