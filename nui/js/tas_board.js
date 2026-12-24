(function () {
    'use strict';

    const view = {
        profile: '---',
        incidents: [],
        states: [],
        selectedIncident: 1,
        selectedState: 1,
        interactive: false
    };

    const byId = id => document.getElementById(id);
    const esc = value => String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    function priority(value) {
        const text = String(value || '').trim().toUpperCase();
        if (!text) return 'S/P';
        return text.startsWith('P') ? text : `P${text}`;
    }

    function selectedIncident() {
        return view.incidents[Math.max(0, view.selectedIncident - 1)] || null;
    }

    function renderIncidentRows() {
        const body = byId('incident-rows');
        const empty = byId('empty-list');
        body.innerHTML = '';
        empty.classList.toggle('hidden', view.incidents.length > 0);
        const selectedIndex = Math.max(0, Math.min(view.incidents.length - 1, view.selectedIncident - 1));
        const firstVisible = Math.max(0, Math.min(selectedIndex - 5, Math.max(0, view.incidents.length - 6)));
        view.incidents.slice(firstVisible, firstVisible + 6).forEach((incident, index) => {
            const absoluteIndex = firstVisible + index + 1;
            const tr = document.createElement('tr');
            if (absoluteIndex === view.selectedIncident) tr.className = 'selected';
            tr.innerHTML = `
                <td class="exp">${esc(incident.id || '---')}</td>
                <td class="priority priority-cell">${esc(priority(incident.priority))}</td>
                <td class="status"><span class="status-pill">${esc(incident.status || 'Pendiente de asignacion de recurso')}</span></td>
                <td>${esc(incident.typification || 'NO TIPIFICADO')}</td>
                <td>${esc(incident.location || 'SIN DIRECCION')}</td>
                <td class="municipality">${esc(incident.municipality || '---')}</td>
                <td class="date">${esc(incident.date || '---')}</td>`;
            body.appendChild(tr);
        });
        byId('incident-count').textContent = `(${view.incidents.length})`;
        byId('total-count').textContent = `(${view.incidents.length})`;
    }

    function renderComments(incident) {
        const body = byId('comment-rows');
        const comments = incident && Array.isArray(incident.comments) ? incident.comments : [];
        body.innerHTML = comments.length
            ? comments.slice(-7).map(entry => `<tr><td>${esc(entry.agency || '---')}</td><td>${esc(entry.time || '--:--:--')}</td><td>${esc(entry.operator || '---')}</td><td>${esc(entry.text || '')}</td><td>${esc(entry.type || '')}</td></tr>`).join('')
            : '<tr class="empty-row"><td colspan="5">SIN COMUNICACIONES REGISTRADAS</td></tr>';
    }

    function renderAgencies(incident) {
        const body = byId('agency-rows');
        const states = incident && Array.isArray(incident.states) ? incident.states : [];
        body.innerHTML = states.length
            ? states.slice(0, 8).map(entry => `<tr><td>${esc(entry.agency || '---')}</td><td>${esc(entry.state || 'Pendiente de asignacion de recurso')}</td><td>${esc(entry.changed || '--:--:--')}</td></tr>`).join('')
            : '<tr class="empty-row"><td colspan="3">SIN AGENCIAS REGISTRADAS</td></tr>';
    }

    function renderDetail() {
        const incident = selectedIncident();
        const detail = byId('detail');
        detail.classList.toggle('disabled', !incident);
        byId('detail-id').textContent = incident ? incident.id : '---';
        byId('detail-priority').textContent = incident ? priority(incident.priority) : '---';
        byId('detail-type').textContent = incident ? (incident.typification || 'NO TIPIFICADO') : 'NO TIPIFICADO';
        byId('detail-location').textContent = incident ? (incident.location || 'SIN DIRECCION') : 'SIN DIRECCION';
        byId('record-id').textContent = incident ? incident.id : '---';
        byId('record-operator').textContent = incident ? (incident.operator || '---') : '---';
        byId('record-status').textContent = incident ? (incident.status || '---') : '---';
        renderComments(incident);
        renderAgencies(incident);
    }

    function renderStates() {
        const container = byId('state-actions');
        container.innerHTML = view.states.map((state, index) => `<span class="state-button${view.interactive && index + 1 === view.selectedState ? ' selected' : ''}">${esc(state)}</span>`).join('');
    }

    function render() {
        byId('profile-name').textContent = view.profile || '---';
        byId('action-profile').textContent = view.profile || '---';
        byId('control-hint').textContent = view.interactive
            ? 'FLECHAS ARRIBA/ABAJO: AVISO  |  IZQUIERDA/DERECHA: ESTADO  |  ENTER: ENVIAR'
            : 'ACERQUESE A LA PIZARRA PARA GESTIONAR LOS AVISOS';
        byId('control-hint').classList.toggle('active', view.interactive);
        renderIncidentRows();
        renderDetail();
        renderStates();
    }

    window.addEventListener('message', event => {
        const data = event.data || {};
        if (data.action !== 'tas_board_render') return;
        view.profile = String(data.profile || '---');
        view.incidents = Array.isArray(data.incidents) ? data.incidents : [];
        view.states = Array.isArray(data.states) ? data.states : [];
        view.selectedIncident = Math.max(1, Number(data.selectedIncident) || 1);
        view.selectedState = Math.max(1, Number(data.selectedState) || 1);
        view.interactive = data.interactive === true;
        render();
    });

    render();
}());
