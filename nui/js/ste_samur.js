(function () {
    'use strict';

    const form = document.getElementById('ste-samur-form');
    if (!form) return;

    const tab = document.getElementById('tab-ste-samur');
    const tablet = document.getElementById('tablet-container');
    const access = document.getElementById('ste-samur-access');
    const workspace = document.getElementById('ste-samur-workspace');
    const plate = document.getElementById('ste-samur-plate');
    const operator = document.getElementById('ste-samur-operator');
    const loginMessage = document.getElementById('ste-samur-login-message');
    const workspaceMessage = document.getElementById('ste-samur-workspace-message');
    const retry = document.getElementById('ste-samur-retry');
    const submit = document.getElementById('ste-samur-submit');
    const logoutButton = document.getElementById('ste-samur-logout');
    const supervisor = document.getElementById('ste-samur-supervisor');
    const supervisorNote = document.getElementById('ste-samur-supervisor-note');
    const baseList = document.getElementById('ste-samur-base-list');
    const baseHint = document.getElementById('ste-samur-base-hint');
    const fields = Array.from(form.querySelectorAll('fieldset'));

    let context = null;
    let session = null;
    let selectedBases = { single: [], split: [] };
    let pending = false;
    let contextRefreshQueued = false;
    let revision = 0;
    let garageTarget = null;
    let logoutRequest = Promise.resolve();

    async function post(action, payload = {}) {
        if (typeof GetParentResourceName !== 'function') throw new Error('NUI no disponible');
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch(`https://${GetParentResourceName()}/${action}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=UTF-8' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            if (!response.ok) throw new Error('Respuesta NUI no válida');
            return await response.json();
        } finally {
            window.clearTimeout(timer);
        }
    }

    function showMessage(element, message = '', isError = false) {
        element.textContent = message;
        element.dataset.error = String(isError);
    }

    function updateControls() {
        fields.forEach(field => { field.disabled = pending || !context; });
        submit.disabled = pending || !context;
        retry.disabled = pending;
        logoutButton.disabled = pending;
        supervisor.disabled = !context?.canSupervise;
        supervisorNote.textContent = context && !context.canSupervise
            ? 'Requiere permisos de administración del MDT'
            : 'Administración del sistema';
        if (supervisor.disabled && supervisor.checked) form.elements.role.value = 'normal';
    }

    function setPending(value) {
        pending = value;
        updateControls();
        if (!pending && contextRefreshQueued) {
            contextRefreshQueued = false;
            queueMicrotask(() => {
                if (!tab.classList.contains('hidden')) window.steSamurOpen();
            });
        }
    }

    function renderBases() {
        const mode = form.elements.coverage.value;
        const mirror = mode === 'mirror';
        const bases = context?.bases || [];
        const zones = context?.zones || [];
        const available = [...bases, ...zones];
        if (!mirror) selectedBases[mode] = selectedBases[mode].filter(id => available.some(place => place.id === id));
        baseList.hidden = !available.length;
        baseList.replaceChildren();

        if (mirror) {
            baseHint.textContent = 'Se atenderán todas las bases y zonas.';
        } else {
            baseHint.textContent = mode === 'single' ? 'Selecciona una base o zona.' : 'Selecciona al menos dos bases o zonas.';
        }
        for (const base of available) {
            if (base === bases[0] || base === zones[0]) {
                const heading = document.createElement('strong');
                heading.textContent = base === bases[0] ? 'Bases' : 'Zonas DRP';
                baseList.append(heading);
            }
            const label = document.createElement('label');
            const input = document.createElement('input');
            input.type = mode === 'single' ? 'radio' : 'checkbox';
            input.name = 'base';
            input.value = base.id;
            input.disabled = mirror;
            input.checked = mirror || (selectedBases[mode] || []).includes(base.id);
            const name = zones.includes(base) ? 'S.E ZONA ' + (base.number - 1) + ' · ' + base.label : base.label;
            label.append(input, document.createTextNode(name));
            baseList.append(label);
        }
    }

    function showSession(data) {
        session = data || null;
        access.hidden = Boolean(session);
        workspace.hidden = !session;
        tablet.classList.toggle('mdt-ste-samur-active', Boolean(session));
        if (!session) {
            window.steSamurBoard?.close();
            if (window.lastTabletTab === 'ste-samur' && window.mdtDesktopWindowMaximized['ste-samur']) {
                window.mdtResetDesktopWindow('ste-samur');
            }
            return;
        }

        showMessage(workspaceMessage);
        window.steSamurBoard?.open(session, post, garageTarget);
        garageTarget = null;
    }

    window.steSamurOpenGarage = function (callsign) {
        garageTarget = callsign || '';
        window.changeTab('ste-samur');
        if (window.lastTabletTab !== 'ste-samur') garageTarget = null;
    };

    window.steSamurOpen = async function () {
        if (pending) return;
        const request = ++revision;
        setPending(true);
        retry.hidden = true;
        if (!session) showMessage(loginMessage, 'Consultando el acceso…');
        let accessDenied = false;
        try {
            await logoutRequest;
            if (request !== revision) return;
            const result = await post('steSamurContext');
            if (request !== revision) return;
            if (!result.ok) {
                accessDenied = result.retryable !== true;
                throw new Error(result.reason || 'No se ha podido comprobar el acceso.');
            }

            context = result;
            plate.value = result.plate;
            operator.textContent = result.operator;
            renderBases();
            showMessage(loginMessage);
            showSession(result.session);
        } catch (error) {
            if (request !== revision) return;
            const message = error?.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message;
            if (session && !accessDenied) {
                showMessage(workspaceMessage, message, true);
                return;
            }
            context = null;
            plate.value = '';
            plate.placeholder = '—';
            operator.textContent = '';
            renderBases();
            showSession(null);
            retry.hidden = false;
            showMessage(loginMessage, message, true);
        } finally {
            if (request === revision) setPending(false);
        }
    };

    form.addEventListener('change', event => {
        if (event.target.name === 'coverage') renderBases();
        if (event.target.name === 'base') {
            selectedBases[form.elements.coverage.value] = Array.from(baseList.querySelectorAll('input:checked'), input => input.value);
        }
        showMessage(loginMessage);
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!context || pending) return;

        const coverage = form.elements.coverage.value;
        const bases = selectedBases[coverage] || [];
        if (coverage === 'single' && bases.length !== 1) {
            showMessage(loginMessage, 'Selecciona una base o zona para Un Puesto.', true);
            baseList.querySelector('input')?.focus();
            return;
        }
        if (coverage === 'split' && bases.length < 2) {
            showMessage(loginMessage, 'Selecciona al menos dos bases o zonas para Dos con Bases Divididas.', true);
            baseList.querySelector('input')?.focus();
            return;
        }
        const payload = {
            role: form.elements.role.value,
            coverage,
            bases,
            tetra: true,
            nearby: form.elements.nearby.value === 'on'
        };

        const request = ++revision;
        setPending(true);
        showMessage(loginMessage, 'Iniciando sesión…');
        try {
            const result = await post('steSamurLogin', payload);
            if (request !== revision) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido iniciar la sesión.');
            showMessage(loginMessage);
            showSession(result.session);
        } catch (error) {
            if (request === revision) showMessage(loginMessage, error?.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message, true);
        } finally {
            if (request === revision) setPending(false);
        }
    });

    retry.addEventListener('click', () => window.steSamurOpen());
    logoutButton.addEventListener('click', async () => {
        if (pending) return;
        const request = ++revision;
        setPending(true);
        showMessage(workspaceMessage, 'Cerrando sesión…');
        try {
            const result = await post('steSamurLogout');
            if (request !== revision) return;
            if (!result.ok) throw new Error(result.reason || 'No se ha podido cerrar la sesión.');
            showSession(null);
        } catch (error) {
            if (request === revision) showMessage(workspaceMessage, error?.name === 'AbortError' ? 'El MDT no ha respondido.' : error.message, true);
        } finally {
            if (request === revision) setPending(false);
        }
    });

    window.steSamurClose = function () {
        if (session || pending) logoutRequest = post('steSamurLogout').catch(() => {});
        revision++;
        contextRefreshQueued = false;
        context = null;
        showSession(null);
        form.reset();
        selectedBases = { single: [], split: [] };
        plate.value = '';
        plate.placeholder = 'Consultando…';
        operator.textContent = '';
        retry.hidden = true;
        showMessage(loginMessage);
        renderBases();
        setPending(false);
        window.steSamurMinimized = false;
        window.mdtResetDesktopWindow('ste-samur');
        window.changeTab('home');
    };

    window.addEventListener('message', event => {
        const action = event.data?.action;
        if (action !== 'app_manager_context_changed' && action !== 'app_manager_refresh') return;
        if (tab.classList.contains('hidden')) return;
        if (pending) contextRefreshQueued = true;
        else window.steSamurOpen();
    });

    updateControls();
})();
