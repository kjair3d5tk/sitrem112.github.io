(function () {
    'use strict';

    const state = {
        built: false,
        loading: false,
        personnel: [],
        records: [],
        groups: [],
        activeUnits: [],
        rosterHistory: [],
        posts: [],
        cecopPosts: [],
        capabilities: { canManagePersonnel: false, canAdminCecop: false },
        selectedPerson: '',
        assignmentPark: 'PARQUE 41',
        personnelQuery: '',
        rankFilter: '',
        refreshTimer: null,
        dataRefreshTimer: null,
        pendingLoad: null,
        loadedPanels: new Set(),
        assignmentSaving: new Set(),
        assignmentQueued: new Map(),
        clockTimer: null,
    };

    const byId = id => document.getElementById(id);
    const groupNames = ['GRUPO 1', 'GRUPO 2', 'GRUPO 3'];
    const crewRoles = ['JD', 'BC', 'B1', 'B2', 'B3', 'B4'];

    function isModuleVisible() {
        const module = byId('cbcm-parques-module');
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
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
        try {
            const parsed = JSON.parse(raw || '{}');
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function incidentAgencies(incident) {
        const source = incident && (incident.agencias != null ? incident.agencias : incident.agencia);
        if (Array.isArray(source)) return source.map(String);
        if (typeof source !== 'string') return [];
        try {
            const parsed = JSON.parse(source);
            if (Array.isArray(parsed)) return parsed.map(String);
        } catch (error) {}
        return source.split(',').map(item => item.trim()).filter(Boolean);
    }

    function isFireIncident(incident) {
        return incidentAgencies(incident).some(agency => normalize(agency).includes('BOMBER'));
    }

    function isManagedIncident(incident) {
        const notes = parseNotes(incident && incident.notas);
        return isFireIncident(incident) && Boolean(
            notes.cecop_admitido === true || notes.cecop_admitido === 1 ||
            notes.cecop_directo === true || notes.cecop_directo === 1 ||
            notes.cecop_tipificacion || normalize(notes.origen).includes('CECOP')
        );
    }

    function allIncidents() {
        const seen = new Set();
        const result = [];
        [window.registro112Local, window.avisosTASLocal].forEach(rows => {
            (Array.isArray(rows) ? rows : []).forEach(incident => {
                const id = String(incident && incident.id || '');
                if (!id || seen.has(id) || !isManagedIncident(incident)) return;
                seen.add(id);
                result.push(incident);
            });
        });
        return result;
    }

    function incidentById(id) {
        return allIncidents().find(incident => String(incident.id) === String(id)) || null;
    }

    function incidentDate(incident) {
        const notes = parseNotes(incident.notas);
        const date = incident.fecha_formatted || notes.fecha || incident.fecha || '';
        const time = incident.hora || notes.hora || '';
        return `${date} ${time}`.trim() || '---';
    }

    function incidentType(incident) {
        const notes = parseNotes(incident.notas);
        return notes.cecop_tipificacion || incident.tipo || 'SIN TIPIFICAR';
    }

    function incidentLocation(incident) {
        const notes = parseNotes(incident.notas);
        return notes.direccion_completa || incident.ubicacion || notes.ubicacion || 'Sin ubicacion';
    }

    function assignedUnits(incident) {
        const units = parseNotes(incident.notas).unidades_asignadas;
        return Array.isArray(units) ? units.map(item => typeof item === 'object' ? (item.callsign || item.recurso || '') : item).filter(Boolean) : [];
    }

    function unitKeys(notes, callsign) {
        const keys = notes.claves || {};
        const exact = keys[callsign];
        if (exact && typeof exact === 'object') return exact;
        const match = Object.keys(keys).find(key => normalize(key) === normalize(callsign));
        return match ? keys[match] || {} : {};
    }

    function resourceType(callsign) {
        const code = String(callsign || '').match(/\(([^)]+)\)/);
        return code ? code[1] : String(callsign || '').split(/[\s-]/)[0] || 'OTROS';
    }

    function movingResources() {
        const rows = [];
        allIncidents().forEach(incident => {
            const notes = parseNotes(incident.notas);
            assignedUnits(incident).forEach(callsign => {
                const keys = unitKeys(notes, callsign);
                if (!keys.Alarma || keys.C6) return;
                rows.push({ incident, callsign, keys, comment: (notes.cecop_resource_comments || {})[callsign] || '' });
            });
        });
        return rows;
    }

    function sessionInfo() {
        return typeof window.sitremCbcmGetSession === 'function' ? window.sitremCbcmGetSession() : {};
    }

    function build() {
        const body = document.querySelector('#cbcm-parques-module .cbcm-module-window-body');
        if (!body || state.built) return;
        body.className = 'cbcm-module-window-body parques-app';
        body.innerHTML = `
            <header class="parques-header">
                <nav class="parques-menubar">
                    <details data-parques-personal-menu><summary><i class="fa-solid fa-users"></i> Personal</summary><div><button type="button" data-parques-panel="personnel">Gestion Individual</button><button type="button" data-parques-panel="rosters">Consulta de cuadrantes</button></div></details>
                    <details><summary><i class="fa-solid fa-headset"></i> Emisorista</summary><div><button type="button" data-parques-panel="groups">Asignacion de Dotacion</button><button type="button" data-parques-panel="agenda">Agenda telefonica</button></div></details>
                    <button type="button" data-parques-refresh title="Actualizar"><i class="fa-solid fa-arrows-rotate"></i></button>
                    <button type="button" onclick="window.sitremCbcmShowLauncher()" title="Volver a modulos"><i class="fa-solid fa-arrow-left"></i></button>
                </nav>
                <div class="parques-header-mark"><span>SITREM</span><strong>PARQUES</strong></div>
                <div class="parques-header-copy"><strong>Centro de coordinacion operativa</strong><span>Gestion de parques y medios CBCM</span></div>
                <div class="parques-header-session"><span id="parques-session-post">SIN PUESTO</span><strong id="parques-session-user">---</strong></div>
                <div class="parques-header-clock" id="parques-clock">--/--/----<br>--:--:--</div>
                <img src="img/sitremcecop/parchecbcm.png" alt="CBCM">
            </header>
            <main class="parques-workspace">
                <section class="parques-band parques-incidents">
                    <header><strong>Listado de incidentes</strong><span id="parques-incident-count">0 expedientes</span></header>
                    <div class="parques-table-scroll"><table><thead><tr><th>Expediente</th><th>Fecha / hora</th><th>Tipificacion</th><th>Ubicacion</th><th>Prioridad</th><th>Recursos</th></tr></thead><tbody id="parques-incidents-body"></tbody></table></div>
                </section>
                <section class="parques-band parques-moving">
                    <header><strong>Medios en movimiento</strong><span>Recursos con Alarma activa</span></header>
                    <div class="parques-table-scroll"><table><thead><tr><th>Expediente</th><th>Indicativo</th><th>Tipo</th><th>Alarma</th><th>C2</th><th>C3</th><th>C5</th><th>Dotacion</th><th>Comentarios</th></tr></thead><tbody id="parques-moving-body"></tbody></table></div>
                </section>
            </main>
            <div id="parques-modal" class="parques-overlay hidden"><section class="parques-dialog"><header><strong id="parques-modal-title">SITREM PARQUES</strong><button type="button" data-parques-close>&times;</button></header><div id="parques-modal-body" class="parques-dialog-body"></div><footer><span id="parques-modal-status"></span><button type="button" data-parques-close>Cerrar</button></footer></section></div>
            <div id="parques-incident-modal" class="parques-overlay hidden"><section class="parques-dialog parques-incident-dialog"><header><strong>Ficha del incidente</strong><button type="button" data-parques-incident-close>&times;</button></header><div id="parques-incident-detail" class="parques-dialog-body"></div><footer><button type="button" data-parques-incident-close>Cerrar</button></footer></section></div>`;

        body.querySelectorAll('[data-parques-panel]').forEach(button => button.addEventListener('click', () => openPanel(button.dataset.parquesPanel)));
        body.querySelectorAll('[data-parques-close]').forEach(button => button.addEventListener('click', closePanel));
        body.querySelectorAll('[data-parques-incident-close]').forEach(button => button.addEventListener('click', () => byId('parques-incident-modal').classList.add('hidden')));
        body.querySelector('[data-parques-refresh]').addEventListener('click', () => loadData(true));
        state.built = true;
    }

    function updateClock() {
        const target = byId('parques-clock');
        if (!target) return;
        const now = new Date();
        target.innerHTML = `${now.toLocaleDateString('es-ES')}<br>${now.toLocaleTimeString('es-ES')}`;
    }

    function startClock() {
        updateClock();
        if (!state.clockTimer) state.clockTimer = window.setInterval(updateClock, 1000);
    }

    function updateSession() {
        const session = sessionInfo();
        const user = byId('parques-session-user');
        const post = byId('parques-session-post');
        if (user) user.textContent = `${session.name || 'Usuario'} / ${session.plate || 'SIN PLACA'}`;
        if (post) post.textContent = session.positions && session.positions.length ? session.positions.join(' / ') : 'CONSULTA PARQUES';
        if (session.canManagePersonnel === true) state.capabilities.canManagePersonnel = true;
        updatePersonnelMenu();
    }

    function updatePersonnelMenu() {
        const menu = document.querySelector('#cbcm-parques-module [data-parques-personal-menu]');
        if (menu) menu.classList.toggle('hidden', state.capabilities.canManagePersonnel !== true);
    }

    function crewCount(callsign) {
        return state.activeUnits.filter(unit => normalize(unit.callsign) === normalize(callsign)).length;
    }

    function renderMain() {
        if (!state.built || !isModuleVisible()) return;
        const incidents = allIncidents();
        const incidentBody = byId('parques-incidents-body');
        const count = byId('parques-incident-count');
        if (count) count.textContent = `${incidents.length} expedientes`;
        incidentBody.innerHTML = incidents.length ? incidents.map(incident => `
            <tr data-parques-incident="${escapeHtml(incident.id)}" title="Doble click para abrir el incidente">
                <td><strong>${escapeHtml(incident.id)}</strong></td><td>${escapeHtml(incidentDate(incident))}</td>
                <td title="${escapeHtml(incidentType(incident))}">${escapeHtml(incidentType(incident))}</td>
                <td title="${escapeHtml(incidentLocation(incident))}">${escapeHtml(incidentLocation(incident))}</td>
                <td class="parques-priority">P${escapeHtml(String(incident.prioridad == null ? '1' : incident.prioridad).replace(/^P/i, ''))}</td>
                <td>${assignedUnits(incident).length}</td>
            </tr>`).join('') : '<tr><td colspan="6" class="parques-empty">No hay expedientes CECOP disponibles.</td></tr>';
        incidentBody.querySelectorAll('[data-parques-incident]').forEach(row => row.addEventListener('dblclick', () => openIncident(row.dataset.parquesIncident)));

        const moving = movingResources();
        const movingBody = byId('parques-moving-body');
        movingBody.innerHTML = moving.length ? moving.map(row => `
            <tr data-parques-incident="${escapeHtml(row.incident.id)}">
                <td><strong>${escapeHtml(row.incident.id)}</strong></td><td><strong>${escapeHtml(row.callsign)}</strong></td>
                <td>${escapeHtml(resourceType(row.callsign))}</td><td class="is-alarm">${escapeHtml(row.keys.Alarma)}</td>
                <td>${escapeHtml(row.keys.C2 || '')}</td><td>${escapeHtml(row.keys.C3 || '')}</td><td>${escapeHtml(row.keys.C5 || '')}</td>
                <td>${crewCount(row.callsign)}</td><td title="${escapeHtml(row.comment)}">${escapeHtml(row.comment)}</td>
            </tr>`).join('') : '<tr><td colspan="9" class="parques-empty">No hay medios con Alarma activa.</td></tr>';
        movingBody.querySelectorAll('[data-parques-incident]').forEach(row => row.addEventListener('dblclick', () => openIncident(row.dataset.parquesIncident)));
    }

    function openIncident(id) {
        const incident = incidentById(id);
        if (!incident) return;
        const notes = parseNotes(incident.notas);
        const log = Array.isArray(notes.log) ? notes.log : [];
        byId('parques-incident-detail').innerHTML = `
            <div class="parques-detail-grid">
                <label>Expediente<strong>${escapeHtml(incident.id)}</strong></label><label>Fecha / hora<strong>${escapeHtml(incidentDate(incident))}</strong></label>
                <label>Prioridad<strong>P${escapeHtml(String(incident.prioridad == null ? '1' : incident.prioridad).replace(/^P/i, ''))}</strong></label><label>Estado<strong>${notes.archivado_cecop ? 'FINALIZADO' : 'ACTIVO'}</strong></label>
                <label class="wide">Tipificacion<strong>${escapeHtml(incidentType(incident))}</strong></label>
                <label class="wide">Ubicacion<strong>${escapeHtml(incidentLocation(incident))}</strong></label>
                <label class="wide">Descripcion<strong>${escapeHtml(notes.descripcion || incident.descripcion || 'Sin descripcion')}</strong></label>
            </div>
            <h3>Recursos asignados</h3><div class="parques-chip-list">${assignedUnits(incident).map(unit => `<span>${escapeHtml(unit)}</span>`).join('') || '<em>Sin recursos</em>'}</div>
            <h3>Bitacora</h3><div class="parques-log">${log.map(entry => `<p><b>${escapeHtml(entry.time || '')} ${escapeHtml(entry.author || '')}</b>${escapeHtml(entry.text || '')}</p>`).join('') || '<p>Sin anotaciones.</p>'}</div>`;
        byId('parques-incident-modal').classList.remove('hidden');
    }

    function panelTitle(panel) {
        return ({ personnel: 'Personal - Gestion Individual', rosters: 'Personal - Consulta de cuadrantes', groups: 'Emisorista - Asignacion de Dotacion', agenda: 'Emisorista - Agenda telefonica' })[panel] || 'SITREM PARQUES';
    }

    function openPanel(panel) {
        document.querySelectorAll('#cbcm-parques-module details').forEach(item => { item.open = false; });
        if ((panel === 'personnel' || panel === 'rosters') && state.capabilities.canManagePersonnel !== true) return;
        byId('parques-modal-title').textContent = panelTitle(panel);
        byId('parques-modal-status').textContent = '';
        byId('parques-modal').dataset.panel = panel;
        byId('parques-modal').classList.remove('hidden');
        if (panel === 'personnel' || panel === 'rosters' || panel === 'groups') {
            if (state.loadedPanels.has(panel)) renderPanel(panel);
            else byId('parques-modal-body').innerHTML = '<div class="parques-empty">Cargando informacion...</div>';
            void loadData(false, panel);
            return;
        }
        renderPanel(panel);
    }

    function closePanel() {
        byId('parques-modal').classList.add('hidden');
    }

    function renderPanel(panel) {
        if (panel === 'personnel') renderPersonnel();
        else if (panel === 'rosters') renderRosters();
        else if (panel === 'groups') renderGroups();
        else if (panel === 'agenda') renderAgenda();
    }

    function rankOptions() {
        const ranks = [...new Set(state.personnel.map(member => member.rank_label).filter(Boolean))].sort();
        return '<option value="">Todos los rangos</option>' + ranks.map(rank => `<option value="${escapeHtml(rank)}" ${state.rankFilter === rank ? 'selected' : ''}>${escapeHtml(rank)}</option>`).join('');
    }

    function renderPersonnel() {
        const query = normalize(state.personnelQuery);
        const rows = state.personnel.filter(member => (!state.rankFilter || member.rank_label === state.rankFilter) && (!query || normalize(`${member.name} ${member.plate}`).includes(query)));
        const selected = state.personnel.find(member => member.identifier === state.selectedPerson) || rows[0] || null;
        state.selectedPerson = selected ? selected.identifier : '';
        const records = selected ? state.records.filter(record => record.firefighter_identifier === selected.identifier) : [];
        const selectedProfiles = selected && Array.isArray(selected.cecop_profiles) ? selected.cecop_profiles : [];
        const canAdminCecop = state.capabilities.canAdminCecop === true;
        const protectedAdmin = Boolean(selected && selected.cecop_admin);
        const accessEnabled = Boolean(selected && selected.cecop_access);
        const permissionPanel = selected ? `
            <section class="parques-cecop-access">
                <header><span><strong>Acceso SITREM-CECOP</strong><small>${protectedAdmin ? 'Perfil de administracion 4050' : (accessEnabled ? 'Acceso autorizado' : 'Sin acceso')}</small></span><b class="${accessEnabled ? 'is-enabled' : 'is-disabled'}">${accessEnabled ? 'ACTIVO' : 'BLOQUEADO'}</b></header>
                <label class="parques-cecop-master"><input id="parques-cecop-enabled" type="checkbox" ${accessEnabled ? 'checked' : ''} ${!canAdminCecop || protectedAdmin ? 'disabled' : ''}><span>Permitir entrada al modulo SITREM-CECOP</span></label>
                <div class="parques-cecop-profiles">${state.cecopPosts.map(postName => `<label><input type="checkbox" data-parques-cecop-profile value="${escapeHtml(postName)}" ${selectedProfiles.includes(postName) ? 'checked' : ''} ${!canAdminCecop || protectedAdmin || !accessEnabled ? 'disabled' : ''}><span>${escapeHtml(postName)}</span></label>`).join('')}</div>
                <footer><span>${selected.cecop_updated_at ? `Ultimo cambio: ${escapeHtml(selected.cecop_updated_at)} / ${escapeHtml(selected.cecop_updated_by || '---')}` : 'Sin cambios administrativos registrados.'}</span><button id="parques-cecop-save" type="button" ${!canAdminCecop || protectedAdmin ? 'disabled' : ''}>Guardar permisos</button></footer>
            </section>` : '';
        byId('parques-modal-body').innerHTML = `
            <div class="parques-personnel-layout"><section><div class="parques-toolbar"><input id="parques-person-search" type="search" value="${escapeHtml(state.personnelQuery)}" placeholder="Nombre o numero de placa"><select id="parques-rank-filter">${rankOptions()}</select></div>
            <div class="parques-table-scroll"><table><thead><tr><th>Placa</th><th>Nombre y apellidos</th><th>Rango</th></tr></thead><tbody>${rows.map(member => `<tr data-parques-person="${escapeHtml(member.identifier)}" class="${selected && selected.identifier === member.identifier ? 'is-selected' : ''}"><td>${escapeHtml(member.plate || 'SIN ASIGNAR')}</td><td>${escapeHtml(member.name)}</td><td>${escapeHtml(member.rank_label)}</td></tr>`).join('') || '<tr><td colspan="3" class="parques-empty">Sin resultados.</td></tr>'}</tbody></table></div></section>
            <aside>${selected ? `<h3>${escapeHtml(selected.name)}</h3><p>${escapeHtml(selected.plate || 'SIN ASIGNAR')} / ${escapeHtml(selected.rank_label)}</p>${permissionPanel}<div class="parques-record-form"><select id="parques-record-category"><option value="FORMACION">Formacion realizada</option><option value="COMENTARIO">Comentario</option><option value="EXPEDIENTE">Expediente</option></select><textarea id="parques-record-note" maxlength="2000" placeholder="Contenido del registro"></textarea><button type="button" id="parques-record-save">Registrar</button></div><div class="parques-records">${records.map(record => `<article><header><strong>${escapeHtml(record.category)}</strong><span>${escapeHtml(record.created_at)} / ${escapeHtml(record.author_plate)}</span></header><p>${escapeHtml(record.note)}</p></article>`).join('') || '<div class="parques-empty">Sin registros.</div>'}</div>` : '<div class="parques-empty">Selecciona un profesional.</div>'}</aside></div>`;
        byId('parques-person-search').addEventListener('input', event => { state.personnelQuery = event.target.value; renderPersonnel(); });
        byId('parques-rank-filter').addEventListener('change', event => { state.rankFilter = event.target.value; renderPersonnel(); });
        document.querySelectorAll('[data-parques-person]').forEach(row => row.addEventListener('click', () => { state.selectedPerson = row.dataset.parquesPerson; renderPersonnel(); }));
        const save = byId('parques-record-save');
        if (save) save.addEventListener('click', savePersonnelRecord);
        const access = byId('parques-cecop-enabled');
        if (access) access.addEventListener('change', () => {
            document.querySelectorAll('[data-parques-cecop-profile]').forEach(input => { input.disabled = !access.checked || !canAdminCecop || protectedAdmin; });
        });
        const saveAccess = byId('parques-cecop-save');
        if (saveAccess) saveAccess.addEventListener('click', savePersonnelCecopAccess);
    }

    async function savePersonnelRecord() {
        const category = byId('parques-record-category').value;
        const note = byId('parques-record-note').value.trim();
        if (!state.selectedPerson || !note) return;
        const result = await post('sitremCbcmSavePersonnelRecord', { identifier: state.selectedPerson, category, note }).catch(() => null);
        byId('parques-modal-status').textContent = result && result.ok ? 'Registro guardado.' : ((result && result.reason) || 'No se pudo guardar.');
        if (result && result.ok) await loadData(false, 'personnel');
    }

    async function savePersonnelCecopAccess() {
        if (!state.selectedPerson || state.capabilities.canAdminCecop !== true) return;
        const enabled = Boolean(byId('parques-cecop-enabled') && byId('parques-cecop-enabled').checked);
        const profiles = Array.from(document.querySelectorAll('[data-parques-cecop-profile]:checked')).map(input => input.value);
        const button = byId('parques-cecop-save');
        if (button) button.disabled = true;
        const result = await post('sitremCbcmSetPersonnelCecopAccess', { identifier: state.selectedPerson, enabled, profiles }).catch(() => null);
        byId('parques-modal-status').textContent = result && result.ok ? 'Permisos SITREM-CECOP actualizados.' : ((result && result.reason) || 'No se pudieron guardar los permisos.');
        if (result && result.ok) await loadData(false, 'personnel');
        else if (button) button.disabled = false;
    }

    function renderRosters() {
        byId('parques-modal-body').innerHTML = `<div class="parques-table-scroll parques-history"><table><thead><tr><th>Fecha / hora</th><th>Recurso</th><th>Componente</th><th>Rango</th></tr></thead><tbody>${state.rosterHistory.map(row => `<tr><td>${escapeHtml(row.captured_at)}</td><td><strong>${escapeHtml(row.callsign)}</strong></td><td>${escapeHtml(row.member_name)}</td><td>${escapeHtml(row.member_rank)}</td></tr>`).join('') || '<tr><td colspan="4" class="parques-empty">Todavia no hay historico de dotaciones.</td></tr>'}</tbody></table></div>`;
    }

    function assignmentFor(identifier) {
        return state.groups.find(item => item.firefighter_identifier === identifier) || {};
    }

    function groupFor(identifier) {
        return assignmentFor(identifier).group_name || '';
    }

    function roleFor(identifier) {
        return assignmentFor(identifier).duty_role || '';
    }

    function parkFor(identifier) {
        return assignmentFor(identifier).park_name || '';
    }

    function hasAssignedPark(identifier) {
        return parkFor(identifier) === 'PARQUE 41' || parkFor(identifier) === 'PARQUE 47';
    }

    function renderGroups() {
        const activePark = state.assignmentPark;
        const memberRow = member => {
            const selectedGroup = hasAssignedPark(member.identifier) ? groupFor(member.identifier) : '';
            const selectedPark = parkFor(member.identifier) || activePark;
            const selectedRole = selectedGroup ? roleFor(member.identifier) : '';
            return `<label data-parques-assignment="${escapeHtml(member.identifier)}"><span><strong>${escapeHtml(member.name)}</strong><small>${escapeHtml(member.plate || 'SIN PLACA')} / ${escapeHtml(member.rank_label)}</small></span><div class="parques-group-controls"><select data-parques-park-person aria-label="Parque"><option value="PARQUE 41" ${selectedPark === 'PARQUE 41' ? 'selected' : ''}>P. 41</option><option value="PARQUE 47" ${selectedPark === 'PARQUE 47' ? 'selected' : ''}>P. 47</option></select><select data-parques-group-person><option value="" ${!selectedGroup ? 'selected' : ''}>Sin asignar</option>${groupNames.map(option => `<option value="${option}" ${selectedGroup === option ? 'selected' : ''}>${option}</option>`).join('')}</select><select data-parques-role-person aria-label="Puesto de dotacion" ${!selectedGroup ? 'disabled' : ''}><option value="" ${!selectedRole ? 'selected' : ''}>Puesto</option>${crewRoles.map(role => `<option value="${role}" ${selectedRole === role ? 'selected' : ''}>${role}</option>`).join('')}</select></div></label>`;
        };
        byId('parques-modal-body').innerHTML = `<div class="parques-park-tabs"><button type="button" data-parques-park-tab="PARQUE 41" class="${activePark === 'PARQUE 41' ? 'is-active' : ''}">PARQUE 41</button><button type="button" data-parques-park-tab="PARQUE 47" class="${activePark === 'PARQUE 47' ? 'is-active' : ''}">PARQUE 47</button></div><div class="parques-group-grid">${[...groupNames, 'SIN ASIGNAR'].map(group => `<section><header>${group}</header><div>${state.personnel.filter(member => (group === 'SIN ASIGNAR' ? !groupFor(member.identifier) || !hasAssignedPark(member.identifier) : parkFor(member.identifier) === activePark && groupFor(member.identifier) === group)).map(memberRow).join('') || '<p class="parques-empty">Sin personal.</p>'}</div></section>`).join('')}</div>`;
        document.querySelectorAll('[data-parques-park-tab]').forEach(button => button.addEventListener('click', () => { state.assignmentPark = button.dataset.parquesParkTab; renderGroups(); }));
        document.querySelectorAll('[data-parques-assignment]').forEach(row => {
            const parkSelect = row.querySelector('[data-parques-park-person]');
            const groupSelect = row.querySelector('[data-parques-group-person]');
            const roleSelect = row.querySelector('[data-parques-role-person]');
            parkSelect.addEventListener('change', () => {
                roleSelect.value = '';
                if (groupSelect.value) void setGroup(row.dataset.parquesAssignment, parkSelect.value, groupSelect.value, '');
            });
            groupSelect.addEventListener('change', () => {
                roleSelect.value = '';
                roleSelect.disabled = !groupSelect.value;
                void setGroup(row.dataset.parquesAssignment, parkSelect.value, groupSelect.value, roleSelect.value);
            });
            roleSelect.addEventListener('change', () => void setGroup(row.dataset.parquesAssignment, parkSelect.value, groupSelect.value, roleSelect.value));
        });
    }

    async function setGroup(identifier, park, group, role) {
        if (state.assignmentSaving.has(identifier)) {
            state.assignmentQueued.set(identifier, { identifier, park, group, role });
            return;
        }
        state.assignmentSaving.add(identifier);
        const result = await post('sitremCbcmSetPersonnelGroup', { identifier, park, group, role }).catch(() => null);
        const status = byId('parques-modal-status');
        if (status) status.textContent = result && result.ok ? 'Asignacion actualizada.' : ((result && result.reason) || 'No se pudo actualizar.');
        if (result && result.ok) scheduleDataRefresh('groups', 0);
        state.assignmentSaving.delete(identifier);
        const queued = state.assignmentQueued.get(identifier);
        if (queued) {
            state.assignmentQueued.delete(identifier);
            void setGroup(queued.identifier, queued.park, queued.group, queued.role);
        }
    }

    function isJefatura(unit) {
        const value = normalize(unit.callsign).replace(/\s+/g, '');
        return /^J(?:OTA)?[-.\d]/.test(value) || /^HD[.\d]/.test(value) || value.includes('JEFATURA');
    }

    function renderAgenda() {
        const jefaturas = new Map();
        state.activeUnits.filter(isJefatura).forEach(unit => {
            const key = normalize(unit.callsign);
            if (!jefaturas.has(key)) jefaturas.set(key, { callsign: unit.callsign, members: [] });
            jefaturas.get(key).members.push(unit);
        });
        byId('parques-modal-body').innerHTML = `<div class="parques-agenda"><section><header>Posiciones CECOP</header>${state.posts.map(postRow => `<article><span><strong>${escapeHtml(postRow.position)}</strong><small>${escapeHtml(postRow.name)} / ${escapeHtml(postRow.plate)}</small></span><b class="is-online">CONECTADO</b></article>`).join('') || '<p class="parques-empty">No hay posiciones CECOP conectadas.</p>'}</section><section><header>Jefaturas operativas</header>${[...jefaturas.values()].map(unit => `<article><span><strong>${escapeHtml(unit.callsign)}</strong><small>${unit.members.length} componente(s)</small></span><button type="button" data-parques-call="${escapeHtml(unit.callsign)}"><i class="fa-solid fa-phone"></i> Llamar</button></article>`).join('') || '<p class="parques-empty">No hay jefaturas operativas.</p>'}</section><section><header>Agencias de coordinacion</header>${['MADRID 112', 'SUMMA 112', 'SAMUR-PC'].map(label => `<article><span><strong>${label}</strong><small>Directorio institucional</small></span></article>`).join('')}</section></div>`;
        document.querySelectorAll('[data-parques-call]').forEach(button => button.addEventListener('click', () => callResource(button.dataset.parquesCall)));
    }

    async function callResource(callsign) {
        const result = await post('sitremCbcmCallResource', { callsign }).catch(() => null);
        byId('parques-modal-status').textContent = result && result.ok ? `Llamando a ${callsign}...` : ((result && result.reason) || 'No se pudo iniciar la llamada.');
    }

    function visiblePanel() {
        const modal = byId('parques-modal');
        return modal && !modal.classList.contains('hidden') ? (modal.dataset.panel || '') : '';
    }

    function scheduleDataRefresh(panel, delay) {
        window.clearTimeout(state.dataRefreshTimer);
        state.dataRefreshTimer = window.setTimeout(() => loadData(false, panel || visiblePanel()), delay == null ? 100 : delay);
    }

    async function loadData(showStatus, rerenderPanel) {
        const requestedPanel = rerenderPanel || visiblePanel();
        if (state.loading) {
            state.pendingLoad = {
                showStatus: Boolean(showStatus || (state.pendingLoad && state.pendingLoad.showStatus)),
                panel: requestedPanel || (state.pendingLoad && state.pendingLoad.panel) || '',
            };
            return;
        }
        state.loading = true;
        if (showStatus && byId('parques-modal-status')) byId('parques-modal-status').textContent = 'Actualizando datos...';
        const result = await post('sitremCbcmGetParquesData', { panel: requestedPanel }).catch(() => null);
        state.loading = false;
        if (!result || !result.ok) {
            if (byId('parques-modal-status')) byId('parques-modal-status').textContent = (result && result.reason) || 'No se pudieron cargar los datos.';
        } else {
            if (requestedPanel === 'personnel' || requestedPanel === 'groups') {
                const previousPersonnel = new Map(state.personnel.map(member => [member.identifier, member]));
                state.personnel = (Array.isArray(result.personnel) ? result.personnel : []).map(member => Object.assign({}, previousPersonnel.get(member.identifier) || {}, member));
            }
            ['activeUnits', 'posts'].forEach(key => { state[key] = Array.isArray(result[key]) ? result[key] : []; });
            if (requestedPanel === 'personnel') {
                state.records = Array.isArray(result.records) ? result.records : [];
                state.loadedPanels.add('personnel');
            }
            if (requestedPanel === 'rosters') {
                state.rosterHistory = Array.isArray(result.rosterHistory) ? result.rosterHistory : [];
                state.loadedPanels.add('rosters');
            }
            if (requestedPanel === 'groups') {
                state.groups = Array.isArray(result.groups) ? result.groups : [];
                state.loadedPanels.add('groups');
            }
            state.cecopPosts = Array.isArray(result.cecopPosts) ? result.cecopPosts : [];
            state.capabilities = Object.assign({ canManagePersonnel: false, canAdminCecop: false }, result.capabilities || {});
            updatePersonnelMenu();
            if (isModuleVisible()) {
                renderMain();
                const panel = visiblePanel();
                if (panel && panel === requestedPanel) renderPanel(panel);
                if (showStatus && byId('parques-modal-status')) byId('parques-modal-status').textContent = 'Datos actualizados.';
            }
        }
        const pending = state.pendingLoad;
        state.pendingLoad = null;
        if (pending && isModuleVisible()) scheduleDataRefresh(pending.panel, 0);
    }

    window.sitremParquesOpen = function () {
        build();
        startClock();
        updateSession();
        renderMain();
        void loadData(false);
    };

    window.sitremParquesSuspend = function () {
        if (state.clockTimer) window.clearInterval(state.clockTimer);
        state.clockTimer = null;
        window.clearTimeout(state.refreshTimer);
        window.clearTimeout(state.dataRefreshTimer);
        state.pendingLoad = null;
    };

    window.addEventListener('message', event => {
        const data = event.data || {};
        const hasUnitList = data.units !== null && typeof data.units === 'object';
        if (data.action === 'sync_units' && hasUnitList) {
            const source = data.units;
            state.activeUnits = (Array.isArray(source) ? source : Object.keys(source).map(key => Object.assign({ source: key }, source[key] || {})))
                .filter(unit => normalize(unit.job) === 'FIREFIGHTER')
                .map(unit => Object.assign({}, unit, {
                    name: unit.name || unit.nombre || '',
                    rank: unit.rank || unit.rango || '',
                }));
        }
        if (['sync_units', 'cargar_registro_112', 'actualizar_aviso', 'aviso_eliminado', 'sync_tas_estado'].includes(data.action)
            && (data.action !== 'sync_units' || hasUnitList)) {
            window.clearTimeout(state.refreshTimer);
            if (isModuleVisible()) state.refreshTimer = window.setTimeout(renderMain, 40);
        }
        if (data.action === 'cecop_posts_sync') {
            state.posts = [];
            (Array.isArray(data.rows) ? data.rows : []).forEach(row => (row.positions || []).forEach(position => state.posts.push({ position, plate: row.plate, name: row.name, connected: true })));
            if (isModuleVisible() && byId('parques-modal') && byId('parques-modal').dataset.panel === 'agenda' && !byId('parques-modal').classList.contains('hidden')) renderAgenda();
        }
        if (data.action === 'parques_group_assignments_changed') {
            const module = byId('cbcm-parques-module');
            if (module && !module.classList.contains('hidden')) scheduleDataRefresh(visiblePanel(), 100);
        }
    });

    window.addEventListener('sitremCbcmShellReady', build);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();
