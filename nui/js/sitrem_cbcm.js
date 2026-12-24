(function () {
    'use strict';

    const state = {
        authenticated: false,
        loading: false,
        context: null,
        activeModule: '',
        clockTimer: null,
        loginAt: 0,
        post: 'PUESTO CECOP',
        posts: [],
        positions: [],
        permissions: { view: true },
        cecopAccess: false,
        isCecopAdmin: false,
        canManagePersonnel: false,
    };
    let shellPromise = null;

    function post(endpoint, payload) {
        return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload || {}),
        }).then(response => response.json());
    }

    function requestRegistry() {
        return fetch(`https://${GetParentResourceName()}/pedirRegistro112`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({}),
        }).catch(() => {});
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function bindShell() {
        const form = byId('cbcm-login-form');
        if (form && form.dataset.cbcmBound !== 'true') {
            form.dataset.cbcmBound = 'true';
            form.addEventListener('submit', event => {
                event.preventDefault();
                window.sitremCbcmLogin();
            });
        }
    }

    function ensureShell() {
        const mount = byId('tab-cecop');
        if (!mount) return Promise.reject(new Error('No se ha encontrado el contenedor SITREM-CBCM.'));
        if (byId('cbcm-login-screen')) {
            bindShell();
            return Promise.resolve(mount);
        }
        if (shellPromise) return shellPromise;

        const fragmentUrl = mount.dataset.sitremCbcmFragment || 'html/sitrem_cbcm.html';
        shellPromise = fetch(fragmentUrl, { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error(`No se ha podido cargar SITREM-CBCM (${response.status}).`);
                return response.text();
            })
            .then(markup => {
                mount.innerHTML = markup;
                bindShell();
                window.dispatchEvent(new CustomEvent('sitremCbcmShellReady'));
                return mount;
            })
            .catch(error => {
                shellPromise = null;
                mount.innerHTML = `<div class="cbcm-shell-loading" role="alert">${error.message || 'No se ha podido cargar SITREM-CBCM.'}</div>`;
                throw error;
            });

        return shellPromise;
    }

    function showOnly(screenId) {
        ['cbcm-login-screen', 'cbcm-launcher-screen', 'cbcm-cecop-module', 'cbcm-parques-module'].forEach(id => {
            const element = byId(id);
            if (element) element.classList.toggle('hidden', id !== screenId);
        });
    }

    function setTitle(text) {
        const title = byId('cbcm-window-title');
        if (title) title.textContent = text;
    }

    function formatClock() {
        const now = new Date();
        const pad = value => String(value).padStart(2, '0');
        return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }

    function startClock() {
        const render = () => {
            const target = byId('cbcm-launcher-clock');
            if (target) target.textContent = formatClock();
        };
        render();
        if (!state.clockTimer) state.clockTimer = window.setInterval(render, 1000);
    }

    function stopClock() {
        if (state.clockTimer) window.clearInterval(state.clockTimer);
        state.clockTimer = null;
    }

    function renderContext(context) {
        const plate = byId('cbcm-login-plate');
        const name = byId('cbcm-login-name');
        const error = byId('cbcm-login-error');
        const submit = byId('cbcm-login-submit');
        state.context = context || null;
        state.cecopAccess = Boolean(context && context.cecopAccess);
        state.isCecopAdmin = Boolean(context && context.isCecopAdmin);
        state.canManagePersonnel = Boolean(context && context.canManagePersonnel);
        if (context && Array.isArray(context.posts)) state.posts = context.posts.slice();
        if (context && context.session) applyCecopSession(context.session, context.posts);

        if (plate) plate.value = context && context.plate ? context.plate : 'SIN ASIGNAR';
        if (name) name.value = context && context.name ? context.name : '';
        if (error) error.textContent = context && context.ok ? '' : ((context && context.reason) || 'Acceso no disponible.');
        if (submit) submit.disabled = !(context && context.ok);
        updateLauncherAccess();
    }

    function updateLauncherAccess() {
        const button = byId('cbcm-module-cecop');
        const note = byId('cbcm-module-cecop-note');
        if (!button) return;
        button.disabled = !state.cecopAccess;
        button.classList.toggle('is-disabled', !state.cecopAccess);
        if (note) {
            note.textContent = state.cecopAccess
                ? (state.isCecopAdmin ? 'Acceso de administracion / todos los perfiles' : 'Acceso autorizado segun perfiles asignados')
                : 'Acceso pendiente de autorizacion en Personal / Gestion Individual';
        }
    }

    function applyCecopSession(session, posts) {
        session = session || {};
        if (Array.isArray(posts)) state.posts = posts.slice();
        state.positions = Array.isArray(session.positions) ? session.positions.slice() : [];
        state.permissions = Object.assign({ view: true }, session.permissions || {});
        state.cecopAccess = session.cecopAccess === true;
        state.isCecopAdmin = session.isCecopAdmin === true;
        state.canManagePersonnel = session.canManagePersonnel === true;
        state.context = Object.assign({}, state.context || {}, {
            cecopAccess: state.cecopAccess,
            isCecopAdmin: state.isCecopAdmin,
            canManagePersonnel: state.canManagePersonnel,
        });
        state.post = state.positions.length ? state.positions.join(' / ') : 'SIN PUESTO OPERATIVO';
        if (typeof window.cecopV2ApplySession === 'function') {
            window.cecopV2ApplySession({
                posts: state.posts.slice(),
                positions: state.positions.slice(),
                permissions: Object.assign({}, state.permissions),
            });
        }
        updateLauncherAccess();
    }

    window.sitremCbcmPrepareLogin = function () {
        if (!byId('cbcm-login-screen')) {
            ensureShell().then(() => window.sitremCbcmPrepareLogin()).catch(() => {});
            return;
        }
        if (state.loading) return;
        stopClock();
        state.loading = true;
        state.activeModule = '';
        setTitle('SITREM-CBCM - [Control de acceso]');
        showOnly('cbcm-login-screen');
        renderContext({ ok: false, plate: 'CONSULTANDO...', name: '', reason: '' });

        post('sitremCbcmGetLoginContext', {}).then(result => {
            renderContext(result || { ok: false, reason: 'No se ha podido identificar al usuario.' });
        }).catch(() => {
            renderContext({ ok: false, plate: 'NO DISPONIBLE', reason: 'No se ha podido conectar con el servidor.' });
        }).finally(() => {
            state.loading = false;
        });
    };

    window.sitremCbcmLogin = function () {
        const submit = byId('cbcm-login-submit');
        const error = byId('cbcm-login-error');
        if (!state.context || !state.context.ok || state.loading) return;
        state.loading = true;
        if (submit) submit.disabled = true;
        if (error) error.textContent = 'Validando acceso...';

        post('sitremCbcmLogin', { plate: state.context.plate || '' }).then(result => {
            if (!result || !result.ok) {
                if (error) error.textContent = (result && result.reason) || 'No se ha podido iniciar sesion.';
                return;
            }
            state.authenticated = true;
            state.context = Object.assign({}, state.context || {}, result);
            applyCecopSession(result.session || {}, result.posts);
            if (!state.loginAt) state.loginAt = Date.now();
            window.sitremCbcmShowLauncher();
        }).catch(() => {
            if (error) error.textContent = 'El servidor no ha confirmado el inicio de sesion.';
        }).finally(() => {
            state.loading = false;
            if (submit) submit.disabled = !(state.context && state.context.ok);
        });
    };

    window.sitremCbcmShowLauncher = function () {
        if (!byId('cbcm-launcher-screen')) {
            ensureShell().then(() => window.sitremCbcmShowLauncher()).catch(() => {});
            return;
        }
        if (!state.authenticated) {
            window.sitremCbcmPrepareLogin();
            return;
        }
        if (typeof window.cecopV2Suspend === 'function') window.cecopV2Suspend();
        if (typeof window.sitremParquesSuspend === 'function') window.sitremParquesSuspend();
        state.activeModule = '';
        const summary = byId('cbcm-session-summary');
        const parksUser = byId('cbcm-parques-user');
        const identity = `${state.context && state.context.name ? state.context.name : 'Usuario'} - Placa ${state.context && state.context.plate ? state.context.plate : 'sin asignar'}`;
        if (summary) summary.textContent = `Sesion iniciada: ${identity}`;
        if (parksUser) parksUser.textContent = identity;
        updateLauncherAccess();
        setTitle('SITREM-CBCM - [Seleccion de modulo]');
        showOnly('cbcm-launcher-screen');
        startClock();
        if (typeof window.cecopV2UpdateSession === 'function') window.cecopV2UpdateSession();
    };

    window.sitremCbcmOpenModule = function (moduleName) {
        if (!byId('cbcm-cecop-module')) {
            ensureShell().then(() => window.sitremCbcmOpenModule(moduleName)).catch(() => {});
            return;
        }
        if (!state.authenticated) {
            window.sitremCbcmPrepareLogin();
            return;
        }
        const module = moduleName === 'parques' ? 'parques' : 'cecop';
        if (module === 'cecop' && !state.cecopAccess) {
            window.sitremCbcmShowLauncher();
            return;
        }
        stopClock();
        state.activeModule = module;
        if (module === 'cecop') {
            if (typeof window.sitremParquesSuspend === 'function') window.sitremParquesSuspend();
            setTitle('SITREM-CBCM - [SITREM CECOP]');
            showOnly('cbcm-cecop-module');
            if (typeof window.cecopV2Open === 'function') window.cecopV2Open();
            else {
                if (typeof window.switchCecopTab === 'function') window.switchCecopTab('activo');
                if (typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
            }
            requestRegistry();
            return;
        }
        if (typeof window.cecopV2Suspend === 'function') window.cecopV2Suspend();
        setTitle('SITREM-CBCM - [SITREM PARQUES]');
        showOnly('cbcm-parques-module');
        if (typeof window.sitremParquesOpen === 'function') window.sitremParquesOpen();
    };

    window.sitremCbcmOpen = function (restoring) {
        ensureShell().then(() => {
            if (state.authenticated) {
                if (state.activeModule) window.sitremCbcmOpenModule(state.activeModule);
                else window.sitremCbcmShowLauncher();
                return;
            }
            window.sitremCbcmPrepareLogin();
        }).catch(() => {});
    };

    window.sitremCbcmLogout = function () {
        stopClock();
        if (typeof window.cecopV2Suspend === 'function') window.cecopV2Suspend();
        if (typeof window.sitremParquesSuspend === 'function') window.sitremParquesSuspend();
        post('sitremCbcmLogout', {}).catch(() => {});
        state.authenticated = false;
        state.activeModule = '';
        state.context = null;
        state.loginAt = 0;
        state.positions = [];
        state.permissions = { view: true };
        state.cecopAccess = false;
        state.isCecopAdmin = false;
        state.canManagePersonnel = false;
        state.post = 'PUESTO CECOP';
        window.sitremCbcmPrepareLogin();
    };

    window.sitremCbcmMinimize = function () {
        stopClock();
        if (typeof window.cecopV2Suspend === 'function') window.cecopV2Suspend();
        if (typeof window.sitremParquesSuspend === 'function') window.sitremParquesSuspend();
        if (typeof window.mdtMinimizeDesktopWindow === 'function') window.mdtMinimizeDesktopWindow('cecop');
    };

    window.sitremCbcmToggleMaximize = function (button) {
        if (typeof window.mdtToggleDesktopWindowMaximize === 'function') {
            window.mdtToggleDesktopWindowMaximize(button, 'cecop');
        }
    };

    window.sitremCbcmClose = function () {
        stopClock();
        if (typeof window.cecopV2Suspend === 'function') window.cecopV2Suspend();
        if (typeof window.sitremParquesSuspend === 'function') window.sitremParquesSuspend();
        window.sitremCbcmMinimized = false;
        if (typeof window.mdtResetDesktopWindow === 'function') window.mdtResetDesktopWindow('cecop');
        if (typeof window.changeTab === 'function') window.changeTab('home');
    };

    window.sitremCbcmGetSession = function () {
        return {
            authenticated: state.authenticated === true,
            plate: state.context && state.context.plate ? state.context.plate : '',
            name: state.context && state.context.name ? state.context.name : '',
            loginAt: state.loginAt || 0,
            post: state.post,
            posts: state.posts.slice(),
            positions: state.positions.slice(),
            permissions: Object.assign({}, state.permissions),
            cecopAccess: state.cecopAccess,
            isCecopAdmin: state.isCecopAdmin,
            canManagePersonnel: state.canManagePersonnel,
            activeModule: state.activeModule,
        };
    };

    window.sitremCbcmApplyCecopSession = function (session, posts) {
        applyCecopSession(session, posts);
        if (typeof window.cecopV2UpdateSession === 'function') window.cecopV2UpdateSession();
    };

    window.sitremCbcmEnsureShell = ensureShell;

    window.addEventListener('message', event => {
        const data = event.data || {};
        if (data.action !== 'cecop_access_changed') return;
        applyCecopSession(data.session || {}, Array.isArray(data.posts) ? data.posts : []);
        if (!state.cecopAccess && state.activeModule === 'cecop') window.sitremCbcmShowLauncher();
    });

    document.addEventListener('DOMContentLoaded', () => {
        ensureShell().catch(() => {});
    });
})();

