(function () {
    'use strict';

    const ROUTE_TO_APP = {
        gestion112: 'gestion112',
        tas: 'gestion112',
        cecop: 'cecop',
        unidades: 'unidades',
        'grupo-operativo': 'grupo-operativo',
        madridsucede: 'madridsucede',
        samur: 'samur',
        'ste-samur': 'ste-samur',
        'sitrem-summa': 'sitrem-summa',
        gemmagis: 'gemmagis',
        servicio: 'servicio',
        'servicio-bomberos': 'servicio',
        'servicio-112': 'servicio',
        historial: 'historial',
        plantilla: 'plantilla',
        'app-manager': 'app-manager',
    };

    const APP_ICONS = {
        gestion112: 'fa-desktop', cecop: 'fa-fire-extinguisher', unidades: 'fa-users-viewfinder',
        'grupo-operativo': 'fa-comments', madridsucede: 'fa-table-list', samur: 'fa-file-medical', 'ste-samur': 'fa-headset',
        'sitrem-summa': 'fa-display', gemmagis: 'fa-map-location-dot', servicio: 'fa-clipboard-user',
        historial: 'fa-folder-open', plantilla: 'fa-address-book',
    };

    const JOB_LABELS = {
        firefighter: 'BOMBEROS',
        ambulance: 'SANITARIOS', operador112: 'MADRID 112', police: 'POLICÍA MUNICIPAL DE MADRID',
    };

    const MANAGER_MIN_GRADES = { firefighter: 5, ambulance: 7, operador112: 1 };

    const CARD_BINDINGS = [
        ['main', '[onclick*="gestion112"]', 'gestion112'],
        ['main', '[onclick*="changeTab(\'cecop\')"]', 'cecop'],
        ['main', '[onclick*="changeTab(\'unidades\')"]', 'unidades'],
        ['main', '[onclick*="grupo-operativo"]', 'grupo-operativo'],
        ['main', '#app-madridsucede-home', 'madridsucede'],
        ['main', '#app-samur-home', 'samur'],
        ['main', '#app-ste-samur-home', 'ste-samur'],
        ['main', '#app-sitrem-summa-home', 'sitrem-summa'],
        ['main', '#app-servicio-home', 'servicio'],
        ['database', '#app-historial', 'historial'],
        ['database', '#app-plantilla-home', 'plantilla'],
    ];

    const NAV_BINDINGS = {
        gestion112: 'btn-gestion112', cecop: 'btn-cecop-sidebar', unidades: 'btn-unidades',
        'grupo-operativo': 'btn-grupo-operativo', madridsucede: 'btn-madridsucede', samur: 'btn-samur', 'ste-samur': 'btn-ste-samur',
        'sitrem-summa': 'btn-sitrem-summa', servicio: 'btn-servicio',
        plantilla: 'btn-plantilla', historial: 'btn-historial', 'app-manager': 'btn-app-manager',
    };

    let state = null;
    let selectedFaction = null;
    let loading = null;
    let refreshQueued = false;

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    function notify(message, type) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion(message, type || 'info');
    }

    function post(action, payload) {
        if (typeof GetParentResourceName === 'undefined') return Promise.resolve({ ok: false, reason: 'NUI no disponible.' });
        return fetch(`https://${GetParentResourceName()}/${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload || {}),
        }).then(response => response.json());
    }

    function bindCard(grid, selector, key, source) {
        const card = grid && grid.querySelector(selector);
        if (!card) return;
        card.dataset.mdtAppCard = key;
        card.dataset.mdtAppSource = source;
    }

    function bindNav(key, id) {
        const nav = document.getElementById(id);
        if (nav) nav.dataset.mdtAppNav = key;
    }

    function createHomeCard(key, title, description, icon, colorClass, borderClass, clickHandler) {
        const card = document.createElement('div');
        card.dataset.mdtAppCard = key;
        card.dataset.mdtAppSource = 'main';
        card.setAttribute('onclick', clickHandler);
        card.className = `bg-black/30 p-5 rounded-[2rem] border ${borderClass} transition-all duration-300 cursor-pointer group shadow-lg flex flex-col items-center text-center justify-start`;
        card.style.display = 'none';
        card.innerHTML = `<div class="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-3"><i class="fa-solid ${icon} text-xl ${colorClass}"></i></div><h4 class="text-base font-black ${colorClass} mb-1 tracking-tight leading-tight">${escapeHtml(title)}</h4><p class="text-[11px] text-slate-400 leading-tight">${escapeHtml(description)}</p>`;
        return card;
    }

    function ensureManagerTab() {
        if (document.getElementById('tab-app-manager')) return;
        const content = document.getElementById('content');
        if (!content) return;
        const tab = document.createElement('div');
        tab.id = 'tab-app-manager';
        tab.className = 'tab-pane hidden h-full p-7 overflow-hidden';
        tab.innerHTML = `<div class="app-manager-shell">
            <header class="app-manager-header"><div><h2><i class="fa-solid fa-sliders mr-3 text-sky-300"></i>Gestor de Apps</h2><p>Permisos efectivos por faccion, rango y numero de placa.</p></div><div class="app-manager-context"><span id="app-manager-job">-</span><span id="app-manager-grade">RANGO -</span><span id="app-manager-plate">SIN PLACA</span></div></header>
            <nav id="app-manager-factions" class="app-manager-factions" aria-label="Facciones"></nav>
            <section class="app-manager-summary" aria-live="polite"><div><small>FACCION CONFIGURADA</small><strong id="app-manager-target-label">-</strong></div><div><small>APLICACIONES</small><strong id="app-manager-total">0</strong></div><div><small>VISIBLES</small><strong id="app-manager-visible-total">0</strong></div><div><small>CAMBIOS</small><strong>EN TIEMPO REAL</strong></div></section>
            <section class="app-manager-categories" aria-label="Categorias del escritorio"><div><div class="app-manager-section-label">Categorias de la faccion</div><div id="app-manager-category-list" class="app-manager-category-list"></div></div><div class="app-manager-category-create"><input id="app-manager-new-category" type="text" maxlength="40" placeholder="Nueva categoria" autocomplete="off"><button type="button" onclick="window.createMdtAppCategory()"><i class="fa-solid fa-plus mr-2"></i>Crear</button></div></section>
            <div class="app-manager-table-wrap custom-scrollbar"><table class="app-manager-table"><thead><tr><th>Aplicacion</th><th>Visible</th><th>Rango minimo</th><th>Categoria</th><th>Placas especiales</th><th>Guardar</th></tr></thead><tbody id="app-manager-rules"></tbody></table></div>
        </div>`;
        content.appendChild(tab);
    }

    function ensureGemmaElements(mainGrid) {
        if (!document.querySelector('[data-mdt-app-card="gemmagis"]')) {
            mainGrid.appendChild(createHomeCard('gemmagis', 'GEMMA-GIS', 'Mapa operativo de recursos e incidentes.', 'fa-map-location-dot', 'text-emerald-300', 'border-emerald-400/20', "window.changeTab('gemmagis')"));
        }
        if (!document.getElementById('btn-gemmagis')) {
            const sidebar = document.getElementById('mdt-app-sidebar');
            const managerButton = document.getElementById('btn-app-manager');
            if (sidebar) {
                const button = document.createElement('button');
                button.id = 'btn-gemmagis';
                button.dataset.mdtAppNav = 'gemmagis';
                button.className = 'nav-btn text-emerald-300 hover:text-emerald-200';
                button.title = 'GEMMA-GIS';
                button.setAttribute('onclick', "window.changeTab('gemmagis')");
                button.innerHTML = '<i class="fa-solid fa-map-location-dot"></i>';
                sidebar.insertBefore(button, managerButton || null);
            }
        }
    }

    function ensureManagedDom() {
        ensureManagerTab();
        const homeInner = document.querySelector('#tab-home .max-w-6xl.mx-auto.w-full');
        if (!homeInner) return;
        const grids = Array.from(homeInner.children).filter(element => element.classList.contains('grid') && element.classList.contains('grid-cols-4'));
        const mainGrid = document.getElementById('mdt-main-app-grid') || grids[0];
        const dataGrid = document.getElementById('mdt-database-app-grid') || grids[1];
        if (!mainGrid || !dataGrid) return;
        mainGrid.id = 'mdt-main-app-grid';
        dataGrid.id = 'mdt-database-app-grid';
        if (mainGrid.previousElementSibling) mainGrid.previousElementSibling.id = 'mdt-main-apps-title';
        if (dataGrid.previousElementSibling) dataGrid.previousElementSibling.id = 'mdt-database-apps-title';

        let managed = document.getElementById('mdt-managed-categories');
        if (!managed) {
            managed = document.createElement('div');
            managed.id = 'mdt-managed-categories';
            managed.className = 'hidden';
            homeInner.insertBefore(managed, document.getElementById('mdt-main-apps-title'));
        }
        CARD_BINDINGS.forEach(([source, selector, key]) => bindCard(source === 'main' ? mainGrid : dataGrid, selector, key, source));
        Object.entries(NAV_BINDINGS).forEach(([key, id]) => bindNav(key, id));
        ensureGemmaElements(mainGrid);
        if (!document.querySelector('[data-mdt-app-card="app-manager"]')) {
            const card = createHomeCard('app-manager', 'Gestor de Apps', 'Permisos, rangos y categorias del MDT.', 'fa-sliders', 'text-sky-300', 'border-sky-400/20', 'window.openMdtAppManager()');
            card.id = 'app-manager-home';
            mainGrid.appendChild(card);
        }
    }

    function appByKey(key) {
        return state && Array.isArray(state.apps) ? state.apps.find(app => app.key === key) : null;
    }

    function selectedFactionState() {
        const factions = state && Array.isArray(state.factions) ? state.factions : [];
        return factions.find(faction => faction.job === selectedFaction) || factions.find(faction => faction.job === state.job) || factions[0] || { job: state && state.job, categories: [], apps: [] };
    }

    window.mdtAppManagerHasAccess = function (key) {
        if (!state || !state.supported) return false;
        if (key === 'app-manager') return state.canManage === true;
        const app = appByKey(key);
        return !!(app && app.allowed);
    };

    window.mdtAppManagerCanOpen = function (tabName) {
        if (!state || !state.supported) return true;
        const key = ROUTE_TO_APP[String(tabName || '')];
        return !key || window.mdtAppManagerHasAccess(key);
    };

    function setElementVisible(element, visible) {
        if (!element) return;
        element.dataset.mdtAppManagerVisible = visible ? '1' : '0';
        element.style.display = visible ? 'flex' : 'none';
    }

    function clearManagedVisibility(element) {
        if (!element) return;
        delete element.dataset.mdtAppManagerVisible;
        element.style.removeProperty('display');
    }

    function restoreCardsToSources() {
        ensureManagedDom();
        const mainGrid = document.getElementById('mdt-main-app-grid');
        const dataGrid = document.getElementById('mdt-database-app-grid');
        document.querySelectorAll('[data-mdt-app-card]').forEach(card => {
            const source = card.dataset.mdtAppSource === 'database' ? dataGrid : mainGrid;
            if (source && card.parentElement !== source) source.appendChild(card);
        });
    }

    function categorySection(category) {
        const section = document.createElement('section');
        section.className = 'mdt-managed-category';
        section.dataset.categoryId = String(category.id || 'admin');
        section.innerHTML = `<h3>${escapeHtml(category.name)}</h3><div class="mdt-managed-category-grid"></div>`;
        return section;
    }

    function renderManagedHome() {
        ensureManagedDom();
        const managed = document.getElementById('mdt-managed-categories');
        const mainTitle = document.getElementById('mdt-main-apps-title');
        const mainGrid = document.getElementById('mdt-main-app-grid');
        const dataTitle = document.getElementById('mdt-database-apps-title');
        const dataGrid = document.getElementById('mdt-database-app-grid');
        if (!managed || !mainGrid || !dataGrid) return;
        restoreCardsToSources();

        if (!state || !state.supported) {
            managed.classList.add('hidden');
            managed.innerHTML = '';
            if (mainTitle) mainTitle.classList.remove('hidden');
            mainGrid.classList.remove('hidden');
            if (dataTitle) dataTitle.classList.remove('hidden');
            dataGrid.classList.remove('hidden');
            document.querySelectorAll('[data-mdt-app-card], [data-mdt-app-nav]').forEach(clearManagedVisibility);
            setElementVisible(document.querySelector('[data-mdt-app-card="app-manager"]'), false);
            setElementVisible(document.querySelector('[data-mdt-app-nav="app-manager"]'), false);
            return;
        }

        if (mainTitle) mainTitle.classList.add('hidden');
        mainGrid.classList.add('hidden');
        if (dataTitle) dataTitle.classList.add('hidden');
        dataGrid.classList.add('hidden');
        managed.classList.remove('hidden');
        managed.innerHTML = '';

        const sections = new Map();
        (state.categories || []).forEach(category => {
            const section = categorySection(category);
            sections.set(Number(category.id), section);
            managed.appendChild(section);
        });
        let fallback = null;
        if (!sections.size) {
            fallback = categorySection({ id: 'uncategorized', name: 'Aplicaciones' });
            managed.appendChild(fallback);
        }

        document.querySelectorAll('[data-mdt-app-card]').forEach(card => setElementVisible(card, false));
        document.querySelectorAll('[data-mdt-app-nav]').forEach(nav => setElementVisible(nav, false));
        (state.apps || []).forEach(app => {
            const card = document.querySelector(`[data-mdt-app-card="${app.key}"]`);
            const nav = document.querySelector(`[data-mdt-app-nav="${app.key}"]`);
            setElementVisible(nav, !!app.allowed);
            if (!card || !app.allowed) return;
            const section = sections.get(Number(app.categoryId)) || fallback || sections.values().next().value;
            const grid = section && section.querySelector('.mdt-managed-category-grid');
            if (grid) grid.appendChild(card);
            setElementVisible(card, true);
        });

        const managerCard = document.querySelector('[data-mdt-app-card="app-manager"]');
        const managerNav = document.querySelector('[data-mdt-app-nav="app-manager"]');
        setElementVisible(managerCard, state.canManage === true);
        setElementVisible(managerNav, state.canManage === true);
        if (managerCard && state.canManage) {
            let managementSection = Array.from(sections.values()).find(section => /gestion|administr/i.test((section.querySelector('h3') || {}).textContent || ''));
            if (!managementSection) {
                managementSection = categorySection({ id: 'admin', name: 'Administracion' });
                managed.appendChild(managementSection);
            }
            managementSection.querySelector('.mdt-managed-category-grid').appendChild(managerCard);
        }
        managed.querySelectorAll('.mdt-managed-category').forEach(section => {
            const grid = section.querySelector('.mdt-managed-category-grid');
            section.classList.toggle('hidden', !grid || grid.children.length === 0);
        });
    }

    function renderFactionTabs() {
        const container = document.getElementById('app-manager-factions');
        if (!container) return;
        container.innerHTML = (state.factions || []).map(faction => `<button type="button" class="${faction.job === selectedFaction ? 'active' : ''}" onclick="window.selectMdtAppFaction('${escapeHtml(faction.job)}')"><span>${escapeHtml(faction.label || JOB_LABELS[faction.job] || faction.job)}</span><small>${Number((faction.apps || []).length)}</small></button>`).join('');
    }

    function renderCategoryAdmin(faction) {
        const container = document.getElementById('app-manager-category-list');
        if (!container) return;
        container.innerHTML = (faction.categories || []).map(category => `<div class="app-manager-category-chip"><span>${escapeHtml(category.name)}</span><button type="button" title="Eliminar categoria" onclick="window.deleteMdtAppCategory(${Number(category.id)})"><i class="fa-solid fa-xmark"></i></button></div>`).join('') || '<span class="app-manager-muted">Sin categorias configuradas.</span>';
    }

    function renderRules(faction) {
        const body = document.getElementById('app-manager-rules');
        if (!body) return;
        const options = (faction.categories || []).map(category => `<option value="${Number(category.id)}">${escapeHtml(category.name)}</option>`).join('');
        body.innerHTML = (faction.apps || []).map(app => `<tr data-app-key="${escapeHtml(app.key)}">
            <td class="app-manager-app-name"><i class="fa-solid ${APP_ICONS[app.key] || 'fa-cube'}"></i><div><strong>${escapeHtml(app.label)}</strong><small>${escapeHtml(app.key)}</small></div></td>
            <td class="app-manager-center"><label class="app-manager-switch" title="Mostrar u ocultar aplicacion"><input class="am-enabled" type="checkbox" ${app.enabled ? 'checked' : ''}><span></span></label></td>
            <td><input class="am-grade" type="number" min="${Number(app.baseMinGrade) || 0}" max="20" value="${Number(app.minGrade) || 0}" aria-label="Rango minimo"><small class="app-manager-floor">Historico: ${Number(app.baseMinGrade) || 0}+</small></td>
            <td><select class="am-category" aria-label="Categoria"><option value="">Sin categoria</option>${options}</select></td>
            <td><input class="am-plates" type="text" maxlength="160" value="${escapeHtml((app.plates || []).join(', '))}" placeholder="4050, 2076"></td>
            <td class="app-manager-center"><button class="app-manager-save" type="button" title="Guardar regla" onclick="window.saveMdtAppRule('${escapeHtml(app.key)}')"><i class="fa-solid fa-floppy-disk"></i></button><small class="app-manager-updated">${escapeHtml(app.updated || '')}</small></td>
        </tr>`).join('');
        (faction.apps || []).forEach(app => {
            const row = body.querySelector(`tr[data-app-key="${app.key}"]`);
            if (!row) return;
            const select = row.querySelector('.am-category');
            if (select) select.value = app.categoryId == null ? '' : String(app.categoryId);
            const enabled = row.querySelector('.am-enabled');
            if (enabled) enabled.addEventListener('change', () => window.saveMdtAppRule(app.key, true));
        });
    }

    function renderManager() {
        if (!state) return;
        if (!selectedFaction) selectedFaction = state.job;
        const faction = selectedFactionState();
        selectedFaction = faction.job || state.job;
        const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
        setText('app-manager-job', JOB_LABELS[state.job] || state.job || '-');
        setText('app-manager-plate', state.plate ? `PLACA ${state.plate}` : 'SIN PLACA');
        setText('app-manager-grade', `RANGO ${Number(state.grade) || 0}`);
        setText('app-manager-target-label', faction.label || JOB_LABELS[faction.job] || faction.job || '-');
        setText('app-manager-total', String((faction.apps || []).length));
        setText('app-manager-visible-total', String((faction.apps || []).filter(app => app.enabled).length));
        renderFactionTabs();
        renderCategoryAdmin(faction);
        renderRules(faction);
    }

    function acceptState(nextState) {
        if (!nextState || nextState.ok === false) {
            notify(nextState && nextState.reason ? nextState.reason : 'No se ha podido cargar el Gestor de Apps.', 'error');
            return nextState;
        }
        state = nextState;
        if (!selectedFaction || !(state.factions || []).some(faction => faction.job === selectedFaction)) selectedFaction = state.job;
        renderManagedHome();
        renderManager();
        const activeTab = String(window.lastTabletTab || 'home');
        if (!['home', 'app-manager'].includes(activeTab) && !window.mdtAppManagerCanOpen(activeTab) && typeof window.changeTab === 'function') window.changeTab('home');
        return state;
    }

    function applyLocalManagerVisibility(job, grade) {
        const minimum = MANAGER_MIN_GRADES[String(job || '').trim().toLowerCase()];
        ensureManagedDom();
        const allowed = minimum != null && (Number(grade) || 0) >= minimum;
        setElementVisible(document.querySelector('[data-mdt-app-card="app-manager"]'), allowed);
        setElementVisible(document.querySelector('[data-mdt-app-nav="app-manager"]'), allowed);
    }

    window.reapplyMdtAppManagerState = function () { if (state) renderManagedHome(); };

    window.refreshMdtAppManager = function (silent, force) {
        if (loading) {
            if (force) refreshQueued = true;
            return loading;
        }
        loading = post('appManagerGetState', {}).then(acceptState).catch(() => {
            if (!silent) notify('No se ha podido conectar con el Gestor de Apps.', 'error');
            return null;
        }).finally(() => {
            loading = null;
            if (refreshQueued) {
                refreshQueued = false;
                setTimeout(() => window.refreshMdtAppManager(true, false), 0);
            }
        });
        return loading;
    };

    window.openMdtAppManager = function () {
        window.refreshMdtAppManager(false, true).then(result => {
            if (!result || result.ok === false) return;
            if (!result.canManage) {
                notify('No tienes permisos para administrar aplicaciones.', 'error');
                return;
            }
            if (typeof window.changeTab === 'function') window.changeTab('app-manager');
            renderManager();
        });
    };

    window.selectMdtAppFaction = function (job) {
        if (!state || !state.canManage || !(state.factions || []).some(faction => faction.job === job)) return;
        selectedFaction = job;
        renderManager();
    };

    window.createMdtAppCategory = function () {
        const input = document.getElementById('app-manager-new-category');
        const name = input ? input.value.trim() : '';
        if (name.length < 3) return notify('Escribe un nombre de categoria valido.', 'error');
        post('appManagerCreateCategory', { name, targetJob: selectedFaction }).then(result => {
            if (!result || !result.ok) return notify(result && result.reason || 'No se ha podido crear la categoria.', 'error');
            if (input) input.value = '';
            if (result.targetJob) selectedFaction = result.targetJob;
            acceptState(result.state);
            notify('Categoria creada y aplicada.', 'exito');
        });
    };

    window.deleteMdtAppCategory = function (categoryId) {
        post('appManagerDeleteCategory', { categoryId, targetJob: selectedFaction }).then(result => {
            if (!result || !result.ok) return notify(result && result.reason || 'No se ha podido eliminar la categoria.', 'error');
            if (result.targetJob) selectedFaction = result.targetJob;
            acceptState(result.state);
            notify('Categoria eliminada.', 'exito');
        });
    };

    window.saveMdtAppRule = function (appKey, automatic) {
        const row = document.querySelector(`#app-manager-rules tr[data-app-key="${appKey}"]`);
        if (!row || !selectedFaction) return;
        const button = row.querySelector('.app-manager-save');
        if (button) button.disabled = true;
        const payload = {
            targetJob: selectedFaction,
            appKey,
            enabled: row.querySelector('.am-enabled').checked,
            minGrade: Number(row.querySelector('.am-grade').value) || 0,
            categoryId: row.querySelector('.am-category').value || null,
            plates: row.querySelector('.am-plates').value,
        };
        post('appManagerSaveRule', payload).then(result => {
            if (!result || !result.ok) {
                notify(result && result.reason || 'No se ha podido guardar la aplicacion.', 'error');
                window.refreshMdtAppManager(true, true);
                return;
            }
            if (result.targetJob) selectedFaction = result.targetJob;
            acceptState(result.state);
            notify(automatic ? 'Visibilidad aplicada en tiempo real.' : 'Permisos de la aplicacion actualizados.', 'exito');
        }).finally(() => { if (button) button.disabled = false; });
    };

    window.addEventListener('message', event => {
        const data = event.data || {};
        if (data.action === 'open') {
            applyLocalManagerVisibility(data.job, data.rango != null ? data.rango : data.grade);
            window.refreshMdtAppManager(true, true);
            return;
        }
        if (data.action === 'app_manager_context_changed') {
            selectedFaction = null;
            state = null;
            applyLocalManagerVisibility(data.job, data.grade);
            window.refreshMdtAppManager(true, true);
            return;
        }
        if (data.action !== 'app_manager_refresh') return;
        const relevant = !data.job || !state || state.job === data.job || selectedFaction === data.job || state.canManage;
        if (relevant) window.refreshMdtAppManager(true, true);
    });

    ensureManagedDom();
})();
