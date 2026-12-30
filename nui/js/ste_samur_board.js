(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const workspace = byId('ste-samur-workspace');
    if (!workspace) return;

    const fields = {
        tetra1: byId('ste-board-tetra1'),
        tetra2: byId('ste-board-tetra2'),
        mobile: byId('ste-board-mobile'),
        help: byId('ste-board-help')
    };
    const register = {
        types: byId('ste-board-types'),
        numbers: byId('ste-board-numbers'),
        crew: byId('ste-board-crew')
    };
    const crewButton = byId('ste-board-assign-crew');
    const numberForm = byId('ste-board-number-form');
    const numberField = byId('ste-board-selected-number');
    const saveNumber = byId('ste-board-save-number');
    const addNumber = byId('ste-board-add-number');
    const park = byId('ste-board-park');
    const place = byId('ste-board-place');
    const search = byId('ste-board-search');
    const locations = byId('ste-board-locations');
    const directory = byId('ste-board-directory');
    const directorySearch = byId('ste-board-directory-search');
    const boardMessage = byId('ste-samur-workspace-message');
    const directoryLabels = { hospitals: 'Hospitales', comms: 'Comunicaciones' };
    const collator = new Intl.Collator('es-ES', { numeric: true, sensitivity: 'base' });
    const dateFormat = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    const timeFormat = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });

    let session = null;
    let request = null;
    let version = 0;
    let types = [];
    let resources = [];
    let zones = [];
    let pendingCrew = [];
    let plateDirectory = {};
    let view = 'garage';
    let boardArea = 'bases';
    let selectedType = '';
    let selectedId = '';
    const selectedCrew = new Set();
    let dirty = false;
    let crewDirty = false;
    let numberDirty = false;
    let armed = false;
    let movePointer = null;
    let activeDrop = null;
    let ignoreMoveClick = false;
    let loading = false;
    let saving = false;
    let clock = null;
    let refreshTimer = null;

    function node(tag, name = '', text = '') {
        const element = document.createElement(tag);
        element.className = name;
        element.textContent = text;
        return element;
    }

    function button(text, key, value, pressed) {
        const item = node('button', '', text);
        item.type = 'button';
        item.dataset[key] = value;
        if (typeof pressed === 'boolean') item.setAttribute('aria-pressed', String(pressed));
        return item;
    }

    function array(value) {
        return Array.isArray(value) ? value : [];
    }

    function message(text = '', error = false) {
        boardMessage.textContent = text;
        boardMessage.dataset.error = String(error);
    }

    function visible() {
        return session && !workspace.hidden && !workspace.closest('.tab-pane').classList.contains('hidden');
    }

    function updateClock() {
        if (!visible()) return;
        const now = new Date();
        const iso = now.toISOString();
        for (const [id, format] of [['ste-board-date', dateFormat], ['ste-board-time', timeFormat]]) {
            const time = byId(id);
            time.dateTime = iso;
            time.textContent = format.format(now);
        }
    }

    function getResource(id = selectedId) {
        return resources.find(resource => resource.id === id);
    }

    function canMove() {
        return session?.permissions?.operational === true && !saving;
    }

    function matches(value, query) {
        return value.toLocaleLowerCase('es-ES').includes(query.trim().toLocaleLowerCase('es-ES'));
    }

    function candidates() {
        const query = search.value.trim();
        return resources.filter(resource => {
            if (!resource.number && !resource.rdrpNumber) return false;
            if (!query) return array(resource.types).includes(selectedType);
            return matches(resource.number || '', query) || (resource.rdrpNumber && matches(resource.id, query));
        }).sort((a, b) => {
            const psaFirst = Number(Boolean(b.rdrpNumber && b.isPsa)) - Number(Boolean(a.rdrpNumber && a.isPsa));
            return psaFirst || collator.compare(a.rdrpNumber ? a.id : a.number, b.rdrpNumber ? b.id : b.number);
        });
    }

    function locationName(id) {
        if (id === 'parque') return 'Parque';
        if (id === 'sin_base') return 'Sin base';
        return [...array(session?.bases), ...zones].find(location => location.id === id)?.label || id;
    }

    function listItems(element, items, fallback) {
        const focused = document.activeElement;
        const key = focused && element.contains(focused)
            ? Object.entries(focused.dataset)[0] : null;
        element.replaceChildren(...(items.length ? items : [node('p', 'ste-board-empty', fallback)]));
        if (key) {
            Array.from(element.querySelectorAll('button, input'))
                .find(item => item.dataset[key[0]] === key[1])?.focus({ preventScroll: true });
        }
    }

    function renderRegister() {
        listItems(register.types, types.map(type => {
            const item = button(type.id, 'steType', type.id, type.id === selectedType);
            if (type.label) {
                item.title = type.label;
                item.setAttribute('aria-label', type.id + ' · ' + type.label);
            }
            return item;
        }), 'Cargando tipos…');

        listItems(register.numbers, candidates().map(resource => {
            const customRdrpNumber = resource.rdrpNumber && resource.number && resource.number !== resource.rdrpNumber;
            const label = customRdrpNumber ? resource.id + ' · ' + resource.number
                : resource.rdrpNumber ? resource.id : resource.number;
            const item = button(label, 'steNumber', resource.id, resource.id === selectedId);
            item.title = customRdrpNumber ? label : resource.id;
            return item;
        }), selectedType || search.value ? 'Sin números de flota.' : 'Selecciona un tipo.');

        const resource = getResource();
        const assigned = array(resource?.crew);
        const waiting = resource && !resource.practice ? pendingCrew.filter(plate => !assigned.includes(plate) && resource.roles?.includes(plateDirectory[plate]?.split(' · ')[0])) : [];
        const entries = [...assigned.map(plate => ({ plate, pending: false })), ...waiting.map(plate => ({ plate, pending: true }))];
        listItems(register.crew, entries.map(({ plate, pending }) => {
            const option = node('label', 'ste-crew-option');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.dataset.steCrew = plate;
            checkbox.checked = selectedCrew.has(plate);
            option.append(checkbox, document.createTextNode([plate, plateDirectory[plate]].filter(Boolean).join(' · ')));
            if (pending) option.append(node('small', '', 'Pendiente'));
            return option;
        }), selectedId ? 'Sin placas con login de servicio.' : 'Selecciona un número de flota.');
    }

    function renderSelection(fillFields) {
        const resource = getResource();
        const crew = [...selectedCrew];
        crewButton.disabled = !resource || resource.practice || !canMove() || loading
            || (array(resource.crew).length === selectedCrew.size && array(resource.crew).every(plate => selectedCrew.has(plate)));
        byId('ste-board-selected-type').value = selectedType;
        numberField.disabled = saveNumber.disabled = addNumber.disabled = !selectedType || !canMove() || loading;
        saveNumber.textContent = resource ? 'Guardar' : 'Añadir';
        addNumber.hidden = !resource;
        if (!numberDirty) numberField.value = resource?.number || '';
        byId('ste-board-number-preview').value = resource?.number || '';
        byId('ste-board-selected-team').value = crew.join(', ');
        const type = types.find(item => item.id === selectedType);
        const description = type?.label || '';
        const typeCaption = byId('ste-board-type-caption');
        typeCaption.textContent = ['SVB', 'VOL'].includes(selectedType)
            ? description + '. Las SVB de Protección Civil se registran como VOL.' : description;
        park.disabled = place.disabled = !canMove();
        place.classList.toggle('can-drag', Boolean(resource) && canMove());
        place.setAttribute('aria-pressed', String(armed));
        byId('ste-board-access').textContent = session?.permissions?.operational
            ? '' : 'Este puesto no dispone de permiso de operatividad.';
        for (const [key, input] of Object.entries(fields)) {
            input.disabled = !resource || !canMove();
            if (fillFields) input.value = resource?.[key] || '';
        }
        const rows = candidates();
        const index = rows.findIndex(row => row.id === selectedId);
        byId('ste-board-prev').disabled = index <= 0;
        byId('ste-board-next').disabled = !rows.length || index === rows.length - 1;
    }

    function selectResource(id, type = selectedType) {
        const resource = getResource(id);
        const previous = selectedId;
        const previousType = selectedType;
        if (resource && !array(resource.types).includes(type)) type = resource.type;
        selectedType = type;
        selectedId = resource?.id || '';
        if (previousType !== selectedType) numberDirty = false;
        if (previous !== selectedId) {
            selectedCrew.clear();
            for (const plate of array(resource?.crew)) selectedCrew.add(plate);
            crewDirty = dirty = numberDirty = false;
        }
        armed = false;
        renderRegister();
        renderSelection(previous !== selectedId || !dirty);
        renderLocations();
    }

    function visibleLocations() {
        const pool = [{ id: 'sin_base', label: 'Sin base' }, { id: 'parque', label: 'Parque' }];
        return [...(boardArea === 'zones' ? zones : array(session?.bases)), ...pool];
    }

    function createTile(resource) {
        const tile = button(resource.rdrpNumber ? resource.id : resource.number || resource.id,
            'steResource', resource.id, resource.id === selectedId);
        tile.className = 'ste-unit';
        tile.title = [resource.id, resource.status].filter(Boolean).join(' · ');
        tile.setAttribute('aria-label', tile.title);
        tile.classList.toggle('can-drag', canMove());
        if (resource.location === 'parque' || /^(en parque|fuera|no operativ|clave 12)/i.test(resource.status)) {
            tile.dataset.state = 'park';
        }
        const vehicle = document.createElement('img');
        vehicle.src = 'img/gemmagis/ambulancia.png';
        vehicle.alt = '';
        vehicle.draggable = false;
        tile.append(vehicle);
        return tile;
    }

    function renderLocations() {
        const resourcesByLocation = new Map();
        resources.forEach(resource => {
            const current = resourcesByLocation.get(resource.location) || [];
            current.push(resource);
            resourcesByLocation.set(resource.location, current);
        });
        let unitCount = 0;
        const rows = visibleLocations().map(location => {
            const group = resourcesByLocation.get(location.id) || [];
            const isPool = location.id === 'parque' || location.id === 'sin_base';
            const row = node('div', isPool ? 'ste-base-row is-pool' : 'ste-base-row');
            const name = armed && location.id !== 'sin_base'
                ? button(location.label, 'steDrop', location.id)
                : node('strong', '', location.label);
            name.className = 'ste-base-name';
            if (location.id !== 'sin_base') row.dataset.steDestination = location.id;
            const units = node('div', 'ste-base-units');
            units.append(...group.map(createTile));
            row.append(name, units);
            unitCount += group.length;
            return row;
        });
        byId('ste-board-count').textContent = unitCount === 1 ? '1 recurso' : unitCount + ' recursos';
        if (boardArea === 'zones' && !zones.length) {
            rows.unshift(node('p', 'ste-board-empty', 'Las zonas generales están disponibles con Dos en Espejo.'));
        }
        locations.replaceChildren(...rows);
    }

    function renderDirectory() {
        const communications = view === 'comms';
        const hospitals = view === 'hospitals';
        const showType = !communications && !hospitals;
        const headers = communications ? ['Indicativo', 'TETRA portátil', '2.º TETRA portátil', 'Móvil', 'Base o zona']
            : hospitals ? ['Indicativo', 'Hospital', 'Estado']
            : ['Tipo', 'Indicativo', 'Equipo', 'Base o zona', 'Ayuda'];
        byId('ste-board-directory-title').textContent = directoryLabels[view];
        const header = node('tr');
        for (const value of headers) header.append(node('th', '', value));
        byId('ste-board-directory-head').replaceChildren(header);

        const visibleResources = hospitals ? resources.filter(resource => resource.hospital?.trim()) : resources;
        const rows = visibleResources.filter(resource => matches([
            resource.id, resource.type, resource.number, resource.help, locationName(resource.location), resource.hospital
        ].join(' '), directorySearch.value)).map(resource => {
            const row = node('tr');
            const idCell = node('td');
            const open = button(resource.id, 'steOpenResource', resource.id);
            open.className = 'ste-board-indicative';
            idCell.append(open);
            const values = communications ? [resource.tetra1, resource.tetra2, resource.mobile, locationName(resource.location)]
                : hospitals ? [resource.hospital, resource.status]
                : [array(resource.crew).join(', '), locationName(resource.location), resource.help];
            if (showType) row.append(node('td', 'ste-type', resource.type));
            row.append(idCell, ...values.map(value => node('td', '', value || '—')));
            return row;
        });
        if (!rows.length) {
            const row = node('tr');
            const empty = hospitals ? 'No hay destinos hospitalarios registrados.' : 'No hay recursos disponibles.';
            const cell = node('td', '', directorySearch.value.trim() ? 'Sin resultados para la búsqueda.' : empty);
            cell.colSpan = headers.length;
            row.append(cell);
            rows.push(row);
        }
        byId('ste-board-directory-body').replaceChildren(...rows);
    }

    function renderDetails() {
        byId('ste-board-details-title').textContent = 'Identificación';
        const permissions = { consult: 'Consulta', dispatch: 'Despacho', operational: 'Puesta en operatividad', admin: 'Administración' };
        const items = [
            ['Operador', session.operator], ['N.º de placa', session.plate], ['Puesto', session.roleLabel],
            ['Cobertura', session.coverageLabel],
            ['Bases', array(session.bases).map(base => base.label).join(', ')],
            ['Zonas DRP', array(session.coverageZones).map(zone => zone.label).join(', ')],
            ['TETRA', session.tetra ? 'Con TETRA' : 'Sin TETRA'],
            ['Cerca', session.nearby ? 'Con Cerca' : 'Sin Cerca'],
            ['Permisos', Object.keys(permissions).filter(key => session.permissions[key]).map(key => permissions[key]).join(' · ')]
        ];
        byId('ste-board-facts').replaceChildren(...items.flatMap(([label, value]) => [node('dt', '', label), node('dd', '', value)]));
    }

    function setView(next) {
        view = next;
        document.getElementById('tablet-container').classList.toggle('mdt-ste-samur-fleet', view === 'fleet');
        armed = false;
        const board = view === 'garage';
        const lists = Object.hasOwn(directoryLabels, view);
        byId('ste-board-layout').hidden = !board;
        directory.hidden = !lists;
        byId('ste-fleet-panel').hidden = view !== 'fleet';
        byId('ste-fleet-section-switch').hidden = view === 'hospitals';
        byId('ste-board-details').hidden = board || lists || view === 'fleet';
        for (const control of workspace.querySelectorAll('[data-ste-view]')) {
            const fleetIcon = control.closest('.ste-board-nav') && control.dataset.steView === 'fleet';
            const selected = control.dataset.steView === view || (fleetIcon && view === 'comms');
            control.setAttribute('aria-pressed', String(Boolean(selected)));
        }
        if (board) {
            renderBoardArea();
            renderSelection(false);
        } else if (view === 'fleet') {
            window.steSamurFleet.open(session, request);
        } else if (lists) {
            directorySearch.value = '';
            renderDirectory();
        } else {
            renderDetails();
        }
    }

    function renderBoardArea() {
        byId('ste-board-title').textContent = boardArea === 'zones'
            ? 'Zonas operativas del servicio SAMUR-PC' : 'Bases operativas del servicio SAMUR-PC';
        for (const control of workspace.querySelectorAll('[data-ste-area]')) {
            control.setAttribute('aria-pressed', String(control.dataset.steArea === boardArea));
        }
        renderLocations();
    }

    window.addEventListener('mdt-preview-refresh', () => {
        if (session && !dirty && !saving && view === 'garage') void refresh(true);
    });
    function updateBoard(data) {
        plateDirectory = data.personnel || {};
        if (Array.isArray(data.bases)) session.bases = data.bases;
        types = array(data.types);
        zones = array(data.zones);
        pendingCrew = [...new Set(array(data.pendingCrew))];
        resources = array(data.resources).sort((a, b) => collator.compare(a.id, b.id));
        const resource = getResource();
        if (selectedId && !resource) {
            selectedId = '';
            crewDirty = dirty = numberDirty = false;
        }
        const availableCrew = [...array(resource?.crew), ...pendingCrew];
        if (resource && !crewDirty) {
            selectedCrew.clear();
            for (const plate of array(resource.crew)) selectedCrew.add(plate);
        }
        for (const plate of selectedCrew) {
            if (!availableCrew.includes(plate)) selectedCrew.delete(plate);
        }
        renderRegister();
        renderSelection(!dirty);
        if (!directory.hidden) renderDirectory();
        if (!byId('ste-board-layout').hidden) renderLocations();
    }

    function setControls() {
        byId('ste-board-refresh').disabled = loading || saving;
        renderSelection(false);
    }

    async function refresh(report = false) {
        if (!visible()) return;
        if (view === 'fleet') return window.steSamurFleet.refresh(report);
        if (loading || saving || movePointer || armed || ((dirty || numberDirty) && !report)) return;
        const token = version;
        loading = true;
        setControls();
        if (report) message('Cargando recursos…');
        try {
            const data = await request('steSamurBoard');
            if (version !== token) return;
            if (!data.ok) throw new Error(data.reason || 'No se ha podido cargar el tablero.');
            updateBoard(data);
            if (report || boardMessage.dataset.error === 'true') message();
        } catch (error) {
            if (version === token) message(error.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message, true);
        } finally {
            if (version === token) {
                loading = false;
                setControls();
            }
        }
    }

    async function moveResource(id, destination) {
        const resource = getResource(id);
        if (!resource || !canMove()) return;
        if (loading) {
            message('Espera a que termine la actualización.', true);
            return;
        }
        const token = version;
        const selected = id === selectedId;
        const payload = { id, destination, resourceType: selected ? selectedType : resource.type };
        for (const [key, input] of Object.entries(fields)) {
            payload[key] = (selected ? input.value : resource[key] || '').trim();
        }
        if (['tetra1', 'tetra2'].some(key => /\D/.test(payload[key])) || /[^0-9+() -]/.test(payload.mobile)) {
            message('Revisa los números de TETRA y móvil.', true);
            return;
        }
        armed = false;
        saving = true;
        setControls();
        renderLocations();
        message('Guardando recurso…');
        try {
            const result = await request('steSamurMoveResource', payload);
            if (version !== token) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el recurso.');
            const previousType = resource.type;
            Object.assign(resource, {
                type: payload.resourceType, location: destination, tetra1: payload.tetra1,
                tetra2: payload.tetra2, mobile: payload.mobile, help: payload.help
            });
            if (resource.types.length === 1 && resource.types[0] === previousType) resource.types = [resource.type];
            if (selected) dirty = false;
            selectResource(id, resource.type);
            message(id + ' → ' + locationName(destination));
        } catch (error) {
            if (version === token) message(error.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message, true);
        } finally {
            if (version === token) {
                saving = false;
                setControls();
                renderLocations();
                if (!directory.hidden) renderDirectory();
            }
        }
    }

    workspace.addEventListener('click', event => {
        if (!session) return;
        const target = event.target.closest('.ste-base-row[data-ste-destination]');
        if (armed && target) return moveResource(selectedId, target.dataset.steDestination);
        const clicked = event.target.closest('button');
        if (!clicked) return;
        const value = clicked.dataset;
        if (value.steView) setView(value.steView);
        if (value.steArea) {
            boardArea = value.steArea;
            renderBoardArea();
        }
        if (value.steType) {
            search.value = '';
            const resource = getResource();
            selectResource(array(resource?.types).includes(value.steType) ? resource.id : '', value.steType);
        }
        if (value.steNumber || value.steResource) selectResource(value.steNumber || value.steResource);
        if (value.steOpenResource) {
            const resource = getResource(value.steOpenResource);
            search.value = '';
            boardArea = zones.some(zone => zone.id === resource.location) ? 'zones' : 'bases';
            setView('garage');
            selectResource(resource.id, resource.type);
        }
    });

    numberForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (numberField.disabled) return;
        const resource = getResource();
        const type = selectedType;
        const creating = !resource || event.submitter === addNumber;
        const number = numberField.value.trim();
        if (!/^[0-9]{1,20}$/.test(number)) {
            message('Introduce un número de flota de hasta 20 cifras.', true);
            return;
        }
        const token = version;
        let newId;
        saving = true;
        setControls();
        try {
            const payload = creating ? { resourceType: type, number } : { resourceId: resource.id, number };
            const result = await request('steSamurSaveFleetNumber', payload);
            if (version !== token) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el número.');
            if (selectedId === (resource?.id || '') && selectedType === type) numberDirty = false;
            if (creating) {
                newId = result.resourceId;
            } else {
                resource.number = number;
                renderRegister();
                renderLocations();
                message('Número de flota guardado: ' + number + '.');
            }
        } catch (error) {
            if (version === token) message(error.message, true);
        } finally {
            if (version === token) {
                saving = false;
                setControls();
            }
        }
        if (newId && version === token && view === 'garage') {
            await refresh(true);
            if (version !== token || view !== 'garage' || !getResource(newId)) return;
            if (selectedType === type && !dirty && !numberDirty && selectedId === (resource?.id || '')) {
                selectResource(newId, type);
            }
            message('Recurso ' + newId + ' añadido al Garaje.');
        }
    });
    numberField.addEventListener('input', () => { numberDirty = true; });

    crewButton.addEventListener('click', async () => {
        if (crewButton.disabled) return;
        const token = version;
        const id = selectedId;
        const plates = [...selectedCrew];
        saving = true;
        setControls();
        let failure = '';
        try {
            const result = await request('steSamurAssignCrew', { id, plates });
            if (!result.ok) failure = result.reason || 'No se ha podido guardar el equipo.';
            else if (selectedId === id) crewDirty = false;
        } catch (error) {
            failure = error.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message;
        } finally {
            if (version === token) {
                saving = false;
                await refresh(true);
                if (version === token) message(failure || 'Equipo asignado a ' + id + '.', Boolean(failure));
            }
        }
    });

    register.crew.addEventListener('change', event => {
        const { checked, dataset } = event.target;
        const plate = dataset.steCrew;
        if (!array(getResource()?.crew).includes(plate) && !pendingCrew.includes(plate)) return;
        if (checked) selectedCrew.add(plate);
        else selectedCrew.delete(plate);
        crewDirty = true;
        renderSelection(false);
    });

    for (const control of Object.values(fields)) {
        control.addEventListener('input', () => { dirty = true; });
    }
    search.addEventListener('input', () => { renderRegister(); renderSelection(false); });
    directorySearch.addEventListener('input', renderDirectory);
    byId('ste-board-refresh').addEventListener('click', () => refresh(true));
    for (const [id, direction] of [['ste-board-prev', -1], ['ste-board-next', 1]]) {
        byId(id).addEventListener('click', () => {
            const rows = candidates();
            const index = rows.findIndex(row => row.id === selectedId);
            if (rows[index + direction]) selectResource(rows[index + direction].id);
        });
    }
    park.addEventListener('click', () => {
        if (selectedId) moveResource(selectedId, 'parque');
        else message('Selecciona un número de flota o arrastra una unidad hasta Llevar a parque.', true);
    });
    place.addEventListener('click', () => {
        if (!selectedId) {
            message('Selecciona un número de flota antes de elegir una base o zona.', true);
            return;
        }
        armed = !armed;
        renderSelection(false);
        renderLocations();
        message(armed ? 'Selecciona la base o zona de destino.' : '');
        if (armed) locations.querySelector('button.ste-base-name')?.focus({ preventScroll: true });
    });

    function garageDropAt(event) {
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-ste-destination]');
        return target && (target === park || locations.contains(target)) ? target : null;
    }

    function highlightGarageDrop(target) {
        if (activeDrop === target) return;
        activeDrop?.classList.remove('is-target');
        activeDrop = target;
        activeDrop?.classList.add('is-target');
    }

    function finishGarageDrag() {
        const pointer = movePointer;
        movePointer = null;
        highlightGarageDrop(null);
        workspace.classList.remove('is-garage-dragging');
        if (pointer && workspace.hasPointerCapture(pointer.id)) workspace.releasePointerCapture(pointer.id);
    }

    workspace.addEventListener('pointerdown', event => {
        ignoreMoveClick = false;
        if (view !== 'garage' || event.button !== 0 || !event.isPrimary || !canMove() || loading) return;
        const source = event.target.closest('[data-ste-resource].can-drag, #ste-board-place.can-drag');
        if (!source) return;
        movePointer = { id: event.pointerId, resourceId: source.dataset.steResource || selectedId, x: event.clientX, y: event.clientY };
    });
    window.addEventListener('pointermove', event => {
        if (movePointer?.id !== event.pointerId) return;
        if (!visible() || view !== 'garage') return finishGarageDrag();
        if (!movePointer.dragging) {
            if (Math.hypot(event.clientX - movePointer.x, event.clientY - movePointer.y) < 6) return;
            movePointer.dragging = true;
            workspace.classList.add('is-garage-dragging');
            workspace.setPointerCapture(event.pointerId);
        }
        highlightGarageDrop(garageDropAt(event));
    });
    window.addEventListener('pointerup', event => {
        if (movePointer?.id !== event.pointerId || event.button !== 0) return;
        const { dragging, resourceId } = movePointer;
        if (!dragging) return finishGarageDrag();
        const target = garageDropAt(event);
        ignoreMoveClick = true;
        finishGarageDrag();
        if (target) moveResource(resourceId, target.dataset.steDestination);
    });
    for (const event of ['pointercancel', 'lostpointercapture']) {
        workspace.addEventListener(event, e => {
            if (movePointer?.id === e.pointerId) finishGarageDrag();
        });
    }
    window.addEventListener('blur', () => { if (movePointer) finishGarageDrag(); });
    workspace.addEventListener('click', event => {
        if (!ignoreMoveClick || event.detail === 0) return;
        ignoreMoveClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);

    window.addEventListener('message', event => {
        const action = event.data?.action;
        if (action === 'ste_samur_imv_refresh' && view === 'fleet') refresh();
        else if (['sucede_refresh', 'nuevo_aviso_tas', 'actualizar_aviso'].includes(action)) refresh();
    });

    function close() {
        document.getElementById('tablet-container').classList.remove('mdt-ste-samur-fleet');
        window.steSamurFleet.close();
        version++;
        session = request = null;
        resources = types = zones = pendingCrew = [];
        finishGarageDrag();
        ignoreMoveClick = false;
        selectedId = selectedType = '';
        numberDirty = false;
        selectedCrew.clear();
        crewDirty = dirty = armed = loading = saving = false;
        search.value = directorySearch.value = '';
        window.clearInterval(clock);
        window.clearInterval(refreshTimer);
    }

    window.steSamurBoard = {
        close,
        async open(nextSession, send, garageTarget = null) {
            const same = session && session.plate === nextSession.plate && session.role === nextSession.role
                && session.coverage === nextSession.coverage
                && array(session.coverageIds).join(',') === array(nextSession.coverageIds).join(',')
                && array(session.bases).map(base => base.id).join(',') === array(nextSession.bases).map(base => base.id).join(',');
            if (!same) close();
            session = nextSession;
            request = send;
            byId('ste-board-role').textContent = session.roleLabel;
            byId('ste-board-operator').textContent = session.operator;
            byId('ste-board-operator').title = session.operator;
            byId('ste-board-plate').textContent = 'Placa ' + session.plate;
            updateClock();
            if (!same) {
                updateBoard({});
                boardArea = 'bases';
                setView('garage');
                clock = window.setInterval(updateClock, 1000);
                refreshTimer = window.setInterval(refresh, 30000);
            } else if (view === 'fleet') {
                window.steSamurFleet.updateSession(session, request);
            } else if (view === 'details') {
                renderDetails();
            }
            if (garageTarget !== null && view !== 'garage') setView('garage');
            await refresh(!same || garageTarget !== null);
            const resource = garageTarget && getResource(garageTarget);
            if (visible() && view === 'garage' && resource) selectResource(resource.id, resource.type);
        }
    };
})();

