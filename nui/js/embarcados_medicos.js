(function() {
    const SUMMA_COLOR = '#0197D1';
    const SAMUR_COLOR = '#E8D656';
    const SUMMA_FINAL_OPTIONS = [
        'TRASLADO PM CON VIDA',
        'EXITUS DURANTE TRASLADO',
        'OTRO RECURSO',
        'RESOLUCION IN SITU',
        'RECHAZA TRASLADO',
        'EXITUS',
        'RECHAZA ASISTENCIA',
        'YA ASISTIDO',
        'YA EVACUADO',
        'SUS MEDIOS',
        'PENDIENTE DE EVOLUCION',
        'ANUL. INTERNA',
        'ANUL. EXTERNA',
        'CANCELACION'
    ];

    const SAMUR_FINAL_OPTIONS = [
        'W.0.0. EXITUS SIN ASISTENCIA',
        'W.0.1. EXITUS CON ASISTENCIA',
        'W.1.0. SUSPENDIDO EN RUTA / OTROS',
        'W.1.1. SUSPENDIDO EN RUTA POR 091',
        'W.1.2. SUSPENDIDO EN RUTA POR 092',
        'W.1.3. SUSPENDIDO EN RUTA POR 112',
        'W.1.4. SUSPENDIDO EN RUTA POR SUMMA',
        'W.1.5. SUSPENDIDO EN RUTA POR 080',
        'W.1.6. SUSPENDIDO EN RUTA TRAS RELLAMADA',
        'W.1.7. SUSPENDIDO EN RUTA POR DEMANDANTE',
        'W.1.8. SUSPENDIDO EN RUTA POR RECURSO MAS CERCANO',
        'W.2.0. SUCESO SIN PACIENTE',
        'W.3.0. NO HAY PACIENTE',
        'W.4.0. NO SUCESO',
        'W.5.0. NO PRECISA ASISTENCIA / NEGATIVO INCIDENTE SANITARIO',
        'W.7.0. SUCESO SIN HERIDOS',
        'W.8.0. PACIENTE RENUNCIA A SER ATENDIDO',
        'W.8.1. PACIENTE RENUNCIA A SER ATENDIDO - AGRESIVO',
        'W.8.2. PACIENTE RENUNCIA A SER ATENDIDO - NIEGA FILIACION',
        'W.10.0. Otros motivos de Clave 0.'
    ];

    const state = {
        open: false,
        service: null,
        callsign: null,
        incidents: [],
        selectedIncidentId: null,
        screen: 'incident',
        guardAvailable: false,
        activeProfiles: [],
        centerDestination: '',
        steIncidentId: '',
        steStatus: '',
        steReportNumber: '',
        guardIncidentIds: new Set(),
        seenGuardIds: new Set(),
        knownGuardIds: new Set(),
        guardAlertedIds: new Set(),
        guardSoundPrimed: false,
        configOpen: false,
        configModels: [],
        currentVehicle: null,
        clockTimer: null,
        refreshTimer: null,
        renderDeferred: false,
        finalOutcome: '',
        editingUntil: 0
    };

    function post(endpoint, payload) {
        return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload || {})
        }).catch(() => null);
    }

    const sounds = {
        guard: null,
        key: null
    };

    function playMedicalSound(kind) {
        try {
            if (!sounds[kind]) {
                const sharedGuardAudio = kind === 'guard'
                    ? document.getElementById('audio-envio-datos-tetra')
                    : null;
                const file = kind === 'key' ? 'clavegemma.mp3' : 'envio_datos_tetra.mp3';
                sounds[kind] = sharedGuardAudio || new Audio(`sounds/${file}`);
                sounds[kind].preload = 'auto';
                sounds[kind].volume = kind === 'guard' ? 0.12 : 0.9;
            }
            sounds[kind].pause();
            sounds[kind].currentTime = 0;
            sounds[kind].play().catch(() => null);
        } catch (error) {}
    }

    function esc(value) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function parseJson(value, fallback) {
        if (value && typeof value === 'object') return value;
        try {
            const parsed = JSON.parse(value || '');
            return parsed && typeof parsed === 'object' ? parsed : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function parseDateTimeValue(value) {
        if (!value) return null;
        if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
        const text = String(value).trim();
        if (!/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}/.test(text)) return null;
        const date = new Date(text.includes('T') ? text : text.replace(' ', 'T'));
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function incidentIsRecent(incident, minutes) {
        const notes = notesOf(incident);
        const candidates = [
            incident && incident.fecha,
            incident && incident.fecha_creacion,
            notes.fecha_creacion,
            notes.createdAt,
            notes.hora
        ];
        const date = candidates.map(parseDateTimeValue).find(Boolean);
        if (!date) return false;
        const age = Date.now() - date.getTime();
        return age >= -60000 && age <= Number(minutes || 30) * 60000;
    }

    function madridTimeText(value) {
        const date = parseDateTimeValue(value);
        if (!date) return null;
        const parts = new Intl.DateTimeFormat('es-ES', {
            timeZone: 'Europe/Madrid',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }).formatToParts(date);
        const byType = {};
        parts.forEach(part => { if (part.type !== 'literal') byType[part.type] = part.value; });
        return `${byType.hour}:${byType.minute}`;
    }

    function parseAgencies(incident) {
        const raw = incident && (incident.agencias || incident.agencia);
        if (Array.isArray(raw)) return raw.map(String);
        if (typeof raw === 'string') {
            const parsed = parseJson(raw, null);
            if (Array.isArray(parsed)) return parsed.map(String);
            return raw.split(',').map(item => item.trim()).filter(Boolean);
        }
        return [];
    }

    function notesOf(incident) {
        return parseJson(incident && (incident.notas || incident.seguimiento), {});
    }

    function incidentDisplayNumber(incident) {
        const notes = notesOf(incident);
        return String(notes.sitrem_number || (incident && incident.id) || 'SIN INCIDENTE');
    }

    function incidentClassification(incident) {
        const notes = notesOf(incident);
        const cause = String(notes.sitrem_cause || '').trim();
        const consultation = String(notes.sitrem_medical_classification || notes.clasificacion_inicial_medico || '').trim();
        if (cause && consultation) return `${cause} / ${consultation}`;
        return cause || consultation || String((incident && incident.tipo) || 'NO TIPIFICADO');
    }

    function incidentPriority(incident) {
        const notes = notesOf(incident);
        return String(notes.sitrem_medical_priority || (incident && incident.prioridad) || notes.prioridad || '-');
    }

    function incidentActivationTime(incident) {
        const notes = notesOf(incident);
        const resourceKeys = notes.claves && notes.claves[state.callsign];
        return String((resourceKeys && resourceKeys.Alarma) || incidentTime(incident));
    }

    function incidentTime(incident) {
        const notes = notesOf(incident);
        const candidates = [
            notes.hora_aviso, notes.hora_entrada, notes.hora,
            incident.hora_aviso, incident.hora_entrada, incident.hora,
            notes.created_at, notes.createdAt, notes.timestamp,
            incident.fecha, incident.created_at, incident.createdAt
        ];

        for (const value of candidates) {
            if (value === undefined || value === null || value === '') continue;
            const text = String(value).trim();
            const direct = text.match(/(?:^|\s)(\d{1,2}):(\d{2})(?::\d{2})?(?:\s|$)/);
            if (direct) return `${direct[1].padStart(2, '0')}:${direct[2]}`;

            if (/^\d{10,13}$/.test(text)) {
                const number = Number(text);
                const date = new Date(number < 100000000000 ? number * 1000 : number);
                const madrid = madridTimeText(date);
                if (madrid) return madrid;
            }

            const madrid = madridTimeText(text);
            if (madrid) return madrid;
        }

        return '--:--';
    }

    function incidentDescription(incident) {
        const notes = notesOf(incident);
        return notes.sitrem_medical_resolution || notes.descripcion || notes.comentarios_op || notes.observaciones || 'Sin descripcion';
    }

    function isFinalized(incident) {
        const notes = notesOf(incident);
        const terminal = value => ['FINALIZ', 'CERRAD', 'ARCHIVAD', 'RESUELT'].some(label => value.includes(label));
        if (state.service !== 'summa') return false;
        return [notes.sitrem_status, notes.sitrem_estado]
            .map(value => String(value || '').toUpperCase())
            .some(terminal);
    }

    function isGuardFinalized(incident) {
        if (isFinalized(incident)) return true;
        const notes = notesOf(incident);
        const terminal = value => ['FINALIZ', 'CERRAD', 'ARCHIVAD', 'RESUELT']
            .some(label => String(value || '').toUpperCase().includes(label));
        if (terminal(notes.tas_status)) return true;
        const agency = agencyForService(state.service);
        const agencyState = (notes.tas_states && notes.tas_states[agency])
            || (notes.states && notes.states[agency]);
        return terminal(agencyState && typeof agencyState === 'object' ? agencyState.estado : agencyState);
    }

    function is112Origin(incident) {
        const notes = notesOf(incident);
        const origin = String(notes.origen || notes.origin || '').toUpperCase();
        return origin !== 'SITREM SUMMA' && !origin.includes('061');
    }

    function agencyForService(service) {
        return service === 'summa' ? 'SUMMA 112' : 'SAMUR-PC';
    }

    function incidentTargetsService(incident, service) {
        const agencies = parseAgencies(incident).map(item => item.toUpperCase());
        if (service === 'summa') {
            return agencies.some(item => item.includes('SUMMA'));
        }
        return agencies.some(item => item.includes('SAMUR'));
    }

    function classificationFromConfiguredCallsign(callsign) {
        const value = String(callsign || '').trim();
        try {
            if (typeof CALLSIGNS !== 'undefined' && CALLSIGNS.ambulance) {
                for (const category of CALLSIGNS.ambulance) {
                    if (!category || !Array.isArray(category.list) || !category.list.includes(value)) continue;
                    const categoryName = String(category.cat || '').toUpperCase();
                    if (categoryName.includes('SUMMA')) return 'summa';
                    if (categoryName.includes('SAMUR')) return 'samur';
                }
            }
        } catch (error) {}
        return null;
    }

    function classifyCallsign(callsign) {
        const configured = classificationFromConfiguredCallsign(callsign);
        if (configured) return configured;

        const value = String(callsign || '').toUpperCase();
        if (/SAMUR|ALFA-8|UPR-|CHARLY|DELTA|LIMA|FENIX|DEPA/.test(value)) return 'samur';
        if (/SUMMA|ALFA|UVI|VIR|UAD|ENF|PSICO|CENTRO COORDINADOR|JEFE|ECO/.test(value)) return 'summa';
        return null;
    }

    function compactMedicalCallsign(value) {
        return String(value || '').toLocaleUpperCase('es-ES').replace(/[^A-Z0-9]/g, '');
    }

    function medicalAssignmentCallsign(value) {
        return String(value && typeof value === 'object'
            ? (value.callsign || value.recurso || '')
            : (value || ''));
    }

    function validSitremAssignments(notes) {
        const assigned = Array.isArray(notes.unidades_asignadas) ? notes.unidades_asignadas : [];
        const assignedCallsigns = new Set(assigned
            .map(item => compactMedicalCallsign(medicalAssignmentCallsign(item)))
            .filter(Boolean));
        const sitremAssigned = Array.isArray(notes.sitrem_resource_assignments)
            ? notes.sitrem_resource_assignments
            : [];
        return sitremAssigned.filter(item => assignedCallsigns.has(
            compactMedicalCallsign(medicalAssignmentCallsign(item))
        ));
    }

    function activeAssignedIncidents() {
        return state.incidents.filter(incident => {
            if (isFinalized(incident)) return false;
            const notes = notesOf(incident);
            const assigned = Array.isArray(notes.unidades_asignadas) ? notes.unidades_asignadas : [];
            const completed = notes.recursos_finalizados || {};
            const wanted = compactMedicalCallsign(state.callsign);
            const internallyAssigned = assigned.some(item =>
                compactMedicalCallsign(medicalAssignmentCallsign(item)) === wanted
            );
            const finalized = Object.entries(completed).some(([callsign, value]) =>
                value === true && compactMedicalCallsign(callsign) === wanted
            );
            const sitremAssigned = validSitremAssignments(notes).some(item =>
                compactMedicalCallsign(medicalAssignmentCallsign(item)) === wanted
            );
            const steAssigned = state.service === 'samur' && state.steIncidentId === String(incident.id);
            return (internallyAssigned || steAssigned) && (state.service !== 'summa' || sitremAssigned) && !finalized;
        });
    }

    function availableGuardIncidents() {
        if (!state.guardAvailable) return [];
        return state.incidents.filter(incident => {
            const explicitGuardIncident = state.guardIncidentIds.has(String(incident && incident.id));
            return !isGuardFinalized(incident)
                && is112Origin(incident)
                && (explicitGuardIncident || incidentIsRecent(incident, 30))
                && incidentTargetsService(incident, state.service);
        });
    }

    function checkGuardSound() {
        if (!state.open) return;
        const available = availableGuardIncidents();
        const currentIds = new Set(available.map(incident => String(incident.id)));

        if (!state.guardSoundPrimed) {
            state.knownGuardIds = currentIds;
            state.guardSoundPrimed = true;
            return;
        }

        const newIncidents = available.filter(incident => !state.knownGuardIds.has(String(incident.id)));
        state.knownGuardIds = currentIds;
        const shouldSound = newIncidents.some(incident => !state.guardAlertedIds.has(String(incident.id)));
        newIncidents.forEach(incident => state.guardAlertedIds.add(String(incident.id)));
        if (shouldSound) playMedicalSound('guard');
    }

    function selectedIncident() {
        const active = activeAssignedIncidents();
        let incident = active.find(item => String(item.id) === String(state.selectedIncidentId));
        if (!incident && active.length) {
            incident = active[0];
            state.selectedIncidentId = incident.id;
        }
        return incident || null;
    }

    function ensureOverlay() {
        let overlay = document.getElementById('medical-vehicle-overlay');
        if (overlay) return overlay;

        overlay = document.createElement('div');
        overlay.id = 'medical-vehicle-overlay';
        overlay.className = 'medical-vehicle-overlay medical-hidden';
        overlay.innerHTML = '<div id="medical-terminal" class="medical-terminal"></div>';
        document.body.appendChild(overlay);
        return overlay;
    }

    function hideUnderlyingTablets(hidden) {
        ['tablet-container', 'tabsum-root'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.classList.toggle('medical-terminal-background-hidden', hidden);
        });
    }

    function notify(message, type) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(message, type || 'info');
        }
    }

    function ensureConfigOverlay() {
        let overlay = document.getElementById('medical-config-overlay');
        if (overlay) return overlay;

        overlay = document.createElement('div');
        overlay.id = 'medical-config-overlay';
        overlay.className = 'medical-config-overlay medical-hidden';
        overlay.innerHTML = '<div id="medical-config-window" class="medical-config-window"></div>';
        document.body.appendChild(overlay);
        return overlay;
    }

    function renderConfig() {
        if (!state.configOpen) return;
        const overlay = ensureConfigOverlay();
        overlay.classList.remove('medical-hidden');
        const box = document.getElementById('medical-config-window');
        if (!box) return;

        const current = state.currentVehicle;
        const currentAdded = current && state.configModels.some(item => String(item.modelHash) === String(current.modelHash));
        box.innerHTML = `
            <div class="medical-config-title">
                <span>CONFIGURACION TERMINALES EMBARCADOS</span>
                <button onclick="window.medicalVehicleConfigClose()" title="Cerrar">X</button>
            </div>
            <div class="medical-config-current">
                <div>
                    <b>Hash del vehiculo actual</b>
                    <span>${current ? `${esc(current.modelHash)} (${esc(current.modelName)})` : 'NO ESTAS DENTRO DE UN VEHICULO'}</span>
                </div>
                <button ${current && !currentAdded ? '' : 'disabled'} onclick="window.medicalVehicleConfigAddCurrent()">
                    ${currentAdded ? 'YA CONFIGURADO' : 'ANADIR HASH ACTUAL'}
                </button>
            </div>
            <div class="medical-config-current">
                <div>
                    <b>Anadir por hash/modelo</b>
                    <span>Introduce un hash numerico o un nombre de modelo GTA, por ejemplo ambulance.</span>
                </div>
                <input id="medical-config-hash-input" placeholder="hash o modelo" style="height:28px;border:1px solid #111;padding:0 6px;font:700 11px Arial;width:145px">
                <button onclick="window.medicalVehicleConfigAddHash()">ANADIR HASH</button>
            </div>
            <div class="medical-config-table-wrap">
                <table class="medical-config-table">
                    <thead><tr>
                        <th>Modelo</th>
                        <th>Nombre GTA</th>
                        <th>Hash</th>
                        <th>Anadido por</th>
                        <th>Fecha</th>
                        <th>Accion</th>
                    </tr></thead>
                    <tbody>
                        ${state.configModels.length ? state.configModels.map(item => `<tr>
                            <td>${esc(item.label)}</td>
                            <td>${esc(item.modelName)}</td>
                            <td>${esc(item.modelHash)}</td>
                            <td>${esc(item.addedBy || '-')}</td>
                            <td>${esc(item.addedAt || '-')}</td>
                            <td><button onclick="window.medicalVehicleConfigRemove('${esc(item.modelHash)}')">QUITAR</button></td>
                        </tr>`).join('') : '<tr><td colspan="6" class="medical-config-empty">NO HAY VEHICULOS CONFIGURADOS</td></tr>'}
                    </tbody>
                </table>
            </div>
            <div class="medical-config-foot">
                La tecla G solo abrira el embarcado en los modelos que aparezcan en esta lista.
            </div>`;
    }

    function startTimers() {
        stopTimers();
        updateClock();
        state.clockTimer = setInterval(updateClock, 30000);
        state.refreshTimer = setInterval(requestData, 5000);
    }

    function stopTimers() {
        if (state.clockTimer) clearInterval(state.clockTimer);
        if (state.refreshTimer) clearInterval(state.refreshTimer);
        state.clockTimer = null;
        state.refreshTimer = null;
    }

    function updateClock() {
        const clock = document.getElementById('medical-clock');
        if (!clock) return;
        clock.textContent = new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Madrid'
        });
    }

    function requestData() {
        if (!state.open || !state.callsign || !state.service) return;
        post('medicalVehicleRequestData', {
            callsign: state.callsign,
            service: state.service
        });
    }

    function isMedicalEditingNow() {
        const active = document.activeElement;
        return Date.now() < Number(state.editingUntil || 0)
            || active && active.closest && active.closest('#medical-vehicle-overlay')
            && (active.matches('input, textarea, select') || active.isContentEditable);
    }

    function renderWhenIdle() {
        if (isMedicalEditingNow()) {
            state.renderDeferred = true;
            return;
        }
        state.renderDeferred = false;
        render();
    }

    document.addEventListener('focusout', function(event) {
        if (!event.target || !event.target.closest || !event.target.closest('#medical-vehicle-overlay')) return;
        state.editingUntil = Date.now() + 250;
        setTimeout(function() {
            if (state.renderDeferred && !isMedicalEditingNow()) renderWhenIdle();
        }, 300);
    }, true);

    document.addEventListener('focusin', function(event) {
        if (!event.target || !event.target.closest || !event.target.closest('#medical-vehicle-overlay')) return;
        if (!(event.target.matches('input, textarea, select') || event.target.isContentEditable)) return;
        state.editingUntil = Date.now() + 60000;
    }, true);

    document.addEventListener('input', function(event) {
        if (!event.target || !event.target.closest || !event.target.closest('#medical-vehicle-overlay')) return;
        state.editingUntil = Date.now() + 60000;
    }, true);

    function openTerminal(openData) {
        const callsign = openData && openData.callsign
            ? String(openData.callsign)
            : (typeof myCurrentUnit !== 'undefined' ? myCurrentUnit : null);
        if (!callsign) {
            notify('Debes estar conectado a un recurso en el Gestor de recursos.', 'error');
            post('medicalVehicleClose', {});
            return;
        }

        const service = openData && (openData.service === 'summa' || openData.service === 'samur')
            ? openData.service
            : classifyCallsign(callsign);
        if (!service) {
            notify('El recurso actual no pertenece a SUMMA 112 ni SAMUR-PC.', 'error');
            post('medicalVehicleClose', {});
            return;
        }

        state.open = true;
        state.callsign = callsign;
        state.service = service;
        state.screen = 'incident';
        state.selectedIncidentId = null;
        state.steIncidentId = state.steReportNumber = state.steStatus = '';
        state.centerDestination = '';
        state.knownGuardIds = new Set();
        state.guardSoundPrimed = false;

        const overlay = ensureOverlay();
        overlay.classList.remove('medical-hidden');
        hideUnderlyingTablets(true);
        render();
        startTimers();
        requestData();
    }

    function closeTerminal() {
        state.open = false;
        stopTimers();
        const overlay = document.getElementById('medical-vehicle-overlay');
        if (overlay) overlay.classList.add('medical-hidden');
        hideUnderlyingTablets(false);
        document.body.classList.add('hidden');
        document.body.style.display = '';
        post('medicalVehicleClose', {});
    }

    function renderShell(content) {
        const terminal = document.getElementById('medical-terminal');
        if (!terminal) return;

        const isSumma = state.service === 'summa';
        const color = isSumma ? SUMMA_COLOR : SAMUR_COLOR;
        const logo = isSumma ? 'img/embarcados/summa.png' : 'img/embarcados/samur.png';
        const title = isSumma ? 'Terminal embarcado SUMMA 112' : 'Terminal embarcado SAMUR-PC';
        const available = availableGuardIncidents();
        const unseen = available.some(incident => !state.seenGuardIds.has(String(incident.id)));
        const guardBlockedTitle = state.guardAvailable
            ? 'Avisos 112 abiertos'
            : `Bloqueado por sesion TAS${state.activeProfiles.length ? `: ${state.activeProfiles.join(', ')}` : ''}`;

        terminal.className = `medical-terminal medical-${state.service}`;
        terminal.style.setProperty('--medical-primary', color);
        terminal.innerHTML = `
            <aside class="medical-sidebar">
                <div class="medical-logo-box"><img src="${logo}" alt="${esc(title)}"></div>
                <div class="medical-callsign">${esc(state.callsign)}</div>
                <button class="medical-side-button ${state.screen !== 'guard' ? 'active' : ''}" onclick="window.medicalVehicleShowIncident()">
                    <i class="fa-solid fa-triangle-exclamation"></i><span>Incidente</span>
                </button>
                <button class="medical-side-button ${state.screen === 'guard' ? 'active' : ''} ${unseen ? 'medical-alerting' : ''}"
                    ${state.guardAvailable ? '' : 'disabled'}
                    title="${esc(guardBlockedTitle)}" onclick="window.medicalVehicleShowGuard()">
                    <i class="fa-solid fa-bell"></i><span>Avisos Guardia</span>
                </button>
                <button class="medical-close-button" onclick="window.medicalVehicleClose()">CERRAR TERMINAL</button>
            </aside>
            <main class="medical-main">
                <header class="medical-topbar">
                    <h2>${esc(title)}</h2>
                    <span id="medical-clock" class="medical-clock"></span>
                </header>
                <section class="medical-screen">${content}</section>
            </main>`;
        updateClock();
    }

    function incidentSelector(active, incident) {
        if (!active.length) return '';
        return `<select class="medical-incident-select" onchange="window.medicalVehicleSelectIncident(this.value)">
            ${active.map(item => `<option value="${esc(item.id)}" ${incident && String(item.id) === String(incident.id) ? 'selected' : ''}>INCIDENTE ${esc(incidentDisplayNumber(item))}</option>`).join('')}
        </select>`;
    }

    function incidentTable(incident) {
        if (!incident) return '<div class="medical-empty">NO HAY INCIDENTES ASIGNADOS A ESTE RECURSO</div>';
        const notes = notesOf(incident);
        return `<div class="medical-incident-body">
            <table class="medical-info-table">
                <tr><th>Direccion</th><td>${esc(incident.ubicacion || 'SIN UBICACION')}</td></tr>
                <tr><th>Tipificacion</th><td>${esc(incidentClassification(incident))}</td></tr>
                <tr><th>Descripcion</th><td>${esc(incidentDescription(incident))}</td></tr>
                <tr><th>Prioridad</th><td>${esc(incidentPriority(incident))}</td></tr>
                <tr><th>Hora activacion</th><td>${esc(incidentActivationTime(incident))}</td></tr>
            </table>
        </div>`;
    }

    function keyMarked(incident, key) {
        if (!incident) return false;
        const notes = notesOf(incident);
        return Boolean(notes.claves && notes.claves[state.callsign] && notes.claves[state.callsign][key]);
    }

    function renderSummaIncident() {
        const active = activeAssignedIncidents();
        const incident = selectedIncident();
        const number = incidentDisplayNumber(incident);
        const actions = [
            ['C2', 'MOVILIZACION'],
            ['C3', 'INTERVENCION'],
            ['C4', 'SALIDA LUGAR'],
            ['C5', 'TRANSFERENCIA']
        ];

        renderShell(`
            <div class="medical-incident-heading">
                <div class="medical-incident-number">N INCIDENTE: ${esc(number)}</div>
                ${incidentSelector(active, incident)}
            </div>
            ${incidentTable(incident)}
            <footer class="medical-actionbar">
                ${actions.map(([key, label]) => `<button class="medical-action-button ${keyMarked(incident, key) ? 'marked' : ''}"
                    ${incident ? `onclick="window.medicalVehicleSendKey('${key}')"` : 'disabled'}>${label}</button>`).join('')}
                <button class="medical-action-button final" ${incident ? 'onclick="window.medicalVehicleShowFinalization()"' : 'disabled'}>FINALIZACION</button>
            </footer>`);
    }

    function renderSamurIncident() {
        const active = activeAssignedIncidents();
        const incident = selectedIncident();
        const number = incidentDisplayNumber(incident);
        const notes = incident ? notesOf(incident) : {};
        let currentStatus = state.steStatus || notes.estados_recursos?.[state.callsign] || 'GUARDIA';
        currentStatus = String(currentStatus || 'GUARDIA').toUpperCase();
        if (currentStatus === 'SALIDA DE LUGAR') currentStatus = 'SALIDA LUGAR';
        if (currentStatus === 'EN HOSPITAL') currentStatus = 'HOSPITAL';
        const samurStatuses = ['NO GUARDIA', 'GUARDIA', 'MOVILIZACION', 'EN LUGAR', 'SALIDA LUGAR', 'HOSPITAL'];

        renderShell(`
            <div class="medical-incident-heading">
                <div class="medical-incident-number">N INCIDENTE: ${esc(number)}</div>
                ${state.steReportNumber && String(incident?.id) === state.steIncidentId ? `<span class="medical-incident-number">N.º INFORME ${esc(state.steReportNumber)}</span>` : ''}
                ${incidentSelector(active, incident)}
            </div>
            <div class="medical-samur-controls">
                <label for="medical-samur-status">Estado operativo</label>
                <select id="medical-samur-status" onchange="window.medicalVehicleSamurStatus(this.value)">
                    ${samurStatuses.includes(currentStatus) ? '' : `<option value="" selected disabled>${esc(currentStatus)}</option>`}
                    ${samurStatuses.map(status =>
                        `<option value="${status}" ${status === currentStatus ? 'selected' : ''}>${status}</option>`
                    ).join('')}
                </select>
                <label>Centro destino</label>
                <div class="medical-destination">${esc(state.centerDestination || 'SIN CENTRO DESTINO ASIGNADO')}</div>
            </div>
            ${incidentTable(incident)}
            <footer class="medical-actionbar">
                <button class="medical-action-button final" ${incident ? 'onclick="window.medicalVehicleShowFinalization()"' : 'disabled'}>FINALIZACION</button>
            </footer>`);
    }

    function renderFinalization() {
        const incident = selectedIncident();
        if (!incident) {
            state.screen = 'incident';
            render();
            return;
        }
        const options = state.service === 'summa' ? SUMMA_FINAL_OPTIONS : SAMUR_FINAL_OPTIONS;
        if (!state.finalOutcome || !options.includes(state.finalOutcome)) state.finalOutcome = options[0] || '';

        if (state.service === 'samur') {
            renderShell(`
                <div class="medical-final-screen">
                    <button class="medical-back-button" onclick="window.medicalVehicleShowIncident()">VOLVER AL INCIDENTE</button>
                    <div class="medical-incident-heading">
                        <div class="medical-incident-number">FINALIZACION: ${esc(incidentDisplayNumber(incident))}</div>
                    </div>
                    <div class="medical-final-picker">
                        <label for="medical-samur-final-select">Motivo de finalizacion</label>
                        <select id="medical-samur-final-select" onchange="window.medicalVehicleRememberFinal(this.value)">
                            ${options.map(option => `<option value="${esc(option)}" ${option === state.finalOutcome ? 'selected' : ''}>${esc(option)}</option>`).join('')}
                        </select>
                        <button class="medical-final-confirm" onclick="window.medicalVehicleFinalizeSelected()">CONFIRMAR FINALIZACION</button>
                    </div>
                </div>
            `);
            return;
        }

        renderShell(`
            <div class="medical-final-screen">
                <button class="medical-back-button" onclick="window.medicalVehicleShowIncident()">VOLVER AL INCIDENTE</button>
                <div class="medical-incident-heading">
                    <div class="medical-incident-number">FINALIZACION: ${esc(incidentDisplayNumber(incident))}</div>
                </div>
                <div class="medical-final-grid">
                    ${options.map(option => `<button class="medical-final-option" onclick="window.medicalVehicleFinalize('${esc(option)}')">${esc(option)}</button>`).join('')}
                </div>
            </div>
        `);
    }

    function renderGuard() {
        if (!state.guardAvailable) {
            renderShell(`<div class="medical-empty">AVISOS GUARDIA BLOQUEADOS POR SESION TAS ACTIVA</div>`);
            return;
        }
        const available = availableGuardIncidents();
        available.forEach(incident => state.seenGuardIds.add(String(incident.id)));

        renderShell(`
            <div class="medical-guard-header">
                <h3>Avisos 112 Guardia</h3>
                <span class="medical-guard-status">${available.length} DISPONIBLES</span>
            </div>
            <div class="medical-guard-list">
                <table class="medical-guard-table">
                    <thead><tr>
                        <th style="width:130px">N Incidente</th>
                        <th style="width:65px">Hora</th>
                        <th>Direccion</th>
                        <th style="width:150px">Tipificacion</th>
                        <th>Descripcion</th>
                        <th style="width:60px">P</th>
                        <th style="width:80px">Decision</th>
                    </tr></thead>
                    <tbody>
                        ${available.length ? available.map(incident => `<tr>
                            <td>${esc(incidentDisplayNumber(incident))}</td>
                            <td>${esc(incidentTime(incident))}</td>
                            <td title="${esc(incident.ubicacion)}">${esc(incident.ubicacion || 'SIN UBICACION')}</td>
                            <td title="${esc(incidentClassification(incident))}">${esc(incidentClassification(incident))}</td>
                            <td title="${esc(incidentDescription(incident))}">${esc(incidentDescription(incident))}</td>
                            <td>${esc(incidentPriority(incident))}</td>
                            <td><div class="medical-guard-actions">
                                <button class="medical-guard-accept" title="Aceptar aviso" onclick="window.medicalVehicleGuardDecision('${esc(incident.id)}','accept')"><i class="fa-solid fa-check"></i></button>
                                <button class="medical-guard-reject" title="No enviar recurso" onclick="window.medicalVehicleGuardDecision('${esc(incident.id)}','reject')"><i class="fa-solid fa-xmark"></i></button>
                            </div></td>
                        </tr>`).join('') : '<tr><td colspan="7" class="medical-empty">NO HAY AVISOS DISPONIBLES</td></tr>'}
                    </tbody>
                </table>
            </div>`);
    }

    function render() {
        if (!state.open) return;
        if (state.screen === 'guard') return renderGuard();
        if (state.screen === 'finalization') return renderFinalization();
        if (state.service === 'samur') return renderSamurIncident();
        renderSummaIncident();
    }

    function mergeIncidents(incoming) {
        if (!Array.isArray(incoming)) return;
        const byId = new Map(state.incidents.map(item => [String(item.id), item]));
        incoming.forEach(item => {
            if (!item || item.id === undefined || item.id === null) return;
            const id = String(item.id);
            byId.set(id, { ...(byId.get(id) || {}), ...item });
        });
        state.incidents = [...byId.values()].sort((a, b) => String(b.fecha || b.id).localeCompare(String(a.fecha || a.id)));
    }

    function upsertIncident(incident) {
        if (!incident) return;
        mergeIncidents([incident]);
    }

    window.medicalVehicleClose = closeTerminal;

    window.medicalVehicleConfigClose = function() {
        state.configOpen = false;
        const overlay = document.getElementById('medical-config-overlay');
        if (overlay) overlay.classList.add('medical-hidden');
        hideUnderlyingTablets(false);
        document.body.classList.add('hidden');
        document.body.style.display = '';
        post('medicalVehicleConfigClose', {});
    };

    window.medicalVehicleConfigAddCurrent = function() {
        if (!state.currentVehicle) return;
        post('medicalVehicleConfigAdd', state.currentVehicle);
    };

    window.medicalVehicleConfigAddHash = function() {
        const input = document.getElementById('medical-config-hash-input');
        const raw = input ? String(input.value || '').trim() : '';
        if (!raw) return;
        post('medicalVehicleConfigAdd', { modelHash: raw, modelName: raw, label: raw });
    };

    window.medicalVehicleConfigRemove = function(modelHash) {
        post('medicalVehicleConfigRemove', { modelHash });
    };

    window.medicalVehicleShowIncident = function() {
        state.screen = 'incident';
        render();
    };

    window.medicalVehicleShowGuard = function() {
        if (!state.guardAvailable) {
            const profiles = state.activeProfiles.length ? ` (${state.activeProfiles.join(', ')})` : '';
            notify(`Avisos Guardia bloqueados mientras haya una sesion TAS activa${profiles}.`, 'error');
            return;
        }
        state.screen = 'guard';
        requestData();
        render();
    };

    window.medicalVehicleShowFinalization = function() {
        if (!selectedIncident()) return;
        state.screen = 'finalization';
        state.finalOutcome = '';
        render();
    };

    window.medicalVehicleRememberFinal = function(outcome) {
        state.finalOutcome = String(outcome || '');
    };

    window.medicalVehicleSelectIncident = function(id) {
        state.selectedIncidentId = id;
        render();
    };

    window.medicalVehicleSendKey = function(key) {
        const incident = selectedIncident();
        if (!incident) return;
        if (state.service === 'summa') playMedicalSound('key');
        post('medicalVehicleAction', {
            action: 'key',
            key,
            incidentId: incident.id,
            callsign: state.callsign,
            service: state.service
        });
    };

    window.medicalVehicleSamurStatus = function(status) {
        const incident = selectedIncident();
        post('medicalVehicleAction', {
            action: 'samur_status',
            status,
            incidentId: incident && incident.id,
            callsign: state.callsign,
            service: state.service
        });
    };

    window.medicalVehicleFinalize = function(outcome) {
        const incident = selectedIncident();
        if (!incident) return;
        post('medicalVehicleAction', {
            action: 'finalize',
            outcome,
            incidentId: incident.id,
            callsign: state.callsign,
            service: state.service
        });
        state.screen = 'incident';
    };

    window.medicalVehicleFinalizeSelected = function() {
        const select = document.getElementById('medical-samur-final-select');
        const outcome = select ? String(select.value || '') : String(state.finalOutcome || '');
        state.finalOutcome = outcome;
        if (!outcome) return;
        window.medicalVehicleFinalize(outcome);
    };

    window.medicalVehicleGuardDecision = function(incidentId, decision) {
        if (!state.guardAvailable) {
            notify('Avisos Guardia bloqueados mientras haya una sesion TAS activa.', 'error');
            return;
        }
        post('medicalVehicleGuardResponse', {
            incidentId,
            decision,
            callsign: state.callsign,
            service: state.service
        });
    };

    document.addEventListener('keydown', function(event) {
        if (state.open && (event.key === 'Escape' || event.key === 'Esc')) closeTerminal();
    });

    window.addEventListener('message', function(event) {
        const data = event.data || {};

        if (data.action === 'open_medical_vehicle_terminal') {
            document.body.classList.remove('hidden');
            document.body.style.display = 'flex';
            openTerminal(data);
            return;
        }

        if (data.action === 'medical_vehicle_config_open') {
            state.configOpen = true;
            state.currentVehicle = data.currentVehicle || null;
            document.body.classList.remove('hidden');
            document.body.style.display = 'flex';
            hideUnderlyingTablets(true);
            renderConfig();
            post('medicalVehicleConfigRequest', {});
            return;
        }

        if (data.action === 'force_close_mdt') {
            state.open = false;
            state.configOpen = false;
            stopTimers();
            const configOverlay = document.getElementById('medical-config-overlay');
            if (configOverlay) configOverlay.classList.add('medical-hidden');
            const medicalOverlay = document.getElementById('medical-vehicle-overlay');
            if (medicalOverlay) medicalOverlay.classList.add('medical-hidden');
            hideUnderlyingTablets(false);
            document.body.classList.add('hidden');
            document.body.style.display = '';
            return;
        }

        if (data.action === 'medical_vehicle_config_data') {
            state.configModels = Array.isArray(data.models) ? data.models : [];
            renderConfig();
            return;
        }

        if (data.action === 'medical_vehicle_guard_alert') {
            const payload = data.payload || {};
            const incident = payload.incident || null;
            if (payload.callsign) state.callsign = String(payload.callsign);
            if (payload.service === 'summa' || payload.service === 'samur') state.service = payload.service;
            state.guardAvailable = true;
            if (incident) {
                upsertIncident(incident);
                const incidentId = String(incident.id || '');
                if (incidentId) state.guardIncidentIds.add(incidentId);
                if (incidentId && !state.guardAlertedIds.has(incidentId)) {
                    state.guardAlertedIds.add(incidentId);
                    state.knownGuardIds.add(incidentId);
                    playMedicalSound('guard');
                }
            }
            if (state.open) renderWhenIdle();
            return;
        }

        if (data.action === 'medical_vehicle_data') {
            const payload = data.payload || {};
            if (state.open && (payload.callsign !== state.callsign || payload.service !== state.service)) return;
            state.incidents = [];
            const guardIncidents = Array.isArray(payload.guardIncidents) ? payload.guardIncidents : [];
            mergeIncidents(payload.incidents || []);
            mergeIncidents(guardIncidents);
            state.guardIncidentIds = new Set(guardIncidents
                .filter(incident => incident && incident.id !== undefined && incident.id !== null)
                .map(incident => String(incident.id)));
            state.guardAvailable = payload.guardAvailable === true;
            state.activeProfiles = payload.activeProfiles || [];
            state.centerDestination = payload.centerDestination || '';
            state.steIncidentId = String(payload.steIncidentId || '');
            state.steStatus = payload.steStatus || '';
            state.steReportNumber = payload.steReportNumber || '';
            if (!state.guardAvailable && state.screen === 'guard') state.screen = 'incident';
            checkGuardSound();
            renderWhenIdle();
            return;
        }

        if (data.action === 'medical_vehicle_denied') {
            notify(data.message || 'Operacion no permitida.', 'error');
            requestData();
            return;
        }

        if (data.action === 'nuevo_aviso_tas' || data.action === 'actualizar_aviso') {
            upsertIncident(data.aviso);
            if (state.open) {
                checkGuardSound();
                renderWhenIdle();
            }
            return;
        }

        if (data.action === 'cargar_registro_112') {
            mergeIncidents(data.datos || []);
            if (state.open) {
                checkGuardSound();
                renderWhenIdle();
            }
            return;
        }

        if (data.action === 'aviso_eliminado') {
            state.incidents = state.incidents.filter(item => String(item.id) !== String(data.id));
            state.guardIncidentIds.delete(String(data.id));
            if (state.open) renderWhenIdle();
            return;
        }

        if (data.action === 'sitrem_summa_incident_closed') {
            if (state.service && state.service !== 'summa') return;
            const closed = data.incident || {};
            const sourceId = String(closed.sourceId || closed.id || '');
            const displayId = String(closed.id || '');
            state.incidents = state.incidents.filter(item => {
                const notes = notesOf(item);
                return String(item.id) !== sourceId
                    && String(item.id) !== displayId
                    && String(notes.sitrem_number || '') !== displayId;
            });
            if (state.open) renderWhenIdle();
            return;
        }

        if (data.action === 'sync_units' && state.open) {
            const current = typeof myCurrentUnit !== 'undefined' ? myCurrentUnit : state.callsign;
            if (current && current !== state.callsign) {
                state.callsign = current;
                state.service = classifyCallsign(current) || state.service;
                state.selectedIncidentId = null;
                requestData();
            }
        }
    });
})();
