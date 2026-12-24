(function () {
    const state = {
        open: false,
        job: "",
        resources: [],
        expanded: new Set(),
        pendingPhone: null,
        outgoingPhone: null,
        activePhone: null,
        composing: null,
        phoneBodyHidden: true,
        phoneBodyDisplay: "",
        phoneTabletHidden: false,
        phoneTabletDisplay: "",
        phoneTabletVisibility: "",
        activeBodyHidden: true,
        activeBodyDisplay: "",
        activeTabletHidden: false,
        activeTabletDisplay: "",
        activeTabletVisibility: "",
        centroCalling: false,
        centroConnected: false,
        centroCallId: null,
        centroDestination: null,
        centroDestinationLabel: "",
        centroStartedAtMs: 0,
        centroOverlayVisible: false,
        centroMenuOpen: false,
        canCallCentro: false,
        canUsePanel: false,
        grade: 0
    };
    let phoneTone = null;
    let phoneDurationTimer = null;
    const centroDestinations = {
        CCAS_ZENDAL: "CCAS-ZENDAL",
        MEDICO_DEMORABLE: "6000 MEDICO DEMORABLE",
        MEDICO_URGENTE: "6000 MEDICO URGENTE",
        MESA_COORDINACION: "MESA DE COORDINACION"
    };

    function post(name, payload) {
        return fetch(`https://${GetParentResourceName()}/${name}`, {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=UTF-8" },
            body: JSON.stringify(payload || {})
        }).catch(() => null);
    }

    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function notify(text, type) {
        if (typeof window.mostrarNotificacion === "function") {
            window.mostrarNotificacion(text, type || "info");
        }
    }

    function getPhoneTone() {
        if (phoneTone) return phoneTone;
        phoneTone = document.getElementById("audio-recursos-phone");
        return phoneTone;
    }

    function playPhoneTone() {
        const audio = getPhoneTone();
        if (!audio) return;
        try {
            audio.pause();
            audio.loop = true;
            audio.volume = 0.68;
            audio.muted = false;
            audio.currentTime = 0;
            const attempt = audio.play();
            if (attempt && typeof attempt.catch === "function") {
                attempt.catch(() => {
                    if (!state.pendingPhone) return;
                    setTimeout(() => {
                        if (!state.pendingPhone) return;
                        audio.play().catch(() => {});
                    }, 120);
                });
            }
        } catch (_) {}
    }

    function stopPhoneTone() {
        const audio = getPhoneTone();
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (_) {}
    }

    function formatPhoneDuration(seconds) {
        const total = Math.max(0, Math.floor(Number(seconds) || 0));
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const secs = total % 60;
        return [hours, minutes, secs].map(value => String(value).padStart(2, "0")).join(":");
    }

    function stopPhoneDuration() {
        if (phoneDurationTimer) clearInterval(phoneDurationTimer);
        phoneDurationTimer = null;
    }

    function updatePhoneDuration() {
        if (!state.activePhone && !state.centroConnected) return;
        const duration = document.getElementById("recursos-phone-duration");
        if (!duration) return;
        const startedAt = state.activePhone
            ? (Number(state.activePhone.startedAtMs) || Date.now())
            : (Number(state.centroStartedAtMs) || Date.now());
        duration.textContent = formatPhoneDuration((Date.now() - startedAt) / 1000);
    }

    function startPhoneDuration() {
        stopPhoneDuration();
        updatePhoneDuration();
        phoneDurationTimer = setInterval(updatePhoneDuration, 1000);
    }

    function requestData() {
        post("tabletResourcesPanelData", {}).then((res) => res && res.json ? res.json() : null).then((data) => {
            if (!data) return;
            state.canUsePanel = data.canUseResourcesPanel === true;
            state.resources = Array.isArray(data.resources) ? data.resources : [];
            updatePanelAccess();
            render();
            updateCentroButton(data.canCallCentro === true);
        });
    }


    function localPanelAllowed() {
        const job = String(state.job || '').toLowerCase();
        const grade = Number(state.grade) || 0;
        return (job === 'ambulance' && grade >= 2) || (job === 'firefighter' && grade >= 2);
    }

    function updatePanelAccess() {
        const allowed = localPanelAllowed() && state.canUsePanel;
        const tab = document.getElementById("recursos-side-tab");
        const panel = document.getElementById("recursos-side-panel");
        if (tab) tab.style.display = allowed ? "flex" : "none";
        if (!allowed) {
            state.open = false;
            if (panel) panel.classList.remove("open");
        }
    }
    function updateCentroButton(forceVisible) {
        state.canCallCentro = forceVisible || String(state.job || "").toLowerCase() === "ambulance";
        updateCentroControls();
    }

    function updateCentroControls() {
        const wrapper = document.getElementById("tablet-centro-call-controls");
        const call = document.getElementById("tablet-call-centro-btn");
        const label = document.getElementById("tablet-call-centro-label");
        const menu = document.getElementById("tablet-centro-call-menu");
        const hang = document.getElementById("tablet-hang-centro-btn");
        if (!state.canCallCentro) state.centroMenuOpen = false;
        if (wrapper) {
            wrapper.classList.toggle("hidden", !state.canCallCentro);
            wrapper.classList.toggle("flex", state.canCallCentro);
        }
        if (call) {
            call.disabled = state.centroCalling || state.centroConnected;
            call.setAttribute("aria-expanded", state.centroMenuOpen ? "true" : "false");
            call.title = state.centroDestinationLabel
                ? `${state.centroConnected ? "En llamada con" : "Llamando a"} ${state.centroDestinationLabel}`
                : "Abrir directorio del centro";
        }
        if (label) label.textContent = state.centroConnected ? "EN LLAMADA" : (state.centroCalling ? "LLAMANDO..." : "CENTRO");
        if (menu) menu.classList.toggle("hidden", !state.centroMenuOpen);
        if (hang) hang.classList.toggle("hidden", !(state.centroCalling || state.centroConnected || state.centroCallId));
    }

    function setCentroMenu(open) {
        state.centroMenuOpen = !!open && state.canCallCentro && !state.centroCalling && !state.centroConnected;
        updateCentroControls();
    }

    function resetCentroCall() {
        hideCentroCallOverlay();
        state.centroCalling = false;
        state.centroConnected = false;
        state.centroCallId = null;
        state.centroDestination = null;
        state.centroDestinationLabel = "";
        state.centroStartedAtMs = 0;
        state.centroMenuOpen = false;
        window.stopCallingTone && window.stopCallingTone();
        updateCentroControls();
    }

    function memberRow(member) {
        const src = member.src || "-";
        const role = member.rango || member.grade || member.job || "OPERATIVO";
        const name = member.nombre || "Sin nombre";
        const issi = member.issi || "Sin ISSI";
        const tetraDisabled = member.issi ? "" : "disabled";
        return `<div class="rl-component">
            <div class="rl-component-name" title="${esc(role)} - ${esc(name)}">(${esc(src)}) ${esc(role)} - ${esc(name)}</div>
            <button type="button" class="rl-mini-btn rl-issi-btn" title="ISSI: ${esc(issi)}" data-issi="ISSI: ${esc(issi)}" aria-label="Ver ISSI"><i class="fa-solid fa-id-card"></i></button>
            <button type="button" class="rl-mini-btn" ${tetraDisabled} title="LLAMAR POR TETRA" aria-label="Llamar por TETRA" onclick="window.recursosLateralTetra('${esc(member.issi || "")}')"><i class="fa-solid fa-walkie-talkie"></i></button>
            <button type="button" class="rl-mini-btn" title="LLAMAR POR TELEFONO" aria-label="Llamar por telefono" onclick="window.recursosLateralPhone('${esc(src)}')"><i class="fa-solid fa-phone"></i></button>
        </div>`;
    }

    function render() {
        const body = document.getElementById("recursos-side-body");
        if (!body) return;

        if (!state.resources.length) {
            body.innerHTML = '<div class="rl-empty">Sin recursos activos.</div>';
            return;
        }

        body.innerHTML = state.resources.map((resource) => {
            const callsign = String(resource.callsign || "SIN RECURSO");
            const open = state.expanded.has(callsign);
            const components = Array.isArray(resource.components) ? resource.components : [];
            const compose = state.composing === callsign ? `<div class="rl-compose" onclick="event.stopPropagation()">
                <input id="recursos-sds-input" type="text" maxlength="500" placeholder="Mensaje Motorola" onkeydown="if(event.key==='Enter'){window.recursosLateralSendSds('${esc(callsign)}')}">
                <button type="button" onclick="window.recursosLateralSendSds('${esc(callsign)}')">ENVIAR</button>
            </div>` : "";
            const rows = open ? `<div class="rl-components">${compose}${components.map(memberRow).join("")}</div>` : "";

            return `<section class="rl-resource">
                <div class="rl-resource-head" onclick="window.recursosLateralExpand('${esc(callsign)}')">
                    <span class="rl-arrow">${open ? "v" : ">"}</span>
                    <span class="rl-resource-name" title="${esc(callsign)}">${esc(callsign)}</span>
                    <button type="button" class="rl-sds-btn" title="Enviar mensaje por Motorola" onclick="event.stopPropagation(); window.recursosLateralSds('${esc(callsign)}')"><i class="fa-solid fa-message"></i></button>
                </div>
                ${rows}
            </section>`;
        }).join("");
    }

    function setPanel(open) {
        state.open = open;
        const panel = document.getElementById("recursos-side-panel");
        if (panel) panel.classList.toggle("open", open);
        if (open) requestData();
    }

    window.recursosLateralToggle = function () { setPanel(!state.open); };
    window.recursosLateralClose = function () { setPanel(false); };
    window.recursosLateralExpand = function (callsign) {
        callsign = String(callsign || "");
        if (state.expanded.has(callsign)) state.expanded.delete(callsign);
        else state.expanded.add(callsign);
        render();
    };

    window.recursosLateralTetra = function (issi) {
        issi = String(issi || "").replace(/\D/g, "");
        if (!issi) return notify("Ese componente no tiene ISSI activo.", "error");
        post("privateCallRequest", { targetIssi: issi, ui: "radio" });
    };

    window.recursosLateralPhone = function (src) {
        src = Number(src);
        if (!src) return notify("No se pudo identificar al componente.", "error");
        if (typeof window.iniciarLlamadaEnLinea === "function") {
            const ok = window.iniciarLlamadaEnLinea("civil", src);
            if (ok === false) return;
        }
        post("tabletCallPlayerPhone", { targetSrc: src });
    };

    window.recursosLateralSds = function (callsign) {
        state.composing = String(callsign || "");
        if (state.composing) state.expanded.add(state.composing);
        render();
        setTimeout(() => {
            const input = document.getElementById("recursos-sds-input");
            if (input) input.focus();
        }, 0);
    };

    window.recursosLateralSendSds = function (callsign) {
        const input = document.getElementById("recursos-sds-input");
        const text = input ? input.value.trim() : "";
        if (!text) return;
        post("tabletSendResourceSds", { callsign: callsign, message: text });
        state.composing = null;
        render();
    };

    window.recursosLateralToggleCentroMenu = function (event) {
        if (event) event.stopPropagation();
        setCentroMenu(!state.centroMenuOpen);
    };

    window.recursosLateralCallCentro = function (destination) {
        destination = String(destination || "").toUpperCase();
        const destinationLabel = centroDestinations[destination];
        if (!destinationLabel || state.centroCalling || state.centroConnected) return;
        state.centroDestination = destination;
        state.centroDestinationLabel = destinationLabel;
        state.centroMenuOpen = false;
        state.centroCalling = true;
        updateCentroControls();
        showCentroCallOverlay(false);
        window.startCallingTone && window.startCallingTone();
        post("tabletCallCentro", { destination: destination }).then((response) => {
            if (response) return;
            resetCentroCall();
            notify("No se ha podido iniciar la llamada al centro.", "error");
        });
    };

    window.recursosLateralHangCentro = function () {
        if (!state.centroCalling && !state.centroConnected && !state.centroCallId) return;
        post("colgarIntercom", { mode: "sige", callId: state.centroCallId });
        resetCentroCall();
    };

    function closeOutgoingLine(targetSrc) {
        if (!window.estadoLineas || typeof window.finalizarLlamadaEnLinea !== "function") return;
        for (let i = 1; i <= 3; i++) {
            const line = window.estadoLineas[i];
            if (line && String(line.idLlamada || "") === String(targetSrc || "")) {
                window.finalizarLlamadaEnLinea(i);
                return;
            }
        }
    }

    function setPhonePanelMode(active) {
        const mode = document.getElementById("recursos-phone-mode");
        const icon = document.getElementById("recursos-phone-mode-icon");
        if (mode) mode.textContent = active ? "ENLACE OPERATIVO" : "LLAMADA ENTRANTE";
        if (icon) icon.className = active ? "fa-solid fa-satellite-dish" : "fa-solid fa-phone-volume";
    }

    function captureActiveOverlayState() {
        if (state.centroOverlayVisible || state.activePhone) return;
        state.activeBodyHidden = document.body.classList.contains("hidden");
        state.activeBodyDisplay = document.body.style.display || "";
        const tablet = document.getElementById("tablet-container");
        state.activeTabletHidden = tablet ? tablet.classList.contains("hidden") : false;
        state.activeTabletDisplay = tablet ? (tablet.style.display || "") : "";
        state.activeTabletVisibility = tablet ? (tablet.style.visibility || "") : "";
    }

    function showCentroCallOverlay(connected) {
        captureActiveOverlayState();
        state.centroOverlayVisible = true;
        document.body.classList.remove("hidden");
        document.body.style.display = "flex";
        const tablet = document.getElementById("tablet-container");
        if (tablet && state.activeBodyHidden) {
            tablet.classList.add("hidden");
            tablet.style.display = "none";
            tablet.style.visibility = "hidden";
        }

        const mode = document.getElementById("recursos-phone-mode");
        const icon = document.getElementById("recursos-phone-mode-icon");
        const title = document.getElementById("recursos-phone-title");
        const sub = document.getElementById("recursos-phone-sub");
        const accept = document.getElementById("recursos-phone-accept");
        const hang = document.getElementById("recursos-phone-hang");
        const popup = document.getElementById("recursos-phone-popup");
        const label = state.centroDestinationLabel || "CENTRO COORDINADOR";
        if (mode) mode.textContent = connected ? "ENLACE OPERATIVO" : "LLAMADA SALIENTE";
        if (icon) icon.className = connected ? "fa-solid fa-satellite-dish" : "fa-solid fa-phone-arrow-up-right";
        if (title) title.textContent = connected ? `LINEA CON ${label}` : `LLAMANDO A ${label}`;
        if (sub) {
            sub.innerHTML = connected
                ? '<span class="rl-call-state">CONECTADA</span><strong id="recursos-phone-duration">00:00:00</strong><small>BORRAR para finalizar</small>'
                : '<span class="rl-call-state">PRELLAMADA</span><small>BORRAR para colgar</small>';
        }
        if (accept) accept.classList.add("hidden");
        if (hang) {
            hang.innerHTML = '<i class="fa-solid fa-phone-slash"></i>';
            hang.title = "Finalizar transmision (Borrar)";
        }
        if (popup) {
            popup.classList.remove("rl-call-incoming");
            popup.classList.add("rl-call-active");
            popup.classList.remove("hidden");
        }
        if (connected) {
            if (!state.centroStartedAtMs) state.centroStartedAtMs = Date.now();
            startPhoneDuration();
        }
    }

    function hideCentroCallOverlay() {
        if (!state.centroOverlayVisible) return;
        state.centroOverlayVisible = false;
        stopPhoneDuration();
        if (state.pendingPhone || state.outgoingPhone || state.activePhone) return;
        const popup = document.getElementById("recursos-phone-popup");
        if (popup) {
            popup.classList.add("hidden");
            popup.classList.remove("rl-call-active");
        }
        const tablet = document.getElementById("tablet-container");
        if (tablet) {
            tablet.style.display = state.activeTabletDisplay;
            tablet.style.visibility = state.activeTabletVisibility;
            tablet.classList.toggle("hidden", state.activeTabletHidden);
        }
        document.body.classList.toggle("hidden", state.activeBodyHidden);
        document.body.style.display = state.activeBodyDisplay;
    }

    function showPhoneIncoming(data) {
        state.pendingPhone = data || {};
        state.phoneBodyHidden = document.body.classList.contains("hidden");
        state.phoneBodyDisplay = document.body.style.display || "";
        const tablet = document.getElementById("tablet-container");
        state.phoneTabletHidden = tablet ? tablet.classList.contains("hidden") : false;
        state.phoneTabletDisplay = tablet ? (tablet.style.display || "") : "";
        state.phoneTabletVisibility = tablet ? (tablet.style.visibility || "") : "";
        document.body.classList.remove("hidden");
        document.body.style.display = "flex";
        if (tablet && state.phoneBodyHidden) {
            tablet.classList.add("hidden");
            tablet.style.display = "none";
            tablet.style.visibility = "hidden";
        }
        setPhonePanelMode(false);
        const title = document.getElementById("recursos-phone-title");
        const sub = document.getElementById("recursos-phone-sub");
        if (title) title.textContent = data.callerName || "CENTRAL";
        if (sub) sub.innerHTML = "Llamada al indicativo <strong>ENTER aceptar</strong><span aria-hidden=\"true\">|</span><strong>BORRAR colgar</strong>";
        const popup = document.getElementById("recursos-phone-popup");
        const accept = document.getElementById("recursos-phone-accept");
        const hang = document.getElementById("recursos-phone-hang");
        if (accept) {
            accept.classList.remove("hidden");
            accept.innerHTML = '<i class="fa-solid fa-phone"></i>';
            accept.title = "Aceptar (Enter)";
        }
        if (hang) {
            hang.innerHTML = '<i class="fa-solid fa-phone-slash"></i>';
            hang.title = "Rechazar (Borrar)";
        }
        if (popup) {
            popup.classList.remove("rl-call-active");
            popup.classList.add("rl-call-incoming");
            popup.classList.remove("hidden");
        }
        playPhoneTone();
    }

    function showPhoneOutgoing(data) {
        data = data || {};
        state.outgoingPhone = data;
        const mode = document.getElementById("recursos-phone-mode");
        const icon = document.getElementById("recursos-phone-mode-icon");
        const title = document.getElementById("recursos-phone-title");
        const sub = document.getElementById("recursos-phone-sub");
        const accept = document.getElementById("recursos-phone-accept");
        const hang = document.getElementById("recursos-phone-hang");
        const popup = document.getElementById("recursos-phone-popup");
        if (mode) mode.textContent = "LLAMADA SALIENTE";
        if (icon) icon.className = "fa-solid fa-phone-arrow-up-right";
        if (title) title.textContent = `LLAMANDO A ${data.peerName || "RECURSO"}`;
        if (sub) sub.innerHTML = '<span class="rl-call-state">PRELLAMADA</span><small>Puedes colgar antes de que contesten</small>';
        if (accept) accept.classList.add("hidden");
        if (hang) hang.textContent = "COLGAR";
        if (popup) {
            popup.classList.remove("rl-call-incoming");
            popup.classList.add("rl-call-active");
            popup.classList.remove("hidden");
        }
    }

    function hidePhoneOutgoing() {
        state.outgoingPhone = null;
        if (state.pendingPhone || state.activePhone) return;
        const popup = document.getElementById("recursos-phone-popup");
        if (popup) {
            popup.classList.add("hidden");
            popup.classList.remove("rl-call-active");
        }
        window.stopCallingTone && window.stopCallingTone();
    }

    function hidePhoneIncoming() {
        const popup = document.getElementById("recursos-phone-popup");
        if (popup) {
            popup.classList.add("hidden");
            popup.classList.remove("rl-call-incoming");
        }
        stopPhoneTone();
        const tablet = document.getElementById("tablet-container");
        if (tablet) {
            tablet.style.display = state.phoneTabletDisplay;
            tablet.style.visibility = state.phoneTabletVisibility;
            tablet.classList.toggle("hidden", state.phoneTabletHidden);
        }
        if (state.phoneBodyHidden) {
            document.body.classList.add("hidden");
            document.body.style.display = state.phoneBodyDisplay;
        } else {
            document.body.classList.remove("hidden");
            document.body.style.display = state.phoneBodyDisplay;
        }
        state.pendingPhone = null;
    }

    function showPhoneActive(data) {
        data = data || {};
        state.outgoingPhone = null;
        if (state.pendingPhone) hidePhoneIncoming();
        state.activePhone = data || {};
        state.activePhone.startedAtMs = Number(data.startedAt) > 0 ? Number(data.startedAt) * 1000 : Date.now();
        state.activeBodyHidden = document.body.classList.contains("hidden");
        state.activeBodyDisplay = document.body.style.display || "";
        const tablet = document.getElementById("tablet-container");
        state.activeTabletHidden = tablet ? tablet.classList.contains("hidden") : false;
        state.activeTabletDisplay = tablet ? (tablet.style.display || "") : "";
        state.activeTabletVisibility = tablet ? (tablet.style.visibility || "") : "";

        document.body.classList.remove("hidden");
        document.body.style.display = "flex";
        if (tablet && state.activeBodyHidden) {
            tablet.classList.add("hidden");
            tablet.style.display = "none";
            tablet.style.visibility = "hidden";
        }

        const title = document.getElementById("recursos-phone-title");
        const sub = document.getElementById("recursos-phone-sub");
        const accept = document.getElementById("recursos-phone-accept");
        const hang = document.getElementById("recursos-phone-hang");
        const popup = document.getElementById("recursos-phone-popup");
        setPhonePanelMode(true);
        if (title) title.textContent = `LINEA CON ${data.peerName || "CENTRAL"}`;
        if (sub) sub.innerHTML = `<span class="rl-call-state">CONECTADA</span><strong id="recursos-phone-duration">00:00:00</strong><small>BORRAR para finalizar</small>`;
        if (accept) accept.classList.add("hidden");
        if (hang) hang.textContent = "FINALIZAR TRANSMISION";
        if (popup) {
            popup.classList.remove("rl-call-incoming");
            popup.classList.add("rl-call-active");
            popup.classList.remove("hidden");
        }
        stopPhoneTone();
        window.stopCallingTone && window.stopCallingTone();
        startPhoneDuration();
    }

    function hidePhoneActive() {
        const popup = document.getElementById("recursos-phone-popup");
        if (popup) {
            popup.classList.add("hidden");
            popup.classList.remove("rl-call-active");
            popup.classList.remove("rl-call-incoming");
        }
        const tablet = document.getElementById("tablet-container");
        if (tablet) {
            tablet.style.display = state.activeTabletDisplay;
            tablet.style.visibility = state.activeTabletVisibility;
            tablet.classList.toggle("hidden", state.activeTabletHidden);
        }
        document.body.classList.toggle("hidden", state.activeBodyHidden);
        document.body.style.display = state.activeBodyDisplay;
        stopPhoneTone();
        window.stopCallingTone && window.stopCallingTone();
        stopPhoneDuration();
        state.activePhone = null;
    }

    function keepPhoneVisibleAfterTabletClose() {
        const hasVisibleCall = !!(state.pendingPhone || state.outgoingPhone || state.activePhone
            || state.centroCalling || state.centroConnected || state.centroCallId);
        if (!hasVisibleCall) return false;
        const tablet = document.getElementById("tablet-container");
        state.phoneBodyHidden = true;
        state.phoneBodyDisplay = "";
        state.phoneTabletHidden = true;
        state.phoneTabletDisplay = "";
        state.phoneTabletVisibility = "";
        state.activeBodyHidden = true;
        state.activeBodyDisplay = "";
        state.activeTabletHidden = true;
        state.activeTabletDisplay = "";
        state.activeTabletVisibility = "";
        document.body.classList.remove("hidden");
        document.body.style.display = "flex";
        if (tablet) {
            tablet.classList.add("hidden");
            tablet.style.display = "none";
            tablet.style.visibility = "hidden";
        }
        if (state.centroCalling || state.centroConnected || state.centroCallId) {
            showCentroCallOverlay(state.centroConnected);
        }
        return true;
    }

    window.recursosLateralKeepPhoneVisible = keepPhoneVisibleAfterTabletClose;

    window.recursosLateralPhoneAccept = function () {
        if (!state.pendingPhone || !state.pendingPhone.callId) return;
        post("tabletPhoneAccept", { callId: state.pendingPhone.callId });
        hidePhoneIncoming();
    };

    window.recursosLateralPhoneReject = function () {
        if (state.centroCalling || state.centroConnected || state.centroCallId) {
            window.recursosLateralHangCentro();
            return;
        }
        if (state.activePhone && state.activePhone.callId) {
            post("tabletPhoneHang", { callId: state.activePhone.callId });
            return;
        }
        if (state.outgoingPhone && state.outgoingPhone.callId) {
            post("tabletPhoneHang", { callId: state.outgoingPhone.callId });
            hidePhoneOutgoing();
            return;
        }
        if (!state.pendingPhone || !state.pendingPhone.callId) return;
        post("tabletPhoneReject", { callId: state.pendingPhone.callId });
        hidePhoneIncoming();
    };

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && state.centroMenuOpen) {
            event.preventDefault();
            setCentroMenu(false);
            return;
        }
        if (document.getElementById("recursos-phone-popup")?.classList.contains("hidden")) return;
        if (state.pendingPhone && event.key === "Enter") {
            event.preventDefault();
            window.recursosLateralPhoneAccept();
        } else if ((state.pendingPhone || state.outgoingPhone || state.activePhone
            || state.centroCalling || state.centroConnected || state.centroCallId)
            && (event.key === "Backspace" || event.key === "Delete")) {
            event.preventDefault();
            window.recursosLateralPhoneReject();
        }
    });

    document.addEventListener("click", function (event) {
        if (!state.centroMenuOpen) return;
        const wrapper = document.getElementById("tablet-centro-call-controls");
        if (!wrapper || !wrapper.contains(event.target)) setCentroMenu(false);
    });

    window.addEventListener("message", function (event) {
        const data = event.data || {};
        if (data.action === "open") {
            state.job = data.job || state.job || "";
            state.grade = Number(data.rango || data.grade || state.grade || 0);
            updatePanelAccess();
            updateCentroButton(false);
            requestData();
        }
        if (data.action === "close" || data.action === "tabsum_close") {
            setCentroMenu(false);
            keepPhoneVisibleAfterTabletClose();
        }
        if (data.action === "sync_units") {
            requestData();
        }
        if (data.action === "intercom_outgoing_registered" && state.centroCalling) {
            state.centroCallId = data.callId || state.centroCallId;
            if (data.destino) state.centroDestinationLabel = String(data.destino);
            updateCentroControls();
            showCentroCallOverlay(false);
        }
        if (data.action === "intercom_linea_conectada" && (state.centroCalling || state.centroCallId)) {
            state.centroCallId = data.callId || state.centroCallId;
            state.centroCalling = false;
            state.centroConnected = true;
            state.centroStartedAtMs = Date.now();
            window.stopCallingTone && window.stopCallingTone();
            updateCentroControls();
            showCentroCallOverlay(true);
        }
        if (data.action === "cerrar_intercom_linea" || data.action === "error_intercom") {
            if (!data.callId || String(data.callId) === String(state.centroCallId || "")) {
                resetCentroCall();
            }
        }
        if (data.action === "cancelar_ring_sige_intercom") {
            if (!data.callId || String(data.callId) === String(state.centroCallId || "")) {
                resetCentroCall();
            }
        }
        if (data.action === "tablet_phone_incoming") {
            showPhoneIncoming(data.data || data);
        }
        if (data.action === "tablet_phone_outgoing") {
            const outgoing = data.data || data;
            if (!outgoing.sigeCivilCall) {
                showPhoneOutgoing(outgoing);
            } else if (outgoing.peerSrc && typeof window.iniciarLlamadaEnLinea === 'function') {
                const alreadyAssigned = Object.values(window.estadoLineas || {}).some(line =>
                    line && String(line.idLlamada || '') === String(outgoing.peerSrc)
                );
                if (!alreadyAssigned) window.iniciarLlamadaEnLinea('civil', outgoing.peerSrc);
            }
        }
        if (data.action === "tablet_phone_cancelled") {
            if (state.pendingPhone && String(state.pendingPhone.callId) === String(data.callId)) hidePhoneIncoming();
            if (state.outgoingPhone && String(state.outgoingPhone.callId) === String(data.callId)) hidePhoneOutgoing();
        }
        if (data.action === "tablet_phone_connected") {
            const connected = data.data || data;
            if (!(connected.sigeCivilCall && String(connected.role || '') === 'caller')) {
                showPhoneActive(connected);
            } else {
                hidePhoneOutgoing();
            }
        }
        if (data.action === "tablet_phone_ended") {
            const ended = data.data || data;
            if (ended.sigeCivilCall && String(ended.role || '') === 'caller') {
                closeOutgoingLine(ended.peerSrc);
            }
            const active = state.activePhone;
            if (active && String(active.callId) === String(ended.callId)) {
                if (String(active.role || ended.role || "") === "caller") closeOutgoingLine(active.peerSrc || ended.peerSrc);
                hidePhoneActive();
            }
            if (state.outgoingPhone && String(state.outgoingPhone.callId) === String(ended.callId)) hidePhoneOutgoing();
        }
        if (data.action === "tablet_phone_failed") {
            hidePhoneOutgoing();
            window.stopCallingTone && window.stopCallingTone();
            closeOutgoingLine(data.targetSrc);
            notify(data.reason || "No se pudo completar la llamada.", "error");
        }
    });

    window.recursosLateralShowOutgoingPhone = showPhoneOutgoing;

    setInterval(function () {
        if (state.open && state.canUsePanel) requestData();
    }, 5000);
})();
