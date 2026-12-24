// =================================================================
//  MOTOR DE NOTIFICACIONES NATIVAS DE LA TABLET
// =================================================================
window.sigeHHMM = function(value) {
    return window.mdtHHMM ? window.mdtHHMM(value) : String(value || '--:--').slice(0, 5);
};

window.sigeHHMMSS = function(value) {
    const raw = String(value || '').trim();
    if (!raw) return '--:--:--';
    const full = raw.match(/(?:^|\s)(\d{1,2}):(\d{2}):(\d{2})(?:\s|$)/);
    if (full) return `${full[1].padStart(2, '0')}:${full[2]}:${full[3]}`;
    const short = raw.match(/(?:^|\s)(\d{1,2}):(\d{2})(?:\s|$)/);
    if (short) return `${short[1].padStart(2, '0')}:${short[2]}:00`;
    return '--:--:--';
};

window.sigeHoraLlamada = function(aviso = {}, nData = {}) {
    const candidates = [
        nData.hora_llamada, nData.horaLlamada, nData.sitrem_call_time, nData.callTime, nData.hora,
        aviso.hora_llamada, aviso.horaLlamada, aviso.sitrem_call_time, aviso.callTime,
        aviso.hora, aviso.hora_aviso, aviso.fecha
    ];
    for (const value of candidates) {
        if (value === undefined || value === null || String(value).trim() === '') continue;
        const formatted = window.sigeHHMM(value);
        if (formatted && formatted !== '--:--') return formatted;
    }
    return '--:--';
};

window.sigeNowDateTime = function() {
    return new Date().toLocaleString('es-ES', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: false, timeZone: 'Europe/Madrid'
    }).replace(',', '');
};

window.sigeFormatDateTime = function(value) {
    const raw = String(value || '').trim();
    if (!raw) return '--/--/---- --:--:--';
    let match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) return `${match[3]}/${match[2]}/${match[1]} ${String(match[4]).padStart(2, '0')}:${match[5]}:${match[6] || '00'}`;
    match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (match) return `${String(match[1]).padStart(2, '0')}/${String(match[2]).padStart(2, '0')}/${match[3]} ${String(match[4] || '00').padStart(2, '0')}:${match[5] || '00'}:${match[6] || '00'}`;
    return raw;
};

window.sigeDateTimeTimestamp = function(value) {
    const raw = String(value || '').trim();
    let match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) return new Date(+match[1], +match[2] - 1, +match[3], +match[4], +match[5], +(match[6] || 0)).getTime();
    match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) return new Date(+match[3], +match[2] - 1, +match[1], +match[4], +match[5], +(match[6] || 0)).getTime();
    return 0;
};

window.sigeEnsureExpedientStatus = function(value) {
    const status = document.getElementById('sige-exp-status');
    if (!status) return null;

    const allowed = ['ACTIVO', 'SIGE', 'TAS', 'FINALIZADO'];
    const currentOptions = Array.from(status.options || []).map(option => option.value);
    if (currentOptions.length !== allowed.length || allowed.some(option => !currentOptions.includes(option))) {
        status.innerHTML = allowed.map(option => `<option value="${option}">${option}</option>`).join('');
    }

    const normalized = allowed.includes(String(value || '').toUpperCase())
        ? String(value).toUpperCase()
        : (allowed.includes(String(status.dataset.status || '').toUpperCase())
            ? String(status.dataset.status).toUpperCase()
            : 'ACTIVO');
    status.value = normalized;
    status.dataset.status = normalized;
    status.classList.remove('hidden');
    status.style.display = 'block';
    status.style.visibility = 'visible';
    return status;
};

window.sigeRenderExpedientMeta = function(aviso = {}, nData = {}) {
    const createdRaw = nData.fecha_creacion || nData.createdAt || aviso.created_at || aviso.fecha || nData.hora || '';
    const changedRaw = nData.fecha_cambio || nData.updated_at || aviso.updated_at || aviso.fecha_cambio || createdRaw;
    const creation = document.getElementById('gest-creacion-fecha');
    const change = document.getElementById('sige-exp-change-time');
    if (creation) creation.textContent = window.sigeFormatDateTime(createdRaw);
    if (change) change.textContent = window.sigeFormatDateTime(changedRaw);
    const saved = String(nData.sige_status || aviso.estado || '').toUpperCase();
    let label = 'ACTIVO';
    if (nData.archivado_sige === true || saved === 'FINALIZADO' || saved === 'ARCHIVADO') label = 'FINALIZADO';
    else if (nData.mantenido_sige === true || nData.borrador === true || saved === 'BORRADOR' || saved === 'SIGE') label = 'SIGE';
    else if (saved === 'TAS') label = 'TAS';
    window.sigeEnsureExpedientStatus(label);
    window.sigeExpedientCreatedAt = window.sigeDateTimeTimestamp(createdRaw);
};

if (!window.sigeExpedientClockTimer) {
    window.sigeExpedientClockTimer = setInterval(() => {
        const field = document.getElementById('sige-exp-active-time');
        if (!field) return;
        const elapsed = window.sigeExpedientCreatedAt ? Math.max(0, Date.now() - window.sigeExpedientCreatedAt) : 0;
        const seconds = Math.floor(elapsed / 1000);
        field.textContent = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    }, 1000);
}

window.mostrarNotificacion = function(mensaje, tipo = 'info') {
    // Buscamos o creamos el contenedor de notificaciones
    let contenedor = document.getElementById('tablet-notificaciones');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'tablet-notificaciones';
        // Lo ponemos en position absolute para que flote dentro de la tablet
        contenedor.className = 'absolute top-4 right-4 z-[999999] flex flex-col gap-2 pointer-events-none';
        
        // Intentamos anclarlo a la interfaz de Séneca, si no, al body
        let panelCuerpo = document.getElementById('panel-seneca') || document.body;
        panelCuerpo.appendChild(contenedor);
    }

    // Estilos por defecto (Info)
    let bgClass = "bg-slate-800 border-slate-600 text-white";
    let icon = '<i class="fa-solid fa-circle-info text-blue-400"></i>';
    
    // Cambios si es error o éxito
    if (tipo === 'error') {
        bgClass = "bg-red-100 border-red-500 text-red-900";
        icon = '<i class="fa-solid fa-triangle-exclamation text-red-600"></i>';
    } else if (tipo === 'exito') {
        bgClass = "bg-green-100 border-green-500 text-green-900";
        icon = '<i class="fa-solid fa-circle-check text-green-600"></i>';
    }

    // Creamos la etiqueta
    let toast = document.createElement('div');
    toast.className = `flex items-center gap-3 px-4 py-3 border-l-4 rounded shadow-2xl transform transition-all duration-300 translate-x-[120%] opacity-0 ${bgClass}`;
    toast.innerHTML = `<div class="text-lg">${icon}</div><div class="text-[11px] font-bold font-sans tracking-wide leading-tight">${mensaje}</div>`;
    
    contenedor.appendChild(toast);

    // Animación de entrada (desliza desde la derecha)
    setTimeout(() => {
        toast.classList.remove('translate-x-[120%]', 'opacity-0');
        toast.classList.add('translate-x-0', 'opacity-100');
    }, 10);

    // Animación de salida y destrucción (desaparece a los 4 segundos)
    setTimeout(() => {
        toast.classList.remove('translate-x-0', 'opacity-100');
        toast.classList.add('opacity-0', 'translate-x-[120%]');
        setTimeout(() => toast.remove(), 300); // Lo borramos del HTML tras la animación
    }, 4000);
};

const TIPIFICACIONES = [
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / PERSONA SOSPECHOSA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / PERSONA AGRESIVA O VIOLENTA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / PERSONA EBRIA O ALTERADA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / PERSONA DESORIENTADA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / MENOR EN RIESGO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / PERSONA DESAPARECIDA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PERSONAS / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / VIOLENCIA DE GENERO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / VIOLENCIA DOMESTICA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / RIÑA O PELEA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / AMENAZAS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / COACCIONES / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / AGRESION / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / VIOLENCIA / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / ROBO EN VIVIENDA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / ROBO EN ESTABLECIMIENTO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / HURTO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / DAÑOS-VANDALISMO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / OCUPACION-ALLANAMIENTO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / PATRIMONIO / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ARMAS / ARMA BLANCA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ARMAS / ARMA DE FUEGO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ARMAS / OBJETO PELIGROSO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ARMAS / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ORDEN PUBLICO / ALTERACION DEL ORDEN / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ORDEN PUBLICO / DISTURBIOS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ORDEN PUBLICO / MOLESTIAS-RUIDOS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ORDEN PUBLICO / BOTELLON-CONCENTRACION / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / ORDEN PUBLICO / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / SUICIDIOS / AUTOLESION EN CURSO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / SUICIDIOS / AMENAZA DE SUICIDIO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / SUICIDIOS / PERSONA EN ALTURA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "SEGURIDAD CIUDADANA / SUICIDIOS / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / ACCIDENTE DE TRAFICO / SIN HERIDOS", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / ACCIDENTE DE TRAFICO / CON HERIDOS", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / ACCIDENTE DE TRAFICO / CON ATRAPADOS", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / ATROPELLO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / ALCANCE-COLISION / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / SALIDA DE VIA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / VUELCO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / CIRCULACION / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / REGULACION / CORTE DE VIA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / REGULACION / REGULACION MANUAL DEL TRAFICO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / REGULACION / SEÑALIZACION DE RIESGO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / REGULACION / DESVIO DE TRAFICO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / REGULACION / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / CONDUCCION TEMERARIA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / ALCOHOLEMIA-DROGAS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / VEHICULO MAL ESTACIONADO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / VEHICULO ABANDONADO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / OBSTACULO EN CALZADA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "TRAFICO / SEGURIDAD VIAL / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA ADMINISTRATIVA / INSPECCIONES / ESTABLECIMIENTO PUBLICO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA ADMINISTRATIVA / INSPECCIONES / LICENCIAS-ACTIVIDAD / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA ADMINISTRATIVA / INSPECCIONES / VENTA AMBULANTE / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA ADMINISTRATIVA / INSPECCIONES / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA JUDICIAL / DILIGENCIAS / IDENTIFICACION DE PERSONAS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA JUDICIAL / DILIGENCIAS / CUSTODIA-DETENIDO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA JUDICIAL / DILIGENCIAS / TRASLADO-DETENIDO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "POLICIA JUDICIAL / DILIGENCIAS / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A SANITARIO / ASEGURAR ESCENA / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A SANITARIO / CONTENCION DE PACIENTE / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A SANITARIO / CUSTODIA EN TRASLADO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A SANITARIO / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A BOMBEROS / PERIMETRO DE SEGURIDAD / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A BOMBEROS / EVACUACION / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A BOMBEROS / CORTE DE ACCESOS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / APOYO A BOMBEROS / OTROS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / DISPOSITIVOS / PREVENTIVO DE EVENTO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / DISPOSITIVOS / ACTO INSTITUCIONAL / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / DISPOSITIVOS / DISPOSITIVO ESPECIAL / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / HALLAZGOS / OBJETO SOSPECHOSO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / HALLAZGOS / DOCUMENTACION-OBJETOS / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / HALLAZGOS / ANIMAL SUELTO / SIN SUBDETALLE", cats: ["police"] },
    { nombre: "APOYO OPERATIVO / OTROS SERVICIOS / SIN SUBDETALLE / SIN SUBDETALLE", cats: ["police"] },

    { nombre: "ASISTENCIA / TIEMPO-DEPENDIENTE / PARADA CARDIORRESPIRATORIA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TIEMPO-DEPENDIENTE / DOLOR TORACICO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TIEMPO-DEPENDIENTE / SINDROME CORONARIO AGUDO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TIEMPO-DEPENDIENTE / ICTUS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TIEMPO-DEPENDIENTE / SEPSIS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / CONSCIENCIA / ALTERACION DEL NIVEL DE CONSCIENCIA / INCONSCIENTE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / CONSCIENCIA / ALTERACION DEL NIVEL DE CONSCIENCIA / SINCOPE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / CONSCIENCIA / ALTERACION DEL NIVEL DE CONSCIENCIA / DESORIENTACION", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / CONSCIENCIA / ALTERACION DEL NIVEL DE CONSCIENCIA / OTROS", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / RESPIRATORIO / DISNEA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / RESPIRATORIO / CRISIS ASMÁTICA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / RESPIRATORIO / INSUFICIENCIA RESPIRATORIA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / RESPIRATORIO / ATRAGANTAMIENTO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / RESPIRATORIO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / NEUROLOGICO / CONVULSIONES / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / NEUROLOGICO / DEFICIT NEUROLOGICO FOCAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / NEUROLOGICO / CEFALEA INTENSA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / NEUROLOGICO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / CAIDA / MISMO NIVEL", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / CAIDA / DISTINTO NIVEL", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ACCIDENTE DE TRAFICO / VEHICULO LIGERO", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ACCIDENTE DE TRAFICO / MOTOCICLETA", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ACCIDENTE DE TRAFICO / BICICLETA-VMP", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ACCIDENTE DE TRAFICO / PEATON ATROPELLADO", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ACCIDENTE DE TRAFICO / OTROS", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / AGRESION / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / ATRAPAMIENTO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / QUEMADURA / TERMICA", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / QUEMADURA / QUIMICA", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / QUEMADURA / ELECTRICA", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / HEMORRAGIA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / TRAUMATISMO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / PERSONA ENFERMA EN DOMICILIO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / PERSONA ENFERMA EN VIA PUBLICA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / DOLOR ABDOMINAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / FIEBRE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / VOMITOS-DIARREA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / DETERIORO GENERAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / MEDICA / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / AGITACION / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / AUTOLESION / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / TENTATIVA SUICIDA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / IDEACION SUICIDA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / ALTERACION CONDUCTUAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PSIQUIATRICO-CONDUCTUAL / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / INTOXICACIONES / INTOXICACION ETILICA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / INTOXICACIONES / INTOXICACION POR DROGAS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / INTOXICACIONES / INTOXICACION MEDICAMENTOSA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / INTOXICACIONES / INTOXICACION POR HUMOS O GASES / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / INTOXICACIONES / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / ALERGICO-ANAFILACTICO / REACCION ALERGICA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / ALERGICO-ANAFILACTICO / ANAFILAXIA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / OBSTETRICO-GINECOLOGICO / PARTO INMINENTE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / OBSTETRICO-GINECOLOGICO / HEMORRAGIA EN GESTANTE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / OBSTETRICO-GINECOLOGICO / DOLOR ABDOMINAL EN GESTANTE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / OBSTETRICO-GINECOLOGICO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PEDIATRICO / FIEBRE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PEDIATRICO / CONVULSION FEBRIL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PEDIATRICO / DIFICULTAD RESPIRATORIA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PEDIATRICO / TRAUMATISMO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / PEDIATRICO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / SOCIAL / PERSONA MAYOR CAIDA SIN LESIONES APARENTES / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / SOCIAL / PERSONA VULNERABLE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / SOCIAL / PERSONA EN SITUACION DE ABANDONO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / SOCIAL / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / FALLECIDO / EXITUS CONFIRMADO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / FALLECIDO / EXITUS EN VIA PUBLICA / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / FALLECIDO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / COLECTIVO / MULTIPLES VICTIMAS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / COLECTIVO / INCIDENTE CON VARIOS HERIDOS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / COLECTIVO / TRIAJE PREHOSPITALARIO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "ASISTENCIA / COLECTIVO / OTROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "TRANSPORTE / PROGRAMADO / TRASLADO INTERHOSPITALARIO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "TRANSPORTE / PROGRAMADO / TRASLADO NO URGENTE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "TRANSPORTE / URGENTE / TRASLADO URGENTE / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "TRANSPORTE / URGENTE / TRASLADO CON SOPORTE VITAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "PREVENTIVO / SERVICIO PREVENTIVO / EVENTO DEPORTIVO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "PREVENTIVO / SERVICIO PREVENTIVO / CONCIERTO-EVENTO PUBLICO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "PREVENTIVO / SERVICIO PREVENTIVO / ACTO INSTITUCIONAL / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "PREVENTIVO / COBERTURA SANITARIA / DISPOSITIVO PREVENTIVO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "APOYO / APOYO OPERATIVO / APOYO A BOMBEROS / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "APOYO / APOYO OPERATIVO / APOYO A SEGURIDAD / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "APOYO / APOYO OPERATIVO / APOYO EN INCIDENTE COMPLEJO / SIN SUBDETALLE", cats: ["ambulance"] },
    { nombre: "APOYO / OTROS SERVICIOS / SIN SUBDETALLE / SIN SUBDETALLE", cats: ["ambulance"] },

    { nombre: "INCENDIO / EXTERIOR / GENERAL INCENDIO EXTERIOR / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ELEMENTOS EN EXTERIOR, VIA PUBLICA / CONTENEDOR, PAPELERA", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ELEMENTOS EN EXTERIOR, VIA PUBLICA / INSTALACION - EQUIPO ELECTRICO", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ELEMENTOS EN EXTERIOR, VIA PUBLICA / KIOSCO, CASETA", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ELEMENTOS EN EXTERIOR, VIA PUBLICA / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEHICULOS - TRANSPORTE / VEHICULO LIGERO", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEHICULOS - TRANSPORTE / VEHICULO PESADO", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEHICULOS - TRANSPORTE / TREN", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEHICULOS - TRANSPORTE / AERONAVE", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEHICULOS - TRANSPORTE / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEGETACION / AGRICOLA", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEGETACION / FORESTAL", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEGETACION / URBANA", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEGETACION / EN VIAL", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / VEGETACION / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / BASURERO-VERTEDERO", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / ALMACEN", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / DESGUACE-CHATARRERIA", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / PAJAR AL AIRE LIBRE", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / REVISION DE HUMO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "INCENDIO / EXTERIOR / OTROS INCENDIOS / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / GENERAL INCENDIO INTERIOR / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / VIVIENDA / INTERIOR", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / VIVIENDA / CHIMENEA-CUBIERTA", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / VIVIENDA / TRASTERO (SR)", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / VIVIENDA / INFRAVIVIENDA", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / ADMINISTRATIVO", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / COMERCIAL", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / CULTURAL Y DOCENTE", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / ESPECTACULOS Y REUNION", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / HOSPITALARIO", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / RESIDENCIAL", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / CENTRO PENITENCIARIO", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / GARAJE-APARCAMIENTO", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / USO PUBLICO / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / NAVE INDUSTRIAL", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / ALMACEN", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / TALLER", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / EXPLOTACION AGRICOLA-GANADERA", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / ACTIVIDAD INDUSTRIAL-AGRICOLA / OTROS", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / INSTALACIONES / ELECTRICA", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / INSTALACIONES / CUARTO DE CONTADORES", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / INSTALACIONES / SALA DE MAQUINAS", cats: ["fire"] },
    { nombre: "INCENDIO / INTERIOR / INSTALACIONES / OTROS", cats: ["fire"] },
    { nombre: "RESCATE / TRANSPORTE / ACCIDENTE DE TRAFICO / CON PERSONAS ATRAPADAS", cats: ["fire"] },
    { nombre: "RESCATE / TRANSPORTE / ACCIDENTE DE TRAFICO / SIN PERSONAS ATRAPADAS", cats: ["fire"] },
    { nombre: "RESCATE / TRANSPORTE / ACCIDENTE FERROVIARIO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / TRANSPORTE / ACCIDENTE AERONAUTICO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / ALTURA / PRECIPITADO / DESDE EDIFICIO", cats: ["fire"] },
    { nombre: "RESCATE / ALTURA / PRECIPITADO / DESDE ESTRUCTURA", cats: ["fire"] },
    { nombre: "RESCATE / ALTURA / PERSONA EN LUGAR ELEVADO / CORNISA, TEJADO, GRUA", cats: ["fire"] },
    { nombre: "RESCATE / ALTURA / PERSONA EN LUGAR ELEVADO / OTROS", cats: ["fire"] },
    { nombre: "RESCATE / ASCENSOR / PERSONAS ENCERRADAS / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / INTERIOR / APERTURA DE PUERTA / CON RIESGO PARA PERSONAS", cats: ["fire"] },
    { nombre: "RESCATE / INTERIOR / APERTURA DE PUERTA / SIN RIESGO APARENTE", cats: ["fire"] },
    { nombre: "RESCATE / INTERIOR / PERSONA ENCERRADA EN VIVIENDA / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / ESPACIO CONFINADO / POZO, GALERIA, SOTANO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / AGUA / INUNDACION CON PERSONAS ATRAPADAS / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "RESCATE / AGUA / CAIDA A LAMINA DE AGUA / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "SALVAMENTO / ANIMAL / ANIMAL DOMESTICO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "SALVAMENTO / ANIMAL / ANIMAL DE GRAN TAMAÑO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "SALVAMENTO / ANIMAL / ANIMAL PELIGROSO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / COLAPSO O DERRUMBE / PARCIAL", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / COLAPSO O DERRUMBE / TOTAL", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / RIESGO ESTRUCTURAL / FACHADA", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / RIESGO ESTRUCTURAL / CUBIERTA", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / RIESGO ESTRUCTURAL / BALCON, CORNISA", cats: ["fire"] },
    { nombre: "SALVAMENTO / ESTRUCTURAL / RIESGO ESTRUCTURAL / OTROS", cats: ["fire"] },
    { nombre: "TECNICO / GAS / FUGA DE GAS / INTERIOR", cats: ["fire"] },
    { nombre: "TECNICO / GAS / FUGA DE GAS / EXTERIOR", cats: ["fire"] },
    { nombre: "TECNICO / GAS / OLOR A GAS / SIN FUGA CONFIRMADA", cats: ["fire"] },
    { nombre: "TECNICO / ELECTRICIDAD / RIESGO ELECTRICO / CABLEADO", cats: ["fire"] },
    { nombre: "TECNICO / ELECTRICIDAD / RIESGO ELECTRICO / CENTRO DE TRANSFORMACION", cats: ["fire"] },
    { nombre: "TECNICO / ELECTRICIDAD / RIESGO ELECTRICO / OTROS", cats: ["fire"] },
    { nombre: "TECNICO / AGUA / INUNDACION-ACHIQUE / VIVIENDA", cats: ["fire"] },
    { nombre: "TECNICO / AGUA / INUNDACION-ACHIQUE / GARAJE", cats: ["fire"] },
    { nombre: "TECNICO / AGUA / INUNDACION-ACHIQUE / LOCAL", cats: ["fire"] },
    { nombre: "TECNICO / AGUA / INUNDACION-ACHIQUE / VIA PUBLICA", cats: ["fire"] },
    { nombre: "TECNICO / MATERIAS PELIGROSAS / FUGA O DERRAME / QUIMICA", cats: ["fire"] },
    { nombre: "TECNICO / MATERIAS PELIGROSAS / FUGA O DERRAME / COMBUSTIBLE", cats: ["fire"] },
    { nombre: "TECNICO / MATERIAS PELIGROSAS / FUGA O DERRAME / OTROS", cats: ["fire"] },
    { nombre: "TECNICO / METEOROLOGICO / CAIDA DE ARBOL O RAMA / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "TECNICO / METEOROLOGICO / OBJETO CON RIESGO DE CAIDA / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "TECNICO / REVISION / REVISION POST-INCENDIO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "TECNICO / REVISION / INSPECCION TECNICA / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "PREVENTIVO / SERVICIO PREVENTIVO / EVENTO PUBLICO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "PREVENTIVO / SERVICIO PREVENTIVO / ACTO INSTITUCIONAL / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "PREVENTIVO / APOYO OPERATIVO / APOYO A SANITARIO / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "PREVENTIVO / APOYO OPERATIVO / APOYO A SEGURIDAD / SIN SUBDETALLE", cats: ["fire"] },
    { nombre: "PREVENTIVO / OTROS SERVICIOS / SIN SUBDETALLE / SIN SUBDETALLE", cats: ["fire"] }
];

const LOGOS_AGENCIAS = {
    "P. NACIONAL": "logo-cnp.png",
    "GUARDIA CIVIL": "logo-gc.png",
    "P. MUNICIPAL MADRID": "logopmm.png",
    "SUMMA 112": "logo-summa.png",
    "SAMUR-PC": "logo-samur.png",
    "BOMBEROS C.M": "logo-bomberos.png",
    "BOMBEROS AYTO": "logo-bomberoayto.png",
    "BOMBEROS AYTO. MADRID": "logo-bomberoayto.png",
    "Madrid 112": "logo112.png"
};

function normalizarAgencia112(agencia) {
    const text = String(agencia || '').trim();
    const upper = text.toUpperCase().replace(/\s+/g, ' ');
    if (upper === 'POLICIA NACIONAL' || upper === 'POLICÍA NACIONAL' || upper === 'CNP') return 'P. NACIONAL';
    if (upper === 'POLICIA MUNICIPAL' || upper === 'POLICÍA MUNICIPAL' || upper === 'PMM') return 'P. MUNICIPAL MADRID';
    if (upper === 'P.LOCAL' || upper === 'P. LOCAL' || upper === 'POLICIA LOCAL' || upper === 'POLICÍA LOCAL') return '';
    if (upper === 'BOMBEROS AYTO.MADRID' || upper === 'BOMBEROS AYTO. MADRID' || upper === 'BOMBEROS AYTO') {
        return 'BOMBEROS AYTO';
    }
    return text;
}
window.normalizarAgencia112 = normalizarAgencia112;

function sigeLogoAgencia(agencia) {
    return LOGOS_AGENCIAS[normalizarAgencia112(agencia)] || "logo112.png";
}

function sigeAgenciaDesdeAutor(autor) {
    const value = String(autor || '').toUpperCase();
    if (value.includes('BOMBEROS AYTO')) return 'BOMBEROS AYTO';
    if (value.includes('BOMBEROS')) return 'BOMBEROS C.M';
    if (value.includes('SUMMA')) return 'SUMMA 112';
    if (value.includes('SAMUR')) return 'SAMUR-PC';
    if (value.includes('GUARDIA CIVIL') || value.includes('SALA 062')) return 'GUARDIA CIVIL';
    if (value.includes('MUNICIPAL') || value.includes('PMM')) return 'P. MUNICIPAL MADRID';
    if (value.includes('NACIONAL') || value.includes('SALA 091')) return 'P. NACIONAL';
    return 'Madrid 112';
}

function sigeEscape(value) {
    return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

window.sigeResolveAlertantAni = function(sourceId, suppliedValue) {
    const supplied = String(suppliedValue === undefined || suppliedValue === null ? '' : suppliedValue).trim();
    if (supplied && !['OCULTO', 'DESCONOCIDO', 'PENDIENTE', 'N/A'].includes(supplied.toUpperCase())) return supplied;
    const source = String(sourceId === undefined || sourceId === null ? '' : sourceId).trim();
    return source && !['N/A', 'APP_CIVIL', 'EMERGENCIA_APP', 'EMERGENCIA APP'].includes(source.toUpperCase())
        ? source
        : '';
};

window.sigeClearExpedientGps = function() {
    window.coordenadasActualesGPS = null;
    window.sigeGpsLlamadaActiva = null;
};

window.sigeBindExpedientGps = function(coords, callId) {
    const x = Number(coords && coords.x);
    const y = Number(coords && coords.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
        window.sigeClearExpedientGps();
        return null;
    }
    const normalized = {
        x,
        y,
        z: Number(coords.z || 0),
        street: coords.street || coords.calle || 'UBICACION GPS',
        src: coords.src || '',
        callId: callId || coords.callId || null,
        origen: coords.origen || 'llamada112'
    };
    window.coordenadasActualesGPS = normalized;
    window.sigeGpsLlamadaActiva = normalized.callId;
    return normalized;
};

function switchSenecaTab(tab) {
    let btnCrear = document.getElementById('btn-seneca-crear');
    let btnBuscar = document.getElementById('btn-seneca-buscar');
    let areaCrear = document.getElementById('seneca-area-crear');
    let areaBuscar = document.getElementById('seneca-area-buscar');
    
    // El perfil SIGE autorizado manda sobre el job del personaje.
    let esOperador = typeof window.sigePuedeOperar === 'function'
        ? window.sigePuedeOperar()
        : (typeof currentJob !== 'undefined' && currentJob === 'operador112');
    
    if (!esOperador) {
        if(btnCrear) btnCrear.style.display = 'none'; // Ocultamos la pestaña permanentemente
        if(tab === 'crear' && !window.modoLecturaActivo) tab = 'buscar'; // Expulsamos si intentan forzarlo
    } else {
        if(btnCrear) btnCrear.style.display = 'block';
    }

    if(tab === 'crear') {
        if(btnCrear) btnCrear.className = "px-6 py-2 bg-white border-r border-slate-400 border-t-2 border-t-blue-600 text-blue-800 transition-colors uppercase";
        if(btnBuscar) btnBuscar.className = "px-6 py-2 bg-slate-200 border-r border-slate-400 hover:bg-slate-100 transition-colors text-slate-600 uppercase";
        if(areaCrear) areaCrear.classList.remove('hidden'); 
        if(areaBuscar) areaBuscar.classList.add('hidden');
        if(areaBuscar) areaBuscar.classList.remove('flex');
    } else {
        if(btnBuscar) btnBuscar.className = "px-6 py-2 bg-white border-r border-slate-400 border-t-2 border-t-blue-600 text-blue-800 transition-colors uppercase";
        if(btnCrear) btnCrear.className = "px-6 py-2 bg-slate-200 border-r border-slate-400 hover:bg-slate-100 transition-colors text-slate-600 uppercase";
        if(areaBuscar) areaBuscar.classList.remove('hidden'); 
        if(areaBuscar) areaBuscar.classList.add('flex');
        if(areaCrear) areaCrear.classList.add('hidden');
        try { fetch(`https://${GetParentResourceName()}/pedirRegistro112`, { method: 'POST', body: JSON.stringify({}) }); } catch(e){}
    }
}

function rellenarTipificaciones(filtro = '') {
    let select = document.getElementById('gest-tipificacion');
    if(!select) return;
    select.innerHTML = '';
    
    let texto = filtro.toLowerCase();
    
    TIPIFICACIONES.forEach(tip => {
        if (tip.nombre.toLowerCase().includes(texto)) {
            let op = document.createElement('option');
            op.value = tip.nombre; op.innerText = tip.nombre;
            if(tip.class) op.className = tip.class;
            if(tip.disabled) op.disabled = true;
            select.appendChild(op);
        }
    });
}

window.filtrarTipificaciones = function(texto) {
    rellenarTipificaciones(texto);
};

function actualizarAgenciasSugeridas() {
    let select = document.getElementById('gest-tipificacion');
    let municipio = document.getElementById('gest-municipio').value;
    let lugar = document.getElementById('gest-lugar').value;
    
    let selName = select.value;
    let tipInfo = TIPIFICACIONES.find(t => t.nombre === selName);
    
    document.querySelectorAll('#gest-agencias input[type="checkbox"]').forEach(chk => chk.checked = false);
    
    if(tipInfo && tipInfo.cats) {
        let agsToCheck = [];
        
        if (tipInfo.cats.includes("police")) {
            if(municipio === "MADRID") { agsToCheck.push("P. NACIONAL", "P. MUNICIPAL MADRID"); }
            if (municipio === "MAJADAHONDA" || municipio === "BOADILLA" || municipio === "BOADILLA DEL MONTE") {
                agsToCheck.push("GUARDIA CIVIL");
            }
        }
        
        if (tipInfo.cats.includes("ambulance")) {
            if(municipio === "MADRID") {
                if(lugar === "VÍA PÚBLICA") agsToCheck.push("SAMUR-PC");
                if(lugar === "DOMICILIO / INTERIOR") agsToCheck.push("SUMMA 112");
            } else {
                agsToCheck.push("SUMMA 112"); 
            }
        }
        
        if (tipInfo.cats.includes("fire")) {
            if(municipio === "MADRID") { agsToCheck.push("BOMBEROS AYTO"); }
            else { agsToCheck.push("BOMBEROS C.M"); }
        }
        
        agsToCheck.forEach(ag => {
            let chk = document.querySelector(`#gest-agencias input[value="${ag}"]`);
            if(chk) chk.checked = true;
        });
    }
}

function iniciarReporteManual() { currentCallSource = null; abrirPanelDespacho(); }
function contestarLlamada(idLlamada, sourceCiudadano) {
    currentCallSource = sourceCiudadano; abrirPanelDespacho();
    document.getElementById('gest-incidente-id').innerText = "CREANDO..."; document.getElementById('gest-incidente-id').className = "text-yellow-600 font-black animate-pulse";
    fetch(`https://${GetParentResourceName()}/contestarLlamada`, { method: 'POST', body: JSON.stringify({ id: idLlamada, citizenSrc: sourceCiudadano }) });
}

function abrirPanelDespacho() {
    document.getElementById('overlay-seneca').classList.add('hidden');
    document.getElementById('panel-seneca').classList.remove('opacity-50', 'pointer-events-none');
    document.getElementById('gest-telf').value = ""; document.getElementById('gest-nombre').value = ""; document.getElementById('gest-calle').value = ""; document.getElementById('gest-acceso').value = ""; document.getElementById('gest-notas-op').value = "";
    document.getElementById('gest-id-origen').value = currentCallSource || "N/A";
    document.getElementById('gest-seguimiento-log').innerHTML = '<div class="text-center italic text-slate-400 mt-4 font-sans">Creando registro interno...</div>';
    switchSenecaTab('crear');
}

function cerrarPanelDespacho() {
    if (currentCallSource) { fetch(`https://${GetParentResourceName()}/colgarLlamada`, { method: 'POST', body: JSON.stringify({ citizenSrc: currentCallSource }) }); currentCallSource = null; }
    document.getElementById('overlay-seneca').classList.remove('hidden'); document.getElementById('panel-seneca').classList.add('opacity-50', 'pointer-events-none');
    resetFormularioSeneca();
}

function rechazarLlamada(idLlamada, sourceCiudadano) {
    let callDiv = document.getElementById('ring-' + idLlamada); if(callDiv) callDiv.remove();
    let incC = document.getElementById('incoming-calls'); if(incC && incC.innerHTML.trim() === '') incC.innerHTML = '<div class="text-center text-slate-400 mt-10 italic font-normal text-xs">Sala de espera vacía...</div>';
    fetch(`https://${GetParentResourceName()}/rechazarLlamada`, { method: 'POST', body: JSON.stringify({ id: idLlamada, citizenSrc: sourceCiudadano }) });
}


// =================================================================
// MOTOR DE ENVÍO A BASE DE DATOS (BLINDADO)
// =================================================================

window.getAgenciasMarcadas = function() {
    let ag = []; 
    document.querySelectorAll('#gest-agencias input[type="checkbox"]:checked').forEach(chk => ag.push(chk.value)); 
    if (ag.length === 0 && window.estadoWizard && window.estadoWizard.agenciasSeleccionadas && window.estadoWizard.agenciasSeleccionadas.length > 0) {
        ag = [...window.estadoWizard.agenciasSeleccionadas];
    }
    return [...new Set(ag.map(normalizarAgencia112).filter(agency => agency && agency !== "Madrid 112"))];
};

window.obtenerRespuestasTriajeSige = function() {
    const wizard = window.estadoWizard || {};
    const category = wizard.categoriaActual || {};
    const questions = Array.isArray(category.preguntas) ? category.preguntas : [];
    const answers = wizard.respuestas || {};
    const numericConfirmations = wizard.confirmacionesNumericas || {};

    return questions
        .filter(question => question.tipo !== 'derivada')
        .filter(question => {
            if (question.tipo === 'sino_numero') {
                const confirmed = numericConfirmations[question.id];
                return typeof confirmed === 'boolean'
                    && (confirmed === false || Number.isFinite(Number(answers[question.id])));
            }
            return typeof answers[question.id] === 'boolean'
                || (typeof answers[question.id] === 'number' && Number.isFinite(answers[question.id]));
        })
        .map(question => {
            const value = answers[question.id];
            const numericConfig = question.numero || {};
            const unit = numericConfig.unidad ? ` ${numericConfig.unidad}` : '';
            if (question.tipo === 'sino_numero') {
                const confirmed = numericConfirmations[question.id] === true;
                return {
                    id: question.id,
                    question: String(question.texto || numericConfig.etiqueta || '').trim(),
                    answer: confirmed ? `SI - ${Number(value)}${unit}` : 'NO'
                };
            }
            return {
                id: question.id,
                question: String(numericConfig.etiqueta || question.texto || '').trim(),
                answer: typeof value === 'boolean' ? (value ? 'SI' : 'NO') : `${value}${unit}`
            };
        })
        .filter(item => item.question);
};

// =================================================================
//  RENDERIZADO DE COMENTARIOS
// =================================================================
window.renderSeguimiento = function(idAviso, containerId) {
    let tbody = document.getElementById(containerId);
    if (!tbody) return;
    
    // Limpiamos la tabla
    tbody.innerHTML = ''; 
    
    // Buscamos el aviso actualizado
    let aviso = null;
    if (typeof window.registro112Local !== 'undefined') aviso = window.registro112Local.find(a => String(a.id) === String(idAviso));
    if (!aviso && typeof window.avisosTASLocal !== 'undefined') aviso = window.avisosTASLocal.find(a => String(a.id) === String(idAviso));
    
    if (!aviso) return;

    // Extraemos los estados y comentarios
    let nData = { states: {} };
    try { 
        let p = JSON.parse(aviso.notas || aviso.seguimiento); 
        if(p && p.states) nData.states = p.states; 
    } catch(e) {}

    let hayComentarios = false;

    // Extraemos la lista de agencias de forma segura (por si la BD nos la mandó como texto)
    let listaAgencias = [];
    if (Array.isArray(aviso.agencias)) {
        listaAgencias = aviso.agencias;
    } else if (typeof aviso.agencias === 'string') {
        try { listaAgencias = JSON.parse(aviso.agencias); } catch(e) {}
    }

    if (listaAgencias.length > 0) {
        listaAgencias.forEach(ag => {
            let st = nData.states[ag];
            
            // EL FILTRO: Solo dibuja la fila si el policía ha escrito algo distinto a "VIA SENECA"
            if (st && st.comentario && st.comentario !== 'VIA SENECA' && st.comentario.trim() !== '') {
                hayComentarios = true;
                
                // Colorcitos dinámicos para los nombres
                let colorAg = "text-blue-800";
                if(ag.includes("BOMBEROS")) colorAg = "text-red-700";
                if(ag.includes("SUMMA") || ag.includes("SAMUR")) colorAg = "text-orange-600";
                if(ag.includes("GUARDIA") || ag.includes("LOCAL") || ag.includes("MUNICIPAL") || ag.includes("NACIONAL")) colorAg = "text-green-700";

                let html = `
                <tr class="border-b border-slate-200 hover:bg-slate-50 h-8 transition-colors">
                    <td class="p-1.5 text-center font-black text-[10px] uppercase ${colorAg}">${ag}</td>
                    <td class="p-1.5 text-center font-mono text-slate-600 text-[10px]">${window.sigeHHMMSS(st.cambio)}</td>
                    <td class="p-1.5 text-center font-bold text-slate-700 text-[9px] uppercase">${st.operador || 'SISTEMA'}</td>
                    <td class="p-1.5 text-left pl-3 font-bold text-slate-800 text-[10px] uppercase"><span class="bg-gray-200 px-1.5 py-0.5 rounded text-[8px] mr-2 text-gray-600 border border-gray-300 shadow-sm">${st.estado}</span> ${st.comentario}</td>
                    <td class="p-1.5 text-center font-mono font-bold text-slate-500 text-[9px]">${aviso.id}</td>
                    <td class="p-1.5 text-center font-bold text-slate-700 text-[8px] uppercase truncate max-w-[80px]">${(aviso.tipo || 'AVISO').split('/')[0]}</td>
                </tr>`;
                tbody.insertAdjacentHTML('beforeend', html);
            }
        });
    }

    // Si todavía nadie ha escrito "AAAA", mostramos el mensaje de espera
    if (!hayComentarios) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center italic text-slate-400 p-4 text-[10px]">Esperando reportes de las unidades desde el TAS...</td></tr>';
    }
};


// =================================================================
// RECOPILACIÓN DE DATOS 
// =================================================================
window.recopilarDatosFicha = function() {
    let d = new Date(), t = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', second:'2-digit', timeZone: 'Europe/Madrid'}), f = d.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });
    
    const leerCajaSegura = (id) => {
        let el = document.getElementById(id);
        return el ? el.value.trim() : "";
    };

    let mun = leerCajaSegura('gest-municipio') || "MADRID";
    let entornoValor = leerCajaSegura('wizard-entorno') || "VIA PUBLICA";
    let placeType = entornoValor;
    let streetType = leerCajaSegura('gest-street-type');
    let cal = leerCajaSegura('gest-calle') || "SIN UBICACIÓN";
    if (/^SIN UBICACI/i.test(cal) && window.coordenadasActualesGPS && Number.isFinite(Number(window.coordenadasActualesGPS.x)) && Number.isFinite(Number(window.coordenadasActualesGPS.y))) {
        cal = "UBICACION GPS";
    }
    let numberType = leerCajaSegura('gest-number-type') || "NUM.";
    let num = leerCajaSegura('gest-numero');
    let block = leerCajaSegura('gest-block');
    let stair = leerCajaSegura('gest-stair');
    let floor = leerCajaSegura('gest-floor');
    let door = leerCajaSegura('gest-door');
    const accessParts = [];
    if (block) accessParts.push(`BLQ. ${block}`);
    if (stair) accessParts.push(`ESCAL. ${stair}`);
    if (floor) accessParts.push(`PISO ${floor}`);
    if (door) accessParts.push(`PUERTA ${door}`);
    let acc = accessParts.join(' ') || leerCajaSegura('gest-acceso');
    let telf = leerCajaSegura('gest-telf');
    let nombre = leerCajaSegura('gest-nombre');
    let origenId = leerCajaSegura('gest-id-origen') || "N/A";
    telf = window.sigeResolveAlertantAni(origenId, telf);

    let ubi = [streetType, cal].filter(Boolean).join(' ');
    if(num !== "") ubi += `, ${numberType} ${num}`;
    if(mun !== "") ubi += ` (${mun})`; 
    if(acc !== "") ubi += ` [Acceso: ${acc}]`;

    let nOp = leerCajaSegura('gest-notas-op');
    if (nOp === "") nOp = leerCajaSegura('gest-input-comentario');

    let ags = typeof window.getAgenciasMarcadas === 'function' ? window.getAgenciasMarcadas() : [];
    let opName = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "OPERADOR 112";
    let operatorTip = String((window.sigeSession && window.sigeSession.plate) || '').replace(/\D/g, '').slice(0, 8);

    let idL = document.getElementById('gest-incidente-id');
    let cId = idL ? idL.innerText : "";
    if (!cId || cId === "CREANDO..." || cId === "---") { 
        cId = typeof window.generarIdSige === 'function' ? window.generarIdSige() : ("EXP-" + Math.floor(Math.random() * 900000 + 100000));
        if (idL) idL.innerText = cId; 
    }

    let avisoViejo = null;
    if (window.registro112Local) avisoViejo = window.registro112Local.find(x => String(x.id) === String(cId));
    if (!avisoViejo && window.avisosTASLocal) avisoViejo = window.avisosTASLocal.find(x => String(x.id) === String(cId));

    let oldStates = {};
    let oldLog = [];
    let oldComentarios = "";
    let oldFechaCreacion = "";
    let oldTracking = {};
    if (avisoViejo) {
        try { 
            let p = JSON.parse(avisoViejo.notas || avisoViejo.seguimiento); 
            if (p && typeof p === 'object') oldTracking = { ...p };
            if (p && p.states) oldStates = p.states; 
            if (p && Array.isArray(p.log)) oldLog = p.log.slice();
            if (p && p.comentarios_op) oldComentarios = p.comentarios_op;
            if (p) oldFechaCreacion = p.fecha_creacion || p.createdAt || '';
        } catch(e){}
        if (!oldFechaCreacion) oldFechaCreacion = avisoViejo.created_at || avisoViejo.fecha || '';
    }

    let st = {}; 
    ags.forEach(a => { 
        if (oldStates[a]) {
            st[a] = oldStates[a]; 
        } else {
            st[a] = {
                estado: 'Propuesta',
                comentario: 'AGENCIA PROPUESTA POR LA TIPIFICACION',
                cambio: t,
                operador: opName
            }; 
        }
    });
    
    const triageAnswers = typeof window.obtenerRespuestasTriajeSige === 'function'
        ? window.obtenerRespuestasTriajeSige()
        : [];
    const hasCurrentTriage = triageAnswers.length > 0
        || !!(window.estadoWizard && window.estadoWizard.requiereAfectados && Number(window.estadoWizard.numeroAfectados) > 0);
    let lg = hasCurrentTriage
        ? oldLog.filter(entry => !(entry && (entry.generatedBy === 'sige-triage' || entry.generatedBy === 'sige-attached-call')))
        : oldLog.slice();
    if (lg.length === 0 && window.tipificacionActual && window.tipificacionActual !== "PULSE PARA TIPIFICAR") {
        lg.push({
            time: t,
            author: opName,
            agency: typeof window.sigeAgenciaOperativaActual === 'function'
                ? window.sigeAgenciaOperativaActual()
                : "Madrid 112",
            type: "tipificacion",
            text: `Tipificacion: ${window.tipificacionActual}`
        });
    }

    if (hasCurrentTriage) {
        const attachedCallParts = triageAnswers.map((item, index) => (
            `${index + 1}. ${item.question} Respuesta: ${item.answer}`
        ));
        if (window.estadoWizard && window.estadoWizard.requiereAfectados && Number(window.estadoWizard.numeroAfectados) > 0) {
            attachedCallParts.push(`Numero de personas afectadas: ${Number(window.estadoWizard.numeroAfectados)}`);
        }
        lg.push({
            clientId: `sige-attached-call-${String(cId || '').replace(/[^a-zA-Z0-9_-]/g, '')}`,
            generatedBy: 'sige-attached-call',
            questions: triageAnswers.map(item => ({
                id: item.id,
                question: item.question,
                answer: item.answer
            })),
            affectedCount: window.estadoWizard && window.estadoWizard.requiereAfectados
                ? Number(window.estadoWizard.numeroAfectados) || 0
                : null,
            time: t,
            author: opName,
            agency: typeof window.sigeAgenciaOperativaActual === 'function'
                ? window.sigeAgenciaOperativaActual()
                : "Madrid 112",
            type: "general",
            text: `Se adjunta llamada. ${attachedCallParts.join(' | ')}`
        });
    }
    //  AQUÍ ESTÁ EL CABLE CONECTADO (vinculados)
    let nObj = {
        ...oldTracking,
        log: lg, 
        states: st, 
        municipio: mun, 
        entorno: entornoValor,
        tipo_lugar: placeType,
        sitrem_place_type: placeType,
        sitrem_operator_tip: operatorTip,
        sitrem_street_type: streetType,
        sitrem_street_name: cal === "SIN UBICACIÓN" ? "" : cal,
        sitrem_number_type: numberType,
        sitrem_street_number: num,
        sitrem_block: block,
        sitrem_stair: stair,
        sitrem_floor: floor,
        sitrem_door: door,
        acceso: acc,
        prioridad: window.sigeNormalizarPrioridad(window.prioridadActual || "1"), 
        hora: `${f} ${t}`, 
        fecha: f, 
        fecha_creacion: oldFechaCreacion || window.sigeNowDateTime(),
        fecha_cambio: window.sigeNowDateTime(),
        telefono: telf, 
        nombre: nombre, 
        comentarios_op: oldComentarios || nOp,
        origen_id: origenId,
        numero_afectados: window.estadoWizard && window.estadoWizard.numeroAfectados
            ? Number(window.estadoWizard.numeroAfectados)
            : 0,
        requiere_numero_afectados: !!(window.estadoWizard && window.estadoWizard.requiereAfectados),
        respuestas_triaje: window.estadoWizard && window.estadoWizard.respuestas
            ? { ...window.estadoWizard.respuestas }
            : {},
        confirmaciones_numericas: window.estadoWizard && window.estadoWizard.confirmacionesNumericas
            ? { ...window.estadoWizard.confirmacionesNumericas }
            : {},
        vinculados: window.incidentesVinculados || [],
        fecha_asociacion: window.sigeAssociationDate || '',
        sige_call_id: window.sigeGpsLlamadaActiva || oldTracking.sige_call_id || '',
        tipificacion_final: {
            titulo: window.tipificacionActual || '',
            prioridad: window.sigeNormalizarPrioridad(window.prioridadActual || '1'),
            instrucciones: (document.getElementById('wizard-instructions-text') || {}).innerHTML || '',
            respuestas: window.estadoWizard && window.estadoWizard.respuestas
                ? { ...window.estadoWizard.respuestas }
                : {},
            confirmacionesNumericas: window.estadoWizard && window.estadoWizard.confirmacionesNumericas
                ? { ...window.estadoWizard.confirmacionesNumericas }
                : {},
            agencias: window.estadoWizard && Array.isArray(window.estadoWizard.agenciasSeleccionadas)
                ? window.estadoWizard.agenciasSeleccionadas.slice()
                : []
        }
    };

    if (window.coordenadasActualesGPS && Number.isFinite(Number(window.coordenadasActualesGPS.x)) && Number.isFinite(Number(window.coordenadasActualesGPS.y))) {
        nObj.sige_pos = {
            x: Number(window.coordenadasActualesGPS.x),
            y: Number(window.coordenadasActualesGPS.y),
            z: Number(window.coordenadasActualesGPS.z || 0),
            street: window.coordenadasActualesGPS.street || cal || 'UBICACION SIGE',
            origen: 'sige'
        };
        nObj.gemma_pos = nObj.sige_pos;
        nObj.gps = nObj.sige_pos;
        nObj.gps_pos = nObj.sige_pos;
        nObj.coords = nObj.sige_pos;
        nObj.coordenadas = nObj.sige_pos;
    }

    return { 
        id: cId, 
        tipo: window.tipificacionActual || 'NO TIPIFICADO', 
        agencias: ags, 
        telefono_alertante: telf,
        nombre_alertante: nombre || 'ANÓNIMO', 
        ubicacion: ubi, 
        acceso: acc, 
        seguimiento: JSON.stringify(nObj), 
        hora: `${f} ${t}`, 
        operador: opName, 
        estado: "" 
    };
};






// =================================================================
//  MOTOR DE ENVÍO Y ACTUALIZACIÓN (BITÁCORA LIMPIA EXCLUSIVA TAS)
// =================================================================

window.enviarFichaOficial = window.enviarFichaTAS = function() {
    const data = window.recopilarDatosFicha();
    
    if (window.avisoEnEdicionId) data.id = window.avisoEnEdicionId;
    data.id = String(data.id).trim();

    if(!window.tipificacionActual || window.tipificacionActual === "PULSE PARA TIPIFICAR") { 
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Falta tipificar la ficha antes de emitir.", "error");
        return; 
    }

    if (typeof window.validarAfectadosWizard === 'function' && !window.validarAfectadosWizard(true)) return;
    
    if(data.agencias.length === 0) { 
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Selecciona al menos una agencia.", "error");
        return; 
    }

    let agenciasOperativas = data.agencias.filter(ag => ag !== "Madrid 112");
    if (agenciasOperativas.length === 0) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Selecciona una agencia operativa para enviar al TAS.", "error");
        return;
    }

    if (!window.registro112Local) window.registro112Local = [];
    if (!window.avisosTASLocal) window.avisosTASLocal = [];
    const indexSeneca = window.registro112Local.findIndex(x => String(x.id).trim() === data.id);
    const indexTas = window.avisosTASLocal.findIndex(x => String(x.id).trim() === data.id);
    const esActualizacion = window.avisoEnEdicionId != null || indexSeneca !== -1 || indexTas !== -1;

    let emissionNotes = {};
    try { emissionNotes = JSON.parse(data.seguimiento || '{}'); } catch (error) {}
    emissionNotes.sige_status = 'TAS';
    emissionNotes.borrador = false;
    emissionNotes.mantenido_sige = false;
    emissionNotes.tas_hidden = false;
    emissionNotes.estado_global = 'Activo';
    emissionNotes.fecha_cambio = window.sigeNowDateTime();
    emissionNotes.states = emissionNotes.states && typeof emissionNotes.states === 'object' ? emissionNotes.states : {};
    emissionNotes.tas_states = emissionNotes.tas_states && typeof emissionNotes.tas_states === 'object' ? emissionNotes.tas_states : {};
    if (!esActualizacion) data.agencias.forEach(agency => {
        const previous = emissionNotes.states[agency];
        const previousState = String(previous && previous.estado || '').trim().toUpperCase();
        const shouldResolveProposal = !previousState
            || previousState === 'PROPUESTA'
            || previousState === 'ASIGNADO'
            || previousState === 'NO ENVIO RECURSO'
            || previousState === 'NO ACEPTADO';
        if (!shouldResolveProposal) return;
        const available = typeof window.tasAgencyHasActiveResource === 'function'
            ? window.tasAgencyHasActiveResource(agency)
            : false;
        const resolved = {
            agencia: agency,
            estado: available ? 'Asignado' : 'No envio recurso',
            comentario: available ? 'VIA SENECA' : 'SIN PERSONAL OPERATIVO EN LA CATEGORIA',
            cambio: window.sigeNowTime ? window.sigeNowTime() : new Date().toLocaleTimeString('es-ES'),
            operador: data.operador || 'OPERADOR 112'
        };
        emissionNotes.states[agency] = resolved;
        emissionNotes.tas_states[agency] = { ...resolved };
    });
    delete emissionNotes.archivado_sige;
    data.seguimiento = JSON.stringify(emissionNotes);

    let dataToLua = {
        id: data.id,
        tipo: data.tipo,
        ubicacion: data.ubicacion,
        agencias: data.agencias,
        prioridad: window.sigeNormalizarPrioridad(window.prioridadActual || data.prioridad || '1'),
        telefono_alertante: data.telefono_alertante,
        nombre_alertante: data.nombre_alertante,
        acceso: data.acceso,
        hora: data.hora,
        operador: data.operador,
        estado: data.estado,
        notas: data.seguimiento, // Texto puro 
        seguimiento: JSON.parse(data.seguimiento), // Objeto
        silentUpdate: esActualizacion
    };

    let rN = typeof GetParentResourceName !== 'undefined' ? GetParentResourceName() : 'mdt_madrid';

    let dataLocal = Object.assign({}, data, { notas: data.seguimiento, prioridad: dataToLua.prioridad });

    if (esActualizacion) {
        if (indexSeneca !== -1) window.registro112Local[indexSeneca] = dataLocal;
        else window.registro112Local.unshift(dataLocal);

        if (indexTas !== -1) window.avisosTASLocal[indexTas] = dataLocal;
        else window.avisosTASLocal.unshift(dataLocal);
        
        fetch(`https://${rN}/actualizarRegistro112`, { method: 'POST', body: JSON.stringify(dataToLua) }).catch(e=>{});
    } else {
        window.registro112Local.unshift(dataLocal);
        window.avisosTASLocal.unshift(dataLocal);
        
        fetch(`https://${rN}/emitirAvisoTAS`, { method: 'POST', body: JSON.stringify(dataToLua) }).catch(e=>{});
    }

    if (typeof window.renderizarListaTAS === 'function') {
        let arrayUnico = [];
        let mapaIDs = new Map();
        for (let item of window.avisosTASLocal) {
            let idLimpio = String(item.id).trim();
            if (!mapaIDs.has(idLimpio)) {
                mapaIDs.set(idLimpio, true);
                arrayUnico.push(item);
            }
        }
        window.avisosTASLocal = arrayUnico;
    }

    //  ADIÓS AL PARPADEO VISUAL: Sincronizamos los renderizados para que no choquen
    let idAbierto = typeof window.tasAbiertoId !== 'undefined' ? String(window.tasAbiertoId).trim() : null;
    let idActualizado = String(data.id).trim();

    if (idAbierto === idActualizado) {
        window.tasAbiertoId = null; 
        setTimeout(() => {
            if (typeof window.abrirAvisoTAS === 'function') window.abrirAvisoTAS(data.id);
        }, 30); // Tiempo súper reducido para que el ojo humano no vea el salto
    } else {
        if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS(); 
    }

    window.avisoEnEdicionId = data.id;
    window.avisoEnEdicionDesdeBD = true;
    window.sigeRenderExpedientMeta(dataLocal, emissionNotes);

    // Actualizamos las tablas superiores al instante
    if(typeof window.renderEstadosSeneca === 'function') window.renderEstadosSeneca(data.id); 
    if(typeof window.renderSeguimiento === 'function') window.renderSeguimiento(data.id, 'gest-seguimiento-log');

    if(typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
    
    let btnSubmit = document.getElementById('btn-gest-enviar') || document.querySelector('button[onclick*="enviarFicha"]');
    if(btnSubmit) {
        btnSubmit.innerHTML = `<i class="fa-solid fa-arrows-rotate mr-2"></i> ACTUALIZAR FICHA`;
        btnSubmit.classList.remove('bg-blue-700', 'hover:bg-blue-600', 'bg-green-600');
        btnSubmit.classList.add('bg-orange-500', 'hover:bg-orange-600', 'text-white');
    }

    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion(esActualizacion ? "Ficha actualizada en el TAS." : "Aviso emitido con éxito.", "exito");
    }
};

// 🚨 CONECTORES VITALES PARA EL HTML 🚨
window.enviarFichaTAS = window.enviarFichaOficial;
function enviarFichaTAS() { window.enviarFichaOficial(); }




window.sigeCloseFinalizeDialog = function() {
    const modal = document.getElementById('sige-finalize-modal');
    if (modal) modal.remove();
};

window.sigeOpenFinalizeDialog = function(incidentId) {
    window.sigeCloseFinalizeDialog();
    document.body.insertAdjacentHTML('beforeend', `
        <div id="sige-finalize-modal" class="sige-dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="sige-finalize-title">
            <section class="sige-dialog-window sige-finalize-dialog">
                <header class="sige-dialog-titlebar">
                    <strong id="sige-finalize-title">Finalizar expediente</strong>
                    <button type="button" onclick="window.sigeCloseFinalizeDialog()" aria-label="Cerrar">&times;</button>
                </header>
                <div class="sige-dialog-content">
                    <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                    <div>
                        <strong>&iquest;Desea finalizar el expediente?</strong>
                        <p>El expediente ${sigeEscape(incidentId || 'actual')} pasar&aacute; al listado de finalizados.</p>
                    </div>
                </div>
                <footer class="sige-dialog-actions">
                    <button type="button" onclick="window.sigeCloseFinalizeDialog()">No, cancelar</button>
                    <button type="button" class="primary" onclick="window.sigeCloseFinalizeDialog(); window.sigePersistRecord('FINALIZADO', true)">S&iacute;, finalizar</button>
                </footer>
            </section>
        </div>`);
    const confirmButton = document.querySelector('#sige-finalize-modal .primary');
    if (confirmButton) requestAnimationFrame(() => confirmButton.focus());
};

window.sigePersistRecord = function(status, finalizationConfirmed = false) {
    const data = window.recopilarDatosFicha();
    let normalizedStatus = String(status || 'SIGE').toUpperCase();
    if (normalizedStatus === 'BORRADOR') normalizedStatus = 'SIGE';
    if (!['ACTIVO', 'SIGE', 'TAS', 'FINALIZADO'].includes(normalizedStatus)) normalizedStatus = 'SIGE';
    if (!data || !data.id || data.id === '---' || data.id === 'RESERVANDO...') {
        if (window.mostrarNotificacion) window.mostrarNotificacion('Espera a que SIGE reserve el numero de expediente.', 'error');
        return;
    }
    if (normalizedStatus === 'FINALIZADO' && (!window.tipificacionActual || window.tipificacionActual === 'PULSE PARA TIPIFICAR')) {
        if (window.mostrarNotificacion) window.mostrarNotificacion('Debes tipificar el expediente antes de archivarlo.', 'error');
        return;
    }
    if (normalizedStatus === 'FINALIZADO' && typeof window.validarAfectadosWizard === 'function' && !window.validarAfectadosWizard(true)) return;
    if (normalizedStatus === 'FINALIZADO' && !finalizationConfirmed) {
        window.sigeOpenFinalizeDialog(data.id);
        return;
    }

    let notes = {};
    try { notes = JSON.parse(data.seguimiento || '{}'); } catch (error) {}
    notes.sige_status = normalizedStatus;
    notes.borrador = normalizedStatus === 'SIGE';
    notes.mantenido_sige = normalizedStatus === 'SIGE';
    notes.tas_hidden = normalizedStatus !== 'TAS';
    notes.estado_global = normalizedStatus === 'FINALIZADO'
        ? 'Finalizado'
        : ((normalizedStatus === 'ACTIVO' || normalizedStatus === 'TAS') ? 'Activo' : 'Mantenido en SIGE');
    notes.fecha_cambio = window.sigeNowDateTime();
    if (normalizedStatus === 'FINALIZADO') notes.archivado_sige = true;
    else delete notes.archivado_sige;

    const payload = {
        ...data,
        prioridad: window.sigeNormalizarPrioridad(window.prioridadActual || notes.prioridad || '1'),
        requestedStatus: normalizedStatus,
        notas: JSON.stringify(notes),
        seguimiento: notes
    };
    const endpoint = normalizedStatus === 'FINALIZADO' ? 'sigeArchiveIncident' : 'sigeSaveDraft';
    fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    }).catch(() => null);

    const localRecord = { ...payload, notas: payload.notas, agencia: JSON.stringify(data.agencias || []) };
    const index = window.registro112Local.findIndex(item => String(item.id) === String(data.id));
    if (index === -1) window.registro112Local.unshift(localRecord);
    else window.registro112Local[index] = localRecord;
    if ((normalizedStatus === 'SIGE' || normalizedStatus === 'ACTIVO') && Array.isArray(window.avisosTASLocal)) {
        for (let i = window.avisosTASLocal.length - 1; i >= 0; i--) {
            if (String(window.avisosTASLocal[i].id) === String(data.id)) window.avisosTASLocal.splice(i, 1);
        }
        if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();
    }
    window.avisoEnEdicionId = data.id;
    window.avisoEnEdicionDesdeBD = true;
    window.sigeDraftToken = null;
    window.sigeReservedId = data.id;

    if (typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
    window.sigeRenderExpedientMeta(localRecord, notes);
    if (window.mostrarNotificacion) {
        const message = normalizedStatus === 'FINALIZADO'
            ? 'Expediente archivado.'
            : (normalizedStatus === 'TAS'
                ? 'Expediente enviado al TAS.'
                : (normalizedStatus === 'ACTIVO' ? 'Expediente activo en SIGE.' : 'Expediente mantenido en SIGE. No se ha enviado al TAS.'));
        window.mostrarNotificacion(message, 'exito');
    }
    if (normalizedStatus === 'FINALIZADO' && typeof window.cerrarExpedienteSige === 'function') {
        window.cerrarExpedienteSige();
    }
};

window.guardarBorradorSige = function() {
    window.sigePersistRecord('SIGE');
};

window.mantenerExpedienteSige = function() {
    window.sigePersistRecord('SIGE');
};

window.guardarFichaSilenciosa = function() {
    window.sigePersistRecord('FINALIZADO');
};

window.sigeChangeExpedientStatus = function(nextStatus) {
    const select = window.sigeEnsureExpedientStatus();
    const requested = String(nextStatus || '').toUpperCase();
    const previous = String((select && select.dataset.status) || 'ACTIVO').toUpperCase();
    if (select) select.value = previous;
    if (!['ACTIVO', 'SIGE', 'TAS', 'FINALIZADO'].includes(requested) || requested === previous) return;
    if (window.sigePuedeOperar && !window.sigePuedeOperar()) return;

    if (requested === 'TAS') {
        window.enviarFichaOficial();
        return;
    }
    window.sigePersistRecord(requested);
};

// =================================================================
//  APERTURA Y EDICIÓN DE AVISOS (CON RECUPERACIÓN DE VINCULADOS)
// =================================================================
window.abrirEdicionAviso = function(id, esDeBaseDeDatos) {
    if (window.sigeDraftToken) {
        fetch(`https://${GetParentResourceName()}/liberarExpedienteSige`, {
            method: 'POST',
            body: JSON.stringify({ token: window.sigeDraftToken })
        }).catch(() => {});
    }
    window.sigeDraftToken = null;
    window.sigeReservedId = null;

    let aviso = null;
    if (esDeBaseDeDatos && typeof registro112Local !== 'undefined') aviso = registro112Local.find(a => String(a.id) === String(id));
    else if (typeof avisosTASLocal !== 'undefined') aviso = avisosTASLocal.find(a => String(a.id) === String(id));
    
    if(!aviso) return;
    
    window.avisoEnEdicionId = id;
    window.avisoEnEdicionDesdeBD = esDeBaseDeDatos; 

    window.modoLecturaActivo = true; 
    if (typeof switchSenecaTab === 'function') switchSenecaTab('crear');
    
    let nData = { log: [], states: {}, municipio: "MADRID", comentarios_op: "", vinculados: [] };
    try {
        let crudo = aviso.notas || aviso.seguimiento;
        if (crudo) {
            if(typeof crudo === 'string') nData = JSON.parse(crudo);
            else if(typeof crudo === 'object') nData = crudo;
        }
    } catch(e){}

    const storedCoordinates = [
        nData.sige_pos,
        nData.gemma_pos,
        nData.gps_pos,
        nData.gps,
        nData.coords,
        nData.coordenadas
    ].find(coords => coords && Number.isFinite(Number(coords.x)) && Number.isFinite(Number(coords.y)));
    if (storedCoordinates) {
        window.sigeGpsLlamadaActiva = null;
        window.coordenadasActualesGPS = {
            ...storedCoordinates,
            x: Number(storedCoordinates.x),
            y: Number(storedCoordinates.y),
            z: Number(storedCoordinates.z || 0),
            street: storedCoordinates.street || aviso.ubicacion || 'UBICACION DEL EXPEDIENTE',
            src: storedCoordinates.src || nData.origen_id || '',
            origen: storedCoordinates.origen || 'expediente-sige'
        };
    } else {
        window.sigeClearExpedientGps();
    }

    //  RECUPERAMOS LOS VINCULADOS Y LOS DIBUJAMOS AL INSTANTE
    window.incidentesVinculados = Array.isArray(nData.vinculados) ? nData.vinculados.slice(0, 1) : [];
    window.sigeAssociationDate = nData.fecha_asociacion || '';
    if (typeof window.renderizarVinculados === 'function') window.renderizarVinculados();

    // 1. RESTAURAR NOTAS DEL OPERADOR
    let cajaNotas = document.getElementById('gest-input-comentario') || document.getElementById('gest-notas-op');
    if (cajaNotas) cajaNotas.value = "";

    // 2. RESTAURAR ALERTANTE
    let telf = window.sigeResolveAlertantAni(
        nData.origen_id,
        aviso.telefono_alertante || nData.telefono || ""
    );

    let nombre = aviso.nombre_alertante || nData.nombre || "";
    let nombreLimpio = nombre.toUpperCase().trim();
    if (nombreLimpio === "ANÓNIMO" || nombreLimpio === "ANONIMO") nombre = "";

    if(document.getElementById('gest-telf')) document.getElementById('gest-telf').value = telf;
    if(document.getElementById('gest-nombre')) document.getElementById('gest-nombre').value = nombre;
    if(document.getElementById('gest-id-origen')) document.getElementById('gest-id-origen').value = nData.origen_id || '';

    // 3. RESTAURAR UBICACIÓN
    if(document.getElementById('gest-municipio')) document.getElementById('gest-municipio').value = nData.municipio || "MADRID";

    let ubiCompleta = aviso.ubicacion || "";
    let calleLimpia = String(nData.sitrem_street_name || "").trim();
    let tipoViaLimpio = String(nData.sitrem_street_type || "").trim().toUpperCase();
    let tipoNumeroLimpio = String(nData.sitrem_number_type || "NUM.").trim().toUpperCase();
    let numLimpio = String(nData.sitrem_street_number || "").trim();

    if (!calleLimpia) {
        calleLimpia = ubiCompleta.split(" (")[0].split(" [")[0];
        const numberMatch = calleLimpia.match(/,\s*(NUM\.?|KM|NUM:)\s*([^,\[(]+)/i);
        if (numberMatch) {
            tipoNumeroLimpio = String(numberMatch[1] || "NUM.").toUpperCase().replace("NUM:", "NUM.");
            numLimpio = String(numberMatch[2] || "").trim();
            calleLimpia = calleLimpia.slice(0, numberMatch.index).trim();
        }
        const streetMatch = calleLimpia.match(/^(ACCESO|AVENIDA|CALLE|CAÑADA|CAMINO|CARRETERA|PASEO|PLAZA|RONDA|TERMINAL|TRAVESIA)\s+/i);
        if (streetMatch) {
            tipoViaLimpio = streetMatch[1].toUpperCase();
            calleLimpia = calleLimpia.slice(streetMatch[0].length).trim();
        }
    }

    let accesoLimpio = aviso.acceso || nData.acceso || "";
    if (!accesoLimpio && ubiCompleta.includes("[Acceso: ")) {
        accesoLimpio = ubiCompleta.split("[Acceso: ")[1].split("]")[0];
    }

    const normalizePlaceValue = value => String(value || "").normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
    const entornoLimpio = normalizePlaceValue(nData.entorno || nData.sitrem_place_type || nData.tipo_lugar || "");
    const setLocationValue = (id, value) => {
        const field = document.getElementById(id);
        if (field) field.value = value || "";
    };

    setLocationValue('gest-calle', calleLimpia !== "SIN UBICACIÓN" ? calleLimpia : "");
    setLocationValue('gest-street-type', tipoViaLimpio);
    setLocationValue('gest-number-type', tipoNumeroLimpio || 'NUM.');
    setLocationValue('gest-numero', numLimpio);
    setLocationValue('gest-block', nData.sitrem_block);
    setLocationValue('gest-stair', nData.sitrem_stair);
    setLocationValue('gest-floor', nData.sitrem_floor);
    setLocationValue('gest-door', nData.sitrem_door);
    setLocationValue('gest-acceso', accesoLimpio);
    setLocationValue('wizard-entorno', entornoLimpio);

    // 4. RESTAURAR TIPIFICACIÓN
    if (window.estadoWizard) {
        const storedAffected = Math.floor(Number(nData.numero_afectados || 0));
        window.estadoWizard.numeroAfectados = storedAffected > 0 ? storedAffected : '';
        window.estadoWizard.requiereAfectados = nData.requiere_numero_afectados === true || storedAffected > 0;
        const affectedPanel = document.getElementById('wizard-affected-panel');
        const affectedInput = document.getElementById('wizard-affected-count');
        if (affectedPanel) affectedPanel.classList.toggle('hidden', !window.estadoWizard.requiereAfectados);
        if (affectedInput) {
            affectedInput.required = window.estadoWizard.requiereAfectados;
            affectedInput.value = window.estadoWizard.numeroAfectados || '';
        }
    }

    let tipoGuardado = aviso.tipo || "PULSE PARA TIPIFICAR";
    if (tipoGuardado === "NO TIPIFICADO") tipoGuardado = "PULSE PARA TIPIFICAR";
    
    window.tipificacionActual = tipoGuardado;
    window.tituloBaseWizard = tipoGuardado;

    const tipificacionFinal = nData.tipificacion_final && typeof nData.tipificacion_final === 'object'
        ? nData.tipificacion_final
        : {};
    if (window.estadoWizard) {
        const storedAnswers = nData.respuestas_triaje || tipificacionFinal.respuestas;
        window.estadoWizard.respuestas = storedAnswers && typeof storedAnswers === 'object'
            ? { ...storedAnswers }
            : {};
        const storedNumericConfirmations = nData.confirmaciones_numericas || tipificacionFinal.confirmacionesNumericas;
        window.estadoWizard.confirmacionesNumericas = storedNumericConfirmations && typeof storedNumericConfirmations === 'object'
            ? { ...storedNumericConfirmations }
            : Object.fromEntries(Object.entries(window.estadoWizard.respuestas)
                .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
                .map(([id, value]) => [id, value > 0]));
    }
    const prioridadGuardada = window.sigeNormalizarPrioridad(
        aviso.prioridad || nData.prioridad || tipificacionFinal.prioridad || '1'
    );
    window.sigeSeleccionarPrioridad(prioridadGuardada);

    if (window.estadoWizard) {
        let agenciasGuardadas = tipificacionFinal.agencias || aviso.agencias || aviso.agencia || [];
        if (typeof agenciasGuardadas === 'string') {
            try { agenciasGuardadas = JSON.parse(agenciasGuardadas); } catch (error) { agenciasGuardadas = []; }
        }
        window.estadoWizard.agenciasSeleccionadas = Array.isArray(agenciasGuardadas)
            ? agenciasGuardadas.filter(agencia => String(agencia || '').toUpperCase() !== 'MADRID 112')
            : [];
        window.estadoWizard.resultadoActual = {
            subcategoria: tipoGuardado,
            prioridad: prioridadGuardada,
            agencias: window.estadoWizard.agenciasSeleccionadas.slice()
        };
    }
    
    let tit1 = document.getElementById('tip-header-title');
    if (tit1) tit1.innerHTML = tipoGuardado;
    
    let tit2 = document.getElementById('wizard-header-title');
    if (tit2) tit2.innerHTML = tipoGuardado;

    if (tipoGuardado !== 'PULSE PARA TIPIFICAR') {
        const instrucciones = document.getElementById('wizard-instructions-text');
        if (instrucciones) {
            instrucciones.innerHTML = tipificacionFinal.instrucciones || '<span class="font-black">TIPIFICACION REGISTRADA:</span> Expediente ya tipificado.';
        }
        ['wizard-paso-1', 'wizard-fase-1', 'wizard-paso-2', 'wizard-fase-2'].forEach(elementId => {
            const element = document.getElementById(elementId);
            if (element) {
                element.classList.add('hidden');
                element.classList.remove('flex');
            }
        });
        ['wizard-paso-3', 'wizard-fase-3'].forEach(elementId => {
            const element = document.getElementById(elementId);
            if (element) {
                element.classList.remove('hidden');
                element.classList.add('flex');
            }
        });
        if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard();
        if (typeof window.finalizarWizard === 'function') window.finalizarWizard();
    }

    // 5. RESTAURAR ID EXPEDIENTE
    if(document.getElementById('gest-incidente-id')) document.getElementById('gest-incidente-id').innerText = aviso.id;
    window.sigeRenderExpedientMeta(aviso, nData);
    const operadorActivo = document.getElementById('lbl-operador-activo');
    if (operadorActivo) operadorActivo.innerText = aviso.operador || 'OPERADOR 112';

    if(typeof renderSeguimiento === 'function') renderSeguimiento(aviso.id, 'gest-seguimiento-log');
    if(typeof window.renderEstadosSeneca === 'function') window.renderEstadosSeneca(aviso.id);

    // 6. BLOQUEO PARA LECTORES / DESBLOQUEO PARA 112
    let puedeOperar = window.sigePuedeOperar ? window.sigePuedeOperar() : (typeof currentJob !== 'undefined' && currentJob === 'operador112');
    if (!puedeOperar) {
        let btnSubmit = document.getElementById('btn-gest-enviar') || document.querySelector('button[onclick*="enviarFicha"]');
        if (btnSubmit) btnSubmit.style.display = 'none';

        document.querySelectorAll('#seneca-area-crear input, #seneca-area-crear textarea, #seneca-area-crear select').forEach(el => {
            el.disabled = true;
            el.classList.add('opacity-70', 'cursor-not-allowed', 'bg-gray-100');
        });
        if (typeof window.sigeAplicarSoloLecturaFicha === 'function') window.sigeAplicarSoloLecturaFicha(true);

        let idLabel = document.getElementById('gest-incidente-id');
        if(idLabel && !idLabel.innerHTML.includes("SOLO LECTURA")) {
            idLabel.innerHTML += ' <span class="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded border border-red-300 ml-2">SOLO LECTURA</span>';
        }
    } else {
        if (typeof window.sigeAplicarSoloLecturaFicha === 'function') window.sigeAplicarSoloLecturaFicha(false);
        let btnSubmit = document.getElementById('btn-gest-enviar') || document.querySelector('button[onclick*="enviarFicha"]');
        if (btnSubmit) {
            btnSubmit.style.display = 'flex';
            btnSubmit.innerHTML = `<i class="fa-solid fa-arrows-rotate mr-2"></i> ACTUALIZAR FICHA`;
            btnSubmit.classList.remove('bg-blue-700', 'hover:bg-blue-600', 'bg-green-600');
            btnSubmit.classList.add('bg-orange-500', 'hover:bg-orange-600', 'text-white');
        }
        
        document.querySelectorAll('#seneca-area-crear input, #seneca-area-crear textarea, #seneca-area-crear select').forEach(el => {
            el.disabled = false;
            el.classList.remove('opacity-70', 'cursor-not-allowed', 'bg-gray-100');
        });
    }
    
    window.modoLecturaActivo = false; 
};

function resetFormularioSeneca() {
    window.avisoEnEdicionId = null;
    
    let btnSubmit = document.querySelector('button[onclick*="enviarFichaOficial"]');
    if(btnSubmit) {
        btnSubmit.style.display = 'flex';
        btnSubmit.innerHTML = `<i class="fa-solid fa-share-from-square text-2xl block mb-1"></i> EMITIR AVISO`;
        btnSubmit.className = "w-full py-3 bg-blue-700 hover:bg-blue-600 text-white font-black text-sm transition-colors rounded shadow-md uppercase flex items-center justify-center";
    }
    
    //  DESBLOQUEAMOS TODOS LOS INPUTS (Por si venimos del modo lectura)
    document.querySelectorAll('#seneca-area-crear input, #seneca-area-crear textarea, #seneca-area-crear select').forEach(el => {
        el.disabled = false;
        el.classList.remove('opacity-70', 'cursor-not-allowed', 'bg-gray-100');
    });
    
    if(document.getElementById('gest-telf')) document.getElementById('gest-telf').value = "";
    if(document.getElementById('gest-nombre')) document.getElementById('gest-nombre').value = "";
    ['gest-calle', 'gest-numero', 'gest-block', 'gest-stair', 'gest-floor', 'gest-door', 'gest-acceso'].forEach(id => {
        const field = document.getElementById(id);
        if (field) field.value = "";
    });
    if(document.getElementById('gest-input-comentario')) document.getElementById('gest-input-comentario').value = "";
    if(document.getElementById('gest-municipio')) document.getElementById('gest-municipio').value = "";
    
    try {
        if(typeof window.reiniciarCascada === 'function') window.reiniciarCascada();
    } catch (err) {}
    
    if(document.getElementById('gest-incidente-id')) document.getElementById('gest-incidente-id').innerText = "---";
    if(document.getElementById('gest-seguimiento-log')) document.getElementById('gest-seguimiento-log').innerHTML = '<div class="text-center italic text-slate-400 mt-4 font-sans">Creando registro interno...</div>';
}

// =================================================================
//  REDIRECCIÓN DE ACTUALIZACIÓN (Adiós a los crasheos)
// =================================================================
window.actualizarFichaCompleta = function() {
    // En lugar de usar la función vieja que crashea, mandamos el trabajo 
    // a nuestro Botón Inteligente que tiene el Escudo Anti-Errores
    if (typeof window.enviarFichaOficial === 'function') {
        window.enviarFichaOficial();
    } else {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("Error interno del sistema de actualización.", "error");
        }
    }
};

function getEstadoClass(estado) {
    if (!estado) return "bg-slate-200 border-slate-400 text-slate-800";
    const estadoNormalizado = String(estado)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    
    if (estadoNormalizado.includes("propuesta")) return "bg-[#fff2a8] border-[#b58b00] text-black";

    // Rojo claro con borde rojo oscuro para Pendiente
    if (estado.includes("Pendiente")) return "bg-[#ff6b6b] border-[#cc0000] text-black"; 
    
    // Azul claro con borde azul oscuro para Asignado
    if (estado === "Asignado") return "bg-[#4da6ff] border-[#005ce6] text-black"; 
    
    // Verde para Envío/Camino
    if (estadoNormalizado.includes("envio") || estadoNormalizado.includes("camino")) return "bg-[#66ff66] border-[#009900] text-black"; 
    
    // Amarillo para Llegada/Lugar
    if (estado.includes("Llegada") || estado.includes("lugar")) return "bg-[#ffd11a] border-[#cc9900] text-black"; 
    
    // Gris para Finalizado / No Envío
    if (estado.includes("No") || estado === "Finalizado") return "bg-gray-300 border-gray-500 text-gray-700"; 
    
    return "bg-slate-200 border-slate-400 text-black";
}
function renderizarListaTAS() {
    const tableBody = document.getElementById('tas-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    
    let misAvisos = [];
    if (typeof tasAvisosPermitidos === 'function') {
        misAvisos = tasAvisosPermitidos();
    } else if(currentJob === 'operador112') { 
        misAvisos = avisosTASLocal; 
    } else { 
        misAvisos = avisosTASLocal.filter(aviso => {
            // Seguro anti-bugs por si la DB lo devuelve como texto
            let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
            if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
            
            if(ags.length === 0) return false;

            // === EL NUEVO FILTRO MULTI-AGENCIA ===
            let permitidas = ALLOWED_AGENCIES[currentJob] || [];
            for(let i=0; i<ags.length; i++) { 
                if(permitidas.includes(ags[i])) return true; 
            }
            return false;
            // =====================================
        }); 
    }

    // =================================================================
    // NUEVO FILTRO BARREDORA: ELIMINAR INCIDENTES COMPLETAMENTE MUERTOS
    // =================================================================
    misAvisos = misAvisos.filter(aviso => {
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}

        // REGLA 1: Si el 112 lo finaliza a la fuerza, se borra del TAS para todos.
        if (nData.states["Madrid 112"] && nData.states["Madrid 112"].estado === "Finalizado") {
            return false; 
        }

        // REGLA 2: Si TODAS las agencias pedidas están en Finalizado, se borra.
        let agenciasAsignadas = aviso.agencias.filter(ag => ag !== "Madrid 112");
        if (agenciasAsignadas.length > 0) {
            let todasFinalizadas = true;
            agenciasAsignadas.forEach(ag => {
                if (!nData.states[ag] || nData.states[ag].estado !== "Finalizado") {
                    todasFinalizadas = false;
                }
            });
            if (todasFinalizadas) return false;
        }

        return true; // Si no cumple las reglas de muerte, sigue vivo en la lista
    });
    // =================================================================
    
    if (misAvisos.length === 0) { 
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-gray-500 italic p-4">La bandeja de entrada del TAS está vacía.</td></tr>'; 
        
        // Si la lista se queda vacía de golpe, limpiamos el panel derecho por si había algo abierto
        let det = document.getElementById('tas-detail-view');
        if (det && typeof tasAbiertoId !== 'undefined' && tasAbiertoId !== null) {
            det.classList.add('opacity-50', 'pointer-events-none');
            tasAbiertoId = null;
            window.tasAbiertoId = null;
        }
        return; 
    }

    misAvisos.sort((a, b) => b.id - a.id);

    misAvisos.forEach(aviso => {
        let isSelected = typeof tasAbiertoId !== 'undefined' && tasAbiertoId === aviso.id;
        let bgCls = isSelected ? "bg-red-50 border-y-2 border-red-400 font-bold" : "bg-white hover:bg-gray-100 border-b border-gray-300";
        
        let nData = { states: {} };
        try { let p = JSON.parse(aviso.notas); if(p) nData = p; } catch(e) {}

        let estadoMostrar = "Pendiente de asignacion de recurso";

        if (aviso.estado && aviso.estado !== "") {
            estadoMostrar = aviso.estado;
        }

        if (currentJob === 'operador112' && nData.states && nData.states["Madrid 112"] && nData.states["Madrid 112"].estado) {
            estadoMostrar = nData.states["Madrid 112"].estado;
        }

        if (currentJob !== 'operador112') {
            let myAgName = typeof JOB_CONFIG !== 'undefined' && JOB_CONFIG[currentJob] ? JOB_CONFIG[currentJob].tasName : null;
            if (myAgName && nData.states && nData.states[myAgName] && nData.states[myAgName].estado) {
                estadoMostrar = nData.states[myAgName].estado;
            }
        }

       let stStyle = typeof getEstadoClass === 'function' ? getEstadoClass(estadoMostrar) : "bg-white border text-black font-bold";
        let colorPrio = "text-slate-800 font-bold";

        // ¡AQUÍ TAMBIÉN! Comillas en '${aviso.id}'
        let html = `
        <tr onclick="abrirAvisoTAS('${aviso.id}')" class="${bgCls} cursor-pointer transition-colors">
            <td class="border-r border-gray-300 p-1.5 text-center font-mono text-[10px] font-black text-blue-800">${aviso.id}</td>
            <td class="border-r border-gray-300 p-1.5 text-center bg-gray-200 ${colorPrio}">${nData.prioridad || '-'}</td>
            <td class="border-r border-gray-300 p-1.5 text-center"><div class="px-1 py-0.5 rounded-sm ${stStyle} truncate">${estadoMostrar}</div></td>
            <td class="border-r border-gray-300 p-1.5 truncate max-w-[120px]">${aviso.tipo}</td>
            <td class="border-r border-gray-300 p-1.5 truncate max-w-[150px]">${aviso.ubicacion}</td>
            <td class="border-r border-gray-300 p-1.5 text-center">${nData.municipio || "MADRID"}</td>
            <td class="border-r border-gray-300 p-1.5 text-center font-mono text-[9px]">${window.sigeHoraLlamada(aviso, nData)}</td>
        </tr>`;
        tableBody.insertAdjacentHTML('beforeend', html);
    });

    // Limpieza de panel si el que estábamos viendo ha muerto (ej: nuestro compañero lo finalizó)
    if (typeof tasAbiertoId !== 'undefined' && tasAbiertoId !== null) {
        let sigueVivo = misAvisos.some(a => a.id === tasAbiertoId);
        if (!sigueVivo) {
            let det = document.getElementById('tas-detail-view');
            if (det) det.classList.add('opacity-50', 'pointer-events-none');
            tasAbiertoId = null;
            window.tasAbiertoId = null;
        }
    }
}
function abrirAvisoTAS(id) {
    let aviso = (window.avisosTASLocal || avisosTASLocal || []).find(a => String(a.id) === String(id)); 
    if(!aviso) return;
    
    tasAbiertoId = id;
    window.tasAbiertoId = id;
    renderizarListaTAS(); 
    
    let detail = document.getElementById('tas-detail-view');
    if (detail) detail.classList.remove('opacity-50', 'pointer-events-none');
    let viewId = document.getElementById('tas-view-id');
    if (viewId) viewId.innerText = "INC-" + aviso.id;
    
    let nData = typeof tasParseNotas === 'function' ? tasParseNotas(aviso) : parseNotas(aviso.notas);
    let direccion = typeof tasUbicacionAviso === 'function' ? tasUbicacionAviso(aviso, nData) : String(aviso.ubicacion || '');
    let partesDireccion = direccion.split(" | ");
    let estadoMostrar = typeof tasEstadoAviso === 'function' ? tasEstadoAviso(aviso, nData) : (aviso.estado || 'Pendiente de asignacion de recurso');
    let estadoIncidente = (typeof tasEsEnCurso === 'function' && tasEsEnCurso(aviso)) ? 'ACTIVO' : 'FINALIZADO';

    const setText = (elementId, value) => {
        const el = document.getElementById(elementId);
        if (el) el.innerText = value || '';
    };

    setText('tas-view-tipo', aviso.tipo || 'NO TIPIFICADO');
    setText('tas-view-ubi', partesDireccion[0] || direccion || 'SIN DIRECCIÓN');
    setText('tas-view-acc', aviso.acceso || partesDireccion[1] || "SIN DATOS");
    setText('tas-view-nombre', nData.nombre || aviso.nombre_alertante || "ANÓNIMO");
    setText('tas-view-tlf', nData.telefono || aviso.telefono_alertante || "DESCONOCIDO");
    setText('tas-view-entorno', nData.entorno || 'SIN DATOS');
    setText('tas-view-notas', nData.comentarios_op || "Sin notas adicionales.");
    setText('tas-view-id-origen', nData.origen_id || "N/A");
    setText('tas-view-prio', nData.prioridad || '-');
    const prioEl = document.getElementById('tas-view-prio');
    if (prioEl) prioEl.className = `border-r border-gray-600 flex items-center justify-center text-2xl ${tasPrioridadClass(nData.prioridad)}`;
    setText('tas-panel-expediente', aviso.id || '---');
    setText('tas-panel-operador', aviso.operador || nData.operador || '---');
    setText('tas-panel-estado', estadoIncidente);
    
    // === NUEVO SISTEMA DE SELECCIÓN MULTI-AGENCIA ===
    let selectMiAgencia = document.getElementById('tas-mi-agencia');
    if(selectMiAgencia) {
        selectMiAgencia.innerHTML = '';

        let perfilLogin = window.agenciaTASActual || '';
        let agenciasPerfil = typeof window.tasAllowedAgenciesForProfile === 'function' ? window.tasAllowedAgenciesForProfile(perfilLogin) : [];
        let agenciasAviso = typeof tasAgenciasAviso === 'function' ? tasAgenciasAviso(aviso) : [];
        let agenciasCompartidas = agenciasPerfil.filter(agency => agenciasAviso.some(candidate => (
            typeof window.tasAgencyMatches === 'function'
                ? window.tasAgencyMatches(candidate, [agency])
                : candidate === agency
        )));
        let agenciaOperativaLogin = typeof window.tasAgenciaDesdePerfilLogin === 'function' ? window.tasAgenciaDesdePerfilLogin(perfilLogin) : perfilLogin;
        let esMadrid112 = agenciaOperativaLogin === 'Madrid 112' || perfilLogin === 'SALA 112' || (typeof currentJob !== 'undefined' && currentJob === 'operador112');
        let agsToShow = esMadrid112
            ? ((typeof ALLOWED_AGENCIES !== 'undefined' && ALLOWED_AGENCIES[currentJob]) || ["Madrid 112"])
            : (agenciasCompartidas.length ? agenciasCompartidas : (agenciasPerfil.length ? agenciasPerfil : [agenciaOperativaLogin]));

        if (esMadrid112 && !agsToShow.includes("Madrid 112")) agsToShow.unshift("Madrid 112");
        const agenciaSeleccionada = agsToShow.includes(agenciaOperativaLogin)
            ? agenciaOperativaLogin
            : (agsToShow[0] || agenciaOperativaLogin);

        agsToShow.forEach(ag => {
            let opt = document.createElement('option');
            opt.value = ag; 
            opt.innerText = ag;
            selectMiAgencia.appendChild(opt);
        });
        selectMiAgencia.value = agenciaSeleccionada;

        // Auto-seleccionar el estado ya registrado para la agencia activa del aviso.
        if(agenciaSeleccionada && nData.states[agenciaSeleccionada]) {
            let estadoSelect = document.getElementById('tas-estado-select');
            if (estadoSelect) estadoSelect.value = nData.states[agenciaSeleccionada].estado;
        }

        if (typeof window.tasAplicarSelectorAgenciaFija === 'function') {
            window.tasAplicarSelectorAgenciaFija(agenciaSeleccionada, esMadrid112 || agsToShow.length > 1);
        }
    }
    
    renderTasStatesTable(id);
    if (typeof window.renderSeguimiento === 'function') window.renderSeguimiento(id, 'tas-comments-body');
    if (typeof window.tasRenderMap === 'function') window.tasRenderMap(aviso);
    if (typeof window.tasSetDetailTab === 'function') window.tasSetDetailTab(window.tasDetailTab || 'incidente');
}
window.abrirAvisoTAS = abrirAvisoTAS;
function tasAgenciaDesdePerfilLogin(perfil) {
    const mapa = {
        "SALA 112": "Madrid 112",
        "SUMMA EMER": "SUMMA 112",
        "SUMMA URG": "SUMMA 112",
        "SAMUR": "SAMUR-PC",
        "BOMBEROS": "BOMBEROS AYTO",
        "BOMB MADRID": "BOMBEROS AYTO",
        "BOMBEROS C.M": "BOMBEROS C.M"
    };
    return mapa[perfil] || perfil || "Madrid 112";
}
window.tasAgenciaDesdePerfilLogin = tasAgenciaDesdePerfilLogin;

function tasAplicarSelectorAgenciaFija(agenciaOperativa, permitirSelector) {
    const select = document.getElementById('tas-mi-agencia');
    if (!select) return;

    if (permitirSelector) {
        select.classList.remove('hidden');
        select.disabled = false;
    } else {
        select.innerHTML = `<option value="${agenciaOperativa}">${agenciaOperativa}</option>`;
        select.value = agenciaOperativa;
        select.disabled = true;
        select.classList.add('hidden');
    }
}
window.tasAplicarSelectorAgenciaFija = tasAplicarSelectorAgenciaFija;

window.solicitarRetomarLlamada = function(isSeneca) {
    let idOrigen = "N/A";
    
    if (isSeneca) {
        let gestEl = document.getElementById('gest-id-origen');
        if(gestEl) idOrigen = gestEl.value;
    } else {
        let tasEl = document.getElementById('tas-view-id-origen');
        if(tasEl) idOrigen = tasEl.innerText;
    }

    if(idOrigen && idOrigen !== "N/A" && idOrigen.trim() !== "") {
        fetch(`https://${GetParentResourceName()}/solicitarRetomarLlamada`, { 
            method: 'POST', 
            body: JSON.stringify({ targetSrc: idOrigen, callerJob: currentJob }) 
        });
    } else {
        alert("No hay un ID de ciudadano válido para retomar la llamada.");
    }
};

function renderTasStatesTable(id) {
    let aviso = (window.avisosTASLocal || avisosTASLocal || []).find(a => String(a.id) === String(id));
    let tbody = document.getElementById('tas-view-states');
    if(!aviso || !tbody) return;
    
    tbody.innerHTML = '';
    let nData = typeof tasParseNotas === 'function' ? tasParseNotas(aviso) : parseNotas(aviso.notas);
    let agencias = typeof tasAgenciasAviso === 'function' ? tasAgenciasAviso(aviso) : aviso.agencias;
    
    agencias.forEach(ag => {
        let st = (nData.tas_states && nData.tas_states[ag]) || nData.states[ag]
            || { estado: 'Pendiente de asignacion de recurso', comentario: '', cambio: '--:--' };
        let stStyle = getEstadoClass(st.estado);
        let logoImg = typeof sigeLogoAgencia === 'function' ? sigeLogoAgencia(ag) : (LOGOS_AGENCIAS[ag] || 'logo112.png');
        
        let tr = `<tr class="border-b border-gray-300 bg-white hover:bg-gray-50 h-8">
            <td class="border-r border-gray-300 p-1 text-center bg-[#eaeaea]"><img src="img/${logoImg}" class="h-5 max-w-[26px] object-contain mx-auto" onerror="this.style.display='none'"></td>
            <td class="border-r border-gray-300 p-1 text-blue-900 uppercase truncate text-[13px]">${ag}</td>
            <td class="border-r border-gray-300 p-0 text-center"><div class="w-full min-h-8 h-full flex items-center justify-center px-2 ${stStyle} truncate text-[12px] uppercase">${st.estado}</div></td>
            <td class="p-1 text-center font-mono text-[9px]">${window.sigeHHMMSS(st.cambio)}</td>
        </tr>`;
        tbody.insertAdjacentHTML('beforeend', tr);
    });
}
window.renderTasStatesTable = renderTasStatesTable;

window.tasSetDetailTab = function(tab) {
    const showMap = tab === 'mapa';
    window.tasDetailTab = showMap ? 'mapa' : 'incidente';
    const incidentPane = document.getElementById('tas-incident-pane');
    const mapPane = document.getElementById('tas-map-pane');
    const leftPane = document.getElementById('tas-left-pane');
    const infoPane = document.getElementById('tas-info-pane');
    const topZone = document.getElementById('tas-top-zone');
    const commentsPane = document.getElementById('tas-comments-pane');
    const btnInc = document.getElementById('tas-detail-tab-incidente');
    const btnMap = document.getElementById('tas-detail-tab-mapa');

    if (incidentPane) incidentPane.classList.toggle('hidden', showMap);
    if (mapPane) mapPane.classList.toggle('hidden', !showMap);
    if (topZone) {
        topZone.style.height = showMap ? '100%' : '25%';
        topZone.style.minHeight = showMap ? '0' : '82px';
        topZone.classList.toggle('flex-1', showMap);
    }
    if (commentsPane) commentsPane.classList.toggle('hidden', showMap);
    if (leftPane) {
        leftPane.classList.add('flex-1');
        leftPane.classList.remove('w-[37.5%]', 'min-w-[210px]');
    }
    if (infoPane) infoPane.classList.toggle('hidden', showMap);
    if (btnInc) {
        btnInc.classList.toggle('bg-white', !showMap);
        btnInc.classList.toggle('text-blue-900', !showMap);
        btnInc.classList.toggle('bg-[#d4d0c8]', showMap);
        btnInc.classList.toggle('text-slate-800', showMap);
    }
    if (btnMap) {
        btnMap.classList.toggle('bg-white', showMap);
        btnMap.classList.toggle('text-blue-900', showMap);
        btnMap.classList.toggle('bg-[#d4d0c8]', !showMap);
        btnMap.classList.toggle('text-slate-800', !showMap);
    }

    if (showMap && typeof window.tasRenderMap === 'function') {
        const activeTasId = window.tasAbiertoId != null ? window.tasAbiertoId : (typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : null);
        const aviso = (window.avisosTASLocal || avisosTASLocal || []).find(a => String(a.id) === String(activeTasId));
        requestAnimationFrame(() => {
            window.tasRenderMap(aviso);
            setTimeout(() => window.tasRenderMap(aviso), 120);
        });
    }
};

window.tasMap = null;
window.tasMapMarker = null;

function tasCoordsAviso(aviso) {
    const nData = tasParseNotas(aviso);
    const candidates = [
        aviso && aviso.sige_pos,
        aviso && aviso.gemma_pos,
        aviso && aviso.gemmaPos,
        aviso && aviso.gps,
        aviso && aviso.gps_pos,
        aviso && aviso.coords,
        aviso && aviso.coordenadas,
        nData.sige_pos,
        nData.gemma_pos,
        nData.gemmaPos,
        nData.gps,
        nData.gps_pos,
        nData.coords,
        nData.coordenadas
    ];

    if (Number.isFinite(Number(nData.x)) && Number.isFinite(Number(nData.y))) {
        candidates.push({ x: nData.x, y: nData.y, z: nData.z, street: nData.street || aviso.ubicacion });
    }

    for (const item of candidates) {
        if (!item) continue;
        let coords = item;
        if (typeof coords === 'string') {
            try { coords = JSON.parse(coords); } catch(e) { coords = null; }
        }
        if (!coords) continue;
        if (Number.isFinite(Number(coords.x)) && Number.isFinite(Number(coords.y))) {
            return { x: Number(coords.x), y: Number(coords.y), z: Number(coords.z || 0), street: coords.street || aviso.ubicacion || 'UBICACION SIGE' };
        }
        if (Number.isFinite(Number(coords.lng)) && Number.isFinite(Number(coords.lat))) {
            return { x: Number(coords.lng), y: Number(coords.lat), z: Number(coords.z || 0), street: coords.street || aviso.ubicacion || 'UBICACION SIGE' };
        }
    }

    return null;
}

window.tasRenderMap = function(aviso) {
    const empty = document.getElementById('tas-map-empty');
    if (!aviso || typeof L === 'undefined') {
        if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
        if (window.tasMap && window.tasMapMarker) {
            window.tasMap.removeLayer(window.tasMapMarker);
            window.tasMapMarker = null;
        }
        return;
    }

    const container = document.getElementById('tas-map-container');
    if (!container) return;
    container.style.pointerEvents = 'none';

    if (!window.tasMap) {
        window.tasMap = L.map('tas-map-container', {
            crs: L.CRS.Simple,
            minZoom: -2,
            maxZoom: 3,
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
            boxZoom: false,
            keyboard: false,
            touchZoom: false,
            tap: false
        });
        const bounds = typeof window.sigeGpsBounds === 'function' ? window.sigeGpsBounds() : [[-5115.5, -6634.2], [9996.0, 5043.0]];
        window.tasMapBounds = bounds;
        L.imageOverlay('img/mapa.jpg', bounds).addTo(window.tasMap);
        window.tasMap.fitBounds(bounds);
        ['dragging', 'scrollWheelZoom', 'doubleClickZoom', 'boxZoom', 'keyboard', 'touchZoom', 'tap'].forEach(handler => {
            if (window.tasMap[handler] && typeof window.tasMap[handler].disable === 'function') window.tasMap[handler].disable();
        });
    }

    const coords = tasCoordsAviso(aviso);
    const point = coords && typeof window.sigeGpsToMapPoint === 'function' ? window.sigeGpsToMapPoint(coords) : null;
    if (!point) {
        if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
        if (window.tasMapMarker) {
            window.tasMap.removeLayer(window.tasMapMarker);
            window.tasMapMarker = null;
        }
        if (window.tasMap) {
            window.tasMap.invalidateSize({ pan: false });
            if (window.tasMapBounds) window.tasMap.fitBounds(window.tasMapBounds, { animate: false });
        }
        return;
    }

    if (empty) { empty.classList.add('hidden'); empty.classList.remove('flex'); }
    if (window.tasMapMarker) window.tasMap.removeLayer(window.tasMapMarker);

    const label = typeof tasUbicacionAviso === 'function' ? tasUbicacionAviso(aviso, tasParseNotas(aviso)) : (coords.street || aviso.ubicacion || 'UBICACION SIGE');
    const icon = L.divIcon({
        className: 'sige-person-pin',
        iconSize: [28, 36],
        iconAnchor: [14, 33],
        html: `<span class="sige-person-pin-dot"></span><span class="sige-person-pin-label">${typeof window.sigeEscapeHtml === 'function' ? window.sigeEscapeHtml(label) : label}</span>`
    });
    window.tasMapMarker = L.marker(point, { icon, interactive: false }).addTo(window.tasMap);
    const centerAviso = () => {
        window.tasMap.invalidateSize({ pan: false });
        window.tasMap.setView(point, 1, { animate: false });
    };
    centerAviso();
    setTimeout(centerAviso, 80);
};

window.tasCambiarEstadoRapido = function(estado) {
    const select = document.getElementById('tas-estado-select');
    if (select) select.value = estado;
    if (typeof window.enviarEstadoTAS === 'function') window.enviarEstadoTAS();
};

window.refrescarVistaDetalleTAS = function(id) {
    const activeId = typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : window.tasAbiertoId;
    if (String(activeId || '') !== String(id || '')) return;

    const aviso = (window.avisosTASLocal || avisosTASLocal || []).find(a => String(a.id) === String(id)) ||
        (window.registro112Local || registro112Local || []).find(a => String(a.id) === String(id));
    if (!aviso) return;

    const nData = tasParseNotas(aviso);
    const estadoMostrar = tasEstadoAviso(aviso, nData);
    const setText = (elementId, value) => {
        const el = document.getElementById(elementId);
        if (el) el.innerText = value || '';
    };

    setText('tas-view-id', 'INC-' + aviso.id);
    setText('tas-view-tipo', aviso.tipo || 'NO TIPIFICADO');
    setText('tas-view-ubi', typeof tasUbicacionAviso === 'function' ? tasUbicacionAviso(aviso, nData).split(' | ')[0] : (aviso.ubicacion || 'SIN DIRECCION'));
    setText('tas-view-prio', nData.prioridad || '-');
    const prioEl = document.getElementById('tas-view-prio');
    if (prioEl) prioEl.className = `border-r border-gray-600 flex items-center justify-center text-2xl ${tasPrioridadClass(nData.prioridad)}`;
    setText('tas-panel-expediente', aviso.id || '---');
    setText('tas-panel-operador', aviso.operador || nData.operador || '---');
    setText('tas-panel-estado', (typeof tasEsEnCurso === 'function' && tasEsEnCurso(aviso)) ? 'ACTIVO' : 'FINALIZADO');
    setText('tas-view-notas', nData.comentarios_op || '');

    if (typeof window.renderTasStatesTable === 'function') window.renderTasStatesTable(id);
    if (typeof window.renderSeguimiento === 'function') window.renderSeguimiento(id, 'tas-comments-body');
    if (typeof window.tasRenderMap === 'function') window.tasRenderMap(aviso);
};

window.pintarRegistro112 = function(datos) {
    const tableSeneca = document.getElementById('seneca-registro-112-list');
    if (tableSeneca) {
        tableSeneca.innerHTML = ''; 
        if (!datos || datos.length === 0) {
            tableSeneca.innerHTML = '<tr><td colspan="7" class="text-center text-slate-500 italic p-4">Sin resultados en la base de datos.</td></tr>';
        } else {
            // Ordenamiento respetando el formato YYYYMMDD-XXXX (Más nuevo arriba)
            let datosOrdenados = datos.slice().sort((a, b) => {
                let idA = parseInt(String(a.id).split('-').pop() || a.id);
                let idB = parseInt(String(b.id).split('-').pop() || b.id);
                return idB - idA;
            });
            
            datosOrdenados.forEach(aviso => {
                let nData = { hora: '--:--' };
                try { if (aviso.notas) nData = typeof window.parseNotas === 'function' ? window.parseNotas(aviso.notas) : JSON.parse(aviso.notas); } catch(e){}
                
                let btnEditar = `<button onclick="abrirEdicionAviso('${aviso.id}', true)" class="bg-blue-100 text-blue-700 hover:bg-blue-200 border border-blue-300 px-3 py-1 rounded text-[9px] font-bold uppercase transition-colors"><i class="fa-solid fa-magnifying-glass mr-1"></i> Ver Datos</button>`;
                let btnBorrar = (window.sigePuedeOperar && window.sigePuedeOperar()) ? `<button onclick="solicitarBorrado('${aviso.id}', 'aviso112', event)" class="bg-red-100 text-red-700 hover:bg-red-200 border border-red-300 px-3 py-1 rounded text-[9px] font-bold uppercase transition-colors ml-1" title="Eliminar Incidente"><i class="fa-solid fa-trash"></i></button>` : '';

                // Le ponemos un diseño bonito al estado para que destaque
                let badgeEstado = aviso.estado === 'Archivado' ? 
                    '<span class="bg-slate-200 text-slate-600 px-2 py-0.5 font-bold uppercase text-[8px] border border-slate-300 rounded">ARCHIVADO</span>' :
                    '<span class="bg-green-100 text-green-700 px-2 py-0.5 font-bold uppercase text-[8px] border border-green-300 rounded">' + (aviso.estado || 'ACTIVO') + '</span>';

                let html = `
                    <tr class="border-b border-slate-300 hover:bg-slate-50 transition-colors">
                        <td class="p-2 border-r border-slate-300 text-center font-mono font-bold text-blue-800">${aviso.id}</td>
                        <td class="p-2 border-r border-slate-300 font-mono text-slate-500 text-center text-[9px]">${window.sigeHoraLlamada(aviso, nData)}</td>
                        <td class="p-2 border-r border-slate-300 font-bold text-slate-800 truncate max-w-[150px]" title="${aviso.tipo}">${aviso.tipo}</td>
                        <td class="p-2 border-r border-slate-300 truncate max-w-[200px] text-slate-600" title="${aviso.ubicacion}"><i class="fa-solid fa-location-dot mr-1 opacity-50"></i>${aviso.ubicacion}</td>
                        <td class="p-2 border-r border-slate-300 text-center">${badgeEstado}</td>
                        <td class="p-2 border-r border-slate-300 font-bold text-slate-700 text-center uppercase">${aviso.operador}</td>
                        <td class="p-2 text-center flex justify-center">${btnEditar}${btnBorrar}</td>
                    </tr>`;
                tableSeneca.insertAdjacentHTML('beforeend', html);
            });
        }
    } 
};

function filtrarRegistro112() {
    let buscador = document.getElementById('buscador-seneca');
    let texto = buscador ? buscador.value.toLowerCase() : '';
    
    let resultados = registro112Local.filter(aviso => {
        return (aviso.operador && aviso.operador.toLowerCase().includes(texto)) || 
               (aviso.ubicacion && aviso.ubicacion.toLowerCase().includes(texto)) ||
               (aviso.tipo && aviso.tipo.toLowerCase().includes(texto)) ||
               (String(aviso.id).includes(texto));
    });
    pintarRegistro112(resultados);
}

window.obtenerEstadoExpedienteSige = function(aviso, nData) {
    nData = nData || {};
    const estadoGuardado = String(nData.sige_status || aviso.estado || '').trim().toUpperCase();

    if (
        estadoGuardado === 'FINALIZADO' ||
        estadoGuardado === 'ARCHIVADO' ||
        nData.archivado_cecop === true ||
        String(nData.estado_global || '').toUpperCase() === 'FINALIZADO'
    ) {
        return 'FINALIZADO';
    }

    if (
        estadoGuardado === 'BORRADOR' ||
        estadoGuardado === 'SIGE' ||
        nData.borrador === true ||
        nData.mantenido_sige === true ||
        !aviso.tipo ||
        String(aviso.tipo).toUpperCase() === 'NO TIPIFICADO'
    ) {
        return 'SIGE';
    }

    let agencias = aviso.agencias || aviso.agencia || [];
    if (typeof agencias === 'string') {
        try { agencias = JSON.parse(agencias); }
        catch (e) { agencias = agencias.split(',').map(item => item.trim()).filter(Boolean); }
    }

    const estados = nData.states || {};
    const estado112 = estados['Madrid 112'];
    if (estado112 && String(estado112.estado || estado112).toUpperCase() === 'FINALIZADO') {
        return 'FINALIZADO';
    }

    const operativas = (Array.isArray(agencias) ? agencias : []).filter(agencia => agencia !== 'Madrid 112');
    if (
        operativas.length > 0 &&
        operativas.every(agencia => {
            const state = estados[agencia];
            return state && String(state.estado || state).toUpperCase() === 'FINALIZADO';
        })
    ) {
        return 'FINALIZADO';
    }

    if (estadoGuardado === 'TAS') return 'TAS';
    return 'ACTIVO';
};

window.sigeSeleccionarExpedienteFila = function(row) {
    document.querySelectorAll('#seneca-registro-112-list .sige-explorer-row').forEach(item => {
        item.classList.remove('is-selected');
    });
    if (row) row.classList.add('is-selected');
};

window.sigeFechaHoraExpediente = function(aviso = {}, nData = {}) {
    const candidates = [
        nData.fecha_creacion,
        nData.createdAt,
        aviso.created_at,
        aviso.fecha,
        nData.hora,
        aviso.hora
    ];

    for (const raw of candidates) {
        if (raw === undefined || raw === null || String(raw).trim() === '') continue;
        const timestamp = window.sigeDateTimeTimestamp(raw);
        if (!timestamp) continue;
        const formatted = window.sigeFormatDateTime(raw);
        const match = String(formatted).match(/^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})/);
        if (match) return { timestamp, label: `${match[1]} - ${match[2]}` };
    }

    return { timestamp: 0, label: '--/--/---- - --:--' };
};

window.sigeExplorerCategory = window.sigeExplorerCategory || 'ABIERTOS';

window.sigeSetExplorerCategory = function(category, button) {
    window.sigeExplorerCategory = String(category || 'ABIERTOS').toUpperCase();
    document.querySelectorAll('.sige-explorer-categories [data-sige-category]').forEach(item => {
        item.classList.toggle('is-active', item === button || item.dataset.sigeCategory === window.sigeExplorerCategory);
    });
    window.filtrarRegistro112();
};

window.sigePuedeGestionarCategorias = function() {
    const session = window.sigeSession || {};
    return session.isAdmin === true || String(session.profile || '').toUpperCase() === 'JEFE DE SALA';
};

window.sigeAgenciasExpediente = function(aviso) {
    let agencies = aviso && (aviso.agencias || aviso.agencia) || [];
    if (typeof agencies === 'string') {
        try { agencies = JSON.parse(agencies); }
        catch (error) { agencies = agencies.split(','); }
    }
    return Array.isArray(agencies) ? agencies.map(value => String(value || '').trim()).filter(Boolean) : [];
};

window.sigeExpedienteEsProgramado = function(aviso, notes) {
    if (notes && (notes.sige_programmed === true || notes.programado === true || String(notes.sige_category || '').toUpperCase() === 'PROGRAMADOS')) return true;
    const text = `${aviso && aviso.tipo || ''} ${notes && notes.comentarios_op || ''}`.toUpperCase();
    return /PROGRAMAD|SIMULACRO|PR[ÁA]CTICA|RET[ÉE]N PREVENTIVO/.test(text);
};

window.sigeExpedienteCumpleCategoria = function(aviso, notes, estado) {
    const category = String(window.sigeExplorerCategory || 'ABIERTOS').toUpperCase();
    if (category === 'TODOS') return true;
    if (category === 'CERRADOS') return estado === 'FINALIZADO';
    if (category === 'IMPORTANTES') return notes && notes.sige_important === true;
    if (category === 'PROGRAMADOS') return window.sigeExpedienteEsProgramado(aviso, notes);
    if (category === 'PROPIOS') {
        if (!window.sigeEsCoordinador || !window.sigeEsCoordinador()) return false;
        const agency = String(window.sigeAgenciaOperativaActual ? window.sigeAgenciaOperativaActual() : '').toUpperCase();
        return window.sigeAgenciasExpediente(aviso).some(value => value.toUpperCase() === agency);
    }
    return estado !== 'FINALIZADO';
};

window.sigeToggleIncidentFlag = function(id, flag) {
    if (flag === 'important' && !window.sigePuedeGestionarCategorias()) return;
    if (flag === 'programmed' && !(window.sigePuedeOperar && window.sigePuedeOperar())) return;
    const record = (window.registro112Local || []).find(item => String(item.id) === String(id));
    if (!record) return;
    let notes = {};
    try { notes = typeof window.parseNotas === 'function' ? window.parseNotas(record.notas) : JSON.parse(record.notas || '{}'); } catch (error) {}
    const key = flag === 'programmed' ? 'sige_programmed' : 'sige_important';
    notes[key] = notes[key] !== true;
    record.notas = JSON.stringify(notes);
    record.seguimiento = record.notas;
    window.sigePost('sigeSetIncidentFlag', { id, flag, value: notes[key] }).catch(() => null);
    window.filtrarRegistro112();
};

window.sigeExpedienteEsSitrem = function(aviso, notes) {
    if (!aviso) return false;

    let parsedNotes = notes;
    if (!parsedNotes || typeof parsedNotes !== 'object') {
        try {
            parsedNotes = typeof window.parseNotas === 'function'
                ? window.parseNotas(aviso.notas)
                : JSON.parse(aviso.notas || '{}');
        } catch (error) {
            parsedNotes = {};
        }
    }

    const id = String(aviso.id || '').trim().toUpperCase();
    const origin = String(parsedNotes.origen || parsedNotes.source || parsedNotes.origen_sistema || '').trim().toUpperCase();
    const enabled = value => value === true || value === 1 || String(value || '').toLowerCase() === 'true';

    return enabled(parsedNotes.sitrem_only)
        || enabled(parsedNotes.cecop_directo)
        || id.startsWith('SITREM-')
        || origin.includes('SITREM')
        || origin === 'CECOP CBCM';
};

window.pintarRegistro112 = function(datos) {
    const tbody = document.getElementById('seneca-registro-112-list');
    if (!tbody) return;
    tbody.innerHTML = '';

    datos = Array.isArray(datos)
        ? datos.filter(aviso => !window.sigeExpedienteEsSitrem(aviso))
        : [];

    if (datos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="height:42px;text-align:center;color:#666;font-style:italic;">No se encontraron expedientes.</td></tr>';
        return;
    }

    const orderSelect = document.getElementById('sige-explorer-date-order');
    const direction = orderSelect && String(orderSelect.value).toUpperCase() === 'ASC' ? 1 : -1;
    const prepared = datos.map(aviso => {
        let nData = {};
        try {
            nData = typeof window.parseNotas === 'function'
                ? window.parseNotas(aviso.notas)
                : JSON.parse(aviso.notas || '{}');
        } catch (e) {}
        return { aviso, nData, dateInfo: window.sigeFechaHoraExpediente(aviso, nData) };
    }).sort((left, right) => {
        if (!left.dateInfo.timestamp && right.dateInfo.timestamp) return 1;
        if (left.dateInfo.timestamp && !right.dateInfo.timestamp) return -1;
        const timeDifference = left.dateInfo.timestamp - right.dateInfo.timestamp;
        if (timeDifference !== 0) return timeDifference * direction;
        return String(left.aviso.id).localeCompare(String(right.aviso.id), undefined, { numeric: true }) * direction;
    });

    prepared.forEach(({ aviso, nData, dateInfo }) => {

        const estado = window.obtenerEstadoExpedienteSige(aviso, nData);
        const estadoClase = estado === 'SIGE'
            ? 'is-draft'
            : (estado === 'FINALIZADO' ? 'is-finished' : 'is-active');
        const id = sigeEscape(aviso.id);
        const fechaHora = sigeEscape(dateInfo.label);
        const tipo = sigeEscape(aviso.tipo || 'SIN TIPIFICAR');
        const ubicacion = sigeEscape(aviso.ubicacion || 'SIN UBICACIÓN');
        const operador = sigeEscape(aviso.operador || '---');
        const important = nData.sige_important === true;
        const programmed = window.sigeExpedienteEsProgramado(aviso, nData);
        const programmedControl = (window.sigePuedeOperar && window.sigePuedeOperar())
            ? `<button class="sige-explorer-action sige-explorer-important ${programmed ? 'is-active' : ''}" onclick="event.stopPropagation();window.sigeToggleIncidentFlag('${id}', 'programmed')" title="${programmed ? 'Quitar de programados' : 'Marcar como programado'}"><i class="fa-solid fa-calendar-day"></i></button>`
            : '';
        const categoryControl = (window.sigePuedeGestionarCategorias() || important)
            ? `<button class="sige-explorer-action sige-explorer-important ${important ? 'is-active' : ''}" onclick="event.stopPropagation();window.sigeToggleIncidentFlag('${id}', 'important')" title="${important ? 'Quitar seguimiento importante' : 'Marcar como importante'}" ${window.sigePuedeGestionarCategorias() ? '' : 'disabled'}><i class="fa-solid fa-star"></i></button>`
            : '';
        const borrar = (window.sigePuedeOperar && window.sigePuedeOperar())
            ? `<button class="sige-explorer-action" onclick="event.stopPropagation();solicitarBorrado('${id}', 'aviso112', event)" title="Eliminar expediente"><i class="fa-solid fa-trash"></i></button>`
            : '';

        tbody.insertAdjacentHTML('beforeend', `
            <tr class="sige-explorer-row" onclick="window.sigeSeleccionarExpedienteFila(this)" ondblclick="window.abrirEdicionAviso('${id}', true)">
                <td title="${id}">${id}</td>
                <td title="${fechaHora}">${fechaHora}</td>
                <td title="${tipo}">${tipo}</td>
                <td title="${ubicacion}">${ubicacion}</td>
                <td style="text-align:center"><span class="sige-explorer-status ${estadoClase}">${estado}</span></td>
                <td title="${operador}">${operador}</td>
                <td style="padding:0 2px;text-align:center">
                    ${programmedControl}
                    ${categoryControl}
                    <button class="sige-explorer-action" onclick="event.stopPropagation();window.abrirEdicionAviso('${id}', true)" title="Abrir expediente"><i class="fa-solid fa-folder-open"></i></button>
                    ${borrar}
                </td>
            </tr>
        `);
    });
};

window.obtenerOrigenExpedienteSige = function(aviso, notes) {
    if (window.sigeExpedienteEsSitrem(aviso, notes)) return 'SITREM';
    return 'SIGE';
};

window.cargarRegistro112Tab = async function(button) {
    const refreshButton = button || document.getElementById('sige-explorer-refresh');
    if (refreshButton && refreshButton.disabled) return false;
    if (refreshButton) refreshButton.disabled = true;
    try {
        const response = await fetch(`https://${GetParentResourceName()}/pedirRegistro112`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
        });
        if (!response.ok) throw new Error('No se pudo solicitar el registro 112.');
        // El listado llega por cargar_registro_112; el callback NUI solo confirma la peticion.
        return true;
    } catch (error) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('No se ha podido actualizar el listado de expedientes.', 'error');
        }
        return false;
    } finally {
        if (refreshButton) refreshButton.disabled = false;
    }
};

window.filtrarRegistro112 = function() {
    const buscador = document.getElementById('buscador-seneca');
    const texto = buscador ? buscador.value.trim().toLowerCase() : '';
    const originFilter = document.getElementById('sige-explorer-origin-filter');
    const selectedOrigin = originFilter ? String(originFilter.value || 'TODOS').toUpperCase() : 'TODOS';
    const lista = Array.isArray(window.registro112Local)
        ? window.registro112Local
        : (typeof registro112Local !== 'undefined' && Array.isArray(registro112Local) ? registro112Local : []);

    const resultados = lista.filter(aviso => {
        let nData = {};
        try { nData = typeof window.parseNotas === 'function' ? window.parseNotas(aviso.notas) : JSON.parse(aviso.notas || '{}'); } catch (e) {}
        if (window.sigeExpedienteEsSitrem(aviso, nData)) return false;
        const estadoExpediente = window.obtenerEstadoExpedienteSige(aviso, nData);
        const estado = estadoExpediente.toLowerCase();
        const origin = window.obtenerOrigenExpedienteSige(aviso, nData);
        const fechaHora = window.sigeFechaHoraExpediente(aviso, nData).label.toLowerCase();
        if (selectedOrigin !== 'TODOS' && origin !== selectedOrigin) return false;
        if (!window.sigeExpedienteCumpleCategoria(aviso, nData, estadoExpediente)) return false;
        return !texto ||
            String(aviso.id || '').toLowerCase().includes(texto) ||
            String(aviso.operador || '').toLowerCase().includes(texto) ||
            String(aviso.ubicacion || '').toLowerCase().includes(texto) ||
            String(aviso.tipo || '').toLowerCase().includes(texto) ||
            fechaHora.includes(texto) ||
            origin.toLowerCase().includes(texto) ||
            estado.includes(texto);
    });
    window.pintarRegistro112(resultados);
};

// =================================================================
//  SINCRO INSTANTÁNEA (TAS -> SÉNECA -> BITÁCORA)
// =================================================================
window.enviarEstadoTAS = function() {
    let idAviso = typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : window.tasAbiertoId;
    if(!idAviso) return;
    
    let agenciaEl = document.getElementById('tas-mi-agencia');
    let estadoEl = document.getElementById('tas-estado-select');
    let commentEl = document.getElementById('tas-new-comment');
    let miAgencia = (agenciaEl && agenciaEl.value) ? agenciaEl.value : (window.agenciaTASOperativa || (typeof window.tasAgenciaDesdePerfilLogin === 'function' ? window.tasAgenciaDesdePerfilLogin(window.agenciaTASActual) : "Madrid 112"));
    let nuevoEstado = estadoEl ? estadoEl.value : "Pendiente de asignacion de recurso";
    let nuevoComent = commentEl ? commentEl.value.trim() : "";
    
    let miUnidad = typeof myCurrentUnit !== 'undefined' ? myCurrentUnit : (typeof miUnidadEmbarcada !== 'undefined' ? miUnidadEmbarcada : "");
    if(nuevoComent === '' && miUnidad) nuevoComent = miUnidad;
    
    let d = new Date(); let timeStr = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', second:'2-digit', timeZone: 'Europe/Madrid'});
    let opName = document.getElementById('agent-name') ? document.getElementById('agent-name').innerText : "SISTEMA";
    
    let data = { agencia: miAgencia, estado: nuevoEstado, comentario: nuevoComent, cambio: timeStr, operador: opName };
    
    fetch(`https://${GetParentResourceName()}/cambiarEstadoTAS`, { method: 'POST', body: JSON.stringify({ id: idAviso, estado: data }) }).catch(e=>{});
    if (commentEl) commentEl.value = '';

    //  LA MAGIA DE SINCRONIZACIÓN: Buscamos el aviso en las DOS memorias
    let avisoTAS = window.avisosTASLocal ? window.avisosTASLocal.find(a => String(a.id) === String(idAviso)) : null;
    let avisoSeneca = window.registro112Local ? window.registro112Local.find(a => String(a.id) === String(idAviso)) : null;
    
    let referencia = avisoTAS || avisoSeneca;

    if (referencia) {
        let nData = { states: {}, log: [] };
        try { 
            let parsed = JSON.parse(referencia.notas || referencia.seguimiento); 
            if(parsed) nData = parsed; 
        } catch(e) {}
        if (!nData.states) nData.states = {};
        if (!nData.tas_states || typeof nData.tas_states !== 'object') nData.tas_states = {};
        if (!Array.isArray(nData.log)) nData.log = [];

        // TAS conserva su ciclo propio, aunque SIGE muestre el mismo estado de agencia.
        nData.states[miAgencia] = data;
        nData.tas_states[miAgencia] = data;
        let stringActualizado = JSON.stringify(nData);

        // Se lo pegamos a las dos memorias para que nadie se quede ciego
        if (avisoTAS) {
            avisoTAS.notas = stringActualizado;
            avisoTAS.seguimiento = stringActualizado;
        }
        if (avisoSeneca) {
            avisoSeneca.notas = stringActualizado;
            avisoSeneca.seguimiento = stringActualizado;
        }

        // 1. ACTUALIZA EL PANEL DEL TAS
        if(typeof window.renderTasStatesTable === 'function') window.renderTasStatesTable(idAviso);
        if(typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS(); 
        if(typeof window.refrescarVistaDetalleTAS === 'function') window.refrescarVistaDetalleTAS(idAviso);
        if(typeof window.renderSeguimiento === 'function') window.renderSeguimiento(idAviso, 'tas-comments-body');
        
        // 2. ACTUALIZA SIGE Y LOS COMENTARIOS AL MOMENTO
        if (window.avisoEnEdicionId && String(window.avisoEnEdicionId) === String(idAviso)) {
            if(typeof window.renderEstadosSeneca === 'function') window.renderEstadosSeneca(idAviso);
            if(typeof window.renderSeguimiento === 'function') window.renderSeguimiento(idAviso, 'gest-seguimiento-log');
        }
    }
};





// =================================================================
// MOTOR WIZARD DEFINITIVO (AUTO-FINALIZACIÓN Y FILTRO TRÁFICO)
// =================================================================
const POLICE_AGENCIES_112 = ["P. NACIONAL", "GUARDIA CIVIL", "P. MUNICIPAL MADRID"];
const TODAS_LAS_AGENCIAS_112 = [...POLICE_AGENCIES_112, "SUMMA 112", "SAMUR-PC", "BOMBEROS C.M", "BOMBEROS AYTO"];
window.estadoWizard = {
    categoriaActual: null,
    respuestas: {},
    confirmacionesNumericas: {},
    agenciasSeleccionadas: [],
    resultadoActual: null,
    requiereAfectados: false,
    numeroAfectados: '',
    afectadosDesdeNumericos: 0
};

window.sigeNormalizarPrioridad = function(value) {
    const number = Number(String(value === undefined || value === null ? '' : value).toUpperCase().replace('P', '').trim());
    if (!Number.isFinite(number)) return '1';
    return String(Math.max(0, Math.min(2, Math.floor(number))));
};

window.sigeSeleccionarPrioridad = function(value) {
    const priority = window.sigeNormalizarPrioridad(value);
    window.prioridadActual = priority;
    const box = document.getElementById('wizard-header-priority') || document.getElementById('tip-header-priority');
    const select = document.getElementById('wizard-priority-select');
    if (box) box.dataset.priority = priority;
    if (select && select.value !== priority) select.value = priority;
    return priority;
};

window.inicializarBuscadorWizard = function() {
    const input = document.getElementById('wizard-search'); let caja = document.getElementById('wizard-resultados-global');
    if(!input) return;
    if(!caja) { caja = document.createElement('ul'); caja.id = 'wizard-resultados-global'; caja.className = "absolute z-[999999] bg-white border border-slate-400 shadow-2xl max-h-48 overflow-y-auto hidden text-xs text-black"; document.body.appendChild(caja); }
    if(typeof DICCIONARIO_112 === 'undefined') return;
    const categorias = Object.keys(DICCIONARIO_112.categorias);

    input.addEventListener('input', function() {
        let val = this.value.toUpperCase().trim(); caja.innerHTML = ''; 
        if(val.length < 2) { caja.classList.add('hidden'); return; }
        let filtradas = categorias.filter(cat => cat.toUpperCase().includes(val));
        if(filtradas.length > 0) {
            let rect = input.getBoundingClientRect(); caja.style.top = (rect.bottom + window.scrollY) + 'px'; caja.style.left = (rect.left + window.scrollX) + 'px'; caja.style.width = rect.width + 'px'; caja.classList.remove('hidden');
            filtradas.forEach(cat => {
                let li = document.createElement('li'); li.className = "p-3 hover:bg-blue-200 cursor-pointer border-b font-bold"; li.innerText = cat;
                li.onmousedown = function(e) { e.preventDefault(); input.value = cat; caja.classList.add('hidden'); window.cargarCategoriaWizard(cat); };
                caja.appendChild(li);
            });
        } else caja.classList.add('hidden');
    });
    document.addEventListener('mousedown', e => { if(e.target !== input && !caja.contains(e.target)) caja.classList.add('hidden'); });
};
const wizardSearchInitTimer = setInterval(() => {
    if (document.getElementById('wizard-search') && typeof DICCIONARIO_112 !== 'undefined' && !window.bIniciado) {
        window.inicializarBuscadorWizard();
        window.bIniciado = true;
        clearInterval(wizardSearchInitTimer);
    }
}, 1000);

window.cargarCategoriaWizard = function(cat) {
    let inputMunicipio = document.getElementById('gest-municipio');

    if (!inputMunicipio || inputMunicipio.value.trim() === "") {
        // AQUÍ USAMOS LA NOTIFICACIÓN NATIVA
        window.mostrarNotificacion("Por favor, seleccione primero el MUNICIPIO en la ficha.", "error");
        
        let buscador = document.getElementById('wizard-search'); if(buscador) buscador.value = "";
        return; 
    }

    if (!DICCIONARIO_112 || !DICCIONARIO_112.categorias[cat]) return;
    window.estadoWizard.categoriaActual = DICCIONARIO_112.categorias[cat];
    window.estadoWizard.respuestas = {};
    window.estadoWizard.confirmacionesNumericas = {};
    window.estadoWizard.resultadoActual = null;
    window.estadoWizard.requiereAfectados = false;
    window.estadoWizard.numeroAfectados = '';
    window.estadoWizard.afectadosDesdeNumericos = 0;
    const affectedPanel = document.getElementById('wizard-affected-panel');
    const affectedInput = document.getElementById('wizard-affected-count');
    if (affectedPanel) affectedPanel.classList.add('hidden');
    if (affectedInput) affectedInput.value = '';
    
    ['wizard-paso-1', 'wizard-fase-1', 'wizard-paso-3', 'wizard-fase-3'].forEach(id => { let el = document.getElementById(id); if(el) { el.classList.add('hidden'); el.classList.remove('flex'); } });
    let p2 = document.getElementById('wizard-paso-2') || document.getElementById('wizard-fase-2'); if(p2) { p2.classList.remove('hidden'); p2.classList.add('flex'); }

    let ht = document.getElementById('tip-header-title') || document.getElementById('wizard-header-title'); if(ht) ht.innerText = cat;
    let pregDiv = document.getElementById('wizard-lista-preguntas') || document.getElementById('wizard-questions-list');
    
    if (pregDiv) {
        pregDiv.innerHTML = `
            <div class="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 p-1.5 shadow-sm">
                <button type="button" onclick="window.volverBuscadorWizard()"
                    class="flex items-center gap-1 border border-slate-400 bg-white px-2 py-1 text-[10px] font-black text-slate-700 hover:bg-blue-50">
                    <i class="fa-solid fa-arrow-left"></i> VOLVER AL BUSCADOR
                </button>
                <span class="text-[9px] font-bold uppercase text-slate-500">Cuestionario de tipificacion</span>
            </div>`;
        pregDiv.style.removeProperty('max-height');
        const preguntasVisibles = window.estadoWizard.categoriaActual.preguntas
            .filter(pregunta => pregunta.tipo !== 'derivada');
        preguntasVisibles.forEach((preg, i) => {
            if (preg.tipo === 'sino_numero') {
                const config = preg.numero || {};
                const min = Math.max(1, Number.isFinite(Number(config.min)) ? Number(config.min) : 1);
                const max = Number.isFinite(Number(config.max)) ? Number(config.max) : 999;
                const step = Number.isFinite(Number(config.step)) ? Number(config.step) : 1;
                const unidad = config.unidad || '';
                pregDiv.innerHTML += `
                    <div class="border-b border-slate-200 bg-white hover:bg-slate-50 transition-colors">
                        <div class="p-1.5 flex justify-between items-center gap-2">
                            <label class="font-bold text-slate-700 text-[11px] w-[70%]">${i + 1}. ${preg.texto}</label>
                            <div class="flex gap-1 w-[30%] justify-end">
                                <label class="cursor-pointer text-blue-800 font-black text-[10px] bg-blue-100 px-2 py-1 rounded shadow-sm border border-blue-300 transition"><input type="radio" name="${preg.id}" value="si" onchange="window.responderPregunta('${preg.id}', true)" class="hidden"> SI</label>
                                <label class="cursor-pointer text-slate-600 font-black text-[10px] bg-slate-200 px-2 py-1 rounded shadow-sm border border-slate-300 transition"><input type="radio" name="${preg.id}" value="no" onchange="window.responderPregunta('${preg.id}', false)" class="hidden"> NO</label>
                            </div>
                        </div>
                        <div id="wizard-num-wrap-${preg.id}" class="hidden mx-1.5 mb-1.5 flex items-center justify-end gap-2 border border-blue-200 bg-blue-50 p-1.5">
                            <label for="wizard-num-${preg.id}" class="text-[10px] font-bold text-slate-700">${config.etiqueta || 'Numero de personas'}</label>
                            <input id="wizard-num-${preg.id}" type="number" min="${min}" max="${max}" step="${step}" inputmode="numeric"
                                placeholder="Cantidad"
                                class="h-7 w-24 border border-slate-400 bg-white px-2 text-right text-[11px] font-bold text-slate-800 outline-none focus:border-blue-600"
                                oninput="window.responderPreguntaNumero('${preg.id}', this.value)">
                            <span class="min-w-12 text-[9px] font-bold text-slate-600">${unidad}</span>
                        </div>
                    </div>`;
                return;
            }
            if (preg.tipo === 'numero') {
                const config = preg.numero || {};
                const min = Number.isFinite(Number(config.min)) ? Number(config.min) : 0;
                const max = Number.isFinite(Number(config.max)) ? Number(config.max) : 999;
                const step = Number.isFinite(Number(config.step)) ? Number(config.step) : 1;
                const unidad = config.unidad || '';
                pregDiv.innerHTML += `
                    <div class="p-1.5 border-b border-slate-200 flex justify-between items-center gap-2 bg-white hover:bg-slate-50 transition-colors">
                        <label for="wizard-num-${preg.id}" class="font-bold text-slate-700 text-[11px] w-[65%]">${i + 1}. ${config.etiqueta || preg.texto}</label>
                        <div class="flex items-center justify-end gap-1 w-[35%]">
                            <input id="wizard-num-${preg.id}" type="number" min="${min}" max="${max}" step="${step}" inputmode="decimal"
                                placeholder="No aplica"
                                class="w-24 h-7 border border-slate-400 bg-white px-2 text-right text-[11px] font-bold text-slate-800 outline-none focus:border-blue-600"
                                oninput="window.responderPreguntaNumero('${preg.id}', this.value)">
                            <span class="min-w-12 text-[9px] font-bold text-slate-600">${unidad}</span>
                        </div>
                    </div>`;
                return;
            }
            pregDiv.innerHTML += `
                <div class="p-1.5 border-b border-slate-200 flex justify-between items-center bg-white hover:bg-slate-50 transition-colors">
                    <label class="font-bold text-slate-700 text-[11px] w-[70%] cursor-pointer">${i + 1}. ${preg.texto}</label>
                    <div class="flex gap-1 w-[30%] justify-end">
                        <label class="cursor-pointer text-blue-800 font-black text-[10px] bg-blue-100 px-2 py-1 rounded shadow-sm border border-blue-300 transition"><input type="radio" name="${preg.id}" value="si" onchange="window.responderPregunta('${preg.id}', true)" class="hidden"> SÍ</label>
                        <label class="cursor-pointer text-slate-600 font-black text-[10px] bg-slate-200 px-2 py-1 rounded shadow-sm border border-slate-300 transition"><input type="radio" name="${preg.id}" value="no" onchange="window.responderPregunta('${preg.id}', false)" class="hidden"> NO</label>
                    </div>
                </div>`;
        });
        pregDiv.innerHTML += `<div class="mt-2 p-1 sticky bottom-0 bg-white border-t border-slate-300"><button onclick="window.evaluarRespuestasWizard()" class="w-full bg-blue-700 text-white font-black py-2.5 text-[11px] rounded shadow hover:bg-blue-600 uppercase">CALCULAR PRIORIDAD</button></div>`;
    }
};

window.responderPregunta = function(id, val) {
    const wizard = window.estadoWizard;
    const questions = wizard && wizard.categoriaActual && Array.isArray(wizard.categoriaActual.preguntas)
        ? wizard.categoriaActual.preguntas
        : [];
    const question = questions.find(item => item.id === id);
    if (!wizard || !question) return;

    if (question.tipo === 'sino_numero') {
        wizard.confirmacionesNumericas = wizard.confirmacionesNumericas || {};
        const previousConfirmation = wizard.confirmacionesNumericas[id];
        wizard.confirmacionesNumericas[id] = val;

        const wrapper = document.getElementById(`wizard-num-wrap-${id}`);
        const input = document.getElementById(`wizard-num-${id}`);
        if (wrapper) wrapper.classList.toggle('hidden', val !== true);
        if (input) input.required = val === true;

        if (val === true) {
            if (previousConfirmation !== true) delete wizard.respuestas[id];
            if (input) requestAnimationFrame(() => input.focus());
        } else {
            wizard.respuestas[id] = 0;
            if (input) input.value = '';
            window.sigeSincronizarAfectadosNumericos();
        }
    } else {
        wizard.respuestas[id] = val;
    }

    document.getElementsByName(id).forEach(r => { let lbl = r.parentElement;
        if(r.value === 'si') lbl.className = val ? "cursor-pointer text-white font-black text-[10px] bg-blue-600 px-2 py-1 rounded" : "cursor-pointer text-blue-800 font-black text-[10px] bg-blue-100 px-2 py-1 rounded";
        if(r.value === 'no') lbl.className = (val === false) ? "cursor-pointer text-white font-black text-[10px] bg-red-600 px-2 py-1 rounded" : "cursor-pointer text-slate-600 font-black text-[10px] bg-slate-200 px-2 py-1 rounded";
    });
};

window.sigeSincronizarAfectadosNumericos = function() {
    const wizard = window.estadoWizard;
    const questions = wizard && wizard.categoriaActual && Array.isArray(wizard.categoriaActual.preguntas)
        ? wizard.categoriaActual.preguntas
        : [];
    if (!wizard) return;

    const numericAffected = questions.reduce((max, question) => {
        if (!question.numero || !question.numero.actualizaAfectados || question.tipo === 'derivada') return max;
        const value = Number(wizard.respuestas[question.id]);
        return Number.isFinite(value) && value > max ? Math.floor(value) : max;
    }, 0);
    const previousNumeric = Number(wizard.afectadosDesdeNumericos || 0);
    const current = Number(wizard.numeroAfectados || 0);
    const manual = current > 0 && current !== previousNumeric ? current : 0;
    const resolved = Math.min(999, Math.max(manual, numericAffected));

    wizard.afectadosDesdeNumericos = numericAffected;
    wizard.numeroAfectados = resolved > 0 ? resolved : '';
    const affectedInput = document.getElementById('wizard-affected-count');
    if (affectedInput && document.activeElement !== affectedInput) {
        affectedInput.value = wizard.numeroAfectados || '';
    }
};

window.responderPreguntaNumero = function(id, rawValue) {
    const wizard = window.estadoWizard;
    const questions = wizard && wizard.categoriaActual && Array.isArray(wizard.categoriaActual.preguntas)
        ? wizard.categoriaActual.preguntas
        : [];
    const question = questions.find(item => item.id === id);
    if (!wizard || !question) return;

    if (rawValue === '' || rawValue === null || rawValue === undefined) {
        delete wizard.respuestas[id];
        window.sigeSincronizarAfectadosNumericos();
        return;
    }

    const config = question.numero || {};
    let value = Number(rawValue);
    if (!Number.isFinite(value)) {
        delete wizard.respuestas[id];
        return;
    }
    const minimum = question.tipo === 'sino_numero'
        ? Math.max(1, Number.isFinite(Number(config.min)) ? Number(config.min) : 1)
        : (Number.isFinite(Number(config.min)) ? Number(config.min) : null);
    if (minimum !== null) value = Math.max(minimum, value);
    if (Number.isFinite(Number(config.max))) value = Math.min(Number(config.max), value);
    wizard.respuestas[id] = value;

    const input = document.getElementById(`wizard-num-${id}`);
    if (input && Number(input.value) !== value) input.value = String(value);
    window.sigeSincronizarAfectadosNumericos();
};

window.sigeCumplePreguntaWizard = function(question, answers) {
    if (!question) return false;
    if (question.tipo !== 'numero' && question.tipo !== 'derivada' && question.tipo !== 'sino_numero') {
        return answers[question.id] === true;
    }

    const config = question.numero || {};
    const sourceId = config.derivadaDe || question.id;
    const value = Number(answers[sourceId]);
    const threshold = Number(config.umbral);
    if (!Number.isFinite(value) || !Number.isFinite(threshold)) return false;

    if (config.operador === 'lte') return value <= threshold;
    if (config.operador === 'lt') return value < threshold;
    if (config.operador === 'gt') return value > threshold;
    if (config.operador === 'eq') return value === threshold;
    return value >= threshold;
};

window.filtrarAgenciasPorMunicipio = function(agSugeridas) {
    let agFinales = [];
    let mun = document.getElementById('gest-municipio') ? document.getElementById('gest-municipio').value.toUpperCase().trim() : "";
    
    // El entorno forma parte de la ubicación exacta del expediente.
    let entornoWizard = document.getElementById('wizard-entorno') ? document.getElementById('wizard-entorno').value.toUpperCase().trim() : "";
    let esCap = (mun === "MADRID" || mun === "MADRID CAPITAL");
    let esViaPublica = (entornoWizard.includes("VÍA PÚBLICA") || entornoWizard.includes("VIA PUBLICA"));

    agSugeridas.forEach(ag => { 
        let a = ag.toUpperCase().trim();
        if (a === "POLICIA") { 
            agFinales.push(esCap ? "P. NACIONAL" : "GUARDIA CIVIL"); 
            if (esCap) agFinales.push("P. MUNICIPAL MADRID");
        } else if (a === "SANITARIOS") {
            // SAMUR solo si es Capital Y el menú marca Vía Pública
            if (esCap && esViaPublica) {
                agFinales.push("SAMUR-PC"); 
            } else {
                agFinales.push("SUMMA 112"); 
            }
        } else if (a === "BOMBEROS") {
            agFinales.push(esCap ? "BOMBEROS AYTO" : "BOMBEROS C.M");
        } else if (a.includes("TRÁFICO") || a.includes("TRAFICO") || a === "GCT") {
            agFinales.push(esCap ? "P. MUNICIPAL MADRID" : "GUARDIA CIVIL"); 
        } else if (TODAS_LAS_AGENCIAS_112.includes(normalizarAgencia112(a))) {
            agFinales.push(normalizarAgencia112(a)); 
        }
    });
    return [...new Set(agFinales.map(normalizarAgencia112))];
};

window.tipificacionRequiereAfectados = function(category, result) {
    return !!(result && result.requiereAfectados === true);
};

window.actualizarAfectadosWizard = function() {
    const input = document.getElementById('wizard-affected-count');
    if (!input || !window.estadoWizard) return;
    const value = Math.floor(Number(input.value));
    const numericMinimum = Math.floor(Number(window.estadoWizard.afectadosDesdeNumericos || 0));
    const manualValue = Number.isFinite(value) && value > 0 ? value : 0;
    const resolved = Math.min(999, Math.max(manualValue, numericMinimum));
    window.estadoWizard.numeroAfectados = resolved > 0 ? resolved : '';
    if (input.value !== '' && window.estadoWizard.numeroAfectados !== '') input.value = String(window.estadoWizard.numeroAfectados);
};

window.resetAfectadosWizard = function() {
    const panel = document.getElementById('wizard-affected-panel');
    const input = document.getElementById('wizard-affected-count');
    if (panel) panel.classList.add('hidden');
    if (input) {
        input.value = '';
        input.required = false;
    }
};

window.validarAfectadosWizard = function(showError) {
    if (!window.estadoWizard || window.estadoWizard.requiereAfectados !== true) return true;
    window.actualizarAfectadosWizard();
    const valid = Number(window.estadoWizard.numeroAfectados) >= 1;
    if (!valid && showError && typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion('Indica el numero de personas afectadas antes de continuar.', 'error');
    }
    return valid;
};

window.evaluarRespuestasWizard = function() {
    const category = window.estadoWizard && window.estadoWizard.categoriaActual;
    const questions = category && Array.isArray(category.preguntas) ? category.preguntas : [];
    const numericConfirmations = window.estadoWizard.confirmacionesNumericas || {};
    const unanswered = questions.filter(question => {
        if (question.tipo === 'derivada') return false;
        const answer = window.estadoWizard.respuestas[question.id];
        if (question.tipo === 'numero') return false;
        if (question.tipo === 'sino_numero') return typeof numericConfirmations[question.id] !== 'boolean';
        return typeof answer !== 'boolean';
    });
    if (unanswered.length > 0) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(`Falta responder ${unanswered.length} pregunta${unanswered.length === 1 ? '' : 's'} del triaje.`, 'error');
        }
        return;
    }

    const missingQuantities = questions.filter(question => question.tipo === 'sino_numero'
        && numericConfirmations[question.id] === true
        && (!Number.isFinite(Number(window.estadoWizard.respuestas[question.id]))
            || Number(window.estadoWizard.respuestas[question.id]) < 1));
    if (missingQuantities.length > 0) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('Indica el numero de personas antes de calcular la prioridad.', 'error');
        }
        const firstInput = document.getElementById(`wizard-num-${missingQuantities[0].id}`);
        if (firstInput) firstInput.focus();
        return;
    }

    const candidates = questions
        .map((question, index) => ({ question, index }))
        .filter(item => item.question.resultadoSi
            && window.sigeCumplePreguntaWizard(item.question, window.estadoWizard.respuestas))
        .sort((left, right) => {
            const leftPriority = Number(left.question.resultadoSi.prioridad);
            const rightPriority = Number(right.question.resultadoSi.prioridad);
            const safeLeft = Number.isFinite(leftPriority) ? leftPriority : 9;
            const safeRight = Number.isFinite(rightPriority) ? rightPriority : 9;
            return safeLeft - safeRight || right.index - left.index;
        });
    const primaryResult = candidates.length ? candidates[0].question.resultadoSi : null;
    
    if (!primaryResult) {
        // AQUÍ USAMOS LA NOTIFICACIÓN NATIVA
        window.mostrarNotificacion("Debe responder 'SÍ' o introducir un valor que cumpla alguna condición.", "error");
        return; 
    }

    const matchedResults = candidates.map(item => item.question.resultadoSi);
    const res = {
        ...primaryResult,
        agencias: [...new Set(matchedResults.flatMap(result => Array.isArray(result.agencias) ? result.agencias : []))],
        requiereAfectados: matchedResults.some(result => result.requiereAfectados === true)
    };
    window.estadoWizard.resultadoActual = res;
    window.estadoWizard.requiereAfectados = window.tipificacionRequiereAfectados(category, res);
    const affectedPanel = document.getElementById('wizard-affected-panel');
    const affectedInput = document.getElementById('wizard-affected-count');
    if (affectedPanel) affectedPanel.classList.toggle('hidden', !window.estadoWizard.requiereAfectados);
    if (affectedInput) {
        affectedInput.required = window.estadoWizard.requiereAfectados;
        affectedInput.value = window.estadoWizard.numeroAfectados || '';
    }

    const priority = window.sigeNormalizarPrioridad(res.prioridad);
    window.sigeSeleccionarPrioridad(priority);
    const priorityBox = document.getElementById('wizard-header-priority') || document.getElementById('tip-header-priority');
    if (priorityBox) {
        priorityBox.className = 'w-56 border-l-2 border-black flex items-center justify-center bg-white transition-colors duration-300';
        priorityBox.dataset.priority = priority;
    }

    ['wizard-paso-2', 'wizard-fase-2'].forEach(id => { let e = document.getElementById(id); if(e){e.classList.add('hidden'); e.classList.remove('flex');} });
    ['wizard-paso-3', 'wizard-fase-3'].forEach(id => { let e = document.getElementById(id); if(e){e.classList.remove('hidden'); e.classList.add('flex');} });

    window.tituloBaseWizard = res.subcategoria || "INCIDENTE";
    let titleEl = document.getElementById('wizard-header-title') || document.getElementById('tip-header-title');
    if (titleEl) titleEl.textContent = window.tituloBaseWizard;

    let instEl = document.getElementById('wizard-instructions-text') || document.getElementById('wizard-instrucciones-texto');
    if (instEl) instEl.innerHTML = `<span class="font-black">GENERAL:</span> ${window.estadoWizard.categoriaActual.instruccionesGenerales}<br><span class="font-black text-red-600">ESPECÍFICO:</span> ${res.instruccionesEspecificas}`;

    window.estadoWizard.agenciasOriginales = res.agencias || [];
    window.estadoWizard.agenciasSeleccionadas = window.filtrarAgenciasPorMunicipio(window.estadoWizard.agenciasOriginales);
    
    if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard();
    window.finalizarWizard();
};

window.actualizarTituloWizard = function() {
    if (typeof window.actualizarEntornoWizard === 'function') window.actualizarEntornoWizard();
};
window.renderizarBadgesAgenciasWizard = function() {
    const tbody = document.getElementById('seneca-view-states');
    const legacy = document.getElementById('wizard-agencies-list') || document.getElementById('wizard-agencias-badge');
    const agencies = [...new Set(((window.estadoWizard && window.estadoWizard.agenciasSeleccionadas) || [])
        .map(normalizarAgencia112)
        .filter(agency => agency && agency !== 'Madrid 112'))];

    if (legacy) legacy.innerHTML = '';
    if (!tbody) return;
    if (!agencies.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center italic text-slate-500 py-4">Esperando propuesta de agencias...</td></tr>';
        return;
    }

    const operator = String((document.getElementById('lbl-operador-activo') || document.getElementById('agent-name') || {}).textContent || 'OPERADOR 112').trim();
    const time = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid' });
    tbody.innerHTML = agencies.map(agency => `
        <tr class="border-b border-slate-300 h-5 sige-agency-proposal-row" data-agency="${sigeEscape(agency)}">
            <td class="border-r border-slate-300 p-0 text-center"><img class="sige-agency-logo" src="img/${sigeLogoAgencia(agency)}" alt=""></td>
            <td class="border-r border-slate-300 px-0.5 py-0 font-bold text-center text-blue-800 text-[9px] uppercase truncate" title="${sigeEscape(agency)}">${sigeEscape(agency)}</td>
            <td class="border-r border-slate-300 p-0 text-center bg-[#fff2a8] border-[#b58b00] text-[8px] font-black uppercase">PROPUESTA</td>
            <td class="border-r border-slate-300 px-0.5 py-0 text-center text-slate-700 text-[8px] uppercase font-bold truncate" title="${sigeEscape(operator)}">${sigeEscape(operator)}</td>
            <td class="p-0 text-center font-mono text-[8px] text-slate-600">${sigeEscape(time)}</td>
        </tr>`).join('');
    window.sigeSelectedAgency = null;
    if (typeof window.sigeRenderAgencyStateControl === 'function') window.sigeRenderAgencyStateControl('');
};
window.toggleAgenciaWizard = function(ag, c) { if(c) { if(!window.estadoWizard.agenciasSeleccionadas.includes(ag)) window.estadoWizard.agenciasSeleccionadas.push(ag); } else window.estadoWizard.agenciasSeleccionadas = window.estadoWizard.agenciasSeleccionadas.filter(a=>a!==ag); window.renderizarBadgesAgenciasWizard(); window.finalizarWizard(); };

window.finalizarWizard = function() {
    let tit = window.tituloBaseWizard || "PULSE PARA TIPIFICAR";
    window.tipificacionActual = tit;
    let cAg = document.getElementById('gest-agencias');
    if(cAg) { cAg.querySelectorAll('input[type="checkbox"]').forEach(c=>c.checked=false); window.estadoWizard.agenciasSeleccionadas.forEach(ag=>{let chk = cAg.querySelector(`input[type="checkbox"][value="${ag}"]`); if(chk) chk.checked = true;}); }
    ['cascada-cat', 'cascada-pt', 'cascada-sg', 'cascada-vic'].forEach(id => { let i = document.getElementById(id); if(!i){i=document.createElement('input'); i.type='hidden'; i.id=id; document.body.appendChild(i);} i.value = "COMPLETADO"; });
};



// =================================================================
// PARCHES DE EMERGENCIA (BOTONES Y CRASHEOS)
// =================================================================

// 1. ESCUDO ANTI-CRASHEO (Arregla el Cannot read properties of null 'value')
window.actualizarEntornoWizard = function() {
    let elEntorno = document.getElementById('wizard-entorno');
    if (!elEntorno) return;

    // Si el operador cambia el entorno, recalculamos las agencias propuestas.
    if (window.estadoWizard && window.estadoWizard.agenciasOriginales) {
        window.estadoWizard.agenciasSeleccionadas = window.filtrarAgenciasPorMunicipio(window.estadoWizard.agenciasOriginales);
        if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard();
    }

    if (typeof window.finalizarWizard === 'function') window.finalizarWizard();
};

window.actualizarTituloWizard = window.actualizarEntornoWizard;

// 2. RECUPERAR EL BOTÓN (Arregla abrirModificarAgencias is not a function)
window.abrirModificarAgencias = function() {
    let ed = document.getElementById('wizard-agencies-editor'); 
    if(!ed) return;
    
    if (ed.classList.contains('hidden')) {
        ed.classList.remove('hidden');
        
        // Si por algún motivo se borró la lista, la creamos al vuelo por seguridad
        let listaSegura = TODAS_LAS_AGENCIAS_112;
        
        ed.innerHTML = listaSegura.map(ag => `<label class="flex items-center gap-1 text-[9px] font-bold bg-white px-1.5 py-1 border border-slate-300 rounded cursor-pointer hover:bg-blue-50 transition-colors"><input type="checkbox" value="${ag}" ${window.estadoWizard.agenciasSeleccionadas.includes(ag) ? 'checked' : ''} onchange="window.toggleAgenciaWizard('${ag}', this.checked)">${ag}</label>`).join('');
    } else { 
        ed.classList.add('hidden'); 
    }
};

// 3. PERMITIR MARCAR Y DESMARCAR (El motor interno del botón)
window.toggleAgenciaWizard = function(ag, isChk) {
    if (isChk) { 
        if (!window.estadoWizard.agenciasSeleccionadas.includes(ag)) window.estadoWizard.agenciasSeleccionadas.push(ag); 
    } else { 
        window.estadoWizard.agenciasSeleccionadas = window.estadoWizard.agenciasSeleccionadas.filter(a => a !== ag); 
    }
    
    if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard(); 
    if (typeof window.finalizarWizard === 'function') window.finalizarWizard();
};

window.enviarComentarioTAS = function() {
    let idAviso = typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : window.tasAbiertoId;
    const input = document.getElementById('tas-new-comment');
    const text = input ? input.value.trim() : '';
    if (!idAviso || !text) return;

    const now = new Date();
    const clientId = `tas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const operatorElement = document.getElementById('agent-name');
    const agencySelector = document.getElementById('tas-mi-agencia');
    const agency = (agencySelector && agencySelector.value)
        || window.agenciaTASOperativa
        || (typeof window.tasAgenciaDesdePerfilLogin === 'function' ? window.tasAgenciaDesdePerfilLogin(window.agenciaTASActual) : 'Madrid 112');
    const localComment = {
        clientId,
        time: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid' }),
        dateTime: `${now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Madrid' })} ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid' })}`,
        author: operatorElement ? String(operatorElement.innerText || operatorElement.textContent || '').trim() : agency,
        agency,
        type: 'general',
        text
    };

    const listas = [];
    if (Array.isArray(window.avisosTASLocal)) listas.push(window.avisosTASLocal);
    if (Array.isArray(window.registro112Local)) listas.push(window.registro112Local);
    listas.forEach(lista => {
        const aviso = lista.find(a => String(a.id) === String(idAviso));
        if (!aviso) return;
        let nData = typeof tasParseNotas === 'function' ? tasParseNotas(aviso) : { states: {}, log: [] };
        if (!nData.states) nData.states = {};
        if (!Array.isArray(nData.log)) nData.log = [];
        if (!nData.log.some(entry => entry.clientId === clientId)) nData.log.push(localComment);
        aviso.notas = JSON.stringify(nData);
        aviso.seguimiento = aviso.notas;
    });

    if (typeof window.renderSeguimiento === 'function') window.renderSeguimiento(idAviso, 'tas-comments-body');
    if (window.avisoEnEdicionId && String(window.avisoEnEdicionId) === String(idAviso) && typeof window.renderSeguimiento === 'function') {
        window.renderSeguimiento(idAviso, 'gest-seguimiento-log');
    }

    fetch(`https://${GetParentResourceName()}/addTASComment`, {
        method: 'POST',
        body: JSON.stringify({ id: idAviso, comment: { text, clientId, agency } })
    }).catch(() => {});

    if (input) {
        input.value = '';
        input.focus();
    }
};

window.modificarTipificacionWizard = function() {
    ['wizard-paso-2', 'wizard-fase-2', 'wizard-paso-3', 'wizard-fase-3'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.classList.add('hidden');
            element.classList.remove('flex');
        }
    });

    ['wizard-paso-1', 'wizard-fase-1'].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.classList.remove('hidden');
    });

    const agenciesEditor = document.getElementById('wizard-agencies-editor');
    if (agenciesEditor) agenciesEditor.classList.add('hidden');

    const search = document.getElementById('wizard-search');
    if (search) {
        search.value = '';
        requestAnimationFrame(() => search.focus());
    }

    const results = document.getElementById('wizard-resultados-global');
    if (results) results.classList.add('hidden');

    const title = document.getElementById('tip-header-title') || document.getElementById('wizard-header-title');
    if (title) title.innerText = 'PULSE PARA TIPIFICAR';
};

window.volverBuscadorWizard = function() {
    window.modificarTipificacionWizard();
};



// =================================================================
//  MOTOR DE FINALIZACIÓN BLINDADO 
// =================================================================

window.finalizarWizard = function() {
    try {
        let tituloFinal = window.tituloBaseWizard || "PULSE PARA TIPIFICAR";

        let prioBox = document.getElementById('wizard-header-priority') || document.getElementById('tip-header-priority');
        const prioritySelect = document.getElementById('wizard-priority-select');
        let prioridadFinal = prioritySelect ? prioritySelect.value : (prioBox ? prioBox.dataset.priority : window.prioridadActual);
        window.sigeSeleccionarPrioridad(prioridadFinal || '1');
        if (typeof window.actualizarAfectadosWizard === 'function') window.actualizarAfectadosWizard();
        const numeroAfectados = window.estadoWizard && window.estadoWizard.numeroAfectados
            ? String(window.estadoWizard.numeroAfectados)
            : '0';

        // ESTO ES LO QUE DESBLOQUEA EL ENVÍO AL TAS 
        window.tipificacionActual = tituloFinal;

        // Marcamos las casillas ocultas de las agencias para el sistema antiguo
        let contenedorAgencias = document.getElementById('gest-agencias');
        if (contenedorAgencias) {
            contenedorAgencias.querySelectorAll('input[type="checkbox"]').forEach(chk => chk.checked = false);
            
            if (window.estadoWizard && window.estadoWizard.agenciasSeleccionadas) {
                window.estadoWizard.agenciasSeleccionadas.forEach(ag => {
                    let checkboxAgencia = contenedorAgencias.querySelector(`input[type="checkbox"][value="${ag}"]`);
                    if (checkboxAgencia) checkboxAgencia.checked = true;
                });
            }
        }

        // Creamos los inputs fantasma para que la tablet no crashee al emitir
        ['cascada-cat', 'cascada-pt', 'cascada-sg', 'cascada-vic'].forEach(id => {
            let inputFantasma = document.getElementById(id);
            if (!inputFantasma) {
                inputFantasma = document.createElement('input');
                inputFantasma.type = 'hidden';
                inputFantasma.id = id;
                document.body.appendChild(inputFantasma);
            }
            inputFantasma.value = (id === 'cascada-vic') ? numeroAfectados : "COMPLETADO";
        });

        void 0;
        
        // Efecto visual opcional si tienes un botón de finalizar a la vista
        let btnFinalizar = document.getElementById('btn-finalizar-wizard');
        if (btnFinalizar) {
            btnFinalizar.innerHTML = '<i class="fa-solid fa-check mr-1"></i> TIPIFICADO';
            btnFinalizar.classList.remove('bg-blue-600', 'hover:bg-blue-500');
            btnFinalizar.classList.add('bg-green-600', 'hover:bg-green-500');
        }

    } catch (e) {
        void 0;
        alert("Error al finalizar. Mira el F8.");
    }
};


// =================================================================
//  RECEPTOR DE EVENTOS LUA (SINCRO EN TIEMPO REAL CON SIGE)
// =================================================================

window.addEventListener('message', function(event) {
    let data = event.data;

    // Escuchamos el chivatazo de Lua cuando una agencia cambia su estado
    if (data.action === "actualizarEstadoAgencia") {
        // data.idAviso -> El ID del expediente (ej: EXP-20260609-0001)
        // data.agencia -> Ej: "SUMMA 112"
        // data.nuevoEstado -> Objeto con { estado, comentario, cambio, operador }

        // 1. Buscamos el aviso en la memoria de la tablet
        let aviso = null;
        if (typeof window.registro112Local !== 'undefined') {
            aviso = window.registro112Local.find(a => a.id === data.idAviso);
        }
        if (!aviso && typeof window.avisosTASLocal !== 'undefined') {
            aviso = window.avisosTASLocal.find(a => a.id === data.idAviso);
        }

        if (aviso) {
            let nData = { states: {} };
            try { 
                let parsed = JSON.parse(aviso.notas || aviso.seguimiento); 
                if (parsed) nData = parsed; 
            } catch(e) {}
            
            if (!nData.states) nData.states = {};
            
            // 2. Sobreescribimos la memoria con el estado fresco que llega del servidor
            nData.states[data.agencia] = data.nuevoEstado;
            let stringActualizado = JSON.stringify(nData);
            aviso.notas = stringActualizado;
            aviso.seguimiento = stringActualizado; // Sincronizamos ambas variables por seguridad

            // 3. MAGIA VISUAL: Si el operador tiene ABIERTA esta misma ficha en SÉNECA, repintamos la tabla
            if (window.avisoEnEdicionId === data.idAviso) {
                if (typeof window.renderEstadosSeneca === 'function') {
                    window.renderEstadosSeneca(data.idAviso);
                }
                // 🔴 AÑADIMOS LA BITÁCORA AQUÍ
                if (typeof window.renderSeguimiento === 'function') {
                    window.renderSeguimiento(data.idAviso, 'gest-seguimiento-log');
                }
            }
        }
    }
});


// =================================================================
// RENDERIZADO DE TABLA ESTADOS AGENCIAS (Botones pequeños y alineados)
// =================================================================
window.renderEstadosSeneca = function(id) {
    let aviso = null;
    if (typeof registro112Local !== 'undefined') aviso = registro112Local.find(a => a.id === id);
    if (!aviso && typeof avisosTASLocal !== 'undefined') aviso = avisosTASLocal.find(a => a.id === id);
    
    let tbody = document.getElementById('seneca-view-states'); 
    if(!aviso || !tbody) return;
    
    tbody.innerHTML = '';
    let nData = { states: {} };
    try {
        let crudo = aviso.notas || aviso.seguimiento;
        nData = (typeof crudo === 'string') ? JSON.parse(crudo) : crudo;
    } catch(e) {}
    
    let agencias = aviso.agencias;
    if (typeof agencias === 'string') {
        try { agencias = JSON.parse(agencias); } catch(e) { agencias = []; }
    }
    if (Array.isArray(agencias)) {
        agencias = [...new Set(agencias
            .map(normalizarAgencia112)
            .filter(agency => agency && agency !== 'Madrid 112'))];
    }
    if (!Array.isArray(agencias) || agencias.length === 0) {
         tbody.innerHTML = '<tr><td colspan="5" class="text-center italic text-slate-500 text-xs p-4">Esperando emisión del aviso...</td></tr>';
         return;
    }

    agencias.forEach(ag => {
        let st = nData.states[ag] || { estado: 'Pendiente', operador: 'SISTEMA', cambio: '--:--' };
        let stStyle = typeof getEstadoClass === 'function' ? getEstadoClass(st.estado) : "bg-[#ff6b6b] border-[#cc0000] text-black";
        
        // Acortamos un poco el texto si es larguísimo para que el botón no sea enorme
        let estadoTexto = st.estado;
        if (estadoTexto === "Pendiente de asignacion de recurso") estadoTexto = "PENDIENTE ASIGNACION";
        
        let tr = `
        <tr class="border-b border-slate-300 h-5">
            <td class="border-r border-slate-300 p-0 text-center">
                <img class="sige-agency-logo" src="img/${sigeLogoAgencia(ag)}" alt="">
            </td>
            <td class="border-r border-slate-300 px-0.5 py-0 font-bold text-center text-blue-800 text-[9px] uppercase truncate" title="${sigeEscape(ag)}">
                ${sigeEscape(ag)}
            </td>
            
            <td class="border-r border-slate-300 p-0 text-center ${stStyle} text-[8px] font-black uppercase truncate" title="${sigeEscape(estadoTexto)}">
                ${sigeEscape(estadoTexto)}
            </td>
            
            <td class="border-r border-slate-300 px-0.5 py-0 text-center text-slate-700 text-[8px] uppercase font-bold truncate" title="${sigeEscape(st.operador || aviso.operador || 'SISTEMA')}">
                ${sigeEscape(st.operador || aviso.operador || 'SISTEMA')}
            </td>

            <td class="p-0 text-center font-mono text-[8px] text-slate-600">
                ${sigeEscape(window.sigeHHMMSS(st.cambio))}
            </td>
            
        </tr>`;
        
        tbody.insertAdjacentHTML('beforeend', tr);
    });
};


window.limpiarFichaAbsoluta = function() {
    // 1. Vaciamos las cajas de texto y el buscador
    const cajas = ['gest-telf', 'gest-nombre', 'gest-calle', 'gest-numero', 'gest-block', 'gest-stair', 'gest-floor', 'gest-door', 'gest-acceso', 'gest-notas-op', 'gest-input-comentario', 'gest-municipio', 'gest-lugar', 'gest-id-origen', 'wizard-search'];
    cajas.forEach(id => {
        let el = document.getElementById(id);
        if (el) el.value = "";
    });

    // 2. Vaciamos los selectores (municipio, prioridad...)
    document.querySelectorAll('#seneca-area-crear select').forEach(select => {
        select.selectedIndex = 0;
    });

    window.tipificacionActual = null;
    window.sigeSeleccionarPrioridad('1');
    if (window.estadoWizard) { 
        window.estadoWizard.categoriaActual = null; 
        window.estadoWizard.respuestas = {}; 
        window.estadoWizard.confirmacionesNumericas = {};
        window.estadoWizard.agenciasSeleccionadas = []; 
        window.estadoWizard.resultadoActual = null;
        window.estadoWizard.requiereAfectados = false;
        window.estadoWizard.numeroAfectados = '';
        window.estadoWizard.afectadosDesdeNumericos = 0;
    }
    if (typeof window.resetAfectadosWizard === 'function') window.resetAfectadosWizard();
    
    // AÑADE ESTAS DOS LÍNEAS AQUÍ:
    window.incidentesVinculados = [];
    window.sigeAssociationDate = '';
    if(typeof window.renderizarVinculados === 'function') window.renderizarVinculados();

    // 3. RESETEO VISUAL PROFUNDO DEL WIZARD (Instrucciones, Agencias, Títulos)
    let titulo = document.getElementById('tip-header-title') || document.getElementById('wizard-header-title');
    if (titulo) titulo.innerText = "PULSE PARA TIPIFICAR";

    let prioridad = document.getElementById('tip-header-priority') || document.getElementById('wizard-header-priority');
    if (prioridad) prioridad.className = "w-56 border-l-2 border-black flex items-center justify-center bg-white transition-colors duration-300";

    let instrucciones = document.getElementById('wizard-instructions-text') || document.getElementById('wizard-instrucciones-texto');
    if (instrucciones) instrucciones.innerHTML = "";

    let agenciasWizard = document.getElementById('wizard-agencies-list') || document.getElementById('wizard-agencias-badge');
    if (agenciasWizard) agenciasWizard.innerHTML = "";

    // 4. FORZAR LAS FASES: Ocultar la Fase 2 y 3, mostrar la Fase 1
    ['wizard-paso-2', 'wizard-fase-2', 'wizard-paso-3', 'wizard-fase-3'].forEach(id => { 
        let el = document.getElementById(id); 
        if(el) { el.classList.add('hidden'); el.classList.remove('flex', 'flex-col'); } 
    });
    ['wizard-paso-1', 'wizard-fase-1'].forEach(id => { 
        let el = document.getElementById(id); 
        // Tu fase 1 usaba p-3, la mostramos quitando el hidden
        if(el) el.classList.remove('hidden'); 
    });

    // Reset de memoria interna
    window.tipificacionActual = null;
    window.sigeSeleccionarPrioridad('1');
    if (window.estadoWizard) { 
        window.estadoWizard.categoriaActual = null; 
        window.estadoWizard.respuestas = {}; 
        window.estadoWizard.confirmacionesNumericas = {};
        window.estadoWizard.agenciasSeleccionadas = []; 
        window.estadoWizard.resultadoActual = null;
        window.estadoWizard.requiereAfectados = false;
        window.estadoWizard.numeroAfectados = '';
        window.estadoWizard.afectadosDesdeNumericos = 0;
    }
    if (typeof window.resetAfectadosWizard === 'function') window.resetAfectadosWizard();

    // 5. VACIADO DE TABLAS Y EXPEDIENTE
    let logDiv = document.getElementById('gest-seguimiento-log'); 
    if (logDiv) logDiv.innerHTML = '<div class="italic text-slate-400 text-center mt-2">Esperando apertura...</div>';
    
    // Tabla Estados Agencias
    let tablaEstados = document.getElementById('seneca-view-states'); 
    if (tablaEstados) tablaEstados.innerHTML = '';

    // ID del Expediente arriba a la derecha
    let idDiv = document.getElementById('gest-incidente-id'); 
    if (idDiv) idDiv.innerText = "---";

    window.avisoEnEdicionId = null; 
    window.avisoEnEdicionDesdeBD = false;

    // 6. Desbloqueo general
    document.querySelectorAll('#seneca-area-crear input, #seneca-area-crear textarea, #seneca-area-crear select').forEach(el => {
        el.disabled = false;
        el.classList.remove('opacity-70', 'cursor-not-allowed', 'bg-gray-100');
    });

    // 7. RESTAURAR BOTÓN DE EMITIR (Quitar el "ENVIADO" y ponerlo azul)
    let btnSubmit = document.getElementById('btn-gest-enviar') || document.querySelector('button[onclick*="enviarFicha"]');
    if(btnSubmit) {
        btnSubmit.style.display = 'flex';
        btnSubmit.innerHTML = `<i class="fa-solid fa-satellite-dish mr-2"></i> EMITIR AL TAS`;
        btnSubmit.classList.remove('bg-green-600', 'hover:bg-green-500');
        btnSubmit.classList.add('bg-blue-700', 'hover:bg-blue-600');
    }

    // 8. Avisamos al operador
    if (typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("Ficha vaciada y sistema reiniciado.", "exito");
    }
};

window.finalizarFicha112 = window.limpiarFichaAbsoluta;


// =================================================================
// RENDERIZADO DEL TAS (CON ESCUDO ANTI-AVISOS CORRUPTOS)
// =================================================================
window.tasListMode = window.tasListMode || 'curso';

function tasParseNotas(aviso) {
    let nData = { states: {}, log: [] };
    try {
        const raw = aviso ? (aviso.notas || aviso.seguimiento) : null;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed) nData = parsed;
    } catch(e) {}
    if (!nData.states) nData.states = {};
    Object.keys(nData.states).forEach(key => {
        const normalized = typeof window.normalizarAgencia112 === 'function' ? window.normalizarAgencia112(key) : key;
        if (normalized !== key) {
            nData.states[normalized] = nData.states[normalized] || nData.states[key];
            delete nData.states[key];
        }
    });
    if (!nData.tas_states || typeof nData.tas_states !== 'object') nData.tas_states = {};
    Object.keys(nData.tas_states).forEach(key => {
        const normalized = typeof window.normalizarAgencia112 === 'function' ? window.normalizarAgencia112(key) : key;
        if (normalized !== key) {
            nData.tas_states[normalized] = nData.tas_states[normalized] || nData.tas_states[key];
            delete nData.tas_states[key];
        }
    });
    if (!Array.isArray(nData.log)) nData.log = [];
    return nData;
}

function tasPrioridadClass(prioridad) {
    const value = String(prioridad || '').trim().toUpperCase();
    if (value === '0' || value === 'P0') return 'bg-red-700 text-white';
    if (value === '1' || value === 'P1') return 'bg-orange-500 text-black';
    if (value === '2' || value === 'P2') return 'bg-yellow-300 text-black';
    if (value === '3' || value === 'P3') return 'bg-lime-400 text-black';
    return 'bg-white text-black';
}

function tasAgenciasAviso(aviso) {
    const raw = aviso && (aviso.agencias != null ? aviso.agencias : aviso.agencia);
    let ags = Array.isArray(raw) ? raw.slice() : [];
    if (typeof raw === 'string') {
        try { ags = JSON.parse(raw); }
        catch(e) { ags = raw.split(',').map(ag => ag.trim()).filter(Boolean); }
    }
    if (!Array.isArray(ags)) ags = [];
    return [...new Set(ags.map(ag => typeof window.normalizarAgencia112 === 'function' ? window.normalizarAgencia112(ag) : ag))];
}

window.TAS_ADDABLE_AGENCIES = [
    ...POLICE_AGENCIES_112,
    "SUMMA 112",
    "SAMUR-PC",
    "BOMBEROS AYTO",
    "BOMBEROS C.M"
];

function tasUnitList() {
    const db = typeof activeUnitsDB !== 'undefined' ? activeUnitsDB : window.activeUnitsDB;
    if (!db) return [];
    return Array.isArray(db) ? db.filter(Boolean) : Object.values(db).filter(Boolean);
}

function tasCleanText(value) {
    return String(value || '')
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function tasUnitMatchesAgency(unit, agency) {
    const ag = typeof window.normalizarAgencia112 === 'function' ? window.normalizarAgencia112(agency) : agency;
    const callsign = tasCleanText(unit && (unit.callsign || unit.indicativo || unit.recurso));
    const job = tasCleanText(unit && unit.job);
    const category = tasCleanText(unit && (unit.category || unit.categoria || unit.sector || unit.tipo));
    if (!callsign) return false;

    if (ag === "SUMMA 112") {
        return job === "AMBULANCE" && ((!callsign.startsWith("ALFA-8") && callsign.startsWith("ALFA")) || callsign.startsWith("UVI") || callsign.startsWith("VIR") || callsign.startsWith("UAD") || callsign.startsWith("ENF") || callsign.startsWith("PSICO") || callsign.startsWith("ECO") || callsign.startsWith("JEFE") || callsign.startsWith("SUMMA"));
    }
    if (ag === "SAMUR-PC") {
        return job === "AMBULANCE" && (callsign.startsWith("SAMUR") || callsign.startsWith("UPR") || callsign.startsWith("ALFA-8") || callsign.includes("CHARLY") || callsign.includes("DELTA") || callsign === "LIMA" || callsign.includes("FENIX") || callsign.includes("DEPA"));
    }
    if (ag === "BOMBEROS AYTO") {
        return job === "FIREFIGHTER" && (category.includes("AYTO") || callsign.includes("CO-") || callsign.includes("BO-") || callsign.includes("ET-") || callsign.includes("EM-") || callsign.includes("AP-") || callsign.includes("SR-") || callsign.includes("PARQUE 5") || callsign.includes("PARQUE 8") || callsign.includes("JOTA 01"));
    }
    if (ag === "BOMBEROS C.M") {
        return job === "FIREFIGHTER" && (category === "BOMBEROS C.M" || callsign.includes("41.") || callsign.includes("47.") || callsign.includes("PARQUE 41") || callsign.includes("PARQUE 47") || callsign.includes("GERA") || callsign.includes("HD.") || callsign.includes("46.38") || callsign.includes("J-3.") || callsign.includes("J-2."));
    }
    return false;
}

window.tasAgencyHasActiveResource = function(agency) {
    const normal = typeof window.normalizarAgencia112 === 'function'
        ? window.normalizarAgencia112(agency)
        : String(agency || '').trim();
    const availability = window.tasAgencyResourceAvailability;
    if (availability && typeof availability === 'object'
        && Object.prototype.hasOwnProperty.call(availability, normal)) {
        return availability[normal] === true;
    }
    return tasUnitList().some(unit => tasUnitMatchesAgency(unit, normal));
};

window.tasCloseModal = function(id) {
    const modal = document.getElementById(id);
    if (modal) modal.remove();
};

function tasSelectedAvisoId() {
    const candidates = [
        window.tasAbiertoId,
        (typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : null)
    ];

    const viewId = document.getElementById('tas-view-id');
    if (viewId) candidates.push(String(viewId.innerText || viewId.textContent || '').replace(/^INC-/i, ''));

    for (const value of candidates) {
        const id = String(value || '').trim();
        if (id && id !== '---' && id.toUpperCase() !== 'N/A') return id;
    }
    return '';
}
window.tasSelectedAvisoId = tasSelectedAvisoId;

function tasFindAvisoById(id) {
    const target = String(id || '').trim();
    if (!target) return null;
    const sources = [];
    if (Array.isArray(window.avisosTASLocal)) sources.push(...window.avisosTASLocal);
    if (typeof avisosTASLocal !== 'undefined' && Array.isArray(avisosTASLocal)) sources.push(...avisosTASLocal);
    if (Array.isArray(window.registro112Local)) sources.push(...window.registro112Local);
    if (typeof registro112Local !== 'undefined' && Array.isArray(registro112Local)) sources.push(...registro112Local);
    const seen = {};
    return sources.find(aviso => {
        if (!aviso) return false;
        const key = String(aviso.id || '').trim();
        if (!key || seen[key]) return false;
        seen[key] = true;
        return key === target;
    }) || null;
}
window.tasFindAvisoById = tasFindAvisoById;

function tasAgencyLogoImg(agency) {
    const logo = typeof sigeLogoAgencia === 'function'
        ? sigeLogoAgencia(agency)
        : ((typeof LOGOS_AGENCIAS !== 'undefined' && LOGOS_AGENCIAS[agency]) || 'logo112.png');
    return `<img src="img/${logo}" class="h-7 max-w-[34px] object-contain mx-auto" onerror="this.style.visibility='hidden'">`;
}

window.tasOpenAddAgencyModal = function() {
    const selectedId = tasSelectedAvisoId();
    const aviso = tasFindAvisoById(selectedId);
    if (!aviso) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Selecciona un aviso TAS.", "error");
        return;
    }
    window.tasCloseModal('tas-add-agency-modal');
    const actuales = tasAgenciasAviso(aviso);
    const addableAgencies = Array.isArray(window.TAS_ADDABLE_AGENCIES) ? window.TAS_ADDABLE_AGENCIES : [];
    const rows = addableAgencies.map(agency => {
        const normal = typeof window.normalizarAgencia112 === 'function' ? window.normalizarAgencia112(agency) : agency;
        const hasResource = typeof window.tasAgencyHasActiveResource === 'function' ? window.tasAgencyHasActiveResource(normal) : false;
        const already = actuales.includes(normal);
        const canAddWithoutResource = POLICE_AGENCIES_112.includes(normal);
        const disabled = already || (!hasResource && !canAddWithoutResource);
        const estado = already ? 'YA ANADIDA' : (hasResource ? 'RECURSO ACTIVO' : 'SIN RECURSO');
        const cls = disabled ? 'bg-[#d9d9d9] text-gray-500 cursor-not-allowed' : 'bg-[#0b4ea2] hover:bg-[#063b7b] text-white cursor-pointer';
        const stateCls = already ? 'bg-[#b7c7df] text-black' : (hasResource ? 'bg-[#b8f2a2] text-black' : 'bg-[#ffb3b3] text-black');
        return `<tr class="border-b border-gray-400 text-[11px] h-9 odd:bg-white even:bg-[#f2f2df]">
            <td class="p-1 border-r border-gray-300 w-11 text-center bg-[#e5e5e5]">${tasAgencyLogoImg(normal)}</td>
            <td class="p-1 border-r border-gray-300 text-black font-bold uppercase">${normal}</td>
            <td class="p-0 border-r border-gray-300 text-center w-36"><div class="${stateCls} h-full min-h-9 flex items-center justify-center px-1 font-bold">${estado}</div></td>
            <td class="p-1 text-center w-24"><button ${disabled ? 'disabled' : ''} onclick="window.tasAddAgencyToIncident('${String(aviso.id).replace(/'/g, "\\'")}', '${normal.replace(/'/g, "\\'")}')" class="${cls} border border-gray-700 px-3 py-1 text-[10px] font-bold w-full">ANADIR</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" class="p-3 text-center text-gray-500 italic">No hay agencias configuradas para anadir.</td></tr>';

    document.body.insertAdjacentHTML('beforeend', `
        <div id="tas-add-agency-modal" class="fixed inset-0 bg-black/40 z-[99999] flex items-center justify-center">
            <div class="bg-[#d4d0c8] border-2 border-gray-800 w-[620px] max-h-[75vh] flex flex-col shadow-2xl">
                <div class="bg-[#0b4ea2] text-white text-[12px] font-bold px-2 py-1 flex justify-between">
                    <span>ANADIR AGENCIAS AL EXPEDIENTE ${aviso.id}</span>
                    <button onclick="window.tasCloseModal('tas-add-agency-modal')" class="bg-[#d4d0c8] text-black border border-gray-800 px-2 leading-none">X</button>
                </div>
                <div class="px-2 py-1 text-[11px] text-black border-b border-gray-600 bg-[#ece9d8]">
                    Se pueden añadir agencias policiales al expediente aunque no tengan recursos disponibles.
                </div>
                <div class="p-2 overflow-auto custom-scrollbar">
                    <table class="w-full border-collapse bg-white border border-gray-500">
                        <thead class="bg-gray-300 text-black text-[10px] uppercase"><tr><th class="p-1"></th><th class="p-1 text-left">Agencia</th><th class="p-1">Estado gestor</th><th class="p-1">Accion</th></tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>
        </div>
    `);
};

window.tasAddAgencyToIncident = function(id, agency) {
    fetch(`https://${GetParentResourceName()}/tasAddAgencyToIncident`, {
        method: 'POST',
        body: JSON.stringify({ id, agency })
    }).catch(() => {});
    window.tasCloseModal('tas-add-agency-modal');
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Agencia enviada al expediente.", "exito");
};

window.tasPlayAgencyAddedSound = function(agency) {
    if (!window.agenciaTASActual) return;
    const profile = window.agenciaTASActual || window.posicionActual || '';
    const allowed = typeof window.tasAllowedAgenciesForProfile === 'function'
        ? window.tasAllowedAgenciesForProfile(profile)
        : [];
    const canHear = !profile || String(profile).toUpperCase() === 'SALA 112'
        || (typeof window.tasAgencyMatches === 'function' && window.tasAgencyMatches(agency, allowed))
        || allowed.some(item => String(item || '').toUpperCase() === String(agency || '').toUpperCase());
    if (!canHear) return;
    if (typeof window.reproducirSonidoTAS === 'function') {
        window.reproducirSonidoTAS('agencia');
        return;
    }
    try {
        const audio = new Audio('sounds/notificacion.mp3');
        audio.volume = 0.7;
        audio.muted = false;
        audio.play().catch(() => {});
    } catch (_) {}
};

window.addEventListener('message', function(event) {
    const data = event.data || {};
    if (data.action === 'tas_agency_added') {
        window.tasPlayAgencyAddedSound(data.agency);
    }
});

window.tasOpenCallInfoModal = function() {
    const selectedId = tasSelectedAvisoId();
    const aviso = tasFindAvisoById(selectedId) || {};
    const nData = tasParseNotas(aviso);
    const origen = String(nData.origen_id || aviso.origen_id || '').trim();
    const originIdentifier = String(nData.origen_identifier || nData.identifier || aviso.origen_identifier || aviso.identifier || '').trim();
    const telefono = String(nData.telefono || aviso.telefono_alertante || '').trim();
    const nombre = String(nData.nombre || aviso.nombre_alertante || 'ANONIMO').trim();
    const all = []
        .concat(Array.isArray(window.avisosTASLocal) ? window.avisosTASLocal : [])
        .concat(Array.isArray(window.registro112Local) ? window.registro112Local : []);
    const seen = {};
    const llamadas = all.filter(item => {
        const notes = tasParseNotas(item);
        const itemIdentifier = String(notes.origen_identifier || notes.identifier || item.origen_identifier || item.identifier || '').trim();
        const sameIdentifier = originIdentifier && itemIdentifier === originIdentifier;
        const sameOrigin = origen && String(notes.origen_id || item.origen_id || '').trim() === origen;
        const samePhone = telefono && String(notes.telefono || item.telefono_alertante || '').trim() === telefono;
        const key = String(item.id || '') + '|' + String(notes.hora || item.hora || '');
        if ((!sameIdentifier && !sameOrigin && !samePhone) || seen[key]) return false;
        seen[key] = true;
        return true;
    }).slice(0, 40);

    const renderHistoryRows = (items) => items.map(item => {
        const notes = tasParseNotas(item);
        const src = String(notes.origen_id || item.origen_id || '').trim();
        const identifier = String(notes.origen_identifier || notes.identifier || item.origen_identifier || item.identifier || '').trim();
        const canRecall = /^\d+$/.test(src) || !!identifier;
        const hora = window.sigeHHMM ? window.sigeHHMM(notes.hora || item.hora || item.fecha) : (notes.hora || item.hora || '--:--');
        return `<tr class="border-b border-gray-300 text-[11px]">
            <td class="p-1 font-mono text-blue-900">${item.id || '---'}</td>
            <td class="p-1 text-center">${hora}</td>
            <td class="p-1 truncate">${item.tipo || 'NO TIPIFICADO'}</td>
            <td class="p-1 truncate">${tasUbicacionAviso(item, notes)}</td>
            <td class="p-1 text-center"><button ${canRecall ? '' : 'disabled'} onclick="window.tasRecallAlertante('${src}', '${identifier}')" class="bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 text-white border border-gray-700 px-2 py-1 text-[10px] font-bold">RELLAMAR</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" class="p-3 text-center text-gray-500 italic">Sin historial de llamadas para este alertante.</td></tr>';

    const rows = renderHistoryRows(llamadas);

    window.tasCloseModal('tas-call-info-modal');
    document.body.insertAdjacentHTML('beforeend', `
        <div id="tas-call-info-modal" class="fixed inset-0 bg-black/40 z-[99999] flex items-center justify-center">
            <div class="bg-[#d4d0c8] border-2 border-gray-800 w-[720px] max-h-[78vh] flex flex-col shadow-2xl">
                <div class="bg-[#0b4ea2] text-white text-[12px] font-bold px-2 py-1 flex justify-between">
                    <span>INFORMACION LLAMADA</span>
                    <button onclick="window.tasCloseModal('tas-call-info-modal')" class="bg-[#d4d0c8] text-black border border-gray-800 px-2 leading-none">X</button>
                </div>
                <div class="p-2 text-[11px] text-black grid grid-cols-[90px_1fr_90px_1fr] gap-1 border-b border-gray-600">
                    <b>Alertante</b><span>${nombre}</span>
                    <b>ID jugador</b><span>${origen || 'N/A'}</span>
                    <b>Telefono</b><span>${telefono || 'DESCONOCIDO'}</span>
                    <b>Expediente</b><span class="flex items-center justify-between gap-2">${aviso.id || '---'} <button ${(/^\d+$/.test(origen) || originIdentifier) ? '' : 'disabled'} onclick="window.tasRecallAlertante('${origen}', '${originIdentifier}')" class="bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 text-white border border-gray-700 px-2 py-0.5 text-[10px] font-bold">LLAMAR ALERTANTE</button></span>
                </div>
                <div class="p-2 overflow-auto custom-scrollbar">
                    <table class="w-full border-collapse bg-white border border-gray-500">
                        <thead class="bg-gray-300 text-black text-[10px] uppercase"><tr><th class="p-1 text-left">Exped.</th><th class="p-1">Hora</th><th class="p-1 text-left">Tipo</th><th class="p-1 text-left">Direccion</th><th class="p-1">Accion</th></tr></thead>
                        <tbody id="tas-call-info-history">${rows}</tbody>
                    </table>
                </div>
            </div>
        </div>
    `);

    fetch(`https://${GetParentResourceName()}/tasGetCallHistory`, {
        method: 'POST',
        body: JSON.stringify({ identifier: originIdentifier, origenId: origen, telefono })
    })
    .then(resp => resp.json())
    .then(result => {
        const body = document.getElementById('tas-call-info-history');
        if (!body || !result || !Array.isArray(result.rows)) return;
        body.innerHTML = renderHistoryRows(result.rows);
    })
    .catch(() => {});
};

window.tasRecallAlertante = function(sourceId, identifier = '') {
    const src = parseInt(sourceId, 10);
    if (!src && !identifier) return;
    fetch(`https://${GetParentResourceName()}/rellamadaOperador`, {
        method: 'POST',
        body: JSON.stringify({ sourceId: src || null, identifier })
    }).catch(() => {});
    window.tasCloseModal('tas-call-info-modal');
};

function tasEstadoTerminal(estado) {
    const value = String((estado && estado.estado) || estado || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
    return value.includes('no envio recurso') || value.includes('no aceptado') || value.includes('finalizado');
}

function tasAgenciasPerfilActual(aviso) {
    const perfil = window.agenciaTASActual || window.posicionActual || '';
    let permitidas = typeof window.tasAllowedAgenciesForProfile === 'function' ? window.tasAllowedAgenciesForProfile(perfil) : [];

    if (!permitidas.length && typeof currentJob !== 'undefined' && currentJob !== 'operador112') {
        permitidas = (typeof ALLOWED_AGENCIES !== 'undefined' && ALLOWED_AGENCIES[currentJob]) ? ALLOWED_AGENCIES[currentJob].slice() : [];
    }

    const agenciasAviso = aviso ? tasAgenciasAviso(aviso) : [];
    if (!agenciasAviso.length) return permitidas;
    if (!permitidas.length) return agenciasAviso;
    if (typeof window.tasPerfilMunicipioCompatible === 'function' && !window.tasPerfilMunicipioCompatible(perfil, aviso)) return [];

    return agenciasAviso.filter(agencia => {
        return typeof window.tasAgencyMatches === 'function'
            ? window.tasAgencyMatches(agencia, permitidas)
            : permitidas.includes(agencia);
    });
}

function tasAvisosPermitidos() {
    const raw = Array.isArray(window.avisosTASLocal) ? window.avisosTASLocal : (typeof avisosTASLocal !== 'undefined' ? avisosTASLocal : []);
    const base = raw.filter(aviso => {
        const notes = tasParseNotas(aviso);
        if (typeof window.mdtAvisoOcultoEnTas === 'function' && window.mdtAvisoOcultoEnTas(aviso, notes)) return false;
        return notes.borrador !== true
            && notes.archivado_sige !== true
            && !['BORRADOR', 'SIGE'].includes(String(notes.sige_status || '').toUpperCase());
    });
    const perfilActual = window.agenciaTASActual || window.posicionActual || '';
    if (perfilActual === 'SALA 112') return base.slice();

    if ((window.agenciaTASActual || window.posicionActual)) {
        return base.filter(aviso => tasAgenciasPerfilActual(aviso).length > 0);
    }

    if (typeof currentJob !== 'undefined' && currentJob === 'operador112') return base.slice();

    return base.filter(aviso => {
        const ags = tasAgenciasAviso(aviso);
        const permitidas = (typeof ALLOWED_AGENCIES !== 'undefined' && typeof currentJob !== 'undefined' ? ALLOWED_AGENCIES[currentJob] : []) || [];
        return ags.some(ag => permitidas.includes(ag));
    });
}

function tasEstadoAviso(aviso, nData) {
    let estadoMostrar = "Pendiente de asignacion de recurso";
    if (aviso && aviso.estado && aviso.estado !== "") estadoMostrar = aviso.estado;

    if (nData.tas_status) return nData.tas_status;

    const tasStates = nData.tas_states && typeof nData.tas_states === 'object' ? nData.tas_states : {};

    const selectAgencia = document.getElementById('tas-mi-agencia');
    const agenciaSeleccionada = selectAgencia && selectAgencia.value ? selectAgencia.value : (window.agenciaTASOperativa || '');
    if (agenciaSeleccionada && tasStates[agenciaSeleccionada] && tasStates[agenciaSeleccionada].estado) {
        return tasStates[agenciaSeleccionada].estado;
    }
    if (agenciaSeleccionada && nData.states[agenciaSeleccionada] && nData.states[agenciaSeleccionada].estado) {
        return nData.states[agenciaSeleccionada].estado;
    }

    const agenciasPerfil = tasAgenciasPerfilActual(aviso);
    for (let i = 0; i < agenciasPerfil.length; i++) {
        const tasState = tasStates[agenciasPerfil[i]];
        if (tasState && tasState.estado) return tasState.estado;
        const state = nData.states[agenciasPerfil[i]];
        if (state && state.estado) return state.estado;
    }

    if (typeof currentJob !== 'undefined' && currentJob === 'operador112' && nData.states["Madrid 112"] && nData.states["Madrid 112"].estado) {
        estadoMostrar = nData.states["Madrid 112"].estado;
    }

    if (typeof currentJob !== 'undefined' && currentJob !== 'operador112') {
        let myAgName = typeof JOB_CONFIG !== 'undefined' && JOB_CONFIG[currentJob] ? JOB_CONFIG[currentJob].tasName : null;
        if (myAgName && nData.states[myAgName] && nData.states[myAgName].estado) {
            estadoMostrar = nData.states[myAgName].estado;
        }
    }

    return estadoMostrar;
}

function tasDireccionValida(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    const normalized = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (
        normalized === 'sin ubicacion' ||
        normalized === 'sin direccion' ||
        normalized === 'sin via' ||
        normalized === 'ubicacion sige' ||
        normalized === 'ubicacion app' ||
        normalized === 'desconocida' ||
        normalized === 'desconocido' ||
        normalized === 'n/a' ||
        normalized === '---'
    ) {
        return '';
    }
    return text;
}

function tasUbicacionAviso(aviso, nData) {
    nData = nData || tasParseNotas(aviso);
    const directCandidates = [
        aviso && aviso.ubicacion,
        aviso && aviso.direccion,
        aviso && aviso.address,
        aviso && aviso.lugar,
        nData.ubicacion,
        nData.direccion,
        nData.calle,
        nData.lugar,
        nData.street,
        nData.sige_pos && nData.sige_pos.street,
        nData.gemma_pos && nData.gemma_pos.street,
        nData.gps && nData.gps.street,
        nData.gps_pos && nData.gps_pos.street,
        nData.coords && nData.coords.street,
        nData.coordenadas && nData.coordenadas.street
    ];

    for (const candidate of directCandidates) {
        const valid = tasDireccionValida(candidate);
        if (valid) return valid;
    }

    const coords = typeof tasCoordsAviso === 'function' ? tasCoordsAviso(aviso) : null;
    const street = coords ? tasDireccionValida(coords.street) : '';
    if (street) return street;
    if (coords && Number.isFinite(Number(coords.x)) && Number.isFinite(Number(coords.y))) {
        return `GPS ${Number(coords.x).toFixed(1)}, ${Number(coords.y).toFixed(1)}`;
    }

    return 'SIN UBICACION';
}

function tasEsEnCurso(aviso) {
    const nData = tasParseNotas(aviso);
    if (tasEstadoTerminal(nData.tas_status)) return false;

    const agenciasPerfil = tasAgenciasPerfilActual(aviso);
    let hasTasState = false;
    if (agenciasPerfil.length > 0 && nData.tas_states) {
        const conEstadoTas = agenciasPerfil.filter(agencia => nData.tas_states[agencia] && nData.tas_states[agencia].estado);
        hasTasState = conEstadoTas.length > 0;
        if (conEstadoTas.length > 0 && conEstadoTas.every(agencia => tasEstadoTerminal(nData.tas_states[agencia]))) {
            return false;
        }
    }
    if (!hasTasState && agenciasPerfil.length > 0 && nData.states) {
        const conEstado = agenciasPerfil.filter(agencia => nData.states[agencia] && nData.states[agencia].estado);
        if (conEstado.length > 0 && conEstado.every(agencia => tasEstadoTerminal(nData.states[agencia]))) {
            return false;
        }
    }

    return !tasEstadoTerminal(tasEstadoAviso(aviso, nData));
}

function tasActualizarTabs(base) {
    const curso = base.filter(tasEsEnCurso).length;
    const todos = base.length;
    const cCurso = document.getElementById('tas-count-curso');
    const cTodos = document.getElementById('tas-count-todos');
    if (cCurso) cCurso.innerText = `(${curso})`;
    if (cTodos) cTodos.innerText = `(${todos})`;

    const btnCurso = document.getElementById('tas-tab-en-curso');
    const btnTodos = document.getElementById('tas-tab-todos');
    if (btnCurso) {
        btnCurso.classList.toggle('bg-white', window.tasListMode !== 'todos');
        btnCurso.classList.toggle('text-red-700', window.tasListMode !== 'todos');
        btnCurso.classList.toggle('bg-[#d4d0c8]', window.tasListMode === 'todos');
        btnCurso.classList.toggle('text-slate-800', window.tasListMode === 'todos');
    }
    if (btnTodos) {
        btnTodos.classList.toggle('bg-white', window.tasListMode === 'todos');
        btnTodos.classList.toggle('text-red-700', window.tasListMode === 'todos');
        btnTodos.classList.toggle('bg-[#d4d0c8]', window.tasListMode !== 'todos');
        btnTodos.classList.toggle('text-slate-800', window.tasListMode !== 'todos');
    }
}

window.tasSetListMode = function(mode) {
    window.tasListMode = mode === 'todos' ? 'todos' : 'curso';
    if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();
};

function tasAvisoTimestamp(aviso) {
    const nData = tasParseNotas(aviso);
    const candidates = [
        aviso && aviso.fecha,
        aviso && aviso.created_at,
        aviso && aviso.createdAt,
        nData.created_at,
        nData.createdAt,
        nData.fecha_creacion,
        nData.fecha
    ];

    for (const candidate of candidates) {
        if (typeof candidate === 'number' && Number.isFinite(candidate)) {
            return candidate < 100000000000 ? candidate * 1000 : candidate;
        }
        const value = String(candidate || '').trim();
        let match = value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (match) {
            return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] || 0)).getTime();
        }
        match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (match) {
            return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]), Number(match[4]), Number(match[5]), Number(match[6] || 0)).getTime();
        }
    }

    const idDate = String(aviso && aviso.id || '').match(/I?(\d{4})(\d{2})(\d{2})-/i);
    return idDate ? new Date(Number(idDate[1]), Number(idDate[2]) - 1, Number(idDate[3])).getTime() : 0;
}

window.renderizarListaTAS = function() {
    const tableBody = document.getElementById('tas-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    let todosAvisos = tasAvisosPermitidos();
    tasActualizarTabs(todosAvisos);
    let misAvisos = window.tasListMode === 'todos' ? todosAvisos : todosAvisos.filter(tasEsEnCurso);

    // Si la lista está vacía
    if (misAvisos.length === 0) { 
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-gray-500 italic p-4">La bandeja de entrada del TAS está vacía.</td></tr>'; 
        let det = document.getElementById('tas-detail-view');
        if (det && typeof tasAbiertoId !== 'undefined' && tasAbiertoId !== null) {
            det.classList.add('opacity-50', 'pointer-events-none');
            window.tasAbiertoId = null;
        }
        return; 
    }

    // Ordenamos del más nuevo al más viejo
    misAvisos = misAvisos.map((aviso, index) => ({
        aviso,
        index,
        timestamp: tasAvisoTimestamp(aviso),
        sequence: parseInt(String(aviso.id || '').split('-').pop() || '0', 10) || 0
    })).sort((a, b) => b.timestamp - a.timestamp || b.sequence - a.sequence || a.index - b.index)
        .map(entry => entry.aviso);

    misAvisos.forEach(aviso => {
        let isSelected = typeof tasAbiertoId !== 'undefined' && String(tasAbiertoId) === String(aviso.id);
        let bgCls = isSelected ? "bg-red-50 border-y-2 border-red-400 font-bold" : "bg-white hover:bg-gray-100 border-b border-gray-300";
        let nData = tasParseNotas(aviso);
        let estadoMostrar = tasEstadoAviso(aviso, nData);
        let ubicacionMostrar = tasUbicacionAviso(aviso, nData);

        let stStyle = typeof getEstadoClass === 'function' ? getEstadoClass(estadoMostrar) : "bg-white border text-black font-bold";
        let colorPrio = "text-slate-800 font-bold";

        let html = `
        <tr onclick="abrirAvisoTAS('${aviso.id}')" class="${bgCls} cursor-pointer transition-colors">
            <td class="border-r border-gray-300 p-1.5 text-center font-mono text-[10px] font-black text-blue-800">${aviso.id}</td>
            <td class="border-r border-gray-300 p-1.5 text-center bg-gray-200 ${colorPrio}">${nData.prioridad || '-'}</td>
            <td class="border-r border-gray-300 p-1.5 text-center"><div class="px-1 py-0.5 rounded-sm ${stStyle} truncate text-[9px] uppercase shadow-sm">${estadoMostrar}</div></td>
            <td class="border-r border-gray-300 p-1.5 truncate max-w-[120px] text-[10px] uppercase font-bold text-slate-700">${aviso.tipo}</td>
            <td class="border-r border-gray-300 p-1.5 truncate max-w-[150px] text-[10px] uppercase">${ubicacionMostrar}</td>
            <td class="border-r border-gray-300 p-1.5 text-center text-[10px] uppercase">${nData.municipio || "MADRID"}</td>
            <td class="border-r border-gray-300 p-1.5 text-center font-mono text-[9px] text-slate-500">${window.sigeHoraLlamada(aviso, nData)}</td>
        </tr>`;
        tableBody.insertAdjacentHTML('beforeend', html);
    });

    // Limpieza de panel si el aviso seleccionado se ha borrado/finalizado
    if (typeof tasAbiertoId !== 'undefined' && tasAbiertoId !== null) {
        let sigueVivo = todosAvisos.some(a => String(a.id) === String(tasAbiertoId));
        if (!sigueVivo) {
            let det = document.getElementById('tas-detail-view');
            if (det) det.classList.add('opacity-50', 'pointer-events-none');
            window.tasAbiertoId = null;
        }
    }
};


// =================================================================
// RENDERIZADO DE COMENTARIOS
// =================================================================
function sigeAvisosPorId(idAviso) {
    const encontrados = [];
    const listas = [];

    if (typeof registro112Local !== 'undefined' && Array.isArray(registro112Local)) listas.push(registro112Local);
    if (typeof avisosTASLocal !== 'undefined' && Array.isArray(avisosTASLocal)) listas.push(avisosTASLocal);
    if (Array.isArray(window.registro112Local)) listas.push(window.registro112Local);
    if (Array.isArray(window.avisosTASLocal)) listas.push(window.avisosTASLocal);

    listas.forEach(lista => {
        const aviso = lista.find(item => String(item.id) === String(idAviso));
        if (aviso && !encontrados.includes(aviso)) encontrados.push(aviso);
    });
    return encontrados;
}

function sigeCommentSortTimestamp(value, incidentBase) {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value < 100000000000 ? value * 1000 : value;
    }

    const raw = String(value || '').trim();
    let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (match) {
        return new Date(
            Number(match[1]), Number(match[2]) - 1, Number(match[3]),
            Number(match[4] || 0), Number(match[5] || 0), Number(match[6] || 0)
        ).getTime();
    }

    match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (match) {
        return new Date(
            Number(match[3]), Number(match[2]) - 1, Number(match[1]),
            Number(match[4] || 0), Number(match[5] || 0), Number(match[6] || 0)
        ).getTime();
    }

    match = raw.match(/(?:^|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s|$)/);
    if (match) {
        const base = Number(incidentBase) || 0;
        if (base > 0) {
            const date = new Date(base);
            date.setHours(Number(match[1]), Number(match[2]), Number(match[3] || 0), 0);
            return date.getTime();
        }
        return ((Number(match[1]) * 3600) + (Number(match[2]) * 60) + Number(match[3] || 0)) * 1000;
    }

    return Number(incidentBase) || 0;
}

window.renderSeguimiento = function(idAviso, containerId) {
    const tbody = document.getElementById(containerId);
    if (!tbody) return;

    const aviso = sigeAvisosPorId(idAviso)[0];
    if (!aviso) {
        tbody.innerHTML = '<tr><td colspan="11" class="sige-comments-empty">Expediente no disponible.</td></tr>';
        return;
    }

    let nData = { states: {}, log: [] };
    try {
        const raw = aviso.notas || aviso.seguimiento;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed) nData = parsed;
    } catch(e) {}
    if (!nData.states) nData.states = {};
    if (!Array.isArray(nData.log)) nData.log = [];

    const incidentBase = tasAvisoTimestamp(aviso);
    const messages = nData.log.map((item, index) => ({
        agency: item.agency || sigeAgenciaDesdeAutor(item.author),
        time: window.sigeHHMMSS(item.time || item.dateTime),
        author: item.author || 'SISTEMA',
        text: item.text || '',
        type: String(item.type || 'general').toLowerCase(),
        generatedBy: item.generatedBy || '',
        questions: Array.isArray(item.questions) ? item.questions : [],
        affectedCount: item.affectedCount,
        callCode: item.callCode || aviso.id || '',
        ani: item.ani || '',
        an: item.an || '',
        pu: item.pu || '',
        e: item.e || '',
        sortAt: sigeCommentSortTimestamp(
            item.dateTime || item.fecha_hora || item.createdAt || item.timestamp || item.time,
            incidentBase
        ),
        sortIndex: index
    })).filter(item => item.text);

    const legacyComment = String(nData.comentarios_op || '').trim();
    if (legacyComment && !messages.some(message => message.text === legacyComment)) {
        messages.push({
            agency: 'Madrid 112',
            time: window.sigeHHMMSS(window.sigeHoraLlamada(aviso, nData)),
            author: aviso.operador || 'OPERADOR 112',
            text: legacyComment,
            type: 'general',
            callCode: aviso.id || '',
            ani: '',
            an: '',
            pu: '',
            e: '',
            sortAt: sigeCommentSortTimestamp(window.sigeHoraLlamada(aviso, nData), incidentBase),
            sortIndex: nData.log.length
        });
    }

    messages.sort((left, right) => left.sortAt - right.sortAt || left.sortIndex - right.sortIndex);

    if (!messages.length) {
        tbody.innerHTML = '<tr><td colspan="11" class="sige-comments-empty">Sin comentarios todavía.</td></tr>';
        return;
    }

    if (!window.sigeVisibleCommentsByContainer) window.sigeVisibleCommentsByContainer = {};
    window.sigeVisibleCommentsByContainer[containerId] = messages;
    tbody.innerHTML = messages.map((message, index) => {
        const isTipification = message.type === 'tipificacion' || message.type === 'tipificación';
        const isStateChange = message.type === 'estado' || message.type === 'state';
        const isAttachedCall = message.generatedBy === 'sige-attached-call'
            || /^Se adjunta llamada\b/i.test(String(message.text || ''));
        const typeLabel = isTipification ? 'TIPIFICACION' : (isStateChange ? 'ESTADO' : 'GENERAL');
        const messageContent = isAttachedCall
            ? `<button type="button" class="sige-attached-call-link" onclick="window.sigeOpenAttachedCall('${sigeEscape(containerId)}', ${index})">Se adjunta llamada</button>`
            : `<span class="sige-chat-message">${sigeEscape(message.text)}</span>`;
        return `
            <tr class="sige-chat-row ${isTipification ? 'sige-chat-tipification' : ''}">
                <td><img class="sige-agency-logo" src="img/${sigeLogoAgencia(message.agency)}" alt=""></td>
                <td title="${sigeEscape(message.agency)}">${sigeEscape(message.agency)}</td>
                <td title="${sigeEscape(message.time)}">${sigeEscape(message.time)}</td>
                <td title="${sigeEscape(message.author)}">${sigeEscape(message.author)}</td>
                <td title="${sigeEscape(message.text)}">${messageContent}</td>
                <td>${sigeEscape(message.callCode)}</td>
                <td>${sigeEscape(message.ani)}</td>
                <td>${sigeEscape(message.an)}</td>
                <td>${sigeEscape(message.pu)}</td>
                <td>${sigeEscape(message.e)}</td>
                <td class="sige-comments-type">${typeLabel}</td>
            </tr>`;
    }).join('');

    requestAnimationFrame(() => {
        const scroll = document.getElementById('sige-comments-scroll');
        if (scroll) scroll.scrollTop = scroll.scrollHeight;
    });
};

window.sigeCloseAttachedCall = function() {
    const modal = document.getElementById('sige-attached-call-modal');
    if (modal) modal.remove();
};

window.sigeOpenAttachedCall = function(containerId, index) {
    const messages = window.sigeVisibleCommentsByContainer && window.sigeVisibleCommentsByContainer[containerId];
    const message = Array.isArray(messages) ? messages[index] : null;
    if (!message) return;
    window.sigeCloseAttachedCall();

    const questions = Array.isArray(message.questions) ? message.questions : [];
    const questionRows = questions.length
        ? questions.map((item, itemIndex) => `
            <tr>
                <td>${itemIndex + 1}</td>
                <td>${sigeEscape(item.question || '')}</td>
                <td class="sige-attached-answer">${sigeEscape(item.answer || '---')}</td>
            </tr>`).join('')
        : `<tr><td colspan="3" class="sige-attached-call-legacy">${sigeEscape(message.text || 'Sin detalle de preguntas.')}</td></tr>`;
    const affected = message.affectedCount !== null && message.affectedCount !== undefined
        ? `<div class="sige-attached-call-affected"><strong>Personas afectadas:</strong> ${sigeEscape(message.affectedCount)}</div>`
        : '';

    document.body.insertAdjacentHTML('beforeend', `
        <div id="sige-attached-call-modal" class="sige-dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="sige-attached-call-title">
            <section class="sige-dialog-window sige-attached-call-dialog">
                <header class="sige-dialog-titlebar">
                    <strong id="sige-attached-call-title">Llamada adjunta</strong>
                    <button type="button" onclick="window.sigeCloseAttachedCall()" aria-label="Cerrar">&times;</button>
                </header>
                <div class="sige-attached-call-meta">
                    <span><strong>Expediente:</strong> ${sigeEscape(message.callCode || '---')}</span>
                    <span><strong>Operador:</strong> ${sigeEscape(message.author || '---')}</span>
                    <span><strong>Hora:</strong> ${sigeEscape(message.time || '--:--')}</span>
                </div>
                <div class="sige-attached-call-scroll">
                    <table class="sige-attached-call-table">
                        <thead><tr><th>N.&ordm;</th><th>Pregunta</th><th>Respuesta</th></tr></thead>
                        <tbody>${questionRows}</tbody>
                    </table>
                </div>
                ${affected}
                <footer class="sige-dialog-actions">
                    <button type="button" class="primary" onclick="window.sigeCloseAttachedCall()">Cerrar</button>
                </footer>
            </section>
        </div>`);
};

window.enviarComentarioSige = function(inputId = 'gest-input-comentario') {
    const input = document.getElementById(inputId) || document.getElementById('gest-input-comentario');
    const idElement = document.getElementById('gest-incidente-id');
    const id = idElement ? String(idElement.innerText || '').trim() : '';
    const text = input ? input.value.trim() : '';

    if (!id || id === 'RESERVANDO...' || id === 'CREANDO...' || id === '---' || !window.avisoEnEdicionId) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Emite primero el expediente antes de escribir comentarios.', 'error');
        return;
    }
    if (!text) return;

    const now = new Date();
    const clientId = `sige-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const operatorElement = document.getElementById('lbl-operador-activo') || document.getElementById('agent-name');
    const localComment = {
        clientId,
        time: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid' }),
        dateTime: `${now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Madrid' })} ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid' })}`,
        author: operatorElement ? String(operatorElement.innerText || operatorElement.textContent || '').trim() : 'OPERADOR 112',
        agency: typeof window.sigeAgenciaOperativaActual === 'function'
            ? window.sigeAgenciaOperativaActual()
            : 'Madrid 112',
        type: 'general',
        text
    };

    sigeAvisosPorId(id).forEach(aviso => {
        let nData = { states: {}, log: [] };
        try {
            const parsed = typeof aviso.notas === 'string' ? JSON.parse(aviso.notas) : aviso.notas;
            if (parsed) nData = parsed;
        } catch(e) {}
        if (!nData.states) nData.states = {};
        if (!Array.isArray(nData.log)) nData.log = [];
        if (!nData.log.some(entry => entry.clientId === clientId)) nData.log.push(localComment);
        aviso.notas = JSON.stringify(nData);
        aviso.seguimiento = aviso.notas;
    });

    window.renderSeguimiento(id, 'gest-seguimiento-log');
    fetch(`https://${GetParentResourceName()}/addTASComment`, {
        method: 'POST',
        body: JSON.stringify({ id, comment: { text, clientId } })
    }).catch(() => {});
    input.value = '';
    input.focus();
};



// =================================================================
//  SELECTOR DE EXPEDIENTE ASOCIADO
// =================================================================
window.incidentesVinculados = []; 

// 1. ABRIR LA LISTA DE SELECCIÓN (Adiós a la ventana gris fea)

window.vincularIncidenteNuevo = function() {
    let modalViejo = document.getElementById('modal-vincular-incidente');
    if (modalViejo) modalViejo.remove();

    let miId = document.getElementById('gest-incidente-id') ? document.getElementById('gest-incidente-id').innerText.trim() : "";

    let todosLosAvisos = [];
    let mapaIds = new Map();
    
    const añadirALista = (arrayAvisos) => {
        if(!arrayAvisos || !Array.isArray(arrayAvisos)) return;
        arrayAvisos.forEach(a => {
            // Filtramos: Que no sea el aviso actual, ni que esté ya vinculado
            if (!mapaIds.has(a.id) && String(a.id).trim() !== String(miId)) {
                mapaIds.set(a.id, true);
                todosLosAvisos.push(a);
            }
        });
    };

    // BÚSQUEDA DE MEMORIA EN MODO RADAR (Busca con y sin window)
    let memoriaSeneca = typeof registro112Local !== 'undefined' ? registro112Local : window.registro112Local;
    let memoriaTAS = typeof avisosTASLocal !== 'undefined' ? avisosTASLocal : window.avisosTASLocal;

    añadirALista(memoriaSeneca);
    añadirALista(memoriaTAS);

    todosLosAvisos.sort((a, b) => {
        let idA = parseInt(String(a.id).split('-').pop() || "0");
        let idB = parseInt(String(b.id).split('-').pop() || "0");
        return idB - idA;
    });

    let html = `
    <div id="modal-vincular-incidente" class="fixed inset-0 z-[999999] bg-slate-900 bg-opacity-60 flex justify-center items-center backdrop-blur-sm">
        <div class="bg-white rounded shadow-2xl w-[500px] flex flex-col overflow-hidden border border-slate-400">
            <!-- Cabecera -->
            <div class="bg-blue-800 text-white px-4 py-2 flex justify-between items-center border-b-2 border-blue-600">
                <span class="font-black text-[11px] uppercase tracking-wider"><i class="fa-solid fa-folder-open mr-2"></i>Seleccionar expediente asociado</span>
                <button onclick="document.getElementById('modal-vincular-incidente').remove()" class="hover:text-red-300 text-white font-bold transition"><i class="fa-solid fa-xmark text-lg"></i></button>
            </div>
            
            <!-- Buscador -->
            <div class="p-3 border-b border-slate-200 bg-slate-100">
                <input type="text" id="buscador-modal-vincular" placeholder="🔍 Buscar por ID, calle o tipificación..." class="w-full text-[11px] font-bold text-slate-700 p-2 border border-slate-300 rounded shadow-inner outline-none focus:border-blue-500 uppercase" onkeyup="window.filtrarModalVincular()">
            </div>

            <!-- Lista de Avisos -->
            <div id="lista-modal-vincular" class="max-h-[350px] overflow-y-auto p-2 flex flex-col gap-1.5 bg-slate-50">
                <button type="button" onclick="window.desvincularIncidente()" class="p-2 border border-slate-400 bg-slate-200 hover:bg-slate-300 text-left text-[10px] font-black uppercase">
                    <i class="fa-solid fa-ban mr-2 text-red-600"></i>Sin expediente asociado
                </button>
                ${todosLosAvisos.length === 0 ? '<div class="text-center text-slate-400 text-[10px] font-bold italic py-6">No hay expedientes disponibles para vincular.</div>' : ''}
                
                ${todosLosAvisos.map(a => `
                    <div class="item-vincular p-2.5 border border-slate-300 bg-white rounded shadow-sm hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all" onclick="window.confirmarVinculacion('${a.id}')" data-texto="${a.id} ${a.tipo} ${a.ubicacion}">
                        <div class="flex justify-between items-center mb-1">
                            <span class="font-black text-blue-900 text-[12px]">${a.id}</span>
                            <span class="text-[9px] bg-slate-200 border border-slate-300 text-slate-700 px-1.5 py-0.5 rounded uppercase font-black">${a.estado || 'ACTIVO'}</span>
                        </div>
                        <div class="text-[10px] text-slate-800 font-bold truncate uppercase">${a.tipo}</div>
                        <div class="text-[9px] text-slate-500 font-medium truncate mt-0.5 uppercase"><i class="fa-solid fa-location-dot mr-1"></i>${a.ubicacion}</div>
                    </div>
                `).join('')}
            </div>
        </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => {
        let buscador = document.getElementById('buscador-modal-vincular');
        if (buscador) buscador.focus();
    }, 100);
};

// 2. BUSCADOR EN TIEMPO REAL
window.filtrarModalVincular = function() {
    let texto = document.getElementById('buscador-modal-vincular').value.toLowerCase();
    let items = document.querySelectorAll('.item-vincular');
    items.forEach(el => {
        if (el.getAttribute('data-texto').toLowerCase().includes(texto)) {
            el.style.display = 'block';
        } else {
            el.style.display = 'none';
        }
    });
};

// 3. CONFIRMAR AL HACER CLIC EN UN AVISO DE LA LISTA
window.confirmarVinculacion = function(id) {
    if (id) {
        window.incidentesVinculados = [id];
        window.sigeAssociationDate = window.sigeNowDateTime();
        window.renderizarVinculados();
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion("Expediente " + id + " asociado. Se guardara al mantener o emitir la ficha.", "exito");
        }
    }
    // Cerramos la ventana
    let modal = document.getElementById('modal-vincular-incidente');
    if (modal) modal.remove();
};

// 4. BOTÓN [-] QUITAR VINCULACIÓN
window.desvincularIncidente = function() {
    window.incidentesVinculados = [];
    window.sigeAssociationDate = '';
    window.renderizarVinculados();
    const modal = document.getElementById('modal-vincular-incidente');
    if (modal) modal.remove();
};
// 5. BOTÓN [->] IR AL EXPEDIENTE
window.irAIncidenteVinculado = function(id) {
    if (typeof window.abrirEdicionAviso === 'function') {
        window.abrirEdicionAviso(id, true);
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Cargando expediente vinculado...", "info");
    }
};

// 6. DIBUJANTE DE LAS CAJITAS AZULES DEBAJO DEL BOTÓN

window.renderizarVinculados = function() {
    const caseField = document.getElementById('sige-associated-case');
    const typeField = document.getElementById('sige-associated-case-type');
    const dateField = document.getElementById('sige-associated-date');
    if (!caseField || !typeField || !dateField) return;

    const id = Array.isArray(window.incidentesVinculados) ? window.incidentesVinculados[0] : '';
    if (!id) {
        caseField.textContent = 'SIN ASOCIAR';
        typeField.textContent = '---';
        dateField.textContent = '--/--/---- --:--:--';
        return;
    }
    const records = [...(window.registro112Local || []), ...(window.avisosTASLocal || [])];
    const associated = records.find(item => String(item.id) === String(id));
    caseField.textContent = id;
    typeField.textContent = associated && associated.tipo ? associated.tipo : 'TIPIFICACION NO DISPONIBLE';
    typeField.title = typeField.textContent;
    dateField.textContent = window.sigeFormatDateTime(window.sigeAssociationDate);
};

// ====================================================
// SISTEMA DE LOGIN INDEPENDIENTE PARA EL T.A.S.
// ====================================================
window.agenciaTASActual = null;
window.tasMinimized = window.tasMinimized === true;

window.aplicarSesionTAS = function(agencia) {
    let agenciasOperativas = typeof window.tasAllowedAgenciesForProfile === 'function' ? window.tasAllowedAgenciesForProfile(agencia) : [];
    let agenciaOperativa = agenciasOperativas[0] || (typeof window.tasAgenciaDesdePerfilLogin === 'function' ? window.tasAgenciaDesdePerfilLogin(agencia) : agencia);
    window.agenciaTASActual = agencia;
    window.agenciaTASOperativa = agenciaOperativa;
    window.posicionActual = agencia;
    window.alertasSonorasActivas = true;
    if (typeof window.aplicarEstadoBotonAlertas === 'function') window.aplicarEstadoBotonAlertas();

    fetch(`https://${GetParentResourceName()}/registrarPosicion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posicion: agencia })
    }).catch(() => null);
    fetch(`https://${GetParentResourceName()}/pedirRegistro112`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    }).catch(() => null);
    
    let loginScreenTAS = document.getElementById('tas-login-screen');
    if(loginScreenTAS) {
        loginScreenTAS.style.opacity = '0';
        setTimeout(() => { 
            loginScreenTAS.classList.add('hidden'); 
            loginScreenTAS.style.opacity = '1'; 
        }, 300);
    }
    
    let lblAgency = document.getElementById('tas-agency-name');
    if(lblAgency) lblAgency.innerText = agencia;

    let selectMiAgencia = document.getElementById('tas-mi-agencia');
    if (selectMiAgencia) {
        const opcionesAgencia = agenciasOperativas.length ? agenciasOperativas : [agenciaOperativa];
        selectMiAgencia.innerHTML = opcionesAgencia.map(ag => `<option value="${ag}">${ag}</option>`).join('');
        selectMiAgencia.value = agenciaOperativa;
        if (typeof window.tasAplicarSelectorAgenciaFija === 'function') {
            window.tasAplicarSelectorAgenciaFija(agenciaOperativa, agenciaOperativa === 'Madrid 112' || opcionesAgencia.length > 1);
        }
    }

    if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();

    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("T.A.S. Iniciado como: " + agencia, "exito");
    }
};

window.seleccionarAgenciaTAS = function(agencia) {
    // 🛡️ EL PORTERO BLINDADO: Busca el trabajo en todas partes
    let miTrabajo = "desconocido";
    if (typeof window.currentJob !== 'undefined' && window.currentJob) {
        miTrabajo = window.currentJob;
    } else if (typeof currentJob !== 'undefined' && currentJob) {
        miTrabajo = currentJob;
    }

    let tienePermiso = false;
    const perfilesPorPlaca = Array.isArray(window.sigeSession && window.sigeSession.tasProfiles)
        ? window.sigeSession.tasProfiles
        : [];
    if (perfilesPorPlaca.includes(agencia)) tienePermiso = true;

    switch(agencia) {
        case 'SALA 112':
            if (miTrabajo === 'operador112') tienePermiso = true;
            break;
        case 'SUMMA EMER':
        case 'SUMMA URG':
        case 'SAMUR':
            if (miTrabajo === 'ambulance') tienePermiso = true;
            break;
        case 'BOMBEROS':
        case 'BOMB MADRID':
        case 'BOMBEROS C.M':
            if (miTrabajo === 'firefighter') tienePermiso = true;
            break;
    }

    // MODO DIOS DE EMERGENCIA: Si la tablet está bugeada y no lee trabajos, te deja probar
    if (miTrabajo === "desconocido") {
        void 0;
        tienePermiso = true;
    }

    // BLOQUEO DE ACCESO
    if (!tienePermiso) {
        if(typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(`DENEGADO: Tu trabajo [${miTrabajo}] no puede entrar aquí.`, "error");
        }
        return; 
    }

    fetch(`https://${GetParentResourceName()}/tasSetSession`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: agencia })
    })
    .then(resp => resp.json().catch(() => ({ ok: false, reason: "Respuesta TAS no valida." })))
    .then(result => {
        if (result && result.ok) {
            window.aplicarSesionTAS(agencia);
        } else if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion((result && result.reason) || "No se puede iniciar sesion en ese perfil TAS.", "error");
        }
    })
    .catch(() => {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Error al validar sesion TAS.", "error");
    });
};

window.cerrarSesionTAS = function() {
    window.tasMinimized = false;
    const tabletContainer = document.getElementById('tablet-container');
    if (tabletContainer) tabletContainer.classList.remove('tas-window-maximized');
    window.agenciaTASActual = null;
    window.agenciaTASOperativa = null;
    window.posicionActual = null;
    window.sigeSession.application = '';
    window.sigeSession.profile = '';
    const clearRequest = fetch(`https://${GetParentResourceName()}/tasClearSession`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    }).then(response => response.json().catch(() => ({ ok: false }))).catch(() => ({ ok: false }));
    fetch(`https://${GetParentResourceName()}/registrarPosicion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posicion: "DESCONECTADO" })
    }).catch(() => null);
    let loginScreenTAS = document.getElementById('tas-login-screen');
    if(loginScreenTAS) loginScreenTAS.classList.add('hidden');
    
    let lblAgency = document.getElementById('tas-agency-name');
    if(lblAgency) lblAgency.innerText = "AGENCIA OPERATIVA";
    clearRequest.finally(() => {
        if (typeof window.changeTab === 'function') window.changeTab('gestion112');
    });
};

window.volverASigeDesdeTAS = function() {
    window.cerrarSesionTAS();
};

window.minimizarTas = function() {
    window.tasMinimized = true;
    window.__tasPreserveOnTabChange = true;
    try {
        if (typeof window.changeTab === 'function') window.changeTab('home');
    } finally {
        window.__tasPreserveOnTabChange = false;
    }
};

window.maximizarTas = function() {
    const container = document.getElementById('tablet-container');
    if (container) container.classList.toggle('tas-window-maximized');
};

window.cerrarTas = function() {
    if (window.agenciaTASActual) {
        window.cerrarSesionTAS();
        return;
    }
    window.tasMinimized = false;
    const container = document.getElementById('tablet-container');
    if (container) container.classList.remove('tas-window-maximized');
    if (typeof window.changeTab === 'function') window.changeTab('home');
};



// =================================================================
//  SISTEMA DE GEOLOCALIZACIÓN Y MAPAS (LEAFLET)
// =================================================================
window.mapaGPS = null;
window.marcadorAlertante = null;

window.sigeGpsBounds = function() {
    return (window.gemma && Array.isArray(window.gemma.bounds))
        ? window.gemma.bounds
        : [[-5115.5, -6634.2], [9996.0, 5043.0]];
};

window.sigeGpsToMapPoint = function(coords) {
    if (typeof window.gemmaGtaToMapPoint === 'function') {
        return window.gemmaGtaToMapPoint(coords);
    }

    let x = Number(coords && coords.x);
    let y = Number(coords && coords.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

    let bounds = window.sigeGpsBounds();
    return [
        Math.max(bounds[0][0], Math.min(bounds[1][0], y)),
        Math.max(bounds[0][1], Math.min(bounds[1][1], x))
    ];
};

window.sigeEscapeHtml = function(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

window.sigePintarChinchetaPersona = function(coords) {
    if (!window.mapaGPS || !coords) return false;

    let punto = window.sigeGpsToMapPoint(coords);
    if (!punto) return false;

    window.coordenadasActualesGPS = Object.assign({}, window.coordenadasActualesGPS || {}, coords);

    if (window.marcadorAlertante) {
        window.mapaGPS.removeLayer(window.marcadorAlertante);
    }

    let texto = window.sigeEscapeHtml(coords.street || coords.nombre || coords.name || 'PERSONA');
    let icono = L.divIcon({
        className: 'sige-person-pin',
        iconSize: [28, 36],
        iconAnchor: [14, 33],
        html: `<span class="sige-person-pin-dot"></span><span class="sige-person-pin-label">${texto}</span>`
    });

    window.marcadorAlertante = L.marker(punto, { icon: icono, interactive: false }).addTo(window.mapaGPS);
    window.mapaGPS.setView(punto, 1);
    return true;
};

window.sigeActualizarCamposGpsReal = function(coords) {
    if (!coords) return;

    let inputCalle = document.getElementById('gest-calle');
    let indicador = document.getElementById('aviso-ubi-ok');
    let calleReal = coords.street || coords.calle || coords.nombre || '';
    if (indicador) {
        indicador.innerHTML = '<i class="fa-solid fa-check"></i> LOCALIZADO';
        indicador.className = 'text-[8px] text-green-600 font-bold uppercase flex items-center gap-1';
    }
    if (typeof window.validarUbicacion === 'function') window.validarUbicacion();
    return;

    if (inputCalle && calleReal && (!inputCalle.value || inputCalle.value === 'TRIANGULANDO SEÑAL...' || inputCalle.value === 'CALLE DESCONOCIDA')) {
        inputCalle.value = calleReal;
        inputCalle.disabled = false;
        if (inputCalle.classList) {
            inputCalle.classList.remove('animate-pulse', 'text-blue-600', 'bg-blue-50');
        }
    }

    if (indicador) {
        indicador.innerHTML = '<i class="fa-solid fa-check"></i> LOCALIZADO';
        indicador.className = 'text-[8px] text-green-600 font-bold uppercase flex items-center gap-1';
    }

    if (typeof window.validarUbicacion === 'function') window.validarUbicacion();
};

window.sigeSolicitarGpsRealUnico = function(fallbackCoords = null) {
    let indicador = document.getElementById('aviso-ubi-ok');

    if (indicador) {
        indicador.innerHTML = '<i class="fa-solid fa-satellite-dish animate-spin"></i> GPS...';
        indicador.className = 'text-[8px] text-blue-600 font-bold uppercase flex items-center gap-1';
    }

    if (typeof GetParentResourceName !== 'function') {
        if (fallbackCoords) window.sigePintarChinchetaPersona(fallbackCoords);
        return;
    }

    fetch(`https://${GetParentResourceName()}/sigeSolicitarGpsPersona`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    })
        .then(res => res.json())
        .then(data => {
            let x = Number(data && data.x);
            let y = Number(data && data.y);

            if (data && data.ok !== false && Number.isFinite(x) && Number.isFinite(y)) {
                data.origen = 'sige-real';
                window.sigePintarChinchetaPersona(data);
                window.sigeActualizarCamposGpsReal(data);
            } else if (fallbackCoords) {
                window.sigePintarChinchetaPersona(fallbackCoords);
            }
        })
        .catch(() => {
            if (fallbackCoords) window.sigePintarChinchetaPersona(fallbackCoords);
        })
        .finally(() => {
            if (window.mapaGPS) window.mapaGPS.invalidateSize();
        });
};

window.abrirMapaGPS = function(coordX = null, coordY = null) {
    let modal = document.getElementById('modal-gps-mapa');
    if (!modal) return;
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    setTimeout(() => {
        if (!window.mapaGPS) {
            window.mapaGPS = L.map('gps-map-container', {
                crs: L.CRS.Simple,
                minZoom: -2,
                maxZoom: 3,
                zoomControl: false 
            });

            // =========================================================
            //  CALIBRACIÓN 1:1 
            // =========================================================
            // Las esquinas matemáticas exactas de tu foto mapa.jpg
            // Formato: [[Sur_Y, Oeste_X], [Norte_Y, Este_X]]
            let bounds = window.sigeGpsBounds();
            
            L.imageOverlay('img/mapa.jpg', bounds).addTo(window.mapaGPS);
            window.mapaGPS.fitBounds(bounds);
        }

        let coordsDirectas = null;
        if (coordX !== null && coordY !== null) {
            coordsDirectas = { x: coordX, y: coordY, z: 0, street: 'UBICACION GPS' };
        } else if (window.coordenadasActualesGPS && Number.isFinite(Number(window.coordenadasActualesGPS.x)) && Number.isFinite(Number(window.coordenadasActualesGPS.y))) {
            coordsDirectas = window.coordenadasActualesGPS;
        }

        if (coordsDirectas) {
            window.sigePintarChinchetaPersona(coordsDirectas);
        } else if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('Sin señal GPS del alertante para esta llamada.', 'error');
        }

        window.mapaGPS.invalidateSize();
    }, 100);
};
window.cerrarMapaGPS = function() {
    let modal = document.getElementById('modal-gps-mapa');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};



// =================================================================
// 📡 SISTEMA DE RASTREO Y TRIANGULACIÓN DE SEÑAL
// =================================================================
window.memoriaGPSLlamadas = {};

window.contestarYTriangular = function(idLlamada, sourceId) {
    // 1.  Borramos la caja de la llamada de la pantalla al instante para que no se quede congelada
    let cajaLlamada = document.getElementById(`ring-${idLlamada}`);
    if (cajaLlamada) {
        cajaLlamada.remove();
        void 0;
    }

    // 2. Ejecutamos tu función original de llamada en línea con un escudo para que su error de classList no rompa nada
    try {
        if (typeof window.iniciarLlamadaEnLinea === 'function') {
            window.iniciarLlamadaEnLinea();
        }
    } catch(errLinea) {
        void 0;
    }

    // 3. Contestamos la llamada (Ejecutamos la orden hacia el Lua)
    try {
        if (typeof window.contestarLlamada === 'function') {
            window.contestarLlamada(idLlamada, sourceId);
        } else {
            fetch(`https://${GetParentResourceName()}/contestarLlamada`, {
                method: 'POST',
                body: JSON.stringify({ id: idLlamada, sourceId: sourceId })
            });
        }
    } catch (errorVoz) {
        void 0;
    }
    
    // 4. Buscamos los datos en la memoria secreta e iniciamos el GPS
    try {
        let datosGPS = window.memoriaGPSLlamadas[idLlamada];
        if (datosGPS) {
            setTimeout(() => {
                window.simularTriangulacion(datosGPS.calle, "MADRID", datosGPS.x, datosGPS.y);
            }, 100);
        }
    } catch (errorGPS) {
        void 0;
    }
};

// ==========================================================
// SIGE - Ficha operativa de agencias y llamadas incluidas
// ==========================================================
(function initSigeOperationalRecord() {
    const AGENCIES = [
        ...POLICE_AGENCIES_112,
        'SUMMA 112',
        'SAMUR-PC',
        'BOMBEROS AYTO',
        'BOMBEROS C.M'
    ];
    window.sigeSelectedAgency = null;
    window.sigePendingIncludedCall = null;
    window.sigeVisibleIncludedCalls = [];

    function parseNotes(aviso) {
        let notes = { states: {}, log: [], included_calls: [] };
        if (!aviso) return notes;
        try {
            const raw = aviso.notas || aviso.seguimiento;
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (parsed && typeof parsed === 'object') notes = parsed;
        } catch (_) {}
        if (!notes.states || typeof notes.states !== 'object') notes.states = {};
        if (!Array.isArray(notes.log)) notes.log = [];
        if (!Array.isArray(notes.included_calls)) notes.included_calls = [];
        return notes;
    }

    function agenciesFromRecord(aviso) {
        if (!aviso) return [];
        const raw = aviso.agencias != null ? aviso.agencias : aviso.agencia;
        let agencies = Array.isArray(raw) ? raw.slice() : [];
        if (typeof raw === 'string') {
            try { agencies = JSON.parse(raw); }
            catch (_) { agencies = raw.split(',').map(value => value.trim()).filter(Boolean); }
        }
        if (!Array.isArray(agencies)) agencies = [];
        return [...new Set(agencies
            .map(value => normalizarAgencia112(value))
            .filter(agency => agency && agency !== 'Madrid 112'))];
    }

    function currentIncidentId() {
        const label = document.getElementById('gest-incidente-id');
        const value = String(window.avisoEnEdicionId || (label && label.textContent) || '').trim();
        if (!value || value === '---' || value === 'CREANDO...' || value === 'RESERVANDO...') return '';
        return value;
    }

    function currentRecord(id = currentIncidentId()) {
        const found = typeof sigeAvisosPorId === 'function' ? sigeAvisosPorId(id) : [];
        return found[0] || null;
    }

    function writeNotesToLocalRecords(id, notes, agencies) {
        const encoded = JSON.stringify(notes);
        const unique = [...new Set((agencies || [])
            .map(value => normalizarAgencia112(value))
            .filter(agency => agency && agency !== 'Madrid 112'))];
        const records = typeof sigeAvisosPorId === 'function' ? sigeAvisosPorId(id) : [];
        records.forEach(aviso => {
            aviso.notas = encoded;
            aviso.seguimiento = encoded;
            if (agencies) {
                aviso.agencias = unique.slice();
                aviso.agencia = JSON.stringify(unique);
            }
        });
        return records;
    }

    function operatorName() {
        const element = document.getElementById('lbl-operador-activo') || document.getElementById('agent-name');
        return String((element && element.textContent) || 'OPERADOR 112').trim() || 'OPERADOR 112';
    }

    function nowTime() {
        return new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Madrid'
        });
    }

    function nowDateTime() {
        return new Date().toLocaleString('es-ES', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            timeZone: 'Europe/Madrid'
        });
    }

    function stateHistoryRows(id, agency) {
        const body = document.getElementById('sige-agency-state-history-body');
        if (!body) return;
        const notes = parseNotes(currentRecord(id));
        const rows = notes.log.filter(entry => {
            return String(entry.type || '').toLowerCase() === 'estado'
                && normalizarAgencia112(entry.agency) === normalizarAgencia112(agency);
        }).slice(-4).reverse();

        if (!rows.length) {
            body.innerHTML = '<tr><td colspan="4">Sin cambios registrados</td></tr>';
            return;
        }

        body.innerHTML = rows.map(entry => `
            <tr>
                <td title="${sigeEscape(entry.dateTime || entry.time || '')}">${sigeEscape(entry.dateTime || entry.time || '--:--')}</td>
                <td title="${sigeEscape(entry.previousState || '---')}">${sigeEscape(entry.previousState || '---')}</td>
                <td title="${sigeEscape(entry.state || entry.text || '---')}">${sigeEscape(entry.state || entry.text || '---')}</td>
                <td title="${sigeEscape(entry.author || 'SISTEMA')}">${sigeEscape(entry.author || 'SISTEMA')}</td>
            </tr>`).join('');
    }

    window.sigeRenderAgencyStateControl = function(id = currentIncidentId()) {
        const label = document.getElementById('sige-selected-agency-name');
        const actions = document.getElementById('sige-agency-state-actions');
        const selected = window.sigeSelectedAgency;
        const canOperate = !window.sigePuedeOperar || window.sigePuedeOperar();

        if (!selected) {
            if (label) {
                label.textContent = 'Seleccione una agencia en la tabla superior';
                label.parentElement && label.parentElement.classList.remove('has-selection');
            }
            if (actions) actions.classList.add('hidden');
            stateHistoryRows(id, '');
            return;
        }

        if (label) {
            label.textContent = selected;
            label.parentElement && label.parentElement.classList.add('has-selection');
        }
        if (actions) actions.classList.toggle('hidden', !canOperate);
        stateHistoryRows(id, selected);
    };

    const originalRenderStates = window.renderEstadosSeneca;
    window.renderEstadosSeneca = function(id) {
        if (typeof originalRenderStates === 'function') originalRenderStates(id);
        const aviso = currentRecord(id);
        const agencies = agenciesFromRecord(aviso);
        const tbody = document.getElementById('seneca-view-states');
        if (!tbody || !agencies.length) {
            window.sigeSelectedAgency = null;
            window.sigeRenderAgencyStateControl(id);
            return;
        }

        if (window.sigeSelectedAgency && !agencies.includes(window.sigeSelectedAgency)) {
            window.sigeSelectedAgency = null;
        }

        Array.from(tbody.querySelectorAll('tr')).forEach((row, index) => {
            const agency = agencies[index];
            if (!agency) return;
            row.classList.add('sige-agency-row');
            row.dataset.agency = agency;
            row.classList.toggle('is-selected', agency === window.sigeSelectedAgency);
            row.onclick = function() {
                window.sigeSelectedAgency = agency;
                Array.from(tbody.querySelectorAll('.sige-agency-row')).forEach(item => {
                    item.classList.toggle('is-selected', item.dataset.agency === agency);
                });
                window.sigeRenderAgencyStateControl(id);
            };
        });
        window.sigeRenderAgencyStateControl(id);
    };

    window.sigeUpdateSelectedAgencyState = function(nextState) {
        const id = currentIncidentId();
        const agency = window.sigeSelectedAgency;
        const aviso = currentRecord(id);
        if (!id || !agency || !aviso) return;
        if (window.sigePuedeOperar && !window.sigePuedeOperar()) return;

        const notes = parseNotes(aviso);
        const previous = notes.states[agency] && notes.states[agency].estado
            ? notes.states[agency].estado
            : 'Sin estado';
        const time = nowTime();
        const author = operatorName();
        const clientId = `sige-state-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const state = {
            agencia: agency,
            estado: nextState,
            comentario: nextState === 'Asignado' ? 'Estados reiniciados desde SIGE' : 'Estado actualizado desde SIGE',
            cambio: time,
            tiempo: time,
            operador: author,
            clientId
        };
        notes.states[agency] = state;
        notes.tas_states = notes.tas_states && typeof notes.tas_states === 'object' ? notes.tas_states : {};
        notes.tas_states[agency] = state;
        notes.log.push({
            clientId,
            time,
            dateTime: nowDateTime(),
            author,
            agency,
            type: 'estado',
            previousState: previous,
            state: nextState,
            text: `${agency}: ${previous} -> ${nextState}`,
            callCode: id
        });
        writeNotesToLocalRecords(id, notes);

        fetch(`https://${GetParentResourceName()}/cambiarEstadoTAS`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ id, estado: state })
        }).catch(() => {});

        window.renderEstadosSeneca(id);
        window.renderSeguimiento(id, 'gest-seguimiento-log');
        if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();
    };

    window.sigeBindAgencyStateActions = function() {
        document.querySelectorAll('#sige-agency-state-actions button[data-state]').forEach(button => {
            if (button.dataset.sigeStateBound === 'true') return;
            button.dataset.sigeStateBound = 'true';
            button.addEventListener('click', () => window.sigeUpdateSelectedAgencyState(button.dataset.state));
        });
    };
    window.sigeBindAgencyStateActions();

    function closeAgencyEditor() {
        const modal = document.getElementById('sige-agency-editor-modal');
        if (modal) modal.remove();
    }
    window.sigeCloseAgencyEditor = closeAgencyEditor;

    window.abrirModificarAgencias = function() {
        closeAgencyEditor();
        const aviso = currentRecord();
        const notes = parseNotes(aviso);
        const alreadyEmitted = aviso && String(notes.sige_status || '').toUpperCase() === 'TAS';
        let selected = alreadyEmitted
            ? agenciesFromRecord(aviso)
            : ((window.estadoWizard && window.estadoWizard.agenciasSeleccionadas) || []).map(normalizarAgencia112);
        selected = [...new Set(selected.filter(agency => agency && agency !== 'Madrid 112'))];

        const options = AGENCIES.map((agency, index) => `
            <label class="sige-agency-editor-option">
                <img src="img/${sigeLogoAgencia(agency)}" alt="">
                <span><input type="checkbox" data-sige-agency-index="${index}" ${selected.includes(agency) ? 'checked' : ''} onchange="this.closest('.sige-agency-editor-option').querySelector('small').textContent=this.checked?'ACTIVADA':'DISPONIBLE'"> ${sigeEscape(agency)}</span>
                <small>${selected.includes(agency) ? 'ACTIVADA' : 'DISPONIBLE'}</small>
            </label>`).join('');

        document.body.insertAdjacentHTML('beforeend', `
            <div id="sige-agency-editor-modal" class="sige-agency-editor-overlay">
                <div class="sige-agency-editor-window" role="dialog" aria-modal="true" aria-label="Modificar agencias">
                    <div class="sige-agency-editor-titlebar">
                        <span>A\u00d1ADIR O MODIFICAR AGENCIAS</span>
                        <button type="button" onclick="window.sigeCloseAgencyEditor()">X</button>
                    </div>
                    <div class="sige-agency-editor-copy">Seleccione las agencias operativas que intervienen en el expediente.</div>
                    <div class="sige-agency-editor-list">
                        ${options}
                    </div>
                    <div class="sige-agency-editor-actions">
                        <button type="button" onclick="window.sigeCloseAgencyEditor()">Cancelar</button>
                        <button type="button" onclick="window.sigeApplyAgencyEditor()">Aceptar</button>
                    </div>
                </div>
            </div>`);
    };

    window.sigeApplyAgencyEditor = function() {
        const modal = document.getElementById('sige-agency-editor-modal');
        if (!modal) return;
        const selected = Array.from(modal.querySelectorAll('input[data-sige-agency-index]:checked'))
            .map(input => AGENCIES[Number(input.dataset.sigeAgencyIndex)])
            .filter(Boolean);
        if (!window.estadoWizard) window.estadoWizard = { categoriaActual: null, respuestas: {}, agenciasSeleccionadas: [] };
        window.estadoWizard.agenciasSeleccionadas = selected.slice();
        if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard();
        if (typeof window.finalizarWizard === 'function') window.finalizarWizard();

        const id = currentIncidentId();
        const aviso = currentRecord(id);
        const recordNotes = parseNotes(aviso);
        const alreadyEmitted = aviso && String(recordNotes.sige_status || '').toUpperCase() === 'TAS';
        if (id && aviso && alreadyEmitted) {
            const allAgencies = selected.slice();
            const notes = recordNotes;
            const allowed = new Set(allAgencies);
            Object.keys(notes.states).forEach(agency => {
                if (!allowed.has(normalizarAgencia112(agency))) delete notes.states[agency];
            });
            if (notes.tas_states && typeof notes.tas_states === 'object') {
                Object.keys(notes.tas_states).forEach(agency => {
                    if (!allowed.has(normalizarAgencia112(agency))) delete notes.tas_states[agency];
                });
            }
            allAgencies.forEach(agency => {
                const currentState = String(notes.states[agency] && notes.states[agency].estado || '').trim().toUpperCase();
                if (!notes.states[agency] || currentState === 'PROPUESTA') {
                    const available = typeof window.tasAgencyHasActiveResource === 'function'
                        ? window.tasAgencyHasActiveResource(agency)
                        : false;
                    notes.states[agency] = {
                        agencia: agency,
                        estado: available ? 'Asignado' : 'No envio recurso',
                        comentario: available ? 'Agencia anadida desde SIGE' : 'Sin personal operativo en la categoria',
                        cambio: nowTime(),
                        operador: operatorName()
                    };
                }
            });
            writeNotesToLocalRecords(id, notes, allAgencies);
            fetch(`https://${GetParentResourceName()}/sigeUpdateIncidentAgencies`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=UTF-8' },
                body: JSON.stringify({ id, agencies: allAgencies })
            }).catch(() => {});
            window.sigeSelectedAgency = null;
            window.renderEstadosSeneca(id);
            window.renderSeguimiento(id, 'gest-seguimiento-log');
        } else if (typeof window.renderizarBadgesAgenciasWizard === 'function') {
            window.renderizarBadgesAgenciasWizard();
        }
        closeAgencyEditor();
    };

    function includedCallPreview() {
        if (!window.sigePendingIncludedCall) return null;
        const phone = String((document.getElementById('gest-telf') || {}).value || '').trim();
        const location = String((document.getElementById('gest-calle') || {}).value || '').trim();
        return {
            ...window.sigePendingIncludedCall,
            ani: phone || window.sigePendingIncludedCall.ani || 'PENDIENTE',
            location: window.sigePendingIncludedCall.location || location || 'UBICACION EN CURSO',
            operator: operatorName()
        };
    }

    window.sigeRenderIncludedCalls = function(notes) {
        const body = document.getElementById('sige-included-calls-body');
        if (!body) return;
        const activeNotes = notes || parseNotes(currentRecord());
        const calls = Array.isArray(activeNotes.included_calls) ? activeNotes.included_calls.slice() : [];
        const pending = includedCallPreview();
        if (pending && !calls.some(call => String(call.callId || '') === String(pending.callId || ''))) calls.push(pending);
        window.sigeVisibleIncludedCalls = calls;

        if (!calls.length) {
            body.innerHTML = '<tr><td colspan="6" class="sige-included-empty">Sin llamadas incluidas</td></tr>';
            return;
        }

        body.innerHTML = calls.map((call, index) => `
            <tr onclick="this.parentElement.querySelectorAll('tr').forEach(row=>row.classList.remove('is-selected'));this.classList.add('is-selected')">
                <td title="${sigeEscape(call.dateTime || call.time || '')}">${sigeEscape(call.dateTime || call.time || '--/--/---- --:--')}</td>
                <td data-sige-ani="${index}" oncontextmenu="return window.sigeOpenAniContextMenu(event, ${index})" title="Click derecho para llamar">${sigeEscape(call.ani || 'DESCONOCIDO')}</td>
                <td title="${sigeEscape(call.location || '')}">${sigeEscape(call.location || 'SIN LOCALIZACION')}</td>
                <td title="${sigeEscape(call.operator || '')}">${sigeEscape(call.operator || '---')}</td>
                <td>${sigeEscape(call.ap || 'N')}</td>
                <td>${sigeEscape(call.en || 'N')}</td>
            </tr>`).join('');
    };

    function closeAniMenu() {
        const menu = document.getElementById('sige-ani-context-menu');
        if (menu) menu.remove();
    }

    window.sigeOpenAniContextMenu = function(event, index) {
        event.preventDefault();
        event.stopPropagation();
        closeAniMenu();
        const call = window.sigeVisibleIncludedCalls[index];
        if (!call) return false;
        const canCall = /^\d+$/.test(String(call.sourceId || '')) || !!call.identifier;
        const x = Math.min(event.clientX, window.innerWidth - 205);
        const y = Math.min(event.clientY, window.innerHeight - 42);
        document.body.insertAdjacentHTML('beforeend', `
            <div id="sige-ani-context-menu" class="sige-ani-context-menu" style="left:${Math.max(4, x)}px;top:${Math.max(4, y)}px">
                <button type="button" ${canCall ? '' : 'disabled'} onclick="window.sigeRecallIncludedCall(${index})">
                    <i class="fa-solid fa-phone mr-2"></i>Llamar a ${sigeEscape(call.ani || 'alertante')}
                </button>
            </div>`);
        return false;
    };

    window.sigeRecallIncludedCall = function(index) {
        const call = window.sigeVisibleIncludedCalls[index];
        closeAniMenu();
        if (!call) return;
        window.tasRecallAlertante(call.sourceId, call.identifier || '', call.name || call.ani || 'ALERTANTE');
    };

    document.addEventListener('mousedown', event => {
        const menu = document.getElementById('sige-ani-context-menu');
        if (menu && !menu.contains(event.target)) closeAniMenu();
    });

    const originalRecall = window.tasRecallAlertante;
    window.tasRecallAlertante = function(sourceId, identifier = '', targetName = '') {
        const src = parseInt(sourceId, 10);
        if (!src && !identifier) return;
        if (src) {
            window.currentCallSource = src;
            window.lastCallSource = src;
        }
        if (src && typeof window.iniciarLlamadaEnLinea === 'function'
            && window.iniciarLlamadaEnLinea('civil', src) === false) return;
        fetch(`https://${GetParentResourceName()}/rellamadaOperador`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({
                sourceId: src || null,
                identifier,
                targetName,
                incidentId: currentIncidentId(),
                callerName: typeof window.sigeAgenciaOperativaActual === 'function'
                    ? window.sigeAgenciaOperativaActual()
                    : 'Madrid 112'
            })
        }).catch(() => {
            if (typeof originalRecall === 'function') originalRecall(sourceId, identifier);
        });
        if (typeof window.tasCloseModal === 'function') window.tasCloseModal('tas-call-info-modal');
    };

    const originalCollect = window.recopilarDatosFicha;
    window.recopilarDatosFicha = function() {
        const data = originalCollect.apply(this, arguments);
        let notes = {};
        try { notes = JSON.parse(data.seguimiento || '{}'); } catch (_) {}
        if (!Array.isArray(notes.included_calls)) notes.included_calls = [];
        const pending = includedCallPreview();
        if (pending) {
            const collectedName = String(data.nombre_alertante || '').trim();
            const anonymousName = ['ANONIMO', 'ANÓNIMO', 'DESCONOCIDO', 'ALERTANTE']
                .includes(collectedName.toLocaleUpperCase('es-ES'));
            const complete = {
                ...pending,
                ani: data.telefono_alertante && data.telefono_alertante !== 'DESCONOCIDO'
                    ? data.telefono_alertante
                    : (pending.ani || 'DESCONOCIDO'),
                name: collectedName && !anonymousName
                    ? collectedName
                    : (pending.name || 'ALERTANTE'),
                location: data.ubicacion || pending.location || 'SIN LOCALIZACION',
                operator: data.operador || pending.operator || operatorName(),
                identifier: pending.identifier || notes.origen_identifier || ''
            };
            const index = notes.included_calls.findIndex(call => String(call.callId || '') === String(complete.callId || ''));
            if (index === -1) notes.included_calls.push(complete);
            else notes.included_calls[index] = { ...notes.included_calls[index], ...complete };
        }
        data.seguimiento = JSON.stringify(notes);
        return data;
    };

    const originalAnswer = window.contestarLlamada;
    window.contestarLlamada = function(idLlamada, sourceCiudadano) {
        const gps = window.memoriaGPSLlamadas && window.memoriaGPSLlamadas[idLlamada];
        window.sigePendingIncludedCall = {
            callId: String(idLlamada || ''),
            sourceId: sourceCiudadano,
            identifier: gps && gps.identifier ? String(gps.identifier) : '',
            dateTime: nowDateTime(),
            ani: '',
            name: gps && gps.callerName ? String(gps.callerName) : '',
            location: gps && (gps.street || gps.calle) ? (gps.street || gps.calle) : '',
            operator: operatorName(),
            ap: 'N',
            en: 'N'
        };
        const result = originalAnswer.apply(this, arguments);
        setTimeout(() => window.sigeRenderIncludedCalls(), 0);
        return result;
    };

    const originalManual = window.iniciarReporteManual;
    window.iniciarReporteManual = function() {
        window.sigePendingIncludedCall = null;
        const result = originalManual.apply(this, arguments);
        window.sigeRenderIncludedCalls({ included_calls: [] });
        return result;
    };

    const originalOpen = window.abrirEdicionAviso;
    window.abrirEdicionAviso = function(id, fromDatabase) {
        window.sigePendingIncludedCall = null;
        const result = originalOpen.apply(this, arguments);
        const aviso = currentRecord(id);
        if (aviso) {
            const agencies = agenciesFromRecord(aviso).filter(agency => agency !== 'Madrid 112');
            if (!window.estadoWizard) window.estadoWizard = { categoriaActual: null, respuestas: {}, agenciasSeleccionadas: [] };
            window.estadoWizard.agenciasSeleccionadas = agencies;
            window.estadoWizard.agenciasOriginales = agencies.slice();
            window.tituloBaseWizard = aviso.tipo || window.tituloBaseWizard;
            if (typeof window.renderizarBadgesAgenciasWizard === 'function') window.renderizarBadgesAgenciasWizard();
            window.sigeSelectedAgency = null;
            window.renderEstadosSeneca(id);
            window.sigeRenderIncludedCalls(parseNotes(aviso));
        }
        return result;
    };

    window.sigeBindIncludedCallInputs = function() {
        ['gest-telf', 'gest-nombre', 'gest-calle', 'gest-numero'].forEach(id => {
            const element = document.getElementById(id);
            if (!element || element.dataset.sigeIncludedCallBound === 'true') return;
            element.dataset.sigeIncludedCallBound = 'true';
            element.addEventListener('input', () => window.sigeRenderIncludedCalls());
        });
    };
    window.sigeBindIncludedCallInputs();

    window.addEventListener('message', event => {
        const data = event.data || {};
        if (data.action !== 'actualizar_aviso' && data.action !== 'sync_tas_estado' && data.action !== 'actualizarEstadoAgencia') return;
        const id = data.id || data.idAviso || (data.aviso && data.aviso.id);
        if (String(id || '') !== String(currentIncidentId())) return;
        setTimeout(() => {
            window.renderEstadosSeneca(id);
            window.sigeRenderIncludedCalls(parseNotes(currentRecord(id)));
            window.renderSeguimiento(id, 'gest-seguimiento-log');
        }, 0);
    });

    window.sigeRenderAgencyStateControl();
    window.sigeRenderIncludedCalls({ included_calls: [] });
})();

window.sigeEscapeHtml = function(value) {
    return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

window.sigeSession = window.sigeSession || {
    plate: '',
    name: '',
    application: '',
    profile: '',
    profiles: [],
    sigeProfiles: [],
    tasProfiles: [],
    coordinatorAgency: '',
    isAdmin: false
};
window.sigeMinimized = window.sigeMinimized === true;

window.sigeEsCoordinador = function() {
    return window.sigeSession
        && String(window.sigeSession.application || '').toUpperCase() === 'SIGE'
        && String(window.sigeSession.profile || '').toUpperCase() === 'COORDINADOR';
};

window.sigePuedeOperar = function() {
    const session = window.sigeSession || {};
    const application = String(session.application || '').toUpperCase();
    const profile = String(session.profile || '').toUpperCase();
    return session.isAdmin === true
        || (application === 'SIGE' && ['OPERADOR', 'JEFE DE SALA', 'COORDINADOR'].includes(profile));
};

window.sigeAgenciaOperativaActual = function() {
    if (window.sigeEsCoordinador()) {
        return String(window.sigeSession.coordinatorAgency || 'Madrid 112');
    }
    return 'Madrid 112';
};

window.sigeAplicarSoloLecturaFicha = function(readOnly) {
    const area = document.getElementById('seneca-area-crear');
    if (!area) return;
    area.classList.toggle('sige-readonly-profile', readOnly === true);
    area.setAttribute('aria-readonly', readOnly === true ? 'true' : 'false');
    area.querySelectorAll('input, textarea, select, button').forEach(control => {
        if (readOnly === true) {
            if (!Object.prototype.hasOwnProperty.call(control.dataset, 'sigeReadonlyWasDisabled')) {
                control.dataset.sigeReadonlyWasDisabled = control.disabled ? '1' : '0';
            }
            control.dataset.sigeReadonlyControl = '1';
            control.disabled = true;
        } else if (Object.prototype.hasOwnProperty.call(control.dataset, 'sigeReadonlyWasDisabled')) {
            control.disabled = control.dataset.sigeReadonlyWasDisabled === '1';
            delete control.dataset.sigeReadonlyWasDisabled;
            delete control.dataset.sigeReadonlyControl;
        }
    });
};

window.sigeAplicarModoPerfil = function() {
    const coordinator = window.sigeEsCoordinador();
    window.sigeAplicarSoloLecturaFicha(false);
    const calls = document.getElementById('panel-llamadas-112');
    if (calls) {
        calls.classList.remove('hidden');
        calls.classList.add('flex');
    }
    const agencyPanel = document.getElementById('sige-coordinator-agency-panel');
    if (agencyPanel) agencyPanel.classList.toggle('hidden', !coordinator);
    const agencySelect = document.getElementById('sige-coordinator-agency');
    if (agencySelect && coordinator) {
        agencySelect.value = window.sigeSession.coordinatorAgency || 'Madrid 112';
    }
};

window.sigeActualizarEstadoSesion = function() {
    const status = document.getElementById('status-posicion');
    if (!status || !window.sigeSession.profile) return;
    const agency = window.sigeEsCoordinador()
        ? ` &middot; ${window.sigeEscapeHtml(window.sigeSession.coordinatorAgency || 'Madrid 112')}`
        : '';
    status.innerHTML = `ONLINE: ${window.sigeEscapeHtml(window.sigeSession.profile)}${agency} &middot; PLACA ${window.sigeEscapeHtml(window.sigeSession.plate || '---')}`;
};

window.sigeCambiarAgenciaCoordinador = function(agency) {
    if (!window.sigeEsCoordinador()) return;
    const select = document.getElementById('sige-coordinator-agency');
    if (select) select.disabled = true;
    window.sigePost('sigeSetCoordinatorAgency', { agency }).then(result => {
        if (!result || !result.ok) throw new Error((result && result.reason) || 'No se pudo cambiar la agencia.');
        window.sigeSession.coordinatorAgency = result.agency || agency;
        window.sigeActualizarEstadoSesion();
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(`Identificacion operativa: ${window.sigeSession.coordinatorAgency}`, 'exito');
        }
    }).catch(error => {
        if (select) select.value = window.sigeSession.coordinatorAgency || 'Madrid 112';
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(error.message || 'No se pudo cambiar la agencia.', 'error');
        }
    }).finally(() => {
        if (select) select.disabled = false;
    });
};

window.actualizarBotonTasSige = function() {
    const button = document.getElementById('btn-sige-open-tas');
    if (!button) return;
    const visible = !!(window.sigeSession && window.sigeSession.profile)
        && Array.isArray(window.sigeSession.tasProfiles)
        && window.sigeSession.tasProfiles.length > 0;
    button.classList.toggle('hidden', !visible);
    button.classList.toggle('flex', visible);
    button.disabled = !visible;
};

window.sigePost = function(endpoint, payload) {
    return fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(payload || {})
    }).then(response => response.json());
};

window.sigeMostrarLogin = function(visible) {
    const login = document.getElementById('sige-login-screen');
    if (!login) return;
    login.classList.toggle('hidden', !visible);
    login.style.opacity = '1';
};

window.sigeActualizarPerfilesLogin = function(preferredProfile) {
    const application = document.getElementById('sige-login-application');
    const profileSelect = document.getElementById('sige-login-profile');
    const submit = document.getElementById('sige-login-submit');
    const selectedApplication = application ? application.value : '';
    const profiles = selectedApplication === 'SIGE'
        ? window.sigeSession.sigeProfiles
        : (selectedApplication === 'TAS' ? window.sigeSession.tasProfiles : []);

    if (profileSelect) {
        profileSelect.innerHTML = profiles.length
            ? profiles.map(profile => `<option value="${window.sigeEscapeHtml(profile)}">${window.sigeEscapeHtml(profile)}</option>`).join('')
            : '<option value="">SIN PERFILES AUTORIZADOS</option>';
        profileSelect.disabled = profiles.length === 0;
        if (preferredProfile && profiles.includes(preferredProfile)) profileSelect.value = preferredProfile;
    }
    if (submit) submit.disabled = !selectedApplication || profiles.length === 0;
    window.sigeActualizarAgenciaLogin();
};

window.sigeActualizarAgenciaLogin = function() {
    const application = String((document.getElementById('sige-login-application') || {}).value || '').toUpperCase();
    const profile = String((document.getElementById('sige-login-profile') || {}).value || '').toUpperCase();
    const box = document.getElementById('sige-login-coordinator-agency-box');
    if (box) box.classList.toggle('hidden', application !== 'SIGE' || profile !== 'COORDINADOR');
};

window.sigePintarContextoLogin = function(context) {
    context = context || {};
    const plate = document.getElementById('sige-login-plate');
    const name = document.getElementById('sige-login-name');
    const application = document.getElementById('sige-login-application');
    const error = document.getElementById('sige-login-error');
    const sigeProfiles = Array.isArray(context.sigeProfiles)
        ? context.sigeProfiles
        : (Array.isArray(context.profiles) ? context.profiles : []);
    const tasProfiles = Array.isArray(context.tasProfiles) ? context.tasProfiles : [];
    const applications = [];

    if (sigeProfiles.length) applications.push({ value: 'SIGE', label: 'SIGE' });
    if (tasProfiles.length) applications.push({ value: 'TAS', label: 'TAS' });

    if (plate) plate.value = context.plate || 'SIN ASIGNAR';
    if (name) name.value = context.name || '';

    window.sigeSession.plate = context.plate || '';
    window.sigeSession.name = context.name || '';
    window.sigeSession.profiles = sigeProfiles.slice();
    window.sigeSession.sigeProfiles = sigeProfiles.slice();
    window.sigeSession.tasProfiles = tasProfiles.slice();
    window.sigeSession.coordinatorAgency = context.activeAgency || '';
    window.sigeSession.isAdmin = context.isAdmin === true;
    window.sigeSession.requiresPlateAssignment = context.requiresPlateAssignment === true;
    const coordinatorChoice = document.getElementById('sige-login-coordinator-agency-choice');
    if (coordinatorChoice) coordinatorChoice.value = context.activeAgency || 'Madrid 112';

    if (application) {
        application.innerHTML = applications.length
            ? applications.map(item => `<option value="${item.value}">${item.label}</option>`).join('')
            : '<option value="">SIN APLICACIONES AUTORIZADAS</option>';
        application.disabled = !context.ok || applications.length === 0;
        const preferredApplication = String(context.activeApplication || '').toUpperCase();
        if (preferredApplication && applications.some(item => item.value === preferredApplication)) {
            application.value = preferredApplication;
        }
    }

    window.sigeActualizarPerfilesLogin(context.activeProfile || '');
    if (error) {
        const warning = context.ok ? String(context.warning || '') : '';
        error.textContent = context.ok ? warning : (context.reason || 'No hay aplicaciones autorizadas para este usuario.');
        error.classList.toggle('is-warning', !!warning);
    }
    window.actualizarBotonAjustesSige();
    window.actualizarBotonTasSige();
};

window.sigeAplicarSesion = function(result, silent) {
    result = result || {};
    const profile = String(result.profile || result.activeProfile || '').toUpperCase();
    if (!profile) return;

    window.posicionActual = profile;
    window.sigeSession.application = 'SIGE';
    window.sigeSession.profile = profile;
    if (result.plate) window.sigeSession.plate = result.plate;
    if (result.name) window.sigeSession.name = result.name;
    window.sigeSession.coordinatorAgency = profile === 'COORDINADOR'
        ? (result.agency || window.sigeSession.coordinatorAgency || 'Madrid 112')
        : '';
    if (typeof result.isAdmin === 'boolean') window.sigeSession.isAdmin = result.isAdmin;
    window.sigeMostrarLogin(false);
    window.sigeAplicarModoPerfil();

    const status = document.getElementById('status-posicion');
    if (status) {
        window.sigeActualizarEstadoSesion();
        status.classList.remove('text-green-500');
        status.classList.add('text-white', 'bg-red-700');
    }

    if (!silent && typeof window.switchSenecaTab === 'function') window.switchSenecaTab('reposo');
    else if (silent && typeof window.sigeRestoreWorkspaceState === 'function') window.sigeRestoreWorkspaceState();
    if (typeof window.filtrarRegistro112 === 'function') window.filtrarRegistro112();
    window.actualizarBotonAjustesSige();
    window.actualizarBotonTasSige();

};

window.sigePrepararAcceso = function(preferredApplication) {
    const plate = document.getElementById('sige-login-plate');
    const name = document.getElementById('sige-login-name');
    const application = document.getElementById('sige-login-application');
    const select = document.getElementById('sige-login-profile');
    const submit = document.getElementById('sige-login-submit');
    const error = document.getElementById('sige-login-error');
    if (plate) plate.value = 'CONSULTANDO...';
    if (name) name.value = '';
    if (application) {
        application.innerHTML = '<option value="">COMPROBANDO ACCESOS...</option>';
        application.disabled = true;
    }
    if (select) {
        select.innerHTML = '<option value="">CARGANDO PERFILES...</option>';
        select.disabled = true;
    }
    if (submit) submit.disabled = true;
    if (error) {
        error.textContent = '';
        error.classList.remove('is-warning');
    }
    window.sigeMostrarLogin(true);

    return window.sigePost('sigeGetLoginContext', {}).then(context => {
        window.sigePintarContextoLogin(context);
        const requestedApplication = String(preferredApplication || '').toUpperCase();
        if (requestedApplication && application
            && Array.from(application.options).some(option => option.value === requestedApplication)) {
            application.value = requestedApplication;
            window.sigeActualizarPerfilesLogin('');
            return;
        }
        if (context && context.ok && context.activeProfile && context.activeApplication === 'SIGE') {
            window.sigeAplicarSesion({
                profile: context.activeProfile,
                plate: context.plate,
                name: context.name,
                isAdmin: context.isAdmin,
                agency: context.activeAgency
            }, true);
        } else if (context && context.ok && context.activeProfile && context.activeApplication === 'TAS') {
            window.sigeSession.application = 'TAS';
            window.sigeSession.profile = context.activeProfile;
            window.aplicarSesionTAS(context.activeProfile);
            if (typeof window.changeTab === 'function') window.changeTab('tas');
        }
    }).catch(() => {
        if (plate) plate.value = 'NO DISPONIBLE';
        if (error) error.textContent = 'No se pudo consultar la identificación con el servidor.';
    });
};

window.sigeIniciarSesion = function() {
    const applicationSelect = document.getElementById('sige-login-application');
    const select = document.getElementById('sige-login-profile');
    const submit = document.getElementById('sige-login-submit');
    const error = document.getElementById('sige-login-error');
    const application = applicationSelect ? applicationSelect.value : '';
    const profile = select ? select.value : '';
    const agencyChoice = document.getElementById('sige-login-coordinator-agency-choice');
    const agency = profile === 'COORDINADOR' && agencyChoice ? agencyChoice.value : '';
    if (!application || !profile) return;
    if (submit) submit.disabled = true;
    if (error) {
        error.textContent = 'Validando acceso...';
        error.classList.remove('is-warning');
    }

    const endpoint = application === 'TAS' ? 'tasSetSession' : 'sigeLogin';
    window.sigePost(endpoint, { profile, agency }).then(result => {
        if (!result || !result.ok) {
            if (error) error.textContent = (result && result.reason) || 'No se pudo iniciar sesión.';
            if (submit) submit.disabled = false;
            return;
        }
        if (error) {
            error.textContent = '';
            error.classList.remove('is-warning');
        }
        if (application === 'TAS') {
            const tasProfile = result.profile || profile;
            window.sigeSession.application = 'TAS';
            window.sigeSession.profile = tasProfile;
            window.aplicarSesionTAS(tasProfile);
            if (typeof window.changeTab === 'function') window.changeTab('tas');
            return;
        }
        window.sigeAplicarSesion(result, false);
    }).catch(() => {
        if (error) error.textContent = 'El servidor no ha confirmado el inicio de sesión.';
        if (submit) submit.disabled = false;
    });
};

window.seleccionarPosicion = function(profile) {
    const application = document.getElementById('sige-login-application');
    const select = document.getElementById('sige-login-profile');
    if (application) {
        application.value = 'SIGE';
        window.sigeActualizarPerfilesLogin(profile);
    }
    if (select && profile) select.value = profile;
    window.sigeIniciarSesion();
};

window.cerrarSesionSige = function(options) {
    options = options || {};
    window.posicionActual = null;
    window.sigeSession.application = '';
    window.sigeSession.profile = '';
    window.sigeSession.coordinatorAgency = '';
    window.sigeSession.isAdmin = false;
    window.sigeAplicarSoloLecturaFicha(false);
    const status = document.getElementById('status-posicion');
    if (status) {
        status.textContent = 'NO LOGUEADO';
        status.classList.remove('text-white', 'bg-red-700');
        status.classList.add('text-green-500');
    }
    window.actualizarBotonAjustesSige();
    window.actualizarBotonTasSige();
    window.sigeMostrarLogin(true);

    return window.sigePost('sigeLogout', {}).catch(() => ({ ok: false })).then(result => {
        if (!options.skipRefresh) window.sigePrepararAcceso();
        return result;
    });
};

window.irATasDesdeSige = function() {
    if (!window.sigeSession || !Array.isArray(window.sigeSession.tasProfiles) || !window.sigeSession.tasProfiles.length) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('Tu placa no tiene perfiles TAS autorizados.', 'error');
        }
        return;
    }
    window.cerrarSesionSige({ skipRefresh: true }).then(() => window.sigePrepararAcceso('TAS'));
};

window.minimizarSige = function() {
    if (typeof window.sigeCaptureWorkspaceState === 'function') window.sigeCaptureWorkspaceState();
    if (typeof window.mdtMinimizeDesktopWindow === 'function') {
        window.mdtMinimizeDesktopWindow('gestion112');
        return;
    }
    if (typeof window.changeTab === 'function') window.changeTab('home');
};

window.sigeCaptureWorkspaceState = function() {
    const createArea = document.getElementById('seneca-area-crear');
    const searchArea = document.getElementById('seneca-area-buscar');
    const idleArea = document.getElementById('sige-idle-screen');
    const activeView = createArea && !createArea.classList.contains('hidden')
        ? 'crear'
        : (searchArea && !searchArea.classList.contains('hidden') ? 'buscar' : 'reposo');
    const scroll = {};
    document.querySelectorAll('#tab-gestion112 [data-sige-preserve-scroll], #tab-gestion112 .custom-scrollbar').forEach((element, index) => {
        const key = element.id || `scroll-${index}`;
        scroll[key] = { top: element.scrollTop, left: element.scrollLeft };
        if (!element.id) element.dataset.sigePreserveScroll = key;
    });
    window.sigeWorkspaceState = {
        activeView,
        incidentId: window.avisoEnEdicionId || null,
        explorerCategory: window.sigeExplorerCategory || 'ABIERTOS',
        scroll,
        idleVisible: !!(idleArea && !idleArea.classList.contains('hidden'))
    };
};

window.sigeRestoreWorkspaceState = function() {
    const state = window.sigeWorkspaceState;
    if (!state || !window.sigeSession || !window.sigeSession.profile) return;
    window.sigeExplorerCategory = state.explorerCategory || 'ABIERTOS';
    document.querySelectorAll('.sige-explorer-categories [data-sige-category]').forEach(item => {
        item.classList.toggle('is-active', item.dataset.sigeCategory === window.sigeExplorerCategory);
    });
    if (typeof window.switchSenecaTab === 'function') window.switchSenecaTab(state.activeView || 'reposo');
    requestAnimationFrame(() => {
        document.querySelectorAll('#tab-gestion112 [data-sige-preserve-scroll], #tab-gestion112 .custom-scrollbar').forEach((element, index) => {
            const key = element.id || element.dataset.sigePreserveScroll || `scroll-${index}`;
            const position = state.scroll && state.scroll[key];
            if (position) {
                element.scrollTop = position.top || 0;
                element.scrollLeft = position.left || 0;
            }
        });
    });
};

window.maximizarSige = function(button) {
    if (typeof window.mdtToggleDesktopWindowMaximize === 'function') {
        window.mdtToggleDesktopWindowMaximize(button, 'gestion112');
    }
};

window.cerrarSige = function() {
    window.sigeMinimized = false;
    if (typeof window.mdtResetDesktopWindow === 'function') window.mdtResetDesktopWindow('gestion112');
    window.cerrarSesionSige({ skipRefresh: true });
    if (typeof window.changeTab === 'function') window.changeTab('home');
};

window.enlazarLoginSige = function() {
    const form = document.getElementById('sige-login-form');
    if (form && !form.dataset.bound) {
        form.dataset.bound = '1';
        form.addEventListener('submit', event => {
            event.preventDefault();
            window.sigeIniciarSesion();
        });
    }
    const application = document.getElementById('sige-login-application');
    if (application && !application.dataset.bound) {
        application.dataset.bound = '1';
        application.addEventListener('change', () => window.sigeActualizarPerfilesLogin(''));
    }
    const profile = document.getElementById('sige-login-profile');
    if (profile && !profile.dataset.agencyBound) {
        profile.dataset.agencyBound = '1';
        profile.addEventListener('change', () => window.sigeActualizarAgenciaLogin());
    }
    const permissionForm = document.getElementById('sige-permission-form');
    if (permissionForm && !permissionForm.dataset.bound) {
        permissionForm.dataset.bound = '1';
        permissionForm.addEventListener('submit', event => {
            event.preventDefault();
            window.guardarPermisoSige();
        });
    }
    const permissionPlate = document.getElementById('sige-permission-plate');
    if (permissionPlate && !permissionPlate.dataset.bound) {
        permissionPlate.dataset.bound = '1';
        permissionPlate.addEventListener('input', () => {
            permissionPlate.value = permissionPlate.value.replace(/\D/g, '').slice(0, 8);
        });
    }
};

window.puedeAbrirAjustesSige = function() {
    return window.sigeSession && window.sigeSession.profile && window.sigeSession.isAdmin === true;
};

window.actualizarBotonAjustesSige = function() {
    const btn = document.getElementById('btn-seneca-ajustes');
    if (!btn) return;
    const allowed = window.puedeAbrirAjustesSige();
    btn.classList.toggle('hidden', !allowed);
    btn.disabled = !allowed;
};

window.cambiarPestanaAjustesSige = function(tab) {
    const selected = tab === 'permissions' ? 'permissions' : 'activity';
    ['activity', 'permissions'].forEach(name => {
        const panel = document.getElementById(`sige-settings-tab-${name}`);
        const button = document.getElementById(`sige-settings-tab-button-${name}`);
        const active = name === selected;
        if (panel) panel.classList.toggle('hidden', !active);
        if (button) {
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-selected', active ? 'true' : 'false');
        }
    });
    if (selected === 'permissions') {
        window.cargarPermisosSige();
    } else {
        window.togglePeriodoSige();
        window.cargarActividadSige();
    }
};

window.abrirAjustesSige = function() {
    if (!window.puedeAbrirAjustesSige()) {
        if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('DENEGADO: tu placa no tiene permisos de administración SIGE.', 'error');
        return;
    }
    const modal = document.getElementById('sige-ajustes-modal');
    const btn = document.getElementById('btn-seneca-ajustes');
    if (modal) modal.classList.remove('hidden');
    if (btn) btn.classList.add('sige-tool-active');
    window.cambiarPestanaAjustesSige('activity');
};

window.cerrarAjustesSige = function() {
    const modal = document.getElementById('sige-ajustes-modal');
    const btn = document.getElementById('btn-seneca-ajustes');
    if (modal) modal.classList.add('hidden');
    if (btn) btn.classList.remove('sige-tool-active');
};

window.sigePermissionRows = [];
window.sigePermissionSelected = '';

window.sigeTogglePermissionGroup = function(name, checked) {
    document.querySelectorAll(`input[name="${name}"]`).forEach(input => {
        if (!input.disabled) input.checked = checked === true;
    });
};

window.filtrarPermisosSige = function() {
    const input = document.getElementById('sige-permission-filter');
    const query = input ? input.value.trim().toUpperCase() : '';
    document.querySelectorAll('#sige-permission-list-body tr[data-plate]').forEach(row => {
        const searchable = `${row.innerText} ${row.dataset.search || ''}`.toUpperCase();
        row.classList.toggle('is-filtered-out', query !== '' && !searchable.includes(query));
    });
};

window.nuevoPermisoSige = function() {
    window.sigePermissionSelected = '';
    const plate = document.getElementById('sige-permission-plate');
    const admin = document.getElementById('sige-permission-admin');
    const remove = document.getElementById('sige-permission-delete');
    const error = document.getElementById('sige-permission-error');
    const mode = document.getElementById('sige-permission-editor-mode');
    if (plate) {
        plate.value = '';
        plate.readOnly = false;
        plate.focus();
    }
    document.querySelectorAll('input[name="sige-profile-permission"]').forEach(input => {
        input.checked = false;
        input.disabled = false;
    });
    document.querySelectorAll('input[name="sige-tas-profile-permission"]').forEach(input => {
        input.checked = false;
        input.disabled = false;
    });
    if (admin) {
        admin.checked = false;
        admin.disabled = false;
    }
    if (remove) remove.disabled = true;
    if (error) error.textContent = '';
    if (mode) mode.textContent = 'NUEVA PLACA';
    document.querySelectorAll('#sige-permission-list-body tr').forEach(row => row.classList.remove('is-selected'));
};

window.editarPermisoSige = function(plate) {
    const row = (window.sigePermissionRows || []).find(item => String(item.plate) === String(plate));
    if (!row) return;
    window.sigePermissionSelected = String(row.plate || '');
    const plateInput = document.getElementById('sige-permission-plate');
    const admin = document.getElementById('sige-permission-admin');
    const remove = document.getElementById('sige-permission-delete');
    const error = document.getElementById('sige-permission-error');
    const mode = document.getElementById('sige-permission-editor-mode');
    if (plateInput) {
        plateInput.value = row.plate || '';
        plateInput.readOnly = String(row.plate) === '4050';
    }
    const allowed = new Set(Array.isArray(row.profiles) ? row.profiles : []);
    const allowedTas = new Set(Array.isArray(row.tasProfiles) ? row.tasProfiles : []);
    document.querySelectorAll('input[name="sige-profile-permission"]').forEach(input => {
        input.checked = allowed.has(input.value);
        input.disabled = String(row.plate) === '4050';
    });
    document.querySelectorAll('input[name="sige-tas-profile-permission"]').forEach(input => {
        input.checked = allowedTas.has(input.value);
        input.disabled = String(row.plate) === '4050';
    });
    if (admin) {
        admin.checked = row.isAdmin === true;
        admin.disabled = String(row.plate) === '4050';
    }
    if (remove) remove.disabled = String(row.plate) === '4050';
    if (error) error.textContent = String(row.plate) === '4050' ? 'La placa 4050 conserva siempre acceso administrador completo.' : '';
    if (mode) mode.textContent = `EDITANDO ${row.plate || ''}`;
    document.querySelectorAll('#sige-permission-list-body tr').forEach(element => {
        element.classList.toggle('is-selected', element.dataset.plate === String(row.plate));
    });
};

window.cargarPermisosSige = function() {
    const body = document.getElementById('sige-permission-list-body');
    if (body) body.innerHTML = '<tr><td colspan="3">CARGANDO...</td></tr>';
    window.sigePost('sigeGetPermissions', {}).then(data => {
        if (!data || !data.ok) {
            if (body) body.innerHTML = '<tr><td colspan="3" class="text-red-700">SIN PERMISOS</td></tr>';
            return;
        }
        window.sigePermissionRows = Array.isArray(data.rows) ? data.rows : [];
        if (!window.sigePermissionRows.length) {
            if (body) body.innerHTML = '<tr><td colspan="3">SIN PLACAS CONFIGURADAS</td></tr>';
            return;
        }
        if (body) {
            body.innerHTML = window.sigePermissionRows.map(row => {
                const sigeProfiles = Array.isArray(row.profiles) ? row.profiles : [];
                const tasProfiles = Array.isArray(row.tasProfiles) ? row.tasProfiles : [];
                const detail = `SIGE: ${sigeProfiles.join(', ') || 'NINGUNO'} | TAS: ${tasProfiles.join(', ') || 'NINGUNO'}`;
                return `
                    <tr data-plate="${window.sigeEscapeHtml(row.plate)}" data-search="${window.sigeEscapeHtml(detail)}" onclick="window.editarPermisoSige('${window.sigeEscapeHtml(row.plate)}')">
                        <td>${window.sigeEscapeHtml(row.plate)}</td>
                        <td title="${window.sigeEscapeHtml(detail)}">${sigeProfiles.length} SIGE / ${tasProfiles.length} TAS</td>
                        <td>${row.isAdmin ? 'SI' : 'NO'}</td>
                    </tr>
                `;
            }).join('');
            window.filtrarPermisosSige();
        }
        const selectedStillExists = window.sigePermissionRows.some(row => String(row.plate) === window.sigePermissionSelected);
        if (selectedStillExists) window.editarPermisoSige(window.sigePermissionSelected);
        else window.nuevoPermisoSige();
    }).catch(() => {
        if (body) body.innerHTML = '<tr><td colspan="3" class="text-red-700">ERROR CARGANDO PERMISOS</td></tr>';
    });
};

window.guardarPermisoSige = function() {
    const plate = document.getElementById('sige-permission-plate');
    const admin = document.getElementById('sige-permission-admin');
    const error = document.getElementById('sige-permission-error');
    const profiles = Array.from(document.querySelectorAll('input[name="sige-profile-permission"]:checked')).map(input => input.value);
    const tasProfiles = Array.from(document.querySelectorAll('input[name="sige-tas-profile-permission"]:checked')).map(input => input.value);
    const payload = {
        plate: plate ? plate.value : '',
        profiles,
        tasProfiles,
        isAdmin: admin ? admin.checked : false
    };
    if (error) error.textContent = 'Guardando...';
    window.sigePost('sigeSavePermission', payload).then(data => {
        if (!data || !data.ok) {
            if (error) error.textContent = (data && data.reason) || 'No se pudo guardar el permiso.';
            return;
        }
        window.sigePermissionSelected = data.plate || payload.plate;
        if (error) error.textContent = 'Permisos guardados correctamente.';
        window.cargarPermisosSige();
    }).catch(() => {
        if (error) error.textContent = 'El servidor no ha confirmado el guardado.';
    });
};

window.eliminarPermisoSige = function() {
    const plateInput = document.getElementById('sige-permission-plate');
    const error = document.getElementById('sige-permission-error');
    const plate = plateInput ? plateInput.value : '';
    if (!plate || plate === '4050') return;
    if (error) error.textContent = 'Eliminando...';
    window.sigePost('sigeDeletePermission', { plate }).then(data => {
        if (!data || !data.ok) {
            if (error) error.textContent = (data && data.reason) || 'No se pudo eliminar el permiso.';
            return;
        }
        window.sigePermissionSelected = '';
        window.nuevoPermisoSige();
        window.cargarPermisosSige();
    }).catch(() => {
        if (error) error.textContent = 'El servidor no ha confirmado la eliminación.';
    });
};

window.sigeBindExternalShell = function() {
    window.enlazarLoginSige();
    if (typeof window.sigeBindAgencyStateActions === 'function') window.sigeBindAgencyStateActions();
    if (typeof window.sigeBindIncludedCallInputs === 'function') window.sigeBindIncludedCallInputs();
    if (typeof window.sigeRenderAgencyStateControl === 'function') window.sigeRenderAgencyStateControl();
    if (typeof window.sigeRenderIncludedCalls === 'function') window.sigeRenderIncludedCalls();
    if (typeof window.actualizarBotonAjustesSige === 'function') window.actualizarBotonAjustesSige();
    if (typeof window.actualizarBotonTasSige === 'function') window.actualizarBotonTasSige();
};

window.addEventListener('sigeTasShellReady', window.sigeBindExternalShell);
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.sigeBindExternalShell, { once: true });
} else {
    window.sigeBindExternalShell();
}
if (window.sigeTasShellsMounted) window.sigeBindExternalShell();

window.togglePeriodoSige = function() {
    const periodo = document.getElementById('sige-ajustes-periodo');
    const inicio = document.getElementById('sige-ajustes-fecha-inicio');
    const fin = document.getElementById('sige-ajustes-fecha-fin');
    const custom = periodo && periodo.value === 'custom';
    if (inicio) inicio.classList.toggle('hidden', !custom);
    if (fin) fin.classList.toggle('hidden', !custom);
};

window.getFiltroActividadSige = function() {
    const periodo = document.getElementById('sige-ajustes-periodo');
    const inicio = document.getElementById('sige-ajustes-fecha-inicio');
    const fin = document.getElementById('sige-ajustes-fecha-fin');
    return {
        period: periodo ? periodo.value : 'week',
        startDate: inicio ? inicio.value : '',
        endDate: fin ? fin.value : ''
    };
};

window.cargarActividadSige = function() {
    const body = document.getElementById('sige-ajustes-stats-body');
    if (body) body.innerHTML = '<tr><td colspan="5" class="border border-gray-300 px-2 py-2 text-center">CARGANDO...</td></tr>';
    fetch(`https://${GetParentResourceName()}/sigeGetActivity`, {
        method: 'POST',
        body: JSON.stringify(window.getFiltroActividadSige())
    }).then(resp => resp.json()).then(data => {
        if (!data || !data.ok) {
            if (body) body.innerHTML = '<tr><td colspan="5" class="border border-gray-300 px-2 py-2 text-center text-red-700">SIN PERMISOS O SIN DATOS</td></tr>';
            return;
        }
        const rows = data.rows || [];
        if (!rows.length) {
            if (body) body.innerHTML = '<tr><td colspan="5" class="border border-gray-300 px-2 py-2 text-center">SIN ACTIVIDAD EN EL PERIODO</td></tr>';
            return;
        }
        if (body) {
            body.innerHTML = rows.map(row => `
                <tr class="odd:bg-white even:bg-[#f5f5dd] hover:bg-[#cfe3ff] cursor-pointer" onclick="window.verSesionesOperadorSige('${encodeURIComponent(row.identifier || '')}', '${encodeURIComponent(row.profile || '')}', '${encodeURIComponent(row.name || '')}')">
                    <td class="border border-gray-300 px-1">${window.sigeEscapeHtml(row.name)}</td>
                    <td class="border border-gray-300 px-1 text-center font-mono">${window.sigeEscapeHtml(row.profile)}</td>
                    <td class="border border-gray-300 px-1 text-center">${Number(row.sessions || 0)}</td>
                    <td class="border border-gray-300 px-1 text-center font-mono">${window.sigeEscapeHtml(row.total || '00:00')}</td>
                    <td class="border border-gray-300 px-1 text-center font-mono text-green-700">${window.sigeEscapeHtml(row.active || '')}</td>
                </tr>
            `).join('');
        }
    }).catch(() => {
        if (body) body.innerHTML = '<tr><td colspan="5" class="border border-gray-300 px-2 py-2 text-center text-red-700">ERROR CARGANDO DATOS</td></tr>';
    });
};

window.verSesionesOperadorSige = function(identifier, profile, name) {
    identifier = decodeURIComponent(identifier || '');
    profile = decodeURIComponent(profile || '');
    name = decodeURIComponent(name || '');
    const box = document.getElementById('sige-ajustes-session-detail');
    if (box) box.innerHTML = '<div class="px-2 py-1 text-gray-600">Cargando sesiones...</div>';
    const payload = window.getFiltroActividadSige();
    payload.identifier = identifier;
    payload.profile = profile;
    fetch(`https://${GetParentResourceName()}/sigeGetOperatorSessions`, {
        method: 'POST',
        body: JSON.stringify(payload)
    }).then(resp => resp.json()).then(data => {
        if (!data || !data.ok) {
            if (box) box.innerHTML = '<div class="px-2 py-1 text-red-700">No se pudieron cargar las sesiones.</div>';
            return;
        }
        const rows = data.rows || [];
        if (!rows.length) {
            if (box) box.innerHTML = `<div class="px-2 py-1 text-gray-600">${window.sigeEscapeHtml(name)} no tiene sesiones en este periodo.</div>`;
            return;
        }
        if (box) {
            box.innerHTML = `
                <div class="bg-[#efefef] border-b border-gray-400 px-2 py-1 font-black">${window.sigeEscapeHtml(name)} - ${window.sigeEscapeHtml(profile)}</div>
                <table class="w-full border-collapse text-[10px]">
                    <thead class="bg-[#cfd8e3]">
                        <tr>
                            <th class="border border-gray-400 px-1">Inicio</th>
                            <th class="border border-gray-400 px-1">Fin</th>
                            <th class="border border-gray-400 px-1">Puesto</th>
                            <th class="border border-gray-400 px-1">Origen</th>
                            <th class="border border-gray-400 px-1">Dur.</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(row => `
                            <tr class="odd:bg-white even:bg-[#f5f5dd]">
                                <td class="border border-gray-300 px-1 font-mono">${window.sigeEscapeHtml(row.started)}</td>
                                <td class="border border-gray-300 px-1 font-mono">${window.sigeEscapeHtml(row.ended || 'ACTIVA')}</td>
                                <td class="border border-gray-300 px-1">${window.sigeEscapeHtml(row.profile)}</td>
                                <td class="border border-gray-300 px-1">${window.sigeEscapeHtml(row.sourceType)}</td>
                                <td class="border border-gray-300 px-1 text-center font-mono">${window.sigeEscapeHtml(row.duration)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>`;
        }
    }).catch(() => {
        if (box) box.innerHTML = '<div class="px-2 py-1 text-red-700">Error cargando sesiones.</div>';
    });
};

window.simularTriangulacion = function(calleReal, municipioReal, coordX, coordY) {
    try {
        if (Number.isFinite(Number(coordX)) && Number.isFinite(Number(coordY))) {
            window.coordenadasActualesGPS = Object.assign({}, window.coordenadasActualesGPS || {}, { x: Number(coordX), y: Number(coordY), street: calleReal || 'UBICACION GPS', origen: 'llamada112' });
        }

        let inputCalle = document.getElementById('gest-calle');
        if (inputCalle && (!String(inputCalle.value || '').trim() || /^SIN UBICACI/i.test(inputCalle.value))) {
            inputCalle.value = calleReal || '';
        }
        let indicador = document.getElementById('aviso-ubi-ok');
        if (indicador) {
            indicador.innerHTML = '<i class="fa-solid fa-satellite-dish animate-spin"></i> Rastreando...';
            indicador.className = "text-[8px] text-blue-600 font-bold uppercase flex items-center gap-1";
        }
        setTimeout(() => {
            let indicadorLazy = document.getElementById('aviso-ubi-ok');
            if (indicadorLazy) {
                indicadorLazy.innerHTML = '<i class="fa-solid fa-check"></i> LOCALIZADO';
                indicadorLazy.className = "text-[8px] text-green-600 font-bold uppercase flex items-center gap-1";
            }
            if (typeof window.validarUbicacion === 'function') window.validarUbicacion();
        }, 900);
        return;

        // Si la tablet no tiene la pestaña del SIGE abierta, salimos limpiamente
        if (!inputCalle) {
            void 0;
            return;
        }

        // FASE 1: RASTREO VISUAL
        inputCalle.value = "TRIANGULANDO SEÑAL...";
        if (inputCalle.classList) {
            inputCalle.classList.add('animate-pulse', 'text-blue-600', 'bg-blue-50');
        }
        inputCalle.disabled = true;

        if (indicador) {
            indicador.innerHTML = '<i class="fa-solid fa-satellite-dish animate-spin"></i> Rastreando...';
            indicador.className = "text-[8px] text-blue-600 font-bold uppercase flex items-center gap-1";
        }

        // FASE 2: DESENLACE (4 Segundos)
        setTimeout(() => {
            try {
                let inputCalleLazy = document.getElementById('gest-calle');
                if (inputCalleLazy) {
                    inputCalleLazy.value = calleReal || "CALLE DESCONOCIDA";
                    if (inputCalleLazy.classList) {
                        inputCalleLazy.classList.remove('animate-pulse', 'text-blue-600', 'bg-blue-50');
                    }
                    inputCalleLazy.disabled = false;
                }
                
               
                let indicadorLazy = document.getElementById('aviso-ubi-ok');
                if (indicadorLazy) {
                    indicadorLazy.innerHTML = '<i class="fa-solid fa-check"></i> LOCALIZADO';
                    indicadorLazy.className = "text-[8px] text-green-600 font-bold uppercase flex items-center gap-1";
                }

                if (typeof window.validarUbicacion === 'function') window.validarUbicacion();
            } catch (errTimeout) {
                void 0;
            }
        }, 4000);

    } catch (globalError) {
        void 0;
    }
};

// ==========================================================
// SIGE - Reposo, botonera clasica y puente de llamada activo
// ==========================================================
window.switchSenecaTab = function(tab) {
    let btnCrear = document.getElementById('btn-seneca-crear');
    let btnBuscar = document.getElementById('btn-seneca-buscar');
    let idleScreen = document.getElementById('sige-idle-screen');
    let areaCrear = document.getElementById('seneca-area-crear');
    let areaBuscar = document.getElementById('seneca-area-buscar');
    let puedeOperar = window.sigePuedeOperar ? window.sigePuedeOperar() : (typeof currentJob !== 'undefined' && currentJob === 'operador112');

    if (!puedeOperar && tab === 'crear' && !window.modoLecturaActivo) tab = 'buscar';

    if (btnCrear) {
        btnCrear.style.display = puedeOperar ? 'flex' : 'none';
        btnCrear.classList.toggle('sige-tool-active', tab === 'crear');
    }
    if (btnBuscar) btnBuscar.classList.toggle('sige-tool-active', tab === 'buscar');

    if (tab === 'reposo') {
        if (idleScreen) { idleScreen.classList.remove('hidden'); idleScreen.classList.add('flex'); }
        if (areaCrear) { areaCrear.classList.add('hidden'); areaCrear.classList.remove('flex'); }
        if (areaBuscar) { areaBuscar.classList.add('hidden'); areaBuscar.classList.remove('flex'); }
        return;
    }

    if (idleScreen) { idleScreen.classList.add('hidden'); idleScreen.classList.remove('flex'); }

    if (tab === 'crear') {
        if (areaCrear) { areaCrear.classList.remove('hidden'); areaCrear.classList.add('flex'); }
        if (areaBuscar) { areaBuscar.classList.add('hidden'); areaBuscar.classList.remove('flex'); }
    } else {
        if (areaBuscar) { areaBuscar.classList.remove('hidden'); areaBuscar.classList.add('flex'); }
        if (areaCrear) { areaCrear.classList.add('hidden'); areaCrear.classList.remove('flex'); }
        window.cargarRegistro112Tab();
    }
};

window.mostrarReposoSige = function() {
    window.switchSenecaTab('reposo');
};

window.abrirExpedientesSige = function() {
    window.switchSenecaTab('buscar');
};

window.reiniciarExpedienteSige = function() {
    window.sigeClearExpedientGps();
    const campos = [
        'gest-telf', 'gest-nombre', 'gest-calle', 'gest-numero', 'gest-block',
        'gest-stair', 'gest-floor', 'gest-door', 'gest-acceso',
        'gest-notas-op', 'gest-input-comentario', 'sige-chat-input', 'wizard-search'
    ];
    campos.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    document.querySelectorAll('#seneca-area-crear select').forEach(select => {
        select.selectedIndex = 0;
    });
    ['gest-lugar', 'cascada-cat', 'cascada-pt', 'cascada-sg', 'cascada-vic'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    const municipio = document.getElementById('gest-municipio');
    if (municipio) {
        const madrid = Array.from(municipio.options || []).find(option => option.value === 'MADRID');
        municipio.value = madrid ? 'MADRID' : '';
    }

    const origen = document.getElementById('gest-id-origen');
    if (origen) origen.value = 'N/A';

    document.querySelectorAll('#gest-agencias input[type="checkbox"]').forEach(check => {
        check.checked = false;
    });
    document.querySelectorAll('#seneca-area-crear input, #seneca-area-crear textarea, #seneca-area-crear select').forEach(el => {
        el.disabled = false;
        el.classList.remove('opacity-70', 'cursor-not-allowed', 'bg-gray-100');
    });

    window.tipificacionActual = null;
    window.tituloBaseWizard = null;
    window.sigeSeleccionarPrioridad('1');
    window.incidentesVinculados = [];
    window.sigeAssociationDate = '';
    window.avisoEnEdicionId = null;
    window.avisoEnEdicionDesdeBD = false;
    window.modoLecturaActivo = false;

    if (window.estadoWizard) {
        window.estadoWizard.categoriaActual = null;
        window.estadoWizard.respuestas = {};
        window.estadoWizard.confirmacionesNumericas = {};
        window.estadoWizard.agenciasSeleccionadas = [];
        window.estadoWizard.agenciasOriginales = [];
        window.estadoWizard.resultadoActual = null;
        window.estadoWizard.requiereAfectados = false;
        window.estadoWizard.numeroAfectados = '';
        window.estadoWizard.afectadosDesdeNumericos = 0;
    }
    if (typeof window.resetAfectadosWizard === 'function') window.resetAfectadosWizard();
    if (typeof window.renderizarVinculados === 'function') window.renderizarVinculados();

    const titulo = document.getElementById('wizard-header-title') || document.getElementById('tip-header-title');
    if (titulo) titulo.innerText = 'PULSE PARA TIPIFICAR';
    const prioridad = document.getElementById('wizard-header-priority') || document.getElementById('tip-header-priority');
    if (prioridad) prioridad.className = 'w-56 border-l-2 border-black flex items-center justify-center bg-white transition-colors duration-300';
    const instrucciones = document.getElementById('wizard-instructions-text') || document.getElementById('wizard-instrucciones-texto');
    if (instrucciones) instrucciones.innerHTML = '';
    const agenciasWizard = document.getElementById('wizard-agencies-list') || document.getElementById('wizard-agencias-badge');
    if (agenciasWizard) agenciasWizard.innerHTML = '';

    ['wizard-paso-2', 'wizard-fase-2', 'wizard-paso-3', 'wizard-fase-3'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('flex', 'flex-col');
        }
    });
    ['wizard-paso-1', 'wizard-fase-1'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('hidden');
    });

    const estados = document.getElementById('seneca-view-states');
    if (estados) estados.innerHTML = '<tr><td colspan="5" class="text-center italic text-slate-500 py-4">Esperando emisión del aviso...</td></tr>';
    const comentarios = document.getElementById('gest-seguimiento-log');
    if (comentarios) comentarios.innerHTML = '<tr><td colspan="7" class="p-6 text-center italic text-slate-400 text-xs">El primer comentario será la tipificación del expediente.</td></tr>';

    const id = document.getElementById('gest-incidente-id');
    if (id) {
        id.innerText = 'RESERVANDO...';
        id.className = 'bg-slate-800 px-2 py-0.5 rounded font-mono text-[9px] font-bold text-white border border-slate-900 animate-pulse';
    }
    const fecha = document.getElementById('gest-creacion-fecha');
    if (fecha) fecha.innerText = '--/--/---- --:--:--';
    const cambio = document.getElementById('sige-exp-change-time');
    if (cambio) cambio.innerText = '--/--/---- --:--:--';
    const tiempoActivo = document.getElementById('sige-exp-active-time');
    if (tiempoActivo) tiempoActivo.innerText = '00:00:00';
    window.sigeEnsureExpedientStatus('ACTIVO');
    window.sigeExpedientCreatedAt = 0;
    const operador = document.getElementById('lbl-operador-activo');
    const agente = document.getElementById('agent-name');
    if (operador) operador.innerText = agente ? agente.innerText : 'OPERADOR 112';

    const btnSubmit = document.getElementById('btn-gest-enviar') || document.querySelector('button[onclick*="enviarFicha"]');
    if (btnSubmit) {
        btnSubmit.style.display = 'flex';
        btnSubmit.innerHTML = '<i class="fa-solid fa-satellite-dish mr-2"></i> EMITIR AL TAS';
        btnSubmit.classList.remove('bg-green-600', 'hover:bg-green-500', 'bg-orange-500', 'hover:bg-orange-600');
        btnSubmit.classList.add('bg-blue-700', 'hover:bg-blue-600');
        btnSubmit.setAttribute('onclick', 'window.enviarFichaOficial()');
    }
    const btnGuardar = document.getElementById('btn-gest-guardar');
    if (btnGuardar) btnGuardar.classList.remove('hidden');
};

window.abrirPanelDespachoSige = function() {
    let overlay = document.getElementById('overlay-seneca');
    if (overlay) overlay.classList.add('hidden');
    let panel = document.getElementById('panel-seneca');
    if (panel) panel.classList.remove('opacity-50', 'pointer-events-none');

    if (window.sigeDraftToken) {
        fetch(`https://${GetParentResourceName()}/liberarExpedienteSige`, {
            method: 'POST',
            body: JSON.stringify({ token: window.sigeDraftToken })
        }).catch(() => {});
    }
    window.sigeDraftToken = null;
    window.sigeReservedId = null;
    window.reiniciarExpedienteSige();

    let origen = document.getElementById('gest-id-origen');
    if (origen) origen.value = window.currentCallSource || "N/A";

    window.switchSenecaTab('crear');

    window.sigeDraftToken = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    fetch(`https://${GetParentResourceName()}/reservarExpedienteSige`, {
        method: 'POST',
        body: JSON.stringify({ token: window.sigeDraftToken })
    }).catch(() => {});
};

window.iniciarReporteManual = function() {
    window.sigePendingIncludedCall = null;
    window.currentCallSource = null;
    window.abrirPanelDespachoSige();
    if (typeof window.sigeRenderIncludedCalls === 'function') {
        window.sigeRenderIncludedCalls({ included_calls: [] });
    }
};

window.crearExpedienteSige = function() {
    window.iniciarReporteManual();
};

window.contestarLlamada = function(idLlamada, sourceCiudadano) {
    if (typeof window.iniciarLlamadaEnLinea === 'function'
        && window.iniciarLlamadaEnLinea('civil', sourceCiudadano) === false) return false;

    const now = new Date();
    const gps = window.memoriaGPSLlamadas && window.memoriaGPSLlamadas[idLlamada];
    const operatorElement = document.getElementById('lbl-operador-activo') || document.getElementById('agent-name');
    const telefonoAlertante = window.sigeResolveAlertantAni(
        sourceCiudadano,
        gps && gps.telefono ? String(gps.telefono) : ''
    );
    window.currentCallSource = sourceCiudadano;
    window.lastCallSource = sourceCiudadano;
    window.sigePendingIncludedCall = {
        callId: String(idLlamada || ''),
        sourceId: sourceCiudadano,
        identifier: gps && gps.identifier ? String(gps.identifier) : '',
        dateTime: now.toLocaleString('es-ES', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            timeZone: 'Europe/Madrid'
        }),
        ani: telefonoAlertante,
        name: gps && gps.callerName ? String(gps.callerName) : '',
        location: gps && (gps.street || gps.calle) ? (gps.street || gps.calle) : '',
        operator: operatorElement ? String(operatorElement.textContent || '').trim() : 'OPERADOR 112',
        ap: 'N',
        en: 'N'
    };

    window.abrirPanelDespachoSige();

    if (gps) window.sigeBindExpedientGps(gps, idLlamada);

    const phoneInput = document.getElementById('gest-telf');
    if (phoneInput) phoneInput.value = telefonoAlertante;
    const streetInput = document.getElementById('gest-calle');
    if (streetInput) streetInput.value = gps && (gps.street || gps.calle) ? String(gps.street || gps.calle) : '';
    const sourceInput = document.getElementById('gest-id-origen');
    if (sourceInput) sourceInput.value = sourceCiudadano;

    fetch(`https://${GetParentResourceName()}/contestarLlamada`, {
        method: 'POST',
        body: JSON.stringify({ id: idLlamada, sourceId: sourceCiudadano })
    }).catch(e => void 0);

    if (typeof window.sigeRenderIncludedCalls === 'function') {
        setTimeout(() => window.sigeRenderIncludedCalls(), 0);
    }
    return true;
};

window.rechazarLlamada = function(idLlamada, sourceCiudadano) {
    let callDiv = document.getElementById('ring-' + idLlamada);
    if (callDiv) callDiv.remove();
    let incC = document.getElementById('incoming-calls');
    if (incC && incC.innerHTML.trim() === '') {
        incC.innerHTML = '<div class="text-center text-slate-400 mt-10 italic font-normal text-xs">Sala de espera vacia...</div>';
    }
    fetch(`https://${GetParentResourceName()}/rechazarLlamada`, {
        method: 'POST',
        body: JSON.stringify({ id: idLlamada, sourceId: sourceCiudadano })
    }).catch(e => void 0);
};

window.cerrarExpedienteSige = function() {
    const forzarReposo = function() {
        let idleScreen = document.getElementById('sige-idle-screen');
        let areaCrear = document.getElementById('seneca-area-crear');
        let areaBuscar = document.getElementById('seneca-area-buscar');
        if (idleScreen) { idleScreen.classList.remove('hidden'); idleScreen.classList.add('flex'); }
        if (areaCrear) { areaCrear.classList.add('hidden'); areaCrear.classList.remove('flex'); }
        if (areaBuscar) { areaBuscar.classList.add('hidden'); areaBuscar.classList.remove('flex'); }
    };

    forzarReposo();

    if (window.currentCallSource) {
        fetch(`https://${GetParentResourceName()}/colgarLlamada`, {
            method: 'POST',
            body: JSON.stringify({ sourceId: window.currentCallSource })
        }).catch(e => void 0);
        window.currentCallSource = null;
    }

    try {
        if (typeof window.finalizarLlamadaEnLinea === 'function') window.finalizarLlamadaEnLinea();
    } catch (err) {}
    window.avisoEnEdicionId = null;
    window.avisoEnEdicionDesdeBD = false;

    if (window.sigeDraftToken) {
        fetch(`https://${GetParentResourceName()}/liberarExpedienteSige`, {
            method: 'POST',
            body: JSON.stringify({ token: window.sigeDraftToken })
        }).catch(() => {});
    }
    window.sigeDraftToken = null;
    window.sigeReservedId = null;
    window.reiniciarExpedienteSige();

    let idExp = document.getElementById('gest-incidente-id');
    if (idExp) {
        idExp.innerText = '---';
        idExp.classList.remove('animate-pulse');
    }
    const fecha = document.getElementById('gest-creacion-fecha');
    if (fecha) fecha.innerText = '--/--/---- --:--:--';
    const operador = document.getElementById('lbl-operador-activo');
    if (operador) operador.innerText = '---';

    if (typeof window.switchSenecaTab === 'function') {
        try { window.switchSenecaTab('reposo'); } catch (err) { forzarReposo(); }
    } else {
        forzarReposo();
    }
};

window.addEventListener('message', function(event) {
    const data = event.data || {};
    if (data.action !== 'sige_expediente_reservado' || !data.reserva) return;
    if (String(data.reserva.token || '') !== String(window.sigeDraftToken || '')) return;

    window.sigeReservedId = String(data.reserva.id || '');
    const id = document.getElementById('gest-incidente-id');
    if (id) {
        id.innerText = window.sigeReservedId;
        id.className = 'bg-slate-800 px-2 py-0.5 rounded font-mono text-[9px] font-bold text-white border border-slate-900';
    }
    const fecha = document.getElementById('gest-creacion-fecha');
    if (fecha) fecha.innerText = data.reserva.createdAt || '--/--/---- --:--:--';
    window.sigeRenderExpedientMeta({}, {
        createdAt: data.reserva.createdAt,
        fecha_cambio: data.reserva.createdAt
    });
});

window.contestarYTriangular = function(idLlamada, sourceId) {
    let cajaLlamada = document.getElementById(`ring-${idLlamada}`);
    const accepted = window.contestarLlamada(idLlamada, sourceId);
    if (accepted === false) return;
    if (cajaLlamada) cajaLlamada.remove();

    try {
        let datosGPS = window.memoriaGPSLlamadas ? window.memoriaGPSLlamadas[idLlamada] : null;
        if (datosGPS && typeof window.simularTriangulacion === 'function') {
            window.sigeBindExpedientGps({ ...datosGPS, src: datosGPS.src || sourceId }, idLlamada);
            setTimeout(() => {
                window.simularTriangulacion(datosGPS.calle, "MADRID", datosGPS.x, datosGPS.y);
            }, 100);
        }
    } catch (errorGPS) {
        void 0;
    }
};
