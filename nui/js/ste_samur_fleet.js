(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const panel = byId('ste-fleet-panel');
    if (!panel) return;

    const inbox = byId('ste-fleet-inbox');
    const antenna = panel.querySelector('[data-ste-tetra-antenna]');
    const nearControl = panel.querySelector('[data-ste-filter="near"]');
    const routeControl = panel.querySelector('[data-ste-filter="route"]');
    const shortcutDialog = byId('ste-fleet-shortcut-dialog');
    const shortcutNoteForm = byId('ste-fleet-shortcut-note-form');
    const shortcutClose = byId('ste-fleet-shortcut-close');
    const tetraDialog = byId('ste-fleet-tetra-dialog');
    const tetraForm = byId('ste-fleet-tetra-form');
    const tetraUnit = tetraForm.elements.resourceId;
    const tetraIssi = tetraForm.elements.issi;
    const tetraMessage = tetraForm.elements.message;
    const tetraSend = byId('ste-fleet-tetra-send');
    const tetraResend = byId('ste-fleet-tetra-resend');
    const tetraClose = byId('ste-fleet-tetra-close');
    const trashDrop = panel.querySelector('[data-ste-trash-drop]');
    const recoverButton = panel.querySelector('[data-ste-command="recover"]');
    const trashDialog = byId('ste-fleet-trash-dialog');
    const trashForm = byId('ste-fleet-trash-form');
    const trashRows = byId('ste-fleet-trash-rows');
    const trashAccept = byId('ste-fleet-trash-accept');
    const trashClose = byId('ste-fleet-trash-close');
    const trashMore = byId('ste-fleet-trash-more');
    const editButton = panel.querySelector('[data-ste-command="edit"]');
    const grid = byId('ste-fleet-resources');
    const inboxScroll = byId('ste-fleet-inbox-scroll');
    const gridScroll = byId('ste-fleet-grid-scroll');
    const headerScroll = byId('ste-fleet-header-scroll');
    const zonePanel = byId('ste-operational-zones');
    const rdrpDialog = byId('ste-fleet-rdrp-dialog');
    const rdrpForm = byId('ste-fleet-rdrp-form');
    const rdrpNumber = rdrpForm.elements.resourceId;
    const rdrpZone = rdrpForm.elements.zoneId;
    const rdrpFeedback = byId('ste-fleet-rdrp-feedback');
    const rdrpSubmit = rdrpForm.querySelector('button[type="submit"]');
    const imvZones = byId('ste-fleet-imv-zones');
    const search = byId('ste-fleet-search');
    const baseSelect = byId('ste-fleet-base');
    const baseDialog = byId('ste-fleet-base-dialog');
    const baseOptions = byId('ste-fleet-base-options');
    const stageBack = byId('ste-fleet-stage-back');
    const callerEdit = byId('ste-fleet-caller-edit');
    const callerForm = byId('ste-fleet-caller-form');
    const callerInput = callerForm.elements.caller;
    const callerSubmit = callerForm.querySelector('button[type="submit"]');
    const callerClose = byId('ste-fleet-caller-close');
    const dialog = byId('ste-fleet-detail');
    const incidentForm = byId('ste-fleet-incident-form');
    const codeEdit = byId('ste-fleet-code-edit');
    const codeLabel = byId('ste-fleet-code-label');
    const observation = byId('ste-fleet-comment');
    const saveIncident = byId('ste-fleet-save-incident');
    const assignmentBar = byId('ste-fleet-assignment');
    const imvControl = panel.querySelector('[data-ste-command="imv"]');
    const imvDialog = byId('ste-fleet-imv-dialog');
    const imvForm = byId('ste-fleet-imv-form');
    const imvSubmit = imvForm.querySelector('button[type="submit"]');
    const imvFeedback = byId('ste-fleet-imv-feedback');
    const imvRoster = byId('ste-fleet-imv-patients');
    const assignmentConfirm = assignmentBar.querySelector('[data-ste-command="confirm-assignment"]');
    const assignmentVoice = assignmentBar.querySelector('[data-ste-command="confirm-assignment-voice"]');
    const assignmentCancel = assignmentBar.querySelector('[data-ste-command="cancel-pending-assignment"]');

    const filters = new Set();
    let session = null;
    let request = null;
    let incidents = [];
    let resources = [];
    let deploymentBases = [];
    const dutyBaseChoices = new Map();
    let activeImvs = [];
    let imvTarget = null;
    let imvFocusId = '';
    let savingImv = false;
    let imvRosterId = '';
    let incidentId = '';
    let resourceId = '';
    let loading = false;
    let assigning = false;
    let baseTarget = null;
    let savingCaller = false;
    let assignmentIncidentId = '';
    let assignmentResourceId = '';
    let version = 0;
    let queued = false;
    let detailVersion = 0;
    let detailIncident = null;
    let savingIncident = false;
    let choosingIncident = false;
    let operationalView = false;
    let operationalData = null;
    let rdrpBusy = false;
    let operationalError = '';
    let tetraIncidentId = '';
    let incidentDrag = null;
    let fleetPointer = null;
    let shortcutDrop = null;
    let ignoreDragClick = false;
    let noteTarget = null;
    let savingNote = false;
    let dragRenderPending = false;
    let trashBusy = false;
    let trashVersion = 0;
    let trashCursor = '';
    let trashIncidents = [];
    const trashSelected = new Set();
    const trashBatchLimit = 100;
    let tetraSending = false;
    const tetraByteLimit = 500;
    const encoder = new TextEncoder();

    const collator = new Intl.Collator('es-ES', { numeric: true, sensitivity: 'base' });
    const hospitalCatalog = window.MdtMadridSteSamurDestinations;
    const hospitalDestinations = hospitalCatalog.public.slice();
    const km = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
    const collection = rows => Array.isArray(rows) ? rows : [];
    const key = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
    const text = value => String(value ?? '');
    const imvForIncident = id => activeImvs.find(imv => imv.incident.id === id);
    const selectedIncident = () => incidents.find(incident => incident.id === incidentId);
    const selectedResource = () => resources.find(resource => resource.id === resourceId);
    const isVisible = () => session && !panel.hidden && !panel.closest('#tab-ste-samur').classList.contains('hidden');

    function normalizedHospital(value) {
        return key(value).replace(/[^A-Z0-9]+/g, ' ').trim();
    }

    function hospitalDestination(value) {
        const label = normalizedHospital(value);
        if (!label) return null;
        const name = label.replace(/^(?:(?:HOSPITAL|HOSP|H|U|GENERAL|UNIVERSITARIO) )+(?:DE )?/, '');
        const publicHospital = hospitalDestinations.find(hospital =>
            label === hospital.station || label === hospital.code || label.startsWith(hospital.code + ' ')
            || [normalizedHospital(hospital.name), ...hospital.aliases].includes(name)
        );
        if (publicHospital) return { ...publicHospital, kind: 'public' };
        if (label === 'PSA') return { code: 'PSA', name: 'PSA', kind: 'other' };
        const privateHospital = hospitalCatalog.private.find(hospital =>
            label === hospital.code || label === normalizedHospital(hospital.name));
        return privateHospital ? { ...privateHospital, kind: 'private' } : null;
    }

    function shortIncidentNumber(id) {
        const sequence = text(id).trim().match(/[0-9]+$/)?.[0];
        return sequence ? sequence.slice(-2).padStart(2, '0') : '';
    }

    function fleetBaseId(resource) {
        if (['parque', 'sin_base'].includes(resource.location)) return resource.location;
        return (resource.activeBaseId ?? resource.location) || 'sin_base';
    }

    function fleetBaseLabel(resource) {
        const id = fleetBaseId(resource);
        return ({ parque: 'Parque', sin_base: 'Sin base' })[id]
            || collection(session?.bases).find(base => base.id === id)?.label
            || resource.baseName || 'Sin base';
    }

    function node(tag, value = '', className = '') {
        const element = document.createElement(tag);
        element.textContent = text(value);
        element.className = className;
        return element;
    }

    function cell(value = '', className = '') {
        const element = node('td', value, className);
        if (value) element.title = text(value);
        return element;
    }

    function canSendTetra() {
        return session?.tetra && (session.permissions?.dispatch || session.permissions?.operational);
    }

    function canManageTrash() {
        return session?.permissions?.manageTrash === true;
    }

    function addressCell(incident, resourceId) {
        const element = cell(incident.address);
        if (!incident.address || incident.closed || incident.declined) return element;
        element.tabIndex = 0;
        element.dataset.fleetTetraAddress = incident.id;
        element.dataset.fleetTetraUnit = resourceId || '';
        const actions = [canSendTetra() && 'Arrastra a la antena o pulsa Enter para enviar por TETRA',
            canManageTrash() && 'Arrastra a la papelera', 'Arrastra a RUTA para mostrar el trayecto'];
        element.title = [incident.address, ...actions].filter(Boolean).join(' · ');
        return element;
    }

    function button(label, type, value) {
        const control = node('button', label, 'ste-fleet-button');
        control.type = 'button';
        control.dataset[type] = value;
        return control;
    }

    function emptyRow(label, columns) {
        const row = node('tr');
        const td = cell(label, 'ste-fleet-empty');
        td.colSpan = columns;
        row.append(td);
        return row;
    }

    function feedback(value = '', error = false) {
        const element = byId(operationalView ? 'ste-zones-feedback' : 'ste-fleet-feedback');
        element.textContent = value;
        element.dataset.error = String(error);
    }

    function distance(resource, incident) {
        const from = resource?.position;
        const to = incident?.position;
        if (!from || !to) return null;
        if (Array.isArray(from) && Array.isArray(to)) {
            const rad = Math.PI / 180;
            const lat = (to[0] - from[0]) * rad;
            const lng = (to[1] - from[1]) * rad;
            const arc = Math.sin(lat / 2) ** 2 + Math.cos(from[0] * rad) * Math.cos(to[0] * rad) * Math.sin(lng / 2) ** 2;
            const meters = 12742000 * Math.asin(Math.min(1, Math.sqrt(arc)));
            return Number.isFinite(meters) ? meters : null;
        }
        const meters = Math.hypot(from.x - to.x, from.y - to.y);
        return Number.isFinite(meters) ? meters : null;
    }

    function excludedFromService(resource) {
        return resource.location === 'parque' || ['waiting', 'off'].includes(resource.samurPool)
            || /EN PARQUE|FUERA DE SERVICIO|NO OPERATIV|CLAVE 12|BAJA|NO DISPONIBLE|SIN DOTACI|DOTACI.N INCOMPLETA|SIN BASE/.test(key(resource.status));
    }

    function imvForResource(resource) {
        const imv = imvForIncident(resource?.incident?.id);
        return imv && Boolean(imv.incident.practice) === Boolean(resource.practice) ? imv : undefined;
    }

    function canRegisterPatient() {
        return session?.permissions?.dispatch || session?.permissions?.operational;
    }

    function imvPatientResources(imv) {
        return resources.filter(resource => imvForResource(resource) === imv && resourceStatusClass(resource) !== 'is-unavailable');
    }

    function canJoinImv(resource, incident) {
        return resource && incident && !resource.incident && !resource.hasUnlistedAssignment && !excludedFromService(resource)
            && /^(DISPONIBLE|C\s*0|CLAVE\s*0)?$/.test(key(resource.status).trim())
            && Boolean(resource.practice) === Boolean(incident.practice);
    }

    function resourceStatusClass(resource) {
        const status = key(resource.status).trim();
        if (excludedFromService(resource)
            || /^(INOPERATIV|(?:EN )?PAUSA|FINALIZANDO|(?:EN )?RELEVO|CLAVE 6\.1|SE VAN A VICTOR)/.test(status)
            || status === 'ESPERA' || /ESPERA.*C\s*0/.test(status)) {
            return 'is-unavailable';
        }
        if (!resource.incident && !resource.hasUnlistedAssignment && /^(DISPONIBLE|C\s*0|CLAVE\s*0)$/.test(status)) {
            return 'is-c0';
        }
        return '';
    }

    function inRoute(resource) {
        const stages = collection(resource.stages);
        return Boolean(resource.incident
            && (/EN RUTA|^RUTA$/.test(key(resource.status)) || (stages[1] && !stages[2] && !stages[3] && !stages[4])));
    }

    function filteredResources() {
        const term = key(search.value.trim());
        const location = baseSelect.value;
        const incident = selectedIncident();
        const filtered = resources.filter(resource => {
            if (imvForResource(resource) || resource.location === 'sin_base') return false;
            const linked = resource.incident;
            const status = key(resource.status);
            if (location && fleetBaseId(resource) !== location) return false;
            if (term && !key([
                resource.id, resource.number, resource.type, fleetBaseLabel(resource), resource.help,
                linked?.id, linked?.address, linked?.district, linked?.type, resource.reportNumber,
                resource.hospital, resource.destination?.name, resource.destination?.code, hospitalDestination(resource.hospital)?.code
            ].filter(Boolean).join(' ')).includes(term)) return false;
            if (filters.has('route') && !inRoute(resource)) return false;
            if (filters.has('free') && (linked || excludedFromService(resource))) return false;
            if (filters.has('psychiatric') && resource.type !== 'SPS' && !linked?.psychiatric) return false;
            if (filters.has('near') && (excludedFromService(resource) || distance(resource, incident) === null)) return false;
            return true;
        });
        return filtered.sort((a, b) => {
            if (filters.has('near')) {
                const nearOrder = distance(a, incident) - distance(b, incident);
                if (nearOrder) return nearOrder;
            }
            return collator.compare(a.number || a.id, b.number || b.id);
        });
    }

    function incidentCodeCell(incident) {
        const code = cell();
        if (!session?.permissions?.dispatch || incident.closed || incident.declined) {
            code.textContent = incident.code || '—';
            return code;
        }
        const edit = button(incident.code || 'Tipificar', 'fleetEditCode', incident.id);
        edit.title = [incident.samurType, 'Editar código SAMUR'].filter(Boolean).join(' · ');
        edit.setAttribute('aria-label', 'Editar código SAMUR del aviso ' + incident.id);
        code.append(edit);
        return code;
    }

    function renderInbox() {
        const canDispatch = session?.permissions?.dispatch === true;
        const canTrash = canManageTrash();
        const pending = incidents.filter(incident => !imvForIncident(incident.id));
        byId('ste-fleet-arrivals').textContent = pending.length + (pending.length === 1 ? ' aviso SAMUR-PC' : ' avisos SAMUR-PC');
        const rows = pending.map((incident, index) => {
            const row = node('tr');
            row.dataset.fleetIncident = incident.id;
            row.classList.toggle('can-discard', canTrash);
            row.classList.toggle('is-selected', incident.id === incidentId);
            const action = button('Asignar', 'fleetAssign', incident.id);
            action.disabled = !canDispatch || assigning;
            action.setAttribute('aria-pressed', String(incident.id === assignmentIncidentId));
            const first = cell();
            first.append(action);
            const idCell = cell();
            const link = button(incident.id, 'fleetSelectIncident', incident.id);
            if (canTrash) link.title = 'Arrastra el aviso a la papelera';
            link.setAttribute('aria-pressed', String(incident.id === incidentId));
            idCell.append(link);
            const care = incident.care;
            const comment = incident.observation || incident.description || '';
            const commentCell = cell();
            const commentButton = button(comment || 'Añadir', 'fleetObservation', incident.id);
            commentButton.className = 'ste-fleet-observation';
            commentButton.classList.toggle('is-empty', !comment);
            commentButton.title = comment || 'Añadir comentario';
            commentButton.setAttribute('aria-label', 'Comentar aviso ' + incident.id);
            commentCell.append(commentButton);
            if (care) {
                const demand = node('span', care.required, 'ste-fleet-demand');
                const status = node('span', care.status, 'ste-fleet-patient-state');
                status.classList.toggle('is-stable', care.stable);
                status.classList.toggle('is-waiting', !care.stable && !!care.shortage && !!care.coverage);
                commentCell.classList.add('ste-fleet-medical');
                commentCell.prepend(demand, status);
                if (care.supportRequest) commentCell.prepend(node('strong', care.supportRequest, 'ste-fleet-demand'));
                commentCell.title = [care.details, care.supportRequest, care.coverage, care.pending, care.bonus, care.transportLabel].filter(Boolean).join('\n');
            }
            row.append(first, cell(incident.priority ?? index + 1), cell(incident.manual ? '' : '112', 'ste-fleet-tas-tag'),
                cell(incident.time), incidentCodeCell(incident), addressCell(incident), cell(incident.district),
                cell(incident.caller), commentCell, idCell);
            if (care) {
                row.cells[1].append(node('small', care.severity, 'ste-fleet-severity'));
                row.cells[1].title = care.details;
            }
            return row;
        });
        inbox.replaceChildren(...(rows.length ? rows : [emptyRow(loading ? 'Cargando avisos TAS…' : 'Sin avisos TAS activos para SAMUR-PC.', 10)]));
    }

    function eligibleForAssignment(resource) {
        const incident = incidents.find(item => item.id === assignmentIncidentId);
        return resource && incident && !excludedFromService(resource) && !resource.incident
            && !(incident.care?.stable && (!incident.care.transport || !incident.care.needsCarrier))
            && (resource.type !== 'UPR' || ((incident.priority ?? 2) >= 2 && !incident.transportNeeded && !incident.care?.requiresSva))
            && Boolean(resource.practice) === Boolean(incident.practice);
    }

    function updateAssignmentControls(rows) {
        const incident = incidents.find(item => item.id === assignmentIncidentId);
        assignmentBar.hidden = !incident;
        if (!incident) return;

        const chosen = rows.find(row => row.id === assignmentResourceId);
        const available = rows.some(eligibleForAssignment);
        assignmentVoice.disabled = assigning || !eligibleForAssignment(chosen);
        assignmentConfirm.disabled = assignmentVoice.disabled || !canSendTetra();
        assignmentCancel.disabled = assigning;
        byId('ste-fleet-assignment-target').textContent = [incident.id, incident.care?.required, incident.address].filter(Boolean).join(' · ');
        byId('ste-fleet-assignment-hint').textContent = chosen
            ? (chosen.incident ? 'Se reasignará el vehículo ' + (chosen.number || chosen.id) + '.'
                : 'Vehículo ' + (chosen.number || chosen.id) + ' seleccionado.')
            : available ? 'Marca un vehículo en la parrilla.' : 'Sin vehículos disponibles con estos filtros.';
    }

    function canUpdateAssignedResource(resource) {
        const permissions = session?.permissions;
        const incident = resource?.incident;
        return (permissions?.dispatch || permissions?.operational) && incident
            && !incident.closed && !incident.declined && !assigning && !assignmentIncidentId;
    }

    function currentFleetStage(resource) {
        return collection(resource.stages).reduce((stage, time, index) => time ? index + 1 : stage, 0);
    }

    function resourceRow(resource, zoneLabel) {
        const row = node('tr');
        row.dataset.fleetResource = resource.id;
        if (resource.samurPool) row.dataset.samurPool = resource.samurPool;
        row.classList.toggle('is-selected', resource.id === (assignmentIncidentId ? assignmentResourceId : resourceId));
        row.classList.toggle('is-sva', resource.type === 'SVA');
        row.classList.toggle('is-svb', /^SVBS?$/.test(resource.type));
        const statusClass = resourceStatusClass(resource);
        if (statusClass) row.classList.add(statusClass);
        const incident = resource.incident;
        const number = cell('', 'ste-fleet-number');
        const choose = button(resource.number || resource.id, 'fleetSelectResource', resource.id);
        const stage = currentFleetStage(resource);
        const stageAction = zoneLabel && resource.isPsa
            ? incident?.psaDeployment ? 'Doble clic para registrar un paciente del PSA' : 'Doble clic para dar de alta el PSA en el punto'
            : resource.manualRadioKeys ? (resource.radioKey ? 'Doble clic para marcar ' + resource.radioKey : 'En espera de clave por TETRA')
                : stage === 5 ? 'Doble clic para cerrar el aviso' : 'Doble clic para C' + (stage + 1);
        const role = resource.medicalRole;
        const capabilities = role && [role.sva && 'SVA', role.svb && 'SVB', role.logistics && 'Logística',
            role.command && 'Mando'].filter(Boolean).join(' · ');
        choose.title = [resource.id, resource.status, capabilities,
            (canUpdateAssignedResource(resource) || (zoneLabel && resource.isPsa)) && stageAction,
            'Clic derecho para estado de unidad'].filter(Boolean).join(' · ');
        if (!zoneLabel) number.dataset.fleetShortcutUnit = resource.id;
        choose.setAttribute('aria-pressed', String(!assignmentIncidentId && resource.id === resourceId));
        if (assignmentIncidentId && !imvForResource(resource)) {
            const choice = document.createElement('input');
            choice.type = 'radio';
            choice.name = 'ste-fleet-assignment-resource';
            choice.className = 'ste-fleet-assign-choice';
            choice.dataset.assignResource = resource.id;
            choice.setAttribute('aria-label', 'Vehículo ' + (resource.number || resource.id));
            choice.checked = resource.id === assignmentResourceId;
            choice.disabled = assigning || !eligibleForAssignment(resource);
            number.append(choice);
        }
        number.append(choose);
        const location = cell('', 'ste-fleet-base-name');
        const baseContents = node('span', '', 'ste-fleet-base-contents');
        location.append(baseContents);
        location.dataset.fleetNoteUnit = resource.id;
        const base = fleetBaseLabel(resource);
        if (incident) location.dataset.fleetBaseUnit = resource.id;
        if (canUpdateAssignedResource(resource)) {
            const options = button(zoneLabel || base, 'fleetBaseButton', resource.id);
            options.className = 'ste-fleet-base-button';
            options.title = 'Doble clic para ver las opciones de la base';
            options.setAttribute('aria-label', 'Opciones de Base del recurso ' + (resource.number || resource.id));
            baseContents.append(options);
        } else {
            baseContents.append(node('span', zoneLabel || base, 'ste-fleet-base-label'));
        }
        if (incident && resource.help) {
            const note = node('small', resource.help, 'ste-fleet-note');
            note.title = resource.help;
            baseContents.append(note);
        }
        location.title = [zoneLabel ? base : '', resource.help, 'Mayús + clic derecho para editar la nota'].filter(Boolean).join(' · ');
        const target = !zoneLabel && filters.has('near') ? selectedIncident() : incident;
        const meters = distance(resource, target);
        const distanceCell = cell(meters === null ? '' : km.format(meters / 1000) + ' km', 'ste-fleet-distance');
        if (meters !== null) distanceCell.title = 'Distancia en línea recta al aviso ' + target.id;
        const spacer = cell('', 'ste-fleet-spacer');
        spacer.setAttribute('aria-hidden', 'true');
        if (!incident) {
            const remaining = cell('', 'ste-fleet-unassigned');
            remaining.colSpan = 13;
            if (resource.samurPool === 'off') remaining.textContent = resource.status;
            if (resource.samurPool === 'waiting') renderDutyControls(remaining, resource);
            if (resource.samurPool === 'pull' && capabilities) remaining.textContent = capabilities;
            if (meters === null) {
                row.append(number, location, spacer, remaining);
            } else {
                remaining.colSpan = 8;
                const blank = cell();
                blank.colSpan = 4;
                row.append(number, location, spacer, blank, distanceCell, remaining);
            }
            return row;
        }
        const notice = cell('', 'ste-fleet-su');
        notice.dataset.fleetReport = resource.id;
        notice.title = incident.id;
        const su = button(shortIncidentNumber(incident.id), 'fleetReportButton', resource.id);
        su.className = 'ste-fleet-su-button';
        su.title = 'Doble clic para comentar el aviso ' + incident.id;
        su.setAttribute('aria-label', 'SU ' + su.textContent + ' · Comentarios del recurso ' + (resource.number || resource.id));
        notice.append(su);
        const hospital = resource.destination || hospitalDestination(resource.hospital);
        const destination = cell(hospital?.code, 'ste-fleet-destination-cell');
        if (hospital) destination.title = hospital.name;
        if (canUpdateAssignedResource(resource) && (!resource.manualRadioKeys || resource.waitingHospital && resource.hospitalRequested)) {
            destination.dataset.fleetDestination = resource.id;
            const action = button(hospital?.code || (resource.waitingHospital ? 'Asignar' : ''), 'fleetDestinationButton', resource.id);
            action.className = 'ste-fleet-destination-button';
            action.title = hospital ? hospital.name : 'Doble clic para seleccionar destino';
            action.setAttribute('aria-label', 'Destino del recurso ' + (resource.number || resource.id)
                + (hospital ? ' · ' + hospital.name : ''));
            destination.replaceChildren(action);
        }
        const stages = collection(resource.stages);
        const stageCells = Array.from({ length: 5 }, (_, i) => {
            const key = 'C' + (i + 1);
            const column = cell(stages[i] || '', stages[i] ? 'ste-fleet-stage ste-fleet-stage-' + (i + 1) : 'ste-fleet-stage');
            if (resource.manualRadioKeys && resource.radioKey === key && canUpdateAssignedResource(resource)) {
                column.append(radioKeyButton(resource, key));
            }
            return column;
        });
        const c3 = stageCells[2];
        if (collection(incident.clave29).includes(resource.id)) {
            c3.classList.add('is-clave29');
            c3.textContent = '29';
            c3.title = ['Clave 29 · Paciente no localizado', stages[2] && 'C3 ' + stages[2]].filter(Boolean).join(' · ');
            c3.setAttribute('aria-label', c3.title);
        } else if (canUpdateAssignedResource(resource) && (!resource.manualRadioKeys || stages[2])) {
            c3.classList.add('ste-fleet-c3');
            c3.dataset.fleetClave29 = resource.id;
            c3.title = 'Doble clic para marcar Clave 29';
            const action = button(stages[2] || '', 'fleetClave29Button', resource.id);
            action.className = 'ste-fleet-c3-button';
            action.setAttribute('aria-label', 'C3 del recurso ' + (resource.number || resource.id) + ' · Marcar Clave 29');
            c3.replaceChildren(action);
        }
        if (resource.manualRadioKeys && resource.radioKey === 'C16' && canUpdateAssignedResource(resource)) {
            c3.append(radioKeyButton(resource, 'C16'));
        }
        const markC0 = resource.manualRadioKeys && resource.radioKey === 'C0' && canUpdateAssignedResource(resource);
        const reset = markC0 ? radioKeyButton(resource, 'C0') : button('C0', 'fleetReset', resource.id);
        if (!markC0) reset.setAttribute('aria-label', 'C0 del recurso ' + (resource.number || resource.id));
        reset.title = 'Reiniciar operatividad del recurso';
        reset.disabled = !markC0 && (resource.manualRadioKeys || !session?.permissions?.operational || !canUpdateAssignedResource(resource));
        if (!markC0) reset.title = 'Doble clic para cerrar pacientes y pasar a C0';
        const last = cell('', 'ste-fleet-c0-cell');
        if (!reset.disabled && !markC0) last.dataset.fleetC0 = resource.id;
        last.append(reset);
        const report = cell(resource.reportNumber);
        report.dataset.fleetShortcutReport = resource.id;
        report.title = 'Clic derecho para ver el aviso · Doble clic para consultar el teléfono';
        if (!zoneLabel && resource.reportNumber) report.classList.add('can-drag');
        const external = cell(incident.manual ? '' : '112', 'ste-fleet-tas-tag');
        if (!incident.manual) {
            external.dataset.fleetExternalIncident = incident.id;
            external.title = 'Doble clic para consultar el suceso 112';
        }
        row.append(number, location, spacer, notice, report,
            incidentCodeCell(incident), zoneLabel ? cell(incident.address) : addressCell(incident, resource.id), distanceCell, ...stageCells,
            destination, external, last);
        return row;
    }

    function radioKeyButton(resource, key) {
        const action = button(key, 'fleetRadioKey', resource.id);
        action.className = 'ste-fleet-radio-key';
        action.dataset.radioKey = key;
        const label = key === 'C16' ? 'Clave 16' : key;
        action.title = 'Marcar ' + label + ' comunicada por TETRA';
        action.setAttribute('aria-label', 'Marcar ' + label + ' del recurso ' + (resource.number || resource.id));
        return action;
    }

    function renderDutyControls(target, resource) {
        const controls = node('span', '', 'ste-fleet-duty-controls');
        controls.append(node('span', resource.status));
        target.append(controls);
        if (!(session?.permissions?.operational || session?.permissions?.dispatch) || assignmentIncidentId) return;
        const radio = button('SAMUR 2', 'fleetDutyRadio', resource.id);
        radio.disabled = assigning;
        controls.append(radio);
        if (!resource.dutyContacted) return;
        const select = node('select');
        select.setAttribute('aria-label', 'Base asignada al recurso ' + (resource.number || resource.id));
        select.append(new Option('Seleccionar base', ''), ...deploymentBases.map(base => new Option(base.label, base.id)));
        select.value = dutyBaseChoices.get(resource.id) || resource.dutyBase;
        select.disabled = assigning;
        const mark = button('Marcar C0', 'fleetDutyBase', resource.id);
        mark.disabled = assigning || !select.value;
        select.onchange = () => {
            dutyBaseChoices.set(resource.id, select.value);
            mark.disabled = !select.value;
        };
        controls.append(select, mark);
    }

    async function openDutyRadio(id) {
        try {
            const result = await request('steSamurDutyRadio', { resourceId: id });
            if (!result.ok) feedback(result.reason, true);
        } catch (error) {
            feedback(error.message, true);
        }
    }

    function markDutyBase(id, control) {
        const baseId = control.closest('.ste-fleet-duty-controls')?.querySelector('select')?.value;
        if (!baseId || assigning) return;
        dutyBaseChoices.delete(id);
        return performResourceAction('steSamurSetFleetUnitState', { resourceId: id, state: 'dutyBase', baseId },
            'Guardando base…', 'Base registrada para Clave 0.');
    }

    const fleetTable = grid.closest('table');
    const fleetColumns = fleetTable.querySelector('colgroup');
    headerScroll.querySelector('table').append(fleetColumns.cloneNode(true), fleetTable.tHead.cloneNode(true));

    function syncFleetHeader() {
        const width = gridScroll.clientWidth;
        if (!width) return;
        headerScroll.style.width = width + 'px';
        headerScroll.scrollLeft = gridScroll.scrollLeft;
    }

    gridScroll.addEventListener('scroll', syncFleetHeader);
    new ResizeObserver(syncFleetHeader).observe(gridScroll);

    function createImvZone(imv) {
        const { incident, patients } = imv;
        const zone = node('section', '', 'ste-fleet-imv-zone');
        zone.dataset.imvZone = incident.id;
        const bar = node('header', '', 'ste-fleet-imv-bar');
        const summary = button([incident.id, incident.code, incident.address].filter(Boolean).join(' · '), 'fleetImvDetail', incident.id);
        summary.classList.add('ste-fleet-imv-notice');
        summary.title = summary.textContent;
        const patient = button('Registrar paciente', 'fleetImvPatient', incident.id);
        const busy = assigning || Boolean(assignmentIncidentId);
        patient.disabled = !canRegisterPatient() || busy;
        const roster = button('Pacientes (' + collection(patients).length + ')', 'fleetImvRoster', incident.id);
        bar.append(node('h2', incident.practice ? 'Zona IMV · Prueba' : 'Zona IMV'), summary, patient, roster);
        if (session?.permissions?.dispatch) {
            const assign = button('Asignar recurso', 'fleetAssign', incident.id);
            const deactivate = button('Desactivar', 'fleetImvDeactivate', incident.id);
            assign.disabled = deactivate.disabled = busy;
            deactivate.setAttribute('aria-label', 'Desactivar IMV ' + incident.id);
            bar.append(assign, deactivate);
        }

        const workspace = node('div', '', 'ste-fleet-scroll');
        if (canRegisterPatient()) {
            workspace.dataset.imvWorkspace = incident.id;
            workspace.tabIndex = 0;
            workspace.title = 'Doble clic en la zona para registrar un paciente';
            workspace.setAttribute('aria-label', 'Zona IMV ' + incident.id + ' · Crear paciente');
        }
        const table = node('table', '', 'ste-fleet-resources');
        table.setAttribute('aria-label', 'Recursos asignados al IMV ' + incident.id);
        const body = node('tbody');
        const assigned = resources.filter(resource => imvForResource(resource) === imv)
            .sort((a, b) => collator.compare(a.number || a.id, b.number || b.id));
        body.append(...(assigned.length ? assigned.map(resource => resourceRow(resource))
            : [emptyRow('Sin recursos asignados al aviso.', fleetTable.tHead.rows[0].cells.length)]));
        table.append(fleetColumns.cloneNode(true), fleetTable.tHead.cloneNode(true), body);
        workspace.append(table, node('div', '', 'ste-zone-patient-space'));
        zone.append(bar, workspace);
        return zone;
    }

    function renderImvZones() {
        const scroll = new Map();
        for (const zone of imvZones.children) {
            const workspace = zone.lastElementChild;
            scroll.set(zone.dataset.imvZone, [workspace.scrollLeft, workspace.scrollTop]);
        }
        const { scrollTop } = imvZones;
        imvZones.hidden = !activeImvs.length;
        panel.classList.toggle('has-active-imv', !imvZones.hidden);
        imvZones.replaceChildren(...activeImvs.map(createImvZone));
        for (const zone of imvZones.children) {
            const position = scroll.get(zone.dataset.imvZone);
            if (position) zone.lastElementChild.scrollTo(...position);
        }
        imvZones.scrollTop = scrollTop;
        if (imvFocusId && focusImv(imvFocusId)) imvFocusId = '';
    }

    function renderResources() {
        const focusId = grid.contains(document.activeElement) && document.activeElement.dataset.assignResource;
        const rows = filteredResources();
        if (!rows.some(row => row.id === assignmentResourceId && eligibleForAssignment(row))) assignmentResourceId = '';
        if (!rows.some(row => row.id === resourceId) && !imvForResource(selectedResource())) resourceId = '';
        const groups = [['waiting', 'Espera de Clave 0 · Base 0'], ['pull', 'PULL'], ['', ''], ['off', 'Fuera de turno']];
        const organized = filters.has('near') ? rows.map(resource => resourceRow(resource)) : groups.flatMap(([group, label]) => {
            const members = rows.filter(resource => (resource.samurPool || '') === group);
            const heading = node('tr', '', 'ste-fleet-duty-group');
            const title = node('th', label);
            title.colSpan = 16;
            heading.append(title);
            return [...(label && members.length ? [heading] : []), ...members.map(resource => resourceRow(resource))];
        });
        grid.replaceChildren(...(rows.length ? organized
            : [emptyRow(loading ? 'Cargando recursos…' : 'Sin recursos para los filtros seleccionados.', 16)]));
        updateAssignmentControls(rows);
        syncFleetHeader();
        if (focusId) Array.from(grid.querySelectorAll('input[data-assign-resource]:enabled'))
            .find(choice => choice.dataset.assignResource === focusId)?.focus({ preventScroll: true });
    }

    function render() {
        if (fleetPointer || incidentDrag) {
            dragRenderPending = true;
            return;
        }
        renderImvZones();
        if (operationalView) {
            const rows = resources.filter(resource => !imvForResource(resource))
                .sort((a, b) => collator.compare(a.number || a.id, b.number || b.id));
            window.steSamurZones.render(operationalData, rows, resourceRow, incidents, operationalError);
            return;
        }
        renderResources();
        renderInbox();
        for (const control of panel.querySelectorAll('[data-ste-filter]')) {
            control.setAttribute('aria-pressed', String(filters.has(control.dataset.steFilter)));
        }
        panel.querySelector('[data-ste-command="refresh"]').disabled = loading || assigning;
        for (const control of panel.querySelectorAll('[data-ste-command="cancel-assignment"], [data-ste-command="relief"], [data-ste-command="imv"]')) {
            control.disabled = Boolean(assignmentIncidentId);
        }
        antenna.disabled = !session;
        recoverButton.disabled = !canManageTrash();
        imvControl.setAttribute('aria-pressed', String(activeImvs.length > 0));
        editButton.disabled = !incidents.length && !resources.some(resource => resource.incident);
        if (editButton.disabled && choosingIncident) setEditMode(false);
    }

    function populateBases() {
        const previous = baseSelect.value;
        const list = new Map([['', 'Todas las bases']]);
        collection(session?.bases).forEach(base => list.set(base.id, base.label));
        resources.forEach(resource => list.set(fleetBaseId(resource), fleetBaseLabel(resource)));
        baseSelect.replaceChildren(...Array.from(list, ([value, label]) => {
            const option = node('option', label);
            option.value = value;
            return option;
        }));
        baseSelect.value = list.has(previous) ? previous : '';
    }

    function detailFeedback(message = '', error = false) {
        const element = byId('ste-fleet-detail-feedback');
        element.textContent = message;
        element.dataset.error = String(error);
    }

    function renderDetail(incident, source112 = false) {
        byId('ste-fleet-detail-title').textContent = (source112 ? 'Suceso 112 ' : 'Aviso TAS ') + incident.id;
        byId('ste-fleet-code-context').textContent = [incident.address, incident.type].filter(Boolean).join(' · ');
        const data = [
            ['Hora', incident.time], ['Código SAMUR', incident.code || 'Sin tipificar'], ['Tipificación SAMUR', incident.samurType],
            ['Motivo del aviso', incident.type],
            ['Dirección', incident.address], ['Distrito', incident.district], ['Demandante', incident.caller],
            ['Teléfono', incident.phone], ['Referencia 112', source112 && incident.source112],
            ['Estado', incident.status], ['Clave 29', collection(incident.clave29).join(', ')],
            ['PSA', incident.psaPatient?.resourceId],
            ['Aviso de despliegue', incident.psaPatient?.deploymentId],
            ['Informe PSA', incident.psaPatient?.reportNumber],
            ['Patología CIE', incident.psaPatient && [incident.psaPatient.pathology, incident.psaPatient.pathologyLabel].filter(Boolean).join(' · ')],
            ['Descripción', incident.description]
        ];
        if (incident.care) data.splice(3, 0, ...careRows(incident.care));
        const fieldsNode = byId('ste-fleet-detail-fields');
        const recall = document.createElement('button');
        recall.type = 'button';
        recall.textContent = 'Rellamar al alertante';
        recall.hidden = !incident.phone;
        recall.className = 'ste-fleet-button';
        recall.id = 'ops-ste-recall';
        recall.onclick = () => {
            const phone = incident.phone;
            if (dialog.open) dialog.close();
            window.parent.openPhone(phone);
        };
        byId('ops-ste-recall')?.remove();
        fieldsNode.after(recall);
        byId('ste-fleet-detail-fields').replaceChildren(...data.filter(([, value]) => value)
            .flatMap(([label, value]) => {
                const field = node('dd', value);
                if (incident.care && careRows(incident.care).some(([title]) => title === label)) field.dataset.careLabel = label;
                return [node('dt', label), field];
            }));
    }

    function careRows(care) {
        return [
            ['Gravedad', care.severity], ['Necesidades', care.required],
            ['Paciente', care.status], ['Dotación', [care.coverage || 'Sin recursos en el lugar', care.pending].filter(Boolean).join(' · ')],
            ['Apoyo', care.bonus || 'Sin apoyo en el lugar'], ['Refuerzo', care.supportRequest], ['Traslado', care.transportLabel]
        ];
    }

    const reportTime = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });

    function reportDate(comment) {
        const date = new Date(comment.createdAt);
        return Number.isNaN(date.getTime()) ? '' : reportTime.format(date);
    }

    function renderHistory(comments, reportComments) {
        const permanent = collection(reportComments).slice().reverse().map(comment => ({
            ...comment, time: reportDate(comment), agency: 'SAMUR-PC · ' + comment.resourceId
        }));
        const rows = [...permanent, ...collection(comments)].map(comment => {
            const row = node('tr');
            row.append(cell(comment.time), cell(comment.author), cell(comment.agency), cell(comment.text, 'ste-fleet-history-text'));
            return row;
        });
        byId('ste-fleet-history').replaceChildren(...(rows.length ? rows : [emptyRow('Sin observaciones registradas.', 4)]));
    }

    function selectDetailTab(name) {
        for (const tab of dialog.querySelectorAll('[data-ste-detail-tab]')) {
            const selected = tab.dataset.steDetailTab === name;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            byId(tab.getAttribute('aria-controls')).hidden = !selected;
        }
    }

    async function showDetail(id, action = 'tas') {
        const incident = incidents.find(item => item.id === id)
            || resources.find(item => item.incident?.id === id)?.incident;
        if (!incident || savingIncident) return;

        const current = ++detailVersion;
        const permissions = session?.permissions;
        detailIncident = incident;
        renderDetail(incident, action === '112');
        renderHistory([]);
        detailFeedback('Consultando observaciones…');
        incidentForm.hidden = false;
        selectDetailTab(action === 'tas' || action === '112' ? 'tas' : 'samur');
        codeEdit.value = incident.code || '';
        codeLabel.textContent = incident.samurType || '';
        codeEdit.disabled = observation.disabled = saveIncident.disabled = true;
        observation.value = '';
        if (!dialog.open) dialog.showModal();
        try {
            const result = await request('steSamurFleetIncident', { incidentId: incident.id });
            if (current !== detailVersion || !dialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido abrir el aviso.');
            detailIncident = result.incident;
            renderDetail(detailIncident, action === '112');
            renderHistory(result.comments, result.reportComments);
            codeEdit.value = detailIncident.code || '';
            codeLabel.textContent = detailIncident.samurType || '';
            const canComment = !detailIncident.closed && !detailIncident.declined;
            codeEdit.disabled = !canComment || action === '112' || !permissions?.dispatch;
            observation.disabled = saveIncident.disabled = !canComment;
            detailFeedback(canComment ? '' : 'El aviso está en modo de consulta.');
            if (!codeEdit.disabled && action === 'edit') codeEdit.focus();
            else if (canComment && action === 'comment') observation.focus();
        } catch (error) {
            if (current === detailVersion && dialog.open) detailFeedback(error.message, true);
        }
    }

    incidentForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (savingIncident || !detailIncident || saveIncident.disabled) return;
        const current = detailVersion;
        const code = codeEdit.value.trim();
        const codeChanged = !codeEdit.disabled && code !== (detailIncident.code || '');
        const comment = observation.value.trim();
        if (codeChanged && code && !collection(window.MdtMadridSamurIncidentCodes).some(entry => entry.code === code)) {
            detailFeedback('Selecciona un código SAMUR del catálogo.', true);
            codeEdit.focus();
            return;
        }
        if (!codeChanged && !comment) {
            detailFeedback('Introduce una observación o cambia el código.', true);
            return;
        }
        savingIncident = true;
        saveIncident.disabled = true;
        detailFeedback('Guardando aviso…');
        try {
            const result = await request('steSamurEditFleetIncident', { incidentId: detailIncident.id, comment,
                ...(codeChanged ? (code ? { code } : { removeCode: true }) : {}) });
            if (current !== detailVersion || !dialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el aviso.');
            dialog.close();
            feedback(codeChanged ? (code ? 'Código SAMUR guardado.' : 'Aviso sin tipificar.') : 'Comentario guardado.');
            refresh();
        } catch (error) {
            if (current === detailVersion && dialog.open) detailFeedback(error.message, true);
        } finally {
            if (current === detailVersion) {
                savingIncident = false;
                saveIncident.disabled = false;
            }
        }
    });

    codeEdit.addEventListener('input', () => {
        const code = codeEdit.value.trim();
        codeLabel.textContent = collection(window.MdtMadridSamurIncidentCodes).find(entry => entry.code === code)?.label || '';
    });

    for (const entry of collection(window.MdtMadridSamurIncidentCodes)) {
        const option = node('option', entry.label);
        option.value = entry.code;
        byId('ste-fleet-code-options').append(option);
    }

    async function refresh(report = false) {
        if (!isVisible()) return;
        if (loading || assigning) {
            queued = true;
            return;
        }
        const current = version;
        const zonesRequested = operationalView;
        loading = true;
        render();
        if (report) feedback('Actualizando flota…');
        try {
            const data = await request(zonesRequested ? 'steSamurOperationalZones' : 'steSamurFleet');
            if (version !== current || zonesRequested !== operationalView) return;
            if (!data.ok) throw new Error(data.reason || 'No se ha podido cargar Gestión de flota.');
            if (Array.isArray(data.bases)) session.bases = data.bases;
            deploymentBases = collection(data.deploymentBases);
            if (Array.isArray(data.hospitals)) {
                hospitalDestinations.splice(0, hospitalDestinations.length, ...data.hospitals);
                if (!destinationDialog.open) {
                    const field = destinationInputs.public;
                    const current = field.value;
                    field.replaceChildren(new Option('', ''), ...data.hospitals.map(place=>new Option(place.name,place.code)));
                    field.value = current;
                }
            }
            incidents = collection(data.incidents);
            if (dialog.open && detailIncident) {
                const care = incidents.find(incident => incident.id === detailIncident.id)?.care;
                if (care) {
                    const values = new Map(careRows(care));
                    for (const field of dialog.querySelectorAll('[data-care-label]')) {
                        field.textContent = values.get(field.dataset.careLabel);
                    }
                }
            }
            resources = collection(data.resources);
            activeImvs = collection(data.imvs);
            if (imvRoster.open) renderImvRoster();
            if (zonesRequested) {
                operationalData = { zones: collection(data.zones), types: collection(data.types) };
                operationalError = '';
            }
            if (!selectedIncident()) {
                incidentId = '';
                filters.delete('near');
            }
            populateBases();
            if (report || (!assignmentIncidentId && byId('ste-fleet-feedback').dataset.error === 'true')) feedback();
            if (assignmentIncidentId && !incidents.some(incident => incident.id === assignmentIncidentId)) {
                clearAssignment();
                feedback('El aviso ya no está disponible para asignar.', true);
            }
        } catch (error) {
            if (version === current && zonesRequested === operationalView) {
                const message = error.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message;
                if (zonesRequested && !operationalData) operationalError = message;
                else feedback(message, true);
            }
        } finally {
            if (version === current) {
                loading = false;
                render();
                if (queued) {
                    queued = false;
                    refresh();
                }
            }
        }
    }

    async function performResourceAction(endpoint, payload, pending, success, afterSave) {
        const current = version;
        assigning = true;
        render();
        feedback(pending);
        try {
            const result = await request(endpoint, payload);
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido actualizar el recurso.');
            afterSave?.();
            feedback(result.message || success);
        } catch (error) {
            if (version === current) feedback(error.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message, true);
        } finally {
            if (version === current) {
                assigning = false;
                render();
                refresh();
            }
        }
    }

    function focusImv(id) {
        const zone = Array.from(imvZones.children).find(item => item.dataset.imvZone === id);
        if (!zone) return false;
        imvZones.scrollTop = zone.offsetTop;
        zone.querySelector('[data-imv-workspace]')?.focus({ preventScroll: true });
        return true;
    }

    function openImv(incident, action = 'activate', resource = null) {
        if (assigning || assignmentIncidentId || imvDialog.open) return;
        const activate = action === 'activate';
        const active = incident ? imvForIncident(incident.id) : activeImvs[0];
        if (activate && active && !resource) return focusImv(active.incident.id);
        if (!session?.permissions?.dispatch) return feedback('Activar o desactivar el IMV requiere permiso de despacho.', true);
        if (!incident || incident.closed || incident.declined) return feedback('Selecciona el aviso que quieres declarar como IMV.', true);
        if (resource && !canJoinImv(resource, incident)) return feedback('Selecciona un recurso disponible del mismo escenario que el aviso.', true);
        const other = activate && activeImvs.find(imv => imv.incident.id !== incident.id
            && Boolean(imv.incident.practice) === Boolean(incident.practice));
        if (other) return feedback('Desactiva el IMV ' + other.incident.id + ' antes de activar otro.', true);

        imvTarget = { incident, action, resource };
        const title = activate ? (active ? 'Asignar recurso al IMV' : 'Activar IMV') : 'Desactivar IMV';
        byId('ste-fleet-imv-title').textContent = title;
        byId('ste-fleet-imv-incident').textContent = incident.id + ' · ' + incident.address;
        const zoneEffect = active ? '' : 'El aviso y los recursos que tenga asignados pasarán a la zona IMV al pie de la pantalla.';
        const assignmentEffect = resource ? 'Se asignará el recurso ' + (resource.number || resource.id) + ' a este aviso.' : '';
        byId('ste-fleet-imv-effect').textContent = activate ? [zoneEffect, assignmentEffect].filter(Boolean).join(' ')
            : 'El aviso y sus recursos volverán a la vista habitual. Los informes seguirán vinculados al aviso.';
        imvSubmit.textContent = title;
        imvFeedback.textContent = '';
        imvDialog.showModal();
        imvSubmit.focus();
    }

    function closeImv() {
        if (!savingImv && imvDialog.open) imvDialog.close();
    }

    imvForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!imvTarget || savingImv) return;
        const current = version;
        const { incident, action, resource } = imvTarget;
        let activated = false;
        savingImv = imvSubmit.disabled = true;
        imvFeedback.dataset.error = 'false';
        imvFeedback.textContent = 'Guardando…';
        try {
            const result = await request('steSamurSetImv', { incidentId: incident.id, action });
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido actualizar el IMV.');
            activated = action === 'activate';
            if (resource) {
                const assignment = await request('steSamurAssignFleet', { incidentId: incident.id, resourceId: resource.id, joinImv: true });
                if (version !== current) return;
                if (!assignment.ok) throw new Error(assignment.reason || 'No se ha podido asignar el recurso.');
                resourceId = resource.id;
            }
            imvDialog.close();
            if (activated) incidentId = imvFocusId = incident.id;
            feedback(activated ? 'IMV activo · ' + incident.id + '.' : 'IMV desactivado.');
            refresh();
        } catch (error) {
            if (version === current) {
                imvFeedback.dataset.error = 'true';
                const reason = error.name === 'AbortError' ? 'El MDT no ha confirmado el cambio.' : error.message;
                imvFeedback.textContent = (activated ? 'El IMV está activo. ' : '') + reason;
                if (activated) refresh();
            }
        } finally {
            if (version === current) savingImv = imvSubmit.disabled = false;
        }
    });

    function renderImvRoster() {
        const imv = imvForIncident(imvRosterId);
        if (!imv) {
            if (imvRoster.open) imvRoster.close();
            return;
        }
        byId('ste-fleet-imv-patients-title').textContent = 'Pacientes del IMV · ' + imvRosterId;
        const rows = collection(imv.patients).map(patient => {
            const row = node('tr');
            row.append(cell(patient.number), cell(patient.reportNumber), cell(patient.resourceId),
                cell(patient.pathology), cell(patient.description));
            return row;
        });
        byId('ste-fleet-imv-patient-rows').replaceChildren(...(rows.length ? rows : [emptyRow('Sin pacientes registrados.', 5)]));
    }

    function showImvRoster(id) {
        if (!imvForIncident(id)) return;
        imvRosterId = id;
        renderImvRoster();
        if (!imvRoster.open) imvRoster.showModal();
    }

    function clearAssignment() {
        assignmentIncidentId = assignmentResourceId = '';
    }

    function startAssignment(id) {
        if (!session?.permissions?.dispatch || assigning || !incidents.some(incident => incident.id === id)) return;
        if (operationalView) showOperationalZones(false);
        if (id !== incidentId) filters.delete('near');
        incidentId = assignmentIncidentId = id;
        assignmentResourceId = '';
        feedback();
        render();
        (grid.querySelector('input[data-assign-resource]:enabled') || assignmentCancel).focus();
    }

    function confirmAssignment(channel = 'tetra') {
        const resource = resources.find(item => item.id === assignmentResourceId);
        const id = assignmentIncidentId;
        if (!id || !session?.permissions?.dispatch || !eligibleForAssignment(resource) || assigning) return;
        const tetra = channel === 'tetra';
        if (tetra && !canSendTetra()) return;
        const target = resource.number || resource.id;
        performResourceAction('steSamurAssignFleet', { resourceId: resource.id, incidentId: id, channel },
            tetra ? 'Enviando aviso por TETRA…' : 'Asignando recurso…',
            tetra ? 'Aviso ' + id + ' enviado a ' + target + ' por TETRA. Esperando Clave 1 por voz.'
                : target + ' asignado a ' + id + '. Abre la Motorola para transmitir el aviso.', () => {
                clearAssignment();
                resourceId = resource.id;
                if (imvForIncident(id)) imvFocusId = id;
            });
    }

    function cancelPendingAssignment() {
        if (!assignmentIncidentId || assigning) return;
        const id = assignmentIncidentId;
        clearAssignment();
        feedback();
        render();
        Array.from(inbox.querySelectorAll('[data-fleet-assign]'))
            .find(control => control.dataset.fleetAssign === id)?.focus({ preventScroll: true });
    }

    grid.addEventListener('change', event => {
        const choice = event.target;
        if (!assignmentIncidentId || !choice.dataset.assignResource || !choice.checked || choice.disabled || assigning) return;
        assignmentResourceId = choice.dataset.assignResource;
        for (const row of grid.rows) row.classList.toggle('is-selected', row.dataset.fleetResource === assignmentResourceId);
        updateAssignmentControls(filteredResources());
    });

    function openPatientClosure(resource) {
        if (!canUpdateAssignedResource(resource) || choosingIncident) return;
        if (!session?.permissions?.operational) {
            feedback('C0 requiere permiso de operatividad.', true);
            return;
        }
        const current = version;
        const send = request;
        window.steSamurClosePatients.open(resource, async ({ resourceId, incidentId, mode, requestId, patients }) => {
            const result = await send('steSamurClosePatients', { resourceId, incidentId, mode, requestId, patients });
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el cierre.');
            feedback('C0 registrado en ' + (resource.number || resource.id) + '.');
            refresh();
        });
    }

    function toggleQuery() {
        const hidden = !byId('ste-fleet-query').hidden;
        byId('ste-fleet-query').hidden = byId('ste-fleet-search-group').hidden = byId('ste-fleet-base-group').hidden = hidden;
        panel.querySelector('[data-ste-command="search"]').setAttribute('aria-expanded', String(!hidden));
        if (!hidden) search.focus();
    }

    function showOperationalZones(enabled, report = true) {
        if (operationalView === enabled || assigning) return;
        if (choosingIncident) setEditMode(false);
        clearAssignment();
        operationalView = enabled;
        operationalData = null;
        operationalError = '';
        panel.classList.toggle('is-operational-zones', enabled);
        if (enabled) {
            window.steSamurZones.open({ permissions: session.permissions, send: request, refresh, openPsaPatient, openRdrp,
                openIncident: id => showDetail(id) });
        } else {
            window.steSamurZones.close();
            panel.querySelector('[data-ste-command="bases"]').focus({ preventScroll: true });
        }
        refresh(report);
    }

    async function openRdrp(zoneId = '') {
        if (!session?.permissions.operational || rdrpDialog.open || rdrpBusy) return;
        const current = version;
        rdrpNumber.replaceChildren(new Option('Selecciona un PSA…', ''));
        rdrpZone.replaceChildren(new Option('Selecciona una zona…', ''));
        rdrpBusy = rdrpSubmit.disabled = true;
        rdrpFeedback.textContent = 'Cargando catálogo RDRP…';
        rdrpDialog.showModal();
        try {
            const data = await request('steSamurOperationalZones');
            if (version !== current) return;
            if (!data.ok) throw new Error(data.reason || 'No se ha podido cargar RDRP.');
            const zones = collection(data.zones).filter(zone => zone.number >= 2);
            const choices = collection(data.rdrpPsas);
            const labels = new Map(zones.map(zone => [zone.id, 'S.E ZONA ' + (zone.number - 1) + ' · ' + zone.title]));
            for (const choice of choices) {
                const suffix = labels.get(choice.zoneId) || '';
                const option = new Option([choice.number, suffix, !choice.available && 'En servicio'].filter(Boolean).join(' · '), choice.id);
                option.disabled = !choice.available;
                rdrpNumber.add(option);
            }
            for (const [id, label] of labels) rdrpZone.add(new Option(label, id));
            if (labels.has(zoneId)) rdrpZone.value = zoneId;
            rdrpFeedback.textContent = zones.length ? '' : 'Añade una zona operativa en Bases o inclúyela en tu cobertura.';
            rdrpSubmit.disabled = !zones.length || !choices.some(choice => choice.available);
            rdrpNumber.focus();
        } catch (error) {
            if (version === current) rdrpFeedback.textContent = error.message;
        } finally {
            if (version === current) rdrpBusy = false;
        }
    }

    rdrpForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (rdrpBusy) return;
        const current = version;
        const zoneId = rdrpZone.value;
        rdrpBusy = rdrpSubmit.disabled = true;
        rdrpFeedback.textContent = 'Asignando PSA…';
        try {
            const result = await request('steSamurConfigureOperationalZones', { action: 'placePsa', resourceId: rdrpNumber.value, zoneId });
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido asignar el PSA.');
            rdrpDialog.close();
            if (operationalView) refresh();
            else showOperationalZones(true, false);
            feedback(result.resourceId + ' añadido. Para activarlo, abre «En el punto» desde el PSA.');
        } catch (error) {
            if (version === current) rdrpFeedback.textContent = error.message;
        } finally {
            if (version === current) rdrpBusy = rdrpSubmit.disabled = false;
        }
    });

    rdrpDialog.addEventListener('cancel', event => { if (rdrpBusy) event.preventDefault(); });

    function clearFilters() {
        filters.clear();
        search.value = baseSelect.value = '';
        feedback();
        render();
    }

    function moveSelection(direction) {
        if (assigning) return;
        const pending = Boolean(assignmentIncidentId);
        const rows = pending ? filteredResources().filter(eligibleForAssignment) : filteredResources();
        if (!rows.length) return;
        const selected = rows.findIndex(resource => resource.id === (pending ? assignmentResourceId : resourceId));
        const destination = selected < 0 ? (direction > 0 ? 0 : rows.length - 1)
            : Math.min(Math.max(selected + direction, 0), rows.length - 1);
        const id = rows[destination].id;
        if (pending) assignmentResourceId = id;
        else resourceId = id;
        render();
        Array.from(grid.rows).find(row => row.dataset.fleetResource === id)?.scrollIntoView({ block: 'nearest' });
    }

    function setEditMode(enabled) {
        choosingIncident = enabled;
        editButton.setAttribute('aria-pressed', String(enabled));
        feedback(enabled ? 'Selecciona el aviso que quieres editar.' : '');
    }


    const unitDialog = byId('ste-fleet-unit-dialog');
    const unitForm = byId('ste-fleet-unit-form');
    const unitSubmit = unitForm.querySelector('button[type="submit"]');
    const unitFeedback = byId('ste-fleet-unit-feedback');
    const unitCode = byId('ste-fleet-unit-code');
    const unitComment = byId('ste-fleet-unit-comment');
    const unitStates = unitForm.querySelector('.ste-fleet-unit-states');
    const unitPoint = unitForm.querySelector('.ste-fleet-unit-point');
    const patientContext = byId('ste-fleet-imv-patient-context');
    const psaFields = byId('ste-fleet-psa-fields');
    const psaDeployment = byId('ste-fleet-psa-deployment');
    const patientPsa = byId('ste-fleet-patient-psa');
    const pathologyCatalog = window.MdtMadridSamurPathology || {};
    const psaPathologies = new Map([...collection(pathologyCatalog.SVB), ...collection(pathologyCatalog.SVAExtra)]
        .map(item => [item.code, item]));
    const pathologyQuery = unitForm.elements.pathologyQuery;
    const pathologyChoice = unitForm.elements.pathology;
    const pathologyKey = value => key(value).replace(/[^A-Z0-9]/g, '');

    function showPathologies() {
        const query = key(pathologyQuery.value).trim();
        const compact = pathologyKey(query);
        const matches = Array.from(psaPathologies.values()).filter(item => !query
            || (compact && pathologyKey(item.code).includes(compact))
            || query.split(/\s+/).every(word => key(item.label + ' ' + item.category).includes(word)));
        const codeMatches = matches.filter(item => compact && pathologyKey(item.code) === compact);
        const exact = codeMatches.find(item => item.code === query) || (codeMatches.length === 1 ? codeMatches[0] : null);
        const selected = exact?.code || pathologyChoice.value;
        const empty = !psaPathologies.size ? 'Catálogo no disponible' : matches.length ? 'Selecciona un código…' : 'Sin coincidencias';
        pathologyChoice.replaceChildren(new Option(empty, ''), ...matches.map(item => new Option(item.code + ' · ' + item.label, item.code)));
        pathologyChoice.value = matches.some(item => item.code === selected) ? selected : '';
    }
    const cancelDialog = byId('ste-fleet-cancel-dialog');
    let unit;
    let unitImv = null;
    let unitPsaZone = null;
    let unitStep = 0;
    let unitToken;
    let savingUnit = false;
    let cancellation;

    function resetUnitStep() {
        unitStep = 0;
        const point = unitForm.elements.nextState.value === 'point';
        unitCode.hidden = psaFields.hidden = psaDeployment.hidden = true;
        unitFeedback.textContent = '';
        unitComment.hidden = point && unit?.isPsa;
        unitForm.elements.comment.disabled = !point || Boolean(unit?.isPsa);
        unitSubmit.textContent = 'Aceptar';
    }

    function showPatientResource() {
        const resource = (unitPsaZone?.psas || resources).find(item => item.id === patientPsa.value);
        if (!resource) return;
        unit = resource;
        const incident = unitImv?.incident || resource.incident;
        patientContext.textContent = (unitPsaZone?.label || incident.id) + ' · ' + incident.address;
        if (unitImv) byId('ste-fleet-unit-title').textContent = 'Paciente IMV · ' + (resource.number || resource.id);
    }

    function openImvPatient(id) {
        if (!canRegisterPatient() || assigning || assignmentIncidentId) return;
        const imv = imvForIncident(id);
        if (!imv) return;
        const candidates = imvPatientResources(imv);
        const resource = candidates.find(item => item.id === resourceId) || candidates[0];
        if (!resource) return feedback('Asigna un recurso operativo al aviso IMV para registrar pacientes.', true);
        openUnit(resource, 'point', imv);
    }

    function openPsaPatient(zone, preferredId) {
        if (!isVisible() || unitDialog.open || !canRegisterPatient()) return;
        const psas = resources.filter(resource => resource.zone === zone.number && resource.isPsa && !excludedFromService(resource));
        if (!psas.length) return feedback('Selecciona el número de PSA desde RDRP y añádelo a esta zona del DRP.', true);
        const active = psas.filter(({ incident, status }) => ['8.5', '8.5.1'].includes(incident?.code)
            && !incident.psaPatient && !incident.closed && !incident.declined && !key(status).startsWith('INOPERATIV'));
        if (!active.length) return feedback('Da de alta el aviso en el punto del PSA con código 8.5 u 8.5.1.', true);
        openUnit(active.find(resource => resource.id === preferredId) || active[0], 'point', null, { ...zone, psas: active });
    }

    function openUnit(resource, state = '', imv = null, psaZone = null) {
        if (assignmentIncidentId || assigning || unitDialog.open) return;
        if (!resource) return feedback('Selecciona el indicativo de un recurso.', true);
        const { dispatch, operational } = session.permissions;
        if (!(dispatch || operational)) return feedback('Este puesto solo dispone de consulta.', true);
        const patient = Boolean(imv || psaZone);
        unit = resource;
        unitImv = imv;
        unitPsaZone = psaZone;
        unitToken = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
        unitForm.reset();
        const psaInZone = operationalView && resource.zone >= 2 && !excludedFromService(resource);
        for (const option of unitForm.querySelectorAll('input[type="radio"]')) {
            if (option.value === 'point') option.disabled = resource.isPsa ? !psaInZone : !dispatch;
            else if (option.value === 'imv') option.disabled = !dispatch;
            else option.disabled = !(operational || (dispatch && option.value === 'relevo'));
            option.checked = !option.disabled && option.value === state;
        }
        resetUnitStep();
        unitStates.hidden = unitPoint.hidden = patient;
        patientContext.hidden = !patient;
        pathologyChoice.disabled = !patient;
        byId('ste-fleet-unit-point-label').textContent = resource.isPsa ? 'Dar de alta el PSA con un aviso en el punto'
            : 'Generar un aviso nuevo al recurso con dirección «En el punto»';
        unitPoint.title = resource.isPsa && !psaInZone ? 'Añade primero el PSA a la zona del DRP.' : '';
        unitDialog.classList.toggle('is-imv-patient', patient);
        byId('ste-fleet-unit-title').textContent = psaZone ? 'Nuevo aviso de paciente del PSA'
            : (imv ? 'Paciente IMV · ' : 'Estado siguiente · ') + (resource.number || resource.id);
        const patientResourceField = byId('ste-fleet-patient-psa-field');
        patientResourceField.hidden = !patient;
        if (patient) {
            psaFields.hidden = false;
            showPathologies();
            unitComment.hidden = true;
            const candidates = psaZone ? psaZone.psas : imvPatientResources(imv);
            byId('ste-fleet-patient-resource-label').textContent = psaZone ? 'PSA' : 'Recurso';
            patientPsa.replaceChildren(...candidates.map(item => new Option(psaZone ? item.id : item.number || item.id, item.id)));
            patientPsa.value = resource.id;
            showPatientResource();
            unitSubmit.textContent = psaZone ? 'Crear aviso e informe' : 'Crear paciente';
        }
        unitDialog.showModal();
        (patient ? unitForm.elements.patientDescription
            : unitForm.querySelector('input:checked') || unitForm.querySelector('input[type="radio"]:enabled'))?.focus();
    }

    patientPsa.addEventListener('change', showPatientResource);
    pathologyQuery.addEventListener('input', showPathologies);
    psaFields.addEventListener('input', () => { unitFeedback.textContent = ''; });
    unitForm.addEventListener('change', event => {
        if (event.target.name === 'nextState') resetUnitStep();
    });
    unitForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (savingUnit || !unit) return;
        const imv = unitImv;
        const psaZone = unitPsaZone;
        const patient = Boolean(imv || psaZone);
        const state = patient ? 'point' : unitForm.elements.nextState.value;
        const point = state === 'point';
        const deployPsa = !patient && point && unit.isPsa;
        if (!state) {
            unitFeedback.textContent = 'Selecciona el estado siguiente.';
            return;
        }
        if (state === 'imv') {
            const incident = unit.incident || selectedIncident() || activeImvs.find(imv =>
                Boolean(imv.incident.practice) === Boolean(unit.practice))?.incident;
            const resource = !unit.incident && incident ? unit : null;
            if (resource && !canJoinImv(resource, incident)) {
                unitFeedback.textContent = 'El recurso debe estar disponible y ser del mismo escenario que el aviso.';
                return;
            }
            unitDialog.close();
            return openImv(incident, 'activate', resource);
        }
        if (!patient && point && unitStep === 0) {
            unitStep = 1;
            unitFeedback.textContent = unit.incident
                ? '¿Generar el aviso «En el punto» y reasignar esta unidad desde el aviso ' + unit.incident.id + '?'
                : deployPsa ? '¿Dar de alta el PSA con un aviso en el punto?' : '¿Generar un aviso «En el punto» para esta unidad?';
            unitSubmit.textContent = 'Sí';
            return;
        }
        if (!patient && point && unitStep === 1) {
            unitStep = 2;
            unitCode.hidden = deployPsa;
            psaDeployment.hidden = !deployPsa;
            unitFeedback.textContent = '';
            unitSubmit.textContent = deployPsa ? 'Activar PSA' : 'Crear y asignar';
            (deployPsa ? unitForm.elements.pointAddress : unitForm.elements.code).focus();
            return;
        }

        const code = (deployPsa ? unitForm.elements.psaCode : unitForm.elements.code).value.trim();
        const comment = (patient ? unitForm.elements.patientDescription : unitForm.elements.comment).value.trim();
        const pathology = patient ? pathologyChoice.value : undefined;
        if (patient && (!comment || !psaPathologies.has(pathology))) {
            unitFeedback.textContent = comment ? 'Selecciona un código de patología CIE del catálogo.'
                : 'Introduce una descripción para el paciente.';
            (comment ? pathologyChoice : unitForm.elements.patientDescription).focus();
            return;
        }
        const pointAddress = deployPsa ? unitForm.elements.pointAddress.value.trim() : undefined;
        if (deployPsa && !pointAddress) {
            unitFeedback.textContent = 'Escribe un texto descriptivo del PSA en Dirección.';
            unitForm.elements.pointAddress.focus();
            return;
        }
        if (point && !patient && !collection(window.MdtMadridSamurIncidentCodes).some(entry => entry.code === code)) {
            unitFeedback.textContent = 'Selecciona un código inicial del catálogo.';
            return;
        }
        const current = version;
        const resource = unit;
        savingUnit = unitSubmit.disabled = patientPsa.disabled = true;
        unitFeedback.textContent = 'Guardando…';
        try {
            const endpoint = imv ? 'steSamurRegisterImvPatient' : point ? 'steSamurCreateFleetIncident' : 'steSamurSetFleetUnitState';
            const result = await request(endpoint, {
                resourceId: resource.id, incidentId: imv?.incident.id ?? (psaZone ? resource.incident.id : undefined),
                state, code, requestId: unitToken, comment, pathology, pointAddress,
                expectedIncidentId: resource.incident?.id || '',
                zoneId: point && !patient ? operationalData?.zones.find(zone => zone.number >= 2 && zone.number === resource.zone)?.id : undefined,
                psaMode: psaZone ? 'patient' : deployPsa ? 'deploy' : undefined,
                psaZone: psaZone?.number ?? (deployPsa ? resource.zone : undefined)
            });
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido actualizar la unidad.');
            if (point) incidentId = imv ? imv.incident.id : result.id;
            unitDialog.close();
            if (patient) {
                const terminal = imv ? 'recurso' : 'PSA';
                const tetra = {
                    sent: ' Aviso enviado por TETRA al ' + terminal + '.',
                    unavailable: ' El TETRA del ' + terminal + ' no está disponible.',
                    unconfigured: ' El ' + terminal + ' no tiene TETRA configurado.'
                };
                const registered = imv ? 'Paciente n.º ' + result.patientNumber : 'Aviso ' + result.id;
                const tetraStatus = resource.practice ? '' : (tetra[result.tetra] || '');
                feedback(registered + ' registrado · Informe ' + result.reportNumber + '.' + tetraStatus);
            } else if (deployPsa) {
                feedback(resource.id + ' operativo · Aviso de despliegue ' + result.id + '.');
            } else if (state === 'espera') {
                feedback((resource.number || resource.id) + ' movido a Espera de C0.');
            } else {
                feedback(point ? 'Aviso ' + result.id + ' creado y asignado a ' + (resource.number || resource.id) + '.'
                    : 'Estado actualizado para ' + (resource.number || resource.id) + '.');
            }
            refresh();
        } catch (error) {
            if (version === current) unitFeedback.textContent = error.message;
        } finally {
            if (version === current) savingUnit = unitSubmit.disabled = patientPsa.disabled = false;
        }
    });

    function cancelAssignment() {
        const resource = selectedResource();
        if (!session?.permissions?.dispatch || assigning || !resource?.incident) {
            feedback('Selecciona un recurso con un aviso asignado y permiso de despacho.', true);
            return;
        }
        cancellation = resource;
        byId('ste-fleet-cancel-text').textContent = '¿Anular la asignación del aviso ' + resource.incident.id
            + ' para el recurso ' + (resource.number || resource.id) + '?';
        cancelDialog.showModal();
    }

    byId('ste-fleet-cancel-form').addEventListener('submit', event => {
        event.preventDefault();
        const resource = cancellation;
        cancelDialog.close();
        if (!resource) return;
        performResourceAction('steSamurCancelFleetAssignment', { resourceId: resource.id, incidentId: resource.incident.id },
            'Anulando asignación…', 'Asignación anulada para ' + (resource.number || resource.id) + '.');
    });


    const clave29Dialog = byId('ste-fleet-clave29-dialog');
    let clave29Target = null;

    function askClave29(resource) {
        const incident = resource?.incident;
        if (!canUpdateAssignedResource(resource) || !incident || collection(incident.clave29).includes(resource.id)
            || choosingIncident || clave29Dialog.open) return;
        clave29Target = { resourceId: resource.id, incidentId: incident.id };
        byId('ste-fleet-clave29-context').textContent = 'Vehículo ' + (resource.number || resource.id)
            + ' · Aviso ' + incident.id + ' · Paciente no localizado';
        clave29Dialog.showModal();
    }

    byId('ste-fleet-clave29-form').addEventListener('submit', event => {
        event.preventDefault();
        const target = clave29Target;
        clave29Dialog.close();
        if (!target || assigning) return;
        const resource = resources.find(item => item.id === target.resourceId);
        if (!canUpdateAssignedResource(resource) || resource.incident.id !== target.incidentId) {
            feedback('El recurso ha cambiado de aviso.', true);
            return;
        }
        performResourceAction('steSamurMarkClave29', target, 'Registrando Clave 29…',
            'Clave 29 registrada para ' + (resource.number || resource.id) + '.');
    });

    for (const [modal, busy] of [
        [unitDialog, () => savingUnit], [imvDialog, () => savingImv],
        [cancelDialog], [clave29Dialog], [imvRoster]
    ]) {
        modal.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (!busy?.()) modal.close();
        });
        modal.addEventListener('cancel', event => {
            if (busy?.()) event.preventDefault();
        });
    }


    const reportDialog = byId('ste-fleet-report-dialog');
    const reportForm = byId('ste-fleet-report-form');
    const reportText = byId('ste-fleet-report-text');
    const reportSubmit = reportForm.querySelector('button[type="submit"]');
    const reportClose = byId('ste-fleet-report-close');
    const reportHistory = byId('ste-fleet-report-history');
    const reportStatus = byId('ste-fleet-report-feedback');
    let reportTarget = null;
    let reportBusy = false;
    let lastReportAttempt = null;

    function setReportBusy(busy) {
        reportBusy = busy;
        reportSubmit.disabled = busy || !reportText.value.trim();
        reportClose.disabled = busy && reportText.disabled;
    }

    function reportMessage(message = '', error = false) {
        reportStatus.textContent = message;
        reportStatus.dataset.error = String(error);
    }

    function renderReportComments(comments) {
        const entries = collection(comments).map(comment => {
            const item = node('article');
            const author = [reportDate(comment), comment.author, comment.resourceId].filter(Boolean).join(' · ');
            item.append(node('header', author), node('p', comment.text));
            return item;
        });
        reportHistory.replaceChildren(...(entries.length ? entries : [node('p', 'Sin comentarios registrados.')]));
        reportHistory.scrollTop = reportHistory.scrollHeight;
    }

    async function loadReportComments(target) {
        const result = await request('steSamurReportComments', target);
        if (!result.ok) throw new Error(result.reason || 'No se ha podido consultar el historial.');
        if (reportTarget === target && reportDialog.open) renderReportComments(result.comments);
    }

    async function openReport(resource, readOnly = false) {
        if (!isVisible() || !resource?.incident || reportDialog.open || dialog.open || unitDialog.open || cancelDialog.open) return;
        const target = { incidentId: resource.incident.id, resourceId: resource.id };
        reportTarget = target;
        lastReportAttempt = null;
        byId('ste-fleet-report-title').textContent = readOnly ? 'Comentarios del aviso' : 'Comentario al informe';
        reportText.value = '';
        reportText.hidden = reportSubmit.hidden = readOnly;
        reportText.disabled = false;
        reportHistory.replaceChildren(node('p', 'Consultando historial…'));
        reportMessage();
        byId('ste-fleet-report-reference').textContent = 'SU ' + shortIncidentNumber(target.incidentId)
            + ' · Aviso ' + target.incidentId + ' · Recurso ' + (resource.number || resource.id);
        setReportBusy(true);
        reportDialog.showModal();
        (readOnly ? reportHistory : reportText).focus();
        try {
            await loadReportComments(target);
        } catch (error) {
            if (reportTarget === target && reportDialog.open) {
                reportHistory.replaceChildren();
                reportMessage(error.message, true);
            }
        } finally {
            if (reportTarget === target && reportDialog.open) setReportBusy(false);
        }
    }

    reportText.addEventListener('input', () => setReportBusy(reportBusy));
    reportForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!reportTarget || reportSubmit.disabled) return;
        const target = reportTarget;
        const comment = reportText.value.trim();
        if (lastReportAttempt?.comment !== comment) {
            lastReportAttempt = { comment, requestId: Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-') };
        }
        reportText.disabled = true;
        setReportBusy(true);
        reportMessage('Registrando comentario…');
        let saved = false;
        try {
            const result = await request('steSamurAddReportComment', { ...target, ...lastReportAttempt });
            if (reportTarget !== target || !reportDialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido registrar el comentario.');
            saved = true;
            reportText.value = '';
            lastReportAttempt = null;
            await loadReportComments(target);
            if (reportTarget === target && reportDialog.open) reportMessage('Comentario registrado.');
        } catch (error) {
            if (reportTarget === target && reportDialog.open) {
                const message = saved ? 'Comentario registrado. El historial se actualizará al volver a abrirlo.'
                    : error.name === 'AbortError' ? 'El MDT no ha confirmado el envío. Puedes reintentarlo.' : error.message;
                reportMessage(message, !saved);
            }
        } finally {
            if (reportTarget === target && reportDialog.open) {
                reportText.disabled = false;
                setReportBusy(false);
                reportText.focus();
            }
        }
    });
    reportClose.addEventListener('click', () => reportDialog.close());
    reportDialog.addEventListener('close', () => {
        if (!reportDialog.open) reportTarget = null;
    });
    reportDialog.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (!reportClose.disabled) reportDialog.close();
    });
    reportDialog.addEventListener('cancel', event => {
        if (reportClose.disabled) event.preventDefault();
    });


    const destinationDialog = byId('ste-fleet-destination-dialog');
    const destinationForm = byId('ste-fleet-destination-form');
    const destinationFields = destinationForm.elements;
    const destinationSave = byId('ste-fleet-destination-save');
    const destinationTetra = byId('ste-fleet-destination-tetra');
    const destinationClose = byId('ste-fleet-destination-close');
    const destinationStatus = byId('ste-fleet-destination-feedback');
    const destinationInputs = {
        public: destinationFields.publicHospital,
        private: destinationFields.privateHospital,
        other: destinationFields.other
    };
    let destinationTarget = null;
    let destinationSaving = false;
    let destinationAttempt = null;

    for (const kind of ['public', 'private']) {
        const input = destinationInputs[kind];
        input.add(new Option('', ''));
        for (const hospital of hospitalCatalog[kind]) input.add(new Option(hospital.name, hospital.code));
    }

    function updateDestinationControls() {
        const current = destinationInputs[destinationFields.destinationKind.value];
        for (const input of Object.values(destinationInputs)) input.disabled = destinationSaving;
        for (const input of destinationForm.querySelectorAll('input:is([type="radio"],[type="checkbox"])')) {
            input.disabled = destinationSaving;
        }
        destinationSave.disabled = destinationSaving || !current.value.trim();
        destinationTetra.disabled = destinationSave.disabled || !session?.tetra || destinationTarget?.manualRadio;
        destinationTetra.hidden = Boolean(destinationTarget?.manualRadio);
        destinationTetra.title = session?.tetra ? '' : 'Puesto configurado sin TETRA';
        destinationClose.disabled = destinationSaving;
    }

    function showDestination(resource) {
        if (!isVisible() || destinationDialog.open) return;
        destinationTarget = { incidentId: resource.incident.id, resourceId: resource.id, manualRadio: resource.manualRadioKeys };
        destinationAttempt = null;
        destinationForm.reset();
        const previous = resource.destination || (resource.hospital && hospitalDestination(resource.hospital));
        if (previous) {
            destinationFields.destinationKind.value = previous.kind || 'public';
            destinationInputs[destinationFields.destinationKind.value].value = previous.kind === 'other' ? previous.name : previous.code;
            for (const option of destinationForm.querySelectorAll('[name="destinationFlag"]')) {
                option.checked = collection(previous.flags).includes(option.value);
            }
        } else if (resource.hospital) {
            destinationFields.destinationKind.value = 'other';
            destinationInputs.other.value = resource.hospital;
        }
        destinationStatus.textContent = resource.manualRadioKeys?'Marca el destino y comunícalo por voz en la Motorola.':'';
        byId('ste-fleet-destination-context').textContent = 'Vehículo ' + (resource.number || resource.id)
            + ' · Aviso ' + resource.incident.id;
        updateDestinationControls();
        destinationDialog.showModal();
        destinationInputs[destinationFields.destinationKind.value].focus();
    }

    function openDestination(resource) {
        if (canUpdateAssignedResource(resource) && !choosingIncident) showDestination(resource);
    }

    function changeStage(resource, action, expectedStage = currentFleetStage(resource)) {
        if (resource.manualRadioKeys && action === 'forward') {
            if (resource.radioKey) markRadioKey(resource, resource.radioKey);
            return;
        }
        const next = expectedStage + (action === 'back' ? -1 : 1);
        const openHospital = action === 'forward' && next === 4 ? () => showDestination(resource) : undefined;
        return performResourceAction('steSamurChangeFleetStage', {
            action, expectedStage, resourceId: resource.id, incidentId: resource.incident.id
        }, 'Registrando C' + next + '…', 'C' + next + ' registrado para ' + (resource.number || resource.id) + '.', openHospital);
    }

    function markRadioKey(resource, key) {
        if (!resource?.manualRadioKeys || resource.radioKey !== key || !canUpdateAssignedResource(resource)) return;
        return performResourceAction('steSamurChangeFleetStage', {
            action: 'mark_radio_key', key, resourceId: resource.id, incidentId: resource.incident.id
        }, 'Registrando ' + key + '…', key + ' registrada para ' + (resource.number || resource.id) + '.');
    }

    function openBaseMenu(resource) {
        if (!resource?.incident || choosingIncident || baseDialog.open) return;
        if (!canUpdateAssignedResource(resource)) {
            if (!assignmentIncidentId && !assigning) feedback('Este puesto no puede cambiar la clave o el demandante.', true);
            return;
        }
        const stage = currentFleetStage(resource);
        baseTarget = { resource, stage };
        stageBack.disabled = stage <= 1;
        stageBack.title = stage <= 1 ? 'C1 es la primera clave del aviso' : 'Volver de C' + stage + ' a C' + (stage - 1);
        callerEdit.disabled = !session.permissions.dispatch;
        callerForm.hidden = true;
        baseOptions.hidden = false;
        byId('ste-fleet-base-title').textContent = 'Elija una opción';
        baseDialog.showModal();
        (baseOptions.querySelector('button:enabled'))?.focus();
    }

    for (const option of byId('ste-manual-form').elements.caller.options) {
        if (option.value) byId('ste-fleet-caller-list').append(option.cloneNode(true));
    }

    stageBack.addEventListener('click', () => {
        if (!baseTarget || assigning) return;
        const { resource, stage } = baseTarget;
        baseDialog.close();
        changeStage(resource, 'back', stage);
    });
    callerEdit.addEventListener('click', () => {
        if (!baseTarget || !session.permissions.dispatch) return;
        byId('ste-fleet-base-title').textContent = 'Cambiar el demandante del aviso';
        callerInput.value = baseTarget.resource.incident.caller || '';
        byId('ste-fleet-caller-feedback').textContent = '';
        baseOptions.hidden = true;
        callerForm.hidden = false;
        callerInput.focus();
        callerInput.select();
    });
    byId('ste-fleet-base-close').addEventListener('click', () => baseDialog.close());
    callerClose.addEventListener('click', () => baseDialog.close());
    baseDialog.addEventListener('cancel', event => { if (savingCaller) event.preventDefault(); });
    callerForm.addEventListener('submit', async event => {
        event.preventDefault();
        const caller = callerInput.value.trim();
        if (!baseTarget || !caller || assigning || savingCaller) return;
        const { resource } = baseTarget;
        const current = version;
        const status = byId('ste-fleet-caller-feedback');
        savingCaller = callerInput.disabled = callerSubmit.disabled = callerClose.disabled = true;
        status.textContent = '';
        try {
            const result = await request('steSamurChangeFleetStage', {
                action: 'caller', caller, resourceId: resource.id, incidentId: resource.incident.id
            });
            if (version !== current || !baseDialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido cambiar el demandante.');
            baseDialog.close();
            feedback('Demandante actualizado.');
            refresh();
        } catch (error) {
            if (version === current && baseDialog.open) {
                status.dataset.error = 'true';
                status.textContent = error.message;
            }
        } finally {
            if (version === current) savingCaller = callerInput.disabled = callerSubmit.disabled = callerClose.disabled = false;
        }
    });

    window.addEventListener('mdt-preview-refresh', () => {
        if (session && document.body.dataset.mdtProgram === 'ste') void refresh();
    });
    function selectDestinationField(event) {
        const kind = Object.keys(destinationInputs).find(key => destinationInputs[key] === event.target);
        if (kind && !destinationSaving) destinationFields.destinationKind.value = kind;
        updateDestinationControls();
    }

    destinationForm.addEventListener('pointerdown', selectDestinationField);
    destinationForm.addEventListener('input', selectDestinationField);
    destinationForm.addEventListener('change', selectDestinationField);
    destinationForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!destinationTarget || destinationSaving || assigning || destinationSave.disabled) return;
        const sendTetra = event.submitter === destinationTetra;
        if (sendTetra && destinationTetra.disabled) return;
        const kind = destinationFields.destinationKind.value;
        const flags = Array.from(destinationForm.querySelectorAll('[name="destinationFlag"]:checked'), input => input.value);
        const data = { ...destinationTarget, action: 'destination', kind, value: destinationInputs[kind].value.trim(), flags, sendTetra };
        const content = JSON.stringify(data);
        if (destinationAttempt?.content !== content) {
            destinationAttempt = { content, id: Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-') };
        }
        const target = destinationTarget;
        destinationSaving = true;
        updateDestinationControls();
        destinationStatus.dataset.error = 'false';
        destinationStatus.textContent = 'Guardando destino…';
        try {
            const result = await request('steSamurSetFleetDestination', { ...data, requestId: destinationAttempt.id });
            if (destinationTarget !== target || !destinationDialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el destino.');
            destinationDialog.close();
            const status = result.message || (result.delivered > 0 ? 'Destino guardado y enviado por TETRA.'
                : result.delivered === 0 ? 'Destino guardado. No hay terminales TETRA disponibles en el recurso.' : 'Destino guardado.');
            feedback(status);
            refresh();
        } catch (error) {
            if (destinationTarget === target && destinationDialog.open) {
                destinationStatus.dataset.error = 'true';
                destinationStatus.textContent = error.name === 'AbortError' ? 'El MDT no ha confirmado el destino. Puedes reintentarlo.' : error.message;
            }
        } finally {
            if (destinationTarget === target) {
                destinationSaving = false;
                updateDestinationControls();
            }
        }
    });
    destinationClose.addEventListener('click', () => { if (!destinationSaving) destinationDialog.close(); });
    destinationDialog.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (!destinationSaving) destinationDialog.close();
    });
    destinationDialog.addEventListener('cancel', event => {
        if (destinationSaving) event.preventDefault();
    });

    panel.addEventListener('dblclick', event => {
        const workspace = event.target.closest('[data-imv-workspace]');
        if (workspace && !event.target.closest('button, input, select, textarea, a, thead')
            && (!event.target.closest('tr[data-fleet-resource]') || event.target.closest('.ste-fleet-spacer'))) {
            return openImvPatient(workspace.dataset.imvWorkspace);
        }
        if (event.target.closest('[data-ste-tetra-antenna]')) return openTetra();
        const external = event.target.closest('[data-fleet-external-incident]');
        if (external) return showDetail(external.dataset.fleetExternalIncident, '112');
        const reportNumber = event.target.closest('[data-fleet-shortcut-report]');
        if (reportNumber) {
            const resource = resources.find(item => item.id === reportNumber.dataset.fleetShortcutReport);
            if (resource?.incident) showCallerPhone(resource.incident.id);
            return;
        }
        const base = event.target.closest('[data-fleet-base-unit]');
        if (base) return openBaseMenu(resources.find(item => item.id === base.dataset.fleetBaseUnit));
        const c0 = event.target.closest('[data-fleet-c0]');
        if (c0) return openPatientClosure(resources.find(item => item.id === c0.dataset.fleetC0));
        const destination = event.target.closest('[data-fleet-destination]');
        if (destination) return openDestination(resources.find(item => item.id === destination.dataset.fleetDestination));
        const c3 = event.target.closest('[data-fleet-clave29]');
        if (c3) return askClave29(resources.find(item => item.id === c3.dataset.fleetClave29));
        const report = event.target.closest('[data-fleet-report]');
        if (report) return openReport(resources.find(item => item.id === report.dataset.fleetReport));
        const number = event.target.closest('[data-fleet-select-resource]');
        if (number) {
            const resource = resources.find(item => item.id === number.dataset.fleetSelectResource);
            if (!choosingIncident && operationalView && resource?.isPsa) {
                if (!resource.incident) return openUnit(resource, 'point');
                if (resource.incident.psaDeployment) {
                    return openPsaPatient({ number: resource.zone, label: 'Zona ' + (resource.zone - 1) }, resource.id);
                }
            }
            if (!resource?.incident) return openUnit(resource);
            if (!canUpdateAssignedResource(resource) || choosingIncident) return;
            if (currentFleetStage(resource) === 5 && !resource.manualRadioKeys) openPatientClosure(resource);
            else changeStage(resource, 'forward');
        }
    });

    function tetraFeedback(message = '', error = false) {
        const status = byId('ste-fleet-tetra-feedback');
        status.textContent = message;
        status.dataset.error = String(error);
    }

    function updateTetraForm() {
        const length = encoder.encode(tetraMessage.value.trim()).length;
        tetraUnit.disabled = tetraIssi.disabled = tetraMessage.disabled = tetraClose.disabled = tetraSending;
        const issi = tetraIssi.value.trim();
        const recipient = issi ? /^\d{1,12}$/.test(issi) : Boolean(tetraUnit.value);
        tetraSend.disabled = tetraSending || !recipient || length === 0 || length > tetraByteLimit;
        tetraResend.disabled = tetraSending || !tetraUnit.value;
        return length <= tetraByteLimit;
    }

    function updateTetraDraft() {
        const withinLimit = updateTetraForm();
        tetraFeedback(withinLimit ? '' : 'El mensaje no puede superar los 500 bytes.', !withinLimit);
    }

    function openTetra(dragged) {
        if (tetraDialog.open) return;
        if (!canSendTetra()) {
            feedback(session?.tetra ? 'Tu puesto no puede enviar mensajes TETRA.' : 'Este puesto está configurado sin TETRA.', true);
            return;
        }
        const attached = dragged && dragged.kind !== 'report';
        const candidates = resources.filter(resource => !excludedFromService(resource)
            && (!dragged?.resourceId || resource.id === dragged.resourceId)
            && (!attached || (resource.incident?.id === dragged.incidentId && !resource.incident.closed && !resource.incident.declined)));
        if (dragged && !candidates.length) {
            feedback('El aviso no tiene una unidad asignada disponible para TETRA.', true);
            return;
        }
        tetraIncidentId = attached ? dragged.incidentId : '';
        const context = byId('ste-fleet-tetra-context');
        const incident = attached && candidates[0].incident;
        context.hidden = !incident;
        context.textContent = incident ? [incident.id, incident.code, incident.address].filter(Boolean).join(' · ') : '';
        tetraResend.hidden = !incident;
        tetraSend.textContent = incident ? 'Enviar comentario' : 'Enviar mensaje';
        tetraForm.reset();
        if (incident) {
            const heading = ['Aviso ' + incident.id, incident.code].filter(Boolean).join(' · ');
            const original = [heading, incident.address, incident.description].filter(Boolean).join('\n');
            const bytes = encoder.encode(original).subarray(0, tetraByteLimit);
            tetraMessage.value = new TextDecoder().decode(bytes).replace(/\uFFFD$/, '');
        }
        byId('ste-fleet-tetra-number').hidden = Boolean(dragged);
        candidates.sort((a, b) => collator.compare(a.number || a.id, b.number || b.id));
        const blank = new Option('Seleccione una unidad', '');
        tetraUnit.replaceChildren(blank, ...candidates.map(resource => new Option(
            resource.number && resource.number !== resource.id ? resource.number + ' · ' + resource.id : resource.id, resource.id)));
        if (dragged && candidates.length === 1) tetraUnit.value = candidates[0].id;
        updateTetraDraft();
        tetraDialog.showModal();
        (dragged ? (tetraUnit.value ? tetraMessage : tetraUnit) : tetraIssi).focus();
    }

    function trashFeedback(message = '', error = false) {
        const status = byId('ste-fleet-trash-feedback');
        status.textContent = message;
        status.dataset.error = String(error);
    }

    function renderTrash() {
        const rows = trashIncidents.map(incident => {
            const row = node('tr');
            const unavailable = Boolean(incident.closed || incident.declined);
            row.classList.toggle('ste-fleet-trash-unavailable', unavailable);
            row.classList.toggle('is-selected', trashSelected.has(incident.id));
            const selector = cell();
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.value = incident.id;
            check.checked = trashSelected.has(incident.id);
            check.disabled = unavailable || trashBusy;
            check.setAttribute('aria-label', 'Recuperar aviso ' + incident.id);
            const toggle = node('label');
            toggle.append(check);
            selector.append(toggle);
            const description = unavailable ? [incident.status, incident.description].filter(Boolean).join(' · ') : incident.description;
            row.append(selector, cell(incident.code), cell(incident.address), cell(incident.district),
                cell(incident.caller), cell(description));
            return row;
        });
        trashRows.replaceChildren(...(rows.length ? rows : [emptyRow(trashBusy ? 'Cargando avisos…' : 'La papelera está vacía.', 6)]));
        updateTrashControls();
    }

    function updateTrashControls() {
        trashAccept.disabled = trashBusy || !trashSelected.size;
        trashClose.disabled = trashBusy;
        trashMore.hidden = !trashCursor;
        trashMore.disabled = trashBusy;
        for (const check of trashRows.querySelectorAll('input')) {
            check.disabled = trashBusy || check.closest('tr').classList.contains('ste-fleet-trash-unavailable');
        }
    }

    async function loadTrash(before) {
        if (trashBusy || !canManageTrash()) return;
        const current = trashVersion;
        trashBusy = true;
        renderTrash();
        trashFeedback();
        try {
            const result = await request('steSamurTrashList', before ? { before } : {});
            if (current !== trashVersion) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido cargar la papelera.');
            const previous = new Set(trashIncidents.map(incident => incident.id));
            trashIncidents.push(...collection(result.incidents).filter(incident => !previous.has(incident.id)));
            trashCursor = result.before || '';
        } catch (error) {
            if (current === trashVersion) trashFeedback(error.message, true);
        } finally {
            if (current === trashVersion) {
                trashBusy = false;
                renderTrash();
            }
        }
    }

    function openTrash() {
        if (!canManageTrash() || trashDialog.open) return;
        trashVersion++;
        trashIncidents = [];
        trashCursor = '';
        trashSelected.clear();
        trashDialog.querySelector('.ste-fleet-trash-scroll').scrollTop = 0;
        trashDialog.showModal();
        loadTrash();
    }

    async function discardIncident(id) {
        if (!canManageTrash() || !id || assignmentIncidentId || assigning) return;
        const current = version;
        try {
            const result = await request('steSamurTrashIncident', { incidentId: id });
            if (current !== version) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido enviar el aviso a la papelera.');
            incidents = incidents.filter(incident => incident.id !== id);
            if (incidentId === id) {
                incidentId = '';
                filters.delete('near');
            }
            if (filter === 'near') gridScroll.scrollTop = 0;
            render();
            feedback('Aviso enviado a la papelera.');
            refresh();
        } catch (error) {
            if (current === version) feedback(error.message, true);
        }
    }

    trashRows.addEventListener('change', event => {
        const check = event.target;
        if (check.type !== 'checkbox' || trashBusy) return;
        if (check.checked && trashSelected.size >= trashBatchLimit) {
            check.checked = false;
            trashFeedback('Puedes recuperar hasta ' + trashBatchLimit + ' avisos cada vez.', true);
            return;
        }
        if (check.checked) trashSelected.add(check.value);
        else trashSelected.delete(check.value);
        check.closest('tr').classList.toggle('is-selected', check.checked);
        updateTrashControls();
        trashFeedback(trashSelected.size ? trashSelected.size + ' seleccionados' : '');
    });
    trashMore.addEventListener('click', () => loadTrash(trashCursor));
    trashClose.addEventListener('click', () => trashDialog.close());
    trashDialog.addEventListener('cancel', event => { if (trashBusy) event.preventDefault(); });
    trashForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (trashBusy || !trashSelected.size) return;
        const current = trashVersion;
        trashBusy = true;
        updateTrashControls();
        trashFeedback('Recuperando avisos…');
        try {
            const result = await request('steSamurRestoreIncidents', { incidentIds: [...trashSelected] });
            if (current !== trashVersion) return;
            if (!result.ok) throw new Error(result.reason || 'No se han podido recuperar los avisos.');
            const restored = new Set(collection(result.restored));
            const skipped = collection(result.skipped);
            trashIncidents = trashIncidents.filter(incident => !restored.has(incident.id));
            for (const id of restored) trashSelected.delete(id);
            const message = restored.size === 1 ? 'Aviso recuperado.' : restored.size + ' avisos recuperados.';
            if (skipped.length) {
                trashFeedback(message + ' ' + skipped[0].reason, true);
            } else {
                trashDialog.close();
                feedback(message);
            }
            if (restored.size) refresh();
        } catch (error) {
            if (current === trashVersion) trashFeedback(error.message, true);
        } finally {
            if (current === trashVersion) {
                trashBusy = false;
                renderTrash();
            }
        }
    });

    function finishIncidentDrag() {
        const pointer = fleetPointer;
        fleetPointer = incidentDrag = null;
        setShortcutDrop(null);
        panel.classList.remove('is-fleet-dragging');
        if (pointer && panel.hasPointerCapture(pointer.id)) panel.releasePointerCapture(pointer.id);
        if (dragRenderPending) {
            dragRenderPending = false;
            render();
        }
    }

    function tetraAddress(element) {
        return { kind: 'address', incidentId: element.dataset.fleetTetraAddress, resourceId: element.dataset.fleetTetraUnit };
    }

    function shortcutSource(element) {
        const address = element.closest('[data-fleet-tetra-address]');
        if (address) return { ...tetraAddress(address), origin: address };

        const unit = element.closest('[data-fleet-shortcut-unit]');
        const report = element.closest('[data-fleet-shortcut-report].can-drag');
        if (unit || report) {
            const id = unit?.dataset.fleetShortcutUnit || report.dataset.fleetShortcutReport;
            const resource = resources.find(item => item.id === id);
            if (resource) return { kind: unit ? 'unit' : 'report', resourceId: id, incidentId: resource.incident?.id };
        }

        const row = element.closest('[data-fleet-incident].can-discard');
        const control = element.closest('button');
        if (row && (!control || control.matches('[data-fleet-select-incident]'))) {
            return { kind: 'incident', incidentId: row.dataset.fleetIncident };
        }
        return null;
    }

    function dropAction(element, drag) {
        if (!element || !panel.contains(element)) return null;
        if (antenna.contains(element) && drag.kind !== 'incident') {
            return { element: antenna, className: 'is-tetra-drop-target', run: () => {
                if (drag.kind !== 'unit') return openTetra(drag);
                const resource = resources.find(item => item.id === drag.resourceId);
                if (resource) showShortcut('Comunicaciones de ' + (resource.number || resource.id), [
                    ['TETRA portátil 1', resource.tetra1], ['TETRA portátil 2', resource.tetra2], ['Móvil', resource.mobile]
                ]);
            } };
        }
        if (trashDrop.contains(element) && ['address', 'incident'].includes(drag.kind)) {
            return { element: trashDrop, className: 'is-trash-drop-target', run: () => {
                if (!canManageTrash()) return feedback('Este puesto no puede enviar avisos a la papelera.', true);
                discardIncident(drag.incidentId);
            } };
        }
        if (nearControl.contains(element) && drag.kind === 'unit') {
            return { element: nearControl, className: 'is-fleet-drop-target', run: () => showFleetGps(drag.resourceId) };
        }
        if (routeControl.contains(element) && drag.kind === 'address') {
            return { element: routeControl, className: 'is-fleet-drop-target', run: () => showFleetRoute(drag) };
        }
        if (drag.kind === 'unit' && drag.incidentId) {
            const unit = element.closest('[data-fleet-shortcut-unit]');
            if (unit && unit.dataset.fleetShortcutUnit !== drag.resourceId) {
                const targetId = unit.dataset.fleetShortcutUnit;
                return { element: unit, className: 'is-fleet-drop-target', run: () => {
                    if (!session?.permissions?.dispatch) return feedback('Transferir el aviso requiere permiso de despacho.', true);
                    performResourceAction('steSamurTransferFleetIncident', {
                        resourceId: drag.resourceId, targetId, incidentId: drag.incidentId
                    }, 'Transfiriendo aviso…', 'Aviso transferido a ' + targetId + '.');
                } };
            }
        }
        if (drag.kind === 'address') {
            const address = element.closest('[data-fleet-tetra-address]');
            if (address && address !== drag.origin) {
                return { element: address, className: 'is-fleet-drop-target', run: () => {
                    if (!session?.permissions?.dispatch) return feedback('Duplicar el aviso requiere permiso de despacho.', true);
                    const requestId = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
                    performResourceAction('steSamurCreateFleetIncident', { duplicateId: drag.incidentId, requestId },
                        'Duplicando aviso…', 'Aviso duplicado en TAS.');
                } };
            }
        }
        return null;
    }

    function setShortcutDrop(target) {
        if (shortcutDrop?.element === target?.element) return;
        if (shortcutDrop) shortcutDrop.element.classList.remove(shortcutDrop.className);
        shortcutDrop = target;
        if (target) target.element.classList.add(target.className);
    }

    panel.addEventListener('pointerdown', event => {
        ignoreDragClick = false;
        if (event.button !== 0 || !event.isPrimary || operationalView || assigning || assignmentIncidentId
            || event.target.closest('dialog, input, textarea, select')) return;
        const drag = shortcutSource(event.target);
        if (drag) fleetPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, drag };
    });

    window.addEventListener('pointermove', event => {
        if (fleetPointer?.id !== event.pointerId) return;
        if (!isVisible()) return finishIncidentDrag();
        if (!incidentDrag) {
            if (Math.hypot(event.clientX - fleetPointer.x, event.clientY - fleetPointer.y) < 6) return;
            incidentDrag = fleetPointer.drag;
            panel.classList.add('is-fleet-dragging');
            panel.setPointerCapture(event.pointerId);
        }
        setShortcutDrop(dropAction(document.elementFromPoint(event.clientX, event.clientY), incidentDrag));
    });

    window.addEventListener('pointerup', event => {
        if (fleetPointer?.id !== event.pointerId || event.button !== 0) return;
        const drag = incidentDrag;
        if (!drag) {
            fleetPointer = null;
            if (dragRenderPending) requestAnimationFrame(() => {
                if (!fleetPointer && dragRenderPending) finishIncidentDrag();
            });
            return;
        }
        const target = dropAction(document.elementFromPoint(event.clientX, event.clientY), drag);
        ignoreDragClick = true;
        finishIncidentDrag();
        target?.run();
    });
    for (const event of ['pointercancel', 'lostpointercapture']) {
        panel.addEventListener(event, e => {
            if (fleetPointer?.id === e.pointerId) finishIncidentDrag();
        });
    }
    window.addEventListener('blur', () => { if (fleetPointer) finishIncidentDrag(); });

    tetraUnit.addEventListener('change', () => { if (tetraUnit.value) tetraIssi.value = ''; updateTetraDraft(); });
    tetraIssi.addEventListener('input', () => { if (tetraIssi.value.trim()) tetraUnit.value = ''; updateTetraDraft(); });
    tetraMessage.addEventListener('input', updateTetraDraft);
    tetraClose.addEventListener('click', () => tetraDialog.close());
    tetraDialog.addEventListener('cancel', event => { if (tetraSending) event.preventDefault(); });
    tetraForm.addEventListener('submit', async event => {
        event.preventDefault();
        const action = event.submitter?.value || 'message';
        if (tetraSending || (action === 'resend' ? tetraResend.hidden || tetraResend.disabled : tetraSend.disabled)) return;
        const message = action === 'resend' ? '' : tetraMessage.value.trim();
        const target = resources.find(resource => resource.id === tetraUnit.value);
        const issi = tetraIssi.value.trim();
        const payload = issi ? { issi, action, message } : { resourceId: tetraUnit.value, action, message };
        if (tetraIncidentId) payload.incidentId = tetraIncidentId;
        const current = version;
        tetraSending = true;
        updateTetraForm();
        tetraFeedback('Enviando por TETRA…');
        try {
            const result = await request('steSamurSendTetra', payload);
            if (version !== current || !tetraDialog.open) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido enviar el mensaje.');
            const destinations = result.recipients || {};
            const sent = [destinations.vehicle && 'TETRA del vehículo', destinations.portable && 'portátil 1',
                destinations.crew > 0 && 'radios de la dotación'].filter(Boolean).join(' y ');
            tetraDialog.close();
            feedback('SDS para ' + (issi || target?.number || payload.resourceId) + ' · ' + sent + '.');
        } catch (error) {
            if (version === current && tetraDialog.open) tetraFeedback(error.message, true);
        } finally {
            if (version === current) {
                tetraSending = false;
                updateTetraForm();
            }
        }
    });

    function showShortcut(title, rows, resource = null) {
        if (shortcutDialog.open) return;
        noteTarget = resource;
        byId('ste-fleet-shortcut-title').textContent = title;
        byId('ste-fleet-shortcut-values').replaceChildren(...rows.flatMap(([label, value]) => [
            node('dt', label), node('dd', value || 'Sin registrar')
        ]));
        shortcutNoteForm.hidden = !resource;
        shortcutNoteForm.elements.note.value = resource?.help || '';
        shortcutClose.disabled = false;
        byId('ste-fleet-shortcut-feedback').textContent = '';
        shortcutDialog.showModal();
        (resource ? shortcutNoteForm.elements.note : shortcutClose).focus();
    }

    async function showCallerPhone(id) {
        const current = version;
        try {
            const result = await request('steSamurFleetIncident', { incidentId: id });
            if (current !== version || !isVisible()) return;
            if (!result.ok) throw new Error(result.reason);
            showShortcut('Teléfono del demandante', [
                ['Aviso', id], ['Demandante', result.incident.caller], ['Teléfono', result.incident.phone]
            ]);
        } catch (error) {
            if (current === version) feedback(error.message || 'No se ha podido consultar el teléfono.', true);
        }
    }

    async function showFleetGps(resourceId, noticeId) {
        const current = version;
        try {
            const result = await request('steSamurFleetMap', { resourceId, incidentId: noticeId });
            if (current !== version) return;
            if (!result.ok) throw new Error(result.reason);
            window.abrirMapaGPS(result.point?.[1] ?? null, result.point?.[0] ?? null);
        } catch (error) {
            if (current === version) feedback(error.message || 'No se ha podido abrir el GPS.', true);
        }
    }

    function showFleetRoute(target) {
        const linked = resources.filter(item => item.incident?.id === target.incidentId);
        const selected = linked.find(item => item.id === resourceId);
        const unit = target.resourceId || selected?.id
            || (linked.length === 1 ? linked[0].id : linked.length === 0 ? resourceId : '');
        if (!unit) return feedback('Selecciona la unidad para trazar una ruta al aviso.', true);
        showFleetGps(unit, target.incidentId);
    }

    shortcutClose.addEventListener('click', () => shortcutDialog.close());
    shortcutDialog.addEventListener('cancel', event => { if (savingNote) event.preventDefault(); });
    shortcutNoteForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!noteTarget || savingNote) return;
        const current = version;
        const submit = shortcutNoteForm.querySelector('button[type="submit"]');
        savingNote = shortcutClose.disabled = submit.disabled = true;
        try {
            const result = await request('steSamurSaveFleetNote', { resourceId: noteTarget.id, note: shortcutNoteForm.elements.note.value.trim() });
            if (current !== version || !shortcutDialog.open) return;
            if (!result.ok) throw new Error(result.reason);
            shortcutDialog.close();
            feedback('Nota de la unidad guardada.');
            refresh();
        } catch (error) {
            if (current === version && shortcutDialog.open) byId('ste-fleet-shortcut-feedback').textContent =
                error.message || 'No se ha podido guardar la nota.';
        } finally {
            if (current === version) savingNote = shortcutClose.disabled = submit.disabled = false;
        }
    });

    function contextShortcut(element, shift) {
        const base = element.closest('[data-fleet-note-unit]');
        if (shift && base) {
            const resource = resources.find(item => item.id === base.dataset.fleetNoteUnit);
            if (resource) return () => showShortcut('Nota de ' + (resource.number || resource.id), [], resource);
        }
        const su = element.closest('[data-fleet-report]');
        if (su) return () => openReport(resources.find(item => item.id === su.dataset.fleetReport), true);
        const report = element.closest('[data-fleet-shortcut-report]');
        if (report) {
            const resource = resources.find(item => item.id === report.dataset.fleetShortcutReport);
            if (resource?.incident) return () => showDetail(resource.incident.id);
        }
        const number = element.closest('[data-fleet-select-resource]');
        if (number) return () => openUnit(resources.find(item => item.id === number.dataset.fleetSelectResource));
        return null;
    }

    panel.addEventListener('pointerup', event => {
        if (event.button === 2) contextShortcut(event.target, event.shiftKey)?.();
    });
    panel.addEventListener('contextmenu', event => {
        const action = contextShortcut(event.target, event.shiftKey);
        if (!action) return;
        event.preventDefault();
        if (event.button !== 2) action();
    });

    const commands = {
        'confirm-assignment': confirmAssignment,
        'confirm-assignment-voice': () => confirmAssignment('voice'),
        'cancel-pending-assignment': cancelPendingAssignment,
        'cancel-assignment': cancelAssignment,
        'close-cancel': () => cancelDialog.close(),
        'close-clave29': () => clave29Dialog.close(),
        'close-unit': () => { if (!savingUnit) unitDialog.close(); },
        relief: () => openUnit(selectedResource(), 'relevo'),
        imv: () => {
            const resource = selectedResource();
            const incident = selectedIncident() || resource?.incident;
            openImv(incident, 'activate', canJoinImv(resource, incident) ? resource : null);
        },
        'close-imv': closeImv,
        search: toggleQuery,
        bases: () => showOperationalZones(true),
        rdrp: () => openRdrp(),
        'close-rdrp': () => { if (!rdrpBusy) rdrpDialog.close(); },
        'back-to-fleet': () => showOperationalZones(false),
        refresh: () => refresh(true),
        up: () => moveSelection(-1),
        down: () => moveSelection(1),
        clear: clearFilters,
        edit: () => {
            if (assigning) return;
            if (assignmentIncidentId) cancelPendingAssignment();
            setEditMode(!choosingIncident);
        },
        recover: openTrash
    };

    panel.addEventListener('click', event => {
        if (ignoreDragClick && event.detail > 0) {
            ignoreDragClick = false;
            return;
        }
        const control = event.target.closest('button');
        const data = control?.dataset || {};
        if (control?.classList.contains('ste-fleet-window-close')) {
            const target = control.closest('dialog');
            // Respeta los mismos bloqueos que la cancelación con Escape.
            if (target?.open && target.dispatchEvent(new Event('cancel', { cancelable: true }))) target.close();
            return;
        }
        if (control === antenna) {
            if (event.detail === 0) openTetra();
            return;
        }
        if (data.fleetEditCode) {
            if (assignmentIncidentId) cancelPendingAssignment();
            if (choosingIncident) setEditMode(false);
            return showDetail(data.fleetEditCode, 'edit');
        }
        if (data.fleetObservation) {
            if (assignmentIncidentId) cancelPendingAssignment();
            if (choosingIncident) setEditMode(false);
            return showDetail(data.fleetObservation, 'comment');
        }
        if (data.steDetailTab) return selectDetailTab(data.steDetailTab);
        if (data.fleetImvDetail) return showDetail(data.fleetImvDetail);
        if (data.fleetImvRoster) return showImvRoster(data.fleetImvRoster);
        if (data.fleetImvDeactivate) return openImv(imvForIncident(data.fleetImvDeactivate)?.incident, 'deactivate');
        if (data.fleetImvPatient) return openImvPatient(data.fleetImvPatient);
        if (data.fleetBaseButton && event.detail === 0) {
            return openBaseMenu(resources.find(item => item.id === data.fleetBaseButton));
        }
        if (data.fleetDestinationButton && event.detail === 0 && !choosingIncident) {
            return openDestination(resources.find(item => item.id === data.fleetDestinationButton));
        }
        if (data.fleetRadioKey && !choosingIncident) {
            return markRadioKey(resources.find(item => item.id === data.fleetRadioKey), data.radioKey);
        }
        if (data.fleetDutyRadio) return openDutyRadio(data.fleetDutyRadio);
        if (data.fleetDutyBase) return markDutyBase(data.fleetDutyBase, control);
        if (data.fleetClave29Button && event.detail === 0 && !choosingIncident) {
            return askClave29(resources.find(item => item.id === data.fleetClave29Button));
        }
        if (data.fleetReportButton && event.detail === 0 && !choosingIncident) {
            return openReport(resources.find(item => item.id === data.fleetReportButton));
        }
        if (data.steCommand) {
            commands[data.steCommand]?.();
            return;
        }
        if (data.steFilter) {
            const filter = data.steFilter;
            if (filters.has(filter)) {
                filters.delete(filter);
            } else if (filter === 'near' && (!session?.nearby || !selectedIncident()?.position)) {
                feedback(session?.nearby ? 'Selecciona un aviso TAS con posición para usar Cerca.' : 'Cerca está desactivado en el puesto.', true);
                return;
            } else {
                filters.add(filter);
            }
            feedback();
            render();
            return;
        }
        if (data.fleetAssign && (!choosingIncident || imvForIncident(data.fleetAssign))) {
            if (choosingIncident) setEditMode(false);
            startAssignment(data.fleetAssign);
            return;
        }
        if (data.fleetReset && event.detail === 0) {
            return openPatientClosure(resources.find(item => item.id === data.fleetReset));
        }
        const incidentRow = event.target.closest('[data-fleet-incident]');
        const resourceRow = event.target.closest('[data-fleet-resource]');
        if (incidentRow && !assignmentIncidentId) {
            incidentId = incidentRow.dataset.fleetIncident;
            if (!selectedIncident()?.position) {
                filters.delete('near');
                panel.querySelector('[data-ste-filter="near"]').setAttribute('aria-pressed', 'false');
            }
            if (filters.has('near')) gridScroll.scrollTop = 0;
            renderResources();
            for (const row of inbox.rows) {
                const selected = row.dataset.fleetIncident === incidentId;
                row.classList.toggle('is-selected', selected);
                row.querySelector('[data-fleet-select-incident]')?.setAttribute('aria-pressed', String(selected));
            }
            if (choosingIncident) {
                setEditMode(false);
                showDetail(incidentId, 'edit');
            }
        }
        if (resourceRow && !assignmentIncidentId) {
            resourceId = resourceRow.dataset.fleetResource;
            const rows = (operationalView ? zonePanel : grid).querySelectorAll('tr[data-fleet-resource]');
            const imvRows = imvZones.querySelectorAll('tr[data-fleet-resource]');
            for (const row of [...rows, ...imvRows]) {
                const selected = row === resourceRow;
                row.classList.toggle('is-selected', selected);
                row.querySelector('[data-fleet-select-resource]')?.setAttribute('aria-pressed', String(selected));
            }
            if (choosingIncident && selectedResource()?.incident) {
                setEditMode(false);
                showDetail(selectedResource().incident.id, 'edit');
            } else if (!operationalView) {
                renderInbox();
            }
        }
    });

    function openManualIncident() {
        if (!isVisible() || dialog.open || unitDialog.open || cancelDialog.open) return;
        if (choosingIncident) setEditMode(false);
        if (assignmentIncidentId) cancelPendingAssignment();
        const current = version;
        const send = request;
        window.steSamurManualIncident.open(hospitalDestinations, async payload => {
            const result = await send('steSamurCreateFleetIncident', payload);
            if (version !== current) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el aviso.');
            incidentId = result.id;
            feedback('Aviso ' + result.id + ' dado de alta.');
            refresh();
        });
    }

    byId('ste-fleet-inbox-work').addEventListener('dblclick', event => {
        const row = event.target.closest('[data-fleet-incident]');
        if (row) {
            if (!dialog.open) showDetail(row.dataset.fleetIncident, 'edit');
        } else if (!event.target.closest('thead')) {
            openManualIncident();
        }
    });
    inboxScroll.addEventListener('keydown', event => {
        if (event.key === 'Enter' && event.target === inboxScroll) {
            event.preventDefault();
            openManualIncident();
        }
    });
    panel.addEventListener('keydown', event => {
        if (event.key === 'Enter' && event.target.matches('[data-imv-workspace]')) {
            event.preventDefault();
            return openImvPatient(event.target.dataset.imvWorkspace);
        }
        const address = event.target.closest('[data-fleet-tetra-address]');
        if (event.key === 'Enter' && address && canSendTetra()) {
            event.preventDefault();
            return openTetra(tetraAddress(address));
        }
        const trashRow = event.target.closest('[data-fleet-incident]');
        if (event.key === 'Delete' && trashRow && canManageTrash()) {
            event.preventDefault();
            return discardIncident(trashRow.dataset.fleetIncident);
        }
        if (event.key === 'Escape' && assignmentIncidentId && !event.target.closest('dialog')) {
            event.preventDefault();
            event.stopPropagation();
            cancelPendingAssignment();
        } else if (event.key === 'Escape' && choosingIncident && !dialog.open) {
            event.preventDefault();
            event.stopPropagation();
            setEditMode(false);
        }
    });
    search.addEventListener('input', render);
    baseSelect.addEventListener('change', render);
    dialog.addEventListener('close', () => {
        detailVersion++;
        detailIncident = null;
        savingIncident = false;
    });
    dialog.addEventListener('keydown', event => {
        if (['ArrowLeft', 'ArrowRight'].includes(event.key) && event.target.dataset.steDetailTab) {
            event.preventDefault();
            const other = event.target.dataset.steDetailTab === 'samur' ? 'tas' : 'samur';
            selectDetailTab(other);
            byId('ste-fleet-tab-' + other).focus();
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            dialog.close();
        }
    });

    window.steSamurFleet = {
        refresh,
        updateSession(operator, send) {
            session = operator;
            request = send;
            if (!session.permissions.dispatch) clearAssignment();
            if (operationalView) window.steSamurZones.updatePermissions(session.permissions);
        },
        open(operator, send) {
            session = operator;
            request = send;
            operationalView = false;
            panel.classList.remove('is-operational-zones');
            window.steSamurZones.close();
            clearAssignment();
            inboxScroll.tabIndex = 0;
            inboxScroll.title = 'Doble clic en un espacio libre para dar de alta un aviso';
            inboxScroll.setAttribute('aria-label', 'Avisos TAS. Pulsa Enter para dar de alta un aviso');
            setEditMode(false);
            refresh(true);
        },
        close() {
            version++;
            operationalView = false;
            operationalData = null;
            rdrpBusy = false;
            if (rdrpDialog.open) rdrpDialog.close();
            panel.classList.remove('is-operational-zones');
            window.steSamurZones.close();
            window.steSamurManualIncident.close();
            window.steSamurClosePatients.close();
            if (unitDialog.open) unitDialog.close();
            if (imvDialog.open) imvDialog.close();
            if (imvRoster.open) imvRoster.close();
            savingImv = imvSubmit.disabled = false;
            imvTarget = unitImv = null;
            imvRosterId = imvFocusId = '';
            activeImvs = [];
            renderImvZones();
            if (cancelDialog.open) cancelDialog.close();
            if (clave29Dialog.open) clave29Dialog.close();
            if (destinationDialog.open) destinationDialog.close();
            if (baseDialog.open) baseDialog.close();
            baseTarget = null;
            savingCaller = callerInput.disabled = callerSubmit.disabled = callerClose.disabled = false;
            destinationTarget = destinationAttempt = null;
            destinationSaving = false;
            clave29Target = null;
            if (reportDialog.open) reportDialog.close();
            if (shortcutDialog.open) shortcutDialog.close();
            noteTarget = null;
            savingNote = false;
            shortcutNoteForm.querySelector('button[type="submit"]').disabled = false;
            if (tetraDialog.open) tetraDialog.close();
            tetraSending = dragRenderPending = false;
            finishIncidentDrag();
            if (trashDialog.open) trashDialog.close();
            trashVersion++;
            trashBusy = false;
            tetraIncidentId = '';
            reportTarget = null;
            savingUnit = unitSubmit.disabled = patientPsa.disabled = false;
            unit = cancellation = unitPsaZone = null;
            inboxScroll.removeAttribute('tabindex');
            inboxScroll.removeAttribute('title');
            inboxScroll.removeAttribute('aria-label');
            session = request = null;
            incidents = resources = [];
            incidentId = resourceId = '';
            clearAssignment();
            loading = assigning = queued = false;
            filters.clear();
            search.value = baseSelect.value = '';
            setEditMode(false);
            if (dialog.open) dialog.close();
        }
    };
})();

