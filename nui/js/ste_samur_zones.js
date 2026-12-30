(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const panel = byId('ste-operational-zones');
    if (!panel) return;

    const list = byId('ste-zones-list');
    const add = byId('ste-zones-add');
    const dialog = byId('ste-zones-dialog');
    const form = byId('ste-zones-form');
    const nameField = form.elements.title;
    const callsignField = form.elements.callsign;
    const typeField = form.elements.resourceType;
    const numberField = form.elements.number;
    const psaField = form.elements.psa;
    const psaLabel = byId('ste-zones-psa-field');
    const submit = form.querySelector('button[type="submit"]');
    const cancel = byId('ste-zones-dialog-cancel');
    const columns = byId('ste-fleet-resources').closest('table').querySelector('colgroup');

    let controller = null;
    let model = null;
    let editZone = null;
    let zonePointer = null;
    let dropBand = null;
    let ignoreMoveClick = false;
    let repaintAfterMove = false;
    let pending = false;
    let loadMessage = '';

    function node(tag, value = '', className = '') {
        const element = document.createElement(tag);
        element.textContent = value;
        element.className = className;
        return element;
    }

    function zoneName(number) {
        if (number === 0) return 'ZONA PULL';
        if (number === 1) return 'ESPERA: C0 DE RECURSO';
        return 'S.E ZONA ' + (number - 1);
    }

    function message(value = '', error = false, inDialog = false) {
        const element = byId(inDialog ? 'ste-zones-dialog-feedback' : 'ste-zones-feedback');
        element.textContent = value;
        element.dataset.error = String(error);
    }

    function createBand(zone, resources, incidents, renderRow) {
        const name = zoneName(zone.number);
        const band = node('section', '', 'ste-zone-band');
        band.dataset.operationalZone = String(zone.number);
        if (zone.number >= 2) band.dataset.tone = String((zone.number - 2) % 4);

        const bar = node('header', '', 'ste-zone-titlebar');
        const count = node('span', String(resources.length), 'ste-zone-count');
        count.title = resources.length + (resources.length === 1 ? ' recurso' : ' recursos');
        const label = zone.title ? name + ' · ' + zone.title : name;
        const { editZones, operational } = controller.permissions;
        const title = node(editZones ? 'button' : 'span', label, 'ste-zone-title');
        title.title = label;
        if (editZones) {
            title.type = 'button';
            title.addEventListener('click', () => openDialog(zone, 'rename'));
        }
        const create = node(operational ? 'button' : 'span', operational ? '+' : '', 'ste-zone-add');
        if (operational) {
            create.type = 'button';
            create.title = 'Nuevo recurso en ' + name;
            create.setAttribute('aria-label', create.title);
            create.addEventListener('click', () => openDialog(zone, 'createResource'));
        }
        const actions = node('div', '', 'ste-zone-actions');
        if (zone.number >= 2 && canChange('createIncident')) {
            const notice = node('button', '+ Aviso', 'ste-zone-add');
            notice.type = 'button';
            notice.addEventListener('click', () => openDialog(zone, 'createIncident'));
            actions.append(notice);
        }
        if (zone.number >= 2 && operational) {
            const psa = node('button', '+ PSA', 'ste-zone-add');
            psa.type = 'button';
            psa.addEventListener('click', () => openDialog(zone, 'addPsa'));
            actions.append(psa);
        }
        actions.append(create);
        bar.append(count, title, actions);

        const tableScroll = node('div', '', 'ste-zone-table');
        if (zone.number >= 2 && (operational || controller.permissions.dispatch)) {
            tableScroll.dataset.zonePatient = '';
            tableScroll.tabIndex = 0;
            tableScroll.title = 'Doble clic en la zona para crear un aviso de paciente del PSA';
            tableScroll.setAttribute('aria-label', label + ' · Crear aviso de paciente del PSA');
        }
        const table = node('table', '', 'ste-fleet-resources');
        table.setAttribute('aria-label', name);
        const body = document.createElement('tbody');
        const short = zone.number === 0 ? 'PULL' : zone.number === 1 ? 'Espera' : 'ZON' + (zone.number - 1);
        for (const resource of resources) {
            const row = renderRow(resource, short);
            if (resource.canMoveZone && operational) {
                const control = row.querySelector('[data-fleet-select-resource]');
                control.dataset.operationalResource = resource.id;
                control.title = (control.title ? control.title + ' · ' : '') + 'Arrastra el recurso a otra zona';
            }
            body.append(row);
        }
        table.append(columns.cloneNode(true), body);
        tableScroll.append(table);
        if (tableScroll.hasAttribute('data-zone-patient')) tableScroll.append(node('div', '', 'ste-zone-patient-space'));
        band.append(bar, tableScroll);
        if (zone.number >= 2) {
            const notices = node('section', '', 'ste-zone-incidents');
            notices.setAttribute('aria-label', 'Avisos de ' + label);
            notices.append(node('strong', 'Avisos (' + incidents.length + ')'));
            for (const incident of incidents) {
                const summary = [incident.id, incident.code, incident.type, incident.address].filter(Boolean).join(' · ');
                const button = node('button', summary);
                button.type = 'button';
                button.dataset.zoneIncident = incident.id;
                button.title = summary;
                button.addEventListener('click', () => controller.openIncident(incident.id));
                notices.append(button);
            }
            band.append(notices);
        }
        return band;
    }

    function paint() {
        if (!controller) return;
        if (zonePointer) {
            repaintAfterMove = true;
            return;
        }
        repaintAfterMove = false;
        add.hidden = !controller.permissions.editZones;
        add.disabled = pending || !model;
        if (!model) {
            list.replaceChildren(node('p', loadMessage || 'Cargando zonas operativas…', 'ste-fleet-feedback'));
            return;
        }

        const groups = new Map(model.zones.map(zone => [zone.number, []]));
        for (const resource of model.resources) groups.get(resource.zone)?.push(resource);
        const { scrollTop } = list;
        const positions = new Map();
        for (const band of list.querySelectorAll('[data-operational-zone]')) {
            const table = band.querySelector('.ste-zone-table');
            positions.set(band.dataset.operationalZone, {
                table: [table.scrollLeft, table.scrollTop],
                incidents: band.querySelector('.ste-zone-incidents')?.scrollTop || 0
            });
        }
        const bands = model.zones.map(zone => createBand(zone, groups.get(zone.number),
            model.incidents.filter(incident => incident.operationalZoneId === zone.id), model.renderRow));
        list.replaceChildren(...bands);
        for (const band of bands) {
            const position = positions.get(band.dataset.operationalZone);
            if (!position) continue;
            band.querySelector('.ste-zone-table').scrollTo(...position.table);
            const notices = band.querySelector('.ste-zone-incidents');
            if (notices) notices.scrollTop = position.incidents;
        }
        list.scrollTop = scrollTop;
    }

    function canChange(action) {
        if (action === 'createIncident') return controller?.permissions.dispatch || controller?.permissions.operational;
        const permission = (action === 'rename' || action === 'addZone') ? 'editZones' : 'operational';
        return controller?.permissions[permission];
    }

    function openDialog(zone, action) {
        if (!canChange(action) || pending || dialog.open || !model) return;
        editZone = { number: zone.number, id: zone.id, action, requestId: crypto.randomUUID() };
        const rename = action === 'rename';
        const notice = action === 'createIncident';
        const addPsa = action === 'addPsa';
        form.reset();
        byId('ste-zones-dialog-title').textContent = rename ? 'Situación de la base'
            : notice ? 'Nuevo aviso en el punto' : addPsa ? 'Añadir PSA' : 'Alta de recurso';
        byId('ste-zones-dialog-base').textContent = [zoneName(zone.number), zone.title].filter(Boolean).join(' · ');
        nameField.hidden = !rename;
        nameField.value = zone.title || '';
        byId('ste-zones-resource-fields').hidden = rename || notice;
        byId('ste-zones-incident-fields').hidden = !notice;
        if (!rename && !notice) {
            typeField.replaceChildren(...model.types.map(type => new Option(
                type.label ? type.id + ' · ' + type.label : type.id, type.id)));
            if (model.types.some(type => type.id === 'SVB')) typeField.value = 'SVB';
            if (addPsa) typeField.value = 'PSA';
            typeField.disabled = addPsa;
            updatePsaOptions();
        }
        message('', false, true);
        dialog.showModal();
        (rename ? nameField : notice ? form.elements.incidentCode : callsignField).focus();
    }

    function updatePsaFields() {
        const selected = !psaLabel.hidden && Boolean(psaField.value);
        for (const field of [callsignField, numberField]) {
            field.closest('label').hidden = selected;
            field.disabled = selected;
        }
    }

    function updatePsaOptions() {
        const isPsa = typeField.value === 'PSA';
        const showPsa = ['PSA', 'RDRP'].includes(typeField.value) && editZone.number >= 2;
        const available = showPsa ? model.resources.filter(resource => resource.isPsa && resource.canMoveZone) : [];
        psaLabel.hidden = !showPsa;
        psaField.replaceChildren(new Option(isPsa ? 'Dar de alta un PSA nuevo' : 'Seleccionar PSA existente…', ''),
            ...available.map(resource => new Option(resource.id + (resource.zone === editZone.number ? ' · En esta zona' : ''), resource.id)));
        psaField.disabled = !available.length;
        updatePsaFields();
    }

    typeField.addEventListener('change', updatePsaOptions);
    psaField.addEventListener('change', updatePsaFields);

    async function change(payload, success, inDialog = false, endpoint = 'steSamurConfigureOperationalZones') {
        if (!canChange(payload.action) || pending) return;
        const active = controller;
        pending = submit.disabled = cancel.disabled = true;
        message('Guardando…', false, inDialog);
        try {
            const result = await active.send(endpoint, payload);
            if (controller !== active) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido guardar el cambio.');
            if (inDialog) dialog.close();
            message(typeof success === 'function' ? success(result) : success);
            active.refresh();
        } catch (error) {
            if (controller === active) message(error.name === 'AbortError' ? 'El MDT no ha confirmado el cambio.' : error.message, true, inDialog);
        } finally {
            if (controller === active) pending = submit.disabled = cancel.disabled = false;
        }
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!editZone) return;
        const { number: zone, action } = editZone;
        if (action === 'createIncident') {
            const code = form.elements.incidentCode.value.trim();
            if (!code) {
                message('Selecciona el código inicial del aviso.', true, true);
                form.elements.incidentCode.focus();
                return;
            }
            change({ action, state: 'point', zoneId: editZone.id, requestId: editZone.requestId, code,
                pointAddress: form.elements.incidentAddress.value, comment: form.elements.incidentNotes.value },
                result => 'Aviso ' + result.id + ' registrado en ' + zoneName(zone) + '.', true, 'steSamurCreateFleetIncident');
            return;
        }
        if (action === 'rename') {
            change({ action, zone, title: nameField.value }, 'Situación de la base guardada.', true);
            return;
        }
        if (!psaLabel.hidden && psaField.value) {
            change({ action: 'placePsa', resourceId: psaField.value, zone }, psaField.value + ' añadido a ' + zoneName(zone) + '.', true);
            return;
        }
        const callsign = callsignField.value.trim();
        const resourceId = typeField.value === 'PSA' && /^\d+$/.test(callsign) ? 'PSA-' + callsign : callsign;
        if (!resourceId) {
            message('Introduce un indicativo de recurso.', true, true);
            callsignField.focus();
            return;
        }
        change({ action: 'createResource', zone, resourceId, resourceType: typeField.value, number: numberField.value.trim() },
            'Recurso creado en ' + zoneName(zone) + '.', true);
    });

    add.addEventListener('click', () => change({ action: 'addZone' }, 'Zona operativa añadida.'));
    cancel.addEventListener('click', () => { if (!pending) dialog.close(); });
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        if (!pending) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (!pending) dialog.close();
    });

    function highlightZone(band) {
        if (band === dropBand) return;
        dropBand?.classList.remove('is-drop-target');
        dropBand = band;
        dropBand?.classList.add('is-drop-target');
    }

    function finishMove() {
        const pointer = zonePointer;
        zonePointer = null;
        highlightZone(null);
        list.classList.remove('is-zone-dragging');
        if (pointer && list.hasPointerCapture(pointer.id)) list.releasePointerCapture(pointer.id);
        if (repaintAfterMove) requestAnimationFrame(() => { if (repaintAfterMove) paint(); });
    }

    function zoneAt(event) {
        const band = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-operational-zone]');
        return band && list.contains(band) ? band : null;
    }

    list.addEventListener('pointerdown', event => {
        ignoreMoveClick = false;
        if (event.button !== 0 || !event.isPrimary || !canChange('move') || pending) return;
        const control = event.target.closest('[data-operational-resource]');
        if (control) {
            zonePointer = { id: event.pointerId, resourceId: control.dataset.operationalResource, x: event.clientX, y: event.clientY };
        }
    });
    window.addEventListener('pointermove', event => {
        if (zonePointer?.id !== event.pointerId) return;
        if (!canChange('move') || panel.hidden) return finishMove();
        if (!zonePointer.dragging) {
            if (Math.hypot(event.clientX - zonePointer.x, event.clientY - zonePointer.y) < 6) return;
            zonePointer.dragging = true;
            list.classList.add('is-zone-dragging');
            list.setPointerCapture(event.pointerId);
        }
        highlightZone(zoneAt(event));
    });
    window.addEventListener('pointerup', event => {
        if (zonePointer?.id !== event.pointerId || event.button !== 0) return;
        const { dragging, resourceId } = zonePointer;
        if (!dragging) return finishMove();
        const band = zoneAt(event);
        ignoreMoveClick = true;
        finishMove();
        if (!band || !canChange('move')) return;

        const zone = Number(band.dataset.operationalZone);
        const resource = model?.resources.find(item => item.id === resourceId);
        if (resource?.canMoveZone && resource.zone !== zone) {
            change({ action: 'move', resourceId, zone }, (resource.number || resource.id) + ' movido a ' + zoneName(zone) + '.');
        }
    });
    for (const event of ['pointercancel', 'lostpointercapture']) {
        list.addEventListener(event, e => {
            if (zonePointer?.id === e.pointerId) finishMove();
        });
    }
    window.addEventListener('blur', () => { if (zonePointer) finishMove(); });
    list.addEventListener('click', event => {
        if (!ignoreMoveClick || event.detail === 0) return;
        ignoreMoveClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);

    function openPsaFromWorkspace(workspace) {
        if (!workspace || !model || pending || dialog.open || zonePointer?.dragging) return;
        const number = Number(workspace.closest('[data-operational-zone]').dataset.operationalZone);
        const zone = model.zones.find(item => item.number === number);
        if (!zone) return;
        const label = zone.title ? zoneName(number) + ' · ' + zone.title : zoneName(number);
        controller.openPsaPatient({ number, label });
    }

    list.addEventListener('dblclick', event => {
        if (event.target.closest('button, input, select, textarea, a')) return;
        if (event.target.closest('tr') && !event.target.closest('.ste-fleet-unassigned, .ste-fleet-spacer')) return;
        openPsaFromWorkspace(event.target.closest('[data-zone-patient]'));
    });
    list.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !event.target.matches('[data-zone-patient]')) return;
        event.preventDefault();
        openPsaFromWorkspace(event.target);
    });

    window.steSamurZones = {
        open(options) {
            controller = options;
            model = null;
            loadMessage = '';
            list.scrollTop = 0;
            message();
            panel.hidden = false;
            paint();
        },
        updatePermissions(permissions) {
            if (!controller) return;
            controller.permissions = permissions;
            if (zonePointer && !canChange('move')) finishMove();
            paint();
        },
        render(data, resources, renderRow, incidents, error = '') {
            if (!controller) return;
            model = data ? { zones: data.zones, types: data.types, resources, renderRow, incidents } : null;
            loadMessage = error;
            paint();
        },
        close() {
            controller = model = editZone = null;
            pending = submit.disabled = cancel.disabled = false;
            panel.hidden = true;
            if (dialog.open) dialog.close();
            repaintAfterMove = ignoreMoveClick = false;
            finishMove();
        }
    };
})();

