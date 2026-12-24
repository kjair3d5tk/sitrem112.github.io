
if (!document.getElementById('parche-textos-mdt')) {
    let style = document.createElement('style');
    style.id = 'parche-textos-mdt';
    style.innerHTML = `
        #doc-incidencias, #doc-resumen {
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow-wrap: break-word !important;
            overflow-y: auto !important;
        }
        
        /* Le damos un diseño elegante a la barra de scroll para que no sea la fea de Windows */
        #doc-incidencias::-webkit-scrollbar, #doc-resumen::-webkit-scrollbar {
            width: 6px;
        }
        #doc-incidencias::-webkit-scrollbar-thumb, #doc-resumen::-webkit-scrollbar-thumb {
            background: rgba(0, 0, 0, 0.2);
            border-radius: 10px;
        }
    `;
    document.head.appendChild(style);
}


window.alertasSonorasActivas = true; // Por defecto: ACTIVADO
window.ultimaVezSonadoTAS = 0;
window.ultimaVezSonadoRing = 0;
window.holdMusicActive = false;
window.holdMusicWatchdog = null;
window.holdMusicAudio = null;
window.holdMusicLastTime = 0;
window.holdMusicStallTicks = 0;
window.callingToneActive = false;
window.sectorHoldBeepActive = false;
window.sectorHoldBeepAudio = null;
window.incomingCallToneActive = { intercom: false, '112': false };

window.startCallingTone = function() {
    window.callingToneActive = true;
    const audio = document.getElementById('audio-llamando');
    if (!audio) return;
    try {
        audio.loop = true;
        audio.volume = 1.0;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    } catch (e) {}
};

window.stopCallingTone = function() {
    window.callingToneActive = false;
    const audio = document.getElementById('audio-llamando');
    if (!audio) return;
    try {
        audio.pause();
        audio.currentTime = 0;
    } catch (e) {}
};

window.hayLineaOcupadaCentralita = function() {
    if (!window.estadoLineas) return false;
    for (let i = 1; i <= 3; i++) {
        const line = window.estadoLineas[i];
        if (line && line.estado && line.estado !== 'libre') return true;
    }
    return false;
};

window.playIncomingCallTone = function(type) {
    const toneType = type === 'intercom' ? 'intercom' : '112';
    if (!window.alertasSonorasActivas || (toneType !== 'intercom' && window.hayLineaOcupadaCentralita())) return;
    const audio = document.getElementById(toneType === 'intercom' ? 'audio-intercom' : 'audio-llamada');
    if (!audio) return;
    window.incomingCallToneActive[toneType] = true;
    try {
        audio.pause();
        audio.loop = true;
        audio.muted = false;
        audio.currentTime = 0;
        const attempt = audio.play();
        if (attempt && typeof attempt.catch === 'function') {
            attempt.catch(() => {
                if (!window.incomingCallToneActive[toneType]) return;
                setTimeout(() => {
                    if (!window.incomingCallToneActive[toneType]) return;
                    audio.play().catch(() => {});
                }, 120);
            });
        }
    } catch (e) {}
};

window.stopIncomingCallTone = function(type) {
    if (!type || type === 'intercom') window.incomingCallToneActive.intercom = false;
    if (!type || type === '112') window.incomingCallToneActive['112'] = false;
    const ids = type === 'intercom' ? ['audio-intercom'] : (type === '112' ? ['audio-llamada'] : ['audio-llamada', 'audio-intercom']);
    ids.forEach(id => {
        const audio = document.getElementById(id);
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (e) {}
    });
};

window.mdtHHMM = function(value) {
    if (value === undefined || value === null || value === '') return '--:--';
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    }

    const text = String(value).trim();
    if (!text) return '--:--';
    if (/^\d{10,13}$/.test(text)) {
        const timestamp = Number(text.length === 10 ? `${text}000` : text);
        const date = new Date(timestamp);
        if (!Number.isNaN(date.getTime())) {
            return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
        }
    }
    const dateMatch = text.match(/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}/);
    if (dateMatch) {
        const date = new Date(text.includes('T') ? text : text.replace(' ', 'T'));
        if (!Number.isNaN(date.getTime())) {
            return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
        }
    }
    const match = text.match(/(\d{1,2}):(\d{2})/);
    return match ? `${match[1].padStart(2, '0')}:${match[2]}` : text;
};

window.mdtNowHHMM = function() {
    return window.mdtHHMM(new Date());
};

window.startHoldMusicLoop = function() {
    window.stopCallingTone && window.stopCallingTone();
    if (window.holdMusicActive && window.holdMusicAudio) {
        try {
            if (window.holdMusicAudio.paused) window.holdMusicAudio.play().catch(() => {});
        } catch (e) {}
        return;
    }
    window.holdMusicActive = true;

    const createAudio = function() {
        try {
            if (window.holdMusicAudio) {
                window.holdMusicAudio.onpause = null;
                window.holdMusicAudio.onended = null;
                window.holdMusicAudio.pause();
            }
        } catch (e) {}

        const audio = new Audio('sounds/musica_espera.mp3');
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 1.0;
        audio.muted = false;
        audio.autoplay = true;
        audio.onended = function() {
            if (!window.holdMusicActive) return;
            audio.currentTime = 0;
            audio.play().catch(() => {});
        };
        audio.onpause = function() {
            if (!window.holdMusicActive) return;
            setTimeout(() => {
                if (window.holdMusicActive && audio.paused) audio.play().catch(() => {});
            }, 50);
        };
        window.holdMusicAudio = audio;
        window.holdMusicLastTime = 0;
        window.holdMusicStallTicks = 0;
        return audio;
    };

    const ensureAudio = function(forceNew) {
        if (!window.holdMusicActive) return;
        const audio = forceNew || !window.holdMusicAudio ? createAudio() : window.holdMusicAudio;
        if (!audio) return;
        audio.play().catch(() => {
            setTimeout(() => {
                if (window.holdMusicActive) audio.play().catch(() => {});
            }, 150);
        });
    };

    const watchdog = function() {
        if (!window.holdMusicActive) return;
        const audio = window.holdMusicAudio || createAudio();
        if (!audio) return;

        if (audio.ended) {
            audio.currentTime = 0;
            ensureAudio(false);
            return;
        }

        if (audio.paused || audio.readyState === 0) {
            ensureAudio(false);
            return;
        }

        const current = Number(audio.currentTime || 0);
        if (current > 0 && Math.abs(current - window.holdMusicLastTime) < 0.05) {
            window.holdMusicStallTicks += 1;
        } else {
            window.holdMusicStallTicks = 0;
        }
        window.holdMusicLastTime = current;

        if (window.holdMusicStallTicks >= 3) {
            ensureAudio(true);
        }
    };

    ensureAudio(false);
    if (window.holdMusicWatchdog) clearInterval(window.holdMusicWatchdog);
    window.holdMusicWatchdog = setInterval(watchdog, 500);
};

window.stopHoldMusicLoop = function() {
    window.holdMusicActive = false;
    if (window.holdMusicWatchdog) {
        clearInterval(window.holdMusicWatchdog);
        window.holdMusicWatchdog = null;
    }
    if (window.holdMusicAudio) {
        try {
            window.holdMusicAudio.onpause = null;
            window.holdMusicAudio.onended = null;
            window.holdMusicAudio.pause();
            window.holdMusicAudio.currentTime = 0;
        } catch (e) {}
        window.holdMusicAudio = null;
    }
    const audioEspera = document.getElementById('audio-espera');
    if (audioEspera) {
        try {
            audioEspera.pause();
            audioEspera.currentTime = 0;
        } catch (e) {}
    }
    window.holdMusicLastTime = 0;
    window.holdMusicStallTicks = 0;
};

window.startSectorHoldBeep = function() {
    if (!window.alertasSonorasActivas || window.sectorHoldBeepActive) return;
    const audio = document.getElementById('audio-espera-sector') || document.getElementById('audio-alarma-tas');
    if (!audio) return;
    window.sectorHoldBeepActive = true;
    window.sectorHoldBeepAudio = audio;
    try {
        audio.loop = true;
        audio.volume = 0.35;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    } catch (e) {}
};

window.stopSectorHoldBeep = function() {
    window.sectorHoldBeepActive = false;
    const audio = window.sectorHoldBeepAudio || document.getElementById('audio-espera-sector') || document.getElementById('audio-alarma-tas');
    if (!audio) return;
    try {
        audio.pause();
        audio.currentTime = 0;
    } catch (e) {}
    window.sectorHoldBeepAudio = null;
};

window.resetSonidosTablet = function() {
    window.stopCallingTone && window.stopCallingTone();
    window.stopIncomingCallTone && window.stopIncomingCallTone();
    window.stopHoldMusicLoop && window.stopHoldMusicLoop();
    window.stopSectorHoldBeep && window.stopSectorHoldBeep();
    document.querySelectorAll('audio').forEach(audio => {
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (e) {}
    });
    window.ultimaVezSonadoTAS = Date.now();
    window.ultimaVezSonadoRing = Date.now();
    if (typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion('Sonidos de la tablet reiniciados.', 'exito');
    }
};

window.intercomActiveProfiles = window.intercomActiveProfiles || {};

window.normalizeIntercomProfile = function(value) {
    const key = String(value || '').trim().toUpperCase();
    if (key === 'BOMBEROS' || key === 'BOMB MAD') return 'BOMB MADRID';
    if (key === 'BOMBEROS CM' || key === 'BOMBEROS C.M.' || key === 'BOMB C.M' || key === 'BOMB CM') return 'BOMBEROS C.M';
    return key;
};

window.getIntercomTargetFromButton = function(button) {
    const attr = button ? String(button.getAttribute('onclick') || '') : '';
    const match = attr.match(/llamarIntercom\('([^']+)'\)/);
    return match ? match[1] : '';
};

window.isIntercomTargetOnline = function(target) {
    const key = window.normalizeIntercomProfile(target);
    if (!key) return false;
    if (window.intercomActiveProfiles[key]) return true;
    if (key === 'SCU' && window.intercomActiveProfiles['SCU/CENTRAL']) return true;
    return false;
};

window.updateIntercomButtons = function() {
    document.querySelectorAll('.btn-intercom').forEach(button => {
        const target = window.getIntercomTargetFromButton(button);
        if (!target) return;
        if (!button.dataset.onlineClass) button.dataset.onlineClass = button.className;
        const online = window.isIntercomTargetOnline(target);
        button.disabled = !online;
        button.title = online ? `Llamar a ${target}` : `${target} sin operador conectado`;
        if (online) {
            button.className = button.dataset.onlineClass;
        } else {
            button.className = 'btn-intercom bg-gray-300 border border-gray-500 text-gray-500 text-[9px] font-black py-2 shadow-sm cursor-not-allowed opacity-70';
        }
    });
};
setTimeout(() => window.updateIntercomButtons(), 800);

window.transferTargets = [
    'SUMMA EMER', 'SUMMA URG',
    'SAMUR', 'BOMB MADRID', 'BOMBEROS C.M', 'JEFE DE SALA'
];

window.closeTransferAgencyModal = function() {
    const modal = document.getElementById('transfer-agency-modal');
    if (modal) modal.remove();
};

window.openTransferAgencyModal = function() {
    window.closeTransferAgencyModal();
    const onlineTargets = window.transferTargets.filter(target => window.isIntercomTargetOnline(target));
    const modal = document.createElement('div');
    modal.id = 'transfer-agency-modal';
    modal.className = 'fixed inset-0 bg-black/40 z-[9999] flex items-center justify-center';
    modal.innerHTML = `
        <div class="bg-[#d4d0c8] border-2 border-black shadow-2xl w-[360px] font-sans">
            <div class="bg-[#003c8f] text-white text-[12px] font-black px-2 py-1 flex justify-between items-center">
                <span>TRANSFERIR LLAMADA A AGENCIA</span>
                <button onclick="window.closeTransferAgencyModal()" class="bg-[#d4d0c8] text-black border border-white px-2 leading-none">X</button>
            </div>
            <div class="p-2 text-[11px] text-black">
                <div class="mb-2 font-bold">La llamada quedara en cola y el alertante escuchara musica de espera.</div>
                <div class="grid grid-cols-2 gap-1">
                    ${window.transferTargets.map(target => {
                        const online = onlineTargets.includes(target);
                        return `<button ${online ? `onclick="window.transferirLlamadaAAgencia('${target}')"` : 'disabled'}
                            class="${online ? 'bg-white hover:bg-blue-100 text-black' : 'bg-gray-300 text-gray-500'} border border-gray-700 py-2 text-[10px] font-black">
                            ${target}
                        </button>`;
                    }).join('')}
                </div>
                <button onclick="window.transferirLineaInterna()" class="mt-2 w-full bg-[#efefef] hover:bg-white border border-gray-700 py-1.5 text-[10px] font-black text-black">MOVER A OTRA LINEA</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
};

window.transferirLlamadaAAgencia = function(destino) {
    const linea = window.estadoLineas && window.estadoLineas[window.lineaActiva];
    const target = linea && (linea.idLlamada || window.currentCallSource);
    if (!linea || linea.estado === 'libre' || linea.tipo !== 'civil' || !target) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Solo puedes transferir llamadas ciudadanas activas.", "error");
        return;
    }
    fetch(`https://${GetParentResourceName()}/transferirLlamadaAgencia`, {
        method: 'POST',
        body: JSON.stringify({ destino, targetId: target, linea: window.lineaActiva })
    }).catch(() => {});
    window.closeTransferAgencyModal();
};

window.tasAnswerPendingCall = function() {
    const pending = document.querySelector('#incoming-calls [id^="intercom-"] button, #incoming-calls [id^="ring-"] button');
    if (pending) {
        pending.click();
        return;
    }
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No hay llamadas pendientes para contestar.', 'info');
};

window.tasResumeCurrentLine = function() {
    const line = window.estadoLineas && window.estadoLineas[window.lineaActiva];
    if (!line || line.estado === 'libre') {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('La linea seleccionada esta libre.', 'info');
        return;
    }
    if (line.estado === 'espera') {
        window.retomarLinea(window.lineaActiva);
    } else {
        window.seleccionarLinea(window.lineaActiva);
    }
};

window.tasHangCurrentLine = function() {
    const lineNumber = window.lineaActiva;
    const line = window.estadoLineas && window.estadoLineas[lineNumber];
    if (!line || line.estado === 'libre') {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No hay llamada activa en esta linea.', 'info');
        return;
    }
    if (line.tipo === 'intercom') {
        const callId = line.idLlamada || window.intercomCallId;
        fetch(`https://${GetParentResourceName()}/colgarIntercom`, {
            method: 'POST',
            body: JSON.stringify({ mode: window.intercomMode || 'sige', callId: callId, linea: lineNumber })
        }).catch(() => {});
        if (callId) {
            const card = document.getElementById(`intercom-${callId}`);
            if (card) card.remove();
        }
        if (String(window.intercomCallId || '') === String(callId || '')) window.intercomCallId = null;
        window.resetIntercomCallingButton && window.resetIntercomCallingButton();
        window.finalizarLlamadaEnLinea(lineNumber);
        return;
    }
    window.colgarLlamada && window.colgarLlamada(lineNumber);
};

window.aplicarEstadoBotonAlertas = function() {
    const btn = document.getElementById('btn-sonido-alertas');
    if (!btn) return;

    if (window.alertasSonorasActivas) {
        btn.innerHTML = '<i class="fa-solid fa-volume-high mr-2"></i>ALERTAS: ON';
        btn.title = 'Desactivar alertas sonoras';
        btn.className = 'bg-green-700 hover:bg-green-600 border border-green-950 text-white px-4 py-2 rounded-xl text-[11px] font-black shadow-[0_0_15px_rgba(21,128,61,0.35)] uppercase tracking-widest flex items-center';
    } else {
        btn.innerHTML = '<i class="fa-solid fa-volume-xmark mr-2"></i>ALERTAS: OFF';
        btn.title = 'Activar alertas sonoras';
        btn.className = 'bg-slate-700 hover:bg-slate-600 border border-slate-950 text-white px-4 py-2 rounded-xl text-[11px] font-black shadow-[0_0_15px_rgba(15,23,42,0.35)] uppercase tracking-widest flex items-center';
    }
};

window.toggleSonidoAlertas = function() {
    if (window.agenciaTASActual) {
        window.alertasSonorasActivas = true;
        window.aplicarEstadoBotonAlertas();
        return;
    }
    window.alertasSonorasActivas = !window.alertasSonorasActivas;
    window.aplicarEstadoBotonAlertas();

    if (window.alertasSonorasActivas) {
        // AJUSTADO: Más abajo (top-50) y más a la izquierda (right-300)
        window.sincronizarMusicaEspera && window.sincronizarMusicaEspera();
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Has ACTIVADO el sonido de la centralita.", "exito");
    } else {
        // AJUSTADO: Más abajo y más a la izquierda
        window.stopSectorHoldBeep && window.stopSectorHoldBeep();
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Has SILENCIADO la centralita.", "error");
    }
};

// Inyectamos el botón visualmente cuando se abre la tablet
window.addEventListener('message', function(event) {
    if (event.data.action === "play_calling_tone") {
        window.startCallingTone();
    }
    if (event.data.action === "stop_calling_tone") {
        window.stopCallingTone();
    }
    if (event.data.action === "play_hold_music") {
        window.startHoldMusicLoop();
    }
    if (event.data.action === "stop_hold_music") {
        window.stopHoldMusicLoop();
    }
    if (event.data.action === "tas_profiles_update") {
        const perfiles = event.data.profiles || {};
        window.intercomActiveProfiles = {};
        Object.keys(perfiles).forEach(profile => {
            const key = window.normalizeIntercomProfile ? window.normalizeIntercomProfile(profile) : String(profile || '').trim().toUpperCase();
            if (key) window.intercomActiveProfiles[key] = perfiles[profile];
        });
        window.updateIntercomButtons();
    }
    if (event.data.action === "llamada_colgada_por_civil") {
        window.stopCallingTone();
        window.liberarLineaPorAlertante && window.liberarLineaPorAlertante(event.data.sourceId);
    }
    if (event.data.action === "force_close_mdt") {
        tecladoBloqueado = false;
        clearTimeout(temporizadorRebote);
        temporizadorRebote = null;
        if (typeof window.cerrarOverlaysBloqueantes === 'function') window.cerrarOverlaysBloqueantes();
        document.body.classList.add('hidden');
        document.body.style.display = '';
        const tablet = document.getElementById('tablet-container');
        if (tablet) tablet.classList.add('hidden');
        const configOverlay = document.getElementById('medical-config-overlay');
        if (configOverlay) configOverlay.classList.add('medical-hidden');
        const medicalOverlay = document.getElementById('medical-vehicle-overlay');
        if (medicalOverlay) medicalOverlay.classList.add('medical-hidden');
    }
    if (event.data.action === "open") {
        let tabletMain = document.getElementById('tablet-container');
        if (tabletMain && !document.getElementById('btn-sonido-alertas')) {
            let btn = document.createElement('button');
            btn.id = 'btn-sonido-alertas';
            btn.type = 'button';
            btn.onclick = window.toggleSonidoAlertas;
            
            // AJUSTADO: Más abajo y más a la izquierda
            
            const centroControls = document.getElementById('tablet-centro-call-controls');
            const statusPanel = tabletMain.querySelector('.bg-black\\/40');
            const header = centroControls ? centroControls.parentElement : (statusPanel ? statusPanel.parentElement : null);
            if (header && centroControls) {
                centroControls.insertAdjacentElement('afterend', btn);
            } else if (header && statusPanel) {
                header.insertBefore(btn, statusPanel);
            } else {
                tabletMain.appendChild(btn);
            }
            window.aplicarEstadoBotonAlertas();
        }
    }
    if (event.data.action === "error_intercom") {
        window.stopCallingTone();
        window.stopIncomingCallTone && window.stopIncomingCallTone();
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending();
        // 1. Ocultamos el panel azul de "Llamando..."
        let activeCall = document.getElementById('intercom-active-call');
        if (activeCall) activeCall.classList.add('hidden');
        let incomingCall = document.getElementById('intercom-incoming-call');
        if (incomingCall) incomingCall.classList.add('hidden');
        if (!event.data.callId || String(window.intercomCallId || '') === String(event.data.callId)) {
            window.intercomCallId = null;
            window.intercomMode = null;
        }
        if (typeof window.resetIntercomCallingButton === 'function') window.resetIntercomCallingButton();
        
        // 3. Lanzamos el aviso rojo en pantalla
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("AGENCIA SIN SERVICIO: No hay operadores en " + event.data.agencia, "error");
        }
        
        // 4. Liberamos la línea y apagamos el botón rojo de la centralita
        const lineaError = event.data.callId && window.buscarLineaPorCallId ? window.buscarLineaPorCallId(event.data.callId) : null;
        const lineaObjetivo = lineaError || (
            window.estadoLineas && window.estadoLineas[window.lineaActiva] && window.estadoLineas[window.lineaActiva].tipo === 'intercom'
                ? window.lineaActiva
                : null
        );
        if (lineaObjetivo) window.finalizarLlamadaEnLinea(lineaObjetivo);
    }
});



let tecladoBloqueado = false;
let temporizadorRebote = null;

document.addEventListener('focusin', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        // Cancelamos el temporizador si estábamos a punto de encender el teclado
        clearTimeout(temporizadorRebote);
        
        if (!tecladoBloqueado) {
            tecladoBloqueado = true;
            void 0;
            fetch(`https://${GetParentResourceName()}/bloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(e=>{});
        }
    }
});

document.addEventListener('focusout', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        // En lugar de encender el teclado de golpe, esperamos 150ms.
        // Si en esos 150ms el usuario hace clic en otra caja de texto, se cancela y no crashea.
        temporizadorRebote = setTimeout(() => {
            tecladoBloqueado = false;
            var tablet = document.getElementById('tablet-container');
            var tabletVisible = tablet && !tablet.classList.contains('hidden') && tablet.style.display !== 'none';
            if (tabletVisible) {
                fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(e=>{});
                fetch(`https://${GetParentResourceName()}/tabletEnsureFocus`, { method: 'POST', body: JSON.stringify({}) }).catch(e=>{});
                return;
            }
            fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(e=>{});
        }, 150); 
    }
});

window.recuperarEstadoTabletUI = function() {
    tecladoBloqueado = false;
    clearTimeout(temporizadorRebote);
    temporizadorRebote = null;

    if (typeof window.cerrarModalesLectura === 'function') window.cerrarModalesLectura();
    if (typeof window.cerrarConfirmacion === 'function') window.cerrarConfirmacion();
    if (typeof window.cerrarOverlaysBloqueantes === 'function') window.cerrarOverlaysBloqueantes();
    document.querySelectorAll('.tab-pane').forEach(function(tab) {
        tab.style.removeProperty('visibility');
        tab.style.removeProperty('pointer-events');
        tab.style.removeProperty('opacity');
        if (tab.style.display === 'none') tab.style.removeProperty('display');
    });

    var tabletRecup = document.getElementById('tablet-container');
    if (tabletRecup) {
        tabletRecup.classList.remove('hidden');
        tabletRecup.style.display = 'flex';
        tabletRecup.style.visibility = 'visible';
        tabletRecup.style.opacity = '1';
        tabletRecup.style.pointerEvents = 'auto';
    }

    ['tas-detail-view', 'mini-tas-controles', 'panel-seneca', 'btn-calcular-prio'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('opacity-50', 'pointer-events-none');
    });

    if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }

    if (typeof GetParentResourceName !== 'undefined') {
        fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(function () {});
        fetch(`https://${GetParentResourceName()}/tabletEnsureFocus`, { method: 'POST', body: JSON.stringify({}) }).catch(function () {});
    }
};

window.cerrarOverlaysBloqueantes = function() {
    // Limpieza defensiva de overlays que pueden capturar todos los clics/scroll.
    ['transfer-agency-modal', 'overlay-seneca'].forEach(function(id) {
        var el = document.getElementById(id);
        if (!el) return;
        if (id === 'transfer-agency-modal') {
            el.remove();
            return;
        }
        el.classList.add('hidden');
        el.style.removeProperty('pointer-events');
    });
};

let idParaBorrar = 0;
const JOB_CONFIG = {
    ambulance: { color: '#06b6d4', hover: '#0891b2', bgLight: 'rgba(6, 182, 212, 0.1)', title: 'SAMUR / SUMMA 112', subtitle: 'AGENCIA DE EMERGENCIAS', icon: '<i class="fa-solid fa-star-of-life"></i>', homeIcon: '<i class="fa-solid fa-truck-medical"></i>', docHeader: 'AGENCIA DE EMERGENCIAS MADRID', tasName: 'SAMUR-PC' },
    firefighter: { color: '#ea580c', hover: '#c2410c', bgLight: 'rgba(234, 88, 12, 0.1)', title: 'BOMBEROS C.M. / BOMBEROS AYTO ', subtitle: 'CUERPO DE BOMBEROS', icon: '<i class="fa-solid fa-fire-extinguisher"></i>', homeIcon: '<i class="fa-solid fa-fire"></i>', docHeader: 'JEFATURA DE BOMBEROS', tasName: 'BOMBEROS C.M' },
    operador112: { color: '#475569', hover: '#334155', bgLight: 'rgba(71, 85, 105, 0.1)', title: 'CENTRAL 112 EMERGENCIAS', subtitle: 'COMUNIDAD DE MADRID', icon: '<i class="fa-solid fa-headset"></i>', homeIcon: '<i class="fa-solid fa-tower-broadcast"></i>', docHeader: 'CENTRAL 112', tasName: 'Madrid 112' }
};

const ALLOWED_AGENCIES = {
    ambulance: ["SAMUR-PC", "SUMMA 112"],
    firefighter: ["BOMBEROS C.M", "BOMBEROS AYTO"],
    operador112: ["Madrid 112", "P. NACIONAL", "GUARDIA CIVIL", "P. MUNICIPAL MADRID", "SAMUR-PC", "SUMMA 112", "BOMBEROS C.M", "BOMBEROS AYTO"]
};

window.normalizarAgencia112 = window.normalizarAgencia112 || function(agencia) {
    const text = String(agencia || '').trim();
    const upper = text.toUpperCase().replace(/\s+/g, ' ');
    if (upper === 'BOMBEROS AYTO.MADRID' || upper === 'BOMBEROS AYTO. MADRID' || upper === 'BOMBEROS AYTO') {
        return 'BOMBEROS AYTO';
    }
    return text;
};

window.tasProfileAgencies = {
    'SAMUR': ['SAMUR-PC'],
    'SUMMA EMER': ['SUMMA 112'],
    'SUMMA URG': ['SUMMA 112'],
    'BOMBEROS': ['BOMBEROS AYTO'],
    'BOMB MADRID': ['BOMBEROS AYTO'],
    'BOMBEROS C.M': ['BOMBEROS C.M']
};

window.tasAllowedAgenciesForProfile = function(profile) {
    const key = window.normalizeIntercomProfile ? window.normalizeIntercomProfile(profile) : String(profile || '').trim().toUpperCase();
    return (window.tasProfileAgencies && window.tasProfileAgencies[key]) ? window.tasProfileAgencies[key].slice() : [];
};

window.tasAgencyMatches = function(agency, allowed) {
    const name = window.normalizarAgencia112(agency).toUpperCase();
    return (allowed || []).some(item => {
        const expected = window.normalizarAgencia112(item).toUpperCase();
        return expected && (name === expected || name.includes(expected) || expected.includes(name));
    });
};

window.tasMunicipioAviso = function(aviso) {
    let municipio = String((aviso && (aviso.municipio || aviso.localidad)) || '').trim();
    if (!municipio && aviso) {
        try {
            const notes = typeof aviso.notas === 'string' && aviso.notas ? JSON.parse(aviso.notas) : (aviso.notas || {});
            municipio = String((notes && notes.municipio) || '').trim();
        } catch (e) {}
    }
    return municipio.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
};

window.tasPerfilMunicipioCompatible = function(perfil, aviso) {
    const key = window.normalizeIntercomProfile ? window.normalizeIntercomProfile(perfil) : String(perfil || '').trim().toUpperCase();
    if (key !== 'BOMB MADRID' && key !== 'BOMBEROS C.M') return true;
    const municipio = typeof window.tasMunicipioAviso === 'function' ? window.tasMunicipioAviso(aviso) : '';
    if (!municipio) return true;
    const esMadrid = municipio === 'MADRID' || municipio === 'MADRID CAPITAL';
    return key === 'BOMB MADRID' ? esMadrid : !esMadrid;
};

window.tasAvisoCorrespondePerfilActual = function(aviso) {
    const perfil = String(window.posicionActual || '').trim().toUpperCase();
    if (!perfil) return false;
    if (perfil.includes('OPERADOR') || perfil === 'JEFE DE SALA' || perfil === 'COORDINADOR' || perfil === 'SALA 112') return true;

    const permitidas = typeof window.tasAllowedAgenciesForProfile === 'function'
        ? window.tasAllowedAgenciesForProfile(perfil)
        : [];
    if (!permitidas.length) return false;
    if (typeof window.tasPerfilMunicipioCompatible === 'function' && !window.tasPerfilMunicipioCompatible(perfil, aviso)) return false;

    let agencias = [];
    if (Array.isArray(aviso && aviso.agencias)) {
        agencias = aviso.agencias;
    } else if (typeof (aviso && aviso.agencias) === 'string') {
        try { agencias = JSON.parse(aviso.agencias); } catch (e) { agencias = aviso.agencias.split(','); }
    } else if (typeof (aviso && aviso.agencia) === 'string') {
        try { agencias = JSON.parse(aviso.agencia); } catch (e) { agencias = aviso.agencia.split(','); }
    }

    return agencias.some(agencia => {
        return typeof window.tasAgencyMatches === 'function'
            ? window.tasAgencyMatches(agencia, permitidas)
            : permitidas.some(item => String(agencia || '').toUpperCase().includes(String(item || '').toUpperCase()));
    });
};

const CALLSIGNS = {
    ambulance: [ 
        { 
            cat: "SUMMA 112", 
            list: ["ESPERANDO ASIG. SUMMA", "CENTRO COORDINADOR", "ALFA010", "ALFA020", "ALFA030", "ALFA040", "ALFA530", "ALFA531", "ALFA550", "ALFA551", "ALFA610", "ALFA611", "ALFA612", "ALFA620", "ALFA621", "ALFA622", "UVI01", "UVI02", "UVI03", "UVI04", "UVI05", "UVI06", "UVI08", "UVI17", "UVI28", "UVI30", "VIR01", "VIR06", "VIR09", "VIR10", "VIR11", "VIR15", "SUMMA01", "SUMMA02", "ALFALIMA01", "ALFALIMA02", "JEFE02", "ECO01", "UAD12", "UAD18", "ENF10", "PSICO01"] 
        },
        { 
            cat: "SAMUR-PC", 
            list: ["ESPERANDO ASIG. SAMUR", "CENTRAL/CISEM", "ALFA-8616", "ALFA-8607", "ALFA-8605", "ALFA-8601", "ALFA-8599", "ALFA-8559", "SAMUR-8201", "SAMUR-8205", "SAMUR8208", "SAMUR-8212", "UPR-8025", "UPR-8032", "SUPERVISOR", "CHARLY BRAVO", "CHARLY ECO", "CHARLY OSCAR", "DELTA ZETA", "DELTA SIGMA", "LIMA", "EQUIPO DEPA", "FENIX-0", "FENIX-1"] 
        } 
    ],
    firefighter: [ 
        { cat: "BOMBEROS C.M", list: ["ESPERANDO ASIG. BOMBEROS", "CECOP/CENTRAL", "PARQUE 5", "COCHE 51 (CO-51)", "BOMBA 51 (BO-51)", "ESCALA 51 (ET-51)", "PARQUE 8 –", "COCHE-81 (CO-81)", "BOMBA-81 (BO-81)", "ESCALA-81 (ET-81)", "EMERGENCIA-81 (EM-81)", "APEOS-81 (AP-81)", "SIERRA-08 (SR-08)", "JOTA 01 (OSCAR-8)", "PARQUE 41 –", "41.11 (BRP)", "41.21 (BFP)", "41.30 (AEA)", "41.31 (FSV)", "41.36(RBQ)", "41.37 (VAT)", "PARQUE 47 –", "47.11 (BRP)", "47.21 (BFP)", "47.30 (AEA)", "47.31 (FSV)", "47.37 (VAT)", "J-3.4", "J-2.1", "46.38 (RESC)", "GERA E-1", "GERA E-2", "GERA E-3", "HD.1"] } 
    ]
};
CALLSIGNS.firefighter = [
    { cat: "COMUN BOMBEROS", list: ["ESPERANDO ASIG. BOMBEROS", "CECOP/CENTRAL"] },
    { cat: "AYTO DE MADRID", list: ["PARQUE 5", "COCHE 51 (CO-51)", "BOMBA 51 (BO-51)", "ESCALA 51 (ET-51)", "PARQUE 8", "COCHE-81 (CO-81)", "BOMBA-81 (BO-81)", "ESCALA-81 (ET-81)", "EMERGENCIA-81 (EM-81)", "APEOS-81 (AP-81)", "SIERRA-08 (SR-08)", "JOTA 01 (OSCAR-8)"] },
    { cat: "BOMBEROS C.M", list: ["PARQUE 41", "41.11 (BRP)", "41.21 (BFP)", "41.30 (AEA)", "41.31 (FSV)", "41.36 (RBO)", "41.37 (VAT)", "PARQUE 47", "47.11 (BRP)", "47.21 (BFP)", "47.30 (AEA)", "47.31 (FSV)", "47.37 (VAT)", "J-3.4", "J-2.1", "46.38 (RESC)", "GERA E-1", "GERA E-2", "GERA E-3", "HD.1"] }
];
CALLSIGNS['operador112'] = [ ...CALLSIGNS.ambulance, ...CALLSIGNS.firefighter ];

window.rebuildOperador112Callsigns = function() {
    CALLSIGNS['operador112'] = [ ...CALLSIGNS.ambulance, ...CALLSIGNS.firefighter ];
};

window.getUnitChannelCategories = function(job) {
    return CALLSIGNS[job] || [];
};

window.canManageUnitChannels = function() {
    const grade = Number(agenteRango) || 0;
    return (currentJob === 'ambulance' && grade >= 5) || (currentJob === 'firefighter' && grade >= 3);
};

window.unitChannelsEditMode = false;

window.toggleUnitChannelsEditMode = function() {
    if (!window.canManageUnitChannels()) {
        window.unitChannelsEditMode = false;
        return;
    }
    window.unitChannelsEditMode = !window.unitChannelsEditMode;
    if (typeof window.renderUnitManager === 'function') window.renderUnitManager();
};

window.saveUnitChannelsConfig = function() {
    window.rebuildOperador112Callsigns();
    if (typeof GetParentResourceName === 'undefined') return;
    fetch(`https://${GetParentResourceName()}/saveUnitChannels`, {
        method: 'POST',
        body: JSON.stringify({
            channels: {
                ambulance: CALLSIGNS.ambulance,
                firefighter: CALLSIGNS.firefighter
            }
        })
    }).catch(() => {});
};

window.addUnitChannel = function(job, catIndex) {
    if (typeof window.openUnitChannelModal === 'function') window.openUnitChannelModal('add', job, Number(catIndex), 0);
};

window.editUnitChannel = function(job, catIndex, channelIndex) {
    if (typeof window.openUnitChannelModal === 'function') window.openUnitChannelModal('edit', job, Number(catIndex), Number(channelIndex));
};

window.deleteUnitChannel = function(job, catIndex, channelIndex) {
    if (typeof window.openUnitChannelModal === 'function') window.openUnitChannelModal('delete', job, Number(catIndex), Number(channelIndex));
};

window.applyUnitChannelsConfig = function(channels) {
    if (!channels || typeof channels !== 'object') return;
    ['ambulance', 'firefighter'].forEach(job => {
        if (!Array.isArray(channels[job])) return;
        const seen = new Set();
        CALLSIGNS[job] = channels[job]
            .filter(category => category && typeof category === 'object')
            .map(category => ({
                cat: String(category.cat || 'SIN CATEGORIA').trim() || 'SIN CATEGORIA',
                list: Array.isArray(category.list) ? category.list
                    .map(item => String(item || '').trim())
                    .filter(item => {
                        const key = item.toUpperCase();
                        if (!item || seen.has(key)) return false;
                        seen.add(key);
                        return true;
                    }) : []
            }));
    });
    window.rebuildOperador112Callsigns();
    window.dispatchEvent(new CustomEvent('unitChannelsUpdated', { detail: { channels: channels } }));
    if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'unidades' && typeof window.renderUnitManager === 'function') window.renderUnitManager();
};

window.unitManagerEsc = function(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
};

window.closeUnitChannelModal = function() {
    const modal = document.getElementById('unit-channel-modal');
    if (modal) modal.remove();
};

window.openUnitChannelModal = function(mode, job, catIndex, channelIndex) {
    if (!window.canManageUnitChannels()) return;
    const category = CALLSIGNS[job] && CALLSIGNS[job][Number(catIndex)];
    if (!category) return;

    const existingChannel = category.list && category.list[Number(channelIndex)] ? category.list[Number(channelIndex)] : '';
    const previous = mode === 'add' ? '' : existingChannel;
    const isDelete = mode === 'delete';
    const title = isDelete ? 'Eliminar canal' : (mode === 'edit' ? 'Editar canal' : 'Anadir canal');
    const categories = CALLSIGNS[job] || [];
    const categoryOptions = categories.map((item, index) => `
        <option value="${index}" ${index === Number(catIndex) ? 'selected' : ''}>${window.unitManagerEsc(item.cat)}</option>
    `).join('');
    const defaultPosition = mode === 'edit'
        ? Number(channelIndex) + 1
        : (Array.isArray(category.list) ? category.list.length + 1 : 1);
    const modal = document.createElement('div');
    modal.id = 'unit-channel-modal';
    modal.className = 'fixed inset-0 z-[999999] bg-black/70 flex items-center justify-center';
    modal.innerHTML = `
        <div class="bg-slate-950 border border-white/20 rounded-xl w-[420px] max-w-[92vw] p-5 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-white font-black uppercase tracking-widest text-sm">${title}</h3>
                <button type="button" onclick="window.closeUnitChannelModal()" class="text-slate-300 hover:text-white text-xl leading-none">&times;</button>
            </div>
            <div class="text-xs text-slate-300 uppercase font-bold mb-2">${window.unitManagerEsc(category.cat)}</div>
            ${isDelete
                ? `<div class="text-sm text-white mb-4">Vas a eliminar <span class="font-black text-red-300">${window.unitManagerEsc(previous)}</span>.</div>`
                : `<div class="space-y-3">
                    <label class="block">
                        <span class="block text-[10px] text-slate-400 uppercase font-black mb-1">Nombre del canal</span>
                        <input id="unit-channel-modal-input" class="w-full bg-black/50 border border-white/20 rounded-lg text-white px-3 py-2 text-sm outline-none focus:border-theme" value="${window.unitManagerEsc(previous)}" placeholder="Nombre del canal">
                    </label>
                    <div class="grid grid-cols-[1fr_110px] gap-3">
                        <label class="block">
                            <span class="block text-[10px] text-slate-400 uppercase font-black mb-1">Categoria</span>
                            <select id="unit-channel-modal-category" class="w-full bg-slate-950 border border-white/20 rounded-lg text-white px-3 py-2 text-sm outline-none focus:border-theme">${categoryOptions}</select>
                        </label>
                        <label class="block">
                            <span class="block text-[10px] text-slate-400 uppercase font-black mb-1">Posicion</span>
                            <input id="unit-channel-modal-position" type="number" min="1" max="999" value="${defaultPosition}" class="w-full bg-black/50 border border-white/20 rounded-lg text-white px-3 py-2 text-sm outline-none focus:border-theme">
                        </label>
                    </div>
                </div>`
            }
            <div class="flex justify-end gap-2 mt-5">
                <button type="button" onclick="window.closeUnitChannelModal()" class="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-black uppercase">Cancelar</button>
                <button type="button" onclick="window.confirmUnitChannelModal('${mode}', '${job}', ${Number(catIndex)}, ${Number(channelIndex) || 0})" class="${isDelete ? 'bg-red-600 hover:bg-red-500' : 'bg-theme hover:brightness-110'} text-white px-4 py-2 rounded-lg text-xs font-black uppercase">Confirmar</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    const input = document.getElementById('unit-channel-modal-input');
    if (input) {
        input.focus();
        input.select();
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') window.confirmUnitChannelModal(mode, job, Number(catIndex), Number(channelIndex) || 0);
            if (e.key === 'Escape') window.closeUnitChannelModal();
        });
    }
};

window.confirmUnitChannelModal = function(mode, job, catIndex, channelIndex) {
    if (!window.canManageUnitChannels()) return;
    const category = CALLSIGNS[job] && CALLSIGNS[job][Number(catIndex)];
    if (!category || !Array.isArray(category.list)) return;

    if (mode === 'delete') {
        if (!category.list[Number(channelIndex)]) return;
        category.list.splice(Number(channelIndex), 1);
    } else {
        const input = document.getElementById('unit-channel-modal-input');
        const value = String((input && input.value) || '').trim();
        if (!value) return;
        const duplicated = (CALLSIGNS[job] || []).some((item, categoryIndex) =>
            Array.isArray(item.list) && item.list.some((channel, itemIndex) =>
                !(mode === 'edit' && categoryIndex === Number(catIndex) && itemIndex === Number(channelIndex))
                && String(channel).trim().toUpperCase() === value.toUpperCase()
            )
        );
        if (duplicated) {
            if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Ese canal ya existe.", "error");
            return;
        }
        const categoryField = document.getElementById('unit-channel-modal-category');
        const positionField = document.getElementById('unit-channel-modal-position');
        const targetCategoryIndex = Math.max(0, Math.min(
            (CALLSIGNS[job] || []).length - 1,
            Number(categoryField && categoryField.value) || 0
        ));
        const targetCategory = CALLSIGNS[job][targetCategoryIndex];
        if (!targetCategory || !Array.isArray(targetCategory.list)) return;

        if (mode === 'edit') category.list.splice(Number(channelIndex), 1);
        const requestedPosition = Math.max(1, Number(positionField && positionField.value) || 1);
        const targetIndex = Math.min(targetCategory.list.length, requestedPosition - 1);
        targetCategory.list.splice(targetIndex, 0, value);
    }

    window.closeUnitChannelModal();
    window.saveUnitChannelsConfig();
    window.renderUnitManager();
};

window.addUnitChannel = function(job, catIndex) {
    window.openUnitChannelModal('add', job, Number(catIndex), 0);
};

window.editUnitChannel = function(job, catIndex, channelIndex) {
    window.openUnitChannelModal('edit', job, Number(catIndex), Number(channelIndex));
};

window.deleteUnitChannel = function(job, catIndex, channelIndex) {
    window.openUnitChannelModal('delete', job, Number(catIndex), Number(channelIndex));
};

window.moveUnitChannel = function(job, catIndex, channelIndex, direction) {
    if (!window.canManageUnitChannels()) return;
    const categories = CALLSIGNS[job] || [];
    const sourceCategory = categories[Number(catIndex)];
    const sourceIndex = Number(channelIndex);
    const step = Number(direction) < 0 ? -1 : 1;
    if (!sourceCategory || !Array.isArray(sourceCategory.list) || !sourceCategory.list[sourceIndex]) return;

    if (step < 0 && sourceIndex > 0) {
        [sourceCategory.list[sourceIndex - 1], sourceCategory.list[sourceIndex]] =
            [sourceCategory.list[sourceIndex], sourceCategory.list[sourceIndex - 1]];
    } else if (step > 0 && sourceIndex < sourceCategory.list.length - 1) {
        [sourceCategory.list[sourceIndex + 1], sourceCategory.list[sourceIndex]] =
            [sourceCategory.list[sourceIndex], sourceCategory.list[sourceIndex + 1]];
    } else {
        const targetCategoryIndex = Number(catIndex) + step;
        const targetCategory = categories[targetCategoryIndex];
        if (!targetCategory || !Array.isArray(targetCategory.list)) return;
        const channel = sourceCategory.list.splice(sourceIndex, 1)[0];
        if (step < 0) targetCategory.list.push(channel);
        else targetCategory.list.unshift(channel);
    }

    window.saveUnitChannelsConfig();
    window.renderUnitManager();
};

let estadosMandosDB = {
    "P. NACIONAL": false,
    "GUARDIA CIVIL": false,
    "P. MUNICIPAL MADRID": false,
    "SUMMA 112": false,
    "SAMUR-PC": false,
    "BOMBEROS C.M": false,
    "BOMBEROS AYTO": false,
    "Madrid 112": false
};
let historialLocal = []; let registro112Local = []; let avisosTASLocal = [];
Object.defineProperties(window, {
    registro112Local: {
        configurable: true,
        get: () => registro112Local,
        set: value => { registro112Local = Array.isArray(value) ? value : []; }
    },
    avisosTASLocal: {
        configurable: true,
        get: () => avisosTASLocal,
        set: value => {
            const nextValue = Array.isArray(value) ? value : [];
            avisosTASLocal = typeof window.mdtAvisoOcultoEnTas === 'function'
                ? nextValue.filter(aviso => !window.mdtAvisoOcultoEnTas(aviso))
                : nextValue;
        }
    }
});

window.mdtAvisoOcultoEnTas = function(aviso, parsedNotes) {
    const source = aviso && typeof aviso === 'object' ? aviso : {};
    let notes = parsedNotes;
    if (!notes || typeof notes !== 'object' || Array.isArray(notes)) {
        const rawNotes = source.notas || source.seguimiento || {};
        if (rawNotes && typeof rawNotes === 'object' && !Array.isArray(rawNotes)) {
            notes = rawNotes;
        } else {
            try { notes = JSON.parse(rawNotes || '{}'); }
            catch (error) { notes = {}; }
        }
    }

    const enabled = value => value === true
        || value === 1
        || String(value || '').trim().toLowerCase() === 'true';
    const origin = String(notes.origen || notes.origin || '').trim().toUpperCase();

    return enabled(notes.tas_hidden)
        || enabled(notes.sitrem_only)
        || enabled(notes.borrador)
        || enabled(notes.mantenido_sige)
        || String(notes.sige_status || '').trim().toUpperCase() === 'BORRADOR'
        || String(notes.sige_status || '').trim().toUpperCase() === 'SIGE'
        || String(notes.estado_global || '').trim().toUpperCase() === 'MANTENIDO EN SIGE'
        || origin === 'SITREM SUMMA'
        || origin === 'SITREM 061'
        || origin === 'MADRID-061';
};
let callesSincronizadas = []; let activeUnitsDB = {};
window.getCecopActiveUnits = function () { return activeUnitsDB; };
let agenteRango = 0; let agenteRangoLabel = "Operativo"; let currentJob = 'unemployed'; 

// Sincroniza job/rango para tablet Y PC (los lets locales, no solo window.*)
window.sincronizarContextoAgente = function(data) {
    data = data || {};
    if (data.grade !== undefined && data.grade !== null && data.grade !== '') {
        agenteRango = Number(data.grade) || 0;
    } else if (data.rango !== undefined && data.rango !== null && !isNaN(Number(data.rango))) {
        agenteRango = Number(data.rango) || 0;
    }
    if (data.rangoLabel) {
        agenteRangoLabel = data.rangoLabel;
    } else if (data.rango && isNaN(Number(data.rango))) {
        agenteRangoLabel = data.rango;
    }
    if (data.job) currentJob = data.job;

    window.agenteRango = agenteRango;
    window.agenteRangoLabel = agenteRangoLabel;
    window.currentJob = currentJob;
    window.myGrade = Number(agenteRango) || 0;
    window.myGradeLabel = agenteRangoLabel;

    const nombre = data.nombre || '';
    if (nombre) {
        if (document.getElementById('agent-name')) document.getElementById('agent-name').innerText = nombre;
        if (document.getElementById('srv-agente')) document.getElementById('srv-agente').value = nombre;
        if (document.getElementById('pdf-agente-nombre')) document.getElementById('pdf-agente-nombre').value = String(nombre).toUpperCase();
        if (document.getElementById('ates-agente')) document.getElementById('ates-agente').value = nombre;
        if (document.getElementById('ash-agente')) document.getElementById('ash-agente').value = nombre;
    }
    if (agenteRangoLabel) {
        if (document.getElementById('srv-rango')) document.getElementById('srv-rango').value = String(agenteRangoLabel).toUpperCase();
        if (document.getElementById('pdf-agente-rango')) document.getElementById('pdf-agente-rango').value = String(agenteRangoLabel).toUpperCase();
    }
}; 
let currentCallSource = null; let myCurrentUnit = null;

let targetDeleteId = null; let targetDeleteType = null; let tasAbiertoId = null;
let currentActiveTab = 'home'; let relojInterval = null;
let canAccessTas = false; 

window.incidenteSeleccionadoBomberos = null;

window.refrescarTASDirecto = function(idAviso) {
    if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();
    if (idAviso && String(tasAbiertoId) === String(idAviso)) {
        if (typeof window.abrirAvisoTAS === 'function') window.abrirAvisoTAS(idAviso);
        else if (typeof window.refrescarVistaDetalleTAS === 'function') window.refrescarVistaDetalleTAS(idAviso);
    }
    if (document.getElementById('panel-mini-tas') && !document.getElementById('panel-mini-tas').classList.contains('hidden') && typeof window.renderMiniTas === 'function') {
        window.renderMiniTas();
    }
};



let audioDesbloqueado = false;
let sonidoTasPendiente = null;

window.reproducirSonidoTAS = function(tipo = 'aviso') {
    if (!window.alertasSonorasActivas) return false;
    const esAgencia = tipo === 'agencia';
    const audio = document.getElementById(esAgencia ? 'audio-notificacion-tas' : 'audio-alarma-tas');
    if (!audio) return false;

    try {
        audio.pause();
        audio.loop = false;
        audio.muted = false;
        audio.volume = esAgencia ? 0.7 : 1.0;
        audio.currentTime = 0;
        const intento = audio.play();
        if (intento && typeof intento.then === 'function') {
            intento.then(() => {
                audioDesbloqueado = true;
                sonidoTasPendiente = null;
            }).catch(() => {
                sonidoTasPendiente = tipo;
            });
        } else {
            audioDesbloqueado = true;
            sonidoTasPendiente = null;
        }
        return true;
    } catch (_) {
        sonidoTasPendiente = tipo;
        return false;
    }
};

function desbloquearAudioTAS() {
    if (audioDesbloqueado) return;
    const audio = new Audio('sounds/Alarm_2.mp3');

    try {
        audio.preload = 'auto';
        audio.loop = false;
        audio.muted = false;
        audio.volume = 0.01;
        audio.currentTime = 0;
        const intento = audio.play();
        if (!intento || typeof intento.then !== 'function') {
            audioDesbloqueado = true;
            return;
        }
        intento.then(() => {
            setTimeout(() => {
                audio.pause();
                audio.currentTime = 0;
                audio.volume = 1.0;
                audioDesbloqueado = true;
                const pendiente = sonidoTasPendiente;
                sonidoTasPendiente = null;
                if (pendiente) window.reproducirSonidoTAS(pendiente);
            }, 40);
        }).catch(() => {});
    } catch (_) {}
}

['mousedown', 'keydown', 'touchstart'].forEach(eventName => {
    window.addEventListener(eventName, desbloquearAudioTAS, true);
});

window.mostrarNotificacion = function(mensaje, tipo = 'error') {
    return;
};

window.parseNotas = function(notasStr) {
    if(!notasStr) return { log: [], states: {}, municipio: 'MADRID', entorno: 'VÍA PÚBLICA', unidades_asignadas: [], claves: {} };
    try {
        let parsed = JSON.parse(notasStr);
        if (Array.isArray(parsed)) return { log: parsed, states: {}, municipio: 'MADRID', entorno: 'VÍA PÚBLICA', unidades_asignadas: [], claves: {} };
        if (!parsed.log) parsed.log = [];
        if (!parsed.states) parsed.states = {};
        Object.keys(parsed.states).forEach(key => {
            const normalized = window.normalizarAgencia112 ? window.normalizarAgencia112(key) : key;
            if (normalized !== key) {
                parsed.states[normalized] = parsed.states[normalized] || parsed.states[key];
                delete parsed.states[key];
            }
        });
        if (!parsed.municipio) parsed.municipio = 'MADRID';
        if (!parsed.entorno) parsed.entorno = 'VÍA PÚBLICA';
        if (!parsed.unidades_asignadas) parsed.unidades_asignadas = [];
        if (!parsed.claves) parsed.claves = {}; 
        return parsed;
    } catch(e) { return { log: [], states: {}, municipio: 'MADRID', entorno: 'VÍA PÚBLICA', unidades_asignadas: [], claves: {} }; }
};

window.checkAvisoFinalizado = function(aviso) {
    if (!aviso || !aviso.agencias || aviso.agencias.length === 0) return false;
    let nData = parseNotas(aviso.notas);
    let todasFinalizadas = true;
    let agenciasCall = aviso.agencias.map(ag => window.normalizarAgencia112 ? window.normalizarAgencia112(ag) : ag).filter(ag => ag !== "Madrid 112");
    if (agenciasCall.length === 0) agenciasCall = ["Madrid 112"];

    agenciasCall.forEach(ag => {
        if (!nData.states[ag] || nData.states[ag].estado !== "Finalizado") {
            todasFinalizadas = false;
        }
    });

    if (nData.states["Madrid 112"] && nData.states["Madrid 112"].estado === "Finalizado") {
        todasFinalizadas = true;
    }
    return todasFinalizadas;
};

function iniciarReloj() {
    if(relojInterval) clearInterval(relojInterval);
    const actualizarReloj = () => {
        let now = new Date();
        let timeStr = now.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
        let timeStrShort = now.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
        if(document.getElementById('status-time')) document.getElementById('status-time').innerText = timeStrShort;
        if(document.getElementById('operator-time-display-seneca')) document.getElementById('operator-time-display-seneca').innerText = timeStr;
        if(document.getElementById('operator-time-display-tas-left')) document.getElementById('operator-time-display-tas-left').innerText = timeStr;
        if(document.getElementById('cecop-reloj')) document.getElementById('cecop-reloj').innerText = timeStr;
    };
    actualizarReloj();
    relojInterval = setInterval(actualizarReloj, 30000);
}

window.addEventListener('message', function(event) {
    let data = event.data;
 let idLlamadaActiva = null;
    if (data.action === "mostrar_aviso_llamada") { 
        idLlamadaActiva = data.callId; // <-- ¡AQUÍ GUARDAMOS LA ID!
        
        document.body.classList.remove('hidden'); 
        document.body.style.display = 'flex';
        
        let tabletMain = document.getElementById('tablet-container');
        if (tabletMain) tabletMain.classList.add('hidden');
        let panelCivil = document.getElementById('panel-civil');
        if (panelCivil) panelCivil.classList.add('hidden');

        let cartel = document.getElementById('civil-incoming-call');
        if(cartel) cartel.classList.remove('hidden'); 
        
        let callerEl = document.getElementById('civil-caller-id');
        if (callerEl) callerEl.innerText = data.callerName || "CENTRAL 112 MADRID";
        return; 
    }
    
    if (data.action === "ocultar_aviso_llamada") { 
        let cartelLlamada = document.getElementById('civil-incoming-call');
        if(cartelLlamada) cartelLlamada.classList.add('hidden'); 
        
        let tabletMain = document.getElementById('tablet-container');
        if (tabletMain && tabletMain.classList.contains('hidden')) {
            document.body.classList.add('hidden');
            document.body.style.display = '';
        }
        return; 
    }
    
    if (data.action === "abrir_menu_civil") { 
        Array.from(document.body.children).forEach((el) => {
            if (!el || !el.style) return;
            el.style.removeProperty('visibility');
            el.style.removeProperty('pointer-events');
        });
        document.body.classList.remove('hidden'); 
        document.body.style.display = 'flex';
        if(typeof window.abrirPanelCivil === 'function') window.abrirPanelCivil(); 
        return; 
    }

    if (data.action === "abrir_mini_tas") { 
        currentJob = data.job; 
        document.body.classList.remove('hidden'); 
        document.body.style.display = 'flex';
        if(typeof window.abrirMiniTas === 'function') window.abrirMiniTas(); 
        return; 
    }

   if (data.action === "open") {
        document.body.classList.remove('hidden');
        document.body.style.display = 'flex';
        document.body.style.visibility = 'visible';
        document.body.style.opacity = '1';

        let tabletMain = document.getElementById('tablet-container');
        if (tabletMain) {
            tabletMain.classList.remove('hidden');
            tabletMain.style.display = 'flex';
            tabletMain.style.visibility = 'visible';
            tabletMain.style.opacity = '1';
            tabletMain.style.pointerEvents = 'auto';
        }

        agenteRango = data.rango; agenteRangoLabel = data.rangoLabel; currentJob = data.job;
        if (typeof window.sincronizarContextoAgente === 'function') {
            window.sincronizarContextoAgente({
                grade: data.rango,
                rangoLabel: data.rangoLabel,
                job: data.job,
                nombre: data.nombre
            });
        } else {
            window.agenteRango = agenteRango;
            window.agenteRangoLabel = agenteRangoLabel;
            window.currentJob = currentJob;
            window.myGrade = Number(agenteRango) || 0;
            window.myGradeLabel = agenteRangoLabel;
        }
        

        if (document.getElementById('agent-name')) document.getElementById('agent-name').innerText = data.nombre || 'Operativo';
        if (document.getElementById('home-agent-name')) document.getElementById('home-agent-name').innerText = data.nombre || 'Operativo';
        if (document.getElementById('home-agent-rank')) document.getElementById('home-agent-rank').innerText = (data.rangoLabel || 'Operativo').toUpperCase();
        
        // Auto-relleno de Partes de Servicio (Para todos)
        if(document.getElementById('srv-bomb-agente')) document.getElementById('srv-bomb-agente').value = data.nombre || '';
        if(document.getElementById('srv-112-agente')) document.getElementById('srv-112-agente').value = data.nombre || '';
        applyTheme(JOB_CONFIG[data.job] || JOB_CONFIG.operador112, data.job);
        if (typeof window.refreshMdtAppManager === 'function') window.refreshMdtAppManager(true);
        iniciarReloj(); 
        if(typeof window.rellenarTipificaciones === 'function') window.rellenarTipificaciones('');
        if (typeof window.recuperarEstadoTabletUI === 'function') window.recuperarEstadoTabletUI();
        // Al abrir tablet siempre ir a home (restaurar la última pestaña disponible)
        let tabToRestore = window.lastTabletTab || currentActiveTab || 'home';
        if (!document.getElementById('tab-' + tabToRestore)) tabToRestore = 'home';
        if (typeof window.changeTab === 'function') window.changeTab(tabToRestore);

    }
    
    if (data.action === "close") {
        tecladoBloqueado = false;
        clearTimeout(temporizadorRebote);
        temporizadorRebote = null;
        document.body.classList.add('hidden');
        document.body.style.display = '';
    }
    if (data.action === "cargar_calles") callesSincronizadas = data.calles;

   if (data.action === "ring_llamada") {
    const inc = document.getElementById('incoming-calls');
    if (!inc) return;
    
    // 🛡️ EL ESCUDO
    if (document.getElementById(`ring-${data.id}`)) {
        return; 
    }

    if(inc.innerHTML.includes("vacía")) inc.innerHTML = '';
    
    window.memoriaGPSLlamadas[data.id] = {
        calle: data.calle || "Ubicación Desconocida",
        street: data.calle || "Ubicacion desconocida",
        x: Number(data.x) || 0.0,
        y: Number(data.y) || 0.0,
        z: Number(data.z) || 0.0,
        telefono: data.telefono || '',
        callerName: data.callerName || '',
        identifier: data.identifier || '',
        src: data.sourceId,
        callId: data.id,
        origen: 'llamada112'
    };
    window.sigeGpsUltimaLlamada = data.id;

    
const html = `
<div id="ring-${data.id}" class="bg-white border-2 border-red-500 p-2 mb-2 shadow-sm flex flex-col gap-1">
    <div class="flex justify-between items-center text-slate-800 font-bold text-[10px] tracking-widest">
        <span><i class="fa-solid fa-phone text-red-600 animate-pulse mr-1"></i> 112 EMERG.</span>
        <span class="bg-red-100 text-red-800 px-1 border border-red-300">ID: ${data.id}</span>
    </div>
    <div class="flex gap-1 mt-1">
        <button onclick="this.closest('.bg-white').remove(); window.contestarYTriangular('${data.id}', ${data.sourceId});" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-1.5 border border-green-800 text-[9px] transition-colors">
            CONTESTAR
            </button>
            <button onclick="this.closest('.bg-white').remove(); window.rechazarLlamada('${data.id}', ${data.sourceId})" class="bg-red-600 hover:bg-red-500 text-white w-8 font-bold border border-red-800 transition-colors">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    </div>`;
    
    inc.insertAdjacentHTML('afterbegin', html);
    
    let ahora = Date.now();
    if (window.alertasSonorasActivas && !window.hayLineaOcupadaCentralita() && (ahora - window.ultimaVezSonadoRing > 2000)) { 
        window.ultimaVezSonadoRing = ahora;
        window.playIncomingCallTone();
    }

}

    if (data.action === "eliminar_ring") {
        let callDiv = document.getElementById('ring-' + data.id); if(callDiv) callDiv.remove();
        let incC = document.getElementById('incoming-calls');
        if(incC && incC.innerHTML.trim() === '') incC.innerHTML = '<div class="text-center text-slate-400 mt-10 italic font-normal text-xs">Sala de espera vacía...</div>';
        let audio = document.getElementById('audio-llamada');
        if (audio) { audio.pause(); audio.currentTime = 0; }
    }
    
    if (data.action === "verificar_cuelgue_civil") {
        if (window.currentCallSource === data.sourceId) {
            window.currentCallSource = null; 
            let over = document.getElementById('overlay-seneca');
            if (over && over.classList.contains('hidden')) {
                let idEl = document.getElementById('gest-incidente-id');
                if (idEl.innerText === "CREANDO...") {
                    idEl.innerText = "CORTADA POR INFORM.";
                    idEl.className = "text-red-600 font-black animate-pulse";
                }
            }
        }
    }

    if (data.action === "nuevo_aviso_tas") {
        if(typeof data.aviso.agencias === 'string') { try { data.aviso.agencias = JSON.parse(data.aviso.agencias); } catch(e) { data.aviso.agencias = []; } } 
        else { data.aviso.agencias = data.aviso.agencias || []; }
        if(!data.aviso.notas && data.aviso.seguimiento) { data.aviso.notas = JSON.stringify(data.aviso.seguimiento); }
        const ocultoEnTas = window.mdtAvisoOcultoEnTas(data.aviso);
        
        const registroIndex = registro112Local.findIndex(a => String(a.id) === String(data.aviso.id));
        if (registroIndex === -1) registro112Local.unshift(data.aviso);
        else registro112Local[registroIndex] = { ...registro112Local[registroIndex], ...data.aviso };
        if (ocultoEnTas) {
            avisosTASLocal = avisosTASLocal.filter(a => String(a.id) !== String(data.aviso.id));
        } else if (!window.checkAvisoFinalizado(data.aviso)) { 
            const tasIndex = avisosTASLocal.findIndex(a => String(a.id) === String(data.aviso.id));
            if (tasIndex === -1) avisosTASLocal.unshift(data.aviso);
            else avisosTASLocal[tasIndex] = { ...avisosTASLocal[tasIndex], ...data.aviso };
        }

       // SONIDO DE ALARMA AL RECIBIR AVISO
        const sesionTasActiva = Boolean(String(window.agenciaTASActual || '').trim());
        if (!ocultoEnTas && sesionTasActiva && (!window.tasAvisoCorrespondePerfilActual || window.tasAvisoCorrespondePerfilActual(data.aviso))) {
            let ahoraTAS = Date.now();
            if (window.alertasSonorasActivas && (ahoraTAS - window.ultimaVezSonadoTAS > 2000)) {
                window.ultimaVezSonadoTAS = ahoraTAS;
                window.reproducirSonidoTAS('aviso');
            }
        }
        
        if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
        if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(data.aviso.id);
        if(typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
        if(typeof window.gemmaIngestIncidentResourceStates === 'function') window.gemmaIngestIncidentResourceStates(data.aviso);
        if(currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') window.gemmaRender();
        if(document.getElementById('panel-mini-tas') && !document.getElementById('panel-mini-tas').classList.contains('hidden') && typeof window.renderMiniTas === 'function') { window.renderMiniTas(); }
        
        if(currentActiveTab === 'gestion112' && data.aviso.operador === document.getElementById('agent-name').innerText) {
            document.getElementById('gest-incidente-id').innerText = data.aviso.id;
            document.getElementById('gest-incidente-id').className = "bg-slate-800 px-2 py-0.5 rounded font-mono text-[9px] font-bold text-white border border-slate-900";
            if(typeof window.renderSeguimiento === 'function') window.renderSeguimiento(data.aviso.id, 'gest-seguimiento-log');
        }
    }

    if (data.action === "ficha_creada_id") {
        window.avisoEnEdicionId = data.id;
        window.avisoEnEdicionDesdeBD = true; 
        window.sigeDraftToken = null;
        window.sigeReservedId = null;
        let el = document.getElementById('gest-incidente-id');
        if (el) { el.innerText = data.id; el.className = "bg-slate-800 px-2 py-0.5 rounded font-mono text-[9px] font-bold text-white border border-slate-900"; }
        let btn = document.getElementById('btn-gest-enviar');
        if (btn) {
            btn.innerHTML = `<i class="fa-solid fa-pen-to-square text-2xl block mb-1"></i>ACTUALIZAR FICHA`;
            btn.classList.replace('bg-green-600', 'bg-blue-700');
            btn.setAttribute('onclick', 'window.actualizarFichaCompleta()');
        }
        document.getElementById('btn-gest-guardar').classList.add('hidden'); 
    }

   if (data.action === "actualizar_aviso") {
        const previousIncident = registro112Local.find(a => String(a.id) === String(data.aviso.id))
            || avisosTASLocal.find(a => String(a.id) === String(data.aviso.id));
        if (previousIncident) {
            ['hora', 'hora_aviso', 'hora_llamada', 'horaLlamada', 'sitrem_call_time', 'callTime', 'fecha'].forEach(field => {
                if ((data.aviso[field] === undefined || data.aviso[field] === null || data.aviso[field] === '')
                    && previousIncident[field] !== undefined && previousIncident[field] !== null) {
                    data.aviso[field] = previousIncident[field];
                }
            });
        }
        
        if (data.aviso.agencia && typeof data.aviso.agencia === 'string') { 
            try { data.aviso.agencias = JSON.parse(data.aviso.agencia); } 
            catch(e) { data.aviso.agencias = data.aviso.agencia.split(',').map(s=>s.trim()); } 
        } else if (!data.aviso.agencias) {
            data.aviso.agencias = [];
        }
        
        let idx1 = registro112Local.findIndex(a => a.id === data.aviso.id);
        if (idx1 !== -1) registro112Local[idx1] = data.aviso;
        else registro112Local.unshift(data.aviso);

        
        let seguimientoActualizado = {};
        try {
            seguimientoActualizado = typeof data.aviso.notas === 'string'
                ? JSON.parse(data.aviso.notas || '{}')
                : (data.aviso.notas || data.aviso.seguimiento || {});
        } catch (error) {}
        const estadoSige = String(seguimientoActualizado.sige_status || '').toUpperCase();
        const ocultoEnTas = seguimientoActualizado.borrador === true
            || seguimientoActualizado.archivado_sige === true
            || estadoSige === 'BORRADOR'
            || estadoSige === 'SIGE'
            || window.mdtAvisoOcultoEnTas(data.aviso, seguimientoActualizado);

        let idx2 = avisosTASLocal.findIndex(a => a.id === data.aviso.id);
        if (ocultoEnTas) {
            if (idx2 !== -1) avisosTASLocal.splice(idx2, 1);
        } else if (idx2 !== -1) avisosTASLocal[idx2] = data.aviso;
        else avisosTASLocal.unshift(data.aviso);
        
        if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
        if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(data.aviso.id);
        if(currentActiveTab === 'cecop' && typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
        if(typeof window.gemmaIngestIncidentResourceStates === 'function') window.gemmaIngestIncidentResourceStates(data.aviso);
        if(currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') window.gemmaRender();
        if(typeof window.renderSeguimiento === 'function' && document.getElementById('gest-incidente-id').innerText == data.aviso.id) { window.renderSeguimiento(data.aviso.id, 'gest-seguimiento-log'); }
        if (currentActiveTab === 'cecop' && window.incidenteSeleccionadoBomberos === data.aviso.id && typeof window.renderUnidadesAsignadasCECOP === 'function') { window.renderUnidadesAsignadasCECOP(data.aviso); }
    }

    if (data.action === "aviso_eliminado") {
        registro112Local = registro112Local.filter(a => a.id !== data.id);
        avisosTASLocal = avisosTASLocal.filter(a => a.id !== data.id);
        if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
        if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(data.id);
        if(currentActiveTab === 'cecop' && typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
        if(currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') window.gemmaRender();
        if(document.getElementById('panel-mini-tas') && !document.getElementById('panel-mini-tas').classList.contains('hidden') && typeof window.renderMiniTas === 'function') { window.renderMiniTas(); }
    }

    if (data.action === "sync_tas_comment") {
        const avisosActualizados = [];
        [avisosTASLocal, registro112Local].forEach(lista => {
            const aviso = lista.find(a => String(a.id) === String(data.id));
            if (aviso && !avisosActualizados.includes(aviso)) {
                let nData = window.parseNotas(aviso.notas);
                if (!Array.isArray(nData.log)) nData.log = [];

                const clientIndex = data.comment.clientId
                    ? nData.log.findIndex(entry => entry.clientId === data.comment.clientId)
                    : -1;
                const existe = clientIndex !== -1 || nData.log.some(entry =>
                    entry.time === data.comment.time &&
                    entry.author === data.comment.author &&
                    entry.text === data.comment.text
                );
                if (clientIndex !== -1) nData.log[clientIndex] = data.comment;
                else if (!existe) nData.log.push(data.comment);
                aviso.notas = JSON.stringify(nData);
                avisosActualizados.push(aviso);
            }
        });

        if (avisosActualizados.length) {
            if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(data.id);
            if (String(tasAbiertoId) === String(data.id) && typeof window.refrescarVistaDetalleTAS === 'function') {
                window.refrescarVistaDetalleTAS(data.id);
            }
            const expedienteId = document.getElementById('gest-incidente-id');
            if (expedienteId && String(expedienteId.innerText).trim() === String(data.id) && typeof window.renderSeguimiento === 'function') {
                window.renderSeguimiento(data.id, 'gest-seguimiento-log');
            }
            if (currentActiveTab === 'cecop' && String(window.incidenteSeleccionadoBomberos) === String(data.id) && typeof window.seleccionarIncidenteCECOP === 'function') {
                window.seleccionarIncidenteCECOP(data.id);
            }
        }
    }
    
    if (data.action === "sync_tas_estado") {
        let aviso = registro112Local.find(a => String(a.id) === String(data.id));
        if (aviso) {
            let nData = window.parseNotas(aviso.notas);
            let ag = data.estado.agencia;
            if(!nData.states[ag]) nData.states[ag] = {};
            if(!nData.tas_states || typeof nData.tas_states !== 'object') nData.tas_states = {};
            if(!nData.tas_states[ag]) nData.tas_states[ag] = {};
            nData.states[ag].estado = data.estado.estado;
            nData.states[ag].comentario = data.estado.comentario;
            nData.states[ag].cambio = window.mdtHHMM ? window.mdtHHMM(data.estado.tiempo) : data.estado.tiempo;
            nData.tas_states[ag] = { ...nData.states[ag], ...data.estado };
            aviso.notas = JSON.stringify(nData);
            
            let idx = avisosTASLocal.findIndex(a => String(a.id) === String(data.id));
            if (window.mdtAvisoOcultoEnTas(aviso, nData)) {
                if (idx !== -1) avisosTASLocal.splice(idx, 1);
            } else if (idx === -1) avisosTASLocal.unshift(aviso);
            else avisosTASLocal[idx] = aviso;
            
            if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(data.id);
            if(typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
            if(currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') window.gemmaRender();
            if (String(tasAbiertoId) === String(data.id) && typeof window.abrirAvisoTAS === 'function') window.abrirAvisoTAS(data.id); 
            if(document.getElementById('panel-mini-tas') && !document.getElementById('panel-mini-tas').classList.contains('hidden') && typeof window.renderMiniTas === 'function') { window.renderMiniTas(); }
            if(currentActiveTab === 'gestion112' && document.getElementById('gest-incidente-id').innerText == data.id && typeof window.renderSeguimiento === 'function') { window.renderSeguimiento(data.id, 'gest-seguimiento-log'); }
        }
    }

    if (data.action === "cargar_historial") { historialLocal = data.datos; window.pintarHistorial(historialLocal); }
    if (data.action === "grupo_operativo_historial" && typeof window.procesarHistorialGrupoOperativo === 'function') {
        window.procesarHistorialGrupoOperativo(data.data || {});
    }
    if (data.action === "grupo_operativo_mensaje" && typeof window.procesarMensajeGrupoOperativo === 'function') {
        window.procesarMensajeGrupoOperativo(data.mensaje, currentActiveTab);
    }
    if (data.action === "scu_message_notification" && typeof window.reproducirNotificacionScu === 'function') {
        window.reproducirNotificacionScu();
    }
    
   if (data.action === "cargar_registro_112") { 
        let parsedData = data.datos.map(a => {
            if (typeof a.agencia === 'string') { try { a.agencias = JSON.parse(a.agencia); } catch(e) { a.agencias = []; } } 
            else { a.agencias = a.agencia || []; }
            if(!a.notas) a.notas = "{}";
            return a;
        });
        registro112Local = parsedData; 
        
        
        avisosTASLocal = parsedData.filter(aviso => !window.mdtAvisoOcultoEnTas(aviso));
        
        if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112(); 
        if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto();
        if(currentActiveTab === 'cecop' && typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
        if(currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') window.gemmaRender();
    }
   

    if (data.action === "sync_mandos") {
        estadosMandosDB = data.mandos;
        if (typeof window.renderMandos === 'function') {
            window.renderMandos();
        }
    }
   if (data.action === "sync_unit_channels") {
        if (typeof window.applyUnitChannelsConfig === 'function') window.applyUnitChannelsConfig(data.channels);
    }
   if (data.action === "sync_units") {
        if (data.tasAgencyAvailability && typeof data.tasAgencyAvailability === 'object') {
            window.tasAgencyResourceAvailability = { ...data.tasAgencyAvailability };
        }

        // Los avisos de presencia no siempre incluyen el inventario. En ese
        // caso se conserva la ultima lista valida en lugar de vaciar el gestor.
        if (!data.units || typeof data.units !== 'object') return;

        void 0;
        activeUnitsDB = data.units;
        
        let miNombre = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Desconocido";
        void 0;
        
        myCurrentUnit = null;
       myCurrentUnit = null;
        for (let src in activeUnitsDB) { 
            // Añadimos una comprobación para saltarnos los huecos borrados (null)
            if (activeUnitsDB[src] && activeUnitsDB[src].nombre === miNombre) {
                myCurrentUnit = activeUnitsDB[src].callsign; 
                void 0;
                break;
            }
        }
        if (currentActiveTab === 'unidades') {
            if (typeof window.renderUnitManager === 'function') {
                void 0;
                window.renderUnitManager();
            } else {
                void 0;
            }
        }
        
        if (typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(); 
        if (currentActiveTab === 'cecop' && typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
        if (currentActiveTab === 'gemmagis' && typeof window.gemmaRender === 'function') {
            window.gemmaRender({ tables: true, incidents: false, resources: true, invalidate: false });
        }
        if (typeof window.actualizarDropdownUnidadesCECOP === 'function') window.actualizarDropdownUnidadesCECOP();
    }
});

function puedeAccederPlantillaMdt(jobName, grade) {
    const job = String(jobName || '').trim().toLowerCase();
    const nivel = Number(grade) || 0;
    return ((job === 'firefighter' || job === 'ambulance') && nivel >= 3)
        || (job === 'operador112' && nivel >= 1);
}

window.puedeAccederPlantillaMdt = puedeAccederPlantillaMdt;

function applyTheme(theme, jobName) {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', theme.color);
    root.style.setProperty('--color-hover', theme.hover);
    root.style.setProperty('--color-bg-light', theme.bgLight);
    root.style.setProperty('--color-glow', theme.color + '40');

    if (document.getElementById('header-title')) document.getElementById('header-title').innerText = theme.title;
    if (document.getElementById('header-subtitle')) document.getElementById('header-subtitle').innerText = theme.subtitle;
    if (document.getElementById('sidebar-logo')) document.getElementById('sidebar-logo').innerHTML = theme.icon;
    if (document.getElementById('home-icon')) document.getElementById('home-icon').innerHTML = theme.homeIcon;
    if (document.getElementById('tas-agency-name')) document.getElementById('tas-agency-name').innerText = theme.tasName || "AGENCIA";

    let isMedical = (jobName === 'ambulance');
    let isFire = (jobName === 'firefighter');
    let isDispatcher = (jobName === 'operador112');

    // PERMISO MAESTRO DEL TAS: Operadores 112, Médicos, o cualquier Agente de Rango 2+
    canAccessTas = isDispatcher || (isMedical ? Number(agenteRango) >= 2 : agenteRango >= 2);

    // Mostramos todos los botones globales (Inicio, Unidades, Apagar)
    document.querySelectorAll('.job-all').forEach(el => el.style.display = 'flex');
    
    // Ocultar o mostrar el botón lateral del TAS
    let btnTas = document.getElementById('btn-tas');
    if (btnTas) btnTas.style.display = canAccessTas ? 'flex' : 'none';

    let btnCecopSide = document.getElementById('btn-cecop-sidebar');
    if (btnCecopSide) btnCecopSide.style.display = isFire ? 'flex' : 'none';

    let btnCecopHome = document.getElementById('app-cecop-home');
    if(btnCecopHome) btnCecopHome.style.display = isFire ? 'flex' : 'none';

    // Mostrar módulos específicos
    document.querySelectorAll('.job-emergencies').forEach(el => el.style.display = (isDispatcher || isFire || isMedical) ? 'flex' : 'none');
    document.querySelectorAll('.job-dispatch').forEach(el => el.style.display = isDispatcher ? 'flex' : 'none');
    document.querySelectorAll('.job-sige-launcher').forEach(el => {
        el.style.display = (isDispatcher || isFire || isMedical) ? 'flex' : 'none';
    });
    document.querySelectorAll('.job-firefighter').forEach(el => el.style.display = isFire ? 'flex' : 'none');
    document.querySelectorAll('.job-gemmagis').forEach(el => el.style.display = (isMedical && Number(agenteRango) >= 2) ? 'flex' : 'none');
    document.querySelectorAll('.job-sitrem').forEach(el => {
        el.style.display = isMedical ? 'flex' : 'none';
    });
    document.querySelectorAll('.job-samur, .job-ste-samur').forEach(el => {
        el.style.display = isMedical ? 'flex' : 'none';
    });
    const servicioHome = document.getElementById('app-servicio-home');
    if (servicioHome) servicioHome.style.display = (isMedical || isDispatcher) ? 'none' : 'flex';
    const servicioSidebar = document.getElementById('btn-servicio');
    if (servicioSidebar) servicioSidebar.style.display = (isMedical || isDispatcher) ? 'none' : 'flex';
    const informesTurnoHome = document.getElementById('app-historial');
    const informesTurnoSidebar = document.getElementById('btn-historial');
    if (informesTurnoHome) informesTurnoHome.style.display = (isMedical || isDispatcher) ? 'none' : 'flex';
    if (informesTurnoSidebar) informesTurnoSidebar.style.display = (isMedical || isDispatcher) ? 'none' : 'flex';
    document.querySelectorAll('.job-madridsucede').forEach(el => {
        let grade = Number(agenteRango) || 0;
        let allowed = (jobName === 'ambulance' && grade >= 3)
            || jobName === 'firefighter' || jobName === 'police';
        el.style.display = allowed ? 'flex' : 'none';
    });

    // ====================================================
    // RESTRICCIONES DE RANGO VISUALES (HOME Y BOTONES)
    // ====================================================
    const ocultarElementos = (selectores) => {
        selectores.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                if (el) el.style.display = 'none';
            });
        });
    };

    // Si NO tiene acceso al TAS, ocultamos Home
    if (!canAccessTas) {
        ocultarElementos([`div[onclick*="changeTab('tas')"]`]);
    }

    // Badges visuales de la pantalla Home
    let bHistorial = document.getElementById('badge-acceso');
    
    if(bHistorial) {
        if (agenteRango >= 2 || isDispatcher) { bHistorial.innerText = "ACCESO TOTAL"; bHistorial.className = "absolute top-3 right-3 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md bg-theme/20 text-theme border border-theme/30"; } 
        else { bHistorial.innerText = "DENEGADO LVL.2"; bHistorial.className = "absolute top-3 right-3 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md bg-red-500/20 text-red-400 border border-red-500/30"; }
    }

    // Plantilla es una aplicación del MDT. Se fija al final para que ninguna
    // regla visual de SIGE ni de otros módulos pueda ocultarla posteriormente.
    const puedeGestionarPlantilla = puedeAccederPlantillaMdt(jobName, agenteRango);
    ['btn-plantilla', 'app-plantilla-home'].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = puedeGestionarPlantilla ? 'flex' : 'none';
    });

    // El Gestor de Apps es la ultima autoridad visual. Sus reglas persistidas
    // deben prevalecer sobre la compatibilidad historica de este tema.
    if (typeof window.reapplyMdtAppManagerState === 'function') {
        window.reapplyMdtAppManagerState();
    }
    
}

window.cerrarModalesLectura = function() {
    const cerrar = (id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    };
    cerrar('modal-lectura');
};

window.volverInicioMDT = function() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    if (typeof GetParentResourceName !== 'undefined') {
        fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    }
    window.cerrarModalesLectura();
    window.changeTab('home');
};

window.mdtDesktopWindowDefinitions = {
    gestion112: { minimizedFlag: 'sigeMinimized' },
    'sitrem-summa': { minimizedFlag: 'sitremSummaMinimized' },
    gemmagis: { minimizedFlag: 'gemmaMinimized' },
    'ste-samur': { minimizedFlag: 'steSamurMinimized' },
    madridsucede: { minimizedFlag: 'madridSucedeMinimized' },
    cecop: { minimizedFlag: 'sitremCbcmMinimized' },
};
window.mdtDesktopWindowMaximized = window.mdtDesktopWindowMaximized || {};

window.mdtMinimizeDesktopWindow = function(tabName) {
    const definition = window.mdtDesktopWindowDefinitions[tabName];
    if (!definition) return;
    window[definition.minimizedFlag] = true;
    window.__mdtPreserveWindowTab = tabName;
    try {
        if (typeof window.changeTab === 'function') window.changeTab('home');
    } finally {
        window.__mdtPreserveWindowTab = '';
    }
};

window.mdtToggleDesktopWindowMaximize = function(button, tabName) {
    const container = document.getElementById('tablet-container');
    if (!container) return false;
    const maximized = container.classList.toggle('mdt-window-maximized');
    const activeTab = String(tabName || window.lastTabletTab || '');
    if (activeTab) window.mdtDesktopWindowMaximized[activeTab] = maximized;
    if (button) {
        button.setAttribute('aria-pressed', maximized ? 'true' : 'false');
        button.title = maximized ? 'Restaurar' : 'Maximizar';
        button.innerHTML = maximized ? '&#10064;' : '&#9633;';
    }
    if (button) button.blur();
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
    return maximized;
};

window.mdtResetDesktopWindow = function(tabName) {
    const container = document.getElementById('tablet-container');
    if (container) container.classList.remove('mdt-window-maximized');
    const activeTab = String(tabName || window.lastTabletTab || '');
    if (activeTab) window.mdtDesktopWindowMaximized[activeTab] = false;
    const selector = activeTab
        ? `[data-mdt-window-maximize][data-mdt-window-app="${activeTab}"]`
        : '[data-mdt-window-maximize]';
    document.querySelectorAll(selector).forEach(control => {
        control.setAttribute('aria-pressed', 'false');
        control.title = 'Maximizar';
        control.innerHTML = '&#9633;';
    });
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
};

window.mdtRestoreDesktopWindowState = function(tabName) {
    const definition = window.mdtDesktopWindowDefinitions[tabName];
    if (definition) window[definition.minimizedFlag] = false;
};

window.changeTab = function(tabName) {
    const preservedDesktopTab = String(window.__mdtPreserveWindowTab || '');
    const desktopDefinition = window.mdtDesktopWindowDefinitions[tabName];
    const restoringDesktopWindow = Boolean(desktopDefinition && window[desktopDefinition.minimizedFlag] === true);
    const preservingMinimizedSige = window.__sigePreserveOnTabChange === true;
    const restoringMinimizedSige = tabName === 'gestion112' && window.sigeMinimized === true;
    const preservingMinimizedTas = window.__tasPreserveOnTabChange === true;
    const restoringMinimizedTas = tabName === 'tas' && window.tasMinimized === true;
    if (!preservedDesktopTab && !restoringDesktopWindow
        && !preservingMinimizedSige && !restoringMinimizedSige
        && !preservingMinimizedTas && !restoringMinimizedTas
        && typeof window.cerrarOverlaysBloqueantes === 'function') {
        window.cerrarOverlaysBloqueantes();
    }
    const accesoGestionado = key => typeof window.mdtAppManagerHasAccess === 'function' && window.mdtAppManagerHasAccess(key);
    const claveGestionadaDeRuta = route => ({
        tas: 'gestion112',
        'servicio-bomberos': 'servicio',
        'servicio-112': 'servicio',
    })[route] || route;
    const accesoGestionadoRuta = route => accesoGestionado(claveGestionadaDeRuta(route));
    if (currentJob === 'police' && !['home', 'madridsucede'].includes(tabName)) return;
    if (typeof window.mdtAppManagerCanOpen === 'function' && !window.mdtAppManagerCanOpen(tabName)) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No tienes acceso a esta aplicacion.', 'error');
        return;
    }
    if (currentJob === 'operador112' && ['servicio', 'servicio-112', 'historial'].includes(tabName) && !accesoGestionadoRuta(tabName)) {
        tabName = 'home';
    }
    // Restricción para la plantilla
    if (tabName === 'plantilla') {
        const accesoEspecialPlantilla = typeof window.mdtAppManagerHasAccess === 'function' && window.mdtAppManagerHasAccess('plantilla');
        if (!puedeAccederPlantillaMdt(currentJob, agenteRango) && !accesoEspecialPlantilla) {
            const minPlantilla = currentJob === 'operador112' ? 1 : 3;
            if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("DENEGADO: Requiere Rango " + minPlantilla + " o superior", "error");
            return;
        }
    }
    if (currentJob === 'ambulance' && tabName === 'historial' && !accesoGestionado('historial')) { tabName = 'home'; }
    if (tabName === 'tas' && !canAccessTas && !accesoGestionado('gestion112')) return; 
    if (tabName === 'cecop' && currentJob !== 'firefighter' && !accesoGestionado('cecop')) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("DENEGADO: SITREM Bomberos requiere el cuerpo Firefighter", "error");
        return;
    }
    if (tabName === 'gemmagis' && !(currentJob === 'ambulance' && Number(agenteRango) >= 2) && !accesoGestionado('gemmagis')) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("DENEGADO: GEMMA-GIS requiere Ambulance rango 2", "error");
        return;
    }
    const sucedeAllowed = window.madridSucedeCanAccess?.(currentJob, agenteRango);
    if (tabName === 'madridsucede' && !sucedeAllowed && !accesoGestionado('madridsucede')) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Tu job no tiene acceso a Madrid Sucede.", "error");
        return;
    }
    if (tabName === 'samur' && currentJob !== 'ambulance' && !accesoGestionado('samur')) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("DENEGADO: La aplicación SAMUR requiere el job Ambulance", "error");
        return;
    }
    if (tabName === 'ste-samur' && currentJob !== 'ambulance' && !accesoGestionado('ste-samur')) return;
    if (tabName === 'servicio' && currentJob === 'ambulance' && !accesoGestionado('servicio')) {
        tabName = 'home';
    }

    if (tabName === 'servicio' && currentJob === 'firefighter') {
        tabName = 'servicio-bomberos';
        let srvAgt = document.getElementById('srv-bomb-agente');
        if(srvAgt) srvAgt.value = document.getElementById('agent-name').innerText;
    }

    if (!document.getElementById('tab-' + tabName)) return;

    const tabletContainer = document.getElementById('tablet-container');
    if (tabletContainer) {
        const tasStandalone = tabName === 'tas';
        tabletContainer.classList.toggle(
            'mdt-standalone-app',
            tabName === 'sitrem-summa' || tabName === 'gemmagis' || tabName === 'gestion112' || tabName === 'cecop' || tabName === 'ste-samur' || tabName === 'madridsucede' || tasStandalone
        );
        tabletContainer.classList.toggle('mdt-sige-standalone', tabName === 'gestion112');
        tabletContainer.classList.toggle('mdt-tas-standalone', tasStandalone);
        tabletContainer.classList.toggle('mdt-sitrem-standalone', tabName === 'sitrem-summa');
        tabletContainer.classList.toggle('mdt-gemma-standalone', tabName === 'gemmagis');
        tabletContainer.classList.toggle('mdt-cbcm-standalone', tabName === 'cecop');
        tabletContainer.classList.toggle('mdt-ste-samur-standalone', tabName === 'ste-samur');
        tabletContainer.classList.toggle('mdt-sucede-standalone', tabName === 'madridsucede');
        tabletContainer.classList.toggle(
            'mdt-window-maximized',
            Boolean(desktopDefinition && window.mdtDesktopWindowMaximized[tabName] === true)
        );
        if (tabName !== 'gestion112' && !preservingMinimizedSige && window.sigeMinimized !== true) {
            tabletContainer.classList.remove('sige-window-maximized');
        }
        if (tabName !== 'tas' && !preservingMinimizedTas && window.tasMinimized !== true) {
            tabletContainer.classList.remove('tas-window-maximized');
        }
    }

    const prevTab = currentActiveTab;
    if (prevTab === 'sitrem-summa' && tabName !== 'sitrem-summa'
        && preservedDesktopTab !== 'sitrem-summa'
        && typeof window.sitremSummaLeaveIncident === 'function') {
        window.sitremSummaLeaveIncident();
    }

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    if (typeof GetParentResourceName !== 'undefined') {
            fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    }

    if (!preservedDesktopTab && !restoringDesktopWindow
        && !preservingMinimizedSige && !restoringMinimizedSige
        && !preservingMinimizedTas && !restoringMinimizedTas) window.cerrarModalesLectura();

    document.querySelectorAll('.tab-pane').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    let targetTab = document.getElementById('tab-' + tabName);
    if(targetTab) targetTab.classList.remove('hidden');
    let btnSidebar = document.getElementById('btn-' + tabName + '-sidebar') || document.getElementById('btn-' + tabName);
    
    if ((tabName === 'servicio' || tabName === 'servicio-bomberos' || tabName === 'servicio-112') && document.getElementById('btn-servicio')) {
        document.getElementById('btn-servicio').classList.add('active');
    } else if(btnSidebar) {
        btnSidebar.classList.add('active');
    }
    
    currentActiveTab = tabName;
    window.lastTabletTab = tabName;

    if (prevTab === 'plantilla' && tabName !== 'plantilla' && typeof window.resetVistaPlantilla === 'function') {
        window.resetVistaPlantilla();
    }

    if(tabName === 'unidades') window.renderUnitManager();
    if(tabName === 'gemmagis') {
        fetch(`https://${GetParentResourceName()}/pedirRegistro112`, { method: 'POST', body: JSON.stringify({}) });
        fetch(`https://${GetParentResourceName()}/gemmaSolicitarGps`, { method: 'POST', body: JSON.stringify({}) }).catch(e => {});
        setTimeout(() => { if (typeof window.gemmaRender === 'function') window.gemmaRender(); }, 120);
    }
    if(tabName === 'madridsucede' && typeof window.madridSucedeOpen === 'function') {
        window.madridSucedeOpen();
    }
    if(tabName === 'samur' && typeof window.samurOpen === 'function') {
        window.samurOpen();
    }
    if (tabName === 'ste-samur' && typeof window.steSamurOpen === 'function') window.steSamurOpen();
    if(tabName === 'sitrem-summa' && !restoringDesktopWindow && typeof window.sitremSummaOpen === 'function') {
        window.sitremSummaOpen();
    }
    if (tabName === 'tas' || tabName === 'gestion112') {
        const initializeSigeTasTab = function () {
            if (currentActiveTab !== tabName) return;
            if (typeof window.sigeBindExternalShell === 'function') window.sigeBindExternalShell();
            if (typeof window.renderMandos === 'function') window.renderMandos();
            if (tabName === 'gestion112') {
                if (typeof window.actualizarBotonAjustesSige === 'function') window.actualizarBotonAjustesSige();
                if (!restoringMinimizedSige && typeof window.sigePrepararAcceso === 'function') window.sigePrepararAcceso();
                if (restoringMinimizedSige && typeof window.sigeRestoreWorkspaceState === 'function') {
                    window.sigeRestoreWorkspaceState();
                }
            } else {
                fetch(`https://${GetParentResourceName()}/pedirRegistro112`, { method: 'POST', body: JSON.stringify({}) });
            }
        };
        if (typeof window.ensureSigeTasShells === 'function') {
            window.ensureSigeTasShells().then(initializeSigeTasTab).catch(() => {});
        } else {
            initializeSigeTasTab();
        }
    }
    if (restoringMinimizedSige) window.sigeMinimized = false;
    if (restoringMinimizedTas) window.tasMinimized = false;
    if (restoringDesktopWindow) window.mdtRestoreDesktopWindowState(tabName);
    if (tabName === 'cecop' && typeof window.sitremCbcmOpen === 'function') {
        window.sitremCbcmOpen(restoringDesktopWindow);
    }
    if (tabName === 'grupo-operativo' && typeof window.iniciarGrupoOperativo === 'function') {
        window.iniciarGrupoOperativo();
    }
};

window.cargarHistorialTab = function() { 
    if ((currentJob === 'ambulance' || currentJob === 'operador112')
        && !(window.mdtAppManagerHasAccess && window.mdtAppManagerHasAccess('historial'))) return;
    if (typeof window.mdtAppManagerCanOpen === 'function' && !window.mdtAppManagerCanOpen('historial')) return;
    window.changeTab('historial'); fetch(`https://${GetParentResourceName()}/pedirHistorial`, { method: 'POST', body: JSON.stringify({}) }); };
window.abandonarUnidad = function() {
    void 0;
    
    let miNombre = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Desconocido";

    fetch(`https://${GetParentResourceName()}/setUnit`, { 
        method: 'POST', 
        body: JSON.stringify({ 
            callsign: "", 
            nombre: miNombre, 
            job: currentJob, 
            rango: agenteRangoLabel 
        }) 
    }).then(() => {
        void 0;
    }).catch(e => {
        void 0;
    }); 
};
window.unitManagerCategoryForCallsign = function(job, callsign) {
    const target = String(callsign || '').trim().toUpperCase();
    const categories = CALLSIGNS[String(job || '')] || [];
    const match = categories.find(category => Array.isArray(category.list)
        && category.list.some(item => String(item || '').trim().toUpperCase() === target));
    return match ? String(match.cat || '').trim() : '';
};
window.medicalServiceLoginForChannel = function(job, category, callsign) {
    if (String(job || '').trim().toLowerCase() !== 'ambulance') return '';
    const normalizedCategory = String(category || '').trim().toUpperCase();
    const channel = String(callsign || '').trim().toUpperCase();
    if (channel === 'CENTRAL/CISEM' || channel === 'CENTRO COORDINADOR') return '';
    if (normalizedCategory === 'SUMMA 112'
        && channel !== 'ESPERANDO ASIG. SUMMA'
    ) return 'SUMMA';
    if ((normalizedCategory === 'SAMUR-PC' || normalizedCategory === 'SAMUR')
        && channel !== 'ESPERANDO ASIG. SAMUR') return 'SAMUR';
    return '';
};
window.isTabletOnlySummaChannel = function(job, category, callsign) {
    return window.medicalServiceLoginForChannel(job, category, callsign) === 'SUMMA';
};
window.unirseUnidad = function(callsign) {
    void 0;
    const category = window.unitManagerCategoryForCallsign(currentJob, callsign);
    const restrictedService = window.medicalServiceLoginForChannel(currentJob, category, callsign);
    if (restrictedService) {
        if (typeof window.mostrarNotificacion === 'function') {
            const message = restrictedService === 'SAMUR'
                ? 'Este recurso solo admite acceso desde el login de servicio SAMUR.'
                : 'Este recurso solo admite acceso desde el login de la tablet SUMMA.';
            window.mostrarNotificacion(message, 'error');
        }
        return;
    }
    
    let miNombre = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Desconocido";
    
    fetch(`https://${GetParentResourceName()}/setUnit`, { 
        method: 'POST', 
        body: JSON.stringify({ 
            callsign: callsign, 
            nombre: miNombre, 
            job: currentJob, 
            rango: agenteRangoLabel,
            category: category
        }) 
    }).then(() => {
        void 0;
    }).catch(e => {
        void 0;
    }); 
};

// ====================================================
// MOTOR DE ARRASTRE CUSTOMIZADO (BYPASS FIVEM)
// ====================================================
window.customDrag = { active: false, src: null, clone: null, offsetX: 0, offsetY: 0 };

// Solo creamos los "escuchadores" del ratón una vez
if (!window.dragListenersCreados) {
    window.addEventListener('mousemove', function(e) {
        if (window.customDrag.active && window.customDrag.clone) {
            // El clon persigue al ratón
            window.customDrag.clone.style.left = (e.clientX - window.customDrag.offsetX) + 'px';
            window.customDrag.clone.style.top = (e.clientY - window.customDrag.offsetY) + 'px';
        }
    });

    window.addEventListener('mouseup', function(e) {
        if (window.customDrag.active) {
            let src = window.customDrag.src;
            
            // Destruimos el clon flotante
            if (window.customDrag.clone) window.customDrag.clone.remove();
            
            window.customDrag.active = false;
            window.customDrag.clone = null;

            // Detectamos qué hay debajo del ratón al soltar
            let dropTarget = document.elementFromPoint(e.clientX, e.clientY);
            if (dropTarget) {
                // Buscamos si hemos soltado encima de una caja de patrulla (clase 'zona-patrulla')
                let patrolBox = dropTarget.closest('.zona-patrulla');
                if (patrolBox) {
                    let nuevoCallsign = patrolBox.getAttribute('data-callsign');
                    if (nuevoCallsign) {
                        const category = window.unitManagerCategoryForCallsign(currentJob, nuevoCallsign);
                        const restrictedService = window.medicalServiceLoginForChannel(currentJob, category, nuevoCallsign);
                        if (restrictedService) {
                            if (typeof window.mostrarNotificacion === 'function') {
                                const message = restrictedService === 'SAMUR'
                                    ? 'Los recursos SAMUR se asignan desde el login de servicio.'
                                    : 'Los recursos SUMMA se asignan desde el login de la tablet.';
                                window.mostrarNotificacion(message, 'error');
                            }
                            return;
                        }
                        // Enviamos la orden al servidor LUA
                        fetch(`https://${GetParentResourceName()}/moverFichaUnidad`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ src: parseInt(src), callsign: nuevoCallsign })
                        }).catch(err => void 0);
                    }
                }
            }
        }
    });
    window.dragListenersCreados = true;
}

window.empezarArrastreCustom = function(e, src) {
    if (e.button !== 0) return; // Solo clic izquierdo
    
    let target = e.currentTarget;
    let rect = target.getBoundingClientRect();
    
    window.customDrag.active = true;
    window.customDrag.src = src;
    
    // Calculamos dónde has hecho clic exactamente para que el clon no pegue saltos
    window.customDrag.offsetX = e.clientX - rect.left;
    window.customDrag.offsetY = e.clientY - rect.top;
    
    // Creamos el clon visual
    let clone = target.cloneNode(true);
    clone.style.position = 'fixed';
    clone.style.left = rect.left + 'px';
    clone.style.top = rect.top + 'px';
    clone.style.width = rect.width + 'px';
    clone.style.zIndex = '999999';
    clone.style.pointerEvents = 'none'; // ¡CLAVE! Hace que el ratón atraviese el clon para leer lo que hay debajo
    clone.style.opacity = '0.9';
    clone.style.boxShadow = '0 20px 40px rgba(0,0,0,0.8)';
    clone.style.transform = 'scale(1.05) rotate(-2deg)'; // Le da un efecto chulo al agarrarlo
    
    document.body.appendChild(clone);
    window.customDrag.clone = clone;
};

// ====================================================
// GENERADOR VISUAL DEL GESTOR
// ====================================================
window.renderUnitManager = function() {
    let container = document.getElementById('unidades-container');
    if (!container) return;
    if (!window.unitChannelsRequested && typeof GetParentResourceName !== 'undefined') {
        window.unitChannelsRequested = true;
        fetch(`https://${GetParentResourceName()}/getUnitChannels`, {
            method: 'POST',
            body: JSON.stringify({})
        }).catch(() => {});
    }
    
    let listsToShow = [];
    if (currentJob === 'operador112') { listsToShow = CALLSIGNS['operador112']; } 
    else { listsToShow = CALLSIGNS[currentJob] || []; }
    
    // PERMISO: Rango 2+ u operador (¡Vuelvo a activarlo para ti!)
    let canDrag = (Number(agenteRango) >= 2 || currentJob === 'operador112');
    let canManageChannels = window.canManageUnitChannels && window.canManageUnitChannels();
    if (!canManageChannels) window.unitChannelsEditMode = false;
    let editMode = canManageChannels && window.unitChannelsEditMode;
    let managerJob = currentJob;
    
    let html = '';
    if (canManageChannels) {
        html += `
            <div class="flex justify-end mb-4">
                <button onclick="window.toggleUnitChannelsEditMode()" class="${editMode ? 'bg-emerald-500 text-white border-emerald-300' : 'bg-white/10 text-slate-200 border-white/20'} hover:bg-emerald-500 hover:text-white border px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-colors">
                    <i class="fa-solid fa-pen-to-square mr-2"></i>${editMode ? 'Modo edicion activo' : 'Modo edicion'}
                </button>
            </div>
        `;
    }
    let gridCols = listsToShow.length > 1 ? 'grid-cols-2' : 'grid-cols-1';
    html += `<div class="grid ${gridCols} gap-10">`;

    listsToShow.forEach((category, catIndex) => {
        const safeCat = window.unitManagerEsc ? window.unitManagerEsc(category.cat) : category.cat;
        const addButton = editMode ? `<button onclick="window.addUnitChannel('${managerJob}', ${catIndex})" title="Anadir canal" class="ml-auto bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-white border border-emerald-400/40 w-8 h-8 rounded-lg text-xs transition-colors"><i class="fa-solid fa-plus"></i></button>` : '';
        html += `<div class="bg-black/30 border border-white/5 rounded-[2rem] p-6 relative shadow-lg"><h3 class="text-xl font-black text-white uppercase tracking-widest mb-6 border-b border-theme/30 pb-3 flex items-center gap-3"><i class="fa-solid fa-walkie-talkie text-theme"></i> <span>${safeCat}</span>${addButton}</h3><div class="grid grid-cols-2 gap-3">`;
        
        category.list.forEach((callsign, channelIndex) => {
            const safeCallsign = window.unitManagerEsc ? window.unitManagerEsc(callsign) : callsign;
            const callsignAttr = String(callsign).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            let ocupantes = [];
            if (Array.isArray(activeUnitsDB)) {
                ocupantes = activeUnitsDB.filter(u => u.callsign === callsign);
            } else {
                for (let id in activeUnitsDB) {
                    if (activeUnitsDB[id].callsign === callsign) {
                        let temp = activeUnitsDB[id];
                        temp.src = id; 
                        ocupantes.push(temp);
                    }
                }
            }

            let isOccupied = ocupantes.length > 0;
            let amIHere = myCurrentUnit === callsign;
            let restrictedService = window.medicalServiceLoginForChannel(managerJob, category.cat, callsign);
            let bgClass = isOccupied ? "bg-theme/10 border-theme/50" : "bg-black/50 border-white/5";
            if (amIHere) bgClass = "bg-emerald-500/20 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]";
            let textNameClass = isOccupied ? "text-white" : "text-slate-400";
            
            let ocupantesHTML = '';
            if (isOccupied) {
                ocupantesHTML = ocupantes.map(op => {
                    // Si tiene permiso, le metemos el mousedown de nuestro motor custom
                    let dragAction = canDrag ? `onmousedown="window.empezarArrastreCustom(event, '${op.src}')"` : "";
                    let cursorClass = canDrag ? "cursor-grab active:cursor-grabbing hover:bg-white/10" : "";

                    return `<p ${dragAction} class="text-theme text-[10px] font-bold leading-tight break-words uppercase mt-1 mb-0.5 rounded px-2 py-1 transition-all relative z-20 select-none ${cursorClass}"><i class="fa-solid fa-user-shield mr-1"></i> ${op.rango} - ${op.nombre}</p>`;
                }).join('');
            } else {
                ocupantesHTML = `<p class="text-[10px] text-slate-600 italic mt-1 select-none">Libre</p>`;
            }
            
            let btnHTML = '';
            if (!editMode && restrictedService) {
                const accessLabel = restrictedService === 'SAMUR' ? 'LOGIN SAMUR' : 'TABLET';
                const accessTitle = restrictedService === 'SAMUR'
                    ? 'Acceso exclusivo mediante login de servicio SAMUR'
                    : 'Acceso exclusivo mediante login de tablet SUMMA';
                btnHTML = `<span title="${accessTitle}" class="bg-slate-800 text-slate-400 border border-white/10 text-[9px] font-black px-3 py-1 rounded uppercase tracking-widest ml-auto shrink-0 relative z-30"><i class="fa-solid fa-lock mr-1"></i>${accessLabel}</span>`;
            }
            else if (!editMode && amIHere) btnHTML = `<button onclick="window.abandonarUnidad()" class="bg-red-500 hover:bg-red-400 text-white text-[9px] font-black px-3 py-1 rounded transition-colors shadow-lg active:scale-95 uppercase tracking-widest ml-auto shrink-0 relative z-30">SALIR</button>`;
            else if (!editMode) btnHTML = `<button onclick="window.unirseUnidad('${callsignAttr}')" class="bg-white/10 hover:bg-theme text-white text-[9px] font-black px-3 py-1 rounded transition-colors active:scale-95 uppercase tracking-widest ml-auto shrink-0 relative z-30">ENTRAR</button>`;
            const canMoveUp = channelIndex > 0 || catIndex > 0;
            const canMoveDown = channelIndex < category.list.length - 1 || catIndex < listsToShow.length - 1;
            const manageButtons = editMode ? `
                <button ${canMoveUp ? '' : 'disabled'} onclick="window.moveUnitChannel('${managerJob}', ${catIndex}, ${channelIndex}, -1)" title="Mover antes" class="bg-white/10 hover:bg-white/20 text-slate-200 border border-white/20 w-7 h-7 rounded-md text-[10px] transition-colors shrink-0 relative z-30 disabled:opacity-25 disabled:cursor-not-allowed"><i class="fa-solid fa-arrow-up"></i></button>
                <button ${canMoveDown ? '' : 'disabled'} onclick="window.moveUnitChannel('${managerJob}', ${catIndex}, ${channelIndex}, 1)" title="Mover despues" class="bg-white/10 hover:bg-white/20 text-slate-200 border border-white/20 w-7 h-7 rounded-md text-[10px] transition-colors shrink-0 relative z-30 disabled:opacity-25 disabled:cursor-not-allowed"><i class="fa-solid fa-arrow-down"></i></button>
                <button onclick="window.editUnitChannel('${managerJob}', ${catIndex}, ${channelIndex})" title="Editar canal" class="bg-blue-500/20 hover:bg-blue-500 text-blue-200 hover:text-white border border-blue-400/30 w-7 h-7 rounded-md text-[10px] transition-colors shrink-0 relative z-30"><i class="fa-solid fa-pen"></i></button>
                <button onclick="window.deleteUnitChannel('${managerJob}', ${catIndex}, ${channelIndex})" title="Eliminar canal" class="bg-red-500/20 hover:bg-red-500 text-red-200 hover:text-white border border-red-400/30 w-7 h-7 rounded-md text-[10px] transition-colors shrink-0 relative z-30"><i class="fa-solid fa-trash"></i></button>
            ` : '';
            
            // LA MAGIA: Le ponemos la clase 'zona-patrulla' y el data-callsign para que nuestro motor detecte dónde soltamos
            html += `<div class="zona-patrulla flex flex-col p-3 rounded-xl border ${bgClass} transition-colors relative" data-callsign="${safeCallsign}">
                        <div class="flex justify-between items-start mb-2 border-b border-white/5 pb-2">
                            <span class="font-black text-sm ${textNameClass} tracking-tighter mr-2 select-none pointer-events-none">${safeCallsign}</span>
                            ${manageButtons}
                            ${btnHTML}
                        </div>
                        ${ocupantesHTML}
                     </div>`;
        });
        html += `</div></div>`;
    });
    html += `</div>`;
    container.innerHTML = html;
};


// ====================================================
window.enviarServicioBomberos = function() {
    let agente = document.getElementById('srv-bomb-agente').value || "Desconocido";
    let vehiculos = document.getElementById('srv-bomb-vehiculos').value || "N/A";
    let siniestro = document.getElementById('srv-bomb-siniestro').value || "Desconocido";
    let ubi = document.getElementById('srv-bomb-ubi').value || "N/A";
    let resumenText = document.getElementById('srv-bomb-resumen').value || "Sin resumen";
    let materiales = document.getElementById('srv-bomb-materiales').value || "Ninguno";
    let danos = document.getElementById('srv-bomb-danos').value || "Ninguno";

    let d = new Date();
    let horarioFormat = d.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }) + " " + d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    
    let incidenciasFormateadas = `Siniestro: ${siniestro} | Ubi: ${ubi} | Medios: ${vehiculos}`;
    let resumenFormateado = `INTERVENCIÓN:\n${resumenText}\n\nMATERIALES:\n${materiales}\n\nDAÑOS Y VÍCTIMAS:\n${danos}`;

    const data = { 
        agente: agente, 
        horario: horarioFormat, 
        incidencias: incidenciasFormateadas, 
        resumen: resumenFormateado, 
        agencia: currentJob,
        is_bomberos: true,
        vehiculos: vehiculos,
        siniestro: siniestro,
        ubicacion: ubi,
        resumen_real: resumenText,
        materiales: materiales,
        danos: danos
    };

    const boton = document.getElementById('btn-enviar-servicio-bomberos');
    fetch(`https://${GetParentResourceName()}/guardarServicio`, { method: 'POST', body: JSON.stringify(data) });
    
    document.getElementById('srv-bomb-vehiculos').value = "";
    document.getElementById('srv-bomb-ubi').value = "";
    document.getElementById('srv-bomb-resumen').value = "";
    document.getElementById('srv-bomb-materiales').value = "";
    document.getElementById('srv-bomb-danos').value = "";
    
    let original = boton.innerText; 
    boton.innerText = "¡REGISTRADO EN SISTEMA!"; 
    boton.classList.replace("bg-slate-900", "bg-green-600");
    setTimeout(() => { boton.innerText = original; boton.classList.replace("bg-green-600", "bg-slate-900"); window.changeTab('home'); }, 2000);
};

window.enviarServicio112 = function() {
    let agente = document.getElementById('srv-112-agente').value || "Desconocido";
    let horario = document.getElementById('srv-112-horario').value || "Sin especificar";
    let puesto = document.getElementById('srv-112-puesto').value || "Sala de Operaciones";
    let incidencias = document.getElementById('srv-112-incidencias').value || "Ninguna";
    let resumenText = document.getElementById('srv-112-resumen').value || "Sin resumen";

    let resumenFormateado = `PUESTO ASIGNADO: ${puesto}\n\nRESUMEN DE GUARDIA:\n${resumenText}`;

    const data = { 
        agente: agente, 
        horario: horario, 
        incidencias: incidencias, 
        resumen: resumenFormateado, 
        agencia: currentJob 
    };

    const boton = document.getElementById('btn-enviar-servicio-112'); 
    
    fetch(`https://${GetParentResourceName()}/guardarServicio`, { method: 'POST', body: JSON.stringify(data) });
    
    document.getElementById('srv-112-horario').value = ""; 
    document.getElementById('srv-112-puesto').value = ""; 
    document.getElementById('srv-112-incidencias').value = ""; 
    document.getElementById('srv-112-resumen').value = "";
    
    let original = boton.innerText; 
    boton.innerText = "¡REGISTRADO EN SISTEMA!"; 
    boton.classList.replace("bg-slate-800", "bg-emerald-600");
    setTimeout(() => { 
        boton.innerText = original; 
        boton.classList.replace("bg-emerald-600", "bg-slate-800"); 
        window.changeTab('home'); 
    }, 2000);
};

window.pintarHistorial = function(datos) {
    const contenedor = document.getElementById('historial-list');
    if (!contenedor) return;
    
    contenedor.innerHTML = ''; 
    
    if (!datos || datos.length === 0) { 
        contenedor.innerHTML = '<div class="text-center col-span-2 text-slate-500 py-16 bg-black/20 rounded-[2rem] border border-white/5"><i class="fa-solid fa-folder-open text-4xl mb-4 opacity-50"></i><br>No hay registros.</div>'; 
        return; 
    }

    datos.forEach(parte => {
        let fechaLimpia = "Fecha desconocida";
        try { 
            if (parte.fecha) { 
                let f = new Date(parte.fecha); 
                if (!isNaN(f.getTime())) fechaLimpia = f.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }) + " " + f.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'}); 
            } 
        } catch(e){}

        let btnBorrar = (Number(agenteRango) >= 5) ? `
            <button onclick="window.solicitarBorrado('${parte.id}', 'servicio', event)" class="absolute bottom-4 right-4 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white w-10 h-10 rounded-xl flex items-center justify-center transition-all z-30 border border-red-500/30">
                <i class="fa-solid fa-trash-can"></i>
            </button>` : '';

        let html = `
            <div onclick="window.leerParte('${parte.id}')" class="bg-black/30 border border-white/5 p-6 rounded-[2rem] hover:bg-theme/10 hover:border-theme/40 transition-all duration-300 group relative overflow-hidden cursor-pointer shadow-lg transform hover:-translate-y-1">
                <div class="absolute top-0 right-0 bg-theme/20 text-theme text-[10px] font-black tracking-widest px-4 py-2 rounded-bl-2xl">REF #${parte.id}</div>
                ${btnBorrar}
                <div class="flex items-center gap-4 mb-4">
                    <div class="w-12 h-12 rounded-xl bg-theme/20 flex items-center justify-center text-theme text-xl"><i class="fa-solid fa-user-shield"></i></div>
                    <div>
                        <h4 class="font-black text-xl text-white group-hover:text-theme transition-colors">${parte.agente}</h4>
                        <p class="text-[11px] font-bold tracking-widest text-slate-500 uppercase">${fechaLimpia}</p>
                    </div>
                </div>
                <div class="bg-black/40 p-4 rounded-xl border border-white/5 mb-2 w-5/6">
                    <p class="text-[10px] font-black text-theme uppercase tracking-widest mb-1">Resumen de Turno</p>
                    <p class="text-sm font-medium text-slate-300 italic line-clamp-2">${parte.incidencias || 'Sin incidencias'}</p>
                </div>
            </div>`;
        contenedor.insertAdjacentHTML('beforeend', html);
    });
};

window.leerParte = function(id) {
    // Buscamos el informe comparando IDs como Texto para evitar errores de tipo
    let parte = historialLocal.find(p => String(p.id) === String(id)); 
    if (!parte) {
        void 0;
        return;
    }

    window.servicioActualId = id; // Guardamos el ID por si se quiere borrar

    // Rellenamos el documento visual
    document.getElementById('doc-membrete').innerText = JOB_CONFIG[currentJob] ? JOB_CONFIG[currentJob].docHeader : 'MINISTERIO DEL INTERIOR';
    document.getElementById('doc-id').innerText = "#" + parte.id;
    document.getElementById('doc-agente').innerText = parte.agente || "Desconocido";
    
    // Datos nuevos (TIP y Rango)
    if(document.getElementById('doc-tip')) document.getElementById('doc-tip').innerText = parte.agente_tip || "N/A";
    if(document.getElementById('doc-rango')) document.getElementById('doc-rango').innerText = parte.agente_rango || "N/A";

    document.getElementById('doc-horario').innerText = parte.horario || "N/A";
    document.getElementById('doc-incidencias').innerText = parte.incidencias || "Ninguna";
    document.getElementById('doc-resumen').innerText = parte.resumen || "Sin minuta detallada";
    document.getElementById('doc-firma').innerText = parte.agente || "";

    let fechaLimpia = "Desconocida";
    try { 
        if (parte.fecha) { 
            let f = new Date(parte.fecha); 
            if (!isNaN(f.getTime())) fechaLimpia = f.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }) + " " + f.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'}); 
        } 
    } catch(e){}
    document.getElementById('doc-fecha').innerText = fechaLimpia;

    // Mostramos el modal
    document.getElementById('modal-lectura').classList.remove('hidden');
};
window.filtrarHistorial = function() { let buscadorNombre = document.getElementById('buscador-nombre').value.toLowerCase(); let fechaBuscada = document.getElementById('buscador-fecha').value; let resultados = historialLocal.filter(parte => { let coincideNombre = parte.agente.toLowerCase().includes(buscadorNombre); let coincideFecha = true; if (fechaBuscada && parte.fecha) { let f = new Date(parte.fecha); if (!isNaN(f.getTime())) { let m = String(f.getMonth() + 1).padStart(2, '0'); let d = String(f.getDate()).padStart(2, '0'); coincideFecha = (`${f.getFullYear()}-${m}-${d}` === fechaBuscada); } } return coincideNombre && coincideFecha; }); window.pintarHistorial(resultados); };
window.cerrarModal = function() { let mod = document.getElementById('modal-lectura'); if(mod) mod.classList.add('hidden'); };


// 2. LEER (Ahora inyecta el TIP y Rango en el documento)
window.verServicioDetalle = function(id) {
    try {
        let srv = historialServicios.find(s => String(s.id) === String(id));
        if (!srv) return;

        window.servicioActualId = id; // Memoria para el borrado

        // Inyectamos textos (Si la base de datos lo llama 'tip' o 'agente_tip', lo pillará igual)
        document.getElementById('doc-id').innerText = "#" + srv.id;
        document.getElementById('doc-agente').innerText = srv.agente || "Desconocido";
        document.getElementById('doc-tip').innerText = srv.agente_tip || srv.tip || "No registrado";
        document.getElementById('doc-rango').innerText = srv.agente_rango || srv.rango || "No registrado";
        document.getElementById('doc-fecha').innerText = srv.fecha || "Sin fecha";
        document.getElementById('doc-horario').innerText = srv.horario || "Sin turno especificado";
        document.getElementById('doc-incidencias').innerText = srv.incidencias || "Ninguna destacada";
        document.getElementById('doc-resumen').innerText = srv.resumen || "Sin minuta";
        document.getElementById('doc-firma').innerText = srv.agente || "Firma ilegible";

        let btnDelete = document.getElementById('btn-delete-servicio');
        if(btnDelete) btnDelete.classList.remove('hidden');

        let modalSrv = document.getElementById('modal-lectura');
        if(modalSrv) modalSrv.classList.remove('hidden');
    } catch(err) {
        void 0;
    }
};
window.borrarServicioActual = function() {
    if(!window.servicioActualId) return;

    window.targetDeleteId = window.servicioActualId;
    window.targetDeleteType = 'servicio';

    let title = document.getElementById('confirm-title');
    let desc = document.getElementById('confirm-desc');
    
    if(title) title.innerText = "ELIMINAR PARTE";
    if(desc) desc.innerHTML = `¿Estás seguro de eliminar el parte de servicio <b>#${window.targetDeleteId}</b>?`;

    let confirmModal = document.getElementById('modal-confirmacion');
    if(confirmModal) confirmModal.classList.remove('hidden');
};

window.closeMDT = function() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    if (typeof GetParentResourceName !== 'undefined') {
        fetch(`https://${GetParentResourceName()}/desbloquearTeclado`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    }
    if (typeof window.cerrarModalesLectura === 'function') window.cerrarModalesLectura();
    if (typeof window.cerrarConfirmacion === 'function') window.cerrarConfirmacion();
    if (typeof window.cerrarEdicionAviso === 'function') window.cerrarEdicionAviso();
    if (typeof window.cerrarOverlaysBloqueantes === 'function') window.cerrarOverlaysBloqueantes();
    if (typeof GetParentResourceName === 'undefined') return;
    fetch(`https://${GetParentResourceName()}/close`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
};

document.onkeydown = function(evt) { 
    evt = evt || window.event; 

    // COLGAR CON LA TECLA "X"
    if (evt.keyCode == 88 || evt.key === 'x' || evt.key === 'X') {
        let cartelLlamada = document.getElementById('civil-incoming-call');
        if (cartelLlamada && !cartelLlamada.classList.contains('hidden')) {
            // ¡AHORA SÍ ENVIAMOS LA ID CORRECTA AL SERVIDOR!
            fetch(`https://${GetParentResourceName()}/ciudadanoCuelga`, { method: 'POST', body: JSON.stringify({ id: idLlamadaActiva }) });
            return; 
        }
    }

    // TECLA ESCAPE
    if (evt.keyCode == 27) { 
        let cartelLlamada = document.getElementById('civil-incoming-call');
        if (cartelLlamada && !cartelLlamada.classList.contains('hidden')) {
            fetch(`https://${GetParentResourceName()}/ciudadanoCuelga`, { method: 'POST', body: JSON.stringify({ id: idLlamadaActiva }) });
            return;
        }
    }

    // ===================================================
    // TECLA ESCAPE (CERRAR MENÚS)
    // ===================================================
    if (evt.keyCode == 27) { 
        let m1 = document.getElementById('modal-lectura'); 
        let m3 = document.getElementById('modal-confirmacion'); 
        let m4 = document.getElementById('modal-editar-aviso'); 
        let m5 = document.getElementById('panel-civil'); 
        let m6 = document.getElementById('panel-mini-tas');
        let cartelLlamada = document.getElementById('civil-incoming-call');
        let civilGeneratedConfirmation = document.getElementById('civil-generated-confirmation');

        // Si le da a ESC mientras llama, también colgamos por seguridad
        if (cartelLlamada && !cartelLlamada.classList.contains('hidden')) {
            fetch(`https://${GetParentResourceName()}/ciudadanoCuelga`, { method: 'POST', body: JSON.stringify({}) });
            return;
        }

        if (civilGeneratedConfirmation && !civilGeneratedConfirmation.classList.contains('hidden') && typeof window.continuarAvisoCivilPacientes === 'function') {
            window.continuarAvisoCivilPacientes();
            return;
        }
        if (m5 && !m5.classList.contains('hidden') && typeof window.cerrarPanelCivil === 'function') { window.cerrarPanelCivil(); return; }
        if (m6 && !m6.classList.contains('hidden') && typeof window.cerrarMiniTas === 'function') { window.cerrarMiniTas(); return; }
        if (m4 && !m4.classList.contains('hidden') && typeof window.cerrarEdicionAviso === 'function') { window.cerrarEdicionAviso(); return; }
        if (m3 && !m3.classList.contains('hidden')) { window.cerrarConfirmacion(); return; }
        if (m1 && !m1.classList.contains('hidden')) { window.cerrarModal(); return; }
        if (currentActiveTab === 'madridsucede' && typeof window.madridSucedeEscape === 'function') { window.madridSucedeEscape(); return; }
        if (currentActiveTab === 'ste-samur' && typeof window.steSamurClose === 'function') { window.steSamurClose(); return; } 
        
        window.closeMDT(); 
    } 
};

window.buscarSugerencias = function(texto) {
    let div = document.getElementById('lista-sugerencias');
    if(!div) return;
    if(!texto || texto.length < 2) { div.classList.add('hidden'); return; }
    let filtradas = callesSincronizadas.filter(c => c.nombre.toLowerCase().includes(texto.toLowerCase())).slice(0, 5);
    if(filtradas.length === 0) { div.classList.add('hidden'); return; }
    div.innerHTML = filtradas.map(c => `<div class="p-2 hover:bg-slate-100 cursor-pointer border-b border-slate-200 last:border-0" onclick="document.getElementById('gest-calle').value='${c.nombre}'; document.getElementById('lista-sugerencias').classList.add('hidden');">${c.nombre}</div>`).join('');
    div.classList.remove('hidden');
};

document.addEventListener('click', function(e) { let div = document.getElementById('lista-sugerencias'); if(div && e.target.id !== 'gest-calle') { div.classList.add('hidden'); } });

// ==============================================
// LÓGICA CECOP (BOMBEROS)
// ==============================================

window.updateAvisoDB = function(aviso, nData) {
    aviso.notas = JSON.stringify(nData);
    let agsRaw = [];
    if (Array.isArray(aviso.agencias)) {
        agsRaw = aviso.agencias;
    } else if (typeof aviso.agencias === 'string') {
        try { agsRaw = JSON.parse(aviso.agencias); } 
        catch(e) { agsRaw = aviso.agencias.split(',').map(s => s.trim()); }
    }

    let agsLimpias = [];
    agsRaw.forEach(item => {
        if (typeof item === 'string' && item.includes(',')) {
            let separadas = item.split(',').map(s => s.trim()).filter(s => s !== "");
            agsLimpias.push(...separadas);
        } else if (item && item.toString().trim() !== "") {
            agsLimpias.push(item);
        }
    });

    if (agsLimpias.length === 0) agsLimpias = ["BOMBEROS C.M"];

    let payload = {
        id: aviso.id,
        tipo: aviso.tipo || "Desconocido",
        ubicacion: aviso.ubicacion || "Desconocida",
        agencias: agsLimpias,
        notas: aviso.notas
    };

    aviso.agencias = agsLimpias; 

    fetch(`https://${GetParentResourceName()}/actualizarRegistro112`, { method: 'POST', body: JSON.stringify(payload) });
    
    let idx = avisosTASLocal.findIndex(a => a.id === aviso.id);
    if(idx !== -1) avisosTASLocal[idx] = aviso;
    
    let idx2 = registro112Local.findIndex(a => a.id === aviso.id);
    if(idx2 !== -1) registro112Local[idx2] = aviso;

    if (typeof window.refrescarVistaDetalleTAS === 'function') window.refrescarVistaDetalleTAS(aviso.id);
};

window.renderListaCECOP = function() {
    let tbody = document.getElementById('cecop-incidentes-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    let avisosBomberos = avisosTASLocal.filter(a => {
        let nData = window.parseNotas(a.notas) || {};
        
        // SI ESTÁ ARCHIVADO O GLOBALMENTE FINALIZADO -> ¡SE OCULTA SOLO DEL CECOP!
        if (nData.archivado_cecop || nData.estado_global === "Finalizado") return false;

        if(!a.agencias) return false;
        let ags = Array.isArray(a.agencias) ? a.agencias : [];
        if(typeof a.agencias === 'string') { try { ags = JSON.parse(a.agencias); } catch(e){} }
        if(!ags.some(ag => ag.toUpperCase().includes("BOMBERO"))) return false;
        
        return true;
    });

    if (avisosBomberos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center italic text-slate-500 p-2">Sin incidentes en curso.</td></tr>';
        return;
    }

    // ¡EL NUEVO ORDENAMIENTO!
    avisosBomberos.sort((a, b) => {
        let idA = parseInt(String(a.id).split('-').pop() || a.id);
        let idB = parseInt(String(b.id).split('-').pop() || b.id);
        return idB - idA;
    });

    avisosBomberos.forEach(aviso => {
        let nData = window.parseNotas(aviso.notas);
        let miAgencia = "BOMBEROS C.M";
        let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
        if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
        if(ags.includes("BOMBEROS AYTO")) miAgencia = "BOMBEROS AYTO";

        let stObj = nData.states[miAgencia] || { estado: "Pendiente de asignacion de recurso" };
        let colorSt = "bg-white text-black";
        if(stObj.estado.includes("Pendiente")) colorSt = "bg-red-200 text-red-800 font-bold border border-red-400";
        if(stObj.estado.includes("Asignado") || stObj.estado.includes("Envío")) colorSt = "bg-yellow-200 text-yellow-800 font-bold border border-yellow-400";
        if(stObj.estado.includes("Intervención") || stObj.estado.includes("Lugar")) colorSt = "bg-green-200 text-green-800 font-bold border border-green-400";

        let isSel = (String(window.incidenteSeleccionadoBomberos) === String(aviso.id));
        let bgFila = isSel ? "bg-blue-100 border-l-4 border-blue-600" : "hover:bg-slate-50 border-b border-slate-300";

        let horaRaw = nData.hora || aviso.hora || aviso.fecha || "--:--";
        let horaSola = window.mdtHHMM ? window.mdtHHMM(horaRaw) : (typeof horaRaw === 'string' && horaRaw.split(" ").length > 1 ? horaRaw.split(" ")[1].slice(0, 5) : String(horaRaw).slice(0, 5));

        let tr = `
            <tr onclick="window.seleccionarIncidenteCECOP('${aviso.id}')" class="${bgFila} cursor-pointer transition-colors">
                <td class="p-1 border-r border-slate-400 text-center font-bold text-red-700 text-[10px]">${aviso.id}</td>
                <td class="p-1 border-r border-slate-400 text-center text-[9px]"><div class="${colorSt} px-1 rounded-sm truncate uppercase">${stObj.estado}</div></td>
                <td class="p-1 border-r border-slate-400 font-bold truncate max-w-[150px]">${aviso.tipo}</td>
                <td class="p-1 border-r border-slate-400 truncate max-w-[180px]">${aviso.ubicacion}</td>
                <td class="p-1 text-center font-mono">${horaSola}</td>
            </tr>`;
        tbody.insertAdjacentHTML('beforeend', tr);
    });
};

window.seleccionarIncidenteCECOP = function(id) {
    window.incidenteSeleccionadoBomberos = id;
    window.renderListaCECOP();
    
    let aviso = avisosTASLocal.find(a => a.id === id) || registro112Local.find(a => a.id === id);
    let logCont = document.getElementById('cecop-log');
    if(!aviso || !logCont) return;

    let nData = window.parseNotas(aviso.notas);
    window.renderUnidadesAsignadasCECOP(aviso);
    window.renderTablaClavesCECOP(aviso);
    
    let html = `<div class="font-bold border-b border-slate-300 pb-1 mb-2 text-blue-900 text-xs">BITÁCORA DEL INCIDENTE #${id}</div>`;
    if(nData.comentarios_op) { html += `<div class="mb-2 p-1 bg-yellow-100 border border-yellow-300 rounded text-yellow-800"><span class="font-bold">OPERADOR 112:</span> ${nData.comentarios_op}</div>`; }

    if(nData.log && nData.log.length > 0) {
        nData.log.forEach(l => { html += `<div class="mb-1 pb-1 border-b border-dashed border-slate-200"><span class="font-bold text-slate-800">${l.author}</span> <span class="text-slate-400">(${l.time})</span><br><span class="text-slate-700">${l.text}</span></div>`; });
    } else {
        html += `<div class="italic text-slate-500">Sin bitácora registrada.</div>`;
    }

    logCont.innerHTML = html;
    logCont.scrollTop = logCont.scrollHeight;
};

window.renderUnidadesAsignadasCECOP = function(aviso) {
    let container = document.getElementById('cecop-unidades-asignadas');
    if(!container) return;
    if(!aviso) { container.innerHTML = '<div class="italic text-slate-500">Selecciona un incidente para gestionar unidades...</div>'; return; }

    let nData = window.parseNotas(aviso.notas);
    if(!nData.unidades_asignadas || nData.unidades_asignadas.length === 0) { container.innerHTML = '<div class="italic text-slate-500">No hay unidades asignadas.</div>'; return; }

    let html = '<div class="flex flex-col gap-1">';
    nData.unidades_asignadas.forEach(cs => {
        let ocupantesArr = [];
        for (let src in activeUnitsDB) { if (activeUnitsDB[src].callsign === cs) ocupantesArr.push(activeUnitsDB[src].nombre); }
        let ocupantesStr = ocupantesArr.length > 0 ? `<br><span class="text-[8px] font-normal italic opacity-80">${ocupantesArr.join(", ")}</span>` : "";

        html += `<div class="flex justify-between items-center bg-slate-100 border border-slate-300 p-1.5 rounded shadow-sm">
            <span class="font-bold text-blue-900 leading-tight"><i class="fa-solid fa-truck-fire mr-1 text-red-600"></i> ${cs} ${ocupantesStr}</span>
            <button onclick="window.quitarUnidadDeIncidente(${aviso.id}, '${cs}')" class="bg-red-500 text-white px-2 rounded hover:bg-red-600 text-[8px] font-bold py-1 shadow-sm transition-colors">QUITAR</button>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
};

window.renderTablaClavesCECOP = function(aviso) {
    let tbody = document.getElementById('cecop-claves-body');
    let selectUnidad = document.getElementById('cecop-select-clave-unidad');
    if (!tbody) return;
    
    if (!aviso) {
        tbody.innerHTML = '<tr><td colspan="7" class="italic text-slate-500 py-4">Selecciona un incidente...</td></tr>';
        if (selectUnidad) selectUnidad.innerHTML = '';
        return;
    }

    let nData = window.parseNotas(aviso.notas);
    tbody.innerHTML = '';
    
    if (selectUnidad) {
        let actualVal = selectUnidad.value;
        selectUnidad.innerHTML = '';
        
        if (!nData.unidades_asignadas || nData.unidades_asignadas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="italic text-slate-500 py-4">Sin unidades asignadas a este incidente.</td></tr>';
            return;
        }
        
        nData.unidades_asignadas.forEach(cs => {
            let opt = document.createElement('option');
            opt.value = cs; opt.innerText = cs;
            selectUnidad.appendChild(opt);
            
            let cvs = (nData.claves && nData.claves[cs]) ? nData.claves[cs] : { Alarma: "", C2: "", C3: "", C4: "", C5: "", C6: "" };
            
            let tr = `
            <tr class="border-b border-slate-200 hover:bg-slate-50">
                <td class="p-1.5 border-r border-slate-300 font-bold text-slate-700 bg-slate-100">${cs}</td>
                <td class="p-1.5 border-r border-slate-300 font-mono">${cvs.Alarma || '-'}</td>
                <td class="p-1.5 border-r border-slate-300 font-mono text-orange-600 font-bold">${cvs.C2 || '-'}</td>
                <td class="p-1.5 border-r border-slate-300 font-mono text-yellow-600 font-bold">${cvs.C3 || '-'}</td>
                <td class="p-1.5 border-r border-slate-300 font-mono text-green-600 font-bold">${cvs.C4 || '-'}</td>
                <td class="p-1.5 border-r border-slate-300 font-mono text-blue-600 font-bold">${cvs.C5 || '-'}</td>
                <td class="p-1.5 font-mono text-purple-600 font-bold">${cvs.C6 || '-'}</td>
            </tr>`;
            tbody.insertAdjacentHTML('beforeend', tr);
        });
        if(nData.unidades_asignadas.includes(actualVal)) selectUnidad.value = actualVal;
    }
};

window.asignarUnidadAIncidente = function() {
    if(!window.incidenteSeleccionadoBomberos) { window.mostrarNotificacion("Selecciona un incidente primero.", "error"); return; }
    let sel = document.getElementById('cecop-select-camion');
    if(!sel) return;
    let callsign = sel.value.trim();
    if(!callsign || callsign === "" || callsign === "NO HAY UNIDADES ACTIVAS") { window.mostrarNotificacion("Selecciona un indicativo válido.", "error"); return; }

    let aviso = avisosTASLocal.find(a => String(a.id) === String(window.incidenteSeleccionadoBomberos));
    if(!aviso) return;

    let nData = { unidades_asignadas: [], claves: {}, log: [], states: {} };
    try { let parsed = JSON.parse(aviso.notas); if(parsed) nData = parsed; } catch(e) {}
    
    if(!nData.unidades_asignadas) nData.unidades_asignadas = [];
    if(!nData.claves) nData.claves = {};
    if(!nData.log) nData.log = [];

    if(!nData.unidades_asignadas.includes(callsign)) {
        nData.unidades_asignadas.push(callsign);
        
        let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
        nData.claves[callsign] = { Alarma: timeStr, C2: "", C3: "", C4: "", C5: "", C6: "" };
        
        let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "CECOP";
        nData.log.push({ time: timeStr, author: nombreAgente + " (CECOP)", text: "Unidad " + callsign + " movilizada." });

        aviso.estado = "Asignado";
        aviso.notas = JSON.stringify(nData);

        if (typeof aviso.acceso === 'undefined' || aviso.acceso === null) aviso.acceso = "";
        if (!aviso.agencias || !Array.isArray(aviso.agencias)) {
            try { aviso.agencias = JSON.parse(aviso.agencia || '["Madrid 112"]'); } catch(e) { aviso.agencias = ["Madrid 112"]; }
        }
        if (!aviso.tipo) aviso.tipo = "NO TIPIFICADO";
        if (!aviso.ubicacion) aviso.ubicacion = "SIN UBICACION";

        fetch(`https://${GetParentResourceName()}/actualizarRegistro112`, { method: 'POST', body: JSON.stringify(aviso) }).catch(e=>{});

        let idx = avisosTASLocal.findIndex(a => String(a.id) === String(aviso.id));
        if(idx !== -1) avisosTASLocal[idx] = aviso;
        
        if(typeof window.renderUnidadesAsignadasCECOP === 'function') window.renderUnidadesAsignadasCECOP(aviso);
        if(typeof window.renderTablaClavesCECOP === 'function') window.renderTablaClavesCECOP(aviso);
        
        window.mostrarNotificacion("Unidad " + callsign + " movilizada correctamente.", "exito");
    } else {
        window.mostrarNotificacion("Esa unidad ya está asignada a este aviso.", "error");
    }
};

window.quitarUnidadDeIncidente = function(idAviso, callsign) {
    let aviso = avisosTASLocal.find(a => a.id === idAviso) || registro112Local.find(a => a.id === idAviso);
    if(!aviso) return;
    let nData = window.parseNotas(aviso.notas);
    nData.unidades_asignadas = nData.unidades_asignadas.filter(c => c !== callsign);
    if(nData.claves && nData.claves[callsign]) delete nData.claves[callsign];
    
    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Operador";
    nData.log.push({ time: timeStr, author: nombreAgente + " (CECOP)", text: "Unidad " + callsign + " retirada." });

    window.updateAvisoDB(aviso, nData);
    window.renderUnidadesAsignadasCECOP(aviso);
    window.renderTablaClavesCECOP(aviso);
};

window.marcarClaveCECOP = function(clave) {
    if(!window.incidenteSeleccionadoBomberos) return;
    let selectUnidad = document.getElementById('cecop-select-clave-unidad');
    if(!selectUnidad || selectUnidad.value === "") return;
    let unidad = selectUnidad.value;

    let aviso = avisosTASLocal.find(a => a.id === window.incidenteSeleccionadoBomberos) || registro112Local.find(a => a.id === window.incidenteSeleccionadoBomberos);
    if(!aviso) return;

    let nData = window.parseNotas(aviso.notas);
    if(!nData.claves[unidad]) nData.claves[unidad] = { Alarma: "", C2: "", C3: "", C4: "", C5: "", C6: "" };

    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    nData.claves[unidad][clave] = timeStr;

    let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Operador";
    nData.log.push({ time: timeStr, author: nombreAgente + " (CECOP)", text: `Unidad ${unidad} informa ${clave}` });

    window.updateAvisoDB(aviso, nData);
    window.renderTablaClavesCECOP(aviso);
    window.seleccionarIncidenteCECOP(aviso.id); 
};

window.enviarComentarioCECOP = function() {
    if(!window.incidenteSeleccionadoBomberos) return;
    let input = document.getElementById('cecop-input');
    if(input.value.trim() === '') return;

    let aviso = avisosTASLocal.find(a => a.id === window.incidenteSeleccionadoBomberos) || registro112Local.find(a => a.id === window.incidenteSeleccionadoBomberos);
    if(!aviso) return;

    let nData = window.parseNotas(aviso.notas);
    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Operador";
    nData.log.push({ time: timeStr, author: nombreAgente + " (CECOP)", text: input.value.trim() });
    
    window.updateAvisoDB(aviso, nData);
    input.value = '';
    window.seleccionarIncidenteCECOP(aviso.id);
};

window.actualizarEstadoGlobalCECOP = function() {
    if(!window.incidenteSeleccionadoBomberos) return;
    let aviso = avisosTASLocal.find(a => a.id === window.incidenteSeleccionadoBomberos) || registro112Local.find(a => a.id === window.incidenteSeleccionadoBomberos);
    if(!aviso) return;

    let miAgencia = "BOMBEROS C.M"; 
    let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
    if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
    if(ags.includes("BOMBEROS AYTO")) miAgencia = "BOMBEROS AYTO";

    let nuevoEstado = document.getElementById('cecop-mi-estado').value;
    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    
    fetch(`https://${GetParentResourceName()}/cambiarEstadoTAS`, { method: 'POST', body: JSON.stringify({ id: window.incidenteSeleccionadoBomberos, estado: { agencia: miAgencia, estado: nuevoEstado, comentario: "Actualizado CECOP", tiempo: timeStr } }) });
};

window.isFireCallsign = function(cs) { for(let cat of CALLSIGNS['firefighter']) { if(cat.list.includes(cs)) return true; } return false; };
window.actualizarDropdownUnidadesCECOP = function() {
    let sel = document.getElementById('cecop-select-camion');
    if(!sel) return;
    let actuales = sel.value;
    sel.innerHTML = '';
    let activeFireUnits = new Set();
    for (let src in activeUnitsDB) { if (activeUnitsDB[src].job === 'firefighter' || window.isFireCallsign(activeUnitsDB[src].callsign)) activeFireUnits.add(activeUnitsDB[src].callsign); }
    
    if (activeFireUnits.size === 0) { sel.innerHTML = '<option value="">NO HAY UNIDADES ACTIVAS</option>'; } 
    else { activeFireUnits.forEach(cs => { sel.innerHTML += `<option value="${cs}">${cs}</option>`; }); if (Array.from(activeFireUnits).includes(actuales)) sel.value = actuales; }
};

window.historialCECOPLocal = [];

window.addEventListener('message', function(event) {
    if (event.data.action === "cargar_historial_cecop") {
        window.historialCECOPLocal = event.data.datos;
        if (typeof window.renderRegistroCECOP === 'function') window.renderRegistroCECOP();
    }
});

window.switchCecopTab = function(tab) {
    let btnActivo = document.getElementById('btn-cecop-activo');
    let btnBuscar = document.getElementById('btn-cecop-buscar');
    let areaActiva = document.getElementById('cecop-area-activa');
    let areaBuscar = document.getElementById('cecop-area-buscar');
    
    if(tab === 'activo') {
        btnActivo.className = "px-6 py-2 bg-white border-r border-slate-400 border-t-2 border-t-orange-500 text-orange-800 transition-colors uppercase";
        btnBuscar.className = "px-6 py-2 bg-slate-200 border-r border-slate-400 hover:bg-slate-100 transition-colors text-slate-600 uppercase";
        areaActiva.classList.remove('hidden'); areaActiva.classList.add('flex');
        areaBuscar.classList.add('hidden'); areaBuscar.classList.remove('flex');
        window.renderListaCECOP();
    } else {
        btnBuscar.className = "px-6 py-2 bg-white border-r border-slate-400 border-t-2 border-t-orange-500 text-orange-800 transition-colors uppercase";
        btnActivo.className = "px-6 py-2 bg-slate-200 border-r border-slate-400 hover:bg-slate-100 transition-colors text-slate-600 uppercase";
        areaBuscar.classList.remove('hidden'); areaBuscar.classList.add('flex');
        areaActiva.classList.add('hidden'); areaActiva.classList.remove('flex');
        fetch(`https://${GetParentResourceName()}/pedirHistorialCECOP`, { method: 'POST', body: JSON.stringify({}) }); 
    }
};

// ==============================================================
// EL BOTÓN DE ARCHIVAR LIMPIO 
// ==============================================================
window.archivarIncidenteCECOP = function() {
    if(!window.incidenteSeleccionadoBomberos) return;
    let idAviso = window.incidenteSeleccionadoBomberos;
    let aviso = avisosTASLocal.find(a => a.id === idAviso) || registro112Local.find(a => a.id === idAviso);
    if(!aviso) return;

    let nData = window.parseNotas(aviso.notas) || {};
    let miAgencia = "BOMBEROS C.M";
    let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
    if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
    if(ags.includes("BOMBEROS AYTO")) miAgencia = "BOMBEROS AYTO";

    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Operador CECOP";

    // Preparamos todo el historial del CECOP para enviarlo a la base de datos
    let resumenCompleto = JSON.stringify({
        tas_id: aviso.id,
        tipo: aviso.tipo,
        ubicacion: aviso.ubicacion,
        unidades: nData.unidades_asignadas || [],
        claves: nData.claves || {},
        log: nData.log || []
    });

    let payload = {
        id: idAviso,
        agencia: miAgencia,
        agente: nombreAgente,
        horario: timeStr,
        resumen: resumenCompleto,
        incidencias: `Ref. TAS Original: #${aviso.id} | ${aviso.tipo} en ${aviso.ubicacion}`
    };

    // Mandamos el paquete COMPLETO al servidor
    fetch(`https://${GetParentResourceName()}/archivarAvisoTAS`, { method: 'POST', body: JSON.stringify(payload) }).catch(e=>{});

    // Lo matamos visualmente de tu pantalla al instante para que no tengas que esperar
    nData.archivado_cecop = true;
    if (!nData.states) nData.states = {};
    if (nData.states["BOMBEROS C.M"]) nData.states["BOMBEROS C.M"].estado = "Finalizado";
    if (nData.states["BOMBEROS AYTO"]) nData.states["BOMBEROS AYTO"].estado = "Finalizado";
    aviso.notas = JSON.stringify(nData);

    window.mostrarNotificacion("Incidente archivado", "exito");
    window.incidenteSeleccionadoBomberos = null;

    // Limpiamos la pantalla
    window.renderListaCECOP();
    if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(aviso.id);

    let logCont = document.getElementById('cecop-log'); if(logCont) logCont.innerHTML = 'Selecciona un incidente...';
    let unidsCont = document.getElementById('cecop-unidades-asignadas'); if(unidsCont) unidsCont.innerHTML = '<div class="italic text-slate-500">Selecciona un incidente...</div>';
    let clavesCont = document.getElementById('cecop-claves-body'); if(clavesCont) clavesCont.innerHTML = '<tr><td colspan="7" class="italic text-slate-500 py-4">Selecciona un incidente...</td></tr>';
};

window.reabrirDesdeArchivo = function(tas_id) {
    let aviso = avisosTASLocal.find(a => a.id === tas_id) || registro112Local.find(a => a.id === tas_id);
    if(!aviso) {
        fetch(`https://${GetParentResourceName()}/notificarError`, { method: 'POST', body: JSON.stringify({ mensaje: "El aviso original ya no existe en el TAS global." }) });
        return;
    }

    let nData = window.parseNotas(aviso.notas);
    
    let informe = window.historialCECOPLocalFiltrado ? window.historialCECOPLocalFiltrado.find(i => { try { return JSON.parse(i.resumen).tas_id === tas_id; } catch(e){return false;} }) : 
                  window.historialCECOPLocal.find(i => { try { return JSON.parse(i.resumen).tas_id === tas_id; } catch(e){return false;} });
    
    if(informe) {
        try {
            let detalles = JSON.parse(informe.resumen);
            if(detalles.unidades && detalles.unidades.length > 0) nData.unidades_asignadas = detalles.unidades;
            if(detalles.claves && Object.keys(detalles.claves).length > 0) nData.claves = detalles.claves;
        } catch(e) {}
    }

    nData.archivado_cecop = false;
    
    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    let nombreAgente = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "Operador CECOP";
    nData.log.push({ time: timeStr, author: nombreAgente, text: "Ficha visualizada en modo revisión." });

    window.updateAvisoDB(aviso, nData);

    window.switchCecopTab('activo');
    window.incidenteSeleccionadoBomberos = tas_id;
    window.renderListaCECOP();
    window.seleccionarIncidenteCECOP(tas_id);
};

window.borrarFichaCECOP = function(id) {
    fetch(`https://${GetParentResourceName()}/borrarHistorialCECOP`, { method: 'POST', body: JSON.stringify({ id: id }) });
    setTimeout(() => { fetch(`https://${GetParentResourceName()}/pedirHistorialCECOP`, { method: 'POST', body: JSON.stringify({}) }); }, 300);
};

window.renderRegistroCECOP = function() {
    const tableBody = document.getElementById('cecop-registro-list');
    if (!tableBody) return;
    tableBody.innerHTML = ''; 

    let datosAVisualizar = window.historialCECOPLocalFiltrado || window.historialCECOPLocal;
    
    if (!datosAVisualizar || datosAVisualizar.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-slate-500 italic p-4">El archivo histórico de CECOP está vacío.</td></tr>';
        return;
    }

    datosAVisualizar.forEach(informe => {
        let detalles = {};
        try { detalles = JSON.parse(informe.resumen); } catch(e) {}
        
        let tasId = detalles.tas_id || 0;
        let unidadesText = (detalles.unidades && detalles.unidades.length > 0) ? detalles.unidades.join(", ") : "Ninguna";
        
        
        let btnVer = `<button onclick="window.reabrirDesdeArchivo('${tasId}')" class="bg-orange-100 text-orange-800 hover:bg-orange-200 border border-orange-300 px-3 py-1 rounded text-[9px] font-bold uppercase transition-colors shadow-sm"><i class="fa-solid fa-folder-open mr-1"></i> Ver Ficha</button>`;
        let btnBorrar = `<button onclick="window.borrarFichaCECOP('${informe.id}')" class="bg-red-100 text-red-800 hover:bg-red-200 border border-red-300 px-3 py-1 rounded text-[9px] font-bold uppercase transition-colors shadow-sm ml-1"><i class="fa-solid fa-trash mr-1"></i> Borrar</button>`;

        let html = `
            <tr class="border-b border-slate-300 hover:bg-slate-50 transition-colors">
                <td class="p-2 border-r border-slate-300 text-center font-mono font-bold text-orange-800">C-${informe.id}</td>
                <td class="p-2 border-r border-slate-300 font-mono text-slate-600 text-center text-[9px]">${informe.horario}</td>
                <td class="p-2 border-r border-slate-300 font-bold text-slate-800 truncate max-w-[200px]">${detalles.tipo || 'Incidente'}</td>
                <td class="p-2 border-r border-slate-300 truncate max-w-[200px] text-slate-600"><i class="fa-solid fa-location-dot mr-1 opacity-50"></i>${detalles.ubicacion || 'Desconocida'}</td>
                <td class="p-2 border-r border-slate-300 text-center font-bold text-slate-700 text-[9px]">${unidadesText}</td>
                <td class="p-2 text-center flex justify-center">${btnVer}${btnBorrar}</td>
            </tr>`;
        tableBody.insertAdjacentHTML('beforeend', html);
    });
};

window.filtrarRegistroCECOP = function() {
    let buscador = document.getElementById('buscador-cecop');
    let texto = buscador ? buscador.value.toLowerCase() : '';
    
    window.historialCECOPLocalFiltrado = window.historialCECOPLocal.filter(informe => {
        let detalles = {};
        try { detalles = JSON.parse(informe.resumen); } catch(e) {}
        return (detalles.ubicacion && detalles.ubicacion.toLowerCase().includes(texto)) ||
               (detalles.tipo && detalles.tipo.toLowerCase().includes(texto)) ||
               (String(informe.id).includes(texto));
    });
    window.renderRegistroCECOP();
};

// ====================================================
// FILTRO DE SÉNECA / GESTIÓN SIGE + SEGUIMIENTO
// ====================================================
var oldRenderRegistro112 = window.pintarRegistro112;

window.pintarRegistro112 = function(datos) { 
    // 1. Comprobamos quién está sentado en la silla
    let esMaster = (!window.posicionActual || window.posicionActual.includes('OPERADOR') || window.posicionActual === 'JEFE DE SALA' || window.posicionActual === 'COORDINADOR' || window.posicionActual === 'SALA 112');
    
    let misAgenciasPermitidas = typeof window.tasAllowedAgenciesForProfile === 'function'
        ? window.tasAllowedAgenciesForProfile(window.posicionActual)
        : [];

    let datosFiltrados = datos;

    // 2. Si no es el jefe, le metemos el tijeretazo a la lista
    if (!esMaster) {
        datosFiltrados = datos.filter(aviso => {
            let ags = [];
            if (Array.isArray(aviso.agencias)) {
                ags = aviso.agencias;
            } else if (typeof aviso.agencias === 'string') {
                try { 
                    ags = JSON.parse(aviso.agencias); 
                } catch(e) { 
                    ags = aviso.agencias.split(','); 
                }
            }
            
            // Si el aviso no tiene agencias asignadas, solo lo ve el 112
            if (!ags || ags.length === 0) return false;

            // Filtro Blindado: Compara sin importar espacios o si está en minúsculas
            return ags.some(ag => {
                return typeof window.tasAgencyMatches === 'function'
                    ? window.tasAgencyMatches(ag, misAgenciasPermitidas)
                    : misAgenciasPermitidas.some(permitida => String(ag || '').trim().toUpperCase().includes(String(permitida || '').toUpperCase()));
            });
        });
    }

    // 3. Mandamos a dibujar solo los incidentes que pasaron el filtro
    if(oldRenderRegistro112) {
        oldRenderRegistro112(datosFiltrados); 
    }

    // 4. Mantenemos tu sistema de seguimiento activo (tu código original intacto)
    if (window.incidenteSeguimientoActivo && window.contenedorSeguimientoActivo) {
        let contenedor = document.getElementById(window.contenedorSeguimientoActivo);
        if (contenedor && contenedor.offsetParent !== null) { 
            window.renderSeguimiento(window.incidenteSeguimientoActivo, window.contenedorSeguimientoActivo, true);
        }
    }
};

window.refrescarVistaDetalleTAS = function(id) {
    let viewIdSpan = document.getElementById('tas-view-id');
    if (!viewIdSpan || viewIdSpan.innerText !== String(id)) return;

    let aviso = avisosTASLocal.find(a => a.id === id) || registro112Local.find(a => a.id === id);
    if (!aviso) return;
    
    let nData = window.parseNotas(aviso.notas);

    let spanNotas = document.getElementById('tas-view-notas');
    if (spanNotas) {
        let logHtml = '';
        if(nData.comentarios_op) { 
            logHtml += `<span class="text-blue-800 font-bold block mb-1 border-b border-blue-200 pb-1">OPERADOR SÉNECA: ${nData.comentarios_op}</span>`; 
        }
        if(nData.log && nData.log.length > 0) {
            nData.log.forEach(l => { 
                logHtml += `<span class="block border-b border-gray-300 pb-1 mb-1 mt-1"><b class="text-gray-700">${l.author}</b> <i class="text-gray-500">(${l.time})</i>: ${l.text}</span>`; 
            });
        }
        spanNotas.innerHTML = logHtml;
        spanNotas.scrollTop = spanNotas.scrollHeight; 
    }
};

window.incidenteSeguimientoActivo = null;
window.contenedorSeguimientoActivo = null;

window.renderSeguimiento = function(id, containerId, esAutoRefresco = false) {
    window.incidenteSeguimientoActivo = id;
    window.contenedorSeguimientoActivo = containerId;

    let aviso = avisosTASLocal.find(a => a.id === id) || registro112Local.find(a => a.id === id);
    if (!aviso) return;

    let nData = window.parseNotas(aviso.notas);
    let container = document.getElementById(containerId);

    if (container) {
        let isAtBottom = container.scrollHeight - container.clientHeight <= container.scrollTop + 15;
        let html = '';

        if (nData.states && Object.keys(nData.states).length > 0) {
            html += `<div class="mb-2 p-2 bg-blue-50 border border-blue-200 rounded shadow-sm">
                        <div class="font-bold text-[9px] text-blue-800 mb-1 border-b border-blue-200 pb-1 uppercase tracking-widest"><i class="fa-solid fa-satellite-dish mr-1"></i> ESTADO OPERATIVO EN EL TAS</div>`;
            
            for (let ag in nData.states) {
                let st = nData.states[ag];
                let estadoStr = typeof st === 'string' ? st : (st.estado || 'Desconocido');
                let comentarioStr = (typeof st === 'object' && st.comentario) ? st.comentario : '';
                
                let color = "text-slate-700";
                if (estadoStr.includes("Asignado") || estadoStr.includes("Envío")) color = "text-yellow-600";
                if (estadoStr.includes("Lugar") || estadoStr.includes("Intervención") || estadoStr.includes("Control")) color = "text-green-600";
                if (estadoStr.includes("Finalizado")) color = "text-red-600 line-through";

                let comentarioHtml = comentarioStr ? `<span class="text-slate-500 italic ml-2 text-[8px] uppercase tracking-wider">"${comentarioStr}"</span>` : '';

                html += `<div class="flex justify-between items-center text-[9px] mb-0.5">
                            <div class="flex-1 truncate"><span class="font-bold text-slate-700">${ag}:</span>${comentarioHtml}</div>
                            <span class="font-black ${color} shrink-0 ml-2">${estadoStr.toUpperCase()}</span>
                         </div>`;
            }
            html += `</div>`;
        }

        html += `<div class="font-bold text-[9px] text-slate-500 mb-1 border-b border-slate-200 pb-1 uppercase tracking-widest mt-2"><i class="fa-solid fa-list-ul mr-1"></i> HISTORIAL DE ACTUALIZACIONES</div>`;

        if (nData.log && nData.log.length > 0) {
            nData.log.forEach(l => {
                let authorColor = "text-slate-700";
                let icon = "fa-chevron-right";
                
                if(l.author.includes("CECOP") || l.author.includes("BOMBEROS")) { authorColor = "text-orange-600"; icon = "fa-fire"; }
                else if(l.author.includes("ASEM") || l.author.includes("112")) { authorColor = "text-blue-700"; icon = "fa-headset"; }
                else if(l.author.includes("SAMUR") || l.author.includes("SUMMA")) { authorColor = "text-cyan-500"; icon = "fa-star-of-life"; }

                html += `<div class="border-b border-dashed border-slate-200 pb-1.5 mb-1.5">
                            <div class="flex justify-between items-center">
                                <span class="font-black text-[9px] ${authorColor}"><i class="fa-solid ${icon} mr-1 opacity-70"></i>${l.author}</span>
                                <span class="text-[8px] text-slate-400 font-mono bg-slate-100 px-1 rounded border border-slate-200 shadow-sm">${l.time}</span>
                            </div>
                            <div class="text-[10px] text-slate-800 leading-tight mt-0.5 pl-3 border-l-2 border-slate-200 ml-1">${l.text}</div>
                         </div>`;
            });
        } else {
            html += `<div class="italic text-slate-400 text-center py-4 text-[9px]">Aún no hay actualizaciones en la bitácora de este incidente.</div>`;
        }

        container.innerHTML = html;
        
        if (isAtBottom || !esAutoRefresco) {
            container.scrollTop = container.scrollHeight;
        }
    }

    if(typeof window.refrescarVistaDetalleTAS === 'function') window.refrescarVistaDetalleTAS(id);
};
setTimeout(() => { if(typeof window.actualizarDropdownUnidadesCECOP === 'function') window.actualizarDropdownUnidadesCECOP(); }, 1500);

window.cambiarEstadoMando = function(agenciaMando) {
    fetch(`https://${GetParentResourceName()}/cambiarEstadoMando`, { method: 'POST', body: JSON.stringify({ mando: agenciaMando }) }).catch(e => void 0);
};

window.toggleMandoState = function(agenciaMando) {
    window.cambiarEstadoMando(agenciaMando);
};

window.actualizarMando = function(agenciaMando, estado) {
    fetch(`https://${GetParentResourceName()}/actualizarEstadoMando`, { method: 'POST', body: JSON.stringify({ mando: agenciaMando, estado: estado }) });
};

window.renderMandos = function() {
    const ORDEN_MANDOS = [
        "P. NACIONAL", "GUARDIA CIVIL", "P. MUNICIPAL MADRID",
        "SUMMA 112", "SAMUR-PC", "BOMBEROS C.M", "BOMBEROS AYTO"
    ];

    const MANDO_INFO = {
        "P. NACIONAL": { ind: "CIMMAC", desc: "Centro Int. de Mando", logo: "img/logo-cnp.png" },
        "GUARDIA CIVIL": { ind: "SALA COS", desc: "Centro Operativo Servicios", logo: "img/logo-gc.png" },
        "P. MUNICIPAL MADRID": { ind: "CISEM PMM", desc: "Emisora Central PMM", logo: "img/logo-pmm.png" },
        "SUMMA 112": { ind: "SCU", desc: "Sala Coord. Urgencias", logo: "img/logo-summa.png" },
        "SAMUR-PC": { ind: "SALA CISEM", desc: "Central SAMUR-PC", logo: "img/logo-samur.png" },
        "BOMBEROS C.M": { ind: "CECOP", desc: "Central Bomberos C.M.", logo: "img/logo-bomberos.png" },
        "BOMBEROS AYTO": { ind: "SALA CISEM", desc: "Bomberos Ayuntamiento", logo: "img/logo-bomberoayto.png" }
    };

    let containers = [document.getElementById('lista-mandos-seneca'), document.getElementById('lista-mandos-tas')];
    
    containers.forEach(container => {
        if (!container) return;
        container.innerHTML = '';
        
        ORDEN_MANDOS.forEach(ag => {
            if (estadosMandosDB[ag] !== undefined) {
                let isOperativo = estadosMandosDB[ag];
                let info = MANDO_INFO[ag];
                
                let bgBox = isOperativo ? "bg-[#bbf7d0] border-[#4ade80]" : "bg-[#fecaca] border-[#f87171]";
                let titleColor = isOperativo ? "text-[#166534]" : "text-[#991b1b]";
                let descColor = isOperativo ? "text-[#15803d]" : "text-[#b91c1c]";
                
                let badgeClass = isOperativo ? "bg-[#22c55e] text-white" : "bg-[#ef4444] text-white";
                let badgeText = isOperativo ? '<i class="fa-solid fa-circle-check mr-1"></i> OPERATIVO' : '<i class="fa-solid fa-circle-xmark mr-1"></i> NO DISP.';

                let puedoCambiar = false;
                let miTasName = (JOB_CONFIG[currentJob] || JOB_CONFIG.operador112).tasName;
                
                if (currentJob !== 'operador112') {
                    if (miTasName === ag) puedoCambiar = true;
                    if (currentJob === 'firefighter' && ag.includes("BOMBEROS")) puedoCambiar = true;
                    if (currentJob === 'ambulance' && (ag === "SUMMA 112" || ag === "SAMUR-PC")) puedoCambiar = true;
                }

                let btnHtml = '';
                if (puedoCambiar) {
                    btnHtml = `
                    <button onclick="window.toggleMandoEstado('${ag}')" class="bg-[#0f172a] hover:bg-[#1e293b] text-white text-[9px] font-bold px-2 py-1.5 w-full transition-colors uppercase tracking-widest border-t border-black/20 mt-auto">
                        CAMBIAR ESTADO
                    </button>`;
                } else {
                    btnHtml = `<div class="h-[26px] mt-auto w-full"></div>`;
                }

                let html = `
                <div class="border-[2px] ${bgBox} rounded-xl pt-2 flex flex-col items-center shadow-sm relative mb-2 overflow-hidden shrink-0 min-h-[105px]">
                    <img src="${info.logo}" class="h-6 object-contain mb-1 drop-shadow-sm" onerror="this.style.display='none'">
                    <span class="font-black ${titleColor} text-[11px] text-center w-full truncate leading-tight px-1">${info.ind}</span>
                    ${info.desc ? `<span class="text-[9px] ${descColor} font-bold text-center w-full truncate leading-tight mt-0.5 px-1">${info.desc}</span>` : ''}
                    <div class="${badgeClass} text-[9px] font-black px-3 py-1 rounded w-[85%] text-center uppercase tracking-widest mt-1.5 mb-2 shadow-sm">
                        ${badgeText}
                    </div>
                    ${btnHtml}
                </div>`;
                
                container.insertAdjacentHTML('beforeend', html);
            }
        });
    });
};

window.toggleMandoEstado = function(ag) {
    // 1. Damos un aviso visual para confirmar que hemos hecho clic
    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("Solicitando cambio de estado a central...", "info");
    }
    
    // 2. Disparamos al client.lua
    fetch(`https://${GetParentResourceName()}/toggleMando`, { 
        method: 'POST', 
        body: JSON.stringify({ agencia: ag }) 
    })
    .then(resp => resp.json()) // Esto es vital para que FiveM no congele el fetch
    .catch(e => void 0);
};
setTimeout(() => {
    if(Object.keys(estadosMandosDB).length > 0 && typeof window.renderMandos === 'function') {
        window.renderMandos();
    }
}, 500);

// =================================================================
// TERMINAL EMBARCADO BOMBEROS Y ENVÍO DE ESTADO AL CECOP
// =================================================================
window.enviarClaveVehiculo = function(clave) {
    if(!incidenteEmbarcadoActual) { window.mostrarNotificacion("No tienes ningún aviso activo.", "error"); return; }
    let aviso = avisosTASLocal.find(a => String(a.id) === String(incidenteEmbarcadoActual));
    if(!aviso) return;
    
    let nData = { unidades_asignadas: [], claves: {}, log: [], states: {} };
    try { let parsed = JSON.parse(aviso.notas); if(parsed) nData = parsed; } catch(e) {}
    
    if(!nData.claves) nData.claves = {};
    if(!nData.claves[miUnidadEmbarcada]) nData.claves[miUnidadEmbarcada] = { C2: "", C3: "", C4: "", C5: "", C6: "" };
    if(!nData.log) nData.log = [];
    if(!nData.states) nData.states = {}; 

    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    nData.claves[miUnidadEmbarcada][clave] = timeStr;
    nData.log.push({ time: timeStr, author: miUnidadEmbarcada + " (MDT Vehículo)", text: `Transmite clave operativa: ${clave}` });

    let strEstado = "Asignado";
    if (clave === 'C2') strEstado = "Envio Recurso";
    else if (clave === 'C3') strEstado = "En el lugar";
    else if (clave === 'C4') strEstado = "Intervención";
    else if (clave === 'C5') strEstado = "Retirada";
    else if (clave === 'C6') strEstado = "Finalizado";

    aviso.estado = strEstado;
    aviso.notas = JSON.stringify(nData);

    if (typeof aviso.acceso === 'undefined' || aviso.acceso === null) aviso.acceso = "";
    if (!aviso.agencias || !Array.isArray(aviso.agencias)) {
        try { aviso.agencias = JSON.parse(aviso.agencia || '["Madrid 112"]'); } catch(e) { aviso.agencias = ["Madrid 112"]; }
    }
    if (!aviso.tipo) aviso.tipo = "NO TIPIFICADO";
    if (!aviso.ubicacion) aviso.ubicacion = "SIN UBICACION";

    fetch(`https://${GetParentResourceName()}/actualizarRegistro112`, { method: 'POST', body: JSON.stringify(aviso) }).catch(e=>{});

    let idx = avisosTASLocal.findIndex(a => String(a.id) === String(aviso.id));
    if(idx !== -1) avisosTASLocal[idx] = aviso;
    
    if(typeof window.renderTablaClavesCECOP === 'function') window.renderTablaClavesCECOP(aviso);
    if(typeof window.renderTasStatesTable === 'function' && window.tasAbiertoId == aviso.id) window.renderTasStatesTable(aviso.id);
    if(typeof window.refrescarTASDirecto === 'function') window.refrescarTASDirecto(aviso.id);
    if(typeof window.renderListaCECOP === 'function') window.renderListaCECOP();

    window.mostrarNotificacion("Clave " + clave + " transmitida.", "info");

    ultimosDatosAsignados = ""; 
    rastrearIncidenteCECOP();
};

// ==============================================================
// BOTÓN PARA LIMPIAR LA PANTALLA DEL CECOP
// ==============================================================
window.limpiarSeleccionCECOP = function() {
    window.incidenteSeleccionadoBomberos = null;
    
    // 1. Quitamos la selección (el fondo azul) de la tabla principal
    if (typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
    
    // 2. Vaciamos y reseteamos los 3 paneles de la derecha
    let logCont = document.getElementById('cecop-log'); 
    if(logCont) logCont.innerHTML = '<div class="italic text-slate-500">Selecciona un incidente...</div>';
    
    let unidsCont = document.getElementById('cecop-unidades-asignadas'); 
    if(unidsCont) unidsCont.innerHTML = '<div class="italic text-slate-500">Selecciona un incidente para gestionar unidades...</div>';
    
    let clavesCont = document.getElementById('cecop-claves-body'); 
    if(clavesCont) clavesCont.innerHTML = '<tr><td colspan="7" class="italic text-slate-500 py-4">Selecciona un incidente...</td></tr>';
    
    let selectUnidad = document.getElementById('cecop-select-clave-unidad');
    if(selectUnidad) selectUnidad.innerHTML = '';
};

// Auto-inyector del botón en la pantalla (Para no tocar el HTML)
setTimeout(() => {
    let btnArchivar = document.querySelector('#cecop-area-activa button[onclick="window.archivarIncidenteCECOP()"]');
    
    // Si encontramos el botón de archivar y aún no hemos creado el de limpiar...
    if (btnArchivar && !document.getElementById('btn-limpiar-cecop')) {
        let btnLimpiar = document.createElement('button');
        btnLimpiar.id = 'btn-limpiar-cecop';
        
        // Le damos un diseño gris neutro para que no le quite protagonismo al rojo de Archivar
        btnLimpiar.className = "bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded shadow hover:bg-slate-300 transition-colors text-[10px] tracking-widest ml-2 uppercase border border-slate-300";
        btnLimpiar.innerHTML = '<i class="fa-solid fa-broom mr-1"></i> Limpiar Selección';
        btnLimpiar.onclick = window.limpiarSeleccionCECOP;
        
        // Lo colocamos justo al lado del botón de archivar
        btnArchivar.parentNode.insertBefore(btnLimpiar, btnArchivar.nextSibling);
    }
}, 2000); // Le damos 2 segundos al abrir para que el HTML haya cargado y ponga el botón

// =================================================================
// TERMINAL EMBARCADO BOMBEROS (INTERFAZ Y LÓGICA)
// =================================================================
let miUnidadEmbarcada = null;
let incidenteEmbarcadoActual = null;
let loopEmbarcado = null;
let ultimosIdsAsignados = ""; 
let ultimosDatosAsignados = ""; 
let incidentesAsignadosCache = [];
let vehBomberosTerminalContext = null;
let vehBomberosIncidentRefreshPending = false;

window.addEventListener('message', function(event) {
    if (!event.data || event.data.action !== 'fire_unattended_alert_sound') return;
    try {
        if (!window.__fireUnattendedAudio) {
            window.__fireUnattendedAudio = new Audio('sounds/notificacion.mp3');
            window.__fireUnattendedAudio.preload = 'auto';
            window.__fireUnattendedAudio.volume = 0.7;
        }
        window.__fireUnattendedAudio.pause();
        window.__fireUnattendedAudio.currentTime = 0;
        window.__fireUnattendedAudio.play().catch(() => {});
    } catch (_) {}
});

document.addEventListener('keydown', function(event) {
    if (event.key === "Escape" || event.key === "Esc") {
        let panelVeh = document.getElementById('panel-vehiculo-bomberos');
        if (panelVeh && !panelVeh.classList.contains('hidden')) window.cerrarTerminalVehiculo();
    }
});

window.addEventListener('message', function(event) {
    if (event.data.action === "abrir_terminal_vehiculo") {
        document.body.classList.remove('hidden');
        document.body.style.display = 'flex';

        let tabletMain = document.getElementById('tablet-container');
        if (tabletMain) tabletMain.classList.add('hidden');

        let panelViejo = document.getElementById('panel-vehiculo-bomberos');
        if (panelViejo && !panelViejo.classList.contains('version-definitiva-notif')) {
            panelViejo.remove(); panelViejo = null;
        }

        let panelVeh = document.getElementById('panel-vehiculo-bomberos');
        if (!panelVeh) {
            let htmlCamion = `
            <div id="panel-vehiculo-bomberos" class="version-definitiva-notif absolute inset-0 z-[500] backdrop-blur-sm flex items-center justify-center font-sans" style="background-color: rgba(0,0,0,0.85);">
                <div id="veh-bomberos-login" class="border-[6px] rounded-lg w-[400px] overflow-hidden flex flex-col" style="background-color: #f1f5f9; border-color: #0f172a; box-shadow: 0 0 60px rgba(220,38,38,0.3);">
                    <div class="text-white p-6 text-center border-b-[4px]" style="background-color: #b91c1c; border-color: #7f1d1d;">
                        <i class="fa-solid fa-truck-fire text-white text-5xl mb-3 mt-2"></i>
                        <h2 class="text-xl font-black uppercase tracking-widest text-white">ORDENADOR A BORDO</h2>
                        <p class="text-[10px] font-bold tracking-widest mt-1" style="color: #fca5a5;">SISTEMA DE EMERGENCIAS</p>
                    </div>
                    <div class="p-8 flex flex-col gap-4 bg-white">
                        <label class="text-[11px] font-black uppercase text-center tracking-widest" style="color: #1e293b;">Identificacion del recurso</label>
                        <div id="veh-terminal-context" class="min-h-10 flex items-center justify-center text-center text-[11px] font-bold px-3 py-2 border" style="background-color:#f8fafc;border-color:#cbd5e1;color:#475569;">DETECTANDO CANAL DEL GESTOR...</div>
                        <select id="veh-select-indicativo" disabled class="w-full p-4 border-2 rounded font-black text-center outline-none text-lg transition-all" style="background-color: #f8fafc; border-color: #cbd5e1; color: #1e293b;"><option value="">DETECTANDO...</option></select>
                        <button onclick="window.entrarTerminalVehiculo()" class="w-full text-white font-black py-4 rounded uppercase shadow-lg tracking-widest text-lg border-b-4 active:translate-y-1 active:border-b-0 mt-2" style="background-color: #b91c1c; border-color: #7f1d1d;">INICIAR SESIÓN</button>
                        <button onclick="window.cerrarTerminalVehiculo()" class="w-full text-white font-bold py-3 rounded uppercase text-[10px] mt-2 shadow tracking-widest border-b-2 active:translate-y-1 active:border-b-0" style="background-color: #1e293b; border-color: #000000;">CANCELAR</button>
                    </div>
                </div>

                <div id="veh-bomberos-ui" class="hidden w-[950px] h-[650px] flex flex-col border-[6px] rounded-lg overflow-hidden" style="background-color: #cbd5e1; border-color: #0f172a; box-shadow: 0 0 50px rgba(0,0,0,1);">
                    <div class="bg-white h-12 flex items-center border-b shrink-0" style="border-color: #cbd5e1;">
                        <div class="text-white h-full px-6 flex items-center font-black text-xl tracking-widest" style="background-color: #b91c1c;"><i class="fa-solid fa-fire-extinguisher mr-3"></i> BOMBEROS</div>
                        <div class="font-black ml-4 text-lg tracking-widest uppercase" style="color: #1e293b;">Sistema de Gestión de Incidentes</div>
                    </div>
                    <div class="flex flex-1 bg-white overflow-hidden">
                        <div class="w-36 flex flex-col items-center py-4 border-r-2 gap-3 shrink-0" style="background-color: #0f172a; border-color: #0f172a;">
                            <div id="veh-mi-indicativo" class="font-black text-white text-lg mb-2 uppercase border-b-2 pb-1 w-full text-center truncate px-1" style="border-color: #dc2626;">---</div>
                            <button id="veh-tab-incidente" onclick="window.vehBomberosSetTab('incidente')" class="w-28 h-24 rounded-lg flex flex-col items-center justify-center text-white shadow border-b-4 active:scale-95 transition-all" style="background-color: #b91c1c; border-color: #7f1d1d;"><i class="fa-solid fa-triangle-exclamation text-4xl mb-2"></i><span class="text-[11px] font-bold uppercase tracking-widest">Incidente</span></button>
                            <button id="veh-tab-mapa" onclick="window.vehBomberosSetTab('mapa')" class="w-28 h-24 rounded-lg flex flex-col items-center justify-center text-white shadow border-b-4 active:scale-95 transition-all" style="background-color: #334155; border-color: #0f172a;"><i class="fa-solid fa-map-location-dot text-4xl mb-2"></i><span class="text-[11px] font-bold uppercase tracking-widest">Mapa</span></button>
                            <button onclick="window.cerrarSesionVehiculo()" class="mt-auto text-white font-bold text-[10px] px-4 py-2 rounded uppercase shadow tracking-widest border-b-2 active:translate-y-1 active:border-b-0" style="background-color: #1e293b; border-color: #000000;">CERRAR SESIÓN</button>
                        </div>
                        <div class="flex-1 flex flex-col bg-white relative min-w-0">
                            <div class="text-white flex text-center font-bold text-base border-b shrink-0" style="background-color: #0f172a; border-color: #334155;">
                                <div class="flex-1 p-2 border-r flex flex-col items-center justify-center relative" style="border-color: #334155;">
                                    <span class="text-xs uppercase tracking-widest" style="color: #94a3b8;">Incidentes activos</span>
                                    <select id="veh-select-incidente" onchange="window.cambiarIncidenteEmbarcado()" class="bg-transparent text-xl outline-none cursor-pointer font-black text-center mt-1 w-full uppercase" style="color: #ef4444;"><option class="text-black" value="">SIN AVISOS</option></select>
                                </div>
                                <div class="flex-1 p-2 flex flex-col items-center justify-center">
                                    <span class="text-[9px] uppercase tracking-widest mb-1" style="color: #94a3b8;">Transmisión de Claves</span>
                                    <div class="flex gap-1">
                                        <button data-veh-key="C2" onclick="window.enviarClaveVehiculo('C2')" class="veh-key-button text-white font-black text-[10px] px-2 py-1 rounded shadow border-b-2 active:translate-y-px active:border-b-0 disabled:opacity-35 disabled:cursor-not-allowed" style="background-color: #475569; border-color: #0f172a;">C2</button>
                                        <button data-veh-key="C3" onclick="window.enviarClaveVehiculo('C3')" class="veh-key-button text-white font-black text-[10px] px-2 py-1 rounded shadow border-b-2 active:translate-y-px active:border-b-0 disabled:opacity-35 disabled:cursor-not-allowed" style="background-color: #991b1b; border-color: #450a0a;">C3</button>
                                        <button data-veh-key="C4" onclick="window.enviarClaveVehiculo('C4')" class="veh-key-button text-white font-black text-[10px] px-2 py-1 rounded shadow border-b-2 active:translate-y-px active:border-b-0 disabled:opacity-35 disabled:cursor-not-allowed" style="background-color: #dc2626; border-color: #991b1b;">C4</button>
                                        <button data-veh-key="C5" onclick="window.enviarClaveVehiculo('C5')" class="veh-key-button text-white font-black text-[10px] px-2 py-1 rounded shadow border-b-2 active:translate-y-px active:border-b-0 disabled:opacity-35 disabled:cursor-not-allowed" style="background-color: #ea580c; border-color: #9a3412;">C5</button>
                                        <button data-veh-key="C6" onclick="window.enviarClaveVehiculo('C6')" class="veh-key-button text-white font-black text-[10px] px-2 py-1 rounded shadow border-b-2 active:translate-y-px active:border-b-0 disabled:opacity-35 disabled:cursor-not-allowed" style="background-color: #16a34a; border-color: #14532d;">C6</button>
                                    </div>
                                    <div id="veh-ultima-clave" class="font-bold text-[9px] mt-1 tracking-widest uppercase" style="color: #f87171;">Última: NINGUNA</div>
                                </div>
                            </div>
                            <div class="flex text-center font-black text-xs border-b-2 shrink-0 tracking-widest uppercase" style="background-color: #1e293b; color: #fca5a5; border-color: #0f172a;">
                                <div class="w-3/4 p-2 border-r" style="border-color: #334155;">Datos y Coordinación CECOP</div><div class="w-1/4 p-2">Hora</div>
                            </div>
                            <div class="flex-1 overflow-y-auto custom-scrollbar bg-white">
                                <table class="w-full text-left text-xs font-bold text-slate-800"><tbody id="veh-inci-datos"></tbody></table>
                            </div>
                            <div class="h-16 shrink-0 flex items-center justify-between px-6 border-t-[4px]" style="background-color: #e2e8f0; border-color: #94a3b8;">
                                <div class="font-black text-lg truncate flex-1 mr-4" style="color: #1e293b;"><i class="fa-solid fa-location-dot mr-2 text-red-600"></i><span id="veh-inci-ubi">ESPERANDO DESTINO</span></div>
                            </div>
                            <div id="veh-bomberos-map-pane" class="hidden absolute inset-0 z-10 flex-col bg-white">
                                <div class="h-14 shrink-0 flex items-center px-5 border-b-2" style="background-color: #0f172a; border-color: #334155;">
                                    <i class="fa-solid fa-location-crosshairs mr-3 text-red-400"></i>
                                    <div class="min-w-0">
                                        <div class="text-[9px] font-black uppercase tracking-widest" style="color: #94a3b8;">Ubicacion del incidente</div>
                                        <div id="veh-bomberos-map-address" class="text-sm font-black text-white truncate">SIN UBICACION DISPONIBLE</div>
                                    </div>
                                </div>
                                <div class="relative flex-1 min-h-0 bg-slate-200">
                                    <div id="veh-bomberos-map" class="absolute inset-0"></div>
                                    <div id="veh-bomberos-map-empty" class="absolute inset-0 z-[500] flex items-center justify-center bg-slate-100 text-slate-500 font-black text-sm uppercase tracking-widest">
                                        Sin coordenadas SIGE/TAS
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
            document.body.insertAdjacentHTML('beforeend', htmlCamion);
            panelVeh = document.getElementById('panel-vehiculo-bomberos');
        }

        panelVeh.classList.remove('hidden');
        panelVeh.style.display = 'flex';
        if (typeof window.vehBomberosSetTab === 'function') window.vehBomberosSetTab('incidente');

        window.vehBomberosPrepareOpen();
    }
});

window.vehBomberosPost = function(endpoint, payload) {
    return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(payload || {})
    }).then(response => response.json());
};

window.vehBomberosLoginButton = function() {
    return document.querySelector('#veh-bomberos-login button[onclick*="entrarTerminalVehiculo"]');
};

window.vehBomberosShowLoginState = function(message, options, enabled) {
    const login = document.getElementById('veh-bomberos-login');
    const ui = document.getElementById('veh-bomberos-ui');
    const context = document.getElementById('veh-terminal-context');
    const select = document.getElementById('veh-select-indicativo');
    const button = window.vehBomberosLoginButton();
    if (login) login.classList.remove('hidden');
    if (ui) ui.classList.add('hidden');
    if (context) context.textContent = message || 'DETECTANDO CANAL DEL GESTOR...';
    if (select) {
        select.innerHTML = '';
        (Array.isArray(options) && options.length ? options : ['']).forEach((value, index) => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = value || (enabled ? '-- SELECCIONA RECURSO --' : 'SIN RECURSO DETECTADO');
            if (!value && index === 0) option.selected = true;
            select.appendChild(option);
        });
        select.disabled = enabled !== true;
    }
    if (button) {
        button.disabled = enabled !== true;
        button.textContent = enabled ? 'PASAR A RECURSO' : 'DETECTANDO RECURSO';
        button.style.opacity = enabled ? '1' : '0.55';
        button.style.cursor = enabled ? 'pointer' : 'not-allowed';
    }
};

window.vehBomberosOpenResource = function(context, announce) {
    const resource = String(context && (context.resource || context.current) || '').trim();
    if (!resource) return;
    const changedResource = String(miUnidadEmbarcada || '') !== resource;
    vehBomberosTerminalContext = Object.assign({}, context, { mode: 'resource', resource: resource });
    miUnidadEmbarcada = resource;
    if (changedResource) incidenteEmbarcadoActual = null;
    incidentesAsignadosCache = [];
    ultimosIdsAsignados = '';
    ultimosDatosAsignados = '';

    const login = document.getElementById('veh-bomberos-login');
    const ui = document.getElementById('veh-bomberos-ui');
    const label = document.getElementById('veh-mi-indicativo');
    const incidentSelect = document.getElementById('veh-select-incidente');
    if (login) login.classList.add('hidden');
    if (ui) ui.classList.remove('hidden');
    if (label) label.textContent = resource;
    if (incidentSelect) incidentSelect.innerHTML = '<option value="">CARGANDO INCIDENTES...</option>';
    window.vehBomberosSetTab('incidente');
    window.vehBomberosUpdateKeyState();

    if (loopEmbarcado) clearInterval(loopEmbarcado);
    loopEmbarcado = setInterval(() => window.rastrearIncidenteCECOP(false), 5000);
    window.rastrearIncidenteCECOP(true);
    if (announce && typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion('Terminal G vinculada a ' + resource + '.', 'exito');
    }
};

window.vehBomberosPrepareOpen = async function() {
    const requestToken = Date.now();
    window.__vehBomberosContextRequest = requestToken;
    if (loopEmbarcado) { clearInterval(loopEmbarcado); loopEmbarcado = null; }
    vehBomberosTerminalContext = null;
    window.vehBomberosShowLoginState('DETECTANDO CANAL DEL GESTOR...', [], false);

    let result = null;
    try {
        result = await window.vehBomberosPost('sitremCbcmGetVehicleTerminalContext', {});
    } catch (_) {
        result = { ok: false, reason: 'No se ha podido consultar el gestor de unidades.' };
    }
    if (window.__vehBomberosContextRequest !== requestToken) return;
    const panel = document.getElementById('panel-vehiculo-bomberos');
    if (!panel || panel.classList.contains('hidden')) return;

    vehBomberosTerminalContext = result || null;
    if (result && result.ok === true && result.mode === 'resource' && result.resource) {
        window.vehBomberosOpenResource(result, false);
        return;
    }
    if (result && result.ok === true && result.mode === 'park') {
        const resources = Array.isArray(result.resources) ? result.resources : [];
        const message = resources.length
            ? `ESTAS EN ${result.park || result.current}. SELECCIONA EL RECURSO AL QUE QUIERES PASAR.`
            : (result.reason || 'ESTE PARQUE NO TIENE RECURSOS CONFIGURADOS.');
        window.vehBomberosShowLoginState(message, [''].concat(resources), resources.length > 0);
        return;
    }
    window.vehBomberosShowLoginState((result && result.reason) || 'NO SE HA DETECTADO NINGUN RECURSO.', [], false);
};

window.cerrarTerminalVehiculo = function() {
    window.__vehBomberosContextRequest = Date.now();
    if (loopEmbarcado) { clearInterval(loopEmbarcado); loopEmbarcado = null; }
    vehBomberosIncidentRefreshPending = false;
    let panelVeh = document.getElementById('panel-vehiculo-bomberos');
    if (panelVeh) { panelVeh.classList.add('hidden'); panelVeh.style.display = 'none'; }
    let tabletMain = document.getElementById('tablet-container');
    if (tabletMain) tabletMain.classList.remove('hidden');
    document.body.classList.add('hidden');
    document.body.style.display = '';
    fetch(`https://${GetParentResourceName()}/close`, { method: 'POST', body: JSON.stringify({}) }).catch(e => {});
};

window.cerrarSesionVehiculo = function() {
    miUnidadEmbarcada = null;
    vehBomberosTerminalContext = null;
    vehBomberosIncidentRefreshPending = false;
    incidenteEmbarcadoActual = null;
    incidentesAsignadosCache = [];
    ultimosIdsAsignados = ""; ultimosDatosAsignados = "";
    if (loopEmbarcado) { clearInterval(loopEmbarcado); loopEmbarcado = null; }
    window.cerrarTerminalVehiculo();
};

window.vehBomberosActiveTab = 'incidente';
window.vehBomberosMap = null;
window.vehBomberosMapMarker = null;
window.vehBomberosMapBounds = null;
window.vehBomberosMapCache = {};
window.vehBomberosMapRequests = {};

window.vehBomberosIncidentCoords = function(aviso) {
    if (!aviso) return null;
    let notes = {};
    try {
        notes = typeof aviso.notas === 'string' ? JSON.parse(aviso.notas) : (aviso.notas || {});
    } catch (_) {
        notes = {};
    }

    const candidates = [
        aviso.sige_pos, aviso.gemma_pos, aviso.gemmaPos, aviso.gps, aviso.gps_pos,
        aviso.coords, aviso.coordenadas, aviso.ubicacion_gps, aviso.position, aviso.cecop_map_position,
        notes.sige_pos, notes.gemma_pos, notes.gemmaPos, notes.gps, notes.gps_pos,
        notes.coords, notes.coordenadas, notes.ubicacion_gps, notes.position, notes.cecop_map_position
    ];
    if (Number.isFinite(Number(notes.x)) && Number.isFinite(Number(notes.y))) {
        candidates.push({ x: notes.x, y: notes.y, z: notes.z, street: notes.street || aviso.ubicacion });
    }

    for (let candidate of candidates) {
        if (!candidate) continue;
        if (typeof candidate === 'string') {
            try { candidate = JSON.parse(candidate); } catch (_) { candidate = null; }
        }
        if (!candidate) continue;
        if (Number.isFinite(Number(candidate.x)) && Number.isFinite(Number(candidate.y))) {
            return {
                x: Number(candidate.x),
                y: Number(candidate.y),
                z: Number(candidate.z || 0),
                street: candidate.street || aviso.ubicacion || 'UBICACION SIGE/TAS'
            };
        }
        if (Number.isFinite(Number(candidate.lng)) && Number.isFinite(Number(candidate.lat))) {
            return {
                x: Number(candidate.lng),
                y: Number(candidate.lat),
                z: Number(candidate.z || 0),
                street: candidate.street || aviso.ubicacion || 'UBICACION SIGE/TAS'
            };
        }
    }
    return null;
};

window.vehBomberosDrawMap = function(aviso) {
    const empty = document.getElementById('veh-bomberos-map-empty');
    const address = document.getElementById('veh-bomberos-map-address');
    const container = document.getElementById('veh-bomberos-map');
    const coords = window.vehBomberosIncidentCoords(aviso);

    if (address) address.textContent = (coords && coords.street) || (aviso && aviso.ubicacion) || 'SIN UBICACION DISPONIBLE';
    if (!container || typeof L === 'undefined') {
        if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
        return;
    }

    if (!window.vehBomberosMap) {
        window.vehBomberosMap = L.map('veh-bomberos-map', {
            crs: L.CRS.Simple,
            minZoom: -2,
            maxZoom: 3,
            zoomControl: true,
            attributionControl: false
        });
        window.vehBomberosMapBounds = typeof window.sigeGpsBounds === 'function'
            ? window.sigeGpsBounds()
            : [[-5115.5, -6634.2], [9996.0, 5043.0]];
        L.imageOverlay('img/mapa.jpg', window.vehBomberosMapBounds).addTo(window.vehBomberosMap);
        window.vehBomberosMap.fitBounds(window.vehBomberosMapBounds, { animate: false });
    }

    if (window.vehBomberosMapMarker) {
        window.vehBomberosMap.removeLayer(window.vehBomberosMapMarker);
        window.vehBomberosMapMarker = null;
    }

    const point = coords
        ? (typeof window.sigeGpsToMapPoint === 'function' ? window.sigeGpsToMapPoint(coords) : [coords.y, coords.x])
        : null;
    if (!point) {
        if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
        window.vehBomberosMap.invalidateSize({ pan: false });
        window.vehBomberosMap.fitBounds(window.vehBomberosMapBounds, { animate: false });
        return;
    }

    if (empty) { empty.classList.add('hidden'); empty.classList.remove('flex'); }
    const rawId = aviso && aviso.id ? String(aviso.id) : 'AVISO';
    const safeId = typeof window.sigeEscapeHtml === 'function'
        ? window.sigeEscapeHtml(rawId)
        : rawId.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
    const icon = L.divIcon({
        className: '',
        iconSize: [42, 54],
        iconAnchor: [21, 48],
        html: `<div style="position:relative;width:42px;height:54px;">
            <div style="position:absolute;left:50%;bottom:43px;transform:translateX(-50%);padding:2px 6px;background:#ffffff;border:1px solid #7f1d1d;color:#7f1d1d;font:700 11px Arial;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.35);">${safeId}</div>
            <div style="position:absolute;left:8px;top:9px;width:27px;height:27px;background:#b91c1c;border:3px solid #ffffff;transform:rotate(-45deg);border-radius:50% 50% 50% 0;box-shadow:0 1px 4px rgba(0,0,0,.55);"></div>
            <i class="fa-solid fa-fire" style="position:absolute;left:15px;top:15px;color:#ffffff;font-size:13px;z-index:2;"></i>
        </div>`
    });
    window.vehBomberosMapMarker = L.marker(point, { icon, interactive: false }).addTo(window.vehBomberosMap);

    const centerMap = function() {
        window.vehBomberosMap.invalidateSize({ pan: false });
        window.vehBomberosMap.setView(point, 1, { animate: false });
    };
    centerMap();
    setTimeout(centerMap, 100);
};

window.renderizarMapaVehiculoBomberos = function(aviso, forceServer) {
    if (!aviso || !aviso.id) {
        window.vehBomberosDrawMap(null);
        return;
    }

    const incidentId = String(aviso.id);
    const cached = window.vehBomberosMapCache[incidentId];
    const cacheValid = cached && (Date.now() - Number(cached.loadedAt || 0)) < 10000;
    if (cacheValid && forceServer !== true) {
        window.vehBomberosDrawMap(cached.incident);
        return;
    }

    window.vehBomberosDrawMap(cached ? cached.incident : aviso);
    if (window.vehBomberosMapRequests[incidentId]) return;
    window.vehBomberosMapRequests[incidentId] = true;

    fetch(`https://${GetParentResourceName()}/sitremCbcmGetIncidentMap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ id: incidentId })
    })
        .then(response => response.json())
        .then(result => {
            if (!result || result.ok !== true || !result.incident) return;
            const serverIncident = result.incident;
            if (result.position) {
                serverIncident.sige_pos = result.position;
                serverIncident.coords = result.position;
                serverIncident.cecop_map_position = result.position;
                if (serverIncident.notas && typeof serverIncident.notas === 'object') {
                    serverIncident.notas.cecop_map_position = result.position;
                }
            }
            const merged = Object.assign({}, aviso, serverIncident);
            window.vehBomberosMapCache[incidentId] = { incident: merged, loadedAt: Date.now() };

            const cacheIndex = incidentesAsignadosCache.findIndex(item => String(item.id) === incidentId);
            if (cacheIndex !== -1) incidentesAsignadosCache[cacheIndex] = Object.assign({}, incidentesAsignadosCache[cacheIndex], merged);
            if (window.vehBomberosActiveTab === 'mapa' && String(incidenteEmbarcadoActual) === incidentId) {
                window.vehBomberosDrawMap(merged);
            }
        })
        .catch(() => {})
        .finally(() => { delete window.vehBomberosMapRequests[incidentId]; });
};

window.vehBomberosSetTab = function(tab) {
    const showMap = tab === 'mapa';
    window.vehBomberosActiveTab = showMap ? 'mapa' : 'incidente';
    const mapPane = document.getElementById('veh-bomberos-map-pane');
    const incidentButton = document.getElementById('veh-tab-incidente');
    const mapButton = document.getElementById('veh-tab-mapa');

    if (mapPane) {
        mapPane.classList.toggle('hidden', !showMap);
        mapPane.classList.toggle('flex', showMap);
    }
    if (incidentButton) {
        incidentButton.style.backgroundColor = showMap ? '#334155' : '#b91c1c';
        incidentButton.style.borderColor = showMap ? '#0f172a' : '#7f1d1d';
    }
    if (mapButton) {
        mapButton.style.backgroundColor = showMap ? '#b91c1c' : '#334155';
        mapButton.style.borderColor = showMap ? '#7f1d1d' : '#0f172a';
    }

    if (showMap) {
        const aviso = incidentesAsignadosCache.find(item => String(item.id) === String(incidenteEmbarcadoActual));
        requestAnimationFrame(() => window.renderizarMapaVehiculoBomberos(aviso || null, true));
    }
};

window.entrarTerminalVehiculoLegacy = function() {
    let sel = document.getElementById('veh-select-indicativo').value;
    if (!sel || sel === "" || sel === "NO HAY UNIDADES ACTIVAS") { window.mostrarNotificacion("Selecciona un indicativo activo válido.", "error"); return; }
    miUnidadEmbarcada = sel.trim();
    document.getElementById('veh-bomberos-login').classList.add('hidden');
    document.getElementById('veh-bomberos-ui').classList.remove('hidden');
    document.getElementById('veh-mi-indicativo').innerText = miUnidadEmbarcada;
    window.vehBomberosSetTab('incidente');
    window.mostrarNotificacion("Sesión iniciada: " + miUnidadEmbarcada, "exito");

    if (loopEmbarcado) clearInterval(loopEmbarcado);
    loopEmbarcado = setInterval(window.rastrearIncidenteCECOP, 1000);
    window.rastrearIncidenteCECOP(); 
};

window.entrarTerminalVehiculo = async function() {
    const select = document.getElementById('veh-select-indicativo');
    const selected = String(select && select.value || '').trim();
    if (!vehBomberosTerminalContext || vehBomberosTerminalContext.mode !== 'park') {
        window.vehBomberosPrepareOpen();
        return;
    }
    if (!selected) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Selecciona un recurso del parque.', 'error');
        return;
    }

    const button = window.vehBomberosLoginButton();
    if (button) {
        button.disabled = true;
        button.textContent = 'CAMBIANDO RECURSO...';
        button.style.opacity = '0.55';
    }
    let result = null;
    try {
        result = await window.vehBomberosPost('sitremCbcmSelectVehicleResource', { resource: selected });
    } catch (_) {
        result = { ok: false, reason: 'No se ha podido actualizar el gestor de unidades.' };
    }
    if (!result || result.ok !== true || result.mode !== 'resource') {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion((result && result.reason) || 'No se pudo seleccionar el recurso.', 'error');
        }
        window.vehBomberosPrepareOpen();
        return;
    }
    window.vehBomberosOpenResource(result, true);
};

window.rastrearIncidenteCECOPLegacy = function() {
    incidentesAsignadosCache = [];
    let currentIdsArray = [];
    let dataTracker = ""; 

    for(let i=0; i<avisosTASLocal.length; i++) {
        let nData = { unidades_asignadas: [] };
        try { let notasStr = avisosTASLocal[i].notas; if (typeof notasStr === 'string') nData = JSON.parse(notasStr); else if (typeof notasStr === 'object') nData = notasStr; } catch(e) {}

        if(nData && nData.unidades_asignadas && Array.isArray(nData.unidades_asignadas)) {
            if(nData.unidades_asignadas.includes(miUnidadEmbarcada)) {
                incidentesAsignadosCache.push(avisosTASLocal[i]);
                currentIdsArray.push(avisosTASLocal[i].id);
                dataTracker += JSON.stringify(nData); 
            }
        }
    }

    let selectInci = document.getElementById('veh-select-incidente');
    let currentIds = currentIdsArray.join('-');

    if (currentIds !== ultimosIdsAsignados) {
        ultimosIdsAsignados = currentIds;
        if (incidentesAsignadosCache.length > 0) {
            let htmlOptions = '';
            incidentesAsignadosCache.forEach(av => { htmlOptions += `<option style="color: black; font-weight: bold;" value="${av.id}">AVISO #${av.id}</option>`; });
            if(selectInci) selectInci.innerHTML = htmlOptions;

            if (!currentIdsArray.includes(Number(incidenteEmbarcadoActual)) && !currentIdsArray.includes(String(incidenteEmbarcadoActual))) {
                incidenteEmbarcadoActual = incidentesAsignadosCache[0].id;
                if(selectInci) selectInci.value = incidenteEmbarcadoActual;
            }
        } else {
            if(selectInci) selectInci.innerHTML = '<option style="color: black; font-weight: bold;" value="">SIN AVISOS</option>';
            incidenteEmbarcadoActual = null;
        }
    }

    if (dataTracker !== ultimosDatosAsignados || currentIds !== ultimosIdsAsignados) {
        ultimosDatosAsignados = dataTracker;
        window.renderizarIncidenteEmbarcado();
    }
};

window.vehBomberosParseNotes = function(aviso) {
    if (!aviso) return {};
    if (aviso.notas && typeof aviso.notas === 'object') return aviso.notas;
    try { return JSON.parse(aviso.notas || '{}') || {}; } catch (_) { return {}; }
};

window.vehBomberosIncidentIsAssigned = function(aviso) {
    if (!aviso || !miUnidadEmbarcada) return false;
    if (typeof aviso.assignedToResource === 'boolean') return aviso.assignedToResource;
    const notes = window.vehBomberosParseNotes(aviso);
    const wanted = String(miUnidadEmbarcada).trim().toUpperCase().replace(/\s+/g, ' ');
    return (Array.isArray(notes.unidades_asignadas) ? notes.unidades_asignadas : []).some(unit =>
        String(unit || '').trim().toUpperCase().replace(/\s+/g, ' ') === wanted
    );
};

window.enviarClaveVehiculo = async function(clave) {
    const allowedKeys = ['C2', 'C3', 'C4', 'C5', 'C6'];
    if (!allowedKeys.includes(String(clave || '').toUpperCase()) || !incidenteEmbarcadoActual) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No hay un incidente seleccionado.', 'error');
        return;
    }

    const aviso = incidentesAsignadosCache.find(item => String(item.id) === String(incidenteEmbarcadoActual));
    if (!aviso || !window.vehBomberosIncidentIsAssigned(aviso)) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('Este incidente esta disponible solo para consulta.', 'error');
        }
        return;
    }

    document.querySelectorAll('#veh-bomberos-ui [data-veh-key]').forEach(button => { button.disabled = true; });
    let result = null;
    try {
        result = await window.vehBomberosPost('sitremCbcmSetVehicleIncidentKey', {
            id: aviso.id,
            key: String(clave).toUpperCase()
        });
    } catch (_) {
        result = { ok: false, reason: 'No se ha podido contactar con SITREM CECOP.' };
    }
    if (!result || result.ok !== true) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion((result && result.reason) || 'No se pudo registrar la clave.', 'error');
        }
        window.vehBomberosUpdateKeyState();
        return;
    }

    if (result.incident) {
        const index = incidentesAsignadosCache.findIndex(item => String(item.id) === String(result.incident.id));
        if (index !== -1) incidentesAsignadosCache[index] = Object.assign({}, incidentesAsignadosCache[index], result.incident, { assignedToResource: true });
    }
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Clave ' + clave + ' transmitida.', 'info');
    window.renderizarIncidenteEmbarcado();
    setTimeout(() => window.rastrearIncidenteCECOP(true), 250);
};

window.vehBomberosUpdateKeyState = function() {
    const incident = incidentesAsignadosCache.find(item => String(item.id) === String(incidenteEmbarcadoActual));
    const assigned = window.vehBomberosIncidentIsAssigned(incident);
    document.querySelectorAll('#veh-bomberos-ui [data-veh-key]').forEach(button => {
        button.disabled = !assigned;
        button.title = assigned ? 'Transmitir clave del recurso' : 'Este incidente esta disponible solo para consulta';
    });
};

window.vehBomberosApplyIncidents = function(rows) {
    const incidents = Array.isArray(rows) ? rows.slice() : [];
    incidents.sort((a, b) => {
        const assignedDifference = Number(window.vehBomberosIncidentIsAssigned(b)) - Number(window.vehBomberosIncidentIsAssigned(a));
        if (assignedDifference !== 0) return assignedDifference;
        const aTime = Date.parse(a && a.fecha || '') || 0;
        const bTime = Date.parse(b && b.fecha || '') || 0;
        return bTime - aTime;
    });

    const previousId = String(incidenteEmbarcadoActual || '');
    incidentesAsignadosCache = incidents;
    const currentIds = incidents.map(item => String(item.id));
    const dataTracker = incidents.map(item => {
        const notes = window.vehBomberosParseNotes(item);
        const log = Array.isArray(notes.log) ? notes.log : [];
        return [item.id, item.assignedToResource === true, item.ubicacion, JSON.stringify(notes.claves || {}), JSON.stringify(log[log.length - 1] || {})].join(':');
    }).join('|');
    const select = document.getElementById('veh-select-incidente');

    if (select && (currentIds.join('|') !== ultimosIdsAsignados || dataTracker !== ultimosDatosAsignados)) {
        select.innerHTML = '';
        incidents.forEach(incident => {
            const option = document.createElement('option');
            const priority = String(incident.prioridad == null ? '1' : incident.prioridad).replace(/^P/i, '');
            const assigned = window.vehBomberosIncidentIsAssigned(incident);
            const type = String(incident.tipo || 'SIN TIPIFICAR').replace(/\s+/g, ' ').slice(0, 54);
            option.value = String(incident.id);
            option.textContent = `P${priority} | ${incident.id} | ${assigned ? 'ASIGNADO' : 'CONSULTA'} | ${type}`;
            option.style.color = assigned ? '#b91c1c' : '#111827';
            option.style.fontWeight = 'bold';
            select.appendChild(option);
        });
        if (!incidents.length) {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'SIN AVISOS TAS EN LA ULTIMA HORA';
            select.appendChild(option);
        }
    }

    if (previousId && currentIds.includes(previousId)) {
        incidenteEmbarcadoActual = previousId;
    } else {
        const assigned = incidents.find(item => window.vehBomberosIncidentIsAssigned(item));
        incidenteEmbarcadoActual = (assigned || incidents[0] || {}).id || null;
    }
    if (select) select.value = incidenteEmbarcadoActual == null ? '' : String(incidenteEmbarcadoActual);
    ultimosIdsAsignados = currentIds.join('|');
    ultimosDatosAsignados = dataTracker;
    window.renderizarIncidenteEmbarcado();
    window.vehBomberosUpdateKeyState();
};

window.rastrearIncidenteCECOP = async function(force) {
    if (!miUnidadEmbarcada || vehBomberosIncidentRefreshPending) return;
    vehBomberosIncidentRefreshPending = true;
    try {
        const result = await window.vehBomberosPost('sitremCbcmGetVehicleTerminalIncidents', { force: force === true });
        if (!result || result.ok !== true) {
            if (result && result.context && result.context.mode !== 'resource') {
                miUnidadEmbarcada = null;
                window.vehBomberosPrepareOpen();
                return;
            }
            if (!incidentesAsignadosCache.length) {
                const tbody = document.getElementById('veh-inci-datos');
                if (tbody) tbody.innerHTML = `<tr><td colspan="2" class="p-8 text-center font-bold text-red-700">${(result && result.reason) || 'No se pudieron cargar los incidentes activos.'}</td></tr>`;
            }
            return;
        }

        const detectedResource = String(result.resource || '').trim();
        if (detectedResource && detectedResource !== String(miUnidadEmbarcada || '').trim()) {
            vehBomberosIncidentRefreshPending = false;
            window.vehBomberosOpenResource(result.context || { resource: detectedResource }, false);
            return;
        }
        if (result.context) vehBomberosTerminalContext = result.context;
        window.vehBomberosApplyIncidents(result.incidents || []);
    } catch (_) {
        if (!incidentesAsignadosCache.length) {
            const tbody = document.getElementById('veh-inci-datos');
            if (tbody) tbody.innerHTML = '<tr><td colspan="2" class="p-8 text-center font-bold text-red-700">SIN CONEXION CON SITREM CECOP</td></tr>';
        }
    } finally {
        vehBomberosIncidentRefreshPending = false;
    }
};

window.cambiarIncidenteEmbarcado = function() {
    let selectInci = document.getElementById('veh-select-incidente');
    if(selectInci && selectInci.value !== "") {
        incidenteEmbarcadoActual = selectInci.value;
        window.renderizarIncidenteEmbarcado();
        window.vehBomberosUpdateKeyState();
    }
};

window.renderizarIncidenteEmbarcado = function() {
    let tbody = document.getElementById('veh-inci-datos');
    let avisoObj = incidentesAsignadosCache.find(a => String(a.id) === String(incidenteEmbarcadoActual));

    if(avisoObj) {
        let nData = window.vehBomberosParseNotes(avisoObj);
        
        document.getElementById('veh-inci-ubi').innerText = avisoObj.ubicacion || "N/A";
        if (window.vehBomberosActiveTab === 'mapa') window.renderizarMapaVehiculoBomberos(avisoObj);
        const assignedToCurrentResource = window.vehBomberosIncidentIsAssigned(avisoObj);
        let misClaves = null; if(assignedToCurrentResource && nData.claves) misClaves = nData.claves[miUnidadEmbarcada];
        let ultimaClaveTxt = assignedToCurrentResource ? "NINGUNA" : "SOLO CONSULTA";
        
        if(misClaves) {
            if(misClaves.C6) ultimaClaveTxt = `C6 (${misClaves.C6})`;
            else if(misClaves.C5) ultimaClaveTxt = `C5 (${misClaves.C5})`;
            else if(misClaves.C4) ultimaClaveTxt = `C4 (${misClaves.C4})`;
            else if(misClaves.C3) ultimaClaveTxt = `C3 (${misClaves.C3})`;
            else if(misClaves.C2) ultimaClaveTxt = `C2 (${misClaves.C2})`;
        }
        let txtClaveEl = document.getElementById('veh-ultima-clave');
        if(txtClaveEl) txtClaveEl.innerText = "ÚLTIMA: " + ultimaClaveTxt;

        tbody.innerHTML = '';
        if(nData && nData.log && Array.isArray(nData.log) && nData.log.length > 0) {
            nData.log.forEach(l => {
                let autorColor = l.author.includes("Vehículo") ? "color: #b91c1c;" : "color: #1e293b;";
                tbody.insertAdjacentHTML('afterbegin', `<tr style="border-bottom: 1px solid #e2e8f0;"><td class="p-3 w-3/4 leading-tight"><span class="text-[10px] font-black mr-2 uppercase tracking-widest" style="${autorColor}">${l.author || 'Sistema'}:</span> <span class="text-xs font-bold" style="color: #334155;">${l.text || ''}</span></td><td class="p-3 w-1/4 text-center font-mono text-[10px] font-bold" style="color: #64748b; border-left: 1px solid #e2e8f0;">${l.time || ''}</td></tr>`);
            });
        } else { tbody.innerHTML = '<tr><td colspan="2" class="p-6 text-center italic" style="color: #94a3b8;">Sin datos de coordinación por el momento.</td></tr>'; }
    } else {
        let txtClaveEl = document.getElementById('veh-ultima-clave');
        if(txtClaveEl) txtClaveEl.innerText = "ÚLTIMA: NINGUNA";
        document.getElementById('veh-inci-ubi').innerText = "PATRULLA / BASE";
        if (window.vehBomberosActiveTab === 'mapa') window.renderizarMapaVehiculoBomberos(null);
        tbody.innerHTML = '<tr><td colspan="2" class="p-12 text-center italic text-lg font-bold" style="color: #94a3b8;"><i class="fa-solid fa-satellite-dish animate-pulse mr-2" style="color: #f87171;"></i> ESPERANDO ASIGNACIÓN DEL CECOP...</td></tr>';
    }
};
// =================================================================
// LÓGICA DEL MENÚ CIUDADANO (/112 APP CIVIL)
// =================================================================

window.abrirPanelCivil = function() {
    let tablet = document.getElementById('tablet-container');
    if(tablet) {
        tablet.classList.add('hidden');
        tablet.style.removeProperty('visibility');
    }

    let panelCivil = document.getElementById('panel-civil');
    if(panelCivil) {
        panelCivil.classList.remove('hidden');
        panelCivil.style.removeProperty('visibility');
        panelCivil.style.removeProperty('pointer-events');
    }

    window.__civilPendingNotice = null;
    window.__civilSendingNotice = false;
    [
        'civil-nombre', 'civil-telefono', 'civil-ubicacion', 'civil-numero',
        'civil-bloque', 'civil-escalera', 'civil-piso', 'civil-puerta',
        'civil-observaciones-ubicacion', 'civil-descripcion'
    ].forEach(id => {
        const field = document.getElementById(id);
        if (field) field.value = '';
    });
    if(document.getElementById('civil-municipio')) document.getElementById('civil-municipio').value = 'MADRID';
    if(document.getElementById('civil-tipo-lugar')) document.getElementById('civil-tipo-lugar').value = 'VIA PUBLICA';
    if(document.getElementById('civil-tipo-via')) document.getElementById('civil-tipo-via').value = 'CALLE';
    if(document.getElementById('civil-tipo-numero')) document.getElementById('civil-tipo-numero').value = 'NUM';
    const noPatientsField = document.getElementById('civil-no-patients');
    const patientCountField = document.getElementById('civil-patient-count');
    if (noPatientsField) noPatientsField.checked = false;
    if (patientCountField) {
        patientCountField.value = '1';
        patientCountField.disabled = false;
    }

    if(document.getElementById('chk-civil-ambulancia')) document.getElementById('chk-civil-ambulancia').checked = false;
    if(document.getElementById('chk-civil-bomberos')) document.getElementById('chk-civil-bomberos').checked = false;

    const mainStep = document.getElementById('civil-main-step');
    const patientsStep = document.getElementById('civil-patients-step');
    const patientList = document.getElementById('civil-patients-list');
    const generatedConfirmation = document.getElementById('civil-generated-confirmation');
    if (mainStep) mainStep.classList.remove('hidden');
    if (patientsStep) patientsStep.classList.add('hidden');
    if (patientList) patientList.innerHTML = '';
    if (generatedConfirmation) generatedConfirmation.classList.add('hidden');
    const mainButton = document.getElementById('btn-enviar-civil');
    const patientsButton = document.getElementById('btn-enviar-civil-pacientes');
    if (mainButton) {
        mainButton.disabled = false;
        mainButton.innerHTML = 'ENVIAR AVISO';
        mainButton.classList.remove('opacity-60', 'cursor-not-allowed');
    }
    if (patientsButton) {
        patientsButton.disabled = false;
        patientsButton.innerHTML = 'GUARDAR PACIENTES';
        patientsButton.classList.remove('opacity-60', 'cursor-not-allowed');
    }
    window.actualizarCamposDomicilioCivil();
    window.actualizarFlujoSanitarioCivil();
};

window.cerrarPanelCivil = function() {
    let panelCivil = document.getElementById('panel-civil');
    if(panelCivil) panelCivil.classList.add('hidden');
    const generatedConfirmation = document.getElementById('civil-generated-confirmation');
    if (generatedConfirmation) generatedConfirmation.classList.add('hidden');

    window.__civilPendingNotice = null;
    window.__civilSendingNotice = false;

    // ¡LA SOLUCIÓN! En vez de forzar a abrir la tablet, ocultamos la pantalla entera
    document.body.classList.add('hidden');
    document.body.style.display = '';
    
    // Le decimos al servidor que cierre la interfaz para recuperar el ratón
    fetch(`https://${GetParentResourceName()}/close`, { method: 'POST', body: JSON.stringify({}) }).catch(e => {});
};

const mdtCivilValue = function(id) {
    const field = document.getElementById(id);
    return field ? String(field.value || '').trim() : '';
};

const mdtEscapeCivilHtml = function(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    })[character]);
};

window.actualizarCamposDomicilioCivil = function() {
    const fields = document.getElementById('civil-domicilio-fields');
    if (!fields) return;
    fields.classList.toggle('hidden', mdtCivilValue('civil-tipo-lugar') !== 'DOMICILIO');
};

window.actualizarFlujoSanitarioCivil = function() {
    const ambulance = document.getElementById('chk-civil-ambulancia');
    const button = document.getElementById('btn-enviar-civil');
    if (button && !window.__civilSendingNotice) {
        button.innerHTML = ambulance && ambulance.checked ? 'CONTINUAR' : 'ENVIAR AVISO';
    }
};

window.mostrarConfirmacionAvisoCivil = function() {
    const confirmation = document.getElementById('civil-generated-confirmation');
    if (!confirmation) {
        window.continuarAvisoCivilPacientes();
        return;
    }

    confirmation.classList.remove('hidden');
    const continueButton = document.getElementById('civil-generated-confirmation-continue');
    if (continueButton) setTimeout(() => continueButton.focus(), 0);
};

window.continuarAvisoCivilPacientes = function() {
    const confirmation = document.getElementById('civil-generated-confirmation');
    const mainStep = document.getElementById('civil-main-step');
    const patientsStep = document.getElementById('civil-patients-step');
    if (confirmation) confirmation.classList.add('hidden');
    if (mainStep) mainStep.classList.add('hidden');
    if (patientsStep) patientsStep.classList.remove('hidden');
    window.renderPacientesCivil();
};

const mdtParseCivilStreet = function(rawValue) {
    let name = String(rawValue || '')
        .replace(/\s*\|\s*AVISO DESDE APP.*$/i, '')
        .trim();
    let type = '';
    const prefixes = [
        [/^(?:AVENIDA|AVDA\.?|AV\.?)\s+/i, 'AVENIDA'],
        [/^ACCESO\s+/i, 'ACCESO'],
        [/^(?:CALLE|C\/)\s*/i, 'CALLE'],
        [/^(?:CAÑADA|CANADA)\s+/i, 'CAÑADA'],
        [/^CAMINO\s+/i, 'CAMINO'],
        [/^(?:CARRETERA|CTRA\.?)\s+/i, 'CARRETERA'],
        [/^PASEO\s+/i, 'PASEO'],
        [/^(?:PLAZA|PZA\.?)\s+/i, 'PLAZA'],
        [/^RONDA\s+/i, 'RONDA'],
        [/^TERMINAL\s+/i, 'TERMINAL'],
        [/^(?:TRAVESIA|TRAVESÍA)\s+/i, 'TRAVESIA']
    ];

    for (const prefix of prefixes) {
        if (prefix[0].test(name)) {
            type = prefix[1];
            name = name.replace(prefix[0], '').trim();
            break;
        }
    }

    return { type, name };
};

const mdtReadCivilPatientRows = function() {
    const container = document.getElementById('civil-patients-list');
    if (!container) return [];
    return Array.from(container.querySelectorAll('[data-civil-patient-index]')).map(row => {
        const read = field => {
            const input = row.querySelector(`[data-patient-field="${field}"]`);
            return input ? String(input.value || '') : '';
        };
        return {
            name: read('name'),
            surnameOne: read('surnameOne'),
            surnameTwo: read('surnameTwo'),
            dni: mdtNormalizeCivilDni(read('dni')),
            phone: read('phone'),
            age: read('age'),
            ageUnit: read('ageUnit'),
            sex: read('sex'),
            description: read('description')
        };
    });
};

const mdtNormalizeCivilDni = function(value) {
    const clean = String(value || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    let normalized = '';
    for (const character of clean) {
        if (normalized.length < 8) {
            if (/\d/.test(character)) normalized += character;
            continue;
        }
        if (/^[A-Z]$/.test(character)) {
            normalized += character;
            break;
        }
    }
    return normalized;
};

window.normalizarDniPacienteCivil = function(input) {
    if (!input) return '';
    input.value = mdtNormalizeCivilDni(input.value);
    return input.value;
};

window.actualizarSinPacientesCivil = function() {
    const noPatients = document.getElementById('civil-no-patients');
    const countField = document.getElementById('civil-patient-count');
    if (!countField) return;
    countField.disabled = Boolean(noPatients && noPatients.checked);
    countField.value = countField.disabled ? '0' : (Number(countField.value) > 0 ? countField.value : '1');
    window.renderPacientesCivil();
};

window.renderPacientesCivil = function() {
    const countField = document.getElementById('civil-patient-count');
    const container = document.getElementById('civil-patients-list');
    if (!countField || !container) return;

    const noPatients = document.getElementById('civil-no-patients');
    if (noPatients && noPatients.checked) {
        countField.disabled = true;
        countField.value = '0';
        container.innerHTML = '<div class="border border-slate-300 bg-slate-100 p-4 text-center text-xs font-black text-slate-600">NO HAY PACIENTES EN ESTE INCIDENTE</div>';
        return;
    }
    countField.disabled = false;

    const previous = mdtReadCivilPatientRows();
    if (String(countField.value || '').trim() === '') return;
    const parsed = Math.floor(Number(countField.value));
    const count = Number.isFinite(parsed) ? Math.min(20, Math.max(1, parsed)) : 1;
    countField.value = String(count);

    container.innerHTML = Array.from({ length: count }, (_, index) => {
        const patient = previous[index] || {};
        const sex = String(patient.sex || '').toUpperCase();
        return `
            <div data-civil-patient-index="${index}" class="border border-slate-300 bg-slate-50 rounded p-3">
                <div class="flex items-center gap-2 mb-2 text-xs font-black text-red-700 uppercase">
                    <i class="fa-solid fa-user-injured"></i> Paciente ${index + 1}
                </div>
                <div class="grid grid-cols-3 gap-2">
                    <input data-patient-field="name" maxlength="80" value="${mdtEscapeCivilHtml(patient.name)}" placeholder="Nombre" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                    <input data-patient-field="surnameOne" maxlength="80" value="${mdtEscapeCivilHtml(patient.surnameOne)}" placeholder="Apellido 1" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                    <input data-patient-field="surnameTwo" maxlength="80" value="${mdtEscapeCivilHtml(patient.surnameTwo)}" placeholder="Apellido 2" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                </div>
                <div class="grid grid-cols-[1fr_1fr_90px_110px_150px] gap-2 mt-2">
                    <input data-patient-field="dni" maxlength="9" inputmode="text" pattern="[0-9]{8}[A-Za-z]" oninput="window.normalizarDniPacienteCivil(this)" value="${mdtEscapeCivilHtml(mdtNormalizeCivilDni(patient.dni))}" placeholder="DNI" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500 uppercase">
                    <input data-patient-field="phone" maxlength="30" value="${mdtEscapeCivilHtml(patient.phone)}" placeholder="Teléfono" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                    <input data-patient-field="age" type="number" min="0" max="999" value="${mdtEscapeCivilHtml(patient.age)}" placeholder="Edad" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                    <select data-patient-field="ageUnit" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                        <option value="AÑOS" ${String(patient.ageUnit || 'AÑOS').toUpperCase() === 'AÑOS' ? 'selected' : ''}>AÑOS</option>
                        <option value="MESES" ${String(patient.ageUnit || '').toUpperCase() === 'MESES' ? 'selected' : ''}>MESES</option>
                        <option value="DÍAS" ${String(patient.ageUnit || '').toUpperCase() === 'DÍAS' ? 'selected' : ''}>DÍAS</option>
                    </select>
                    <select data-patient-field="sex" class="p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500">
                        <option value="" ${sex === '' ? 'selected' : ''}>Sexo</option>
                        <option value="MUJER" ${sex === 'MUJER' ? 'selected' : ''}>MUJER</option>
                        <option value="HOMBRE" ${sex === 'HOMBRE' ? 'selected' : ''}>HOMBRE</option>
                        <option value="DESCONOCIDO" ${sex === 'DESCONOCIDO' ? 'selected' : ''}>DESCONOCIDO</option>
                    </select>
                </div>
                <textarea data-patient-field="description" maxlength="1000" placeholder="Descripción" class="mt-2 w-full h-14 p-2 bg-white border border-slate-300 rounded text-xs font-bold outline-none focus:border-red-500 resize-none">${mdtEscapeCivilHtml(patient.description)}</textarea>
            </div>`;
    }).join('');
};

window.volverAvisoCivil = function() {
    window.__civilPendingNotice = null;
    const mainStep = document.getElementById('civil-main-step');
    const patientsStep = document.getElementById('civil-patients-step');
    if (mainStep) mainStep.classList.remove('hidden');
    if (patientsStep) patientsStep.classList.add('hidden');
};

window.mdtObtenerGpsSigeActual = function(fallbackStreet) {
    let gps = window.coordenadasActualesGPS;
    if (!gps || !Number.isFinite(Number(gps.x)) || !Number.isFinite(Number(gps.y))) return null;
    return {
        x: Number(gps.x),
        y: Number(gps.y),
        z: Number(gps.z || 0),
        street: gps.street || fallbackStreet || 'UBICACION SIGE',
        origen: 'sige'
    };
};

window.mdtSolicitarUbicacion112Actual = function() {
    if (typeof GetParentResourceName === 'undefined') return Promise.resolve(null);
    return fetch(`https://${GetParentResourceName()}/app112SolicitarGps`, {
        method: 'POST',
        body: JSON.stringify({})
    })
        .then(response => response.json())
        .then(data => {
            if (!data || data.ok === false || !Number.isFinite(Number(data.x)) || !Number.isFinite(Number(data.y))) return null;
            return {
                x: Number(data.x),
                y: Number(data.y),
                z: Number(data.z || 0),
                heading: Number(data.heading || 0),
                street: data.street || 'Calle sin nombre',
                origen: data.origen || 'app112',
                src: data.src
            };
        })
        .catch(() => null);
};

window.mdtSyncTasIncomingCalls = function() {
    let source = document.getElementById('incoming-calls');
    let target = document.getElementById('tas-incoming-calls');
    if (!source || !target) return;
    target.innerHTML = source.innerHTML.replace(/\sid="/g, ' data-mirror-id="');
};

window.mdtInitTasIncomingMirror = function() {
    let source = document.getElementById('incoming-calls');
    if (!source || window.__tasIncomingMirror) return;
    window.__tasIncomingMirror = new MutationObserver(() => window.mdtSyncTasIncomingCalls());
    window.__tasIncomingMirror.observe(source, { childList: true, subtree: true, characterData: true });
    window.mdtSyncTasIncomingCalls();
};
setTimeout(() => window.mdtInitTasIncomingMirror(), 1000);

window.enviarAvisoCivil = async function() {
    let nombre = document.getElementById('civil-nombre') ? document.getElementById('civil-nombre').value.trim() : "";
    let telefono = document.getElementById('civil-telefono') ? document.getElementById('civil-telefono').value.trim() : "";
    let ubicacion = document.getElementById('civil-ubicacion') ? document.getElementById('civil-ubicacion').value.trim() : "";
    let descripcion = document.getElementById('civil-descripcion') ? document.getElementById('civil-descripcion').value.trim() : "";
    const tipoLugar = mdtCivilValue('civil-tipo-lugar') || 'VIA PUBLICA';
    const tipoVia = mdtCivilValue('civil-tipo-via') || 'CALLE';
    const tipoNumero = mdtCivilValue('civil-tipo-numero') || 'NUM';
    const numero = mdtCivilValue('civil-numero');
    const esDomicilio = tipoLugar === 'DOMICILIO';
    const bloque = esDomicilio ? mdtCivilValue('civil-bloque') : '';
    const escalera = esDomicilio ? mdtCivilValue('civil-escalera') : '';
    const piso = esDomicilio ? mdtCivilValue('civil-piso') : '';
    const puerta = esDomicilio ? mdtCivilValue('civil-puerta') : '';
    const observacionesUbicacion = mdtCivilValue('civil-observaciones-ubicacion');
    
    let municipioSelect = document.getElementById('civil-municipio');
    let municipioVal = municipioSelect ? municipioSelect.value : "MADRID";
    let municipioTexto = municipioSelect ? municipioSelect.options[municipioSelect.selectedIndex].text : "MADRID";

    if (nombre === '') nombre = "Ciudadano Anónimo";

    let gpsSige = await window.mdtSolicitarUbicacion112Actual();
    if (!gpsSige) gpsSige = window.mdtObtenerGpsSigeActual(ubicacion || 'UBICACION APP');
    if (telefono === '') telefono = String((gpsSige && gpsSige.src) || '').trim();
    if (ubicacion === '' && gpsSige && gpsSige.street) {
        ubicacion = gpsSige.street;
    }

    if (ubicacion === '' || descripcion === '') {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Debes indicar la ubicación y qué está pasando.", "error");
        return;
    }

    const viaIntroducida = mdtParseCivilStreet(ubicacion);
    const via = { type: tipoVia, name: viaIntroducida.name };
    const direccionPartes = [];
    if (via.type) direccionPartes.push(via.type);
    if (via.name) direccionPartes.push(via.name);
    if (numero) direccionPartes.push(tipoNumero, numero);
    if (bloque) direccionPartes.push('BLOQ', bloque);
    if (escalera) direccionPartes.push('ESC', escalera);
    if (piso) direccionPartes.push('PISO', piso);
    if (puerta) direccionPartes.push('PUERTA', puerta);
    ubicacion = direccionPartes.join(' ').replace(/\s+/g, ' ').trim();

    let agenciasInvolucradas = ["Madrid 112"]; 
    
    let chkAmb = document.getElementById('chk-civil-ambulancia');
    let chkBom = document.getElementById('chk-civil-bomberos');

    // =======================================================
    // EL CEREBRO: FILTRO DE AGENCIAS SEGÚN EL MUNICIPIO
    // =======================================================
    if (chkAmb && chkAmb.checked) { 
        if (municipioVal === "MADRID") { agenciasInvolucradas.push("SAMUR-PC", "SUMMA 112"); }
        else { agenciasInvolucradas.push("SUMMA 112"); }
    }
    
    if (chkBom && chkBom.checked) { 
        if (municipioVal === "MADRID") { agenciasInvolucradas.push("BOMBEROS AYTO"); }
        else { agenciasInvolucradas.push("BOMBEROS C.M"); }
    }
    // =======================================================

    if (agenciasInvolucradas.length === 1) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Debes seleccionar al menos un servicio.", "error");
        return;
    }

    let d = new Date();
    const madridDateParts = new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Europe/Madrid'
    }).formatToParts(d).reduce((parts, part) => {
        parts[part.type] = part.value;
        return parts;
    }, {});
    let timeStr = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', second: '2-digit', hour12: false, timeZone: 'Europe/Madrid'});
    const dateStr = `${madridDateParts.day}/${madridDateParts.month}/${madridDateParts.year}`;
    const dateTimeStr = `${dateStr} ${timeStr}`;
    
    const appCivilToken = `app112-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    let datosAviso = {
        tipo: "EMERGENCIA APP", // Lo dejamos limpio y profesional
        agencias: agenciasInvolucradas,
        operador: "APP 112 AUTOMÁTICA",
        telefono_alertante: telefono,
        nombre_alertante: nombre,
        ubicacion: ubicacion,
        acceso: "",
        prioridad: "1",
        hora: timeStr,
        hora_llamada: timeStr,
        hora_aviso: timeStr,
        fecha: dateStr,
        fecha_hora: dateTimeStr,
        seguimiento: {
            log: [{ time: timeStr, dateTime: dateTimeStr, author: "CIUDADANO", text: descripcion }],
            comentarios_op: descripcion,
            sitrem_medical_resolution: descripcion,
            sitrem_cause: "OTRAS CAUSAS",
            states: {},
            municipio: municipioTexto.toUpperCase(),
            entorno: tipoLugar,
            tipo_lugar: tipoLugar,
            sitrem_place_type: tipoLugar,
            sitrem_street_type: via.type,
            sitrem_street_name: via.name.toUpperCase(),
            sitrem_number_type: tipoNumero === 'NUM' ? 'NUM.' : 'KM',
            sitrem_street_number: numero.toUpperCase(),
            sitrem_block: bloque.toUpperCase(),
            sitrem_stair: escalera.toUpperCase(),
            sitrem_floor: piso.toUpperCase(),
            sitrem_door: puerta.toUpperCase(),
            sitrem_location_observations: observacionesUbicacion,
            observaciones_ubicacion: observacionesUbicacion,
            prioridad: "1",
            telefono: telefono,
            nombre: nombre,
            hora: timeStr,
            hora_llamada: timeStr,
            hora_aviso: timeStr,
            sitrem_call_time: timeStr,
            fecha: dateStr,
            fecha_hora: dateTimeStr,
            fecha_creacion: dateTimeStr,
            createdAt: dateTimeStr,
            sitrem_call_datetime: dateTimeStr,
            origen_id: "APP_CIVIL",
            app_civil_token: appCivilToken
        }
    };

    gpsSige = gpsSige || window.mdtObtenerGpsSigeActual(ubicacion);
    if (gpsSige) {
        datosAviso.seguimiento.sige_pos = gpsSige;
        datosAviso.seguimiento.gemma_pos = gpsSige;
        datosAviso.seguimiento.gps = gpsSige;
        datosAviso.seguimiento.gps_pos = gpsSige;
        datosAviso.seguimiento.coords = gpsSige;
        datosAviso.seguimiento.coordenadas = gpsSige;
    }

    agenciasInvolucradas.forEach(ag => {
        datosAviso.seguimiento.states[ag] = { estado: "Asignado", comentario: "Activado por Ciudadano", cambio: timeStr };
    });

    if (chkAmb && chkAmb.checked) {
        await window.mdtCrearAvisoCivilSanitario(datosAviso);
        return;
    }

    await window.mdtTransmitirAvisoCivil(datosAviso);
};

window.mdtCrearAvisoCivilSanitario = async function(datosAviso) {
    if (window.__civilSendingNotice || !datosAviso || !datosAviso.seguimiento) return;
    window.__civilSendingNotice = true;

    const button = document.getElementById('btn-enviar-civil');
    const originalText = button ? button.innerHTML : 'CONTINUAR';
    if (button) {
        button.disabled = true;
        button.innerHTML = 'ACTIVANDO...';
        button.classList.add('opacity-60', 'cursor-not-allowed');
    }

    try {
        const response = await fetch(`https://${GetParentResourceName()}/emitirAvisoTAS`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(datosAviso)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        window.__civilPendingNotice = {
            token: String(datosAviso.seguimiento.app_civil_token || '')
        };
        window.__civilSendingNotice = false;
        if (button) {
            button.disabled = false;
            button.innerHTML = originalText;
            button.classList.remove('opacity-60', 'cursor-not-allowed');
        }

        window.mostrarConfirmacionAvisoCivil();
    } catch (error) {
        window.__civilSendingNotice = false;
        if (button) {
            button.disabled = false;
            button.innerHTML = originalText;
            button.classList.remove('opacity-60', 'cursor-not-allowed');
        }
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('No se ha podido activar el aviso.', 'error');
        }
    }
};

window.confirmarPacientesCivil = async function() {
    const pendiente = window.__civilPendingNotice;
    const appCivilToken = pendiente && String(pendiente.token || '').trim();
    if (!appCivilToken) {
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('No se ha podido identificar el aviso ya enviado.', 'error');
        }
        return;
    }

    const noPatients = Boolean(document.getElementById('civil-no-patients')?.checked);
    const createdAtEpoch = Math.floor(Date.now() / 1000);
    const createdAt = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
    const pacientes = (noPatients ? [] : mdtReadCivilPatientRows()).map((patient, index) => {
        const cleanAge = String(patient.age || '').replace(/\D/g, '').slice(0, 3);
        const requestedAgeUnit = String(patient.ageUnit || 'AÑOS').trim().toUpperCase();
        const ageUnit = ['AÑOS', 'MESES', 'DÍAS'].includes(requestedAgeUnit) ? requestedAgeUnit : 'AÑOS';
        return {
            id: `app112-${Date.now()}-${index + 1}`,
            name: String(patient.name || '').trim().toUpperCase() || `DESCONOCIDO${index + 1}`,
            surnameOne: String(patient.surnameOne || '').trim().toUpperCase(),
            surnameTwo: String(patient.surnameTwo || '').trim().toUpperCase(),
            dni: mdtNormalizeCivilDni(patient.dni),
            phone: String(patient.phone || '').trim(),
            age: cleanAge,
            ageUnit,
            sex: String(patient.sex || '').trim().toUpperCase() || 'DESCONOCIDO',
            description: String(patient.description || '').trim(),
            createdAtEpoch,
            createdAt,
            source: 'APP_CIVIL'
        };
    });

    await window.mdtActualizarPacientesAvisoCivil(appCivilToken, pacientes, noPatients);
};

window.mdtActualizarPacientesAvisoCivil = async function(appCivilToken, pacientes, noPatients = false) {
    if (window.__civilSendingNotice || !appCivilToken) return;
    window.__civilSendingNotice = true;

    const button = document.getElementById('btn-enviar-civil-pacientes');
    const originalText = button ? button.innerHTML : 'GUARDAR PACIENTES';
    if (button) {
        button.disabled = true;
        button.innerHTML = 'ACTUALIZANDO...';
        button.classList.add('opacity-60', 'cursor-not-allowed');
    }

    try {
        const response = await fetch(`https://${GetParentResourceName()}/actualizarPacientesAvisoCivil`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ token: appCivilToken, patients: pacientes, noPatients })
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result || result.ok !== true) {
            throw new Error(result && result.message ? result.message : `HTTP ${response.status}`);
        }

        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(noPatients ? 'Incidente actualizado sin pacientes.' : 'Pacientes añadidos al aviso.', 'exito');
        }
        window.cerrarPanelCivil();
    } catch (error) {
        window.__civilSendingNotice = false;
        if (button) {
            button.disabled = false;
            button.innerHTML = originalText;
            button.classList.remove('opacity-60', 'cursor-not-allowed');
        }
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(error && error.message ? error.message : 'No se han podido guardar los pacientes.', 'error');
        }
    }
};

window.mdtTransmitirAvisoCivil = async function(datosAviso) {
    if (window.__civilSendingNotice || !datosAviso) return;
    window.__civilSendingNotice = true;

    const buttons = [
        document.getElementById('btn-enviar-civil'),
        document.getElementById('btn-enviar-civil-pacientes')
    ].filter(Boolean);
    buttons.forEach(button => {
        button.disabled = true;
        button.classList.add('opacity-60', 'cursor-not-allowed');
    });
    const activeButton = document.getElementById('civil-patients-step')?.classList.contains('hidden')
        ? document.getElementById('btn-enviar-civil')
        : document.getElementById('btn-enviar-civil-pacientes');
    const originalText = activeButton ? activeButton.innerHTML : '';
    if (activeButton) activeButton.innerHTML = 'TRANSMITIENDO...';

    try {
        const response = await fetch(`https://${GetParentResourceName()}/emitirAvisoTAS`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(datosAviso)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("Aviso recibido. Ayuda en camino.", "exito");
        }
        window.cerrarPanelCivil();
    } catch (error) {
        window.__civilSendingNotice = false;
        buttons.forEach(button => {
            button.disabled = false;
            button.classList.remove('opacity-60', 'cursor-not-allowed');
        });
        if (activeButton) activeButton.innerHTML = originalText;
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("No se ha podido enviar el aviso. Inténtalo de nuevo.", "error");
        }
    }
};

// =================================================================
// LÓGICA DEL MINI-TAS FÍSICO (ACCESO EN BASES)
// =================================================================

let miniTasAvisoSeleccionado = null;

window.abrirMiniTas = function() {
    let tablet = document.getElementById('tablet-container');
    if(tablet) tablet.classList.add('hidden');

    let panelMini = document.getElementById('panel-mini-tas');
    if(panelMini) panelMini.classList.remove('hidden');

    miniTasAvisoSeleccionado = null;
    
    // Rellenamos el desplegable de tu agencia según tu Job
    let selectAg = document.getElementById('mini-tas-agencia');
    if (selectAg && JOB_CONFIG[currentJob]) {
        selectAg.innerHTML = `<option value="${(JOB_CONFIG[currentJob] || JOB_CONFIG.operador112).tasName}">${(JOB_CONFIG[currentJob] || JOB_CONFIG.operador112).tasName}</option>`;
    }

    // Bloqueamos los controles hasta que seleccione un aviso
    let controles = document.getElementById('mini-tas-controles');
    if(controles) controles.classList.add('opacity-50', 'pointer-events-none');
    
    let txtSel = document.getElementById('mini-tas-aviso-sel');
    if(txtSel) txtSel.innerText = "SELECCIONA UN AVISO";

    window.renderMiniTas();
};

window.cerrarMiniTas = function() {
    let panelMini = document.getElementById('panel-mini-tas');
    if(panelMini) panelMini.classList.add('hidden');
    
    let tabletMain = document.getElementById('tablet-container');
    if(tabletMain) tabletMain.classList.remove('hidden');
    
    fetch(`https://${GetParentResourceName()}/close`, { method: 'POST', body: JSON.stringify({}) }).catch(e => {});
};

window.renderMiniTas = function() {
    let contenedor = document.getElementById('mini-tas-lista');
    if (!contenedor) return;

    // Filtramos los avisos
    let misAvisos = avisosTASLocal.filter(aviso => {
        if (typeof window.mdtAvisoOcultoEnTas === 'function' && window.mdtAvisoOcultoEnTas(aviso)) return false;
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}

        // No mostramos los finalizados/archivados
        if (nData.archivado_cecop || nData.estado_global === "Finalizado") return false;

        if(!aviso.agencias) return false;
        
        let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
        if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
        
        // NUEVO FILTRO MULTI-AGENCIA
        let permitidas = ALLOWED_AGENCIES[currentJob] || [];
        for(let i=0; i<ags.length; i++) { 
            if(permitidas.includes(ags[i])) return true; 
        }
        return false;
    });

    contenedor.innerHTML = '';

    if (misAvisos.length === 0) {
        contenedor.innerHTML = '<div class="text-center italic text-slate-400 mt-10">No hay incidentes activos para tu unidad.</div>';
        return;
    }

    
    misAvisos.sort((a, b) => {
        let idA = parseInt(String(a.id).split('-').pop() || a.id);
        let idB = parseInt(String(b.id).split('-').pop() || b.id);
        return idB - idA;
    });

    misAvisos.forEach(aviso => {
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}

        let miAgName = JOB_CONFIG[currentJob] ? (JOB_CONFIG[currentJob] || JOB_CONFIG.operador112).tasName : null;
        let estadoMostrar = "Pendiente...";
        
        if (miAgName && nData.states && nData.states[miAgName] && nData.states[miAgName].estado) {
            estadoMostrar = nData.states[miAgName].estado;
        }

        let isSel = (String(miniTasAvisoSeleccionado) === String(aviso.id));
        let bgClass = isSel ? "bg-blue-100 border-blue-400 border" : "bg-white hover:bg-slate-100 border border-slate-200";

        let html = `
        <div onclick="window.seleccionarAvisoMiniTas('${aviso.id}')" class="p-3 mb-2 rounded shadow-sm cursor-pointer transition-colors ${bgClass}">
            <div class="flex justify-between items-start mb-1">
                <span class="font-black text-blue-800 text-xs">#${aviso.id}</span>
                <span class="font-bold text-[9px] text-slate-500 bg-slate-200 px-2 py-0.5 rounded">${estadoMostrar}</span>
            </div>
            <div class="font-bold text-slate-800 text-xs mb-1 truncate">${aviso.tipo}</div>
            <div class="text-[10px] text-slate-600 truncate"><i class="fa-solid fa-location-dot mr-1 text-slate-400"></i>${aviso.ubicacion}</div>
        </div>`;
        
        contenedor.insertAdjacentHTML('beforeend', html);
    });
};

window.seleccionarAvisoMiniTas = function(id) {
    // Guardamos el ID siempre en formato Texto
    miniTasAvisoSeleccionado = String(id);
    window.renderMiniTas();

    // Desbloqueamos los controles
    let controles = document.getElementById('mini-tas-controles');
    if(controles) controles.classList.remove('opacity-50', 'pointer-events-none');
    
    let txtSel = document.getElementById('mini-tas-aviso-sel');
    if(txtSel) txtSel.innerText = "AVISO #" + id;

    // Buscamos el aviso convirtiendo los IDs a Texto
    let aviso = avisosTASLocal.find(a => String(a.id) === String(id));
    if(aviso) {
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}
        
        let agSelect = document.getElementById('mini-tas-agencia');
        let miAgName = agSelect ? agSelect.value : null;
        
        if (miAgName && nData.states[miAgName] && nData.states[miAgName].estado) {
            document.getElementById('mini-tas-estado').value = nData.states[miAgName].estado;
        }
    }
};

window.enviarEstadoMiniTas = function() {
    if(!miniTasAvisoSeleccionado) return;

    let miAgencia = document.getElementById('mini-tas-agencia').value;
    let nuevoEstado = document.getElementById('mini-tas-estado').value;
    
    let d = new Date(); 
    let timeStr = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    
    let dataEstado = { agencia: miAgencia, estado: nuevoEstado, comentario: "Actualizado desde Terminal", cambio: timeStr };

    fetch(`https://${GetParentResourceName()}/cambiarEstadoTAS`, { 
        method: 'POST', 
        body: JSON.stringify({ id: miniTasAvisoSeleccionado, estado: dataEstado }) 
    }).catch(e=>{});

    let aviso = avisosTASLocal.find(a => String(a.id) === String(miniTasAvisoSeleccionado));
    if (aviso) {
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}
        if (!nData.states) nData.states = {};

        nData.states[miAgencia] = dataEstado;
        aviso.notas = JSON.stringify(nData);
        aviso.estado = nuevoEstado;
        
        window.renderMiniTas();
        if(typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
    }

    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("Estado actualizado correctamente", "exito");
    }
};

// =================================================================
// BORRADO DE AVISOS 112 Y PARTES DE SERVICIO
// =================================================================

window.solicitarBorrado = function(id, tipo, event) {
    // Evita que se abra la ficha al hacer clic en la papelera
    if(event && event.stopPropagation) event.stopPropagation();

    // Guardamos la ID y el TIPO en la memoria oficial de la tablet
    window.targetDeleteId = id;
    window.targetDeleteType = tipo;

    let title = document.getElementById('confirm-title');
    let desc = document.getElementById('confirm-desc');
    let iconBg = document.getElementById('confirm-icon-bg');
    let icon = document.getElementById('confirm-icon');

    // Cambiamos el diseño según lo que vayamos a borrar
    if (tipo === 'servicio') {
        if(title) title.innerText = "ELIMINAR PARTE";
        if(desc) desc.innerHTML = `¿Estás seguro de eliminar el parte de servicio <b>#${id}</b>?`;
        if(iconBg) iconBg.className = "w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border-2 relative z-10 bg-blue-500/20 border-blue-500/50";
        if(icon) icon.className = "text-5xl fa-solid fa-trash-can text-blue-400";
    } else {
        // Por defecto para los Avisos 112 o Incidentes
        if(title) title.innerText = "ELIMINAR AVISO";
        if(desc) desc.innerHTML = `¿Estás seguro de eliminar permanentemente el registro <b>#${id}</b> de la central de emergencias?`;
        if(iconBg) iconBg.className = "w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border-2 relative z-10 bg-red-500/20 border-red-500/50";
        if(icon) icon.className = "text-5xl fa-solid fa-trash-can text-red-500";
    }

    let confirmModal = document.getElementById('modal-confirmacion');
    if(confirmModal) confirmModal.classList.remove('hidden');
};

window.cerrarConfirmacion = function() { 
    let confirmModal = document.getElementById('modal-confirmacion');
    if(confirmModal) confirmModal.classList.add('hidden'); 
    window.targetDeleteId = null; 
    window.targetDeleteType = null; 
};

window.ejecutarBorrado = function() {
    void 0;
    
    let endpoint = "";
    
    // El cerebro: decide a qué evento del server.lua llamar según lo que estemos borrando
    if (window.targetDeleteType === 'aviso112' || window.targetDeleteType === 'incidente') {
        endpoint = "borrarAviso112";
    } else if (window.targetDeleteType === 'servicio') {
        endpoint = "borrarServicioDB"; // (Asegúrate de tener este evento en tu server.lua)
    } else {
        endpoint = "borrarAviso112"; 
    }

    fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        // ¡Magia! Enviamos el targetDeleteId que guardó la ventana
        body: JSON.stringify({ id: window.targetDeleteId }) 
    }).then(() => {
        void 0;
        
        window.cerrarConfirmacion(); // Cerramos la ventana de "Seguro?"
        window.cerrarModal(); // Si había un informe abierto, lo cerramos
        
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("Registro eliminado correctamente", "exito");
        }
        
    }).catch(e => {
        void 0;
    });
};

// ====================================================
// BOTONES DE LLAMADA (SISTEMA BLINDADO)
// ====================================================
window.currentCallSource = null; 
window.lastCallSource = null;    

window.contestarLlamada = function(idLlamada, citizenSrc) {
    window.currentCallSource = citizenSrc; 
    window.lastCallSource = citizenSrc; 
    
    // Le pasamos la ID a la centralita para que sepa quién está en la línea
    if (window.iniciarLlamadaEnLinea('civil', citizenSrc) === false) return;
    
    let boxId = document.getElementById('gest-id-origen');
    if (boxId) boxId.value = citizenSrc; 

    fetch(`https://${GetParentResourceName()}/contestarLlamada`, {
        method: 'POST',
        body: JSON.stringify({ id: idLlamada, sourceId: citizenSrc })
    }).catch(e => void 0);
};

window.rechazarLlamada = function(idLlamada, citizenSrc) {
    fetch(`https://${GetParentResourceName()}/rechazarLlamada`, {
        method: 'POST',
        body: JSON.stringify({ id: idLlamada, sourceId: citizenSrc })
    }).catch(e => void 0);
};

window.colgarLlamada = function(numLinea = null) {
    const lineaObjetivo = Number(numLinea) || window.lineaActiva;
    let lineaActual = window.estadoLineas && window.estadoLineas[lineaObjetivo];

    // Si la línea ya está verde (libre), no hay nada que colgar
    if (!lineaActual || lineaActual.estado === 'libre') return;

    // 1. ¿ES EL INTERCOM? -> Corta solo el intercom y detén el código
    if (lineaActual.tipo === 'intercom') {
        window.colgarIntercom(lineaObjetivo);
        return; 
    }

    // 2. ¿ES UN CIVIL? -> Cuelga al civil específico de esta línea
    if (lineaActual.tipo === 'conferencia') {
        fetch(`https://${GetParentResourceName()}/controlarVoz`, {
            method: 'POST',
            body: JSON.stringify({ accion: 'colgar_conferencia', linea: lineaObjetivo, targets: lineaActual.participantes || [] })
        }).catch(e => void 0);

        if (String(window.currentCallSource || '') === String(lineaActual.idLlamada || '')) window.currentCallSource = null;
        window.finalizarLlamadaEnLinea(lineaObjetivo);
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Conferencia finalizada.", "info");
        return;
    }

    let srcToHangup = lineaActual.idLlamada;
    
    // Fallback de seguridad (solo lo usa si está seguro de que es civil)
    if (!srcToHangup) {
        let boxGest = document.getElementById('gest-id-origen');
        if (boxGest && boxGest.value) srcToHangup = parseInt(boxGest.value);
    }

    if (!srcToHangup) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("No hay llamada activa para colgar.", "error");
        return; 
    }

    fetch(`https://${GetParentResourceName()}/controlarVoz`, {
        method: 'POST',
        body: JSON.stringify({ accion: 'colgar_linea', linea: lineaObjetivo, tipo: 'civil', targetId: srcToHangup, callId: srcToHangup })
    }).catch(e => void 0);

    if (window.currentCallSource === srcToHangup) window.currentCallSource = null; 
    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Llamada ciudadana finalizada.", "info");
    
    // Limpiamos la caja visual del ID
    let boxGest = document.getElementById('gest-id-origen');
    if (boxGest) boxGest.value = "";
    
    window.finalizarLlamadaEnLinea(lineaObjetivo);
};

window.rellamada = function() {
    let srcToCall = window.lastCallSource;
    
    // Inteligencia: Leemos la ID dependiendo de en qué pestaña estemos
    if (!srcToCall) {
        let boxGest = document.getElementById('gest-id-origen');
        let boxTas = document.getElementById('tas-view-id-origen');
        
        if (currentActiveTab === 'gestion112' && boxGest && boxGest.value && boxGest.value !== "N/A" && boxGest.value !== "") {
            srcToCall = parseInt(boxGest.value);
        } else if (currentActiveTab === 'tas' && boxTas && boxTas.innerText && boxTas.innerText !== "N/A" && boxTas.innerText !== "") {
            srcToCall = parseInt(boxTas.innerText);
        }
    }

    if (!srcToCall) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Falta la ID del jugador.", "error");
        return;
    }
    
    window.currentCallSource = srcToCall; 
    window.lastCallSource = srcToCall;

    if (typeof window.iniciarLlamadaEnLinea === 'function'
        && window.iniciarLlamadaEnLinea('civil', srcToCall) === false) return;

    fetch(`https://${GetParentResourceName()}/rellamadaOperador`, {
        method: 'POST',
        body: JSON.stringify({ sourceId: srcToCall })
    }).catch(e => void 0);

    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Contactando con ciudadano...", "info");
};

// SISTEMA INTERCOM (LLAMADAS ENTRE CENTRALES)
// ====================================================
window.intercomCallId = null;
window.intercomMode = null;
window.intercomCallingButton = null;
window.intercomCallingButtonHtml = '';
window.intercomOutgoingPending = window.intercomOutgoingPending || {};
window.intercomOutgoingTimers = window.intercomOutgoingTimers || {};

window.getIntercomPendingKey = function(destino) {
    return window.normalizeIntercomProfile ? window.normalizeIntercomProfile(destino) : String(destino || '').trim().toUpperCase();
};

window.hasIntercomLineForTarget = function(destino) {
    const key = window.getIntercomPendingKey(destino);
    if (!key || !window.estadoLineas) return false;
    for (let i = 1; i <= 3; i++) {
        const line = window.estadoLineas[i];
        if (line && line.tipo === 'intercom') {
            const lineKey = window.getIntercomPendingKey(line.idLlamada);
            const destinationKey = window.getIntercomPendingKey(line.destinoIntercom);
            if (lineKey === key || destinationKey === key || String(line.idLlamada || '') === String(destino || '') || String(line.destinoIntercom || '') === String(destino || '')) return true;
        }
    }
    return false;
};

window.clearIntercomOutgoingPending = function(destino) {
    if (!window.intercomOutgoingPending) return;
    if (!destino) {
        Object.keys(window.intercomOutgoingPending).forEach(key => window.clearIntercomOutgoingPending(key));
        return;
    }
    const key = window.getIntercomPendingKey(destino);
    if (!key) return;
    delete window.intercomOutgoingPending[key];
    if (window.intercomOutgoingTimers && window.intercomOutgoingTimers[key]) {
        clearTimeout(window.intercomOutgoingTimers[key]);
        delete window.intercomOutgoingTimers[key];
    }
};

window.resetIntercomCallingButton = function() {
    if (window.intercomCallingButton && window.intercomCallingButtonHtml) {
        window.intercomCallingButton.innerHTML = window.intercomCallingButtonHtml;
        window.intercomCallingButton.classList.remove('ring-4', 'ring-red-500', 'brightness-125');
    }
    window.intercomCallingButton = null;
    window.intercomCallingButtonHtml = '';
};

window.openMdtForIntercom = function() {
    document.body.classList.remove('hidden');
    document.body.style.display = 'flex';
    const tablet = document.getElementById('tablet-container');
    if (tablet) tablet.classList.remove('hidden');
    const civil = document.getElementById('panel-civil');
    if (civil) civil.classList.add('hidden');
    const miniTas = document.getElementById('panel-mini-tas');
    if (miniTas) miniTas.classList.add('hidden');
    const medical = document.getElementById('medical-vehicle-overlay');
    if (medical) medical.classList.add('medical-hidden');
};

window.esDestinoIntercomSige = function(destino) {
    const value = window.normalizeIntercomProfile ? window.normalizeIntercomProfile(destino) : String(destino || '').toUpperCase();
    return ['SUMMA EMER', 'SUMMA URG', 'SAMUR', 'BOMB MADRID', 'BOMBEROS C.M', 'JEFE DE SALA', 'SCU', 'SCU/CENTRAL'].includes(value);
};

window.llamarIntercom = function(agenciaDestino) {
    const pendingKey = window.getIntercomPendingKey(agenciaDestino);
    if (pendingKey && (window.intercomOutgoingPending[pendingKey] || window.hasIntercomLineForTarget(agenciaDestino))) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Llamada ya en curso con " + agenciaDestino + ".", "info");
        return;
    }
    if (!window.isIntercomTargetOnline(agenciaDestino)) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("AGENCIA SIN SERVICIO: No hay operadores en " + agenciaDestino, "error");
        return;
    }
    if (agenciaDestino === window.currentJob || agenciaDestino === window.posicionActual) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("No puedes llamar a tu propia central.", "error");
        return;
    }

    window.intercomMode = window.esDestinoIntercomSige(agenciaDestino) ? 'sige' : 'job';
    if (pendingKey) {
        window.intercomOutgoingPending[pendingKey] = true;
        window.intercomOutgoingTimers[pendingKey] = setTimeout(() => {
            window.clearIntercomOutgoingPending(pendingKey);
            const linea = window.buscarLineaPorCallId ? window.buscarLineaPorCallId(agenciaDestino) : null;
            if (linea && window.estadoLineas && window.estadoLineas[linea] && window.estadoLineas[linea].tipo === 'intercom') {
                window.finalizarLlamadaEnLinea(linea);
            }
            window.resetIntercomCallingButton();
            window.stopCallingTone();
        }, 62000);
    }

    if (window.intercomMode !== 'sige') {
        let activeText = document.getElementById('intercom-active-text');
        let activeCall = document.getElementById('intercom-active-call');
        if (activeText && activeCall) {
            activeText.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i> LLAMANDO A ${agenciaDestino.toUpperCase()}...`;
            activeCall.classList.remove('hidden');
        }
    }
    window.startCallingTone();

    const sourceEvent = window.event || null;
    if (sourceEvent && sourceEvent.currentTarget && sourceEvent.currentTarget.classList.contains('btn-intercom')) {
        let btn = sourceEvent.currentTarget;
        window.resetIntercomCallingButton();
        window.intercomCallingButton = btn;
        window.intercomCallingButtonHtml = btn.innerHTML;
        btn.innerHTML = "<i class='fa-solid fa-phone-volume animate-pulse'></i> LLAMANDO";
        btn.classList.add('ring-4', 'ring-red-500', 'brightness-125');
        setTimeout(() => window.resetIntercomCallingButton(), 15000);
    }

    if (window.iniciarLlamadaEnLinea('intercom', agenciaDestino) === false) {
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending(agenciaDestino);
        window.resetIntercomCallingButton();
        window.stopCallingTone();
        return;
    }

    fetch(`https://${GetParentResourceName()}/llamarIntercom`, {
        method: 'POST', body: JSON.stringify({ destino: agenciaDestino, mode: window.intercomMode })
    }).catch(e => void 0);
};
window.insertarRingIntercomLinea = function(origen, callId, transferCivil = false) {
    const inc = document.getElementById('incoming-calls');
    if (!inc || !callId) return;
    const ringId = `intercom-${callId}`;
    if (document.getElementById(ringId)) return;
    if (inc.innerHTML.includes("vac")) inc.innerHTML = '';

    const origenTxt = String(origen || 'INTERCOM');
    const origenAttr = origenTxt.replace(/'/g, "\\'");
    const label = transferCivil ? 'TRANSFERENCIA 112' : 'INTERCOM';
    const iconClass = transferCivil ? 'fa-phone-volume text-red-700' : 'fa-headset text-blue-700';
    const borderClass = transferCivil ? 'border-red-600' : 'border-blue-600';
    const badgeClass = transferCivil ? 'bg-red-100 text-red-800 border-red-300' : 'bg-blue-100 text-blue-800 border-blue-300';
    const html = `
    <div id="${ringId}" class="bg-white border-2 ${borderClass} p-2 mb-2 shadow-sm flex flex-col gap-1">
        <div class="flex justify-between items-center text-slate-800 font-bold text-[10px] tracking-widest">
            <span><i class="fa-solid ${iconClass} animate-pulse mr-1"></i> ${label}</span>
            <span class="${badgeClass} px-1 border">${origenTxt}</span>
        </div>
        <div class="flex gap-1 mt-1">
            <button onclick="window.contestarIntercomComoLinea('${callId}', '${origenAttr}')" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-1.5 border border-green-800 text-[9px] transition-colors">CONTESTAR</button>
            <button onclick="window.rechazarIntercomComoLinea('${callId}')" class="bg-red-600 hover:bg-red-500 text-white w-8 font-bold border border-red-800 transition-colors"><i class="fa-solid fa-xmark"></i></button>
        </div>
    </div>`;
    inc.insertAdjacentHTML('afterbegin', html);

    window.playIncomingCallTone && window.playIncomingCallTone('intercom');
};

window.contestarIntercomComoLinea = function(callId, origen) {
    const card = document.getElementById(`intercom-${callId}`);
    if (card) card.remove();
    let destino = window.lineaActiva;
    if (window.estadoLineas[destino] && window.estadoLineas[destino].estado !== 'libre') {
        destino = window.obtenerLineaLibreParaTransferencia(window.lineaActiva) || window.lineaActiva;
    }
    window.lineaActiva = destino;
    window.intercomCallId = callId;
    window.intercomMode = 'sige';
    window.iniciarLlamadaEnLinea('intercom', callId);
    window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
    fetch(`https://${GetParentResourceName()}/contestarIntercom`, {
        method: 'POST', body: JSON.stringify({ callId: callId, mode: 'sige' })
    }).catch(() => {});
};

window.rechazarIntercomComoLinea = function(callId) {
    const card = document.getElementById(`intercom-${callId}`);
    if (card) card.remove();
    window.intercomCallId = callId;
    window.intercomMode = 'sige';
    window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
    fetch(`https://${GetParentResourceName()}/colgarIntercom`, { method: 'POST', body: JSON.stringify({ mode: 'sige', callId: callId }) }).catch(() => {});
};

window.buscarLineaPorCallId = function(callId) {
    const buscado = String(callId || '');
    if (!buscado || !window.estadoLineas) return null;
    for (let i = 1; i <= 3; i++) {
        const linea = window.estadoLineas[i];
        if (linea && (String(linea.idLlamada || '') === buscado || String(linea.destinoIntercom || '') === buscado)) return i;
    }
    return null;
};

window.addEventListener('message', function(event) {
    if (event.data.action === "intercom_outgoing_registered") {
        const destino = String(event.data.destino || '');
        const callId = String(event.data.callId || '');
        if (destino && callId && window.estadoLineas) {
            for (let i = 1; i <= 3; i++) {
                const line = window.estadoLineas[i];
                if (line && line.tipo === 'intercom' && String(line.destinoIntercom || line.idLlamada || '') === destino) {
                    line.destinoIntercom = destino;
                    line.idLlamada = callId;
                    window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending(destino);
                    break;
                }
            }
            window.intercomCallId = callId;
            window.actualizarInterfazCentralita && window.actualizarInterfazCentralita();
        }
    }
    if (event.data.action === "ring_sige_intercom") {
        window.insertarRingIntercomLinea(event.data.origen, event.data.callId, !!event.data.transferCivil);
    }
    if (event.data.action === "transferencia_civil_en_cola") {
        const citizen = String(event.data.citizenSrc || '');
        for (let i = 1; i <= 3; i++) {
            const line = window.estadoLineas && window.estadoLineas[i];
            if (line && String(line.idLlamada || '') === citizen) {
                window.estadoLineas[i] = { estado: 'libre', tipo: null, idLlamada: null, destinoIntercom: null };
            }
        }
        if (String(window.currentCallSource || '') === citizen) window.currentCallSource = null;
        window.actualizarInterfazCentralita && window.actualizarInterfazCentralita();
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Llamada transferida a cola de " + (event.data.destino || 'agencia') + ".", "exito");
    }
    if (event.data.action === "transferencia_civil_error") {
        window.stopCallingTone();
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending();
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion(event.data.message || "No se pudo transferir la llamada.", "error");
    }
    if (event.data.action === "transferencia_civil_completada") {
        window.stopCallingTone();
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending();
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("La agencia ha aceptado la transferencia.", "exito");
    }
    if (event.data.action === "cancelar_ring_sige_intercom") {
        const callId = event.data.callId || event.data.lineCallId;
        if (callId) {
            const card = document.getElementById(`intercom-${callId}`);
            if (card) card.remove();
        }
        if (!document.querySelector('#incoming-calls [id^="intercom-"]')) {
            window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        }
        if (!callId || String(window.intercomCallId || '') === String(callId)) {
            const incoming = document.getElementById('intercom-incoming-call');
            if (incoming) incoming.classList.add('hidden');
            window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
            window.intercomCallId = null;
            window.intercomMode = null;
        }
    }
    if (event.data.action === "intercom_linea_conectada") {
        const callId = event.data.callId || event.data.lineCallId;
        const linea = (window.buscarLineaPorCallId && window.buscarLineaPorCallId(callId)) || window.lineaActiva;
        if (window.estadoLineas && window.estadoLineas[linea] && window.estadoLineas[linea].tipo === 'intercom') {
            window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending(window.estadoLineas[linea].idLlamada);
            window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending(window.estadoLineas[linea].destinoIntercom);
        }
        if (callId && window.estadoLineas && window.estadoLineas[linea] && window.estadoLineas[linea].tipo === 'intercom') {
            window.estadoLineas[linea].idLlamada = callId;
        }
        window.resetIntercomCallingButton();
        window.stopCallingTone();
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        window.actualizarInterfazCentralita && window.actualizarInterfazCentralita();
        if (event.data.sitremContact === true) {
            window.intercomCallId = callId;
            window.intercomMode = 'sige';
            const incoming = document.getElementById('intercom-incoming-call');
            const activeCall = document.getElementById('intercom-active-call');
            const activeText = document.getElementById('intercom-active-text');
            if (incoming) incoming.classList.add('hidden');
            if (activeText) activeText.textContent = `LINEA CON ${event.data.peerLabel || event.data.destino || 'CENTRO'}`;
            if (activeCall) activeCall.classList.remove('hidden');
        }
    }
    if (event.data.action === "cerrar_intercom_linea") {
        const callId = event.data.callId || event.data.lineCallId;
        const matchesVisibleCall = !callId || String(window.intercomCallId || '') === String(callId);
        window.stopCallingTone();
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending();
        if (callId) {
            const card = document.getElementById(`intercom-${callId}`);
            if (card) card.remove();
            const linea = window.buscarLineaPorCallId ? window.buscarLineaPorCallId(callId) : null;
            if (linea && window.estadoLineas && window.estadoLineas[linea] && window.estadoLineas[linea].tipo === 'intercom') {
                window.finalizarLlamadaEnLinea(linea);
            }
            if (String(window.intercomCallId || '') === String(callId)) window.intercomCallId = null;
        }
        if (matchesVisibleCall) {
            const incoming = document.getElementById('intercom-incoming-call');
            const activeCall = document.getElementById('intercom-active-call');
            if (incoming) incoming.classList.add('hidden');
            if (activeCall) activeCall.classList.add('hidden');
            window.intercomMode = null;
        }
        window.resetIntercomCallingButton();
    }
    if (event.data.action === "ring_intercom") {
        if (event.data.sitremContact === true) {
            return;
        }
        window.openMdtForIntercom();
        window.intercomCallId = event.data.callId;
        window.intercomMode = event.data.mode || null;
        
        
        let origenLlamada = event.data.origen || "SISTEMA DESCONOCIDO";
        
        let cartelOrigen = document.getElementById('intercom-caller-id');
        if (cartelOrigen) cartelOrigen.innerText = origenLlamada;
        
        const incoming = document.getElementById('intercom-incoming-call');
        if (incoming) incoming.classList.remove('hidden');
        
       
        window.playIncomingCallTone && window.playIncomingCallTone('intercom');
    }
    if (event.data.action === "abrir_intercom_activo") {
        window.openMdtForIntercom();
        window.resetIntercomCallingButton();
        window.stopCallingTone();
        const incoming = document.getElementById('intercom-incoming-call');
        const activeCall = document.getElementById('intercom-active-call');
        const activeText = document.getElementById('intercom-active-text');
        if (incoming) incoming.classList.add('hidden');
        if (activeText) activeText.innerHTML = `<i class="fa-solid fa-circle-check mr-2 text-emerald-400"></i> LÍNEA DIRECTA CONECTADA`;
        if (activeCall) activeCall.classList.remove('hidden');
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
    }
    if (event.data.action === "cerrar_intercom") {
        window.resetIntercomCallingButton();
        window.stopCallingTone();
        window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending();
        const incoming = document.getElementById('intercom-incoming-call');
        const activeCall = document.getElementById('intercom-active-call');
        if (incoming) incoming.classList.add('hidden');
        if (activeCall) activeCall.classList.add('hidden');
        window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
        const callId = event.data.callId || window.intercomCallId;
        const linea = callId && window.buscarLineaPorCallId ? window.buscarLineaPorCallId(callId) : window.lineaActiva;
        if (window.estadoLineas && window.estadoLineas[linea] && window.estadoLineas[linea].tipo === 'intercom') {
            window.finalizarLlamadaEnLinea(linea);
        }
        if (String(window.intercomCallId || '') === String(callId || '')) window.intercomCallId = null;
    }
});



window.contestarIntercom = function() {
    if (!window.intercomCallId) return;
    const incoming = document.getElementById('intercom-incoming-call');
    if (incoming) incoming.classList.add('hidden');
    window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
    
    fetch(`https://${GetParentResourceName()}/contestarIntercom`, {
        method: 'POST', body: JSON.stringify({ callId: window.intercomCallId, mode: window.intercomMode })
    });
};

window.colgarIntercom = function(numLinea = null) {
    const lineaObjetivo = Number(numLinea) || window.lineaActiva;
    const linea = window.estadoLineas && window.estadoLineas[lineaObjetivo];
    const callId = (linea && linea.idLlamada) || window.intercomCallId;
    // 1. Ocultamos los carteles de arriba
    let intercomIncoming = document.getElementById('intercom-incoming-call');
    let intercomActive = document.getElementById('intercom-active-call');
    if (intercomIncoming) intercomIncoming.classList.add('hidden');
    if (intercomActive) intercomActive.classList.add('hidden');
    window.resetIntercomCallingButton();
    
    // 2. Paramos el sonido de llamada entrante
    window.stopIncomingCallTone && window.stopIncomingCallTone('intercom');
    
    // 3. Avisamos al servidor para cortar la conexión entre agencias
    fetch(`https://${GetParentResourceName()}/colgarIntercom`, { method: 'POST', body: JSON.stringify({ mode: window.intercomMode || 'sige', callId: callId, linea: lineaObjetivo }) });
    
    // 4. Liberamos la línea SÓLO si estábamos en una línea de intercom
    if (linea && linea.tipo === 'intercom') {
        window.finalizarLlamadaEnLinea(lineaObjetivo);
    }
    
    if (String(window.intercomCallId || '') === String(callId || '')) window.intercomCallId = null;
    window.clearIntercomOutgoingPending && window.clearIntercomOutgoingPending(callId);
    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Línea directa finalizada.", "info");
};




// buscarExpedientesAgente y cerrarListaDocsPerfil viven en plantilla.js

// ====================================================
// SISTEMA DE POSICIONES SIGE / SÉNECA
// ====================================================
window.posicionActual = null;

// ====================================================
// SISTEMA SIGE / SÉNECA: LOGIN Y COMUNICACIONES
// ====================================================
window.posicionActual = null;

// Cuando la tablet abre la pestaña 112, mostramos el login
// Busca tu función changeTab y asegúrate de que haga esto:
// Si no quieres tocar changeTab, no te preocupes, el login sale visible por defecto con el HTML nuevo.

window.posicionActual = null;

window.posicionActual = null;

const POSICION_A_AGENCIA = {
    'SAMUR': ['SAMUR-PC'],
    'SUMMA EMER': ['SUMMA 112'],
    'SUMMA URG': ['SUMMA 112'],
    'BOMBEROS': ['BOMBEROS AYTO'],
    'BOMB MADRID': ['BOMBEROS AYTO'],
    'BOMBEROS C.M': ['BOMBEROS C.M']
};

window.posicionActual = null;

window.seleccionarPosicion = function(puesto) {
    window.posicionActual = puesto;
    
    // 1. Ocultar Login
    let loginScreen = document.getElementById('sige-login-screen');
    if(loginScreen) {
        loginScreen.style.opacity = '0';
        setTimeout(() => { loginScreen.classList.add('hidden'); loginScreen.style.opacity = '1'; }, 300);
    }
    
    // 2. Actualizar estado
    let panelStatus = document.getElementById('status-posicion');
    if(panelStatus) {
        panelStatus.innerText = "ONLINE: " + puesto;
        panelStatus.classList.remove('text-green-500');
        panelStatus.classList.add('text-white', 'bg-red-700');
    }
    
    // 3. Avisar al servidor
    try { fetch(`https://${GetParentResourceName()}/registrarPosicion`, { method: 'POST', body: JSON.stringify({ posicion: puesto }) }).catch(()=>{}); } catch(err) {}
    try { fetch(`https://${GetParentResourceName()}/tasSetSession`, { method: 'POST', body: JSON.stringify({ profile: puesto }) }).catch(()=>{}); } catch(err) {}

    // Los perfiles OPERADOR y JEFE DE SALA trabajan sobre la cola de llamadas 112.
    let esMaster = (puesto.includes('OPERADOR') || puesto === 'JEFE DE SALA' || puesto === 'COORDINADOR');
    
    let panelLlamadas = document.getElementById('panel-llamadas-112');
    if (panelLlamadas) {
        if (esMaster) {
            panelLlamadas.classList.remove('hidden');
            panelLlamadas.classList.add('flex'); // Lo mostramos
        } else {
            panelLlamadas.classList.add('hidden');
            panelLlamadas.classList.remove('flex'); // Lo ocultamos para las agencias
        }
    }
    
    // Forzar a la pestaña correcta
    if(typeof window.switchSenecaTab === 'function') {
        if (esMaster) {
            window.switchSenecaTab('reposo'); // El master queda en pantalla de reposo
        } else {
            window.switchSenecaTab('gestion'); // Las agencias van directo a Gestión/Historial
        }
    }
    
    if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
    
};

// Función para cuando quieras cerrar sesión o apagar la tablet
window.cerrarSesionSige = function() {
    window.posicionActual = null;
    let loginScreen = document.getElementById('sige-login-screen');
    if(loginScreen) {
        loginScreen.classList.remove('hidden');
    }
    
    // Avisar al servidor de que te has desconectado
    try {
        fetch(`https://${GetParentResourceName()}/registrarPosicion`, { 
            method: 'POST', body: JSON.stringify({ posicion: "DESCONECTADO" }) 
        }).catch(()=>{});
    } catch(err) {}
};
// ====================================================
// MATRIZ INTERCOM (VERSIÓN UNIFICADA REAL + SÉNECA)
// ====================================================


// ====================================================
// FUNCIÓN PARA LLAMAR POR LA MATRIZ (INTERCOMUNICADOR)
// ====================================================


// Para que cada vez que cierres y abras la tablet vuelva a pedir login:
window.cerrarSesionSige = function() {
    window.posicionActual = null;
    let loginScreen = document.getElementById('sige-login-screen');
    if(loginScreen) loginScreen.classList.remove('hidden');
    try { fetch(`https://${GetParentResourceName()}/registrarPosicion`, { method: 'POST', body: JSON.stringify({ posicion: "DESCONECTADO" }) }).catch(()=>{}); } catch(err) {}
    try { fetch(`https://${GetParentResourceName()}/tasClearSession`, { method: 'POST', body: JSON.stringify({}) }).catch(()=>{}); } catch(err) {}
}

// ====================================================
// MOTOR DE CENTRALITA SÉNECA (ANTI-BUGS)
// ====================================================
window.lineaActiva = 1;
window.estadoLineas = {
    1: { estado: 'libre', tipo: null, idLlamada: null },
    2: { estado: 'libre', tipo: null, idLlamada: null },
    3: { estado: 'libre', tipo: null, idLlamada: null }
};

window.hayLineasEnEspera = function() {
    if (!window.estadoLineas) return false;
    for (let i = 1; i <= 3; i++) {
        if (window.estadoLineas[i] && window.estadoLineas[i].estado === 'espera') return true;
    }
    return false;
};

window.sincronizarMusicaEspera = function() {
    // La espera sonora larga la escucha solo el alertante. El TAS no debe repetir Alarm_2 por lineas en espera.
    window.stopSectorHoldBeep && window.stopSectorHoldBeep();
};

window.liberarLineaPorAlertante = function(sourceId) {
    let target = sourceId ? String(sourceId) : null;
    for (let i = 1; i <= 3; i++) {
        let linea = window.estadoLineas && window.estadoLineas[i];
        if (!linea || linea.estado === 'libre') continue;
        if (!target || String(linea.idLlamada || '') === target) {
            window.estadoLineas[i] = { estado: 'libre', tipo: null, idLlamada: null };
            if (window.lineaActiva === i) window.currentCallSource = null;
        }
    }
    window.actualizarInterfazCentralita && window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera && window.sincronizarMusicaEspera();
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("El alertante ha colgado la llamada.", "info");
};

window.obtenerLineaLibreParaTransferencia = function(origen) {
    for (let i = 1; i <= 3; i++) {
        if (i !== origen && window.estadoLineas[i] && window.estadoLineas[i].estado === 'libre') return i;
    }
    return null;
};

window.obtenerLineaLibre = function() {
    for (let i = 1; i <= 3; i++) {
        if (window.estadoLineas[i] && window.estadoLineas[i].estado === 'libre') return i;
    }
    return null;
};

window.buscarLineaPorLlamada = function(targetId, tipoLlamada) {
    if (!targetId || !window.estadoLineas) return null;
    let target = String(targetId);
    for (let i = 1; i <= 3; i++) {
        let line = window.estadoLineas[i];
        if (!line || line.estado === 'libre') continue;
        if (tipoLlamada && line.tipo !== tipoLlamada) continue;
        if (String(line.idLlamada || '') === target) return i;
    }
    return null;
};

window.seleccionarLinea = function(numLinea) {
    if (!window.estadoLineas || !window.estadoLineas[numLinea]) return;

    const lineaAnterior = window.estadoLineas[window.lineaActiva];
    if (window.lineaActiva !== numLinea && lineaAnterior && lineaAnterior.estado === 'activa') {
        if (lineaAnterior.tipo === 'conferencia') {
            fetch(`https://${GetParentResourceName()}/controlarVoz`, {
                method: 'POST',
                body: JSON.stringify({ accion: 'salir_conferencia_operador', canal: lineaAnterior.canal })
            }).catch(() => {});
        } else {
            window.ponerLineaEnEspera(window.lineaActiva);
        }
    }

    window.lineaActiva = numLinea;
    const nuevaLinea = window.estadoLineas[numLinea];
    if (nuevaLinea.estado === 'espera') {
        window.retomarLinea(numLinea);
        return;
    }
    if (nuevaLinea.tipo === 'conferencia' && nuevaLinea.estado === 'activa') {
        fetch(`https://${GetParentResourceName()}/controlarVoz`, {
            method: 'POST',
            body: JSON.stringify({ accion: 'rejoin_conferencia', canal: nuevaLinea.canal, targets: nuevaLinea.participantes || [] })
        }).catch(() => {});
    }
    window.actualizarInterfazCentralita();
};
window.toggleEspera = function() {
    let estadoActual = window.estadoLineas[window.lineaActiva].estado;
    if (estadoActual === 'activa') {
        window.ponerLineaEnEspera(window.lineaActiva);
    } else if (estadoActual === 'espera') {
        window.retomarLinea(window.lineaActiva);
    }
};

window.ponerLineaEnEspera = function(numLinea) {
    if (window.estadoLineas[numLinea] && window.estadoLineas[numLinea].tipo === 'conferencia') {
        window.actualizarInterfazCentralita();
        return;
    }
    window.estadoLineas[numLinea].estado = 'espera';
    window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera();
    
    let linea = window.estadoLineas[numLinea];
    let target = linea.idLlamada || window.currentCallSource;

    
    if (!target) {
        let boxGest = document.getElementById('gest-id-origen');
        if (boxGest && boxGest.value && boxGest.value !== "") {
            target = parseInt(boxGest.value);
            linea.idLlamada = target; // Lo volvemos a guardar en la memoria
        }
    }

    try {
        fetch(`https://${GetParentResourceName()}/controlarVoz`, {
            method: 'POST', 
            body: JSON.stringify({ accion: 'mutear', linea: numLinea, tipo: linea.tipo, targetId: target, callId: linea.idLlamada })
        }).catch(() => {});
    } catch(err) {}
};

window.retomarLinea = function(numLinea) {
    let linea = window.estadoLineas[numLinea];
    if (!linea) return;
    linea.estado = 'activa';
    window.actualizarInterfazCentralita();

    if (linea.tipo === 'conferencia') {
        fetch(`https://${GetParentResourceName()}/controlarVoz`, {
            method: 'POST',
            body: JSON.stringify({ accion: 'rejoin_conferencia', canal: linea.canal, targets: linea.participantes || [] })
        }).catch(() => {});
        window.sincronizarMusicaEspera();
        return;
    }

    let target = linea.idLlamada || window.currentCallSource;

    if (!target) {
        let boxGest = document.getElementById('gest-id-origen');
        if (boxGest && boxGest.value && boxGest.value !== "") {
            target = parseInt(boxGest.value);
        }
    }

    // Restauramos las variables por si luego quieres colgar
    if (linea.tipo === 'civil') window.currentCallSource = target;
    linea.idLlamada = target;

    try {
        fetch(`https://${GetParentResourceName()}/controlarVoz`, {
            method: 'POST', 
            body: JSON.stringify({ accion: 'desmutear', linea: numLinea, tipo: linea.tipo, targetId: target, callId: linea.idLlamada })
        }).catch(() => {});
    } catch(err) {}

    window.sincronizarMusicaEspera();
};
window.transferirLineaInterna = function() {
    window.closeTransferAgencyModal && window.closeTransferAgencyModal();
    let origen = window.lineaActiva;
    let lineaOrigen = window.estadoLineas[origen];

    if (!lineaOrigen || lineaOrigen.estado === 'libre') {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("No hay llamada para transferir.", "error");
        return;
    }

    let destino = window.obtenerLineaLibreParaTransferencia(origen);
    if (!destino) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("No hay lineas libres para transferir.", "error");
        return;
    }

    window.estadoLineas[destino] = Object.assign({}, lineaOrigen);
    window.estadoLineas[destino].estado = 'activa';
    window.estadoLineas[origen] = { estado: 'libre', tipo: null, idLlamada: null, destinoIntercom: null };
    window.lineaActiva = destino;
    window.currentCallSource = window.estadoLineas[destino].idLlamada || window.currentCallSource;
    window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera();

    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion(`Llamada transferida a Linea ${destino}.`, "info");
};

window.transferirLinea = function() {
    const linea = window.estadoLineas && window.estadoLineas[window.lineaActiva];
    if (linea && linea.estado !== 'libre' && linea.tipo === 'civil') {
        window.openTransferAgencyModal();
        return;
    }
    window.transferirLineaInterna();
};

window.conferenciaLineas23 = function() {
    let linea2 = window.estadoLineas[2];
    let linea3 = window.estadoLineas[3];
    let id2 = linea2 && linea2.idLlamada;
    let id3 = linea3 && linea3.idLlamada;

    if (!id2 || !id3 || linea2.estado === 'libre' || linea3.estado === 'libre') {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Necesitas llamadas activas o en espera en Lineas 2 y 3.", "error");
        return;
    }

    if (linea2.tipo === 'intercom' || linea3.tipo === 'intercom' || linea2.tipo === 'conferencia' || linea3.tipo === 'conferencia') {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("La conferencia solo esta disponible para llamadas ciudadanas.", "error");
        return;
    }

    let participantes = [id2, id3].filter((value, index, arr) => value && arr.indexOf(value) === index);
    let canal = 62000 + Math.floor(Math.random() * 3000);
    window.estadoLineas[2] = { estado: 'libre', tipo: null, idLlamada: null, destinoIntercom: null };
    window.estadoLineas[3] = { estado: 'activa', tipo: 'conferencia', idLlamada: id3, participantes: participantes, canal: canal };
    window.lineaActiva = 3;
    window.currentCallSource = id3;

    fetch(`https://${GetParentResourceName()}/controlarVoz`, {
        method: 'POST',
        body: JSON.stringify({ accion: 'conferencia', linea: 3, targets: participantes, canal: canal })
    }).catch(() => {});

    window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera();
    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Conferencia creada en Linea 3.", "exito");
};
window.actualizarInterfazCentralita = function() {
    for (let i = 1; i <= 3; i++) {
        let btn = document.getElementById(`btn-linea-${i}`);
        let data = window.estadoLineas[i];

        if (!btn) continue;

        // 1. Reseteamos la estructura base del botón
        btn.className = "w-full border shadow-sm py-1.5 text-[10px] font-bold flex justify-between px-2 items-center transition-all cursor-pointer";
        
        let iconColor = "";
        let badgeHtml = "";

        // 2. Pintamos a la fuerza bruta saltándonos el CSS de FiveM
        if (data.estado === 'libre') {
            btn.style.backgroundColor = "#ffffff";
            btn.style.borderColor = "#9ca3af";
            btn.style.color = "#1e293b";
            iconColor = "#9ca3af";
            badgeHtml = `<span style="background-color: #f0fdf4; color: #16a34a; border: 1px solid #86efac; font-size: 8px; padding: 0 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">LIBRE</span>`;
        } else if (data.estado === 'activa') {
            btn.style.backgroundColor = "#fef2f2";
            btn.style.borderColor = "#ef4444";
            btn.style.color = "#7f1d1d";
            iconColor = "#dc2626";
            if (data.tipo === 'conferencia') {
                badgeHtml = `<span class="animate-pulse" style="background-color: #2563eb; color: #ffffff; border: 1px solid #1d4ed8; font-size: 8px; padding: 0 4px; font-weight: 900; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">CONF.</span>`;
                iconColor = "#2563eb";
            } else {
                badgeHtml = `<span class="animate-pulse" style="background-color: #dc2626; color: #ffffff; border: 1px solid #b91c1c; font-size: 8px; padding: 0 4px; font-weight: 900; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">EN CURSO</span>`;
            }
        } else if (data.estado === 'espera') {
            btn.style.backgroundColor = "#fefce8";
            btn.style.borderColor = "#eab308";
            btn.style.color = "#854d0e";
            iconColor = "#ca8a04";
            badgeHtml = `<span style="background-color: #fef08a; color: #854d0e; border: 1px solid #eab308; font-size: 8px; padding: 0 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">ESPERA</span>`;
        }

        // Borde azul si es la línea que estamos mirando ahora mismo
        if (window.lineaActiva === i) {
            btn.style.boxShadow = "0 0 0 2px #3b82f6"; // Borde azul brillante
        } else {
            btn.style.boxShadow = "none";
        }

        // 3. Inyectamos el texto e iconos
        btn.innerHTML = `
            <span class="flex items-center gap-1.5" style="pointer-events: none;">
                <i class="fa-solid fa-phone" style="color: ${iconColor};"></i> LÍNEA ${i}
            </span> 
            ${badgeHtml}
        `;
        let tasBtn = document.getElementById(`tas-btn-linea-${i}`);
        if (tasBtn) {
            tasBtn.className = btn.className;
            tasBtn.style.cssText = btn.style.cssText;
            tasBtn.innerHTML = btn.innerHTML;
        }
    }

    // Actualizamos el Botón de Espera a la fuerza también
    let btnEspera = document.getElementById('btn-espera');
    if (btnEspera) {
        let estadoActual = window.estadoLineas[window.lineaActiva].estado;
        let tipoActual = window.estadoLineas[window.lineaActiva].tipo;
        
        // Estilos base para el botón de espera
        btnEspera.style.border = "1px solid #9ca3af";
        btnEspera.style.boxShadow = "0 1px 2px rgba(0,0,0,0.05)";
        
        if (estadoActual === 'libre' || tipoActual === 'conferencia') {
            btnEspera.disabled = true;
            btnEspera.className = "text-[8px] font-black py-1.5 flex flex-col items-center justify-center opacity-50 cursor-not-allowed";
            btnEspera.style.backgroundColor = "#e5e7eb";
            btnEspera.style.color = "#374151";
            btnEspera.innerHTML = '<i class="fa-solid fa-pause" style="margin-bottom: 2px;"></i> ESPERA';
        } else {
            btnEspera.disabled = false;
            btnEspera.className = "text-[8px] font-black py-1.5 flex flex-col items-center justify-center cursor-pointer transition-colors active:scale-95";
            btnEspera.style.color = "#374151";
            
            if (estadoActual === 'espera') {
                btnEspera.style.backgroundColor = "#fef08a"; // Amarillo clarito
                btnEspera.innerHTML = '<i class="fa-solid fa-play" style="color: #16a34a; margin-bottom: 2px;"></i> RETOMAR';
            } else {
                btnEspera.style.backgroundColor = "#f3f4f6"; // Gris clarito
                btnEspera.innerHTML = '<i class="fa-solid fa-pause" style="color: #ca8a04; margin-bottom: 2px;"></i> ESPERA';
            }
        }
    }

    window.mdtMirrorCentralitaButton && window.mdtMirrorCentralitaButton('btn-espera', 'tas-btn-espera');

    let btnTransferir = document.getElementById('btn-transferir');
    if (btnTransferir) {
        let lineaActualTransfer = window.estadoLineas[window.lineaActiva];
        let puedeTransferir = lineaActualTransfer.estado !== 'libre'
            && lineaActualTransfer.tipo !== 'conferencia'
            && (lineaActualTransfer.tipo === 'civil' || window.obtenerLineaLibreParaTransferencia(window.lineaActiva));
        btnTransferir.disabled = !puedeTransferir;
        btnTransferir.className = puedeTransferir
            ? "bg-[#e5e7eb] hover:bg-blue-100 border border-gray-400 text-gray-700 text-[8px] font-black py-1.5 shadow-sm flex flex-col items-center justify-center cursor-pointer transition-colors active:scale-95"
            : "bg-gray-200 border border-gray-400 text-gray-700 text-[8px] font-black py-1.5 shadow-sm flex flex-col items-center justify-center opacity-50 cursor-not-allowed";
    }

    window.mdtMirrorCentralitaButton && window.mdtMirrorCentralitaButton('btn-transferir', 'tas-btn-transferir');

    let btnConferencia = document.getElementById('btn-conferencia');
    if (btnConferencia) {
        let l2 = window.estadoLineas[2];
        let l3 = window.estadoLineas[3];
        let puedeConferencia = l2 && l3 && l2.estado !== 'libre' && l3.estado !== 'libre' && l2.idLlamada && l3.idLlamada && l2.tipo !== 'intercom' && l3.tipo !== 'intercom' && l2.tipo !== 'conferencia' && l3.tipo !== 'conferencia';
        btnConferencia.disabled = !puedeConferencia;
        btnConferencia.className = puedeConferencia
            ? "bg-[#e5e7eb] hover:bg-emerald-100 border border-gray-400 text-gray-700 text-[8px] font-black py-1.5 shadow-sm flex flex-col items-center justify-center cursor-pointer transition-colors active:scale-95"
            : "bg-gray-200 border border-gray-400 text-gray-700 text-[8px] font-black py-1.5 shadow-sm flex flex-col items-center justify-center opacity-50 cursor-not-allowed";
    }
    window.mdtMirrorCentralitaButton && window.mdtMirrorCentralitaButton('btn-conferencia', 'tas-btn-conferencia');
};

window.mdtMirrorCentralitaButton = function(sourceId, targetId) {
    let source = document.getElementById(sourceId);
    let target = document.getElementById(targetId);
    if (!source || !target) return;
    target.disabled = !!source.disabled;
    target.className = source.className;
    target.style.cssText = source.style.cssText;
    target.innerHTML = source.innerHTML;
};
// ====================================================
// ENLACE: CENTRALITA <-> SISTEMA DE LLAMADAS
// ====================================================

// Esta función pone la línea actual en ROJO (En curso)
window.iniciarLlamadaEnLinea = function(tipoLlamada = 'civil', targetId = null) {
    if (!window.estadoLineas) return;
    if (!targetId && tipoLlamada === 'civil') {
        let boxGest = document.getElementById('gest-id-origen');
        let boxTas = document.getElementById('tas-view-id-origen');
        if (boxGest && boxGest.value && boxGest.value !== "N/A") {
            targetId = parseInt(boxGest.value);
        } else if (boxTas && boxTas.innerText && boxTas.innerText !== "N/A") {
            targetId = parseInt(boxTas.innerText);
        } else if (window.currentCallSource) {
            targetId = window.currentCallSource;
        }
    }
    window.estadoLineas[window.lineaActiva].estado = 'activa';
    window.estadoLineas[window.lineaActiva].tipo = tipoLlamada; // Guarda si es civil o intercom
    window.estadoLineas[window.lineaActiva].idLlamada = targetId;
    if (tipoLlamada === 'intercom') window.estadoLineas[window.lineaActiva].destinoIntercom = targetId; // Guarda la ID específica
    if (targetId && tipoLlamada === 'civil') window.currentCallSource = targetId;
    window.actualizarInterfazCentralita();
};

// Esta función pone la línea actual en VERDE (Libre) y apaga la música
window.finalizarLlamadaEnLinea = function() {
    if (!window.estadoLineas) return;
    window.estadoLineas[window.lineaActiva].estado = 'libre';
    window.estadoLineas[window.lineaActiva].tipo = null;
    window.estadoLineas[window.lineaActiva].idLlamada = null;
    window.estadoLineas[window.lineaActiva].participantes = null;
    window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera();
    return;
    
    // Parche Música: Solo se apaga si NO QUEDA NADIE MÁS en espera
    let hayAlguienEnEspera = false;
    for (let i = 1; i <= 3; i++) {
        if (window.estadoLineas[i].estado === 'espera') hayAlguienEnEspera = true;
    }

    if (!hayAlguienEnEspera) {
        try {
            let audioEspera = document.getElementById('audio-espera');
            if (audioEspera) {
                audioEspera.pause();
                audioEspera.currentTime = 0;
            }
        } catch(err) {}
    }
};

// ====================================================
// ESCUDO FILTRADOR DE INCIDENTES (VERSIÓN DEFINITIVA)
// ====================================================
setTimeout(() => {
    // 1. BLINDAMOS LA LISTA PRINCIPAL DEL SIGE (112)
    if (typeof window.pintarRegistro112 === 'function') {
        // Guardamos la función original con un nombre único para que no dé errores
        const pintarRegistroOriginal_Master = window.pintarRegistro112;
        
        window.pintarRegistro112 = function(datos) {
            let esMaster = (!window.posicionActual || window.posicionActual.includes('OPERADOR') || window.posicionActual === 'JEFE DE SALA' || window.posicionActual === 'COORDINADOR' || window.posicionActual === 'SALA 112');
            
            let permitidas = typeof window.tasAllowedAgenciesForProfile === 'function'
                ? window.tasAllowedAgenciesForProfile(window.posicionActual)
                : [];

            let datosFiltrados = datos;

            if (!esMaster && datos) {
                // Filtramos la lista de incidentes
                datosFiltrados = datos.filter(aviso => {
                    let ags = [];
                    if (Array.isArray(aviso.agencias)) ags = aviso.agencias;
                    else if (typeof aviso.agencias === 'string') {
                        try { ags = JSON.parse(aviso.agencias); } 
                        catch(e) { ags = aviso.agencias.split(','); }
                    }

                    if (!ags || ags.length === 0) return false;

                    return ags.some(ag => typeof window.tasAgencyMatches === 'function'
                        ? window.tasAgencyMatches(ag, permitidas)
                        : permitidas.some(p => String(ag || '').trim().toUpperCase().includes(String(p || '').toUpperCase()))
                    );
                });
            }

            // Ejecutamos la función de dibujo pero solo con los que pasaron el filtro
            pintarRegistroOriginal_Master(datosFiltrados);
        };
    }

    // 2. BLINDAMOS LA LISTA DEL PANEL TAS (Por si cambian de pestaña)
    if (typeof window.renderizarListaTAS === 'function') {
        const renderizarTasOriginal_Master = window.renderizarListaTAS;
        
        window.renderizarListaTAS = function() {
            let esMaster = (!window.posicionActual || window.posicionActual.includes('OPERADOR') || window.posicionActual === 'JEFE DE SALA' || window.posicionActual === 'COORDINADOR' || window.posicionActual === 'SALA 112');
            
            // Hacemos una copia de seguridad de todos los avisos
            let backupTAS = window.avisosTASLocal || [];
            
            if (!esMaster) {
                let permitidas = typeof window.tasAllowedAgenciesForProfile === 'function'
                    ? window.tasAllowedAgenciesForProfile(window.posicionActual)
                    : [];

                // Sustituimos temporalmente la lista global por la filtrada
                window.avisosTASLocal = backupTAS.filter(aviso => {
                    let ags = [];
                    if (Array.isArray(aviso.agencias)) ags = aviso.agencias;
                    else if (typeof aviso.agencias === 'string') {
                        try { ags = JSON.parse(aviso.agencias); } 
                        catch(e) { ags = aviso.agencias.split(','); }
                    }
                    if (!ags || ags.length === 0) return false;
                    
                    return ags.some(ag => typeof window.tasAgencyMatches === 'function'
                        ? window.tasAgencyMatches(ag, permitidas)
                        : permitidas.some(p => String(ag || '').trim().toUpperCase().includes(String(p || '').toUpperCase()))
                    );
                });
            }

            // Pintamos el TAS con la lista recortada
            renderizarTasOriginal_Master();
            
            // Devolvemos la lista original a la memoria para no borrar datos reales
            window.avisosTASLocal = backupTAS;
        };
    }
}, 1500); // Le damos 1.5 segundos de retraso al abrir el juego para que cargue tu código original primero

// Simulador para que pruebes (Línea 1 ocupada, el resto libres)




// ==========================================================
// MOTOR DE TIPIFICACIÓN (EN CASCADA) - CAD 112
// ==========================================================

window.dbPreguntas112 = {
    "ACCIDENTE": {
        preguntas: [
            { texto: "¿Se trata de un accidente genérico / de tráfico?", pt: "ACCIDENTE" },
            { texto: "¿La persona se ha caído al agua o ahogándose?", pt: "CAÍDA AL AGUA" },
            { texto: "¿Atrapado o aplastado por objeto/vehículo?", pt: "APLASTAMIENTO" },
            { texto: "¿Descarga eléctrica o contacto eléctrico?", pt: "ELECTROCUCIÓN" },
            { texto: "¿Caída a mismo o distinto nivel?", pt: "CAÍDA" },
            { texto: "¿Necesita rescate en lugar inaccesible?", pt: "RESCATE" }
        ]
    },
    "AGRESIÓN": {
        preguntas: [
            { texto: "¿Hay armas de fuego involucradas?", pt: "ARMA DE FUEGO" },
            { texto: "¿Se ha utilizado arma blanca?", pt: "ARMA BLANCA" },
            { texto: "¿Es una agresión física sin armas?", pt: "AGRESIÓN FÍSICA" }
        ]
    },
    "INCENDIO": {
        preguntas: [
            { texto: "¿Incendio en interior de vivienda/edificio?", pt: "FUEGO ESTRUCTURAL" },
            { texto: "¿Incendio de vehículo en vía pública?", pt: "FUEGO VEHÍCULO" },
            { texto: "¿Incendio de pastos o zona forestal?", pt: "FUEGO VEGETACIÓN" }
        ]
    }
};

window.dbSubcategorias112 = {
    "CAÍDA": {
        sg_opciones: ["Carretera", "Domicilio", "Metro", "Renfe", "Zona Pública"],
        prioridad: "2",
        instrucciones: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca y espere en zona segura.",
        despacho: "Confirmar si la caída es a distinto nivel o en vía pública para evaluar envío de soporte vital básico o avanzado.",
        agencias: ["P. MUNICIPAL MADRID", "SAMUR-PC"]
    },
    "ACCIDENTE": {
        sg_opciones: ["Sin SG", "Vía Urbana", "Autovía", "Cruce"],
        prioridad: "1",
        instrucciones: "Asegure la zona. Evite mover a los heridos salvo riesgo inminente de incendio. Mantenga la vía despejada.",
        despacho: "Aviso a Guardia Civil de Tráfico o Policía Municipal de Madrid según la vía. Activación sanitaria prioritaria.",
        agencias: ["P. MUNICIPAL MADRID", "SAMUR-PC"]
    },
    "FUEGO ESTRUCTURAL": {
        sg_opciones: ["Vivienda altura", "Chalet/Bajo", "Nave Industrial", "Local Comercial"],
        prioridad: "1",
        instrucciones: "Evacúe el edificio cerrando puertas a su paso. No utilice ascensores. Espere en la calle a los servicios de emergencia.",
        despacho: "Tren de ataque completo. Confirmar atrapados para elevar nivel de alerta médica.",
        agencias: ["BOMBEROS C.M", "P. NACIONAL", "SUMMA 112"]
    }
};

window.cascadaCat = null;
window.cascadaPt = null;
window.cascadaSg = null;
window.tipificacionActual = null;
window.prioridadActual = "3";

// 1. Iniciar el menú rellenando la categoría
window.iniciarCascadaTipificacion = function() {
    let selectCat = document.getElementById('cascada-cat');
    if (!selectCat) return;
    
    let html = '<option value="">-- SELECCIONE CATEGORÍA --</option>';
    Object.keys(window.dbPreguntas112).forEach(cat => {
        html += `<option value="${cat}">${cat}</option>`;
    });
    selectCat.innerHTML = html;
};

// 2. Evento: Cambia la categoría
window.onCascadaCat = function() {
    let val = document.getElementById('cascada-cat').value;
    let divPreg = document.getElementById('paso-preguntas');
    let selPreg = document.getElementById('cascada-pt');
    
    // Ocultamos pasos inferiores por si cambian de idea
    document.getElementById('paso-dinamicos').classList.add('hidden');
    document.getElementById('paso-dinamicos').classList.remove('flex');
    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none');
    document.getElementById('tip-header-title').innerText = val ? val : "PULSE PARA TIPIFICAR";

    if (!val) {
        divPreg.classList.add('hidden'); divPreg.classList.remove('flex');
        window.cascadaCat = null;
        return;
    }

    window.cascadaCat = val;
    window.cascadaPt = null;
    
    // Rellenamos el desplegable de preguntas
    let html = '<option value="">-- RESPONDA LA PREGUNTA --</option>';
    window.dbPreguntas112[val].preguntas.forEach(p => {
        html += `<option value="${p.pt}">${p.texto}</option>`;
    });
    selPreg.innerHTML = html;
    
    // Mostramos el paso 2
    divPreg.classList.remove('hidden'); divPreg.classList.add('flex');
};

// 3. Evento: Responde la pregunta (Cambia PT)
window.onCascadaPt = function() {
    let ptVal = document.getElementById('cascada-pt').value;
    let divDin = document.getElementById('paso-dinamicos');
    let selSg = document.getElementById('cascada-sg');

    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none');
    
    if (!ptVal) {
        divDin.classList.add('hidden'); divDin.classList.remove('flex');
        window.cascadaPt = null;
        document.getElementById('tip-header-title').innerText = window.cascadaCat;
        return;
    }

    window.cascadaPt = ptVal;
    document.getElementById('tip-header-title').innerText = `${window.cascadaCat} / ${window.cascadaPt}`;
    
    // Rellenamos SG
    let html = '<option value="">-- SELECCIONE ENTORNO --</option>';
    let datosPt = window.dbSubcategorias112[ptVal];
    if (datosPt && datosPt.sg_opciones) {
        datosPt.sg_opciones.forEach(sg => { html += `<option value="${sg}">${sg}</option>`; });
    } else {
        html += `<option value="SIN SG">SIN SINGULARIDAD (SG)</option>`;
    }
    selSg.innerHTML = html;

    // Mostramos campos dinámicos
    divDin.classList.remove('hidden'); divDin.classList.add('flex');
};

// 4. Evento: Cambia Singularidad (SG)
window.onCascadaSg = function() {
    let sgVal = document.getElementById('cascada-sg').value;
    let btnCalc = document.getElementById('btn-calcular-prio');
    
    if (!sgVal) {
        window.cascadaSg = null;
        btnCalc.classList.add('opacity-50', 'pointer-events-none');
        btnCalc.classList.remove('bg-blue-600', 'hover:bg-blue-500');
        btnCalc.classList.add('bg-slate-800');
        return;
    }

    window.cascadaSg = sgVal;
    
    // Activamos el botón final
    btnCalc.classList.remove('opacity-50', 'pointer-events-none', 'bg-slate-800');
    btnCalc.classList.add('bg-blue-600', 'hover:bg-blue-500');
};

// 5. Calcula y avanza a la pantalla roja de resultados
window.finalizarCascada = function() {
    // Escondemos el menú de cascada y mostramos la pantalla de resultado
    document.getElementById('menu-cascada').classList.add('hidden');
    document.getElementById('menu-cascada').classList.remove('flex');
    
    document.getElementById('resultado-tipificacion').classList.remove('hidden');
    document.getElementById('resultado-tipificacion').classList.add('flex');

    // Cambiar cabecera superior
    let tipoCompleto = `${window.cascadaCat}/${window.cascadaPt} - ${window.cascadaSg}`;
    document.getElementById('tip-header-title').innerText = tipoCompleto;
    
    let datosPt = window.dbSubcategorias112[window.cascadaPt] || { prioridad: "3", instrucciones: "Sin protocolo", despacho: "", agencias: [] };
    
    window.prioridadActual = datosPt.prioridad;
    let boxPrio = document.getElementById('tip-header-priority');
    boxPrio.innerText = window.prioridadActual; 
    boxPrio.classList.remove('hidden');

    document.getElementById('res-instrucciones').innerText = datosPt.instrucciones;
    document.getElementById('res-despacho').innerText = datosPt.despacho;

    // Badges agencias
    let badgesHtml = '';
    document.querySelectorAll('#gest-agencias input[type="checkbox"]').forEach(chk => chk.checked = false);
    
    datosPt.agencias.forEach(ag => {
        badgesHtml += `<span class="bg-red-100 text-red-800 border border-red-300 font-black text-[9px] px-2 py-0.5 rounded shadow-sm uppercase">${ag}</span>`;
        let checkbox = document.querySelector(`#gest-agencias input[value="${ag}"]`);
        if (checkbox) checkbox.checked = true;
    });
    document.getElementById('res-badges').innerHTML = badgesHtml || '<span class="text-[9px] text-slate-400 italic">No hay agencias preasignadas.</span>';

    window.tipificacionActual = tipoCompleto;
    
    // Autocompletamos el comentario del operador con los datos dinámicos
    let vic = document.getElementById('cascada-vic').value;
    let nota = document.getElementById('gest-input-comentario');
    if(nota && nota.value === "") {
        nota.value = `Clasificación: ${tipoCompleto} | Víctimas: ${vic}`;
    }
};

window.reiniciarCascada = function() {
    window.cascadaCat = null; window.cascadaPt = null; window.cascadaSg = null;
    window.tipificacionActual = null; window.prioridadActual = "3";
    
    document.getElementById('resultado-tipificacion').classList.add('hidden');
    document.getElementById('resultado-tipificacion').classList.remove('flex');
    
    document.getElementById('menu-cascada').classList.remove('hidden');
    document.getElementById('menu-cascada').classList.add('flex');
    
    document.getElementById('tip-header-title').innerText = "PULSE PARA TIPIFICAR";
    document.getElementById('tip-header-priority').classList.add('hidden');
    
    document.getElementById('cascada-cat').value = "";
    document.getElementById('paso-preguntas').classList.add('hidden');
    document.getElementById('paso-dinamicos').classList.add('hidden');
    document.getElementById('cascada-vic').value = "0";
    
    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none', 'bg-slate-800');
    document.getElementById('btn-calcular-prio').classList.remove('bg-blue-600');
    
    document.querySelectorAll('#gest-agencias input[type="checkbox"]').forEach(chk => chk.checked = false);
};

// Arrancar al cargar el archivo
setTimeout(() => { window.iniciarCascadaTipificacion(); }, 1500);


// 1. Desbloqueador de la pantalla de tipificación (VERSIÓN BLINDADA ANTI-DUPLICADOS)
// ==========================================================
// DESBLOQUEADOR DE UBICACIÓN Y WIZARD (CASCADA)
// ==========================================================

window.validarUbicacion = function() {
    let selectsMun = document.querySelectorAll('#gest-municipio');
    let inputsCalle = document.querySelectorAll('#gest-calle');
    
    let municipioOk = false;
    let calleOk = false;

    selectsMun.forEach(s => { if (s.value !== "") municipioOk = true; });
    inputsCalle.forEach(i => { if (i.value.trim().length >= 3) calleOk = true; });
    
    let candados = document.querySelectorAll('#candado-ubicacion');
    let bloqueos = document.querySelectorAll('#bloqueo-tipos');
    
    if (municipioOk && calleOk) {
        candados.forEach(c => {
            c.className = "text-green-500 font-bold animate-pulse";
            c.innerHTML = '<i class="fa-solid fa-lock-open mr-1"></i> DESBLOQUEADO';
        });
        bloqueos.forEach(b => b.classList.add('hidden')); 
    } else {
        candados.forEach(c => {
            c.className = "text-red-500 font-bold animate-pulse";
            c.innerHTML = '<i class="fa-solid fa-lock mr-1"></i> BLOQUEADO';
        });
        bloqueos.forEach(b => b.classList.remove('hidden')); 
    }
};

window.dbPreguntas112 = {
    "ACCIDENTE": {
        preguntas: [
            { texto: "¿Se trata de un accidente genérico / de tráfico?", pt: "ACCIDENTE" },
            { texto: "¿La persona se ha caído al agua o ahogándose?", pt: "CAÍDA AL AGUA" },
            { texto: "¿Atrapado o aplastado por objeto/vehículo?", pt: "APLASTAMIENTO" },
            { texto: "¿Caída a mismo o distinto nivel?", pt: "CAÍDA" }
        ]
    },
    "AGRESIÓN": {
        preguntas: [
            { texto: "¿Hay armas de fuego involucradas?", pt: "ARMA DE FUEGO" },
            { texto: "¿Se ha utilizado arma blanca?", pt: "ARMA BLANCA" },
            { texto: "¿Es una agresión física sin armas?", pt: "AGRESIÓN FÍSICA" }
        ]
    },
    "INCENDIO": {
        preguntas: [
            { texto: "¿Incendio en interior de vivienda/edificio?", pt: "FUEGO ESTRUCTURAL" },
            { texto: "¿Incendio de vehículo en vía pública?", pt: "FUEGO VEHÍCULO" },
            { texto: "¿Incendio de pastos o zona forestal?", pt: "FUEGO VEGETACIÓN" }
        ]
    }
};

window.dbSubcategorias112 = {
    "CAÍDA": {
        sg_opciones: ["Carretera", "Domicilio", "Metro", "Renfe", "Zona Pública"],
        prioridad: "2",
        instrucciones: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca y espere en zona segura.",
        despacho: "Confirmar si la caída es a distinto nivel o en vía pública.",
        agencias: ["P. MUNICIPAL MADRID", "SAMUR-PC"]
    },
    "ACCIDENTE": {
        sg_opciones: ["Sin SG", "Vía Urbana", "Autovía", "Cruce"],
        prioridad: "1",
        instrucciones: "Asegure la zona. Evite mover a los heridos salvo riesgo inminente de incendio. Mantenga la vía despejada.",
        despacho: "Aviso a Guardia Civil de Tráfico o Policía Municipal de Madrid según la vía. Activación sanitaria prioritaria.",
        agencias: ["P. MUNICIPAL MADRID", "SAMUR-PC"]
    },
    "FUEGO ESTRUCTURAL": {
        sg_opciones: ["Vivienda altura", "Chalet/Bajo", "Nave Industrial", "Local Comercial"],
        prioridad: "1",
        instrucciones: "Evacúe el edificio cerrando puertas a su paso. No utilice ascensores.",
        despacho: "Tren de ataque completo. Confirmar atrapados para elevar nivel de alerta médica.",
        agencias: ["BOMBEROS C.M", "P. NACIONAL", "SUMMA 112"]
    }
};

window.cascadaCat = null; window.cascadaPt = null; window.cascadaSg = null;
window.tipificacionActual = null; window.prioridadActual = "3";

setTimeout(() => {
    let selectCat = document.getElementById('cascada-cat');
    if (selectCat) {
        let html = '<option value="">-- SELECCIONE CATEGORÍA --</option>';
        Object.keys(window.dbPreguntas112).forEach(cat => { html += `<option value="${cat}">${cat}</option>`; });
        selectCat.innerHTML = html;
    }
}, 1500);

window.onCascadaCat = function() {
    let val = document.getElementById('cascada-cat').value;
    let divPreg = document.getElementById('paso-preguntas');
    let selPreg = document.getElementById('cascada-pt');
    
    document.getElementById('paso-dinamicos').classList.add('hidden');
    document.getElementById('paso-dinamicos').classList.remove('flex');
    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none');
    document.getElementById('tip-header-title').innerText = val ? val : "PULSE PARA TIPIFICAR";

    if (!val) { divPreg.classList.add('hidden'); divPreg.classList.remove('flex'); window.cascadaCat = null; return; }

    window.cascadaCat = val; window.cascadaPt = null;
    let html = '<option value="">-- RESPONDA LA PREGUNTA --</option>';
    window.dbPreguntas112[val].preguntas.forEach(p => { html += `<option value="${p.pt}">${p.texto}</option>`; });
    selPreg.innerHTML = html;
    divPreg.classList.remove('hidden'); divPreg.classList.add('flex');
};

window.onCascadaPt = function() {
    let ptVal = document.getElementById('cascada-pt').value;
    let divDin = document.getElementById('paso-dinamicos');
    let selSg = document.getElementById('cascada-sg');

    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none');
    if (!ptVal) { divDin.classList.add('hidden'); divDin.classList.remove('flex'); window.cascadaPt = null; document.getElementById('tip-header-title').innerText = window.cascadaCat; return; }

    window.cascadaPt = ptVal;
    document.getElementById('tip-header-title').innerText = `${window.cascadaCat} / ${window.cascadaPt}`;
    
    let html = '<option value="">-- SELECCIONE ENTORNO --</option>';
    let datosPt = window.dbSubcategorias112[ptVal];
    if (datosPt && datosPt.sg_opciones) { datosPt.sg_opciones.forEach(sg => { html += `<option value="${sg}">${sg}</option>`; }); } 
    else { html += `<option value="SIN SG">SIN SINGULARIDAD (SG)</option>`; }
    selSg.innerHTML = html;
    divDin.classList.remove('hidden'); divDin.classList.add('flex');
};

window.onCascadaSg = function() {
    let sgVal = document.getElementById('cascada-sg').value;
    let btnCalc = document.getElementById('btn-calcular-prio');
    if (!sgVal) { window.cascadaSg = null; btnCalc.classList.add('opacity-50', 'pointer-events-none', 'bg-slate-800'); btnCalc.classList.remove('bg-blue-600', 'hover:bg-blue-500'); return; }
    window.cascadaSg = sgVal;
    btnCalc.classList.remove('opacity-50', 'pointer-events-none', 'bg-slate-800');
    btnCalc.classList.add('bg-blue-600', 'hover:bg-blue-500');
};

window.finalizarCascada = function() {
    document.getElementById('menu-cascada').classList.add('hidden'); document.getElementById('menu-cascada').classList.remove('flex');
    document.getElementById('resultado-tipificacion').classList.remove('hidden'); document.getElementById('resultado-tipificacion').classList.add('flex');

    let tipoCompleto = `${window.cascadaCat}/${window.cascadaPt} - ${window.cascadaSg}`;
    document.getElementById('tip-header-title').innerText = tipoCompleto;
    
    let datosPt = window.dbSubcategorias112[window.cascadaPt] || { prioridad: "3", instrucciones: "Sin protocolo", despacho: "", agencias: [] };
    window.prioridadActual = datosPt.prioridad;
    
    let boxPrio = document.getElementById('tip-header-priority');
    boxPrio.innerText = window.prioridadActual; boxPrio.classList.remove('hidden');

    document.getElementById('res-instrucciones').innerText = datosPt.instrucciones;
    document.getElementById('res-despacho').innerText = datosPt.despacho;

    let badgesHtml = '';
    document.querySelectorAll('#gest-agencias input[type="checkbox"]').forEach(chk => chk.checked = false);
    datosPt.agencias.forEach(ag => {
        badgesHtml += `<span class="bg-red-100 text-red-800 border border-red-300 font-black text-[9px] px-2 py-0.5 rounded shadow-sm uppercase">${ag}</span>`;
        let checkbox = document.querySelector(`#gest-agencias input[value="${ag}"]`);
        if (checkbox) checkbox.checked = true;
    });
    document.getElementById('res-badges').innerHTML = badgesHtml || '<span class="text-[9px] text-slate-400 italic">No hay agencias preasignadas.</span>';

    window.tipificacionActual = tipoCompleto;
};

window.reiniciarCascada = function() {
    window.cascadaCat = null; window.cascadaPt = null; window.cascadaSg = null; window.tipificacionActual = null; window.prioridadActual = "3";
    document.getElementById('resultado-tipificacion').classList.add('hidden'); document.getElementById('resultado-tipificacion').classList.remove('flex');
    document.getElementById('menu-cascada').classList.remove('hidden'); document.getElementById('menu-cascada').classList.add('flex');
    document.getElementById('tip-header-title').innerText = "PULSE PARA TIPIFICAR";
    document.getElementById('tip-header-priority').classList.add('hidden');
    document.getElementById('cascada-cat').value = ""; document.getElementById('paso-preguntas').classList.add('hidden');
    document.getElementById('paso-dinamicos').classList.add('hidden'); document.getElementById('cascada-vic').value = "0";
    document.getElementById('btn-calcular-prio').classList.add('opacity-50', 'pointer-events-none', 'bg-slate-800');
    document.getElementById('btn-calcular-prio').classList.remove('bg-blue-600');
};

// Modificamos la tuya actual para que lea la ventana
// =================================================================
// BOTÓN: EMITIR AVISO AL T.A.S.
// =================================================================
window.enviarFichaOficial = function() {
    // 1. Comprobamos si el Wizard (Cascada) ha terminado
    if (!window.tipificacionActual) { 
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Completa la tipificación primero", "error"); 
        return; 
    }
    
    // 2. Comprobamos la calle
    let municipio = document.getElementById('gest-municipio').value;
    let calle = document.getElementById('gest-calle').value.trim();
    if (municipio === "" || calle.length < 3) { 
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Falta Municipio o Vía Pública", "error"); 
        return; 
    }

    let numero = document.getElementById('gest-numero').value.trim();
    let acceso = document.getElementById('gest-acceso').value.trim();
    let ubiFull = calle;
    if (numero !== "") ubiFull += `, Num: ${numero}`;
    ubiFull += ` (${municipio})`;
    if (acceso !== "") ubiFull += ` [Acceso: ${acceso}]`;

    // 3. Recogemos las agencias
    let agenciasMarcadas = ["Madrid 112"]; 
    document.querySelectorAll('#gest-agencias input[type="checkbox"]:checked').forEach(chk => { 
        agenciasMarcadas.push(chk.value); 
    });

    const telefonoField = document.getElementById('gest-telf');
    const sourceField = document.getElementById('gest-id-origen');
    let telefono = String((telefonoField && telefonoField.value) || (sourceField && sourceField.value) || '').trim();
    let nombre = document.getElementById('gest-nombre').value || "Anónimo";
    let comentario = document.getElementById('gest-input-comentario').value || "Sin notas iniciales.";
    
    let elVic = document.getElementById('cascada-vic');
    let numVictimas = elVic ? elVic.value : "0";
    let timeStr = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});

    // 4. Montamos los datos
    let datosAviso = {
        tipo: window.tipificacionActual, 
        agencias: agenciasMarcadas,
        operador: document.getElementById('agent-name').innerText || "OPERADOR 112",
        telefono_alertante: telefono, 
        nombre_alertante: nombre,
        ubicacion: ubiFull, 
        acceso: acceso, 
        prioridad: window.prioridadActual,
        seguimiento: {
            log: [{ time: timeStr, author: "SISTEMA 112", text: `Protocolo: ${window.tipificacionActual}. Víctimas: ${numVictimas}` }],
            comentarios_op: comentario, 
            states: {}, 
            municipio: municipio, 
            entorno: "VÍA PÚBLICA",
            prioridad: window.prioridadActual, 
            telefono: telefono, 
            nombre: nombre
        }
    };

    let gpsSige = window.mdtObtenerGpsSigeActual(ubiFull);
    if (gpsSige) {
        datosAviso.seguimiento.sige_pos = gpsSige;
        datosAviso.seguimiento.gemma_pos = gpsSige;
        datosAviso.seguimiento.gps = gpsSige;
        datosAviso.seguimiento.gps_pos = gpsSige;
        datosAviso.seguimiento.coords = gpsSige;
        datosAviso.seguimiento.coordenadas = gpsSige;
    }

    // Agencias en estado Pendiente
    agenciasMarcadas.forEach(ag => { 
        datosAviso.seguimiento.states[ag] = { estado: "Asignado", comentario: "Via SENECA", cambio: timeStr }; 
    });

    // 5. Enviamos al LUA
    fetch(`https://${GetParentResourceName()}/emitirAvisoTAS`, { 
        method: 'POST', 
        body: JSON.stringify(datosAviso) 
    }).then(() => {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Aviso derivado al TAS con éxito.", "exito");
        
        // Limpiamos las cajas
        ['gest-telf','gest-nombre','gest-calle','gest-numero','gest-acceso','gest-input-comentario'].forEach(id => {
            let el = document.getElementById(id);
            if(el) el.value = "";
        });
        window.reiniciarCascada();
    }).catch(e => void 0);
};

// =================================================================
// BOTÓN: ARCHIVAR FICHA (Guardado silencioso)
// =================================================================
window.guardarFichaSilenciosa = function() {
    // Aquí puedes añadir en el futuro un fetch al LUA para guardarlo en un historial SQL
    if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Ficha archivada en el histórico.", "exito");
    
    // Limpiamos las cajas
    ['gest-telf','gest-nombre','gest-calle','gest-numero','gest-acceso','gest-input-comentario'].forEach(id => {
        let el = document.getElementById(id);
        if(el) el.value = "";
    });
    window.reiniciarCascada();
};

// Override final de centralita TAS: una llamada nueva aparca las activas y no libera lineas ajenas.
window.iniciarLlamadaEnLinea = function(tipoLlamada = 'civil', targetId = null) {
    if (!window.estadoLineas) return false;
    if (!targetId && tipoLlamada === 'civil') {
        let boxGest = document.getElementById('gest-id-origen');
        let boxTas = document.getElementById('tas-view-id-origen');
        if (boxGest && boxGest.value && boxGest.value !== "N/A") {
            targetId = parseInt(boxGest.value);
        } else if (boxTas && boxTas.innerText && boxTas.innerText !== "N/A") {
            targetId = parseInt(boxTas.innerText);
        } else if (window.currentCallSource) {
            targetId = window.currentCallSource;
        }
    }

    let destino = window.lineaActiva;
    if (!window.estadoLineas[destino] || window.estadoLineas[destino].estado !== 'libre') {
        destino = window.obtenerLineaLibre ? window.obtenerLineaLibre() : null;
    }
    if (!destino) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("No hay lineas libres para atender la llamada.", "error");
        return false;
    }

    for (let i = 1; i <= 3; i++) {
        let line = window.estadoLineas[i];
        if (i !== destino && line && line.estado === 'activa' && line.tipo !== 'conferencia') {
            window.ponerLineaEnEspera(i);
        }
    }

    window.lineaActiva = destino;
    window.estadoLineas[destino].estado = 'activa';
    window.estadoLineas[destino].tipo = tipoLlamada;
    window.estadoLineas[destino].idLlamada = targetId;
    window.estadoLineas[destino].destinoIntercom = tipoLlamada === 'intercom' ? targetId : null;
    if (targetId && tipoLlamada === 'civil') window.currentCallSource = targetId;
    window.actualizarInterfazCentralita();
    return true;
};

window.finalizarLlamadaEnLinea = function(numLinea = null) {
    if (!window.estadoLineas) return;
    let linea = Number(numLinea) || window.lineaActiva;
    if (!window.estadoLineas[linea]) linea = window.lineaActiva;
    let oldLine = window.estadoLineas[linea];
    let oldId = oldLine.idLlamada;
    let oldTipo = oldLine.tipo;
    let oldCallId = oldLine.idLlamada;
    let oldParticipantes = oldLine.participantes;
    let oldCanal = oldLine.canal;
    const resumeLine = [1, 2, 3].find((candidate) =>
        candidate !== linea && window.estadoLineas[candidate]?.estado === 'espera'
    );
    const resumeWaitingLine = () => {
        if (!resumeLine || window.estadoLineas[resumeLine]?.estado !== 'espera') return;
        window.setTimeout(() => {
            if (window.estadoLineas[resumeLine]?.estado === 'espera') {
                window.seleccionarLinea(resumeLine);
            }
        }, 400);
    };
    window.estadoLineas[linea].estado = 'libre';
    window.estadoLineas[linea].tipo = null;
    window.estadoLineas[linea].idLlamada = null;
    window.estadoLineas[linea].destinoIntercom = null;
    window.estadoLineas[linea].participantes = null;
    if (String(window.currentCallSource || '') === String(oldId || '')) window.currentCallSource = null;
    window.actualizarInterfazCentralita();
    window.sincronizarMusicaEspera();

    if (oldTipo === 'conferencia') {
        try {
            fetch(`https://${GetParentResourceName()}/controlarVoz`, {
                method: 'POST',
                body: JSON.stringify({ accion: 'colgar_conferencia', canal: oldCanal, targets: oldParticipantes || [] })
            }).catch(() => {}).finally(resumeWaitingLine);
        } catch(err) { resumeWaitingLine(); }
        if (!oldCanal) resumeWaitingLine();
        return;
    }

    if (oldId || oldCallId) {
        try {
            fetch(`https://${GetParentResourceName()}/controlarVoz`, {
                method: 'POST',
                body: JSON.stringify({
                    accion: 'colgar_linea',
                    linea: linea,
                    tipo: oldTipo || 'civil',
                    targetId: oldId,
                    callId: oldCallId || oldId
                })
            }).catch(() => {}).finally(resumeWaitingLine);
        } catch(err) { resumeWaitingLine(); }
    } else {
        resumeWaitingLine();
    }
};








