(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const dialog = byId('ste-fleet-closure-dialog');
    if (!dialog) return;
    const form = byId('ste-fleet-closure-form');
    const content = byId('ste-fleet-closure-content');
    const title = byId('ste-fleet-closure-title');
    const context = byId('ste-fleet-closure-context');
    const feedback = byId('ste-fleet-closure-feedback');
    const accept = byId('ste-fleet-closure-accept');
    const finish = byId('ste-fleet-closure-finish');
    const cancel = byId('ste-fleet-closure-cancel');
    const reasons = window.MdtMadridSteSamurC0Reasons;
    const reportCodes = window.MdtMadridSamurIncidentCodes;
    const pathology = window.MdtMadridSamurPathology;

    const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
    let target, patient, patients, step, save, token, numberReturn;
    let saving = false;

    function el(tag, label, className) {
        const node = document.createElement(tag);
        if (label) node.textContent = label;
        if (className) node.className = className;
        return node;
    }

    function button(label, event, className = 'ste-fleet-button') {
        const control = el('button', label, className);
        control.type = 'button';
        control.addEventListener('click', event);
        return control;
    }

    function checkbox(label, checked, action) {
        const node = el('label');
        const input = el('input');
        input.type = 'checkbox';
        input.checked = Boolean(checked);
        input.addEventListener('change', () => action(input.checked));
        node.append(input, document.createTextNode(' ' + label));
        return node;
    }

    function field(label, input) {
        const node = el('label', label);
        node.append(input);
        return node;
    }

    function showStep(next) {
        step = next;
        feedback.textContent = '';
        accept.disabled = false;
        accept.textContent = 'Aceptar';
        finish.hidden = step !== 'more';
        content.replaceChildren();
        content.className = '';
        const labels = {
            reason: 'Elija el motivo de paso a C0',
            number: 'Elija el número de paciente',
            final: 'Elija el código final de la actuación',
            pathology: 'Elija el código de patología CIE',
            more: '¿Había más pacientes?'
        };
        const choosingReason = step === 'reason';
        dialog.classList.toggle('is-c0-reason', choosingReason);
        title.textContent = choosingReason
            ? labels[step] + ' del vehículo ' + target.number + ' · Paciente n.º ' + patient.number
            : labels[step];
        context.textContent = choosingReason ? 'Aviso ' + target.incidentId
            : 'Recurso ' + target.number + ' · Aviso ' + target.incidentId + ' · Paciente n.º ' + patient.number;
        cancel.textContent = 'Cancelar';
        if (choosingReason) {
            for (const [control, symbol] of [[accept, '✓'], [cancel, '×']]) {
                const icon = el('span', symbol);
                icon.setAttribute('aria-hidden', 'true');
                control.prepend(icon);
            }
        }

        if (step === 'reason') renderReason();
        if (step === 'number') renderNumber();
        if (step === 'final' || step === 'pathology') renderCodes();
        if (step === 'more') {
            content.append(el('p', patients.length + (patients.length === 1 ? ' paciente preparado para el cierre.' : ' pacientes preparados para el cierre.')));
            accept.textContent = 'Sí, otro paciente';
            accept.disabled = patients.length >= 35;
        }
    }


    function renderReason() {
        const main = new Map();
        const optionGroups = new Map();
        const source = new Map(reasons.map(reason => [reason.id, reason]));
        let freeText;

        function updateReason(id) {
            patient.reason = id;
            main.get(id).checked = true;
            const group = optionGroups.get(id);
            const option = group?.querySelector('input[type="radio"]:checked');
            patient.detail = option?.value || '';
            patient.text = id === 'otro' ? freeText.value : option?.closest('.ste-c0-choice').querySelector('input[type="text"]')?.value || '';
            for (const [reason, entries] of optionGroups) entries.classList.toggle('is-active', reason === id);
        }

        function radio(name, value, selected, action) {
            const input = el('input');
            input.type = 'radio';
            input.name = name;
            input.value = value;
            input.checked = selected === value;
            input.addEventListener('change', action);
            return input;
        }

        function reasonLabel(id) {
            const reason = source.get(id);
            const control = radio('ste-c0-reason', id, patient.reason, () => updateReason(id));
            main.set(id, control);
            const label = el('label', '', 'ste-c0-reason-line');
            const code = [reason.svb, reason.sva].filter(Boolean).join(' / ');
            const actions = id === 'previsible' ? ' (4.6 / 8.7 / 15.12)' : '';
            label.append(control, el('span', reason.label + actions + (code ? ' (' + code + ')' : '')));
            return label;
        }

        function detailField(label, reasonId, selectChoice) {
            const input = el('input');
            input.type = 'text';
            input.maxLength = 180;
            input.setAttribute('aria-label', label);
            input.addEventListener('input', () => {
                if (selectChoice) selectChoice.checked = true;
                updateReason(reasonId);
            });
            return input;
        }

        function detailGroup(id) {
            const reason = source.get(id);
            const group = el('fieldset', '', 'ste-c0-detail-group ste-c0-detail-' + id);
            group.setAttribute('aria-label', reason.detailLabel);
            optionGroups.set(id, group);
            const selected = patient.reason === id && patient.detail ? patient.detail : reason.details[0].id;
            for (const item of reason.details) {
                const row = el('div', '', 'ste-c0-choice');
                row.dataset.option = item.id;
                const control = radio('ste-c0-detail-' + id, item.id, selected, () => updateReason(id));
                control.addEventListener('click', () => updateReason(id));
                const label = el('label');
                label.append(control, el('span', item.label + (item.text ? ':' : '')));
                row.append(label);
                if (item.text) {
                    const input = detailField(reason.detailLabel + ' · ' + item.label, id, control);
                    if (patient.reason === id && selected === item.id) input.value = patient.text || '';
                    row.append(input);
                }
                group.append(row);
            }
            return group;
        }

        const upper = el('div', '', 'ste-c0-reason-upper');
        const primary = el('div', '', 'ste-c0-reason-primary');
        for (const id of ['sinTraslado', 'suspendido', 'noSuceso', 'sinHeridos', 'sinPaciente', 'noAsistencia']) {
            primary.append(reasonLabel(id));
        }
        upper.append(primary, detailGroup('suspendido'));

        const outcomes = el('div', '', 'ste-c0-reason-outcomes');
        for (const id of ['servicioEspecial', 'otraInstitucion', 'previsible', 'renuncia']) {
            outcomes.append(reasonLabel(id));
        }
        const refusal = el('div', '', 'ste-c0-refusal');
        refusal.append(
            checkbox('Agresivo (O.7.1 / W.8.1)', patient.aggressive, selected => {
                patient.aggressive = selected;
                if (selected) updateReason('renuncia');
            }),
            checkbox('Niega filiación (O.7.2 / W.8.2)', patient.refusedIdentity, selected => {
                patient.refusedIdentity = selected;
                if (selected) updateReason('renuncia');
            }),
            reasonLabel('renunciaTraslado')
        );

        const pathologyFlag = checkbox('Patología AT', patient.pathologyAT, selected => { patient.pathologyAT = selected; });
        pathologyFlag.className = 'ste-c0-pathology-flag';

        const transfers = el('div', '', 'ste-c0-transfers');
        for (const id of ['derivacion', 'trasladanOtros']) {
            const row = el('div', '', 'ste-c0-transfer-line');
            row.append(reasonLabel(id), detailGroup(id));
            transfers.append(row);
        }
        const other = el('div', '', 'ste-c0-free-reason');
        freeText = detailField('Otro motivo', 'otro');
        if (patient.reason === 'otro') freeText.value = patient.text || '';
        other.append(reasonLabel('otro'), freeText);

        content.className = 'ste-c0-reason-layout';
        content.replaceChildren(upper, outcomes, refusal, pathologyFlag, transfers, other);
        updateReason(patient.reason);
    }

    function renderNumber() {
        const numbers = el('div', '', 'ste-c0-number-grid');
        for (let number = 1; number <= 35; number++) {
            const control = button(String(number), () => {
                patient.number = number;
                context.textContent = 'Recurso ' + target.number + ' · Aviso ' + target.incidentId + ' · Paciente n.º ' + number;
                for (const item of numbers.children) item.setAttribute('aria-pressed', String(Number(item.textContent) === number));
            }, 'ste-fleet-button ste-c0-key');
            control.setAttribute('aria-pressed', String(number === patient.number));
            control.disabled = patients.some(item => item.number === number);
            numbers.append(control);
        }
        content.className = 'ste-c0-patient';
        content.append(numbers, checkbox('Quedó in situ', patient.inSitu, selected => { patient.inSitu = selected; }));
    }

    function pathologyForUnit() {
        if (target.reportType === 'SVB') return pathology.SVB;
        const seen = new Set();
        return [...pathology.SVAExtra, ...pathology.SVB].filter(item => {
            if (seen.has(item.code)) return false;
            seen.add(item.code);
            return true;
        });
    }

    function codeParts(code) {
        return code.replace(/\s+/g, '').match(/[A-Z]+|\d+/gi) || [];
    }

    function renderCodes() {
        const final = step === 'final';
        const entries = final ? reportCodes : pathologyForUnit();
        const key = final ? 'finalCode' : 'pathology';
        const prefix = [];
        const groups = el('div', '', 'ste-c0-code-groups');
        const search = el('input');
        search.type = 'search';
        search.placeholder = 'Buscar por código o descripción';
        const select = el('select');
        const changePatient = button('Cambiar paciente', () => {
            if (select.value) patient[key] = select.value;
            numberReturn = step;
            showStep('number');
        });
        if (final) content.append(changePatient);
        content.className = 'ste-c0-code-picker';
        content.append(groups, field('Buscar código', search), field(final ? 'Código final' : 'Código patológico', select));

        function options() {
            const query = normalize(search.value.trim());
            const matching = entries.filter(entry => {
                const parts = codeParts(entry.code);
                return prefix.every((part, index) => part === parts[index])
                    && (!query || normalize(entry.code + ' ' + entry.label + ' ' + entry.category).includes(query));
            });
            const initial = patient[key] || '';
            select.replaceChildren(new Option('', ''), ...matching.map(entry =>
                new Option(entry.code + ' · ' + entry.label, entry.code)));
            select.value = matching.some(entry => entry.code === initial) ? initial : matching.length === 1 ? matching[0].code : '';
            patient[key] = select.value;
            accept.disabled = !select.value;
        }

        function keys() {
            groups.replaceChildren();
            const axis = final ? ['Familia', 'Grupo', 'Detalle'] : ['Familia CIE', 'Grupo CIE', 'Detalle CIE'];
            for (const [level, label] of axis.entries()) {
                const group = el('fieldset');
                group.append(el('legend', label));
                const choices = new Set();
                if (level <= prefix.length) {
                    for (const entry of entries) {
                        const parts = codeParts(entry.code);
                        if (parts[level] && prefix.slice(0, level).every((part, index) => part === parts[index])) {
                            choices.add(parts[level]);
                        }
                    }
                }
                for (const value of [...choices].sort((a,b) => a.localeCompare(b,'es',{ numeric: true }))) {
                    const control = button(value, () => {
                        const clear = prefix[level] === value;
                        prefix.splice(level);
                        if (!clear) prefix.push(value);
                        keys();
                        options();
                    }, 'ste-fleet-button ste-c0-key');
                    control.setAttribute('aria-pressed', String(prefix[level] === value));
                    group.append(control);
                }
                groups.append(group);
            }
        }

        search.addEventListener('input', () => { prefix.length = 0; keys(); options(); });
        select.addEventListener('change', () => { patient[key] = select.value; accept.disabled = !select.value; });
        keys();
        options();
    }

    function nextPatient() {
        const number = Array.from({ length: 35 }, (_, index) => index + 1)
            .find(number => !patients.some(item => item.number === number));
        patient = { number, reason: 'sinTraslado' };
    }

    function recordPatient() {
        patients.push(patient);
        showStep('more');
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        if (saving || accept.disabled) return;
        if (step === 'reason') {
            const reason = reasons.find(item => item.id === patient.reason);
            const detail = reason.details?.find(item => item.id === patient.detail);
            if ((reason.text || detail?.text) && !patient.text?.trim()) {
                feedback.textContent = 'Introduce el detalle del motivo.';
                return;
            }
            numberReturn = 'record';
            showStep('number');
        } else if (step === 'number') {
            if (numberReturn === 'record') recordPatient();
            else showStep(numberReturn);
        } else if (step === 'final') {
            showStep('pathology');
        } else if (step === 'pathology') {
            recordPatient();
        } else {
            nextPatient();
            numberReturn = 'final';
            showStep(target.mode === 'c3' ? 'reason' : 'number');
        }
    });

    finish.addEventListener('click', async () => {
        if (saving || step !== 'more') return;
        const current = save;
        saving = true;
        accept.disabled = finish.disabled = cancel.disabled = true;
        feedback.textContent = 'Guardando el cierre…';
        try {
            await current({ ...target, requestId: token, patients });
            if (save === current) close();
        } catch (error) {
            if (save === current) feedback.textContent = error.name === 'AbortError'
                ? 'El MDT no ha confirmado el cierre. Puedes reintentarlo.' : error.message;
        } finally {
            if (save === current) {
                saving = false;
                accept.disabled = patients.length >= 35;
                finish.disabled = cancel.disabled = false;
            }
        }
    });

    function close() {
        save = null;
        saving = false;
        if (dialog.open) dialog.close();
    }

    cancel.addEventListener('click', () => { if (!saving) close(); });
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (!saving) close();
    });
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        if (!saving) close();
    });

    window.steSamurClosePatients = {
        open(resource, onSave) {
            if (dialog.open) return;
            const reportType = resource.closureReportType || (
                ['SVA','SVBS','URE'].includes(resource.type) || /^(SAMUR|VIR)/.test(resource.id) ? 'SVA' : 'SVB');
            target = { resourceId: resource.id, incidentId: resource.incident.id,
                number: resource.number || resource.id, reportType, mode: resource.stages?.[4] ? 'c5' : 'c3' };
            patients = [];
            nextPatient();
            numberReturn = 'final';
            save = onSave;
            token = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
            finish.disabled = cancel.disabled = false;
            showStep(target.mode === 'c5' ? 'final' : 'reason');
            dialog.showModal();
        },
        close
    };
})();

