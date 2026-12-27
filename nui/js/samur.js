(function() {
    const YESNO = ['No', 'Si'];
    const SEX = ['', 'Hombre', 'Mujer', 'No consta'];
    const RESOLUTION = ['Traslado', 'Traslado forzoso', 'Rechaza asistencia', 'Rechaza traslado', 'Exitus', 'Transferencia a otra unidad', 'Alta in situ'];
    const VIA_MED = ['VO', 'IV', 'IM', 'SC', 'IN', 'IO', 'Nebulizada', 'Sublingual', 'Rectal', 'Topica', 'Otra'];
    const WAITING_SAMUR_CALLSIGN = 'ESPERANDO ASIG. SAMUR';
    const SAMUR_RESOURCE_CALLSIGNS = [
        'ALFA-8616', 'ALFA-8607', 'ALFA-8605', 'ALFA-8601', 'ALFA-8599', 'ALFA-8559',
        'SAMUR-8201', 'SAMUR-8205', 'SAMUR8208', 'SAMUR-8212',
        'UPR-8025', 'UPR-8032', 'SUPERVISOR',
        'CHARLY BRAVO', 'CHARLY ECO', 'CHARLY OSCAR',
        'DELTA ZETA', 'DELTA SIGMA', 'LIMA', 'EQUIPO DEPA', 'FENIX-0', 'FENIX-1'
    ];

    const SVB_PHASES = [
        ['suceso', 'Suceso'], ['paciente', 'Paciente'], ['constantes', 'Constantes'], ['anamnesis', 'Anamnesis'],
        ['valoracion', 'Valoracion'], ['tecnicas', 'Tecnicas'], ['actuacion', 'Actuacion'], ['resolucion', 'Resolucion']
    ];
    const SVA_PHASES = [
        ['suceso', 'Suceso'], ['paciente', 'Paciente'], ['monitorizacion', 'Monitorizacion avanzada'], ['historia', 'Historia medica'],
        ['valoracion', 'Valoracion'], ['tratamiento', 'Tratamiento SVA'], ['tecnicas', 'Tecnicas'], ['medicacion', 'Medicacion'],
        ['ecg', 'ECG'], ['evolucion', 'Evolucion'], ['juicio', 'Juicio clinico'], ['enfermeria', 'Enfermeria'],
        ['medico', 'Medico responsable'], ['transferencia', 'Transferencia']
    ];

    const TABLES = {
        constantes: ['Hora', 'Pupila derecha', 'Pupila izquierda', 'AVDN', 'Glasgow ocular', 'Glasgow verbal', 'Glasgow motor', 'Glasgow total', 'TAS', 'TAD', 'TAM', 'FC', 'FR', 'SatO2', 'CO', 'Ritmo / RC', 'Temperatura'],
        monitorizacion: ['Hora', 'Pupila derecha', 'Pupila izquierda', 'Reactividad pupilar', 'Glasgow ocular', 'Glasgow motor', 'Glasgow verbal', 'Glasgow total', 'TA', 'FR', 'FC', 'SatO2', 'ETCO2', 'Ritmo cardiaco', 'Temperatura', 'Glucemia', 'Monitorizacion / descripcion', 'ECG 12/14'],
        medicacion: ['Medicacion', 'Dosis', 'Via', 'Hora', 'Profesional que administra', 'Observaciones'],
        analitica: ['pH', 'pCO2', 'pO2', 'HCO3', 'BE', 'Na', 'K', 'iCa', 'Cl', 'TCO2', 'AgapK', 'Hct', 'Hb', 'Glucosa', 'Lactato', 'Creatinina', 'INR', 'Otros']
    };

    function parseSamurDateTime(value) {
        if (value === undefined || value === null || value === '') return null;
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

    function samurMadridParts(value) {
        const date = parseSamurDateTime(value);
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

    function samurDateYMD(value) {
        const parts = samurMadridParts(value || new Date());
        if (!parts) return '';
        return `${parts.year}-${parts.month}-${parts.day}`;
    }

    function hhmm(value) {
        if (value === undefined || value === null || value === '') return '--:--';
        const parts = samurMadridParts(value);
        if (parts) return `${parts.hour}:${parts.minute}`;
        const text = String(value).trim();
        const match = text.match(/(\d{1,2}):(\d{2})/);
        return match ? `${match[1].padStart(2, '0')}:${match[2]}` : text.slice(0, 5);
    }

    const state = window.samurState = window.samurState || {
        view: 'login',
        payload: {},
        currentId: null,
        phase: 'suceso',
        draft: null,
        documentMode: false
    };

    function endpoint() {
        try { return GetParentResourceName(); } catch (e) { return 'mdt_madrid'; }
    }

    function samurAsset(file) {
        if (window.location && window.location.protocol === 'file:') return `img/samur/${file}`;
        return `nui://${endpoint()}/ui/img/samur/${file}`;
    }

    function post(name, payload) {
        return fetch(`https://${endpoint()}/${name}`, {
            method: 'POST',
            body: JSON.stringify(payload || {})
        }).catch(() => {});
    }

    function detectedCallsign() {
        if (typeof myCurrentUnit !== 'undefined' && myCurrentUnit) return String(myCurrentUnit);
        if (typeof activeUnitsDB !== 'undefined' && activeUnitsDB) {
            const agentName = normalizeText(document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : '');
            const units = Array.isArray(activeUnitsDB) ? activeUnitsDB : Object.values(activeUnitsDB);
            const mine = units.find(unit => unit && normalizeText(unit.nombre || unit.name || '') === agentName);
            if (mine && mine.callsign) return String(mine.callsign);
        }
        return '';
    }

    function normalizeText(value) {
        return String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
    }

    function normalizeCallsign(value) {
        return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    }

    function isScuCentralActiveLocally() {
        if (typeof activeUnitsDB === 'undefined' || !activeUnitsDB) return false;
        const units = Array.isArray(activeUnitsDB) ? activeUnitsDB : Object.values(activeUnitsDB);
        return units.some(unit => normalizeCallsign(unit && unit.callsign) === 'SCUCENTRAL');
    }

    function isResourceSelectionLocked() {
        return !!state.payload.tasActive
            || !!state.payload.scuCentralActive;
    }

    function isSamurResourceCallsign(value) {
        const callsign = String(value || '').toUpperCase();
        return callsign === WAITING_SAMUR_CALLSIGN
            || SAMUR_RESOURCE_CALLSIGNS.includes(callsign)
            || /^ALFA-8/.test(callsign)
            || /^UPR-/.test(callsign)
            || /^SAMUR-/.test(callsign)
            || /^VIR-/.test(callsign);
    }

    function samurResourceOptions() {
        const map = new Map();
        const configured = Array.isArray(state.payload.resources);
        const add = unit => {
            const callsign = String(unit && unit.callsign || '').trim();
            if (!callsign || (!configured && !isSamurResourceCallsign(callsign) && unit?.operational !== true) || callsign === WAITING_SAMUR_CALLSIGN) return;
            const key = normalizeCallsign(callsign);
            if (!map.has(key)) map.set(key, { callsign, nombre: unit.nombre || unit.name || unit.unitName || '' });
        };

        if (configured) {
            state.payload.resources.forEach(add);
        } else {
            SAMUR_RESOURCE_CALLSIGNS.forEach(callsign => add({ callsign }));
            (state.payload.samurResources || []).forEach(add);
            if (typeof activeUnitsDB !== 'undefined' && activeUnitsDB) {
                const units = Array.isArray(activeUnitsDB) ? activeUnitsDB : Object.values(activeUnitsDB);
                units.forEach(add);
            }
            const current = state.payload.currentResource || detectedCallsign();
            if (current) add({ callsign: current, nombre: state.payload.unitName || '' });
        }
        return Array.from(map.values()).sort((a, b) => String(a.callsign).localeCompare(String(b.callsign)));
    }

    function loginSelectedCallsign() {
        const sessionCallsign = state.payload.session && state.payload.session.callsign
            ? String(state.payload.session.callsign)
            : '';
        if (sessionCallsign && sessionCallsign !== WAITING_SAMUR_CALLSIGN) return sessionCallsign;
        if (isResourceSelectionLocked()) return WAITING_SAMUR_CALLSIGN;
        const select = document.getElementById('samur-login-callsign');
        if (select && select.value) return select.value;
        const current = state.payload.currentResource || detectedCallsign();
        if (!current) {
            return state.payload.callsign && state.payload.callsign !== WAITING_SAMUR_CALLSIGN ? state.payload.callsign : '';
        }
        return state.payload.callsign || current;
    }

    function runtimeContext() {
        const currentResource = state.payload.currentResource || detectedCallsign();
        const callsign = loginSelectedCallsign();
        return {
            callsign,
            currentUnit: callsign,
            forceCallsign: callsign !== currentResource,
            unitName: state.payload.unitName || '',
            name: state.payload.name || ''
        };
    }

    function phoneStorageKey() {
        return `samur_phone_${state.payload.identifier || 'local'}`;
    }

    function rememberedPhone() {
        try {
            return state.payload.phone || localStorage.getItem(phoneStorageKey()) || localStorage.getItem('samur_phone_local') || '';
        } catch (e) {
            return state.payload.phone || '';
        }
    }

    function issiStorageKey() {
        return `samur_issi_${state.payload.identifier || 'local'}`;
    }

    function rememberedIssi() {
        try {
            return state.payload.issi || (state.payload.session && state.payload.session.issi) || localStorage.getItem(issiStorageKey()) || localStorage.getItem('samur_issi_local') || '';
        } catch (e) {
            return state.payload.issi || '';
        }
    }

    function esc(value) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    function parseJson(value, fallback) {
        if (value && typeof value === 'object') return value;
        try { return JSON.parse(value || ''); } catch (e) { return fallback; }
    }

    function pathGet(obj, path, fallback) {
        const value = String(path || '').split('.').reduce((acc, key) => acc && acc[key] !== undefined ? acc[key] : undefined, obj);
        return value === undefined || value === null ? fallback : value;
    }

    function pathSet(obj, path, value) {
        const parts = String(path || '').split('.');
        let target = obj;
        while (parts.length > 1) {
            const key = parts.shift();
            target[key] = target[key] || {};
            target = target[key];
        }
        target[parts[0]] = value;
    }

    function comparableText(value) {
        return String(value || '')
            .toLowerCase()
            .replace(/[áà]/g, 'a')
            .replace(/[éè]/g, 'e')
            .replace(/[íì]/g, 'i')
            .replace(/[óò]/g, 'o')
            .replace(/[úùü]/g, 'u');
    }

    function isTransferToOtherUnit(value) {
        const text = comparableText(value);
        return text.includes('transferencia') && text.includes('otra unidad');
    }

    function parseNotes(incident) {
        if (window.parseNotas) return window.parseNotas(incident && incident.notas);
        return parseJson(incident && incident.notas, {});
    }

    function incidentInfo(incident) {
        const notes = parseNotes(incident);
        const rawDate = String(incident && (incident.fecha || incident.created_at || incident.createdAt || '') || '');
        const rawTime = String(incident && (incident.hora || incident.hora_entrada || notes.hora || notes.hora_entrada || '') || '');
        const extractedTime = hhmm(rawTime || rawDate);
        return {
            id: String(incident && incident.id || ''),
            date: rawDate ? (samurDateYMD(rawDate) || rawDate.slice(0, 10)) : '',
            time: extractedTime,
            address: incident && (incident.ubicacion || incident.direccion || incident.lugar || notes.direccion || notes.ubicacion || notes.lugar) || '',
            district: incident && (incident.municipio || incident.distrito || notes.distrito) || '',
            type: incident && (incident.tipo || incident.tipificacion || incident.motivo || notes.tipo) || '',
            description: incident && (incident.descripcion || incident.texto || notes.descripcion) || '',
            status: notes.estado_global || incident && incident.estado || 'Pendiente',
            notes
        };
    }

    function localIncidentAssigned(incident, callsign) {
        const wanted = normalizeCallsign(callsign);
        if (!wanted) return false;
        if (normalizeCallsign(incident && incident.samur_assigned_to) === wanted) return true;
        const notes = parseNotes(incident);
        const assigned = Array.isArray(notes.unidades_asignadas) ? notes.unidades_asignadas : [];
        if (assigned.some(unit => normalizeCallsign(unit) === wanted)) return true;
        if (notes.claves && Object.keys(notes.claves).some(unit => normalizeCallsign(unit) === wanted)) return true;
        return false;
    }

    function availableIncidents() {
        const candidates = [state.payload.callsign, state.payload.currentResource, detectedCallsign()].filter(Boolean);
        const map = new Map();
        (state.payload.incidents || []).forEach(incident => {
            if (candidates.some(callsign => localIncidentAssigned(incident, callsign))) map.set(String(incident.id), incident);
        });
        if (typeof avisosTASLocal !== 'undefined' && Array.isArray(avisosTASLocal)) {
            avisosTASLocal.forEach(incident => {
                if (candidates.some(callsign => localIncidentAssigned(incident, callsign))) map.set(String(incident.id), incident);
            });
        }
        if (typeof registro112Local !== 'undefined' && Array.isArray(registro112Local)) {
            registro112Local.forEach(incident => {
                if (candidates.some(callsign => localIncidentAssigned(incident, callsign))) map.set(String(incident.id), incident);
            });
        }
        return Array.from(map.values());
    }

    function isFinalizedIncident(incident) {
        return String(incidentInfo(incident).status || '').toLowerCase().includes('final');
    }

    function reportType() {
        return (state.payload.reportType || 'SVB').toUpperCase() === 'SVA' ? 'SVA' : 'SVB';
    }

    function reportHeaderHtml() {
        const right = reportType() === 'SVA' ? 'INFDCHA2.png' : 'INFDCHA1.png';
        return `<div class="samur-report-header">
            <img class="samur-report-header-left" src="${samurAsset('INFIZQ.png')}" alt="SAMUR Proteccion Civil" onerror="this.classList.add('samur-img-error');">
            <img class="samur-report-header-right" src="${samurAsset(right)}" alt="Informe ${esc(reportType())}" onerror="this.classList.add('samur-img-error');">
        </div>`;
    }

    function samurCodes() {
        return Array.isArray(window.SAMUR_INCIDENT_CODES) ? window.SAMUR_INCIDENT_CODES : [];
    }

    function samurPathologyCodes() {
        const { SVB, SVAExtra } = window.MdtMadridSamurPathology;
        window.SAMUR_SVB_PATHOLOGY_CODES ||= SVB;
        if (reportType() !== 'SVA') return window.SAMUR_SVB_PATHOLOGY_CODES;
        if (!window.SAMUR_SVA_PATHOLOGY_CODES) {
            const seen = new Set();
            window.SAMUR_SVA_PATHOLOGY_CODES = [...SVB, ...SVAExtra].filter(item => {
                const code = normalizeText(item.code);
                if (seen.has(code)) return false;
                seen.add(code);
                return true;
            });
        }
        return window.SAMUR_SVA_PATHOLOGY_CODES;
    }

    function codeOptionsHtml() {
        return samurCodes().map(item => `<option value="${esc(item.code)} - ${esc(item.label)}">${esc(item.category || '')}</option>`).join('');
    }

    function closeFloatingModal() {
        const existing = document.getElementById('samur-floating-modal');
        if (existing) existing.remove();
    }

    function floatingModal(title, content) {
        closeFloatingModal();
        const div = document.createElement('div');
        div.id = 'samur-floating-modal';
        div.className = 'samur-floating-modal';
        div.innerHTML = `<div class="samur-floating-box">
            <div class="samur-floating-title"><span>${esc(title)}</span><button onclick="window.samurCloseFloatingModal()">X</button></div>
            <div class="samur-floating-content">${content}</div>
        </div>`;
        document.body.appendChild(div);
    }

    function currentTimeHHMM() {
        if (window.mdtNowHHMM) return window.mdtNowHHMM();
        return new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    }

    function phases() {
        return reportType() === 'SVA' ? SVA_PHASES : SVB_PHASES;
    }

    function reportData(row) {
        return parseJson(row && row.data_json, {});
    }

    function reportNo() {
        return `SAMUR-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
    }

    function field(path, label, type, options) {
        const value = pathGet(state.draft, path, '');
        const disabled = isLocked() ? 'disabled' : '';
        if (type === 'textarea') {
            return `<label class="samur-field full"><span>${esc(label)}</span><textarea data-samur-field="${esc(path)}" ${disabled}>${esc(value)}</textarea></label>`;
        }
        if (type === 'select') {
            return `<label class="samur-field"><span>${esc(label)}</span><select data-samur-field="${esc(path)}" ${disabled}>${(options || []).map(opt => `<option value="${esc(opt)}" ${String(opt) === String(value) ? 'selected' : ''}>${esc(opt)}</option>`).join('')}</select></label>`;
        }
        return `<label class="samur-field"><span>${esc(label)}</span><input type="${type || 'text'}" data-samur-field="${esc(path)}" value="${esc(value)}" ${disabled}></label>`;
    }

    function codeField(path, label) {
        const value = pathGet(state.draft, path, '');
        const disabled = isLocked() ? 'disabled' : '';
        return `<label class="samur-field"><span>${esc(label)}</span><button type="button" class="samur-code-button" onclick="window.samurOpenCodePicker('${esc(path)}')" ${disabled}>${esc(value || 'Buscar codigo SAMUR')}</button></label>`;
    }

    function selectedPathologyValues(path) {
        const raw = pathGet(state.draft, path, []);
        if (Array.isArray(raw)) return raw.map(item => String(item || '').trim()).filter(Boolean);
        const text = String(raw || '').trim();
        if (!text) return [];
        return text.split(/\s*\|\s*/).map(item => item.trim()).filter(Boolean);
    }

    function pathologyValue(item) {
        return `${item.code} - ${item.label}`;
    }

    function pathologyCodeFromValue(value) {
        const match = String(value || '').match(/^(.+?)\s+-\s+/);
        return normalizeText(match ? match[1] : value);
    }

    function pathologyCodeField(path, label) {
        const values = selectedPathologyValues(path);
        const disabled = isLocked() ? 'disabled' : '';
        return `<label class="samur-field full"><span>${esc(label)}</span>
            <div class="samur-pathology-field">
                <div class="samur-pathology-chips">${values.length ? values.map(value => `
                    <button type="button" class="samur-pathology-chip" onclick="window.samurRemovePathologyCode('${esc(path)}','${esc(pathologyCodeFromValue(value))}')" ${disabled}>
                        <span>${esc(value)}</span><b>X</b>
                    </button>`).join('') : '<em>Sin codigos seleccionados.</em>'}</div>
                <button type="button" class="samur-code-button" onclick="window.samurOpenPathologyCodePicker('${esc(path)}')" ${disabled}>Buscar codigo de cierre/patologia</button>
            </div>
        </label>`;
    }

    function checks(prefix, labels) {
        return `<div class="samur-check-grid">${labels.map(label => {
            const path = `${prefix}.${label}`;
            const checked = pathGet(state.draft, path, false) ? 'checked' : '';
            const disabled = isLocked() ? 'disabled' : '';
            return `<label><input type="checkbox" data-samur-check="${esc(path)}" ${checked} ${disabled}> ${esc(label)}</label>`;
        }).join('')}</div>`;
    }

    function section(title, content) {
        return `<section class="samur-section"><h3>${esc(title)}</h3><div class="samur-section-content">${content}</div></section>`;
    }

    function tableEditor(name, title, columns) {
        const rows = pathGet(state.draft, `tables.${name}`, []);
        const disabled = isLocked();
        const selectCell = (rowIndex, colIndex, value, values) => `<td><select data-samur-table="${name}" data-row="${rowIndex}" data-col="${colIndex}" ${disabled ? 'disabled' : ''}>${values.map(v => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></td>`;
        const inputCell = (rowIndex, colIndex, value, readonly) => `<td><input data-samur-table="${name}" data-row="${rowIndex}" data-col="${colIndex}" value="${esc(value)}" ${readonly ? 'readonly' : ''} ${disabled ? 'disabled' : ''}></td>`;
        const pupilCell = (rowIndex, colIndex, value) => `<td><button type="button" class="samur-pupil-button" onclick="window.samurOpenPupilPicker('${name}',${rowIndex},${colIndex})" ${disabled ? 'disabled' : ''}>${esc(value || 'Valorar')}</button></td>`;
        const renderCell = (row, rowIndex, col, colIndex) => {
            const value = row[colIndex] || '';
            const lower = String(col).toLowerCase();
            if (name === 'medicacion' && col === 'Via') return selectCell(rowIndex, colIndex, value, VIA_MED);
            if (lower.includes('pupila')) return pupilCell(rowIndex, colIndex, value);
            if (lower.includes('glasgow ocular')) return selectCell(rowIndex, colIndex, value, ['', '1', '2', '3', '4']);
            if (lower.includes('glasgow motor')) return selectCell(rowIndex, colIndex, value, ['', '1', '2', '3', '4', '5', '6']);
            if (lower.includes('glasgow verbal')) return selectCell(rowIndex, colIndex, value, ['', '1', '2', '3', '4', '5']);
            if (lower.includes('glasgow total')) return inputCell(rowIndex, colIndex, value, true);
            if (lower === 'avdn') return selectCell(rowIndex, colIndex, value, ['', 'A', 'V', 'D', 'N']);
            return inputCell(rowIndex, colIndex, value, false);
        };
        return section(title, `
            <table class="samur-table">
                <thead><tr>${columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
                <tbody>${rows.length ? rows.map((row, rowIndex) => `<tr>${columns.map((col, colIndex) => {
                    return renderCell(row, rowIndex, col, colIndex);
                }).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length}" class="samur-empty">Sin registros.</td></tr>`}</tbody>
            </table>
            <div style="margin-top:8px"><button class="samur-command primary" onclick="window.samurAddTableRow('${name}')" ${disabled ? 'disabled' : ''}>+ Anadir toma / registro</button></div>
        `);
    }

    function currentReportRow() {
        return (state.payload.reports || []).find(r => String(r.id) === String(state.currentId)) || null;
    }

    function currentIncident() {
        const id = pathGet(state.draft, 'suceso.incident_id', '');
        return availableIncidents().find(i => String(i.id) === String(id)) || null;
    }

    function isLocked() {
        const row = currentReportRow();
        const finalized = currentIncident() && isFinalizedIncident(currentIncident());
        return !!(row && (String(row.status) === 'closed' || finalized) && Number(row.edit_authorized) !== 1);
    }

    function incidentKeys(info) {
        const keys = info && info.notes && info.notes.claves ? info.notes.claves : {};
        const callsign = state.payload.callsign || detectedCallsign();
        if (callsign && keys[callsign]) return keys[callsign];
        const firstKey = Object.keys(keys || {})[0];
        return firstKey ? keys[firstKey] : {};
    }

    function baseReport(incident) {
        const info = incidentInfo(incident || {});
        const keys = incidentKeys(info) || {};
        return {
            suceso: {
                fecha: info.date || samurDateYMD(),
                hora_contacto: info.time || keys.Alarma || '',
                report_no: reportNo(),
                patient_no: '1',
                lugar: info.address,
                codigo_final: '',
                codigo_patologico: '',
                codigo_inicial: '',
                unidad: state.payload.callsign || '',
                equipo: state.payload.name || '',
                incident_id: info.id,
                descripcion: info.description
            },
            paciente: {},
            anamnesis: {},
            valoracion: {},
            tecnicas: {},
            actuacion: {},
            resolucion: {
                alerta: keys.Alarma || '',
                c2: keys.C2 || '',
                c3: keys.C3 || '',
                c4: keys.C4 || '',
                c5: keys.C5 || '',
                c6: keys.C6 || '',
                hora_fin: keys.C6 || ''
            },
            tratamiento: {},
            historia: {},
            ecg: {},
            evolucion: {},
            juicio: {},
            enfermeria: {},
            medico: {},
            transferencia: {
                hospital_llegada: keys.C5 || '',
                hora_fin: keys.C6 || ''
            },
            tables: { constantes: [], monitorizacion: [], medicacion: [], analitica: [] }
        };
    }

    function hydrateDraftFromIncident() {
        if (!state.draft) return;
        const incidents = availableIncidents();
        const currentId = pathGet(state.draft, 'suceso.incident_id', '');
        const incident = incidents.find(item => String(item.id) === String(currentId)) || (incidents.length === 1 ? incidents[0] : null);
        if (!incident) return;
        const info = incidentInfo(incident);
        const keys = incidentKeys(info) || {};
        if (!pathGet(state.draft, 'suceso.incident_id', '')) pathSet(state.draft, 'suceso.incident_id', info.id);
        if (!pathGet(state.draft, 'suceso.fecha', '')) pathSet(state.draft, 'suceso.fecha', info.date || samurDateYMD());
        if (!pathGet(state.draft, 'suceso.hora_contacto', '')) pathSet(state.draft, 'suceso.hora_contacto', info.time || keys.Alarma || '');
        if (!pathGet(state.draft, 'suceso.lugar', '')) pathSet(state.draft, 'suceso.lugar', info.address || '');
        if (!pathGet(state.draft, 'suceso.descripcion', '')) pathSet(state.draft, 'suceso.descripcion', info.description || '');
        ['Alarma', 'C2', 'C3', 'C4', 'C5', 'C6'].forEach(keyName => {
            const path = keyName === 'Alarma' ? 'resolucion.alerta' : `resolucion.${keyName.toLowerCase()}`;
            if (!pathGet(state.draft, path, '') && keys[keyName]) pathSet(state.draft, path, keys[keyName]);
        });
        if (!pathGet(state.draft, 'resolucion.hora_fin', '') && keys.C6) pathSet(state.draft, 'resolucion.hora_fin', keys.C6);
        if (!pathGet(state.draft, 'transferencia.hospital_llegada', '') && keys.C5) pathSet(state.draft, 'transferencia.hospital_llegada', keys.C5);
        if (!pathGet(state.draft, 'transferencia.hora_fin', '') && keys.C6) pathSet(state.draft, 'transferencia.hora_fin', keys.C6);
    }

    function bindInputs() {
        document.querySelectorAll('[data-samur-field]').forEach(el => {
            el.oninput = () => pathSet(state.draft, el.dataset.samurField, el.value);
            el.onchange = () => {
                pathSet(state.draft, el.dataset.samurField, el.value);
                if (el.dataset.samurField === 'resolucion.resultado' || el.dataset.samurField === 'transferencia.resultado') render();
            };
        });
        document.querySelectorAll('[data-samur-check]').forEach(el => {
            el.onchange = () => pathSet(state.draft, el.dataset.samurCheck, el.checked);
        });
        document.querySelectorAll('[data-samur-table]').forEach(el => {
            el.oninput = el.onchange = () => {
                const rows = pathGet(state.draft, `tables.${el.dataset.samurTable}`, []);
                rows[Number(el.dataset.row)] = rows[Number(el.dataset.row)] || [];
                rows[Number(el.dataset.row)][Number(el.dataset.col)] = el.value;
                if (el.dataset.samurTable === 'constantes' || el.dataset.samurTable === 'monitorizacion') {
                    recalcGlasgow(el.dataset.samurTable, Number(el.dataset.row));
                }
            };
        });
    }

    function recalcGlasgow(tableName, rowIndex) {
        const columns = TABLES[tableName] || [];
        const rows = pathGet(state.draft, `tables.${tableName}`, []);
        const row = rows[rowIndex] || [];
        const ocularIndex = columns.findIndex(col => String(col).toLowerCase().includes('glasgow ocular'));
        const verbalIndex = columns.findIndex(col => String(col).toLowerCase().includes('glasgow verbal'));
        const motorIndex = columns.findIndex(col => String(col).toLowerCase().includes('glasgow motor'));
        const totalIndex = columns.findIndex(col => String(col).toLowerCase().includes('glasgow total'));
        if (ocularIndex < 0 || verbalIndex < 0 || motorIndex < 0 || totalIndex < 0) return;

        const ocular = Number(row[ocularIndex] || 0);
        const verbal = Number(row[verbalIndex] || 0);
        const motor = Number(row[motorIndex] || 0);
        row[totalIndex] = ocular || verbal || motor ? String(ocular + verbal + motor) : '';
        pathSet(state.draft, `tables.${tableName}`, rows);

        const totalInput = document.querySelector(`[data-samur-table="${tableName}"][data-row="${rowIndex}"][data-col="${totalIndex}"]`);
        if (totalInput) totalInput.value = row[totalIndex];
    }

    function renderLogin() {
        const p = state.payload || {};
        const currentResource = p.currentResource || detectedCallsign();
        const session = p.session && Number(p.session.active) !== 0 ? p.session : null;
        const assignedCallsign = session && session.callsign && session.callsign !== WAITING_SAMUR_CALLSIGN
            ? String(session.callsign)
            : '';
        const waitingMode = isResourceSelectionLocked();
        const freeAssignMode = !waitingMode;
        const resources = samurResourceOptions();
        const selectedCallsign = assignedCallsign || (waitingMode
            ? WAITING_SAMUR_CALLSIGN
            : (p.callsign && p.callsign !== WAITING_SAMUR_CALLSIGN ? p.callsign : currentResource || (resources[0] && resources[0].callsign) || ''));
        const sessionMatchesSelection = session && normalizeCallsign(session.callsign) === normalizeCallsign(selectedCallsign);
        const statusHtml = assignedCallsign
            ? `<div class="samur-operativity-status assigned"><strong>Recurso asignado por CISEM</strong><span>${esc(assignedCallsign)}${p.assignedBy ? ` | ${esc(p.assignedBy)}` : ''} | ${esc(session.phone || p.phone || '')} | ${esc(hhmm(session.started_at))}</span></div>`
            : sessionMatchesSelection
                ? `<div class="samur-operativity-status ok"><strong>Operatividad enviada</strong><span>${esc(session.callsign || selectedCallsign)} | ${esc(session.phone || p.phone || '')} | ${esc(hhmm(session.started_at))}</span></div>`
            : waitingMode
                ? `<div class="samur-operativity-status warn"><strong>Asignacion bloqueada por SCU/CENTRAL</strong><span>Entraras como ${WAITING_SAMUR_CALLSIGN}; MadridSucede tendra que asignarte a un recurso.</span></div>`
                : freeAssignMode
                    ? `<div class="samur-operativity-status ok"><strong>Libre asignacion de recurso</strong><span>No hay perfiles sanitarios activos en TAS; puedes elegir el recurso y enviar operatividad directamente.</span></div>`
                : `<div class="samur-operativity-status warn"><strong>Pendiente de enviar operatividad</strong><span>Selecciona recurso SAMUR y envia operatividad.</span></div>`;
        const resourceSelect = assignedCallsign
            ? `<select id="samur-login-callsign" disabled><option value="${esc(assignedCallsign)}">${esc(assignedCallsign)} | Asignado por CISEM</option></select>`
            : waitingMode
            ? `<select id="samur-login-callsign" disabled><option value="${WAITING_SAMUR_CALLSIGN}">${WAITING_SAMUR_CALLSIGN}</option></select>`
            : `<select id="samur-login-callsign">${resources.map(resource => `<option value="${esc(resource.callsign)}" ${normalizeCallsign(resource.callsign) === normalizeCallsign(selectedCallsign) ? 'selected' : ''}>${esc(resource.callsign)}${resource.nombre ? ` | ${esc(resource.nombre)}` : ''}</option>`).join('')}</select>`;
        return `<div class="samur-login">
            <div class="samur-panel-title"><span>Login de servicio</span><span>${esc(selectedCallsign || 'SIN RECURSO')}</span></div>
            ${statusHtml}
            <div class="samur-form">
                <label class="samur-field"><span>Recurso SAMUR</span>${resourceSelect}</label>
                <label class="samur-field"><span>N telefono</span><input id="samur-login-phone" value="${esc(rememberedPhone())}" placeholder="Telefono del interviniente"></label>
                <label class="samur-field"><span>N ISSI TETRA</span><input id="samur-login-issi" value="${esc(rememberedIssi())}" placeholder="ISSI"></label>
                <div class="samur-field full">
                    <div class="samur-login-actions">
                        <button class="samur-command primary" onclick="window.samurSendLogin()">${session ? 'Actualizar operatividad' : 'Enviar operatividad'}</button>
                        <button class="samur-command danger" onclick="window.samurClave12()">Clave 12</button>
                    </div>
                    <p class="samur-muted">Al enviar la operatividad apareceras como personal SAMUR pendiente en MadridSucede para que puedan anadirte a una dotacion.</p>
                </div>
            </div>
        </div>`;
    }

    function renderReportList() {
        const reports = state.payload.reports || [];
        const incidents = availableIncidents();
        const session = state.payload.session || {};
        const tetra = (state.payload.tetraMessages || []).slice().reverse();
        return `<aside class="samur-sidebar">
            <div class="samur-session">
                <strong>${esc(state.payload.callsign || 'SIN RECURSO')}</strong><br>
                ${esc(state.payload.name || '')}<br>
                ${esc(reportType())} | Guardia: ${esc(session.started_at ? hhmm(session.started_at) : 'sin login')}
            </div>
            ${tetra.length ? `<details class="samur-session"><summary>Mensajes TETRA (${tetra.length})</summary>
                ${tetra.map(notice => `<p><time>${esc(hhmm(notice.at))}</time><br>${esc(notice.message).replaceAll('\n', '<br>')}</p>`).join('')}
            </details>` : ''}
            <div style="padding:8px;border-bottom:1px solid #9ca3af">
                <select id="samur-new-incident" style="width:100%;margin-bottom:6px">
                    ${incidents.length ? incidents.map(incident => {
                        const info = incidentInfo(incident);
                        return `<option value="${esc(info.id)}">${esc(info.id)} | ${esc(info.address || info.type || 'Aviso asignado')}</option>`;
                    }).join('') : '<option value="">Sin aviso asignado</option>'}
                </select>
                <button class="samur-command primary" style="width:100%" onclick="window.samurNewReport()" ${incidents.length ? '' : 'disabled'}>Nuevo informe</button>
            </div>
            <div class="samur-report-list">${reports.length ? reports.map(row => `
                <div class="samur-report-item ${String(row.id) === String(state.currentId) ? 'active' : ''}" onclick="window.samurSelectReport('${esc(row.id)}')">
                    <strong>${esc(row.report_no)}</strong>
                    ${esc(row.report_type)} | Aviso ${esc(row.incident_id || '-')}<br>
                    Estado: ${esc(row.status || 'draft')}<br>
                    ${esc(hhmm(row.updated_at || row.created_at || ''))}
                </div>`).join('') : '<div class="samur-empty">No hay informes en esta guardia.</div>'}</div>
        </aside>`;
    }

    function renderSuceso() {
        return section('Datos del suceso', `<div class="samur-grid">
            ${field('suceso.fecha', 'Fecha')}${field('suceso.hora_contacto', 'Hora contacto paciente')}${field('suceso.report_no', 'N informe')}${field('suceso.patient_no', 'N paciente')}
            ${field('suceso.lugar', 'Lugar del suceso')}${codeField('suceso.codigo_inicial', 'Codigo inicial')}${codeField('suceso.codigo_final', 'Codigo final')}${pathologyCodeField('suceso.codigo_patologico', 'Codigo de cierre/patologia')}
            ${field('suceso.unidad', 'Unidad')}${field('suceso.equipo', 'Equipo')}${field('suceso.descripcion', 'Descripcion inicial', 'textarea')}
        </div>`);
    }

    function renderPaciente() {
        return section('Datos del paciente', `<div class="samur-grid">
            ${field('paciente.nombre', 'Nombre')}${field('paciente.apellidos', 'Apellidos')}${field('paciente.nif', 'NIF / DNI / NIE')}${field('paciente.sexo', 'Sexo', 'select', SEX)}
            ${field('paciente.edad', 'Edad')}${field('paciente.edad_aproximada', 'Edad aproximada')}${field('paciente.telefono1', 'Telefono 1')}${field('paciente.telefono2', 'Telefono 2')}
            ${field('paciente.nacionalidad', 'Nacionalidad')}${field('paciente.discapacidad', 'Grado discapacidad')}${field('paciente.direccion', 'Direccion')}${field('paciente.familiar', 'Familiar / acompanante')}
            ${field('paciente.otros', 'Otros datos relevantes', 'textarea')}
        </div>`);
    }

    function renderAnamnesis(sva) {
        return section(sva ? 'Anamnesis / Historia medica' : 'Anamnesis', `<div class="samur-grid two">
            ${field('anamnesis.motivo', 'Motivo del aviso / mecanismo lesional', 'textarea')}
            ${field('anamnesis.antecedentes', 'Antecedentes personales', 'textarea')}
            ${field('anamnesis.tratamiento', 'Tratamiento habitual', 'textarea')}
            ${field('anamnesis.alergias', 'Alergias', 'textarea')}
            ${sva ? field('historia.historia_medica', 'Historia medica del episodio', 'textarea') : ''}
        </div>`);
    }

    function renderValoracion() {
        return `
            ${section('Circulatorio', `<div class="samur-grid">${field('valoracion.circulatorio.coloracion', 'Coloracion', 'select', ['Normal', 'Palidez', 'Cianosis'])}${field('valoracion.circulatorio.sudoracion', 'Sudoracion', 'select', YESNO)}${field('valoracion.circulatorio.pulso_periferico', 'Pulso periferico', 'select', ['Lleno', 'Filiforme', 'Ausente'])}${field('valoracion.circulatorio.pulso_central', 'Pulso central', 'select', ['Presente', 'Ausente'])}${field('valoracion.circulatorio.relleno_capilar', 'Relleno capilar')}${field('valoracion.circulatorio.shock', 'Signos de shock', 'select', YESNO)}${field('valoracion.circulatorio.hemorragia', 'Hemorragia activa', 'select', YESNO)}${field('valoracion.circulatorio.dolor_toracico', 'Dolor toracico', 'select', YESNO)}${field('valoracion.circulatorio.observaciones', 'Observaciones circulatorias', 'textarea')}</div>`)}
            ${section('Respiratorio', `<div class="samur-grid">${field('valoracion.respiratorio.ventilacion', 'Ventilacion', 'select', ['Normal', 'Dificultad respiratoria', 'Ausente', 'Ruidosa', 'Superficial', 'Agonica'])}${field('valoracion.respiratorio.trabajo', 'Trabajo respiratorio', 'select', ['Normal', 'Aumentado', 'Tiraje', 'Uso musculatura accesoria'])}${field('valoracion.respiratorio.ruidos', 'Ruidos respiratorios', 'select', ['Normales', 'Sibilancias', 'Roncus', 'Crepitantes', 'No valorado'])}${field('valoracion.respiratorio.observaciones', 'Observaciones respiratorias', 'textarea')}</div>`)}
            ${section('Via aerea', `${checks('valoracion.via_aerea', ['Permeable', 'No permeable', 'Cuerpo extrano', 'Vomito', 'Sangre', 'Protesis', 'Aspiracion realizada', 'Guedel colocado', 'Intubacion', 'Via aerea alternativa', 'Cricotirotomia'])}${field('valoracion.via_aerea.observaciones', 'Observaciones via aerea', 'textarea')}`)}
            ${section('Neurologico', `${checks('valoracion.neurologico', ['Orientado', 'Desorientado', 'Perdidas de memoria', 'Asimetria facial', 'Deficits motores', 'Deficits sensibilidad', 'Relajacion esfinteres', 'Convulsiones', 'Agitacion', 'Inconsciencia'])}${field('valoracion.neurologico.observaciones', 'Observaciones neurologicas', 'textarea')}`)}
            ${section('Abdominal', `${checks('valoracion.abdominal', ['Normal', 'Blando y depresible', 'No depresible', 'Doloroso', 'No doloroso', 'Distendido', 'Defensa abdominal', 'Dolor localizado', 'Nauseas', 'Vomitos'])}${field('valoracion.abdominal.observaciones', 'Hallazgos abdominales', 'textarea')}`)}
        `;
    }

    function renderTecnicas(sva) {
        return `
            ${section('RCP', `<div class="samur-grid">${field('tecnicas.rcp.realizada', 'RCP realizada', 'select', YESNO)}${field('tecnicas.rcp.pcr_presenciada', 'PCR presenciada', 'select', YESNO)}${field('tecnicas.rcp.testigos', 'RCP por testigos', 'select', YESNO)}${field('tecnicas.rcp.testigo_lego', 'Testigo lego', 'select', YESNO)}${field('tecnicas.rcp.testigo_entrenado', 'Testigo entrenado', 'select', YESNO)}${field('tecnicas.rcp.tiempo_testigos', 'Tiempo RCP testigos')}${field('tecnicas.rcp.dea', 'DEA utilizado', 'select', YESNO)}${field('tecnicas.rcp.descargas', 'N descargas')}${field('tecnicas.rcp.tiempo_svb', 'Tiempo RCP SVB min')}${field('tecnicas.rcp.recuperacion_pulso', 'Hora recuperacion pulso')}${sva ? field('tecnicas.rcp.desfibrilador_manual', 'Desfibrilador manual', 'select', YESNO) + field('tecnicas.rcp.ritmo_inicial', 'Ritmo inicial') + field('tecnicas.rcp.ritmo_final', 'Ritmo final') : field('tecnicas.rcp.inicio_sva', 'Inicio RCP SVA', 'select', ['No procede', 'Si', 'No'])}</div>`)}
            ${section('Inmovilizacion', `${checks('tecnicas.inmovilizacion', ['Collarin', 'Kendrick', 'Inmovilizador de cabeza', 'Camilla de cuchara', 'Ferula de aluminio', 'Ferula miembro superior', 'Ferula miembro inferior', 'Ferula de traccion', 'Colchon de vacio', 'Panuelo triangular', 'Otra inmovilizacion'])}${field('tecnicas.inmovilizacion.observaciones', 'Observaciones', 'textarea')}`)}
            ${section('Posicion de traslado', checks('tecnicas.posicion', ['Decubito supino', 'Decubito prono', 'Decubito lateral', 'Trendelemburg', 'Antitrendelemburg', 'Semisentado', 'Sentado', 'Posicion antialgica', 'PLS']))}
        `;
    }

    function renderTratamiento() {
        return `
            ${section('Oxigenacion', `<div class="samur-grid">${field('tratamiento.oxigeno.administrado', 'Oxigeno administrado', 'select', YESNO)}${field('tratamiento.oxigeno.litros', 'Litros/min')}${field('tratamiento.oxigeno.fio2', 'FiO2')}${field('tratamiento.oxigeno.sat_antes', 'Sat antes')}${field('tratamiento.oxigeno.sat_despues', 'Sat despues')}</div>${checks('tratamiento.oxigeno.tecnicas', ['Gafas nasales', 'Mascarilla Venturi', 'Reservorio', 'BVM', 'Aspiracion', 'Guedel', 'Intubacion', 'Cricotirotomia', 'Via aerea alternativa'])}`)}
            ${section('Ventilacion', `<div class="samur-grid">${field('tratamiento.ventilacion.tipo', 'Tipo', 'select', ['Espontanea', 'Asistida', 'Mecanica'])}${field('tratamiento.ventilacion.fr', 'FR')}${field('tratamiento.ventilacion.volumen', 'Volumen minuto')}${field('tratamiento.ventilacion.presion', 'Presion maxima')}${field('tratamiento.ventilacion.etco2', 'ETCO2')}${field('tratamiento.ventilacion.observaciones', 'Observaciones', 'textarea')}</div>`)}
            ${section('Circulacion', `${checks('tratamiento.circulacion', ['Masaje cardiaco', 'Marcapasos externo', 'Monitorizacion avanzada', 'Desfibrilacion', 'DEA', 'Cardioversion sincronizada'])}<div class="samur-grid">${field('tratamiento.circulacion.fc_inicial', 'FC inicial')}${field('tratamiento.circulacion.ritmo_inicial', 'Ritmo inicial')}${field('tratamiento.circulacion.ritmo_final', 'Ritmo tras intervencion')}${field('tratamiento.circulacion.descargas', 'N descargas')}${field('tratamiento.circulacion.energia', 'Energia utilizada')}${field('tratamiento.circulacion.recuperacion', 'Hora recuperacion pulso')}${field('tratamiento.circulacion.observaciones', 'Observaciones', 'textarea')}</div>`)}
            ${section('Vias y accesos', `<div class="samur-grid">${field('tratamiento.vias.periferica', 'Via periferica', 'select', YESNO)}${field('tratamiento.vias.calibre', 'Calibre')}${field('tratamiento.vias.localizacion', 'Localizacion')}${field('tratamiento.vias.central', 'Via central', 'select', YESNO)}${field('tratamiento.vias.intraosea', 'Via intraosea', 'select', YESNO)}${field('tratamiento.vias.intentos', 'N intentos')}${field('tratamiento.vias.profesional', 'Profesional')}${field('tratamiento.vias.observaciones', 'Observaciones', 'textarea')}</div>`)}
            ${section('Fluidoterapia / perfundido', `${checks('tratamiento.fluidos.tipo', ['Suero salino 0,9 %', 'Glucosa 5 %', 'Voluven 6 %', 'Suero hipertonico', 'Otros fluidos'])}<div class="samur-grid">${field('tratamiento.fluidos.volumen', 'Volumen administrado')}${field('tratamiento.fluidos.total', 'Volumen total perfundido')}${field('tratamiento.fluidos.inicio', 'Hora inicio')}${field('tratamiento.fluidos.fin', 'Hora fin')}${field('tratamiento.fluidos.observaciones', 'Observaciones', 'textarea')}</div>`)}
            ${tableEditor('analitica', 'Analitica', TABLES.analitica)}
            ${section('EcoFAST / drenajes', `<div class="samur-grid">${field('tratamiento.ecofast.realizado', 'EcoFAST realizado', 'select', YESNO)}${field('tratamiento.ecofast.resultado', 'Resultado', 'select', ['No realizado', 'Positivo', 'Negativo', 'No concluyente'])}${field('tratamiento.ecofast.observaciones', 'Observaciones', 'textarea')}</div>${checks('tratamiento.drenajes', ['Drenaje gastrico', 'Sondaje vesical', 'Otros drenajes'])}${field('tratamiento.drenajes.observaciones', 'Observaciones drenajes', 'textarea')}`)}
        `;
    }

    function renderResolucion() {
        const showTransferUnit = isTransferToOtherUnit(pathGet(state.draft, 'resolucion.resultado', ''));
        return section('Resolucion del incidente', `<div class="samur-grid">
            ${field('resolucion.c5', 'Llegada al hospital')}
            ${field('resolucion.hora_fin', 'Hora finalizacion')}
            ${field('resolucion.resultado', 'Resultado', 'select', RESOLUTION)}
            ${field('resolucion.hospital', 'Hospital destino')}
            ${field('resolucion.unidad_traslado', 'Unidad traslado')}
            ${showTransferUnit ? field('resolucion.unidad_transferencia', 'Unidad transferida') : ''}
            ${field('resolucion.observaciones', 'Observaciones finales', 'textarea')}
        </div>`);
    }

    function renderTransferencia() {
        const showTransferUnit = isTransferToOtherUnit(pathGet(state.draft, 'transferencia.resultado', ''));
        return section('Transferencia / Resolucion', `<div class="samur-grid">
            ${field('transferencia.hospital_llegada', 'Llegada al hospital')}
            ${field('transferencia.hora_fin', 'Hora finalizacion')}
            ${field('transferencia.traslado', 'Traslado', 'select', YESNO)}
            ${field('transferencia.hospital', 'Hospital destino')}
            ${showTransferUnit ? field('transferencia.recurso_receptor', 'Unidad transferida') : ''}
            ${showTransferUnit ? field('transferencia.personal_receptor', 'Medico/enfermero receptor') : ''}
            ${showTransferUnit ? field('transferencia.hora', 'Hora transferencia') : ''}
            ${field('transferencia.resultado', 'Resultado', 'select', RESOLUTION)}
            ${field('transferencia.juez', 'Comunicacion juez', 'select', YESNO)}
            ${field('transferencia.observaciones', 'Observaciones finales', 'textarea')}
        </div>`);
    }

    function renderPhase() {
        if (!state.draft) return '<div class="samur-empty">Selecciona o crea un informe.</div>';
        if (state.documentMode) return renderDocument();
        const p = state.phase;
        const sva = reportType() === 'SVA';
        if (p === 'suceso') return renderSuceso();
        if (p === 'paciente') return renderPaciente();
        if (p === 'constantes') return tableEditor('constantes', 'Monitorizacion de constantes', TABLES.constantes);
        if (p === 'monitorizacion') return `${tableEditor('monitorizacion', 'Monitorizacion avanzada', TABLES.monitorizacion)}${section('Control de monitorizacion', checks('monitorizacion.opciones', ['Monitorizacion basica', 'ECG 12 derivaciones', 'ECG 14 derivaciones', 'Capnografia', 'Glucemia capilar', 'Control seriado de constantes']))}`;
        if (p === 'anamnesis' || p === 'historia') return renderAnamnesis(sva);
        if (p === 'valoracion') return renderValoracion();
        if (p === 'tratamiento') return renderTratamiento();
        if (p === 'tecnicas') return renderTecnicas(sva);
        if (p === 'actuacion') return section('Actuacion / Resolucion', field('actuacion.texto', 'Actuacion completa', 'textarea'));
        if (p === 'resolucion') return renderResolucion();
        if (p === 'medicacion') return tableEditor('medicacion', 'Medicacion administrada', TABLES.medicacion);
        if (p === 'ecg') return section('ECG', `<div class="samur-grid">${field('ecg.realizado', 'ECG realizado', 'select', YESNO)}${field('ecg.tipo', 'Tipo ECG', 'select', ['12 derivaciones', '14 derivaciones', 'Monitorizacion continua'])}${field('ecg.hora', 'Hora')}${field('ecg.ritmo', 'Ritmo observado')}${field('ecg.alteraciones', 'Alteraciones relevantes')}${field('ecg.interpretacion', 'Interpretacion medica', 'textarea')}${field('ecg.observaciones', 'Observaciones', 'textarea')}</div>`);
        if (p === 'evolucion') return section('Incidencias / Evolucion', field('evolucion.texto', 'Evolucion clinica', 'textarea'));
        if (p === 'juicio') return section('Juicio clinico / Valoracion lesional', `<div class="samur-grid two">${field('juicio.juicio', 'Juicio clinico', 'textarea')}${field('juicio.valoracion_lesional', 'Valoracion lesional', 'textarea')}${field('juicio.diagnostico', 'Diagnostico de sospecha')}${field('juicio.prioridad', 'Prioridad clinica')}${field('juicio.codigo_traslado', 'Codigo traslado')}${field('juicio.observaciones', 'Observaciones', 'textarea')}</div>`);
        if (p === 'enfermeria') return section('Observacion de enfermeria', `<div class="samur-grid two">${field('enfermeria.observacion', 'Observacion enfermeria', 'textarea')}${field('enfermeria.tecnicas', 'Tecnicas realizadas', 'textarea')}${field('enfermeria.medicacion', 'Medicacion administrada', 'textarea')}${field('enfermeria.vias', 'Vias canalizadas', 'textarea')}${field('enfermeria.cuidados', 'Cuidados traslado', 'textarea')}${field('enfermeria.nombre', 'Nombre enfermero/a')}${field('enfermeria.colegiado', 'N colegiado')}</div>`);
        if (p === 'medico') return section('Medico responsable', `<div class="samur-grid">${field('medico.nombre', 'Nombre medico')}${field('medico.colegiado', 'N colegiado')}${field('medico.juez_guardia', 'Comuniquese al juez', 'select', YESNO)}</div>`);
        if (p === 'transferencia') return renderTransferencia();
        return '<div class="samur-empty">Fase no disponible.</div>';
    }

    function renderDocument() {
        const data = state.draft || {};
        const flatten = [];
        function walk(prefix, obj) {
            Object.keys(obj || {}).forEach(k => {
                if (prefix === 'suceso' && ['incident_id', 'direccion', 'tipificacion', 'codigo_valoracion'].includes(k)) return;
                if (prefix === 'resolucion' && ['alerta', 'c2', 'c3', 'c4', 'c6'].includes(k)) return;
                if (prefix === 'resolucion' && k === 'unidad_transferencia' && !isTransferToOtherUnit(pathGet(data, 'resolucion.resultado', ''))) return;
                if (prefix === 'transferencia' && ['recurso_receptor', 'personal_receptor', 'hora'].includes(k) && !isTransferToOtherUnit(pathGet(data, 'transferencia.resultado', ''))) return;
                const value = obj[k];
                if (k === 'tables') return;
                if (value && typeof value === 'object' && !Array.isArray(value)) walk(prefix ? `${prefix} / ${k}` : k, value);
                else flatten.push([prefix ? `${prefix} / ${k}` : k, value]);
            });
        }
        const docValue = value => Array.isArray(value) ? value.join(' | ') : value;
        walk('', data);
        return `<div class="samur-document">
            ${reportHeaderHtml()}
            <h2>Informe asistencial ${esc(reportType())}</h2>
            <p><strong>Informe:</strong> ${esc(pathGet(data, 'suceso.report_no', ''))} | <strong>Unidad:</strong> ${esc(pathGet(data, 'suceso.unidad', ''))} | <strong>Incidente:</strong> ${esc(pathGet(data, 'suceso.incident_id', ''))}</p>
            <table class="samur-table"><tbody>${flatten.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(docValue(v))}</td></tr>`).join('')}</tbody></table>
        </div>`;
    }

    function renderEditor() {
        const lock = isLocked() ? '<div class="samur-lock">INFORME BLOQUEADO: incidente finalizado o informe cerrado. Solo MadridSucede puede autorizar edicion.</div>' : '';
        return `<section class="samur-editor">
            <div class="samur-editor-toolbar">
                ${lock}
                <button class="samur-command" onclick="window.samurPrevPhase()">Anterior</button>
                <button class="samur-command" onclick="window.samurNextPhase()">Siguiente</button>
                <button class="samur-command primary" onclick="window.samurSave()" ${isLocked() ? 'disabled' : ''}>Guardar borrador</button>
                <button class="samur-command danger" onclick="window.samurCloseReport()" ${isLocked() ? 'disabled' : ''}>Cerrar informe</button>
                <button class="samur-command" onclick="window.samurToggleDocument()">${state.documentMode ? 'Editar fases' : 'Vista documento'}</button>
            </div>
            <nav class="samur-phase-tabs">${phases().map(([id, label]) => `<button class="${state.phase === id ? 'active' : ''}" onclick="window.samurSetPhase('${id}')">${esc(label)}</button>`).join('')}</nav>
            <div class="samur-phase-body">${state.draft ? reportHeaderHtml() : ''}${renderPhase()}</div>
        </section>`;
    }

    function renderReports() {
        if (!state.payload.session) {
            return `<div class="samur-login"><div class="samur-panel-title">Informe asistencial</div><div class="samur-empty">Primero envia la operatividad del servicio.</div></div>`;
        }
        if (!state.draft && (state.payload.reports || []).length) window.samurSelectReport(state.payload.reports[0].id, true);
        return `<div class="samur-reports-layout">${renderReportList()}${renderEditor()}</div>`;
    }

    function render() {
        const root = document.getElementById('samur-app');
        if (!root) return;
        root.innerHTML = `
            <header class="samur-header">
                <div class="samur-brand">
                    <img src="${samurAsset('firma_madrid_blanco.png')}" alt="SAMUR" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">
                    <span style="display:none">SAMUR</span>
                </div>
                <div class="samur-header-actions">
                    <button class="${state.view === 'login' ? 'active' : ''}" onclick="window.samurSetView('login')">Login</button>
                    <button class="${state.view === 'reports' ? 'active' : ''}" onclick="window.samurSetView('reports')">Informe Asistencial</button>
                </div>
            </header>
            <main class="samur-main">${state.view === 'login' ? renderLogin() : renderReports()}</main>
        `;
        bindInputs();
    }

    window.samurOpen = function() {
        post('pedirRegistro112', {});
        post('samurRequestData', runtimeContext());
        render();
    };

    window.samurSetView = function(view) {
        state.view = view;
        if (view === 'reports') {
            post('pedirRegistro112', {});
            post('samurRequestData', runtimeContext());
        }
        render();
    };

    window.samurSendLogin = function() {
        const phone = (document.getElementById('samur-login-phone') && document.getElementById('samur-login-phone').value) || '';
        const issi = (document.getElementById('samur-login-issi') && document.getElementById('samur-login-issi').value) || '';
        try {
            if (phone) {
                localStorage.setItem(phoneStorageKey(), phone);
                localStorage.setItem('samur_phone_local', phone);
            }
            if (issi) {
                localStorage.setItem(issiStorageKey(), issi);
                localStorage.setItem('samur_issi_local', issi);
            }
        } catch (e) {}
        const context = runtimeContext();
        if (!context.callsign) {
            if (window.mostrarNotificacion) window.mostrarNotificacion('No hay recurso SAMUR seleccionado.', 'error');
            return;
        }
        state.payload.callsign = context.callsign;
        state.payload.phone = phone;
        state.payload.issi = issi;
        state.payload.session = state.payload.session || {
            callsign: context.callsign,
            phone,
            issi,
            started_at: 'ENVIADO AHORA'
        };
        state.payload.session.issi = issi;
        render();
        post('samurLogin', {
            callsign: context.callsign,
            currentUnit: context.callsign,
            forceCallsign: context.forceCallsign,
            phone,
            issi
        });
    };

    window.samurClave12 = function() {
        const context = runtimeContext();
        try {
            localStorage.removeItem(issiStorageKey());
            localStorage.removeItem('samur_issi_local');
        } catch (e) {}
        state.payload.issi = '';
        state.payload.session = null;
        if (window.mostrarNotificacion) window.mostrarNotificacion('Clave 12 enviada a CISEM.', 'success');
        render();
        post('samurClave12', {
            callsign: context.callsign,
            currentUnit: context.callsign,
            forceCallsign: context.forceCallsign
        }).then(() => post('samurRequestData', runtimeContext()));
    };

    window.samurNewReport = function() {
        const incidents = availableIncidents();
        const selected = document.getElementById('samur-new-incident');
        if (!incidents.length) {
            if (window.mostrarNotificacion) window.mostrarNotificacion('No tienes avisos asignados a este recurso.', 'error');
            return;
        }
        const incident = incidents.find(item => String(item.id) === String(selected && selected.value)) || incidents[0];
        state.currentId = null;
        state.draft = baseReport(incident);
        state.phase = 'suceso';
        state.documentMode = false;
        render();
    };

    window.samurSelectReport = function(id, silent) {
        const row = (state.payload.reports || []).find(r => String(r.id) === String(id));
        if (!row) return;
        state.currentId = row.id;
        state.draft = reportData(row);
        if (!state.draft.suceso) state.draft = baseReport();
        state.draft.suceso.report_no = state.draft.suceso.report_no || row.report_no;
        state.draft.suceso.incident_id = state.draft.suceso.incident_id || row.incident_id || '';
        hydrateDraftFromIncident();
        state.phase = phases()[0][0];
        state.documentMode = false;
        if (!silent) render();
    };

    window.samurSetPhase = function(id) {
        state.phase = id;
        state.documentMode = false;
        render();
    };

    window.samurPrevPhase = function() {
        const ids = phases().map(p => p[0]);
        const index = Math.max(0, ids.indexOf(state.phase) - 1);
        state.phase = ids[index];
        state.documentMode = false;
        render();
    };

    window.samurNextPhase = function() {
        const ids = phases().map(p => p[0]);
        const index = Math.min(ids.length - 1, ids.indexOf(state.phase) + 1);
        state.phase = ids[index];
        state.documentMode = false;
        render();
    };

    window.samurAddTableRow = function(name) {
        const rows = pathGet(state.draft, `tables.${name}`, []);
        const columns = TABLES[name] || [];
        const row = columns.map((column, index) => index === 0 && String(column).toLowerCase() === 'hora' ? currentTimeHHMM() : '');
        rows.push(row);
        pathSet(state.draft, `tables.${name}`, rows);
        render();
    };

    window.samurCloseFloatingModal = closeFloatingModal;

    window.samurOpenCodePicker = function(path) {
        if (!state.draft || isLocked()) return;
        floatingModal('Buscar codigo SAMUR', `
            <input id="samur-code-search" class="samur-code-search" placeholder="Buscar por codigo, texto o categoria..." oninput="window.samurRenderCodeResults('${esc(path)}')">
            <div id="samur-code-results" class="samur-code-results"></div>
        `);
        window.samurRenderCodeResults(path);
        const input = document.getElementById('samur-code-search');
        if (input) input.focus();
    };

    window.samurRenderCodeResults = function(path) {
        const input = document.getElementById('samur-code-search');
        const target = document.getElementById('samur-code-results');
        if (!target) return;
        const query = normalizeText(input ? input.value : '');
        const results = samurCodes().filter(item => {
            if (!query) return true;
            return normalizeText(`${item.code} ${item.label} ${item.category}`).includes(query);
        }).slice(0, 40);
        target.innerHTML = results.length ? results.map(item => `
            <button class="samur-code-result" onclick="window.samurChooseCode('${esc(path)}','${esc(item.code)}')">
                <span>${esc(item.code)}</span>
                <b>${esc(item.label)}</b>
                <small>${esc(item.category || '')}</small>
            </button>
        `).join('') : '<div class="samur-empty">Sin resultados.</div>';
    };

    window.samurChooseCode = function(path, code) {
        const item = samurCodes().find(row => row.code === code);
        if (!item) return;
        pathSet(state.draft, path, `${item.code} - ${item.label}`);
        closeFloatingModal();
        render();
    };

    window.samurOpenPathologyCodePicker = function(path) {
        if (!state.draft || isLocked()) return;
        floatingModal(`Buscar codigo ${reportType()} de cierre/patologia`, `
            <input id="samur-pathology-code-search" class="samur-code-search" placeholder="Buscar por codigo, texto o categoria..." oninput="window.samurRenderPathologyCodeResults('${esc(path)}')">
            <div id="samur-pathology-selected" class="samur-pathology-selected"></div>
            <div id="samur-pathology-code-results" class="samur-code-results"></div>
        `);
        window.samurRenderPathologyCodeResults(path);
        const input = document.getElementById('samur-pathology-code-search');
        if (input) input.focus();
    };

    window.samurRenderPathologyCodeResults = function(path) {
        const input = document.getElementById('samur-pathology-code-search');
        const target = document.getElementById('samur-pathology-code-results');
        const selectedTarget = document.getElementById('samur-pathology-selected');
        if (!target) return;
        const selectedValues = selectedPathologyValues(path);
        const selectedCodes = new Set(selectedValues.map(pathologyCodeFromValue));
        const query = normalizeText(input ? input.value : '');
        const results = samurPathologyCodes().filter(item => {
            if (selectedCodes.has(normalizeText(item.code))) return false;
            if (!query) return true;
            return normalizeText(`${item.code} ${item.label} ${item.category}`).includes(query);
        });
        if (selectedTarget) {
            selectedTarget.innerHTML = selectedValues.length
                ? selectedValues.map(value => `<button type="button" class="samur-pathology-chip" onclick="window.samurRemovePathologyCode('${esc(path)}','${esc(pathologyCodeFromValue(value))}',true)"><span>${esc(value)}</span><b>X</b></button>`).join('')
                : '<div class="samur-empty">Sin codigos seleccionados.</div>';
        }
        target.innerHTML = results.length ? results.map(item => `
            <button class="samur-code-result" onclick="window.samurAddPathologyCode('${esc(path)}','${esc(item.code)}')">
                <span>${esc(item.code)}</span>
                <b>${esc(item.label)}</b>
                <small>${esc(item.category || '')}</small>
            </button>
        `).join('') : '<div class="samur-empty">Sin resultados.</div>';
    };

    window.samurAddPathologyCode = function(path, code) {
        if (!state.draft || isLocked()) return;
        const item = samurPathologyCodes().find(row => normalizeText(row.code) === normalizeText(code));
        if (!item) return;
        const values = selectedPathologyValues(path);
        const selectedCodes = new Set(values.map(pathologyCodeFromValue));
        if (!selectedCodes.has(normalizeText(item.code))) values.push(pathologyValue(item));
        pathSet(state.draft, path, values);
        window.samurRenderPathologyCodeResults(path);
        render();
    };

    window.samurRemovePathologyCode = function(path, code, keepModal) {
        if (!state.draft || isLocked()) return;
        const values = selectedPathologyValues(path).filter(value => pathologyCodeFromValue(value) !== normalizeText(code));
        pathSet(state.draft, path, values);
        if (keepModal) window.samurRenderPathologyCodeResults(path);
        render();
    };

    window.samurOpenPupilPicker = function(tableName, rowIndex, colIndex) {
        if (!state.draft || isLocked()) return;
        floatingModal('Valoracion pupilar', `
            <div class="samur-pupil-mini">
                <div class="samur-mini-label">Diametro</div>
                <div class="samur-mini-options">${['1', '2', '3', '4', '5'].map(v => `<label><input type="radio" name="samur-pupil-size" value="${v}" onchange="window.samurSetPupilPart('${tableName}',${rowIndex},${colIndex},'size','${v}')"> ${v}</label>`).join('')}</div>
                <div class="samur-mini-label">Reactividad</div>
                <div class="samur-mini-options wide">
                    <label><input type="radio" name="samur-pupil-react" value="R" onchange="window.samurSetPupilPart('${tableName}',${rowIndex},${colIndex},'react','R')"> Reactiva</label>
                    <label><input type="radio" name="samur-pupil-react" value="NR" onchange="window.samurSetPupilPart('${tableName}',${rowIndex},${colIndex},'react','NR')"> No reactiva</label>
                    <label><input type="radio" name="samur-pupil-react" value="NV" onchange="window.samurSetPupilPart('${tableName}',${rowIndex},${colIndex},'react','NV')"> No valorable</label>
                </div>
                <button class="samur-command primary" onclick="window.samurApplyPupil('${tableName}',${rowIndex},${colIndex})">ACEPTAR</button>
            </div>
        `);
        const rows = pathGet(state.draft, `tables.${tableName}`, []);
        const current = String((rows[rowIndex] || [])[colIndex] || '');
        window.samurPupilDraft = {
            size: (current.match(/[1-5]/) || [''])[0],
            react: current.indexOf('NR') >= 0 ? 'NR' : (current.indexOf('NV') >= 0 ? 'NV' : (current.indexOf('R') >= 0 ? 'R' : ''))
        };
        const sizeInput = document.querySelector(`input[name="samur-pupil-size"][value="${window.samurPupilDraft.size}"]`);
        const reactInput = document.querySelector(`input[name="samur-pupil-react"][value="${window.samurPupilDraft.react}"]`);
        if (sizeInput) sizeInput.checked = true;
        if (reactInput) reactInput.checked = true;
    };

    window.samurSetPupilPart = function(tableName, rowIndex, colIndex, part, value) {
        window.samurPupilDraft = window.samurPupilDraft || {};
        window.samurPupilDraft[part] = value;
    };

    window.samurApplyPupil = function(tableName, rowIndex, colIndex) {
        const rows = pathGet(state.draft, `tables.${tableName}`, []);
        rows[rowIndex] = rows[rowIndex] || [];
        const draft = window.samurPupilDraft || {};
        rows[rowIndex][colIndex] = `${draft.size || ''}${draft.react ? ' ' + draft.react : ''}`.trim();
        pathSet(state.draft, `tables.${tableName}`, rows);
        closeFloatingModal();
        render();
    };

    window.samurSave = function() {
        if (!state.draft || isLocked()) return;
        const currentResource = state.payload.currentResource || detectedCallsign();
        const callsign = state.payload.callsign || currentResource || '';
        post('samurSaveReport', {
            id: state.currentId,
            callsign,
            currentUnit: callsign,
            forceCallsign: callsign !== currentResource,
            report_no: pathGet(state.draft, 'suceso.report_no', ''),
            incident_id: pathGet(state.draft, 'suceso.incident_id', ''),
            patient_no: pathGet(state.draft, 'suceso.patient_no', ''),
            report: state.draft
        });
    };

    window.samurCloseReport = function() {
        if (!state.draft || isLocked()) return;
        const result = pathGet(state.draft, reportType() === 'SVA' ? 'transferencia.resultado' : 'resolucion.resultado', '');
        if (!pathGet(state.draft, 'suceso.incident_id', '') || !result) {
            if (window.mostrarNotificacion) window.mostrarNotificacion('Falta incidente o resolucion antes de cerrar.', 'error');
            return;
        }
        if (!state.currentId) {
            window.samurSave();
            if (window.mostrarNotificacion) window.mostrarNotificacion('Guarda el borrador primero para cerrar el informe.', 'error');
            return;
        }
        post('samurCloseReport', { id: state.currentId, report: state.draft });
    };

    window.samurToggleDocument = function() {
        state.documentMode = !state.documentMode;
        render();
    };

    window.addEventListener('message', function(event) {
        const data = event.data || {};
        if (data.action === 'samur_data') {
            state.payload = data.payload || {};
            if (!state.payload.callsign) state.payload.callsign = detectedCallsign();
            if (!state.payload.phone) state.payload.phone = rememberedPhone();
            if (state.currentId) {
                const row = (state.payload.reports || []).find(r => String(r.id) === String(state.currentId));
                if (row) state.draft = reportData(row);
            }
            hydrateDraftFromIncident();
            render();
        } else if (data.action === 'samur_saved') {
            if (data.report && data.report.id) state.currentId = data.report.id;
            if (data.report && data.report.report_no && state.draft) pathSet(state.draft, 'suceso.report_no', data.report.report_no);
        } else if (data.action === 'samur_refresh') {
            if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'samur') post('samurRequestData', runtimeContext());
        } else if (data.action === 'samur_assigned_resource') {
            const payload = data.payload || {};
            const callsign = String(payload.callsign || '');
            if (callsign) {
                state.payload.callsign = callsign;
                state.payload.currentResource = callsign;
                state.payload.assignedBy = payload.assignedBy || 'CISEM';
                state.payload.session = state.payload.session || {};
                state.payload.session.callsign = callsign;
                state.payload.session.active = 1;
                if (window.mostrarNotificacion) window.mostrarNotificacion(`CISEM le asigna ${callsign}`, 'success');
                render();
                setTimeout(() => post('samurRequestData', runtimeContext()), 250);
            }
        } else if (data.action === 'sync_units') {
            if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'samur') {
                const detected = detectedCallsign();
                if (detected) state.payload.callsign = detected;
                render();
                setTimeout(() => post('samurRequestData', runtimeContext()), 100);
            }
        } else if (data.action === 'cargar_registro_112' || data.action === 'nuevo_aviso_tas' || data.action === 'actualizar_aviso') {
            if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'samur') {
                hydrateDraftFromIncident();
                render();
            }
        } else if (data.action === 'samur_notice') {
            if (window.mostrarNotificacion) window.mostrarNotificacion(data.message || '', data.kind || 'info');
            const root = document.getElementById('samur-app');
            if (root) {
                const notice = document.createElement('div');
                notice.className = `samur-notice ${esc(data.kind || '')}`;
                notice.textContent = data.message || '';
                root.appendChild(notice);
                setTimeout(() => notice.remove(), 2800);
            }
        }
    });
})();
