(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const dialog = byId('ste-manual-incident');
    if (!dialog) return;

    const form = byId('ste-manual-form');
    const fields = form.elements;
    const searchDialog = byId('ste-manual-street-dialog');
    const searchForm = byId('ste-manual-street-search');
    const queryInput = byId('ste-manual-street-query');
    const searchState = byId('ste-manual-street-state');
    const results = byId('ste-manual-street-rows');
    const submit = form.querySelector('button[type="submit"]');
    const preview = byId('ste-manual-address-preview');
    const addressState = byId('ste-manual-address-state');
    const feedback = byId('ste-manual-feedback');
    const catalogue = byId('ste-manual-catalog');
    const selectedCode = byId('ste-manual-code');
    const districts = [
        '', 'Centro', 'Arganzuela', 'Retiro', 'Salamanca', 'Chamartín', 'Tetuán', 'Chamberí',
        'Fuencarral-El Pardo', 'Moncloa-Aravaca', 'Latina', 'Carabanchel', 'Usera',
        'Puente de Vallecas', 'Moratalaz', 'Ciudad Lineal', 'Hortaleza', 'Villaverde',
        'Villa de Vallecas', 'Vicálvaro', 'San Blas-Canillejas', 'Barajas'
    ];

    const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
    const codeButtons = new Map();
    const selectedStreets = new Map();
    let code = '';
    let autoDistrict = '';
    let requestId = '';
    let save;
    let saving = false;
    let streetCatalog;
    let searchingStreet;
    let matches = [];
    let searchVersion = 0;

    function populateCodes() {
        const categories = new Map();
        for (const entry of window.MdtMadridSamurIncidentCodes || []) {
            let category = categories.get(entry.category);
            if (!category) {
                category = document.createElement('details');
                const heading = document.createElement('summary');
                heading.textContent = entry.category;
                category.append(heading);
                catalogue.append(category);
                categories.set(entry.category, category);
            }

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ste-manual-code-option';
            button.textContent = entry.code + ' · ' + entry.label;
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', () => {
                codeButtons.get(code)?.setAttribute('aria-pressed', 'false');
                code = entry.code;
                button.setAttribute('aria-pressed', 'true');
                selectedCode.textContent = button.textContent;
                updateAddress();
            });
            category.append(button);
            codeButtons.set(entry.code, button);
        }
    }

    for (const name of districts.slice(1)) fields.district.add(new Option(name, name));
    populateCodes();

    function currentAddress() {
        const street = fields.streetName.value.trim();
        if (!street) return '';
        const address = [fields.streetType.value, street].filter(Boolean).join(' ');
        const kind = fields.numberType.value;
        const number = fields.streetNumber.value.trim();
        if (kind === 'CRUCE') {
            const crossing = fields.crossingName.value.trim();
            if (!crossing) return '';
            const other = [fields.crossingType.value, crossing].filter(Boolean).join(' ');
            return normalize(address) === normalize(other) ? '' : address + ' / ' + other;
        }
        if (kind === 'KM') return number ? address + ' KM ' + number : '';
        if (kind === 'S/N') return address + ' S/N';
        return number ? address + ', ' + number : '';
    }

    function updateDistrict() {
        if (fields.district.value && fields.district.value !== autoDistrict) return;

        const main = selectedStreets.get(fields.streetName);
        if (main?.municipality) {
            autoDistrict = main.municipality;
            if (![...fields.district.options].some(option => option.value === autoDistrict)) {
                fields.district.add(new Option(autoDistrict, autoDistrict));
            }
            fields.district.value = autoDistrict;
            return;
        }
        const crossing = selectedStreets.get(fields.crossingName);
        let candidates = new Set(main?.ranges.map(range => range[0]));
        if (fields.numberType.value === 'CRUCE' && crossing && main) {
            const crossDistricts = new Set(crossing.ranges.map(range => range[0]));
            candidates = new Set([...candidates].filter(district => crossDistricts.has(district)));
        } else if (fields.numberType.value === 'NUM.' && main) {
            const number = Number(fields.streetNumber.value.match(/^\s*(\d+)/)?.[1]);
            if (Number.isFinite(number)) {
                const exact = main.ranges.filter(([, oddMin, oddMax, evenMin, evenMax]) =>
                    number % 2 ? oddMin > 0 && number >= oddMin && number <= oddMax
                        : evenMin > 0 && number >= evenMin && number <= evenMax);
                if (exact.length) candidates = new Set(exact.map(range => range[0]));
            }
        }
        autoDistrict = candidates.size === 1 ? districts[[...candidates][0]] || '' : '';
        fields.district.value = autoDistrict;
    }

    function updateAddress() {
        const kind = fields.numberType.value;
        const crossing = kind === 'CRUCE';
        byId('ste-manual-crossing').hidden = !crossing;
        fields.streetNumber.disabled = crossing || kind === 'S/N';
        updateDistrict();
        const address = currentAddress();
        preview.textContent = address;
        addressState.textContent = address ? 'Dirección disponible' : 'Datos insuficientes';
        addressState.dataset.error = String(!address);
        fields.assignedHospital.value = fields.hospital.value ? fields.hospital.selectedOptions[0].textContent : '';
        submit.disabled = saving || !address || !code || !fields.caller.value;
    }

    function resetAddress() {
        selectedStreets.clear();
        autoDistrict = '';
        for (const name of ['streetName', 'streetType', 'streetNumber', 'crossingName', 'crossingType', 'district', 'hospital']) {
            fields[name].value = '';
        }
        fields.numberType.value = 'NUM.';
    }

    function reset() {
        form.reset();
        resetAddress();
        codeButtons.get(code)?.setAttribute('aria-pressed', 'false');
        code = '';
        selectedCode.textContent = 'Código inicial';
        catalogue.querySelectorAll('details[open]').forEach(category => { category.open = false; });
        const help = form.querySelector('[data-manual-action="help"]');
        help.setAttribute('aria-expanded', 'false');
        byId('ste-manual-help').hidden = true;
        requestId = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
        feedback.textContent = '';
        updateAddress();
    }

    function loadStreets() {
        streetCatalog ??= fetch('data/madrid_streets.json')
            .then(response => {
                if (!response.ok) throw new Error('No se ha podido cargar el callejero.');
                return response.json();
            })
            .then(data => data.streets.map(([type, name, ranges]) => ({
                type, name, ranges, search: normalize(type + ' ' + name)
            })))
            .then(async capital => {
                const regional = await window.mdtMadridCatalog.load();
                const regionalStreets = regional.streets.map(item => ({
                    type: item.type.toUpperCase(), name: item.name, municipality: item.municipality.name,
                    ranges: [], search: normalize(item.fullname + ' ' + item.municipality.name)
                }));
                const capitalKeys = new Set(capital.map(item => item.search));
                return [...capital, ...regionalStreets.filter(item => item.municipality !== 'Madrid' ||
                    !capitalKeys.has(normalize(item.type + ' ' + item.name)))];
            })
            .catch(error => {
                streetCatalog = null;
                throw error;
            });
        return streetCatalog;
    }

    function districtLabels(street) {
        if (street.municipality) return street.municipality;
        return [...new Set(street.ranges.map(range => districts[range[0]]).filter(Boolean))].join(', ');
    }

    async function searchStreets() {
        const current = ++searchVersion;
        const terms = normalize(queryInput.value.trim()).split(/\s+/).filter(Boolean);
        results.replaceChildren();
        matches = [];
        if (!terms.length) {
            searchState.textContent = 'Introduce parte del nombre de la vía.';
            return;
        }

        searchState.textContent = 'Buscando en el callejero…';
        try {
            const streets = await loadStreets();
            if (!searchDialog.open || current !== searchVersion) return;
            const found = streets.filter(street => terms.every(term => street.search.includes(term)));
            matches = found.slice(0, 100);
            searchState.textContent = found.length > matches.length
                ? 'Se muestran las primeras 100 vías. Escribe más letras para acotar la búsqueda.'
                : found.length ? found.length + (found.length === 1 ? ' vía encontrada.' : ' vías encontradas.')
                    : 'Sin coincidencias. Puedes volver y escribir el nombre manualmente.';
            matches.forEach((street, index) => {
                const row = results.insertRow();
                row.insertCell().textContent = street.type;
                const cell = row.insertCell();
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'ste-manual-street-row-name';
                button.dataset.streetResult = String(index);
                button.textContent = street.name;
                cell.append(button);
                const district = row.insertCell();
                district.title = district.textContent = districtLabels(street);
            });
        } catch {
            if (searchDialog.open && current === searchVersion) searchState.textContent = 'No se ha podido cargar el callejero. Puedes volver a intentarlo.';
        }
    }

    function openSearch(input) {
        searchingStreet = input;
        queryInput.value = input.value.trim();
        searchDialog.showModal();
        queryInput.focus();
        searchStreets();
    }

    function chooseStreet(street) {
        const target = searchingStreet;
        if (!target || !street) return;
        const typeField = target === fields.streetName ? fields.streetType : fields.crossingType;
        const typeValue = Array.from(typeField.options).find(option => normalize(option.value) === normalize(street.type))?.value;
        if (!typeValue) typeField.add(new Option(street.type, street.type));
        typeField.value = typeValue || street.type;
        target.value = street.name;
        selectedStreets.set(target, street);
        searchDialog.close();
        updateAddress();
        (target === fields.streetName && !fields.streetNumber.disabled ? fields.streetNumber : target).focus();
    }

    function close() {
        searchVersion++;
        if (searchDialog.open) searchDialog.close();
        if (dialog.open) dialog.close();
        save = null;
        saving = false;
    }

    const actions = {
        address() {
            if (!currentAddress()) {
                const missing = !fields.streetName.value.trim() ? fields.streetName
                    : fields.numberType.value === 'CRUCE' ? fields.crossingName : fields.streetNumber;
                missing.focus();
                return;
            }
            catalogue.parentElement.querySelector('summary').focus();
        },
        'clear-address'() { resetAddress(); updateAddress(); fields.streetName.focus(); },
        clear() { reset(); fields.streetName.focus(); },
        close,
        comment() { fields.comment.focus(); },
        help() {
            const help = form.querySelector('[data-manual-action="help"]');
            const helpText = byId('ste-manual-help');
            helpText.hidden = !helpText.hidden;
            help.setAttribute('aria-expanded', String(!helpText.hidden));
        }
    };

    for (const input of [fields.streetName, fields.crossingName]) {
        input.addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.isComposing || saving) return;
            event.preventDefault();
            openSearch(input);
        });
    }

    form.addEventListener('input', event => {
        if (event.target === fields.district) autoDistrict = '';
        if (event.target === fields.streetName || event.target === fields.crossingName) selectedStreets.delete(event.target);
        if (event.target === fields.streetType) selectedStreets.delete(fields.streetName);
        if (event.target === fields.crossingType) selectedStreets.delete(fields.crossingName);
        updateAddress();
    });
    form.addEventListener('click', event => {
        const action = event.target.closest('[data-manual-action]')?.dataset.manualAction;
        if (action && !saving) actions[action]?.();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!save || submit.disabled) return;
        const activeSave = save;
        const payload = {
            requestId, code,
            ...Object.fromEntries(['streetName', 'streetType', 'streetNumber', 'numberType', 'district',
                'crossingName', 'crossingType', 'caller', 'comment', 'phone', 'hospital'].map(name => [name, fields[name].value.trim()]))
        };
        saving = true;
        updateAddress();
        feedback.textContent = 'Guardando aviso…';
        try {
            await activeSave(payload);
            if (save === activeSave) close();
        } catch (error) {
            if (save === activeSave) feedback.textContent = error.name === 'AbortError'
                ? 'El MDT no ha respondido. Reintenta el envío desde este formulario.' : error.message;
        } finally {
            if (save === activeSave) {
                saving = false;
                updateAddress();
            }
        }
    });

    const shortcuts = { F2: 'clear', F3: 'close', F5: 'comment', Escape: 'close' };
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'F1' && !shortcuts[event.key]) return;
        event.preventDefault();
        event.stopPropagation();
        if (saving) return;
        if (event.key === 'F1') form.requestSubmit();
        else actions[shortcuts[event.key]]();
    });
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        if (!saving) close();
    });
    searchForm.addEventListener('submit', event => {
        event.preventDefault();
        searchStreets();
    });
    results.addEventListener('click', event => {
        const result = event.target.closest('[data-street-result]');
        if (result) chooseStreet(matches[Number(result.dataset.streetResult)]);
    });
    byId('ste-manual-street-close').addEventListener('click', () => searchDialog.close());
    searchDialog.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            searchDialog.close();
        } else if (event.key === 'ArrowDown' && event.target === queryInput) {
            const first = results.querySelector('button');
            if (first) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    window.steSamurManualIncident = {
        open(hospitals, onSave) {
            if (dialog.open) return;
            const streetTypes = document.getElementById('sitrem-call-street-type').options;
            for (const target of [fields.streetType, fields.crossingType]) {
                target.replaceChildren(...Array.from(streetTypes, option => option.cloneNode(true)));
            }
            fields.hospital.replaceChildren(new Option('', ''), ...hospitals.map(hospital =>
                new Option(hospital.code + ' · ' + hospital.name, hospital.code)));
            reset();
            save = onSave;
            dialog.showModal();
            fields.streetName.focus();
        },
        close
    };
})();

