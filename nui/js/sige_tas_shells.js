(function () {
    'use strict';

    const definitions = [
        {
            mountId: 'tab-gestion112',
            datasetKey: 'sigeFragment',
            fallback: 'html/sige.html',
            readyEvent: 'sigeShellReady',
            readySelector: '#sige-window-body',
            label: 'SIGE',
        },
        {
            mountId: 'tab-tas',
            datasetKey: 'tasFragment',
            fallback: 'html/tas.html',
            readyEvent: 'tasShellReady',
            readySelector: '#tas-main-panel',
            label: 'TAS',
        },
    ];
    const pending = new Map();

    function showFailure(mount, label, error) {
        mount.replaceChildren();
        const message = document.createElement('div');
        message.className = 'sige-tas-shell-loading is-error';
        message.setAttribute('role', 'alert');
        message.textContent = error && error.message
            ? error.message
            : `No se ha podido cargar ${label}.`;
        mount.appendChild(message);
    }

    function loadDefinition(definition) {
        const mount = document.getElementById(definition.mountId);
        if (!mount) return Promise.reject(new Error(`No se ha encontrado el contenedor ${definition.label}.`));
        if (mount.querySelector(definition.readySelector)) return Promise.resolve(mount);
        if (pending.has(definition.mountId)) return pending.get(definition.mountId);

        const url = mount.dataset[definition.datasetKey] || definition.fallback;
        const request = fetch(url, { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error(`No se ha podido cargar ${definition.label} (${response.status}).`);
                return response.text();
            })
            .then(markup => {
                mount.innerHTML = markup;
                if (!mount.querySelector(definition.readySelector)) {
                    throw new Error(`El fragmento de ${definition.label} no contiene su panel principal.`);
                }
                mount.dataset.shellLoaded = 'true';
                window.dispatchEvent(new CustomEvent(definition.readyEvent, { detail: { mount } }));
                return mount;
            })
            .catch(error => {
                pending.delete(definition.mountId);
                showFailure(mount, definition.label, error);
                throw error;
            });

        pending.set(definition.mountId, request);
        return request;
    }

    function ensureShells() {
        return Promise.all(definitions.map(loadDefinition)).then(mounts => {
            window.sigeTasShellsMounted = true;
            window.dispatchEvent(new CustomEvent('sigeTasShellReady', { detail: { mounts } }));
            return mounts;
        });
    }

    window.ensureSigeTasShells = ensureShells;

    ensureShells().catch(() => {});
})();
