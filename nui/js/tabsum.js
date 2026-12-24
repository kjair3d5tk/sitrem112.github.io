(function () {
    const resourceName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "mdt_madrid";
    let root;
    let currentView = "lock";
    let currentSitremPage = "login";
    let currentSitremResource = "";
    const crewUpdateTimers = {};
    let loadingProgressTimer;
    let clockTimer;
    let currentTabletIncident = null;
    let currentMobilePage = "incident";
    let selectedTabletPatient = 0;
    let tabletPatientDraftMode = false;
    let pendingTabletPatientPayload = null;
    let pendingTabletStateKey = null;
    let confirmationMode = "exit";
    let confirmationBusy = false;
    let tabletPatientRowsKey = "";
    let tabletReportRowsKey = "";
    let hospitalDraftTimer = null;
    let tabletFinalOutcomeTimer = null;
    let tabletHospitalReferenceTimer = null;
    let priorityAlertTimer = null;
    let priorityAlertTrackedKey = "";
    let priorityAlertVisibleKey = "";
    let priorityAlertDismissedKey = "";
    let priorityAlertObservedAt = 0;
    let tabletTextEntryActive = false;
    let displayedTabletReferenceHospital = "";
    let committedDestinationHospital = "";
    let committedDestinationReason = "";
    let lastDataTransmissionKey = "";
    let lastDataTransmissionAt = 0;
    const PRIORITY_ALERT_DELAY_MS = 60000;
    const PRIORITY_ALERT_DEFAULT_MESSAGE = "INTERVENCION PRIORIDAD CERO!. Han pasado 1 minuto y no hay pulsado la clave 2. Por favor, active la clave 2 y dirijase hacia el incidente lo antes posible";
    const PRIORITY_ALERT_AUTOMATIC_MESSAGE = PRIORITY_ALERT_DEFAULT_MESSAGE;
    const SHOW_EMPTY_INCIDENT_LAYOUT = false;
    const clockTimeFormatter = new Intl.DateTimeFormat("es-ES", {
        timeZone: "Europe/Madrid",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
    const clockLongDateFormatter = new Intl.DateTimeFormat("es-ES", {
        timeZone: "Europe/Madrid",
        weekday: "long",
        day: "numeric",
        month: "long"
    });
    const clockShortDateFormatter = new Intl.DateTimeFormat("es-ES", {
        timeZone: "Europe/Madrid",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
    const tabletHospitalCatalog = Object.freeze([
        "VALLECAS - H INFANTA LEONOR",
        "CLINICA DE LA CONCEPCION",
        "CLINICO SAN CARLOS",
        "DOCE DE OCTUBRE",
        "GETAFE-HOSPITAL UNIVERSITARIO DE GETAFE",
        "GOMEZ HULLA (MILITAR)",
        "GREGORIO MARAÑON",
        "LA PAZ",
        "LA PRINCESA",
        "LEGANES - SEVERO OCHOA",
        "RAMON Y CAJAL",
        "MOLAR - CUE",
        "PARLA - H INFANTA CRISTINA",
        "MAJADAHONDA - P HIERRO. NUEVO HOSPITAL",
        "ALCALA DE HENARES - H PRINCIPE DE ASTURIAS",
        "TORREJON - HOSPITAL UNIVERSITARIO DE TORREJON",
        "VALDEMORO - H INFANTA ELENA",
        "MOSTOLES - REY JUAN CARLOS",
        "SAN SEBASTIAN DE LOS REYES - H. INFANTA SOFIA",
        "ARGANDA - H. SURESTE",
        "FUNDACION ALCORCÓN",
        "HOSPITAL DEL TAJO (ARANJUEZ)",
        "COLLADO VILLALBA",
        "EL ESCORIAL",
        "EL HENARES",
        "FUENLABRADA - H. UNIVERSITARIO DE FUENLABRADA"
    ]);

    function post(endpoint, payload = {}) {
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        const timeout = setTimeout(() => {
            if (controller) controller.abort();
        }, 12000);
        return fetch(`https://${resourceName}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=UTF-8" },
            body: JSON.stringify(payload),
            ...(controller ? { signal: controller.signal } : {})
        }).then(response => response.json()).catch(() => ({})).finally(() => clearTimeout(timeout));
    }

    function playDataTransmissionSound(data = {}) {
        const key = `${formatSitremResource(data.resource)}:${stringValue(data.incidentId)}`;
        const now = Date.now();
        if (key && key === lastDataTransmissionKey && now - lastDataTransmissionAt < 3000) return;
        lastDataTransmissionKey = key;
        lastDataTransmissionAt = now;
        const audio = document.getElementById("audio-envio-datos-tetra");
        if (!audio) return;
        audio.pause();
        audio.volume = 0.12;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }

    function startPriorityAlertSound() {
        const audio = document.getElementById("audio-alerta-p0-siam");
        if (!audio) return;
        audio.pause();
        audio.loop = true;
        audio.volume = 0.15;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }

    function stopPriorityAlertSound() {
        const audio = document.getElementById("audio-alerta-p0-siam");
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
    }

    function setPriorityAlertMessage(message) {
        if (!root) return;
        const output = root.querySelector("#tabsum-priority-alert-message");
        if (output) output.textContent = stringValue(message || PRIORITY_ALERT_DEFAULT_MESSAGE);
    }

    function showPriorityAlert(message = PRIORITY_ALERT_DEFAULT_MESSAGE) {
        if (!root) return;
        setPriorityAlertMessage(message);
        const alert = root.querySelector("#tabsum-priority-alert");
        if (!alert) return;
        const wasHidden = alert.classList.contains("tabsum-hidden");
        alert.classList.remove("tabsum-hidden");
        alert.setAttribute("aria-hidden", "false");
        if (wasHidden) startPriorityAlertSound();
    }

    function concealPriorityAlert() {
        stopPriorityAlertSound();
        if (!root) return;
        const alert = root.querySelector("#tabsum-priority-alert");
        if (!alert) return;
        alert.classList.add("tabsum-hidden");
        alert.setAttribute("aria-hidden", "true");
        priorityAlertVisibleKey = "";
    }

    function hidePriorityAlert() {
        const dismissedKey = priorityAlertVisibleKey || priorityAlertTrackedKey;
        if (dismissedKey) priorityAlertDismissedKey = dismissedKey;
        concealPriorityAlert();
    }

    function dismissPriorityAlert() {
        const incidentId = currentTabletIncident
            ? stringValue(currentTabletIncident.sourceId || currentTabletIncident.id)
            : "";
        post("tabsumDismissPriorityAlert", {
            resource: currentSitremResource,
            incidentId,
            alertKey: priorityAlertVisibleKey || priorityAlertTrackedKey
        });
        hidePriorityAlert();
    }

    function createInterface() {
        root = document.createElement("div");
        root.id = "tabsum-root";
        root.className = "tabsum-hidden";
        root.innerHTML = `
            <div class="tabsum-stage">
                <div class="tabsum-device">
                    <div class="tabsum-screen" tabindex="0">
                        <section class="tabsum-view tabsum-lock" data-view="lock">
                            <div class="tabsum-lock-info">
                                <div id="tabsum-lock-time" class="tabsum-lock-time">00:00</div>
                                <div id="tabsum-lock-date" class="tabsum-lock-date"></div>
                            </div>
                            <div class="tabsum-lock-status" aria-hidden="true">
                                <i class="fa-solid fa-wifi"></i>
                                <i class="fa-solid fa-battery-three-quarters"></i>
                            </div>
                        </section>

                        <section class="tabsum-view tabsum-login tabsum-hidden" data-view="login">
                            <div class="tabsum-login-shade"></div>
                            <div class="tabsum-login-card">
                                <div class="tabsum-avatar"><i class="fa-regular fa-user"></i></div>
                                <div class="tabsum-login-name">SUMMA Mobile 1</div>
                                <form id="tabsum-login-form" autocomplete="off">
                                    <div class="tabsum-password-row tabsum-access-row">
                                        <button type="submit" title="Acceder" aria-label="Acceder"><i class="fa-solid fa-arrow-right"></i></button>
                                    </div>
                                    <div id="tabsum-login-error" class="tabsum-login-error" aria-live="polite"></div>
                                </form>
                            </div>
                            <button class="tabsum-login-power" type="button" title="Cerrar tablet" aria-label="Cerrar tablet">
                                <i class="fa-solid fa-power-off"></i>
                            </button>
                        </section>

                        <section class="tabsum-view tabsum-desktop tabsum-hidden" data-view="desktop">
                            <div class="tabsum-wallpaper-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
                            <div class="tabsum-desktop-icons">
                                <button type="button" class="tabsum-desktop-icon" data-app="Equipo"><i class="fa-solid fa-computer"></i><span>Este equipo</span></button>
                                <button type="button" class="tabsum-desktop-icon" data-app="SitremMobile"><i class="fa-solid fa-star-of-life"></i><span>SitremMobile</span></button>
                                <button type="button" class="tabsum-desktop-icon" data-app="Documentos"><i class="fa-solid fa-folder"></i><span>Documentos</span></button>
                                <button type="button" class="tabsum-desktop-icon" data-app="Papelera"><i class="fa-regular fa-trash-can"></i><span>Papelera de reciclaje</span></button>
                            </div>

                            <div id="tabsum-start-menu" class="tabsum-start-menu tabsum-hidden">
                                <div class="tabsum-start-user"><div class="tabsum-start-avatar"><i class="fa-regular fa-user"></i></div><span>SUMMA Mobile 1</span></div>
                                <div class="tabsum-start-list">
                                    <button type="button"><i class="fa-solid fa-file-lines"></i><span>Documentos</span></button>
                                    <button type="button"><i class="fa-solid fa-gear"></i><span>Configuración</span></button>
                                </div>
                                <button id="tabsum-logout" class="tabsum-logout" type="button"><i class="fa-solid fa-power-off"></i><span>Cerrar sesión</span></button>
                            </div>

                            <div id="tabsum-toast" class="tabsum-toast tabsum-hidden"></div>
                            <footer class="tabsum-taskbar">
                                <button id="tabsum-start" type="button" class="tabsum-start" title="Inicio"><i class="fa-brands fa-windows"></i></button>
                                <div class="tabsum-search"><i class="fa-solid fa-magnifying-glass"></i><span>Escribe aquí para buscar</span></div>
                                <button type="button" class="tabsum-task-icon" title="Vista de tareas"><i class="fa-regular fa-window-restore"></i></button>
                                <button type="button" class="tabsum-task-icon" title="Explorador de archivos"><i class="fa-solid fa-folder"></i></button>
                                <button type="button" class="tabsum-task-icon" title="Microsoft Edge"><i class="fa-brands fa-edge"></i></button>
                                <div class="tabsum-tray">
                                    <i class="fa-solid fa-chevron-up"></i>
                                    <i class="fa-solid fa-wifi"></i>
                                    <i class="fa-solid fa-volume-high"></i>
                                    <div><span id="tabsum-task-time">00:00</span><span id="tabsum-task-date"></span></div>
                                </div>
                            </footer>
                        </section>

                        <section class="tabsum-view tabsum-sitrem tabsum-hidden" data-view="sitrem">
                            <header class="tabsum-sitrem-titlebar">
                                <div class="tabsum-sitrem-app-name"><img src="img/logo-summa.png" alt=""><span>SIÑAM</span></div>
                                <div class="tabsum-sitrem-developer">Desarrollado por RETIRO IT</div>
                                <div class="tabsum-sitrem-window-actions">
                                    <button type="button" id="tabsum-sitrem-minimize" title="Minimizar"><i class="fa-solid fa-minus"></i></button>
                                    <button type="button" id="tabsum-sitrem-maximize" title="Maximizado" aria-label="Maximizado"><i class="fa-regular fa-square"></i></button>
                                    <button type="button" id="tabsum-sitrem-close" title="Cierre desactivado. Utiliza Salir" aria-label="Cierre desactivado" disabled><i class="fa-solid fa-xmark"></i></button>
                                </div>
                            </header>

                            <div class="tabsum-sitrem-toolbar">
                                <nav class="tabsum-sitrem-nav tabsum-hidden" aria-label="Secciones de SIÑAM">
                                    <button type="button" class="is-active" data-sitrem-section="crew"><i class="fa-solid fa-users"></i><span>Dotación</span></button>
                                    <button type="button"><i class="fa-solid fa-user-graduate"></i><span>Alumnos</span></button>
                                    <button type="button"><i class="fa-solid fa-file-lines"></i><span>Visor Informes</span></button>
                                </nav>
                                <span class="tabsum-sitrem-info"><i class="fa-solid fa-circle-info"></i></span>
                                <button type="button" class="tabsum-sitrem-power" title="Salir"><i class="fa-solid fa-power-off"></i><span>Salir</span></button>
                            </div>

                            <div class="tabsum-sitrem-content">
                                <section class="tabsum-sitrem-page tabsum-sitrem-login-page" data-sitrem-page="login">
                                    <div class="tabsum-sitrem-main">
                                        <main class="tabsum-sitrem-login-panel">
                                            <img class="tabsum-sitrem-main-logo" src="img/embarcados/summa.png" alt="SaludMadrid SUMMA 112">
                                            <form id="tabsum-sitrem-form" autocomplete="off">
                                                <label for="tabsum-sitrem-resource">Recurso</label>
                                                <input id="tabsum-sitrem-resource" name="resource" type="text" value="" spellcheck="false">
                                                <button type="submit">Entrar</button>
                                            </form>
                                        </main>

                                        <div class="tabsum-sitrem-gallery" aria-label="Galería SUMMA 112">
                                            <img src="img/tabsum/sitrem-1.jpg" alt="Equipo SUMMA 112">
                                            <img src="img/tabsum/sitrem-5.jpg" alt="Helicóptero SUMMA 112">
                                            <img src="img/tabsum/sitrem-3.jpg" alt="Salvamento acuático">
                                            <img src="img/tabsum/sitrem-2.jpg" alt="Intervención SUMMA 112">
                                            <div class="tabsum-sitrem-gallery-logo"><img src="img/embarcados/summa.png" alt="SUMMA 112"></div>
                                            <img src="img/tabsum/sitrem-6.jpg" alt="Operativo SUMMA 112">
                                            <img src="img/tabsum/sitrem-7.jpg" alt="Rescate SUMMA 112">
                                            <img src="img/tabsum/sitrem-4.jpg" alt="Vehículo SUMMA 112">
                                            <img src="img/tabsum/sitrem-8.jpg" alt="Asistencia SUMMA 112">
                                        </div>
                                    </div>

                                    <aside class="tabsum-sitrem-release">
                                        <div class="tabsum-sitrem-version">Versión 1.3.9.7</div>
                                        <div class="tabsum-sitrem-release-note">
                                            Por seguridad se elimina la recuperación de dotación, nuevo visionado de informes y acceso al histórico de informes.
                                        </div>
                                    </aside>
                                </section>

                                <section class="tabsum-sitrem-page tabsum-sitrem-crew-page tabsum-hidden" data-sitrem-page="crew">
                                    <fieldset class="tabsum-crew-fieldset">
                                        <legend>Equipo Asistencial</legend>
                                        <div class="tabsum-crew-head"><span></span><strong>TIP</strong><strong>Contraseña</strong></div>
                                        <div class="tabsum-crew-row"><i class="fa-solid fa-user"></i><strong>Médico</strong><input class="tabsum-tip-input" data-role="doctor" type="text" maxlength="4" inputmode="numeric" aria-label="TIP Médico"><input type="password" aria-label="Contraseña Médico"></div>
                                        <div class="tabsum-crew-row"><i class="fa-solid fa-user"></i><strong>Enfermera/o</strong><input class="tabsum-tip-input" data-role="nurse" type="text" maxlength="4" inputmode="numeric" aria-label="TIP Enfermería"><input type="password" aria-label="Contraseña Enfermería"></div>
                                        <div class="tabsum-crew-row"><i class="fa-solid fa-user"></i><strong>TES1</strong><input class="tabsum-tip-input" data-role="tes1" type="text" maxlength="4" inputmode="numeric" aria-label="TIP TES1"><input type="password" aria-label="Contraseña TES1"></div>
                                        <div class="tabsum-crew-row"><i class="fa-solid fa-user"></i><strong>TES2</strong><input class="tabsum-tip-input" data-role="tes2" type="text" maxlength="4" inputmode="numeric" aria-label="TIP TES2"><input type="password" aria-label="Contraseña TES2"></div>
                                        <div class="tabsum-crew-message" aria-live="polite"></div>
                                        <button class="tabsum-crew-submit" type="button">Enviar</button>
                                    </fieldset>
                                </section>

                                <section class="tabsum-sitrem-page tabsum-sitrem-loading-page tabsum-hidden" data-sitrem-page="loading">
                                    <div class="tabsum-loading-block">
                                        <div class="tabsum-loading-heading">
                                            <span id="tabsum-loading-text">Actualizando la lista de Farmacos, Hospitales, CIE9, etc ...</span>
                                            <span class="tabsum-loading-status-icons" aria-hidden="true"><i class="fa-solid fa-desktop"></i><i class="fa-solid fa-circle"></i><i class="fa-solid fa-wifi"></i></span>
                                        </div>
                                        <div class="tabsum-loading-progress-row">
                                            <div class="tabsum-loading-track" id="tabsum-loading-progress" aria-label="Progreso de carga"></div>
                                            <strong id="tabsum-loading-percentage">0%</strong>
                                        </div>
                                    </div>
                                </section>

                                <section class="tabsum-sitrem-page tabsum-sitrem-home-page tabsum-hidden" data-sitrem-page="home">
                                    <div class="tabsum-sitrem-home-content">
                                        <article id="tabsum-mobile-workspace" class="tabsum-mobile-workspace tabsum-hidden">
                                            <header class="tabsum-mobile-incident-header">
                                                <nav aria-label="Hojas del incidente">
                                                    <button type="button" class="is-active" data-tabsum-mobile-tab="incident">Incidente</button>
                                                    <button type="button" data-tabsum-mobile-tab="list">Listado</button>
                                                    <button type="button" data-tabsum-mobile-tab="affected">Afectado</button>
                                                </nav>
                                                <div class="tabsum-mobile-incident-number"><span>Incidente:</span><strong id="tabsum-mobile-incident-number">---</strong></div>
                                            </header>

                                            <main class="tabsum-mobile-page-stage">
                                                <section class="tabsum-mobile-page tabsum-mobile-incident-page" data-tabsum-mobile-page="incident">
                                                    <div class="tabsum-mobile-incident-form">
                                                        <div class="tabsum-mobile-field tabsum-mobile-half tabsum-mobile-activation-field"><label for="tabsum-mobile-activation">F. Activaci&oacute;n:</label><input id="tabsum-mobile-activation" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-half tabsum-mobile-call-field"><label for="tabsum-mobile-call-time">Hora Llamada:</label><input id="tabsum-mobile-call-time" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-consultation-field"><label for="tabsum-mobile-consultation">Motivo de Consulta:</label><textarea id="tabsum-mobile-consultation" wrap="off" readonly></textarea></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-cause-field"><label for="tabsum-mobile-cause">Causa de Llamada:</label><input id="tabsum-mobile-cause" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-municipality-field"><label for="tabsum-mobile-municipality">Municipio/Localidad:</label><input id="tabsum-mobile-municipality" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-street-field tabsum-mobile-street-type-field"><label for="tabsum-mobile-street-type">Tipo v&iacute;a:</label><input id="tabsum-mobile-street-type" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-street-field tabsum-mobile-street-name-field"><label for="tabsum-mobile-street-name">Nombre v&iacute;a:</label><input id="tabsum-mobile-street-name" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-number-type-field"><label for="tabsum-mobile-number-type">Tipo num:</label><input id="tabsum-mobile-number-type" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-street-number-field"><label for="tabsum-mobile-street-number">N&uacute;mero:</label><input id="tabsum-mobile-street-number" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-block-field"><label for="tabsum-mobile-block">Bloque:</label><input id="tabsum-mobile-block" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-stair-field"><label for="tabsum-mobile-stair">Escalera:</label><input id="tabsum-mobile-stair" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-floor-field"><label for="tabsum-mobile-floor">Piso:</label><input id="tabsum-mobile-floor" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-third tabsum-mobile-door-field"><label for="tabsum-mobile-door">Puerta:</label><input id="tabsum-mobile-door" readonly></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-full tabsum-mobile-observations"><label for="tabsum-mobile-location-notes">Observaciones:</label><textarea id="tabsum-mobile-location-notes" readonly></textarea></div>
                                                        <div class="tabsum-mobile-field tabsum-mobile-hospital-proposed"><label for="tabsum-mobile-suh">Hospital Propuesto por SCU</label><input id="tabsum-mobile-suh" readonly></div>
                                                        <button type="button" class="tabsum-mobile-copy-hospital"><span>Copiar</span></button>
                                                        <div class="tabsum-mobile-field tabsum-mobile-hospital-destination"><label for="tabsum-mobile-destination-hospital">Hospital de Destino</label><select id="tabsum-mobile-destination-hospital"><option value=""></option>${tabletHospitalCatalog.map(hospital => `<option value="${escapeHtml(hospital)}">${escapeHtml(hospital)}</option>`).join("")}</select></div>
                                                        <select id="tabsum-mobile-destination-reason" class="tabsum-mobile-destination-detail" aria-label="Motivo del cambio de hospital"><option value=""></option><option value="HISTORIA PREVIA">Historia previa</option><option value="ENTORNO SANITARIO">Entorno sanitario</option><option value="ALERTA PREHOSPITALARIA">Alerta prehospitalaria</option><option value="CENTRO IDONEO / TRATAMIENTO">Centro idoneo / tratamiento</option></select>
                                                        <button type="button" class="tabsum-mobile-send-scu" disabled>Enviar<br>al SCU</button>
                                                        <div class="tabsum-mobile-field tabsum-mobile-hospital-door"><label for="tabsum-mobile-hospital-door">Puerta Hosp:</label><input id="tabsum-mobile-hospital-door"></div>
                                                    </div>
                                                </section>

                                                <section class="tabsum-mobile-page tabsum-mobile-list-page tabsum-hidden" data-tabsum-mobile-page="list">
                                                    <div class="tabsum-mobile-list-main">
                                                        <h2>LISTADO CON TODOS LOS PACIENTES DEL INCIDENTE</h2>
                                                        <div class="tabsum-mobile-table-wrap tabsum-mobile-patient-list-wrap">
                                                            <table class="tabsum-mobile-table tabsum-mobile-patient-list">
                                                                <colgroup><col style="width:18%"><col style="width:16%"><col style="width:17%"><col style="width:12%"><col style="width:10%"><col style="width:10%"><col style="width:17%"></colgroup>
                                                                <thead><tr><th>Nombre</th><th>Apellido1</th><th>Apellido2</th><th>Edad</th><th>Tipo Edad</th><th>Sexo</th><th>DNI</th></tr></thead>
                                                                <tbody id="tabsum-mobile-patient-list"><tr><td colspan="7"></td></tr></tbody>
                                                            </table>
                                                        </div>
                                                        <div class="tabsum-mobile-list-summary">
                                                            <div class="tabsum-mobile-legend"><strong>Leyenda</strong><span><i></i> Sin Abrir</span><span><i class="is-open"></i> Abierto</span><span><i class="is-done"></i> Terminado</span></div>
                                                            <img src="img/embarcados/summa.png" alt="SUMMA 112">
                                                        </div>
                                                        <h3>LISTADO DE IA TERMINADOS POR LOS RECURSOS QUE EST&Aacute;N PARTICIPANDO EN EL INCIDENTE</h3>
                                                        <div class="tabsum-mobile-table-wrap tabsum-mobile-reports-wrap">
                                                            <table class="tabsum-mobile-table tabsum-mobile-reports-table">
                                                                <colgroup><col style="width:13%"><col style="width:14%"><col style="width:14%"><col style="width:15%"><col style="width:15%"><col style="width:8%"><col style="width:11%"><col style="width:10%"></colgroup>
                                                                <thead><tr><th>Recurso</th><th>IA_Terminado</th><th>Nombre</th><th>Apellido1</th><th>Apellido2</th><th>Edad</th><th>Tipo</th><th>Sexo</th></tr></thead>
                                                                <tbody id="tabsum-mobile-reports-list"><tr><td colspan="8"></td></tr></tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                    <aside class="tabsum-mobile-list-actions">
                                                        <button type="button" id="tabsum-mobile-open-patient"><i class="fa-regular fa-id-card"></i><span>Ficha</span></button>
                                                        <button type="button" id="tabsum-mobile-refresh-list"><i class="fa-solid fa-arrows-rotate"></i><span>Refrescar</span></button>
                                                    </aside>
                                                </section>

                                                <section class="tabsum-mobile-page tabsum-mobile-affected-page tabsum-hidden" data-tabsum-mobile-page="affected">
                                                    <div class="tabsum-mobile-affected-form">
                                                        <div class="tabsum-mobile-affected-row tabsum-mobile-affected-name"><label for="tabsum-mobile-patient-name">Nombre:</label><input id="tabsum-mobile-patient-name" maxlength="80" readonly><label for="tabsum-mobile-patient-dni">DNI:</label><input id="tabsum-mobile-patient-dni" maxlength="9" spellcheck="false" readonly><strong id="tabsum-mobile-patient-source" class="is-unidentified" aria-live="polite">Paciente no identificado por cibeles</strong></div>
                                                        <div class="tabsum-mobile-affected-row tabsum-mobile-affected-surname"><label for="tabsum-mobile-patient-surname-one">Apellido1:</label><input id="tabsum-mobile-patient-surname-one" readonly></div>
                                                        <div class="tabsum-mobile-affected-row tabsum-mobile-affected-surname"><label for="tabsum-mobile-patient-surname-two">Apellido2:</label><input id="tabsum-mobile-patient-surname-two" readonly></div>
                                                        <div class="tabsum-mobile-affected-demographics">
                                                            <label for="tabsum-mobile-patient-age">Edad:</label><input id="tabsum-mobile-patient-age" maxlength="3" inputmode="numeric" readonly>
                                                            <label for="tabsum-mobile-patient-age-type">Tipo Edad:</label><select id="tabsum-mobile-patient-age-type" disabled><option value="" selected></option><option value="A&Ntilde;OS">A&ntilde;os</option><option value="MESES">Meses</option><option value="D&Iacute;AS">D&iacute;as</option></select>
                                                            <label for="tabsum-mobile-patient-sex">Sexo:</label><select id="tabsum-mobile-patient-sex" disabled><option value=""></option><option value="MUJER">Mujer</option><option value="HOMBRE">Hombre</option><option value="NO CONSTA">No consta</option></select>
                                                            <label for="tabsum-mobile-patient-code">Cod. afectado:</label><input id="tabsum-mobile-patient-code" readonly>
                                                        </div>
                                                        <label class="tabsum-mobile-rmd" for="tabsum-mobile-patient-rmd"><span>RMD:</span><textarea id="tabsum-mobile-patient-rmd" readonly></textarea></label>
                                                    </div>
                                                    <aside class="tabsum-mobile-affected-actions">
                                                        <button type="button"><i class="fa-solid fa-glasses"></i><span>Horus</span></button>
                                                        <button type="button"><i class="fa-solid fa-file-medical"></i><span>Informe TES</span></button>
                                                        <button type="button"><i class="fa-solid fa-binoculars"></i><span>Cibeles</span></button>
                                                        <span></span>
                                                        <button type="button" id="tabsum-mobile-new-patient"><i class="fa-solid fa-user-plus"></i><span>Nuevo Paciente</span></button>
                                                        <button type="button" id="tabsum-mobile-save-patient" disabled><i class="fa-solid fa-earth-europe"></i><span>Crear/Modificar</span></button>
                                                    </aside>
                                                </section>
                                            </main>

                                            <footer class="tabsum-mobile-statebar">
                                                <div class="tabsum-mobile-state-key"><button type="button" data-tabsum-state-key="mobilization">Movilizaci&oacute;n</button><output data-tabsum-state-time="mobilization">-</output></div>
                                                <div class="tabsum-mobile-state-key"><button type="button" data-tabsum-state-key="intervention">Intervenci&oacute;n</button><output data-tabsum-state-time="intervention">-</output></div>
                                                <div class="tabsum-mobile-state-key"><button type="button" data-tabsum-state-key="departure">Salida Lugar</button><output data-tabsum-state-time="departure">-</output></div>
                                                <div class="tabsum-mobile-state-key"><button type="button" data-tabsum-state-key="transfer">Transferencia</button><output data-tabsum-state-time="transfer">-</output></div>
                                                <div class="tabsum-mobile-final-choice"><button type="button" id="tabsum-mobile-cycle-outcome" title="Siguiente estado"><i class="fa-solid fa-plus"></i></button><select id="tabsum-mobile-final-outcome" aria-label="Estado de finalizaci&oacute;n"><option value="">- SELECCIONE -</option><option>TRASLADO PM CON VIDA</option><option>EXITUS DURANTE TRASLADO</option><option>OTRO RECURSO</option><option>RESOLUCION IN SITU</option><option>RECHAZA TRASLADO</option><option>EXITUS</option><option>RECHAZA ASISTENCIA</option><option>YA ASISTIDO</option><option>YA EVACUADO</option><option>SUS MEDIOS</option><option>PENDIENTE DE EVOLUCION</option><option>ANUL. INTERNA</option><option>ANUL. EXTERNA</option><option>CANCELACION</option></select></div>
                                                <div class="tabsum-mobile-state-key tabsum-mobile-final-key"><button type="button" data-tabsum-state-key="finalization">Finalizaci&oacute;n</button><output data-tabsum-state-time="finalization">-</output></div>
                                            </footer>
                                        </article>
                                    </div>
                                    <div class="tabsum-current-crew-layer tabsum-hidden" id="tabsum-current-crew-layer">
                                        <section class="tabsum-current-crew-dialog" role="dialog" aria-modal="true" aria-labelledby="tabsum-current-crew-title">
                                            <header class="tabsum-current-crew-titlebar">
                                                <div id="tabsum-current-crew-title"><i class="fa-solid fa-window-maximize"></i><span>Recurso y Dotación Actual</span></div>
                                                <button type="button" class="tabsum-current-crew-x" title="Cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
                                            </header>
                                            <div class="tabsum-current-crew-body">
                                                <div class="tabsum-current-crew-resource">
                                                    <i class="fa-solid fa-truck-medical"></i>
                                                    <strong id="tabsum-current-crew-resource">---</strong>
                                                    <button type="button" class="tabsum-current-crew-close">Cerrar</button>
                                                </div>
                                                <div class="tabsum-current-crew-list">
                                                    <div><strong>Médico:</strong><span data-crew-name="doctor"></span></div>
                                                    <div><strong>Enfermera/o:</strong><span data-crew-name="nurse"></span></div>
                                                    <div><strong>TES1:</strong><span data-crew-name="tes1"></span></div>
                                                    <div><strong>TES2:</strong><span data-crew-name="tes2"></span></div>
                                                </div>
                                                <div class="tabsum-current-crew-footer">
                                                    <button type="button" class="tabsum-driver-choice" data-driver-role="tes1"><strong>TES1</strong><span class="is-selected">Conductor</span></button>
                                                    <button type="button" class="tabsum-driver-choice" data-driver-role="tes2"><strong>TES2</strong><span>Conductor</span></button>
                                                </div>
                                                <div class="tabsum-current-crew-ip">IP: 10.232.53.41</div>
                                            </div>
                                        </section>
                                    </div>
                                </section>
                            </div>

                            <div class="tabsum-exit-overlay tabsum-hidden" id="tabsum-exit-overlay">
                                <section class="tabsum-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="tabsum-exit-title" aria-describedby="tabsum-exit-message">
                                    <header class="tabsum-exit-titlebar">
                                        <span id="tabsum-exit-title">Aviso</span>
                                        <button type="button" class="tabsum-exit-title-close" aria-label="Cancelar salida" title="Cerrar"><i class="fa-solid fa-xmark"></i></button>
                                    </header>
                                    <div class="tabsum-exit-content">
                                        <p id="tabsum-exit-message"><span>Seguro que ud. quiere salir de</span><strong>GEMMA_IA</strong></p>
                                        <div class="tabsum-exit-actions">
                                            <button type="button" class="tabsum-exit-no"><i class="fa-solid fa-xmark"></i><span>No</span></button>
                                            <button type="button" class="tabsum-exit-yes"><i class="fa-solid fa-check"></i><span>S&iacute;</span></button>
                                        </div>
                                    </div>
                                </section>
                            </div>

                            <div class="tabsum-priority-alert-layer tabsum-hidden" id="tabsum-priority-alert" aria-hidden="true">
                                <section class="tabsum-priority-alert-panel" role="alertdialog" aria-labelledby="tabsum-priority-alert-message">
                                    <p id="tabsum-priority-alert-message" aria-live="assertive">INTERVENCION PRIORIDAD CERO!. Han pasado 1 minuto y no hay pulsado la clave 2. Por favor, active la clave 2 y dirijase hacia el incidente lo antes posible</p>
                                    <button type="button" id="tabsum-priority-alert-close">CERRAR VENTANA</button>
                                </section>
                            </div>

                            <footer class="tabsum-sitrem-statusbar">
                                <div><i class="fa-solid fa-signal"></i><span id="tabsum-sitrem-connection">4G</span></div>
                                <div class="tabsum-sitrem-progress"><span></span></div>
                                <div><i class="fa-solid fa-battery-three-quarters"></i><span id="tabsum-sitrem-time">00:00</span></div>
                            </footer>
                        </section>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(root);

        root.querySelector(".tabsum-lock").addEventListener("click", unlockTablet);
        root.querySelector(".tabsum-login-power").addEventListener("click", closeTablet);
        root.querySelector("#tabsum-login-form").addEventListener("submit", submitLogin);
        root.querySelector("#tabsum-start").addEventListener("click", toggleStartMenu);
        root.querySelector("#tabsum-logout").addEventListener("click", logout);
        root.querySelectorAll(".tabsum-desktop-icon").forEach(button => {
            button.addEventListener("dblclick", async () => {
                if (button.dataset.app === "SitremMobile") {
                    const context = await post("tabsumGetContext");
                    setSitremResource(context && context.resource ? context.resource : "");
                    setView("sitrem");
                    return;
                }
                showToast(`${button.dataset.app} estará disponible próximamente.`);
            });
        });
        root.querySelector("#tabsum-sitrem-minimize").addEventListener("click", () => setView("desktop"));
        root.querySelector(".tabsum-exit-title-close").addEventListener("click", cancelConfirmation);
        root.querySelector(".tabsum-exit-no").addEventListener("click", cancelConfirmation);
        root.querySelector(".tabsum-exit-yes").addEventListener("click", confirmConfirmation);
        root.querySelector("#tabsum-priority-alert-close").addEventListener("click", dismissPriorityAlert);
        root.querySelector(".tabsum-sitrem-power").addEventListener("click", showExitConfirmation);
        root.querySelector("#tabsum-sitrem-form").addEventListener("submit", submitSitremLogin);
        const sitremResourceInput = root.querySelector("#tabsum-sitrem-resource");
        ["input", "change"].forEach(eventName => {
            sitremResourceInput.addEventListener(eventName, () => sitremResourceInput.setCustomValidity(""));
        });
        root.querySelectorAll(".tabsum-tip-input").forEach(input => {
            input.addEventListener("input", () => {
                input.value = input.value.replace(/\D/g, "").slice(0, 4);
                scheduleCrewUpdate(input.dataset.role, input.value);
            });
        });
        root.querySelector(".tabsum-crew-submit").addEventListener("click", finalizeCrew);
        root.querySelector("[data-sitrem-section='crew']").addEventListener("click", openCurrentCrewDialog);
        root.querySelector(".tabsum-current-crew-x").addEventListener("click", closeCurrentCrewDialog);
        root.querySelector(".tabsum-current-crew-close").addEventListener("click", closeCurrentCrewDialog);
        root.querySelectorAll(".tabsum-driver-choice").forEach(choice => {
            choice.addEventListener("click", async () => {
                const result = await post("tabsumSetCrewDriver", {
                    resource: currentSitremResource,
                    role: choice.dataset.driverRole
                });
                if (result && result.ok) applyCrewDriver(result.driver);
            });
        });
        root.querySelectorAll("[data-tabsum-mobile-tab]").forEach(button => {
            button.addEventListener("click", () => setMobilePage(button.dataset.tabsumMobileTab));
        });
        root.querySelectorAll("[data-tabsum-state-key]").forEach(button => {
            button.addEventListener("click", () => showTabletStateConfirmation(button.dataset.tabsumStateKey));
        });
        root.querySelector("#tabsum-mobile-cycle-outcome").addEventListener("click", cycleTabletFinalOutcome);
        root.querySelector("#tabsum-mobile-final-outcome").addEventListener("change", event => {
            if (currentTabletIncident && currentTabletIncident.statusTimes.finalization) {
                setSelectValue(event.target, currentTabletIncident.finalOutcome);
                return;
            }
            if (currentTabletIncident) currentTabletIncident.finalOutcome = event.target.value;
            scheduleTabletFinalOutcomeReset();
        });
        root.querySelector("#tabsum-mobile-open-patient").addEventListener("click", () => setMobilePage("affected"));
        root.querySelector("#tabsum-mobile-refresh-list").addEventListener("click", renderTabletIncident);
        root.querySelector("#tabsum-mobile-patient-list").addEventListener("click", event => {
            const patientRow = event.target.closest("tr[data-patient-index]");
            if (!patientRow) return;
            cancelTabletPatientDraft();
            selectedTabletPatient = Number(patientRow.dataset.patientIndex) || 0;
            renderTabletPatients();
        });
        root.querySelector("#tabsum-mobile-patient-list").addEventListener("dblclick", event => {
            const patientRow = event.target.closest("tr[data-patient-index]");
            if (!patientRow) return;
            cancelTabletPatientDraft();
            selectedTabletPatient = Number(patientRow.dataset.patientIndex) || 0;
            renderTabletPatients();
            setMobilePage("affected");
        });
        root.querySelector("#tabsum-mobile-new-patient").addEventListener("click", beginTabletPatientDraft);
        root.querySelector("#tabsum-mobile-save-patient").addEventListener("click", showTabletPatientConfirmation);
        ["tabsum-mobile-patient-name", "tabsum-mobile-patient-surname-one", "tabsum-mobile-patient-surname-two"].forEach(id => {
            root.querySelector(`#${id}`).addEventListener("input", event => {
                event.target.value = event.target.value.toLocaleUpperCase("es-ES");
            });
        });
        root.querySelector("#tabsum-mobile-patient-age").addEventListener("input", event => {
            event.target.value = event.target.value.replace(/\D/g, "").slice(0, 3);
        });
        root.querySelector("#tabsum-mobile-patient-dni").addEventListener("input", event => {
            event.target.value = sanitizeDni(event.target.value);
            updateTabletPatientIdentification();
        });
        root.querySelector(".tabsum-mobile-copy-hospital").addEventListener("click", () => {
            const proposed = root.querySelector("#tabsum-mobile-suh").value;
            setSelectValue(root.querySelector("#tabsum-mobile-destination-hospital"), proposed);
            scheduleDestinationHospitalDraft();
        });
        root.querySelector("#tabsum-mobile-destination-hospital").addEventListener("change", scheduleDestinationHospitalDraft);
        root.querySelector("#tabsum-mobile-destination-reason").addEventListener("change", scheduleDestinationHospitalDraft);
        root.querySelector(".tabsum-mobile-send-scu").addEventListener("click", showDestinationHospitalConfirmation);
        root.querySelector("#tabsum-mobile-hospital-door").addEventListener("input", event => {
            if (currentTabletIncident) currentTabletIncident.hospitalDoor = event.target.value;
        });
        root.addEventListener("focusin", event => {
            if (isTabletTextEntry(event.target)) setTabletTextEntryState(true);
        });
        root.addEventListener("focusout", () => {
            setTimeout(() => {
                setTabletTextEntryState(isTabletTextEntry(document.activeElement));
            }, 0);
        });
    }

    function isTabletTextEntry(element) {
        if (!element || !root || !root.contains(element)) return false;
        if (element.matches("textarea, [contenteditable='true']")) return true;
        return element.matches("input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']):not([readonly]):not([disabled])");
    }

    function setTabletTextEntryState(active) {
        const nextState = active === true;
        if (tabletTextEntryActive === nextState) return;
        tabletTextEntryActive = nextState;
        post("tabsumTypingState", { active: nextState });
    }

    function setView(view) {
        currentView = view;
        root.querySelectorAll(".tabsum-view").forEach(element => {
            element.classList.toggle("tabsum-hidden", element.dataset.view !== view);
        });
        if (view === "login") {
            root.querySelector("#tabsum-login-error").textContent = "";
        }
        if (view === "sitrem" && currentSitremPage === "home") renderTabletIncident();
    }

    function updateClock() {
        const now = new Date();
        const time = clockTimeFormatter.format(now);
        const longDate = clockLongDateFormatter.format(now);
        const shortDate = clockShortDateFormatter.format(now);

        root.querySelector("#tabsum-lock-time").textContent = time;
        root.querySelector("#tabsum-lock-date").textContent = longDate.charAt(0).toUpperCase() + longDate.slice(1);
        root.querySelector("#tabsum-task-time").textContent = time;
        root.querySelector("#tabsum-task-date").textContent = shortDate;
        root.querySelector("#tabsum-sitrem-time").textContent = time;
    }

    function scheduleClockUpdate() {
        clearTimeout(clockTimer);
        updateClock();
        clockTimer = setTimeout(scheduleClockUpdate, 60050 - (Date.now() % 60000));
    }

    function formatSitremResource(callsign) {
        return String(callsign || "").trim().replace(/[-\s]+/g, "").toUpperCase();
    }

    function setSitremResource(callsign) {
        const input = root.querySelector("#tabsum-sitrem-resource");
        if (!input) return;
        const nextResource = stringValue(callsign).trim();
        const previousKey = formatSitremResource(currentSitremResource);
        const nextKey = formatSitremResource(nextResource);
        if (previousKey && nextKey && previousKey !== nextKey) clearTabletIncident();
        currentSitremResource = nextResource;
        input.value = nextKey;
        input.setCustomValidity("");
    }

    function setSitremPage(page) {
        currentSitremPage = page;
        const sitrem = root.querySelector(".tabsum-sitrem");
        if (sitrem) sitrem.classList.toggle("is-updating", page === "loading");
        root.querySelectorAll("[data-sitrem-page]").forEach(element => {
            element.classList.toggle("tabsum-hidden", element.dataset.sitremPage !== page);
        });
        const connection = root.querySelector("#tabsum-sitrem-connection");
        if (connection) connection.textContent = page === "login" ? "4G" : "Conectado a SCU";
        const navigation = root.querySelector(".tabsum-sitrem-nav");
        if (navigation) navigation.classList.toggle("tabsum-hidden", page !== "home");
        if (page === "home") renderTabletIncident();
    }

    function stringValue(value) {
        if (value === undefined || value === null) return "";
        if (typeof value === "object") {
            return String(value.label || value.name || value.value || "");
        }
        return String(value);
    }

    function sanitizeDni(value) {
        const compact = stringValue(value).toLocaleUpperCase("es-ES").replace(/[^0-9A-Z]/g, "");
        const digits = compact.replace(/\D/g, "").slice(0, 8);
        const letter = (compact.match(/[A-Z]/g) || [""])[0];
        return `${digits}${letter}`;
    }

    function firstValue(source, keys, fallback = "") {
        if (!source || typeof source !== "object") return fallback;
        for (const key of keys) {
            const value = source[key];
            if (value !== undefined && value !== null && value !== "") return value;
        }
        return fallback;
    }

    function parseList(value) {
        if (Array.isArray(value)) return value;
        if (typeof value !== "string" || !value.trim()) return [];
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }

    function escapeHtml(value) {
        return stringValue(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function setElementValue(id, value) {
        const element = root.querySelector(`#${id}`);
        if (!element) return;
        const nextValue = stringValue(value);
        if ("value" in element) {
            if (element.value !== nextValue) element.value = nextValue;
        } else if (element.textContent !== nextValue) {
            element.textContent = nextValue;
        }
    }

    function setSelectValue(select, value) {
        if (!select) return;
        const normalized = stringValue(value).trim();
        if (!normalized) {
            select.value = "";
            return;
        }
        const existing = Array.from(select.options).find(option => option.value === normalized);
        if (!existing) select.add(new Option(normalized, normalized));
        select.value = normalized;
    }

    function normalizeTabletPatient(patient, index) {
        patient = patient && typeof patient === "object" ? patient : {};
        const state = stringValue(firstValue(patient, ["state", "status", "estado"], "unopened")).toLowerCase();
        return {
            id: stringValue(firstValue(patient, ["id", "patientId", "codigo"], `patient-${index}`)),
            name: stringValue(firstValue(patient, ["name", "nombre"])),
            surnameOne: stringValue(firstValue(patient, ["surnameOne", "apellido1", "primer_apellido"])),
            surnameTwo: stringValue(firstValue(patient, ["surnameTwo", "apellido2", "segundo_apellido"])),
            dni: stringValue(firstValue(patient, ["dni", "document", "documento"])),
            phone: stringValue(firstValue(patient, ["phone", "telefono"])),
            age: stringValue(firstValue(patient, ["age", "edad"])),
            ageUnit: stringValue(firstValue(patient, ["ageUnit", "unidadEdad", "tipoEdad"])),
            sex: stringValue(firstValue(patient, ["sex", "sexo"])),
            description: stringValue(firstValue(patient, ["description", "descripcion", "rmd"])),
            affectedCode: stringValue(firstValue(patient, ["affectedCode", "codigoAfectado", "code", "codigo"])),
            identifiedBy: stringValue(firstValue(patient, ["identifiedBy", "identificadoPor", "source"], "Cibeles")),
            state: ["open", "opened", "abierto"].includes(state)
                ? "open"
                : (["done", "finished", "terminado", "finalizado"].includes(state) ? "done" : "unopened")
        };
    }

    function normalizeTabletReport(report, index) {
        report = report && typeof report === "object" ? report : {};
        return {
            id: stringValue(firstValue(report, ["id"], `report-${index}`)),
            resource: stringValue(firstValue(report, ["resource", "recurso", "callsign"])),
            finished: stringValue(firstValue(report, ["finished", "iaFinished", "iaTerminado", "terminado"])),
            name: stringValue(firstValue(report, ["name", "nombre"])),
            surnameOne: stringValue(firstValue(report, ["surnameOne", "apellido1"])),
            surnameTwo: stringValue(firstValue(report, ["surnameTwo", "apellido2"])),
            age: stringValue(firstValue(report, ["age", "edad"])),
            type: stringValue(firstValue(report, ["type", "tipo"])),
            sex: stringValue(firstValue(report, ["sex", "sexo"]))
        };
    }

    function tabletDatePart(value) {
        const text = stringValue(value).trim();
        let match = text.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
        if (match) return `${match[3].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[1]}`;
        match = text.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
        if (match) return `${match[1].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[3]}`;
        return "";
    }

    function tabletTimePart(value) {
        const text = stringValue(value).trim();
        const match = text.match(/(?:^|[T\s])(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (!match) return "";
        return `${match[1].padStart(2, "0")}:${match[2]}:${match[3] || "00"}`;
    }

    function dateAndTime(date, time) {
        const cleanDate = stringValue(date).trim();
        const cleanTime = stringValue(time).trim();
        const displayDate = tabletDatePart(cleanTime) || tabletDatePart(cleanDate);
        const displayTime = tabletTimePart(cleanTime) || (!cleanTime ? tabletTimePart(cleanDate) : "");
        if (displayDate && displayTime) return `${displayDate} ${displayTime}`;
        if (displayDate) return displayDate;
        if (displayTime) return displayTime;
        return [cleanDate, cleanTime].filter(Boolean).join(" ");
    }

    function normalizeTabletEpoch(value) {
        let epoch = Number(value);
        if (!Number.isFinite(epoch) || epoch <= 0) return 0;
        if (epoch < 100000000000) epoch *= 1000;
        return Math.floor(epoch);
    }

    function normalizeTabletIncident(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        const address = firstValue(raw, ["location", "addressData", "ubicacion"], {});
        const safeAddress = address && typeof address === "object" ? address : {};
        const assignments = parseList(firstValue(raw, ["assignedResources", "assignments", "recursosAsignados"], []));
        const resourceKey = formatSitremResource(currentSitremResource);
        const directAssignment = firstValue(raw, ["assignment", "resourceAssignment", "asignacion"], null);
        const assignment = assignments.find(item => formatSitremResource(firstValue(item, ["callsign", "resource", "recurso"])) === resourceKey)
            || (directAssignment && typeof directAssignment === "object" ? directAssignment : null)
            || assignments[0]
            || {};
        const keys = firstValue(assignment, ["keys", "statusTimes", "claves"], {});
        const statusTimes = firstValue(raw, ["statusTimes", "keys", "claves"], {});
        const safeKeys = keys && typeof keys === "object" ? keys : {};
        const safeStatusTimes = statusTimes && typeof statusTimes === "object" ? statusTimes : {};
        const date = firstValue(raw, ["date", "fecha"]);
        const callDate = firstValue(raw, ["callDate", "fechaLlamada"], date);
        const callTime = firstValue(raw, ["callDateTime", "callTime", "callAt", "horaLlamada", "time", "hora"]);
        const activationDate = firstValue(raw, ["activationDate", "fechaActivacionFecha"],
            firstValue(assignment, ["activationDate", "assignedDate", "fechaActivacionFecha"], date));
        const activation = firstValue(raw, ["activation", "activationTime", "activationAt", "fechaActivacion", "horaActivacion"],
            firstValue(assignment, ["activationDateTime", "assignedDateTime", "transmitted", "assignedAt", "activation", "fechaActivacion"],
                firstValue(safeKeys, ["Alarma", "activation"])));

        return {
            id: stringValue(firstValue(raw, ["displayId", "incidentNumber", "numeroIncidente", "id"], "---")),
            sourceId: stringValue(firstValue(raw, ["sourceId", "source_id", "databaseId"],
                firstValue(assignment, ["incidentId", "incident_id"], firstValue(raw, ["id"], "")))),
            priority: stringValue(firstValue(raw, ["medicalPriority", "priority", "prioridad"],
                firstValue(assignment, ["priority", "prioridad"], ""))),
            assignedAtEpoch: normalizeTabletEpoch(firstValue(assignment,
                ["assignedAtEpoch", "assigned_at_epoch", "activationEpoch", "activation_epoch"], 0)),
            activation: dateAndTime(activationDate, activation),
            callTime: dateAndTime(callDate, callTime),
            consultation: stringValue(firstValue(raw, ["medicalClassification", "classification", "motivoConsulta", "mConsulta"])),
            cause: stringValue(firstValue(raw, ["medicalCause", "cause", "causa", "causaLlamada"])),
            municipality: stringValue(firstValue(raw, ["municipality", "municipio", "localidad"], firstValue(safeAddress, ["municipality", "municipio", "localidad"]))),
            streetType: stringValue(firstValue(raw, ["streetType", "tipoVia"], firstValue(safeAddress, ["streetType", "tipoVia"]))),
            streetName: stringValue(firstValue(raw, ["streetName", "nombreVia"], firstValue(safeAddress, ["streetName", "nombreVia"]))),
            numberType: stringValue(firstValue(raw, ["numberType", "tipoNum"], firstValue(safeAddress, ["numberType", "tipoNum"]))),
            streetNumber: stringValue(firstValue(raw, ["streetNumber", "numeroVia", "number"], firstValue(safeAddress, ["streetNumber", "numeroVia", "number"]))),
            block: stringValue(firstValue(raw, ["block", "bloque"], firstValue(safeAddress, ["block", "bloque"]))),
            stair: stringValue(firstValue(raw, ["stair", "escalera"], firstValue(safeAddress, ["stair", "escalera"]))),
            floor: stringValue(firstValue(raw, ["floor", "piso"], firstValue(safeAddress, ["floor", "piso"]))),
            door: stringValue(firstValue(raw, ["door", "puerta"], firstValue(safeAddress, ["door", "puerta"]))),
            locationNotes: stringValue(firstValue(raw, ["locationObservations", "locationNotes", "observacionesUbicacion"], firstValue(safeAddress, ["observations", "observaciones"]))),
            suh: stringValue(firstValue(raw, ["suh", "hospitalProposed", "hospitalPropuesto"])),
            destinationHospital: stringValue(firstValue(raw, ["suhFinal", "destinationHospital", "hospitalDestino"])),
            destinationReason: stringValue(firstValue(raw, ["destinationReason", "hospitalDestinationReason", "motivoHospitalDestino"])),
            hospitalDoor: stringValue(firstValue(raw, ["hospitalDoor", "puertaHospital"])),
            medicalResolution: stringValue(raw.tabletRmd !== undefined
                ? raw.tabletRmd
                : firstValue(raw, ["medicalResolution", "resolucionMedica", "resolution"])),
            patients: parseList(firstValue(raw, ["incidentPatients", "patients", "pacientes"], [])).map(normalizeTabletPatient),
            reports: parseList(firstValue(raw, ["completedReports", "reports", "informesTerminados"], [])).map(normalizeTabletReport),
            statusTimes: {
                mobilization: stringValue(firstValue(safeStatusTimes, ["mobilization", "Movilizacion", "movilizacion"], firstValue(assignment, ["mobilization", "movilizacion"], firstValue(safeKeys, ["Movilizacion", "mobilization", "C2"])))),
                intervention: stringValue(firstValue(safeStatusTimes, ["intervention", "Intervencion", "intervencion"], firstValue(assignment, ["intervention", "intervencion"], firstValue(safeKeys, ["Intervencion", "intervention", "C3"])))),
                departure: stringValue(firstValue(safeStatusTimes, ["departure", "SalidaLugar", "salidaLugar"], firstValue(assignment, ["departure", "salida", "salidaLugar"], firstValue(safeKeys, ["SalidaLugar", "departure", "C4"])))),
                transfer: stringValue(firstValue(safeStatusTimes, ["transfer", "Transferencia", "transferencia"], firstValue(assignment, ["transfer", "transferencia"], firstValue(safeKeys, ["Transferencia", "transfer", "C5"])))),
                finalization: stringValue(firstValue(safeStatusTimes, ["finalization", "Finalizacion", "finalizacion"], firstValue(assignment, ["finalization", "finalizacion"], firstValue(safeKeys, ["Finalizacion", "finalization", "C6"]))))
            },
            finalOutcome: stringValue(firstValue(raw, ["finalOutcome", "finishOutcome", "resultadoFinal"], firstValue(assignment, ["finalOutcome", "finishOutcome", "fin"])))
        };
    }

    function clearPriorityAlertTimer() {
        clearTimeout(priorityAlertTimer);
        priorityAlertTimer = null;
    }

    function priorityAlertKey(incident) {
        if (!incident) return "";
        const incidentId = stringValue(incident.sourceId || incident.id).trim();
        if (!incidentId) return "";
        const assignmentMarker = incident.assignedAtEpoch || incident.activation || "assignment";
        return `${incidentId}|${formatSitremResource(currentSitremResource)}|${assignmentMarker}`;
    }

    function priorityZeroNeedsMobilization(incident) {
        return Boolean(incident
            && stringValue(incident.priority).trim() === "0"
            && incident.statusTimes
            && !incident.statusTimes.mobilization
            && !incident.statusTimes.finalization);
    }

    function syncPriorityZeroAlert(incident = currentTabletIncident) {
        clearPriorityAlertTimer();
        const alertKey = priorityAlertKey(incident);

        if (!priorityZeroNeedsMobilization(incident) || !alertKey) {
            if (incident && incident.statusTimes && incident.statusTimes.mobilization && alertKey) {
                priorityAlertDismissedKey = alertKey;
            }
            if (priorityAlertVisibleKey) hidePriorityAlert();
            if (!incident) {
                priorityAlertTrackedKey = "";
                priorityAlertDismissedKey = "";
                priorityAlertObservedAt = 0;
            }
            return;
        }

        if (priorityAlertTrackedKey !== alertKey) {
            if (priorityAlertVisibleKey) hidePriorityAlert();
            priorityAlertTrackedKey = alertKey;
            priorityAlertObservedAt = Date.now();
        }
        if (priorityAlertDismissedKey === alertKey) return;

        const startedAt = incident.assignedAtEpoch > 0
            ? incident.assignedAtEpoch
            : priorityAlertObservedAt;
        const remaining = PRIORITY_ALERT_DELAY_MS - Math.max(0, Date.now() - startedAt);
        if (remaining <= 0) {
            priorityAlertVisibleKey = alertKey;
            showPriorityAlert(PRIORITY_ALERT_AUTOMATIC_MESSAGE);
            return;
        }

        priorityAlertTimer = setTimeout(() => {
            priorityAlertTimer = null;
            syncPriorityZeroAlert(currentTabletIncident);
        }, remaining + 25);
    }

    function resetPriorityAlertTracking() {
        clearPriorityAlertTimer();
        hidePriorityAlert();
        priorityAlertTrackedKey = "";
        priorityAlertDismissedKey = "";
        priorityAlertObservedAt = 0;
    }

    function setMobilePage(page) {
        const validPages = ["incident", "list", "affected"];
        const nextPage = validPages.includes(page) ? page : "incident";
        if (tabletPatientDraftMode && nextPage !== "affected") cancelTabletPatientDraft();
        currentMobilePage = nextPage;
        root.querySelectorAll("[data-tabsum-mobile-tab]").forEach(button => {
            button.classList.toggle("is-active", button.dataset.tabsumMobileTab === currentMobilePage);
        });
        root.querySelectorAll("[data-tabsum-mobile-page]").forEach(section => {
            section.classList.toggle("tabsum-hidden", section.dataset.tabsumMobilePage !== currentMobilePage);
        });
    }

    function madridTimeWithSeconds() {
        return new Intl.DateTimeFormat("es-ES", {
            timeZone: "Europe/Madrid",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        }).format(new Date());
    }

    function destinationHospitalControls() {
        return {
            hospital: root.querySelector("#tabsum-mobile-destination-hospital"),
            reason: root.querySelector("#tabsum-mobile-destination-reason"),
            send: root.querySelector(".tabsum-mobile-send-scu")
        };
    }

    function destinationHospitalDraftChanged() {
        const controls = destinationHospitalControls();
        return Boolean(currentTabletIncident && controls.hospital && controls.reason
            && (controls.hospital.value !== committedDestinationHospital
                || controls.reason.value !== committedDestinationReason));
    }

    function updateDestinationHospitalSendButton() {
        const controls = destinationHospitalControls();
        if (!controls.send) return;
        controls.send.disabled = !(destinationHospitalDraftChanged()
            && controls.hospital.value && controls.reason.value);
    }

    function restoreDestinationHospitalDraft() {
        clearTimeout(hospitalDraftTimer);
        hospitalDraftTimer = null;
        const controls = destinationHospitalControls();
        setSelectValue(controls.hospital, committedDestinationHospital);
        setSelectValue(controls.reason, committedDestinationReason);
        updateDestinationHospitalSendButton();
        renderTabletStatus();
    }

    function commitDestinationHospitalDraft(incident = currentTabletIncident) {
        clearTimeout(hospitalDraftTimer);
        hospitalDraftTimer = null;
        committedDestinationHospital = incident ? stringValue(incident.destinationHospital) : "";
        committedDestinationReason = incident ? stringValue(incident.destinationReason) : "";
        const controls = destinationHospitalControls();
        setSelectValue(controls.hospital, committedDestinationHospital);
        setSelectValue(controls.reason, committedDestinationReason);
        updateDestinationHospitalSendButton();
    }

    function updateDisplayedTabletReferenceHospital(incident = currentTabletIncident) {
        clearTimeout(tabletHospitalReferenceTimer);
        tabletHospitalReferenceTimer = null;
        displayedTabletReferenceHospital = incident
            ? stringValue(incident.destinationHospital || incident.suh)
            : "";
        setElementValue("tabsum-mobile-suh", displayedTabletReferenceHospital);
    }

    function scheduleTabletReferenceHospitalUpdate() {
        clearTimeout(tabletHospitalReferenceTimer);
        const incidentId = currentTabletIncident ? currentTabletIncident.sourceId : "";
        tabletHospitalReferenceTimer = setTimeout(() => {
            tabletHospitalReferenceTimer = null;
            if (!currentTabletIncident || currentTabletIncident.sourceId !== incidentId) return;
            displayedTabletReferenceHospital = stringValue(
                currentTabletIncident.destinationHospital || currentTabletIncident.suh
            );
            setElementValue("tabsum-mobile-suh", displayedTabletReferenceHospital);
            renderTabletStatus(currentTabletIncident);
        }, 2000);
    }

    function scheduleDestinationHospitalDraft() {
        clearTimeout(hospitalDraftTimer);
        hospitalDraftTimer = null;
        updateDestinationHospitalSendButton();
        renderTabletStatus();
        if (!destinationHospitalDraftChanged()) return;
        hospitalDraftTimer = setTimeout(restoreDestinationHospitalDraft, 5000);
    }

    function showDestinationHospitalConfirmation() {
        const controls = destinationHospitalControls();
        if (!currentTabletIncident || !controls.hospital.value || !controls.reason.value
            || !destinationHospitalDraftChanged()) return;
        clearTimeout(hospitalDraftTimer);
        hospitalDraftTimer = null;
        pendingTabletStateKey = null;
        confirmationMode = "hospital";
        setConfirmationAlertMode(false);
        setConfirmationMessage("\u00bfDesea notificar al SCU el hospital de destino?", "");
        openConfirmation();
    }

    async function saveDestinationHospital() {
        const controls = destinationHospitalControls();
        if (!currentTabletIncident || !controls.hospital.value || !controls.reason.value) return false;
        const result = await post("tabsumUpdateDestinationHospital", {
            resource: currentSitremResource,
            incidentId: currentTabletIncident.sourceId,
            hospital: controls.hospital.value,
            reason: controls.reason.value
        });
        if (!result || result.ok !== true) {
            showToast(result && result.message ? result.message : "No se ha podido notificar el hospital al SCU.");
            return false;
        }
        currentTabletIncident.destinationHospital = stringValue(result.hospital || controls.hospital.value);
        currentTabletIncident.destinationReason = stringValue(result.reason || controls.reason.value);
        commitDestinationHospitalDraft(currentTabletIncident);
        scheduleTabletReferenceHospitalUpdate();
        renderTabletStatus(currentTabletIncident);
        showToast("Hospital de destino notificado al SCU.");
        return true;
    }

    function cycleTabletFinalOutcome() {
        const select = root.querySelector("#tabsum-mobile-final-outcome");
        if (!select || select.disabled || select.options.length <= 1
            || (currentTabletIncident && currentTabletIncident.statusTimes.finalization)) return;
        select.selectedIndex = select.selectedIndex >= select.options.length - 1
            ? 1
            : Math.max(1, select.selectedIndex + 1);
        if (currentTabletIncident) currentTabletIncident.finalOutcome = select.value;
        scheduleTabletFinalOutcomeReset();
    }

    function clearTabletFinalOutcomeTimer() {
        clearTimeout(tabletFinalOutcomeTimer);
        tabletFinalOutcomeTimer = null;
    }

    function scheduleTabletFinalOutcomeReset() {
        clearTabletFinalOutcomeTimer();
        const select = root.querySelector("#tabsum-mobile-final-outcome");
        if (!select || !select.value || !currentTabletIncident
            || currentTabletIncident.statusTimes.finalization) return;
        const incidentId = currentTabletIncident.sourceId;
        tabletFinalOutcomeTimer = setTimeout(() => {
            tabletFinalOutcomeTimer = null;
            if (!currentTabletIncident || currentTabletIncident.sourceId !== incidentId
                || currentTabletIncident.statusTimes.finalization) return;
            currentTabletIncident.finalOutcome = "";
            setSelectValue(root.querySelector("#tabsum-mobile-final-outcome"), "");
        }, 5000);
    }

    async function activateTabletState(key) {
        if (!currentTabletIncident || !Object.prototype.hasOwnProperty.call(currentTabletIncident.statusTimes, key)) return false;
        if (currentTabletIncident.statusTimes[key]) return false;
        const previousStates = {
            intervention: "mobilization",
            departure: "intervention",
            transfer: "departure"
        };
        const previousState = previousStates[key];
        if (previousState && !currentTabletIncident.statusTimes[previousState]) {
            const labels = { mobilization: "clave 2", intervention: "clave 3", departure: "clave 4" };
            showToast(`Antes debes registrar la ${labels[previousState]}.`);
            return false;
        }
        const serverKeys = {
            mobilization: "C2",
            intervention: "C3",
            departure: "C4",
            transfer: "C5",
            finalization: "C6"
        };
        const outcome = key === "finalization" ? root.querySelector("#tabsum-mobile-final-outcome").value : "";
        if (key === "finalization" && !outcome) {
            showFinalOutcomeRequired();
            return false;
        }
        if (key === "finalization" && outcome === "TRASLADO PM CON VIDA"
            && !stringValue(committedDestinationHospital).trim()) {
            showDestinationHospitalRequired();
            return false;
        }
        const result = await post("tabsumSetStateKey", {
            resource: currentSitremResource,
            incidentId: currentTabletIncident.sourceId,
            key: serverKeys[key],
            outcome
        });
        if (!result || result.ok !== true) {
            showToast(result && result.message ? result.message : "No se ha podido registrar la clave.");
            return false;
        }
        currentTabletIncident.statusTimes[key] = madridTimeWithSeconds();
        if (key === "finalization") {
            clearTabletFinalOutcomeTimer();
            currentTabletIncident.finalOutcome = outcome;
        }
        if (key === "departure" && !tabletHospitalReferenceTimer) {
            updateDisplayedTabletReferenceHospital(currentTabletIncident);
        }
        renderTabletStatus();
        syncPriorityZeroAlert(currentTabletIncident);
        return true;
    }

    function renderTabletStatus(incident = currentTabletIncident) {
        const statusTimes = incident && incident.statusTimes
            ? incident.statusTimes
            : { mobilization: "", intervention: "", departure: "", transfer: "", finalization: "" };
        Object.entries(statusTimes).forEach(([key, value]) => {
            const button = root.querySelector(`[data-tabsum-state-key="${key}"]`);
            const output = root.querySelector(`[data-tabsum-state-time="${key}"]`);
            if (button) {
                const previousStates = {
                    intervention: "mobilization",
                    departure: "intervention",
                    transfer: "departure"
                };
                const previousState = previousStates[key];
                button.classList.toggle("is-active", Boolean(value));
                button.disabled = Boolean(statusTimes.finalization)
                    || Boolean(value)
                    || Boolean(previousState && !statusTimes[previousState]);
            }
            if (output) {
                output.value = value || "-";
                output.textContent = value || "-";
                output.classList.toggle("is-active", Boolean(value));
            }
        });
        const finalOutcome = root.querySelector("#tabsum-mobile-final-outcome");
        const cycleOutcome = root.querySelector("#tabsum-mobile-cycle-outcome");
        const isFinalized = Boolean(statusTimes.finalization);
        if (isFinalized) clearTabletFinalOutcomeTimer();
        setSelectValue(finalOutcome, incident ? incident.finalOutcome : "");
        if (finalOutcome) finalOutcome.disabled = isFinalized;
        if (cycleOutcome) cycleOutcome.disabled = isFinalized;
        const destinationHospital = root.querySelector("#tabsum-mobile-destination-hospital");
        if (destinationHospital) {
            const proposedHospital = root.querySelector("#tabsum-mobile-suh");
            const confirmedHospital = incident ? stringValue(incident.destinationHospital).trim() : "";
            destinationHospital.classList.toggle(
                "is-active",
                Boolean(!tabletHospitalReferenceTimer
                    && confirmedHospital
                    && stringValue(destinationHospital.value).trim() === confirmedHospital
                    && stringValue(proposedHospital && proposedHospital.value).trim() === confirmedHospital)
            );
        }
    }

    function tabletPatientFields() {
        return {
            name: root.querySelector("#tabsum-mobile-patient-name"),
            dni: root.querySelector("#tabsum-mobile-patient-dni"),
            surnameOne: root.querySelector("#tabsum-mobile-patient-surname-one"),
            surnameTwo: root.querySelector("#tabsum-mobile-patient-surname-two"),
            age: root.querySelector("#tabsum-mobile-patient-age"),
            ageUnit: root.querySelector("#tabsum-mobile-patient-age-type"),
            sex: root.querySelector("#tabsum-mobile-patient-sex"),
            affectedCode: root.querySelector("#tabsum-mobile-patient-code"),
            rmd: root.querySelector("#tabsum-mobile-patient-rmd")
        };
    }

    function setTabletPatientEditorEnabled(enabled) {
        const fields = tabletPatientFields();
        [fields.name, fields.dni, fields.surnameOne, fields.surnameTwo, fields.age]
            .forEach(field => {
                if (!field) return;
                field.readOnly = !enabled;
                field.toggleAttribute("readonly", !enabled);
            });
        [fields.affectedCode, fields.rmd]
            .forEach(field => {
                if (!field) return;
                field.readOnly = true;
                field.setAttribute("readonly", "");
            });
        [fields.ageUnit, fields.sex].forEach(field => {
            if (!field) return;
            field.disabled = !enabled;
            field.toggleAttribute("disabled", !enabled);
        });
        const form = root.querySelector(".tabsum-mobile-affected-form");
        if (form) form.classList.toggle("is-editing", enabled);
        const save = root.querySelector("#tabsum-mobile-save-patient");
        if (save) save.disabled = !enabled;
    }

    function updateTabletPatientIdentification(dniValue) {
        const source = root.querySelector("#tabsum-mobile-patient-source");
        if (!source) return;
        const fields = tabletPatientFields();
        const hasDni = Boolean(sanitizeDni(dniValue === undefined ? fields.dni && fields.dni.value : dniValue));
        source.textContent = hasDni
            ? "Paciente identificado por cibeles."
            : "Paciente no identificado por cibeles";
        source.classList.toggle("is-unidentified", !hasDni);
    }

    function clearTabletPatientEditor() {
        const fields = tabletPatientFields();
        [fields.name, fields.dni, fields.surnameOne, fields.surnameTwo, fields.age,
            fields.ageUnit, fields.sex, fields.affectedCode]
            .forEach(field => { if (field) field.value = ""; });
        if (fields.rmd) fields.rmd.value = currentTabletIncident ? currentTabletIncident.medicalResolution : "";
        updateTabletPatientIdentification("");
    }

    function beginTabletPatientDraft() {
        if (!currentTabletIncident || !currentTabletIncident.sourceId) {
            showToast("No hay un incidente activo para registrar el paciente.");
            return;
        }
        tabletPatientDraftMode = true;
        pendingTabletPatientPayload = null;
        clearTabletPatientEditor();
        setTabletPatientEditorEnabled(true);
        setMobilePage("affected");
        const name = root.querySelector("#tabsum-mobile-patient-name");
        if (name) name.focus();
    }

    function cancelTabletPatientDraft() {
        if (!tabletPatientDraftMode) return;
        tabletPatientDraftMode = false;
        pendingTabletPatientPayload = null;
        setTabletPatientEditorEnabled(false);
        renderTabletPatients();
    }

    function collectTabletPatientPayload() {
        const fields = tabletPatientFields();
        const patients = currentTabletIncident && Array.isArray(currentTabletIncident.patients)
            ? currentTabletIncident.patients
            : [];
        const selectedPatient = tabletPatientDraftMode ? null : patients[selectedTabletPatient];
        return {
            resource: currentSitremResource,
            incidentId: currentTabletIncident ? currentTabletIncident.sourceId : "",
            patientId: selectedPatient ? stringValue(selectedPatient.id) : "",
            updateExisting: Boolean(selectedPatient),
            name: stringValue(fields.name && fields.name.value).trim().toLocaleUpperCase("es-ES"),
            surnameOne: stringValue(fields.surnameOne && fields.surnameOne.value).trim().toLocaleUpperCase("es-ES"),
            surnameTwo: stringValue(fields.surnameTwo && fields.surnameTwo.value).trim().toLocaleUpperCase("es-ES"),
            dni: sanitizeDni(fields.dni && fields.dni.value),
            phone: selectedPatient ? stringValue(selectedPatient.phone) : "",
            age: stringValue(fields.age && fields.age.value).replace(/\D/g, "").slice(0, 3),
            ageUnit: stringValue(fields.ageUnit && fields.ageUnit.value).toLocaleUpperCase("es-ES"),
            sex: stringValue(fields.sex && fields.sex.value).toLocaleUpperCase("es-ES"),
            description: selectedPatient ? stringValue(selectedPatient.description) : ""
        };
    }

    function showTabletPatientConfirmation() {
        const patients = currentTabletIncident && Array.isArray(currentTabletIncident.patients)
            ? currentTabletIncident.patients
            : [];
        if (!currentTabletIncident || (!tabletPatientDraftMode && !patients[selectedTabletPatient])) return;
        const payload = collectTabletPatientPayload();
        if (!payload.name) {
            showToast("Debes indicar el nombre del paciente.");
            const name = root.querySelector("#tabsum-mobile-patient-name");
            if (name) name.focus();
            return;
        }
        pendingTabletPatientPayload = payload;
        pendingTabletStateKey = null;
        confirmationMode = "patient";
        setConfirmationAlertMode(false);
        setConfirmationMessage("\u00bfEsta seguro de enviar los datos del paciente?", "");
        openConfirmation();
    }

    async function saveTabletPatient() {
        const payload = pendingTabletPatientPayload;
        if (!payload || !currentTabletIncident) return false;
        const wasNewPatient = !payload.patientId;
        const result = await post("tabsumSavePatient", payload);
        if (!result || result.ok !== true) {
            showToast(result && result.message ? result.message : "No se ha podido registrar el paciente.");
            return false;
        }

        const patients = Array.isArray(result.patients)
            ? result.patients.map(normalizeTabletPatient)
            : currentTabletIncident.patients;
        currentTabletIncident.patients = patients;
        const savedId = stringValue(result.patientId);
        const savedIndex = patients.findIndex(patient => patient.id === savedId);
        selectedTabletPatient = savedIndex >= 0 ? savedIndex : Math.max(0, patients.length - 1);
        tabletPatientDraftMode = false;
        setTabletPatientEditorEnabled(false);
        renderTabletPatients();
        showToast(wasNewPatient ? "Paciente registrado en el incidente." : "Paciente modificado en el incidente.");
        return true;
    }

    function renderTabletPatients(incident = currentTabletIncident) {
        const patients = incident && Array.isArray(incident.patients) ? incident.patients : [];
        if (selectedTabletPatient >= patients.length) selectedTabletPatient = Math.max(0, patients.length - 1);
        const body = root.querySelector("#tabsum-mobile-patient-list");
        const patientRowsKey = JSON.stringify([patients, selectedTabletPatient]);
        if (body && patientRowsKey !== tabletPatientRowsKey) {
            tabletPatientRowsKey = patientRowsKey;
            body.innerHTML = patients.length
                ? patients.map((patient, index) => `
                    <tr data-patient-index="${index}" class="is-${patient.state}${index === selectedTabletPatient ? " is-selected" : ""}">
                        <td>${escapeHtml(patient.name)}</td><td>${escapeHtml(patient.surnameOne)}</td><td>${escapeHtml(patient.surnameTwo)}</td>
                        <td>${escapeHtml(patient.age)}</td><td>${escapeHtml(patient.ageUnit)}</td><td>${escapeHtml(patient.sex)}</td><td>${escapeHtml(patient.dni)}</td>
                    </tr>`).join("")
                : '<tr class="is-empty"><td colspan="7"></td></tr>';
        }

        const reports = incident && Array.isArray(incident.reports) ? incident.reports : [];
        const reportsBody = root.querySelector("#tabsum-mobile-reports-list");
        const reportRowsKey = JSON.stringify(reports);
        if (reportsBody && reportRowsKey !== tabletReportRowsKey) {
            tabletReportRowsKey = reportRowsKey;
            reportsBody.innerHTML = reports.length
                ? reports.map(report => `<tr><td>${escapeHtml(report.resource)}</td><td>${escapeHtml(report.finished)}</td><td>${escapeHtml(report.name)}</td><td>${escapeHtml(report.surnameOne)}</td><td>${escapeHtml(report.surnameTwo)}</td><td>${escapeHtml(report.age)}</td><td>${escapeHtml(report.type)}</td><td>${escapeHtml(report.sex)}</td></tr>`).join("")
                : '<tr class="is-empty"><td colspan="8"></td></tr>';
        }

        const fields = tabletPatientFields();
        const editorHasFocus = Object.values(fields).includes(document.activeElement);
        if (!tabletPatientDraftMode && !editorHasFocus) {
            const patient = patients[selectedTabletPatient] || {};
            setTabletPatientEditorEnabled(Boolean(patient.id));
            setElementValue("tabsum-mobile-patient-name", patient.name || "");
            setElementValue("tabsum-mobile-patient-dni", patient.dni || "");
            setElementValue("tabsum-mobile-patient-surname-one", patient.surnameOne || "");
            setElementValue("tabsum-mobile-patient-surname-two", patient.surnameTwo || "");
            setElementValue("tabsum-mobile-patient-age", patient.age || "");
            setElementValue("tabsum-mobile-patient-age-type", patient.ageUnit || "");
            setElementValue("tabsum-mobile-patient-sex", patient.sex || "");
            setElementValue("tabsum-mobile-patient-code", patient.affectedCode || "");
            setElementValue("tabsum-mobile-patient-rmd", incident ? incident.medicalResolution : "");
            updateTabletPatientIdentification(patient.dni || "");
        }
        const patientButton = root.querySelector("#tabsum-mobile-open-patient");
        if (patientButton) patientButton.disabled = patients.length === 0;
    }

    function renderTabletIncident() {
        const workspace = root.querySelector("#tabsum-mobile-workspace");
        if (!workspace) return;
        if (!currentTabletIncident && !SHOW_EMPTY_INCIDENT_LAYOUT) {
            workspace.classList.add("tabsum-hidden");
            return;
        }

        const incident = currentTabletIncident || normalizeTabletIncident({});
        workspace.classList.remove("tabsum-hidden");
        workspace.classList.toggle("is-empty-incident", !currentTabletIncident);
        setElementValue("tabsum-mobile-incident-number", incident.id);
        setElementValue("tabsum-mobile-activation", incident.activation);
        setElementValue("tabsum-mobile-call-time", incident.callTime);
        setElementValue("tabsum-mobile-consultation", incident.consultation);
        setElementValue("tabsum-mobile-cause", incident.cause);
        setElementValue("tabsum-mobile-municipality", incident.municipality);
        setElementValue("tabsum-mobile-street-type", incident.streetType);
        setElementValue("tabsum-mobile-street-name", incident.streetName);
        setElementValue("tabsum-mobile-number-type", incident.numberType);
        setElementValue("tabsum-mobile-street-number", incident.streetNumber);
        setElementValue("tabsum-mobile-block", incident.block);
        setElementValue("tabsum-mobile-stair", incident.stair);
        setElementValue("tabsum-mobile-floor", incident.floor);
        setElementValue("tabsum-mobile-door", incident.door);
        setElementValue("tabsum-mobile-location-notes", incident.locationNotes);
        setElementValue("tabsum-mobile-suh", displayedTabletReferenceHospital || incident.suh);
        commitDestinationHospitalDraft(incident);
        setElementValue("tabsum-mobile-hospital-door", incident.hospitalDoor);
        renderTabletPatients(incident);
        renderTabletStatus(incident);
        setMobilePage(currentMobilePage);
    }

    function tabletIncidentIsVisible() {
        return root && !root.classList.contains("tabsum-hidden")
            && currentView === "sitrem" && currentSitremPage === "home";
    }

    function setTabletIncident(payload) {
        const nextIncident = normalizeTabletIncident(payload);
        const previousIncident = currentTabletIncident;
        const sameIncident = Boolean(previousIncident && previousIncident.sourceId
            && previousIncident.sourceId === nextIncident.sourceId);
        if (sameIncident && tabletFinalOutcomeTimer && !nextIncident.statusTimes.finalization) {
            nextIncident.finalOutcome = previousIncident.finalOutcome;
        }
        const departureActivated = Boolean(sameIncident && !previousIncident.statusTimes.departure
            && nextIncident.statusTimes.departure);
        const destinationChanged = Boolean(sameIncident
            && stringValue(previousIncident.destinationHospital) !== stringValue(nextIncident.destinationHospital));
        if (!sameIncident) {
            clearTabletFinalOutcomeTimer();
            tabletPatientDraftMode = false;
            pendingTabletPatientPayload = null;
            selectedTabletPatient = 0;
            currentMobilePage = "incident";
        }
        currentTabletIncident = nextIncident;
        if (!sameIncident) {
            updateDisplayedTabletReferenceHospital(nextIncident);
        } else if (destinationChanged) {
            scheduleTabletReferenceHospitalUpdate();
        } else if (!tabletHospitalReferenceTimer
            && (departureActivated || !nextIncident.statusTimes.departure)) {
            updateDisplayedTabletReferenceHospital(nextIncident);
        }
        if (tabletIncidentIsVisible()) renderTabletIncident();
        syncPriorityZeroAlert(currentTabletIncident);
    }

    function clearTabletIncident() {
        resetPriorityAlertTracking();
        clearTabletFinalOutcomeTimer();
        tabletPatientDraftMode = false;
        pendingTabletPatientPayload = null;
        clearTimeout(tabletHospitalReferenceTimer);
        tabletHospitalReferenceTimer = null;
        displayedTabletReferenceHospital = "";
        currentTabletIncident = null;
        selectedTabletPatient = 0;
        currentMobilePage = "incident";
        if (tabletIncidentIsVisible()) renderTabletIncident();
    }

    function collectCrew() {
        const crew = {};
        root.querySelectorAll(".tabsum-tip-input").forEach(input => {
            crew[input.dataset.role] = input.value.replace(/\D/g, "").slice(0, 4);
        });
        return crew;
    }

    function applyCrew(crew) {
        crew = crew && typeof crew === "object" ? crew : {};
        root.querySelectorAll(".tabsum-tip-input").forEach(input => {
            if (document.activeElement !== input) {
                input.value = String(crew[input.dataset.role] || "").replace(/\D/g, "").slice(0, 4);
            }
        });
    }

    function scheduleCrewUpdate(role, tip) {
        clearTimeout(crewUpdateTimers[role]);
        crewUpdateTimers[role] = setTimeout(() => {
            post("tabsumUpdateCrew", { resource: currentSitremResource, role, tip });
        }, 180);
    }

    function setCrewMessage(message, error = false) {
        const element = root.querySelector(".tabsum-crew-message");
        element.textContent = message || "";
        element.classList.toggle("is-error", error);
    }

    function setUpdateStatusText(text) {
        const element = root && root.querySelector("#tabsum-loading-text");
        if (element) element.textContent = String(text || "Actualizando la lista de Farmacos, Hospitales, CIE9, etc ...");
    }

    function setUpdateProgress(value) {
        const progress = root.querySelector("#tabsum-loading-progress");
        const percentage = root.querySelector("#tabsum-loading-percentage");
        if (!progress || !percentage) return;
        if (!progress.children.length) {
            for (let index = 0; index < 40; index += 1) {
                const segment = document.createElement("span");
                segment.className = "tabsum-loading-segment";
                progress.appendChild(segment);
            }
        }
        const numeric = Number(value);
        const normalized = Math.max(0, Math.min(1, Number.isFinite(numeric) ? (numeric > 1 ? numeric / 100 : numeric) : 0));
        const filled = Math.round(normalized * progress.children.length);
        progress.querySelectorAll(".tabsum-loading-segment").forEach((segment, index) => {
            segment.classList.toggle("is-filled", index < filled);
        });
        percentage.textContent = `${Math.round(normalized * 100)}%`;
    }

    function showUpdateScreen(statusText) {
        setUpdateStatusText(statusText);
        setUpdateProgress(0);
        setSitremPage("loading");
    }

    function hideUpdateScreen() {
        stopLoadingAnimation();
        setSitremPage("home");
    }

    function startLoadingAnimation(duration = 5000) {
        const startedAt = Date.now();
        setUpdateProgress(0);

        clearInterval(loadingProgressTimer);
        loadingProgressTimer = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            setUpdateProgress(Math.min(1, elapsed / Math.max(1, duration)));
            if (elapsed >= duration) stopLoadingAnimation();
        }, 80);
    }

    function stopLoadingAnimation() {
        clearInterval(loadingProgressTimer);
        loadingProgressTimer = null;
    }

    function closeCurrentCrewDialog() {
        root.querySelector("#tabsum-current-crew-layer").classList.add("tabsum-hidden");
    }

    function showExitConfirmation() {
        pendingTabletStateKey = null;
        confirmationMode = "exit";
        setConfirmationAlertMode(false);
        setConfirmationMessage("Seguro que ud. quiere salir de", "GEMMA_IA");
        openConfirmation();
    }

    function showShiftConfirmation() {
        pendingTabletStateKey = null;
        confirmationMode = "shift";
        setConfirmationAlertMode(false);
        setConfirmationMessage("¿Quiere finalizar el turno?", "");
        openConfirmation();
    }

    function setConfirmationMessage(firstLine, secondLine) {
        const message = root.querySelector("#tabsum-exit-message");
        message.querySelector("span").textContent = firstLine;
        message.querySelector("strong").textContent = secondLine;
    }

    function openConfirmation() {
        const overlay = root.querySelector("#tabsum-exit-overlay");
        confirmationBusy = false;
        overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
        setExitBackgroundInert(true);
        overlay.classList.remove("tabsum-hidden");
        const target = confirmationMode === "alert"
            ? root.querySelector(".tabsum-exit-yes")
            : root.querySelector(".tabsum-exit-no");
        if (target) target.focus();
    }

    function setConfirmationAlertMode(active) {
        const overlay = root.querySelector("#tabsum-exit-overlay");
        const yesLabel = overlay.querySelector(".tabsum-exit-yes span");
        overlay.classList.toggle("is-alert", active);
        if (yesLabel) yesLabel.textContent = active ? "Aceptar" : "Sí";
    }

    function showFinalOutcomeRequired() {
        pendingTabletStateKey = null;
        confirmationMode = "alert";
        root.querySelectorAll("#tabsum-exit-overlay button").forEach(button => { button.disabled = false; });
        setConfirmationAlertMode(true);
        setConfirmationMessage("Debe de seleccionar un estado de finalizacion antes.", "");
        openConfirmation();
    }

    function showDestinationHospitalRequired() {
        pendingTabletStateKey = null;
        confirmationMode = "alert";
        root.querySelectorAll("#tabsum-exit-overlay button").forEach(button => { button.disabled = false; });
        setConfirmationAlertMode(true);
        const yesLabel = root.querySelector("#tabsum-exit-overlay .tabsum-exit-yes span");
        if (yesLabel) yesLabel.textContent = "Sí";
        setConfirmationMessage("Para finalizar el incidente, tienes que marcar el hospital de destino", "");
        openConfirmation();
    }

    function showTabletStateConfirmation(key) {
        const labels = {
            mobilization: "Movilizaci\u00f3n",
            intervention: "Intervenci\u00f3n",
            departure: "Salida Lugar",
            transfer: "Transferencia",
            finalization: "Finalizaci\u00f3n"
        };
        if (!labels[key] || !currentTabletIncident || currentTabletIncident.statusTimes[key]) return;
        const outcome = key === "finalization"
            ? root.querySelector("#tabsum-mobile-final-outcome").value
            : "";
        if (key === "finalization" && !outcome) {
            showFinalOutcomeRequired();
            return;
        }
        if (key === "finalization" && outcome === "TRASLADO PM CON VIDA"
            && !stringValue(committedDestinationHospital).trim()) {
            showDestinationHospitalRequired();
            return;
        }
        pendingTabletStateKey = key;
        confirmationMode = "state";
        setConfirmationAlertMode(false);
        setConfirmationMessage("\u00bfSeguro que quieres pulsar el estado", `${labels[key]}?`);
        openConfirmation();
    }

    function setExitBackgroundInert(active) {
        const sitrem = root.querySelector(".tabsum-sitrem");
        const overlay = root.querySelector("#tabsum-exit-overlay");
        Array.from(sitrem.children).forEach(element => {
            if (element !== overlay) element.inert = active;
        });
    }

    function hideExitConfirmation() {
        const overlay = root.querySelector("#tabsum-exit-overlay");
        confirmationBusy = false;
        overlay.classList.add("tabsum-hidden");
        setExitBackgroundInert(false);
        overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
        setConfirmationAlertMode(false);
        pendingTabletStateKey = null;
        pendingTabletPatientPayload = null;
        confirmationMode = "exit";
        const power = root.querySelector(".tabsum-sitrem-power");
        if (power) power.focus();
    }

    function exitGemmaInterface() {
        const overlay = root.querySelector("#tabsum-exit-overlay");
        confirmationBusy = false;
        overlay.classList.add("tabsum-hidden");
        setExitBackgroundInert(false);
        overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
        pendingTabletStateKey = null;
        pendingTabletPatientPayload = null;
        confirmationMode = "exit";
        setView("desktop");
    }

    function cancelConfirmation() {
        if (confirmationMode === "alert") return;
        if (confirmationMode === "hospital") {
            restoreDestinationHospitalDraft();
            hideExitConfirmation();
            return;
        }
        if (confirmationMode === "patient") {
            hideExitConfirmation();
            return;
        }
        if (confirmationMode === "shift") {
            exitGemmaInterface();
            return;
        }
        hideExitConfirmation();
    }

    async function confirmConfirmation() {
        if (confirmationBusy) return;
        if (confirmationMode === "alert") {
            hideExitConfirmation();
            return;
        }
        if (confirmationMode === "exit") {
            if (formatSitremResource(currentSitremResource)) showShiftConfirmation();
            else exitGemmaInterface();
            return;
        }
        if (confirmationMode === "shift") {
            await confirmExitGuard();
            return;
        }
        if (confirmationMode === "hospital") {
            const overlay = root.querySelector("#tabsum-exit-overlay");
            confirmationBusy = true;
            overlay.querySelectorAll("button").forEach(button => { button.disabled = true; });
            try {
                const saved = await saveDestinationHospital();
                if (saved) hideExitConfirmation();
            } catch (error) {
                showToast("No se ha podido notificar el hospital al SCU.");
            } finally {
                confirmationBusy = false;
                if (!overlay.classList.contains("tabsum-hidden")) {
                    overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
                }
            }
            return;
        }
        if (confirmationMode === "patient") {
            const overlay = root.querySelector("#tabsum-exit-overlay");
            confirmationBusy = true;
            overlay.querySelectorAll("button").forEach(button => { button.disabled = true; });
            try {
                const saved = await saveTabletPatient();
                if (saved) hideExitConfirmation();
            } catch (error) {
                showToast("No se han podido enviar los datos del paciente.");
            } finally {
                confirmationBusy = false;
                if (!overlay.classList.contains("tabsum-hidden")) {
                    overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
                }
            }
            return;
        }
        const stateKey = pendingTabletStateKey;
        const overlay = root.querySelector("#tabsum-exit-overlay");
        confirmationBusy = true;
        overlay.querySelectorAll("button").forEach(button => { button.disabled = true; });
        try {
            const registered = await activateTabletState(stateKey);
            if (registered) hideExitConfirmation();
        } catch (error) {
            showToast("No se ha podido registrar la clave.");
        } finally {
            confirmationBusy = false;
            if (!overlay.classList.contains("tabsum-hidden")) {
                overlay.querySelectorAll("button").forEach(button => { button.disabled = false; });
            }
        }
    }

    async function confirmExitGuard() {
        const overlay = root.querySelector("#tabsum-exit-overlay");
        const buttons = overlay.querySelectorAll("button");
        confirmationBusy = true;
        buttons.forEach(button => { button.disabled = true; });
        try {
            const result = await post("tabsumExitGuard", { resource: currentSitremResource, finishShift: true });
            if (!result || result.ok !== true) {
                showToast(result && result.message ? result.message : "No se ha podido finalizar el turno.");
                return;
            }

            hideExitConfirmation();
            setSitremResource("");
            clearTabletIncident();
            setSitremPage("login");
            setView("desktop");
        } catch (error) {
            showToast("No se ha podido finalizar el turno.");
        } finally {
            confirmationBusy = false;
            if (!overlay.classList.contains("tabsum-hidden")) {
                buttons.forEach(button => { button.disabled = false; });
            }
        }
    }

    window.UpdateScreen = {
        show: showUpdateScreen,
        hide: hideUpdateScreen,
        setProgress: setUpdateProgress,
        setStatusText: setUpdateStatusText
    };
    window.showUpdateScreen = showUpdateScreen;
    window.hideUpdateScreen = hideUpdateScreen;
    window.setProgress = setUpdateProgress;
    window.setStatusText = setUpdateStatusText;

    function applyCrewDriver(role) {
        role = role === "tes2" ? "tes2" : "tes1";
        root.querySelectorAll(".tabsum-driver-choice").forEach(choice => {
            choice.querySelector("span").classList.toggle("is-selected", choice.dataset.driverRole === role);
        });
    }

    async function openCurrentCrewDialog() {
        if (!currentSitremResource) return;
        const layer = root.querySelector("#tabsum-current-crew-layer");
        root.querySelector("#tabsum-current-crew-resource").textContent = formatSitremResource(currentSitremResource);
        root.querySelectorAll("[data-crew-name]").forEach(element => {
            element.textContent = "";
            element.removeAttribute("title");
        });
        layer.classList.remove("tabsum-hidden");

        const result = await post("tabsumGetCrewDetails", { resource: currentSitremResource });
        if (!result || !result.ok || formatSitremResource(result.resource) !== formatSitremResource(currentSitremResource)) return;
        const crew = result.crew && typeof result.crew === "object" ? result.crew : {};
        applyCrewDriver(result.driver);
        root.querySelector("#tabsum-current-crew-resource").textContent = formatSitremResource(result.resource);
        root.querySelectorAll("[data-crew-name]").forEach(element => {
            const member = crew[element.dataset.crewName] || {};
            element.textContent = member.name || "";
            if (member.tip) element.title = `TIP ${member.tip}`;
        });
    }

    async function finalizeCrew() {
        const crew = collectCrew();
        const tips = Object.values(crew).filter(Boolean);
        const comparable = tips.map(tip => String(Number(tip)));
        if (!tips.length) {
            setCrewMessage("Introduce al menos un TIP en el equipo asistencial.", true);
            return;
        }
        if (new Set(comparable).size !== comparable.length) {
            setCrewMessage("No puedes repetir el mismo TIP en dos puestos.", true);
            return;
        }

        setCrewMessage("Enviando operatividad...");
        await Promise.all(Object.entries(crew).map(([role, tip]) => {
            clearTimeout(crewUpdateTimers[role]);
            return post("tabsumUpdateCrew", { resource: currentSitremResource, role, tip });
        }));
        const result = await post("tabsumFinalizeCrew", {
            resource: currentSitremResource
        });
        if (!result || !result.ok) {
            stopLoadingAnimation();
            setSitremPage("crew");
            setCrewMessage(result && result.message ? result.message : "No se ha podido asignar la dotación.", true);
            return;
        }
    }

    async function submitSitremLogin(event) {
        event.preventDefault();
        const resource = root.querySelector("#tabsum-sitrem-resource");
        const submit = root.querySelector("#tabsum-sitrem-form button[type='submit']");
        resource.setCustomValidity("");
        if (!resource.value.trim()) {
            resource.setCustomValidity("Introduce un recurso o conéctate a uno desde Gestor de Unidades.");
            resource.reportValidity();
            resource.focus();
            return;
        }

        submit.disabled = true;
        const result = await post("tabsumPrepareResource", { resource: resource.value });
        submit.disabled = false;
        if (!result || !result.ok) {
            resource.setCustomValidity(result && result.message ? result.message : "No se ha podido abrir la hoja asistencial.");
            resource.reportValidity();
            resource.focus();
            return;
        }

        currentSitremResource = result.resource || resource.value;
        setSitremResource(currentSitremResource);
        if (result.incident && typeof result.incident === "object") setTabletIncident(result.incident);
        else clearTabletIncident();
        applyCrew(result.crew);
        setCrewMessage("");
        setSitremPage("crew");
    }

    async function unlockTablet() {
        if (unlockTablet.pending) return false;
        unlockTablet.pending = true;
        const error = root.querySelector("#tabsum-login-error");
        try {
            const result = await post("tabsumLogin", {});
            if (result && result.ok) {
                setView("desktop");
                return true;
            }
            if (error) error.textContent = "No tienes acceso a SUMMA Mobile.";
            return false;
        } finally {
            unlockTablet.pending = false;
        }
    }

    async function submitLogin(event) {
        event.preventDefault();
        await unlockTablet();
    }

    function toggleStartMenu() {
        root.querySelector("#tabsum-start-menu").classList.toggle("tabsum-hidden");
    }

    async function logout() {
        await post("tabsumLogout");
        root.querySelector("#tabsum-start-menu").classList.add("tabsum-hidden");
        setView("lock");
    }

    function showToast(message) {
        const toast = root.querySelector("#tabsum-toast");
        toast.textContent = message;
        toast.classList.remove("tabsum-hidden");
        clearTimeout(showToast.timer);
        showToast.timer = setTimeout(() => toast.classList.add("tabsum-hidden"), 2200);
    }

    function openTablet(authenticated, resource) {
        document.body.classList.remove("hidden");
        document.body.classList.add("tabsum-active");
        document.body.style.display = "flex";
        const mainTablet = document.getElementById("tablet-container");
        if (mainTablet) {
            mainTablet.classList.add("hidden");
            mainTablet.style.setProperty("display", "none", "important");
            mainTablet.setAttribute("aria-hidden", "true");
        }
        root.classList.remove("tabsum-hidden");
        setSitremResource(resource);
        const viewToRestore = authenticated && (currentView === "desktop" || currentView === "sitrem")
            ? currentView
            : "lock";
        setView(viewToRestore);
        if (viewToRestore === "sitrem") setSitremPage(currentSitremPage);
        scheduleClockUpdate();
        syncPriorityZeroAlert(currentTabletIncident);
        root.querySelector(".tabsum-screen").focus();
    }

    function closeTablet() {
        post("tabsumClose");
    }

    function hideTablet() {
        setTabletTextEntryState(false);
        hideExitConfirmation();
        clearTabletFinalOutcomeTimer();
        root.classList.add("tabsum-hidden");
        root.querySelector("#tabsum-start-menu").classList.add("tabsum-hidden");
        clearTimeout(clockTimer);
        clearTimeout(hospitalDraftTimer);
        hospitalDraftTimer = null;
        stopLoadingAnimation();
        document.body.classList.remove("tabsum-active");
        const mainTablet = document.getElementById("tablet-container");
        if (mainTablet) {
            mainTablet.style.removeProperty("display");
            mainTablet.removeAttribute("aria-hidden");
        }
        const keepCallVisible = typeof window.recursosLateralKeepPhoneVisible === "function"
            && window.recursosLateralKeepPhoneVisible();
        if (!keepCallVisible) {
            document.body.classList.add("hidden");
            document.body.style.display = "";
        }
    }

    document.addEventListener("keydown", event => {
        if (!root || root.classList.contains("tabsum-hidden")) return;
        const exitOverlay = root.querySelector("#tabsum-exit-overlay");
        if (exitOverlay && !exitOverlay.classList.contains("tabsum-hidden")) {
            if (event.code === "Escape") {
                event.preventDefault();
                cancelConfirmation();
            }
            return;
        }
        if (event.code === "Escape") {
            event.preventDefault();
            closeTablet();
            return;
        }
        if (currentView === "lock") {
            event.preventDefault();
            unlockTablet();
            return;
        }
    });

    window.addEventListener("message", event => {
        const data = event.data || {};
        if (data.action === "tabsum_open") openTablet(data.authenticated === true, data.resource || "");
        const matchesTabletResource = !data.resource
            || !currentSitremResource
            || formatSitremResource(data.resource) === formatSitremResource(currentSitremResource);
        if (["tabsum_incident", "tabsum_incident_update", "tabsum_mobile_incident"].includes(data.action) && matchesTabletResource) {
            setTabletIncident(data.incident || data.assignment || data.data || {});
        }
        if (data.action === "tabsum_data_transmission" && matchesTabletResource) {
            playDataTransmissionSound(data);
        }
        if (["tabsum_incident_clear", "tabsum_mobile_incident_clear"].includes(data.action) && matchesTabletResource) {
            clearTabletIncident();
        }
        if (data.action === "tabsum_crew_update" && formatSitremResource(data.resource) === formatSitremResource(currentSitremResource)) {
            applyCrew(data.crew);
        }
        if (data.action === "tabsum_loading_start" && formatSitremResource(data.resource) === formatSitremResource(currentSitremResource)) {
            setCrewMessage("");
            showUpdateScreen();
            startLoadingAnimation(Number(data.duration) || 5000);
        }
        if (data.action === "tabsum_loading_complete" && formatSitremResource(data.resource) === formatSitremResource(currentSitremResource)) {
            stopLoadingAnimation();
            const result = data.result || {};
            if (result.ok) {
                setSitremPage("home");
            } else {
                setSitremPage("crew");
                setCrewMessage(result.message || "No se ha podido asignar la dotación.", true);
            }
        }
        if (data.action === "tabsum_driver_update" && formatSitremResource(data.resource) === formatSitremResource(currentSitremResource)) {
            applyCrewDriver(data.driver);
        }
        if (data.action === "tabsum_priority_alert" && matchesTabletResource) {
            showPriorityAlert(data.message || PRIORITY_ALERT_DEFAULT_MESSAGE);
        }
        if (data.action === "tabsum_priority_alert_message" && matchesTabletResource) {
            setPriorityAlertMessage(data.message || PRIORITY_ALERT_DEFAULT_MESSAGE);
        }
        if (data.action === "tabsum_priority_alert_hide" && matchesTabletResource) {
            hidePriorityAlert();
        }
        if (data.action === "tabsum_close" || data.action === "force_close_mdt") hideTablet();
    });

    createInterface();
    window.showExitConfirmation = showExitConfirmation;
    window.showPriorityAlert = showPriorityAlert;
    window.hidePriorityAlert = hidePriorityAlert;
    window.setPriorityAlertMessage = setPriorityAlertMessage;
})();
