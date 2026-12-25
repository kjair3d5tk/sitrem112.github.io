(function () {
    'use strict';

    const presets = [
        ['MÓVILES', 'Indique su número de teléfono por si se interrumpe la comunicación.'],
        ['SIMULACROS', 'Comunicación de simulacro. Confirme el ejercicio y la ubicación.'],
        ['INFRACCIÓN', 'Indique el municipio, la calle y lo que está ocurriendo.'],
        ['INCENDIO C', 'Indique la ubicación del incendio y si hay personas afectadas.'],
        ['Botón 7', ''], ['INCENDIO', 'Confirme la ubicación del incendio y los accesos disponibles.'],
        ['Botón 9', ''], ['Botón 10', ''],
        ['INAPROPIADA', 'Esta línea está reservada para emergencias.'],
        ['INFORMACIÓN', 'Indique qué información necesita y el municipio de referencia.']
    ];
    const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

    function tabBehavior(list, orientation, onSelect) {
        const tabs = Array.from(list.querySelectorAll('[role=tab]'));
        function select(tab) {
            for (const item of tabs) {
                item.setAttribute('aria-selected', String(item === tab));
                item.tabIndex = item === tab ? 0 : -1;
            }
            onSelect(tab);
        }
        for (const tab of tabs) {
            tab.addEventListener('click',()=>select(tab));
            tab.addEventListener('keydown',event=>{
                const previous = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
                const next = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
                let index = tabs.indexOf(tab);
                if (event.key === previous) index = (index + tabs.length - 1) % tabs.length;
                else if (event.key === next) index = (index + 1) % tabs.length;
                else if (event.key === 'Home') index = 0;
                else if (event.key === 'End') index = tabs.length - 1;
                else return;
                event.preventDefault();
                tabs[index].focus();
                select(tabs[index]);
            });
        }
        return select;
    }

    function mount(api) {
        const root = document.getElementById('sige-console');
        if (!root || !api?.destinations) return;
        const byId = id => document.getElementById(id);
        const destinationById = new Map(api.destinations.flatMap(group=>group.entries.map(entry=>[entry.id,entry])));
        const dialog = byId('sc-dialog');
        let state;
        let mode = 'voice';
        let lastCalls = '';
        let lastIncoming = '';
        let templates = presets.map(item=>item.slice());
        const command = (...args) => api.command?.(...args);

        const links = entries => entries.map(({id,name,tone})=>
            '<button type="button" data-channel="'+id+'" data-tone="'+tone+'" title="'+escape(name)+'">'+escape(name)+'</button>').join('');
        const [direct,...groups] = api.destinations;
        byId('sc-direct').innerHTML = links(direct.entries);
        byId('sc-agency-tabs').innerHTML = groups.map(group=>
            '<button type="button" role="tab" id="sc-tab-'+group.id+'" aria-controls="sc-panel-'+group.id+'">'+escape(group.label)+'</button>').join('');
        byId('sc-agency-panels').innerHTML = groups.map(group=>
            '<div id="sc-panel-'+group.id+'" role="tabpanel" aria-labelledby="sc-tab-'+group.id+'" class="sc-grid" hidden>'+links(group.entries)+'</div>').join('');
        const agencyTabs = byId('sc-agency-tabs');
        const selectAgency = tabBehavior(agencyTabs,'horizontal',tab=>{
            for (const panel of byId('sc-agency-panels').children) panel.hidden = panel.id !== tab.getAttribute('aria-controls');
        });
        selectAgency(byId('sc-tab-bcm'));

        function paintTemplates() {
            byId('sc-template-keys').innerHTML = templates.map(([name],index)=>{
                const tone = index === 8 ? 'red' : index === 9 ? 'blue' : 'neutral';
                return '<button type="button" data-template="'+index+'" data-tone="'+tone+'" title="'+escape(name)+'">'+escape(name)+'</button>';
            }).join('');
        }
        paintTemplates();
        tabBehavior(byId('sc-mode-tabs'),'vertical',tab=>{
            mode = tab.dataset.mode;
            byId('sc-templates').setAttribute('aria-labelledby',tab.id);
        });

        function show(title, content) {
            dialog.innerHTML = '<header><h2 id="sc-dialog-title">'+escape(title)+'</h2><button type="button" data-sc="close-dialog" aria-label="Cerrar diálogo">✕</button></header>'+content;
            if (!dialog.open) dialog.showModal();
        }
        function currentLine() { return state?.lines[state.selected-1]; }
        function localPreferences() { return 'mdt-sige-templates:'+state.ext; }
        function readTemplates() {
            try {
                const saved = JSON.parse(localStorage.getItem(localPreferences()) || 'null');
                if (Array.isArray(saved) && saved.length === presets.length) templates = presets.map((item,index)=>{
                    const entry=saved[index];
                    return Array.isArray(entry)&&typeof entry[0]==='string'&&typeof entry[1]==='string' ? entry : item;
                });
            } catch { /* Siguen disponibles las plantillas del puesto. */ }
            paintTemplates();
        }
        function recipientOptions(onlineOnly=false) {
            return '<option value="">Selecciona extensión</option>'+state.contacts.filter(item=>item.ext!==state.ext&&(!onlineOnly || item.online)).map(item=>
                '<option value="'+escape(item.ext)+'">'+escape(item.ext+' · '+item.name+(item.online?'':' · sin conexión'))+'</option>'
            ).join('');
        }
        function showTransfer() {
            show('Transferir línea '+state.selected,'<form id="sc-transfer-form" data-call="'+escape(currentLine().uid)+'"><label>Extensión<select name="extension" required>'+recipientOptions(true)+'</select></label><p role="status"></p><button>Transferir</button></form>');
        }
        function showSms(message='') {
            if (!state) return;
            const log=state.sms.slice(0,12).map(item=>'<p><b>'+escape(item.to===state.ext?item.name:'A extensión '+item.to)+'</b><br>'+escape(item.text)+'</p>').join('');
            show('SMS interno','<form id="sc-sms-form"><label>Extensión<select name="extension" required>'+recipientOptions()+'</select></label><label>Mensaje<textarea name="message" maxlength="420" required>'+escape(message)+'</textarea></label><p role="status"></p><button>Enviar SMS de prueba</button></form>'+(log?'<div class="sc-sms-log" aria-label="Registro de SMS">'+log+'</div>':''));
            const current=currentLine();
            const field=dialog.querySelector('[name=extension]');
            if (current?.source) {
                const option=Array.from(field.options).find(item=>item.value===current.source);
                if (option) field.value=option.value;
            }
        }
        function showSettings(index=0) {
            if (!state) return;
            const [label,text]=templates[index];
            const options=templates.map(([name],position)=>'<option value="'+position+'"'+(index===position?' selected':'')+'>'+escape(name)+'</option>').join('');
            show('Mensajes rápidos','<form id="sc-template-form"><label>Botón<select name="slot">'+options+'</select></label><label>Etiqueta<input name="label" maxlength="24" required value="'+escape(label)+'"></label><label>Texto para voz o SMS<textarea name="message" maxlength="420">'+escape(text)+'</textarea></label><p role="status"></p><button>Guardar botón</button></form>');
        }
        function showTemplate(index) {
            const [label,text] = templates[index];
            if (!text) return showSettings(index);
            if (mode === 'sms') return showSms(text);
            show(label,'<p class="sc-template-note">Guion para leer al alertante</p><p>'+escape(text)+'</p><div class="sc-config"><button type="button" data-sc="add-notes" data-note="'+index+'">Añadir a notas del aviso</button><button type="button" data-sc="microphone">Micrófono</button></div><p role="status"></p>');
        }
        function tick() {
            if (!root.isConnected) { clearInterval(timer); return; }
            for (const line of state?.lines || []) {
                const node=root.querySelector('[data-duration="'+line.n+'"]');
                const seconds=line.start ? Math.max(0, Math.floor((Date.now()-line.start)/1000)) : null;
                node.textContent=seconds === null ? '--:--' : String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
            }
        }
        const timer=setInterval(tick,1000);

        function display(next) {
            if (!state) {
                state=next;
                readTemplates();
            }
            state=next;
            const active=currentLine();
            const incoming=state.lines.filter(line=>line.status==='Entrante');
            const started=state.lines.filter(line=>line.start);
            byId('sc-queue-count').textContent=incoming.length;
            byId('sc-list-count').textContent=incoming.length ? String(incoming.length) : '';
            byId('btn-espera').disabled=!active.start;
            byId('btn-espera').setAttribute('aria-pressed',String(active.status==='Espera'));
            byId('btn-conferencia').disabled=started.length<2;
            byId('btn-transferir').disabled=!active.start;
            root.querySelector('[data-sc=hangup]').disabled=!active.uid&&!incoming.length;
            const mic=root.querySelector('.sc-footer-actions [data-sc=microphone]');
            mic.setAttribute('aria-pressed',String(state.audio.enabled));
            const mute=root.querySelector('[data-sc=mute]');
            mute.setAttribute('aria-pressed',String(state.muted));
            mute.disabled=!active.start;
            for (const line of state.lines) {
                const button=byId('btn-linea-'+line.n);
                button.setAttribute('aria-pressed',String(line.n===state.selected));
                button.title=line.label ? line.status+' · '+line.label : line.status;
                button.dataset.state=line.status;
                button.querySelector('small').textContent=line.status;
                const readout=root.querySelector('[data-number="'+line.n+'"]');
                readout.textContent=line.number||line.label||'';
                readout.title=line.label;
            }
            const connected=new Set(state.contacts.filter(item=>item.online&&item.ext!==state.ext).map(item=>item.agency));
            byId('sc-intercom-status').textContent=connected.size ? connected.size+' en línea' : 'Simulación';
            const calls=new Set(state.lines.map(line=>line.destination));
            for (const button of root.querySelectorAll('[data-channel]')) {
                const destination=destinationById.get(button.dataset.channel);
                button.dataset.online=String(connected.has(destination.agency));
                button.dataset.active=String(calls.has(destination.id));
            }
            tick();
            const callButtons = incoming.map(line=>'<button type="button" class="desk-ring" data-sc="line" data-line="'+line.n+'">Contestar L'+line.n+' · '+escape(line.label||line.number)+'</button>').join('');
            const history = state.history.slice(0,4).map(item=>'<span class="sc-empty">'+escape(item.number||item.label)+' · '+escape(item.status)+'</span>').join('');
            const callsMarkup = callButtons + history || '<span class="sc-empty">Líneas libres</span>';
            if (callsMarkup!==lastCalls) byId('incoming-calls').innerHTML=callsMarkup;
            lastCalls=callsMarkup;
            if (callButtons!==lastIncoming) byId('sc-call-list').open=!!callButtons;
            lastIncoming=callButtons;
        }

        root.addEventListener('click',event=>{
            const button=event.target.closest('button');
            if (!button) return;
            if (button.dataset.channel) {
                if (api.offline) return show('INTERCOM','<p>'+escape(button.textContent)+' · Simulación sin centralita</p>');
                return void command('intercom',button.dataset.channel);
            }
            if (api.offline && !['session','close-dialog'].includes(button.dataset.sc)) return;
            if (button.dataset.template) return showTemplate(Number(button.dataset.template));
            const action=button.dataset.sc;
            if (action==='session') {
                const details=byId('sc-session-details');
                details.hidden=!details.hidden;
                button.setAttribute('aria-expanded',String(!details.hidden));
            }
            if (action==='line') void command('select',Number(button.dataset.line));
            if (['hold','conference','mute'].includes(action)) void command(action);
            if (action==='hangup') void command('hangup',currentLine()?.uid?state.selected:state.lines.find(line=>line.status==='Entrante')?.n);
            if (action==='phone') api.open();
            if (action==='audio') { api.open(); api.press('speaker'); }
            if (action==='microphone') api.press('mic');
            if (action==='transfer') showTransfer();
            if (action==='sms') showSms();
            if (action==='settings') showSettings();
            if (action==='close-dialog') dialog.close();
            if (action==='add-notes') {
                const incident=byId('gest-incidente-id');
                const notes=byId('gest-notas-op');
                if (!notes || !/^\\d+$/.test(incident?.textContent.trim())) {
                    dialog.querySelector('[role=status]').textContent='Abre un expediente para añadir la nota.';
                    return;
                }
                notes.value=[notes.value,templates[Number(button.dataset.note)][1]].filter(Boolean).join('\n');
                notes.dispatchEvent(new Event('input',{bubbles:true}));
                dialog.close();
            }
        });
        dialog.addEventListener('change',event=>{
            if (event.target.name==='slot') {
                const [label,text]=templates[Number(event.target.value)];
                event.target.form.elements.label.value=label;
                event.target.form.elements.message.value=text;
            }
        });
        dialog.addEventListener('keydown',event=>{
            if (event.key==='Escape') event.stopPropagation();
        });
        dialog.addEventListener('submit',async event=>{
            event.preventDefault();
            const form=event.target;
            const data=new FormData(form);
            const status=form.querySelector('[role=status]');
            let result;
            if (form.id==='sc-template-form') {
                const label=data.get('label').trim();
                if (!label) {status.textContent='Escribe una etiqueta para el botón.';return;}
                templates[Number(data.get('slot'))]=[label,data.get('message').trim()];
                try { localStorage.setItem(localPreferences(),JSON.stringify(templates)); }
                catch { status.textContent='No hay espacio para guardar la plantilla.';return; }
                paintTemplates();
            }
            if (form.id==='sc-sms-form') result=await api.message(data.get('extension'),data.get('message'));
            if (form.id==='sc-transfer-form') result=await command('transfer',data.get('extension'),form.dataset.call);
            if (result) status.textContent=result;
            else dialog.close();
        });
        return {display};
    }
    window.mdtSigeSidebar={mount};
})();
