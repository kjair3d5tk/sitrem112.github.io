(function () {
    'use strict';

    const STORAGE_MUTE = 'mdt_grupo_operativo_mute_v1';
    let grupoCanalActual = null;
    let grupoMensajes = [];
    let grupoNoLeidos = 0;
    let grupoInicializado = false;

    function $(id) {
        return document.getElementById(id);
    }

    function esc(texto) {
        return String(texto || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function estaSilenciado() {
        return localStorage.getItem(STORAGE_MUTE) === '1';
    }

    function tabletEstaAbierta() {
        return document.body && !document.body.classList.contains('hidden');
    }

    function actualizarBotonMute() {
        const btn = $('grupo-operativo-mute');
        if (!btn) return;
        const mute = estaSilenciado();
        btn.classList.toggle('activo', mute);
        btn.innerHTML = mute
            ? '<i class="fa-solid fa-volume-xmark mr-1"></i> Silenciado'
            : '<i class="fa-solid fa-volume-high mr-1"></i> Sonido ON';
    }

    function reproducirSonidoGrupo() {
        if (estaSilenciado()) return;
        const audio = $('audio-grupo-operativo');
        if (!audio) return;
        audio.volume = 0.42;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }

    function detenerSonidoGrupo() {
        const audio = $('audio-grupo-operativo');
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
    }

    function actualizarBadge() {
        const badge = $('badge-grupo-operativo');
        if (!badge) return;
        if (grupoNoLeidos > 0) {
            badge.textContent = grupoNoLeidos > 9 ? '9+' : String(grupoNoLeidos);
            badge.classList.add('visible');
        } else {
            badge.classList.remove('visible');
        }
    }

    function renderMensajes() {
        const cont = $('grupo-operativo-messages');
        if (!cont) return;

        if (!grupoMensajes.length) {
            cont.innerHTML = '<div class="grupo-operativo-empty"><i class="fa-brands fa-whatsapp text-3xl text-green-400 mb-3"></i><div>Sin mensajes en el grupo.</div><div class="mt-2 text-[11px] uppercase tracking-widest">Canal interno exclusivo de tu cuerpo.</div></div>';
            return;
        }

        cont.innerHTML = grupoMensajes.map((msg) => {
            const propio = !!msg.propio;
            const nombre = esc(msg.nombre || msg.autor || 'Operativo');
            const indicativo = msg.indicativo ? `<span class="grupo-operativo-indicativo">${esc(msg.indicativo)}</span>` : '';
            const placa = msg.placa ? `<span class="grupo-operativo-placa">${esc(msg.placa)}</span>` : '';
            return `
                <div class="grupo-operativo-bubble ${propio ? 'propio' : ''}">
                    <div class="grupo-operativo-meta">
                        <span class="grupo-operativo-autor">${indicativo}<span>${nombre}</span>${placa}</span>
                        <span>${esc(msg.hora || '')}</span>
                    </div>
                    <div class="grupo-operativo-texto">${esc(msg.texto || '')}</div>
                </div>
            `;
        }).join('');

        cont.scrollTop = cont.scrollHeight;
    }

    function aplicarCabecera(data) {
        grupoCanalActual = data || null;
        if ($('grupo-operativo-nombre')) $('grupo-operativo-nombre').textContent = data.nombre || 'Grupo Operativo';
        if ($('grupo-operativo-subtitulo')) $('grupo-operativo-subtitulo').textContent = data.subtitulo || 'Canal interno de servicio';
        if ($('grupo-operativo-siglas')) {
            $('grupo-operativo-siglas').textContent = data.siglas || 'INTERNO';
        }
    }

    function obtenerPayloadEnvio() {
        const input = $('grupo-operativo-input');
        const texto = input ? String(input.value || '').trim() : '';
        if (!texto || typeof GetParentResourceName === 'undefined') return null;

        return {
            texto: texto,
            placa: window.agentePlaca || null,
            indicativo: (typeof myCurrentUnit !== 'undefined' && myCurrentUnit) ? myCurrentUnit : null,
            nombre: ($('agent-name') && $('agent-name').innerText) || ($('home-agent-name') && $('home-agent-name').innerText) || 'Operativo',
            rango: window.agenteRangoLabel || 'Operativo',
        };
    }

    window.toggleSonidoGrupoOperativo = function () {
        const nuevo = !estaSilenciado();
        localStorage.setItem(STORAGE_MUTE, nuevo ? '1' : '0');
        if (nuevo) detenerSonidoGrupo();
        actualizarBotonMute();
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(
                nuevo ? 'Grupo operativo silenciado.' : 'Sonido del grupo operativo activado.',
                nuevo ? 'info' : 'exito'
            );
        }
        if (!nuevo) reproducirSonidoGrupo();
    };

    window.enviarMensajeGrupoOperativo = function () {
        const payload = obtenerPayloadEnvio();
        if (!payload) return;

        fetch(`https://${GetParentResourceName()}/grupoOperativoEnviar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload),
        }).catch(() => {});

        const input = $('grupo-operativo-input');
        if (input) input.value = '';
    };

    window.iniciarGrupoOperativo = function () {
        actualizarBotonMute();
        grupoNoLeidos = 0;
        actualizarBadge();

        if (typeof GetParentResourceName === 'undefined') return;

        fetch(`https://${GetParentResourceName()}/grupoOperativoSolicitar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({}),
        }).catch(() => {});

        grupoInicializado = true;
    };

    window.procesarHistorialGrupoOperativo = function (data) {
        if (data && data.placa) {
            window.agentePlaca = data.placa;
        }
        aplicarCabecera(data);
        grupoMensajes = Array.isArray(data.mensajes) ? data.mensajes.slice() : [];
        renderMensajes();
    };

    window.procesarMensajeGrupoOperativo = function (mensaje, tabActiva) {
        if (!mensaje) return;

        const yaExiste = grupoMensajes.some((item) => item.id === mensaje.id);
        if (!yaExiste) {
            grupoMensajes.push(mensaje);
            if (grupoMensajes.length > 80) grupoMensajes.shift();
        }

        const enPestana = tabActiva === 'grupo-operativo' && tabletEstaAbierta();
        if (!enPestana && !mensaje.propio) {
            grupoNoLeidos += 1;
            actualizarBadge();
            reproducirSonidoGrupo();
        }

        if (enPestana || grupoInicializado) {
            renderMensajes();
        }
    };

    window.reproducirNotificacionScu = function () {
        reproducirSonidoGrupo();
    };

    document.addEventListener('keydown', function (event) {
        const input = $('grupo-operativo-input');
        if (!input || document.activeElement !== input) return;
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            window.enviarMensajeGrupoOperativo();
        }
    });

    actualizarBotonMute();
})();
