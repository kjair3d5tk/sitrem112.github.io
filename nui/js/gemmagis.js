// GEMMA-GIS - Mapa sanitario operativo
window.gemma = window.gemma || {
    map: null,
    image: null,
    layerGroup: null,
    incidentLayerGroup: null,
    resourceLayerGroup: null,
    imageSize: { width: 6000, height: 8000 },
    bounds: [[-5115.5, -6634.2], [9996.0, 5043.0]],
    selectedAviso: null,
    selectedResource: null,
    relocateAviso: null,
    initialized: false
};

window.gemmaPositions = window.gemmaPositions || {};
window.gemmaIncidentPresence = window.gemmaIncidentPresence || {};
window.gemmaIncidentNumbers = window.gemmaIncidentNumbers || {};
window.gemmaClosedIncidentIds = window.gemmaClosedIncidentIds || new Set();
window.gemmaLoggedIn = window.gemmaLoggedIn || false;
window.gemmaAvisoTtlMs = 5 * 60 * 60 * 1000;

window.gemmaParseNotes = function(value) {
    if (value && typeof value === 'object') return value;
    if (typeof window.parseNotas === 'function') return window.parseNotas(value);
    try {
        const parsed = JSON.parse(String(value || '{}'));
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
        return {};
    }
};

window.gemmaDispatchResources = window.gemmaDispatchResources || [];
window.gemmaDispatchSignature = window.gemmaDispatchSignature || '';
window.gemmaResourceFilterTypes = window.gemmaResourceFilterTypes || new Set([
    'SVA', 'UVI', 'VIR', 'HELICOPTERO', 'UAD MEDICA', 'UAD ENFERMERIA', 'SVB', 'SERVICIO ESPECIAL', 'OTROS'
]);
window.gemmaResourceGuardOnly = window.gemmaResourceGuardOnly || false;
window.gemmaResourceIncidentOnly = window.gemmaResourceIncidentOnly || false;
window.gemmaOperationalStatuses = [
    'CAMBIO DE VEHICULO',
    'GUARDIA',
    'ACTIVO',
    'FALTA MÉDICO',
    'FALTA ENFERMERO',
    'FALTA TECNICO',
    'FALTA CONDUCTOR',
    'FUERA DE BASE',
    'RESERVADO',
    'EN OTRO SERVICIO',
    'LIMPIEZA',
    'REPOSTAJE',
    'SIN PERSONAL OPERATIVO',
    'REPARACIÓN',
    'OTRO INOPERATIVO',
    'NO GUARDIA',
    'COMIDA',
    'DESC-GUARDIA'
];

window.gemmaIsIncidentKeyStatus = function(value) {
    const normalized = String(value || '')
        .trim()
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    return ['MOVILIZACION', 'INTERVENCION', 'SALIDA LUGAR', 'TRANSFERENCIA', 'FINALIZACION']
        .includes(normalized);
};
window.gemmaAllowedResources = window.gemmaAllowedResources || new Set([
    'ALFA010', 'ALFA020', 'ALFA030', 'ALFA040', 'ALFA530', 'ALFA531', 'ALFA550',
    'ALFA551', 'ALFA610', 'ALFA611', 'ALFA612', 'ALFA620', 'ALFA621', 'ALFA622',
    'UVI01', 'UVI02', 'UVI03', 'UVI04', 'UVI05', 'UVI06', 'UVI08', 'UVI17', 'UVI28', 'UVI30',
    'VIR01', 'VIR06', 'VIR09', 'VIR10', 'VIR11', 'VIR15',
    'SUMMA01', 'SUMMA02', 'ALFALIMA01', 'ALFALIMA02',
    'JEFE02', 'ECO01', 'UAD12', 'UAD18', 'ENF10', 'PSICO01'
]);

window.gemmaNormalizeCallsign = function(value) {
    return String(value || '').trim().toUpperCase().replace(/\s+/g, '').replace('ALFA-LIMA-01', 'ALFA-LIMA01');
};

window.gemmaCompactCallsign = function(value) {
    return window.gemmaNormalizeCallsign(value).replace(/[^A-Z0-9]/g, '');
};

window.gemmaIsDeployableResource = function(value) {
    return window.gemmaCompactCallsign(value) !== 'CENTROCOORDINADOR';
};

window.gemmaDynamicSummaResources = window.gemmaDynamicSummaResources || new Set();
window.gemmaUnitManagerResources = window.gemmaUnitManagerResources || [];
window.gemmaResourceCatalogReady = window.gemmaResourceCatalogReady || false;

window.gemmaLooksLikeSummaResource = function(callsign) {
    const cs = String(callsign || '').trim().toUpperCase();
    if (!cs || /^[-\s]+/.test(cs)) return false;
    if (!window.gemmaIsDeployableResource(cs)) return false;
    if (/ESPERANDO|SCU\s*\/\s*CENTRAL/.test(cs)) return false;
    return /[A-Z0-9]/.test(cs);
};

window.gemmaRefreshDynamicSummaResources = function() {
    let categories = [];
    if (typeof window.getUnitChannelCategories === 'function') {
        categories = window.getUnitChannelCategories('ambulance') || [];
    }

    window.gemmaDynamicSummaResources.clear();
    const catalog = [];
    const seen = new Set();
    let managerOrder = 0;
    categories
        .filter(category => String(category && category.cat || '').trim().toUpperCase() === 'SUMMA 112')
        .forEach((category, categoryIndex) => {
        (category.list || []).forEach(callsign => {
            if (!window.gemmaLooksLikeSummaResource(callsign)) return;
            const normalized = window.gemmaNormalizeCallsign(callsign);
            const key = window.gemmaCompactCallsign(normalized);
            if (!key || seen.has(key)) return;
            seen.add(key);
            window.gemmaDynamicSummaResources.add(normalized);
            catalog.push({
                callsign: String(callsign).trim(),
                category: String(category.cat || ''),
                categoryOrder: categoryIndex,
                managerOrder: managerOrder++,
                resourceType: window.gemmaClassifyResource
                    ? (window.gemmaClassifyResource(callsign) || 'OTROS')
                    : 'OTROS'
            });
        });
    });
    window.gemmaUnitManagerResources = catalog;
    window.gemmaResourceCatalogReady = true;
};

window.gemmaIsAllowedResource = function(callsign) {
    if (!window.gemmaIsDeployableResource(callsign)) return false;
    if (!window.gemmaResourceCatalogReady) window.gemmaRefreshDynamicSummaResources();
    const normalized = window.gemmaNormalizeCallsign(callsign);
    if (window.gemmaDynamicSummaResources.size > 0) {
        return window.gemmaDynamicSummaResources.has(normalized);
    }
    return window.gemmaAllowedResources.has(normalized);
};

window.gemmaGetUnitManagerResources = function() {
    if (!window.gemmaResourceCatalogReady) window.gemmaRefreshDynamicSummaResources();
    return window.gemmaUnitManagerResources.filter(resource => window.gemmaIsDeployableResource(resource.callsign)).map(resource => ({
        ...resource,
        resourceType: window.gemmaClassifyResource
            ? window.gemmaClassifyResource(resource.callsign)
            : (resource.resourceType || 'OTROS')
    }));
};

window.addEventListener('unitChannelsUpdated', function() {
    window.gemmaRefreshDynamicSummaResources();
    if (typeof window.gemmaLoadDispatchResources === 'function') window.gemmaLoadDispatchResources();
    if (typeof window.gemmaRender === 'function') {
        window.gemmaRender({ tables: true, incidents: false, resources: true, invalidate: false });
    }
});

window.gemmaLogin = function() {
    window.gemmaLoggedIn = true;
    let login = document.getElementById('gemma-login-screen');
    let body = document.getElementById('gemma-main-body');
    if (login) login.classList.add('hidden');
    if (body) body.classList.remove('hidden');
    if (typeof window.gemmaLoadDispatchResources === 'function') window.gemmaLoadDispatchResources();
    if (typeof window.gemmaRender === 'function') setTimeout(window.gemmaRender, 80);
};

window.gemmaLogout = function() {
    window.gemmaLoggedIn = false;
    let login = document.getElementById('gemma-login-screen');
    let body = document.getElementById('gemma-main-body');
    if (body) body.classList.add('hidden');
    if (login) login.classList.remove('hidden');
};

window.gemmaMinimize = function() {
    if (typeof window.mdtMinimizeDesktopWindow === 'function') {
        window.mdtMinimizeDesktopWindow('gemmagis');
        return;
    }
    if (typeof window.changeTab === 'function') window.changeTab('home');
};

window.gemmaToggleMaximize = function(button) {
    if (typeof window.mdtToggleDesktopWindowMaximize === 'function') {
        window.mdtToggleDesktopWindowMaximize(button, 'gemmagis');
    }
};

window.gemmaClose = function() {
    window.gemmaMinimized = false;
    if (typeof window.mdtResetDesktopWindow === 'function') window.mdtResetDesktopWindow('gemmagis');
    if (typeof window.changeTab === 'function') window.changeTab('home');
};

window.gemmaOpenIncidentResources = function() {
    if (typeof window.changeTab !== 'function') return;
    window.changeTab('sitrem-summa');
    window.setTimeout(() => {
        if (typeof window.sitremSummaOpenIncidentResources === 'function') {
            window.sitremSummaOpenIncidentResources();
        }
    }, 80);
};

window.gemmaCloseFileMenu = function() {
    const menu = document.getElementById('gemma-file-menu');
    const button = document.getElementById('gemma-file-menu-button');
    if (menu) menu.classList.add('hidden');
    if (button) button.setAttribute('aria-expanded', 'false');
};

window.gemmaToggleFileMenu = function(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('gemma-file-menu');
    const button = document.getElementById('gemma-file-menu-button');
    if (!menu) return;
    const opening = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !opening);
    if (button) button.setAttribute('aria-expanded', opening ? 'true' : 'false');
};

window.gemmaOpenClosedIncidents = function() {
    window.gemmaCloseFileMenu();
    if (typeof window.changeTab !== 'function') return;
    window.changeTab('sitrem-summa');
    window.setTimeout(() => {
        if (typeof window.sitremSummaOpenClosedIncidents === 'function') {
            window.sitremSummaOpenClosedIncidents();
        }
    }, 80);
};

window.addEventListener('click', function(event) {
    const menu = document.getElementById('gemma-file-menu');
    const button = document.getElementById('gemma-file-menu-button');
    if (menu && !menu.classList.contains('hidden') && !menu.contains(event.target) && event.target !== button) {
        window.gemmaCloseFileMenu();
    }
});

window.gemmaMarkIncidentClosedLocally = function(sourceId, displayId, incident) {
    const wanted = new Set([String(sourceId || ''), String(displayId || '')].filter(Boolean));
    const updateList = list => {
        if (!Array.isArray(list)) return;
        list.forEach(row => {
            if (!row) return;
            const notes = window.gemmaParseNotes(row.notas);
            if (!wanted.has(String(row.id || '')) && !wanted.has(String(notes.sitrem_number || ''))) return;
            notes.sitrem_status = 'CERRADO';
            notes.sitrem_estado = 'CERRADO';
            notes.sitrem_closed_at = String(incident && (incident.closedAt || incident.closed_at)
                || notes.sitrem_closed_at || '');
            row.notas = typeof row.notas === 'string' ? JSON.stringify(notes) : notes;
        });
    };

    if (typeof registro112Local !== 'undefined') updateList(registro112Local);
    if (typeof avisosTASLocal !== 'undefined') updateList(avisosTASLocal);
    if (Array.isArray(window.registro112Local)) updateList(window.registro112Local);
    if (Array.isArray(window.avisosTASLocal)) updateList(window.avisosTASLocal);
};

window.gemmaMarkIncidentReopenedLocally = function(sourceId, displayId, incident) {
    const wanted = new Set([String(sourceId || ''), String(displayId || '')].filter(Boolean));
    const updateList = list => {
        if (!Array.isArray(list)) return;
        list.forEach(row => {
            if (!row) return;
            const notes = window.gemmaParseNotes(row.notas);
            if (!wanted.has(String(row.id || '')) && !wanted.has(String(notes.sitrem_number || ''))) return;
            notes.sitrem_status = String(incident.sitremStatus || incident.sitrem_status || incident.status || 'EN TIEMPO DE ACTIVACIÓN');
            notes.sitrem_estado = notes.sitrem_status;
            delete notes.sitrem_closed_at;
            delete notes.sitrem_closed_at_epoch;
            delete notes.sitrem_closed_by;
            delete notes.sitrem_status_before_close;
            row.notas = typeof row.notas === 'string' ? JSON.stringify(notes) : notes;
        });
    };

    if (typeof registro112Local !== 'undefined') updateList(registro112Local);
    if (typeof avisosTASLocal !== 'undefined') updateList(avisosTASLocal);
    if (Array.isArray(window.registro112Local)) updateList(window.registro112Local);
    if (Array.isArray(window.avisosTASLocal)) updateList(window.avisosTASLocal);
};

window.gemmaUpdateIncidentAssignmentsLocally = function(sourceId, assignments) {
    const wanted = String(sourceId || '');
    if (!wanted) return;
    const updateList = list => {
        if (!Array.isArray(list)) return;
        list.forEach(row => {
            if (!row || String(row.id || '') !== wanted) return;
            let notes = window.gemmaParseNotes(row.notas);
            notes.sitrem_resource_assignments = Array.isArray(assignments) ? assignments : [];
            notes.unidades_asignadas = notes.sitrem_resource_assignments;
            if (notes.sitrem_resource_assignments.length) {
                const allFinalized = notes.sitrem_resource_assignments.every(assignment => (
                    Boolean(String(assignment && (assignment.finalization || assignment.finalizacion) || '').trim())
                    || String(assignment && (assignment.status || assignment.estado) || '').toUpperCase() === 'FINALIZADO'
                ));
                notes.sitrem_status = allFinalized ? 'FINALIZADO' : 'ACTIVO';
                notes.sitrem_estado = notes.sitrem_status;
            }
            row.notas = typeof row.notas === 'string' ? JSON.stringify(notes) : notes;
        });
    };
    if (typeof registro112Local !== 'undefined') updateList(registro112Local);
    if (typeof avisosTASLocal !== 'undefined') updateList(avisosTASLocal);
    if (Array.isArray(window.registro112Local)) updateList(window.registro112Local);
    if (Array.isArray(window.avisosTASLocal)) updateList(window.avisosTASLocal);
};

window.gemmaSyncAssignmentResourceStates = function(assignments) {
    let changed = false;
    (Array.isArray(assignments) ? assignments : []).forEach(assignment => {
        const item = assignment && typeof assignment === 'object' ? assignment : {};
        const callsign = String(item.callsign || item.recurso || item.resource || '').trim();
        const key = window.gemmaNormalizeCallsign(callsign);
        if (!key) return;

        const status = String(item.status || item.estado || '').trim().toUpperCase();
        const finalization = String(item.finalization || item.finalizacion || '').trim();
        const stateKey = finalization || status === 'FINALIZADO'
            ? 'C6'
            : (item.transfer || item.transferencia
                ? 'C5'
                : (item.departure || item.salida
                    ? 'C4'
                    : (item.intervention || item.intervencion
                        ? 'C3'
                        : (item.mobilization || item.movilizacion ? 'C2' : 'C1'))));
        const visual = stateKey === 'C6' ? 'gris' : (stateKey === 'C1' ? 'verde' : 'amarillo');
        const current = window.gemmaResourceStates[key] || {};
        if (current.clave === stateKey && current.visual === visual) return;
        window.gemmaResourceStates[key] = { clave: stateKey, visual };
        changed = true;
    });
    if (changed) window.gemmaSaveStates();
};

window.addEventListener('message', function(event) {
    if (!event.data) return;

    if (event.data.action === 'gemma_incident_location_updated') {
        window.gemmaApplyIncidentLocationUpdate(event.data.update || {});
        return;
    }

    if (event.data.action === 'sitrem_summa_dispatch_resources') {
        if (typeof window.gemmaApplyDispatchResources === 'function') {
            window.gemmaApplyDispatchResources(event.data.result || {});
        }
        return;
    }

    if (event.data.action === 'sync_units') {
        if (window.gemmaLoggedIn && typeof window.gemmaLoadDispatchResources === 'function') {
            window.gemmaLoadDispatchResources();
        }
        return;
    }

    if (event.data.action === 'sitrem_summa_incident_created') {
        let incident = event.data.incident || {};
        let sourceId = String(incident.sourceId || incident.source_id || incident.id || '');
        let displayId = String(incident.displayId || incident.display_id || '');
        if (sourceId) window.gemmaClosedIncidentIds.delete(sourceId);
        if (displayId) window.gemmaClosedIncidentIds.delete(displayId);
        window.gemmaMarkIncidentReopenedLocally(sourceId, displayId, incident);
        if (sourceId && /^I\d{8}-\d{4}$/i.test(displayId)) {
            window.gemmaIncidentNumbers[sourceId] = displayId.toUpperCase();
        }
        let activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
        if (activeTab === 'gemmagis' && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
            window.gemmaRender();
        }
        return;
    }

    if (event.data.action === 'sitrem_summa_incident_closed') {
        const incident = event.data.incident || {};
        const sourceId = String(incident.sourceId || incident.source_id || '');
        const displayId = String(incident.displayId || incident.display_id || incident.id || '');
        if (sourceId) window.gemmaClosedIncidentIds.add(sourceId);
        if (displayId) window.gemmaClosedIncidentIds.add(displayId);
        window.gemmaMarkIncidentClosedLocally(sourceId, displayId, incident);
        if ((sourceId && String(window.gemma.selectedAviso) === sourceId)
            || (displayId && String(window.gemma.selectedAviso) === displayId)) {
            window.gemma.selectedAviso = null;
            const panel = document.getElementById('gemma-detail-panel');
            if (panel) panel.classList.add('hidden');
        }
        const activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
        if (activeTab === 'gemmagis' && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
            window.gemmaRender({ tables: true, incidents: true, resources: true, invalidate: false });
        }
        return;
    }

    if (event.data.action === 'sitrem_summa_incident_reopened') {
        const incident = event.data.incident || {};
        const sourceId = String(incident.sourceId || incident.source_id || incident.id || '');
        const displayId = String(incident.displayId || incident.display_id || '');
        if (sourceId) window.gemmaClosedIncidentIds.delete(sourceId);
        if (displayId) window.gemmaClosedIncidentIds.delete(displayId);
        window.gemmaMarkIncidentReopenedLocally(sourceId, displayId, incident);
        if (sourceId && /^I\d{8}-\d{4}$/i.test(displayId)) {
            window.gemmaIncidentNumbers[sourceId] = displayId.toUpperCase();
        }
        if (typeof window.gemmaLoadDispatchResources === 'function') window.gemmaLoadDispatchResources();
        const activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
        if (activeTab === 'gemmagis' && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
            window.gemmaRender({ tables: true, incidents: true, resources: true, invalidate: true });
        }
        return;
    }

    if (event.data.action === 'sitrem_summa_resource_assignments_updated') {
        const assignments = event.data.assignments || [];
        window.gemmaUpdateIncidentAssignmentsLocally(event.data.id, assignments);
        window.gemmaSyncAssignmentResourceStates(assignments);
        if (typeof window.gemmaLoadDispatchResources === 'function') window.gemmaLoadDispatchResources();
        const activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
        if (activeTab === 'gemmagis' && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
            window.gemmaRender({ tables: true, incidents: true, resources: true, invalidate: true });
        }
        return;
    }

    if (event.data.action === 'sitrem_summa_incident_presence') {
        let presence = event.data.data || {};
        let incidentId = String(presence.id || '');
        if (incidentId) {
            if (presence.active) window.gemmaIncidentPresence[incidentId] = true;
            else delete window.gemmaIncidentPresence[incidentId];
        }
        let activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
        if (activeTab === 'gemmagis' && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
            window.gemmaRender();
        }
        return;
    }

    if (event.data.action === 'gemma_sync_positions') {
        window.gemmaPositions = event.data.positions || {};
    } else if (event.data.action === 'gemma_sync_position' && event.data.src) {
        let position = event.data.position || {};
        if (typeof myCurrentUnit !== 'undefined' && myCurrentUnit) position.callsign = myCurrentUnit;
        window.gemmaPositions[String(event.data.src)] = position;
    } else {
        return;
    }

    let activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
    if (activeTab === 'gemmagis' && typeof window.gemmaRender === 'function') {
        window.gemmaRender({ tables: false, incidents: false, resources: true, invalidate: false });
    }
});

window.gemmaResourceStates = window.gemmaResourceStates || {};
try {
    window.gemmaResourceStates = JSON.parse(localStorage.getItem('gemmaResourceStates') || '{}');
} catch(e) {
    window.gemmaResourceStates = {};
}

window.gemmaSaveStates = function() {
    try { localStorage.setItem('gemmaResourceStates', JSON.stringify(window.gemmaResourceStates)); } catch(e) {}
};

window.gemmaTimeText = function(value) {
    if (!value) return '--:--';
    let text = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}/.test(text)) {
        let date = new Date(text.includes('T') ? text : text.replace(' ', 'T'));
        if (!Number.isNaN(date.getTime())) {
            let parts = new Intl.DateTimeFormat('es-ES', {
                timeZone: 'Europe/Madrid',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23'
            }).formatToParts(date);
            let byType = {};
            parts.forEach(part => { if (part.type !== 'literal') byType[part.type] = part.value; });
            return `${byType.hour}:${byType.minute}`;
        }
    }
    let match = text.match(/(\d{1,2}:\d{2})/);
    return match ? match[1] : text;
};

window.gemmaFormatMadridDateTime = function(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--/--/---- --:--:--';
    let parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);
    let byType = {};
    parts.forEach(part => { if (part.type !== 'literal') byType[part.type] = part.value; });
    return `${byType.day}/${byType.month}/${byType.year} ${byType.hour}:${byType.minute}:${byType.second}`;
};

window.gemmaIncidentDateTime = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let candidates = [
        nData.created_at, nData.createdAt, nData.timestamp, nData.fecha_hora, nData.datetime,
        aviso && aviso.fecha, aviso && aviso.created_at, aviso && aviso.createdAt,
        nData.hora, aviso && aviso.hora
    ];
    let timeOnly = '';

    for (let value of candidates) {
        if (value === undefined || value === null || value === '') continue;
        let text = String(value).trim();
        if (/^\d{10,13}$/.test(text)) {
            let timestamp = Number(text);
            let date = new Date(timestamp < 100000000000 ? timestamp * 1000 : timestamp);
            if (!Number.isNaN(date.getTime())) return window.gemmaFormatMadridDateTime(date);
        }

        let sql = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (sql) {
            return `${sql[3].padStart(2, '0')}/${sql[2].padStart(2, '0')}/${sql[1]} ${sql[4].padStart(2, '0')}:${sql[5]}:${sql[6] || '00'}`;
        }

        let spanish = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (spanish) {
            return `${spanish[1].padStart(2, '0')}/${spanish[2].padStart(2, '0')}/${spanish[3]} ${spanish[4].padStart(2, '0')}:${spanish[5]}:${spanish[6] || '00'}`;
        }

        let clock = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
        if (clock && !timeOnly) timeOnly = `${clock[1].padStart(2, '0')}:${clock[2]}:${clock[3] || '00'}`;
    }

    if (timeOnly) {
        let now = window.gemmaMadridDateParts();
        return `${now.day}/${now.month}/${now.year} ${timeOnly}`;
    }
    let parsed = window.gemmaAvisoDate(aviso, nData);
    return parsed ? window.gemmaFormatMadridDateTime(parsed) : '--/--/---- --:--:--';
};

window.gemmaIncidentDisplayId = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let candidates = [
        nData.sitrem_number,
        nData.sitremNumber,
        aviso && aviso.sitrem_number,
        aviso && aviso.sitremNumber,
        aviso && aviso.displayId,
        aviso && aviso.display_id,
        aviso && window.gemmaIncidentNumbers[String(aviso.id || '')],
        aviso && aviso.id
    ];
    for (let value of candidates) {
        let text = String(value || '').trim().toUpperCase();
        let official = text.match(/^I(\d{8})-(\d{1,4})$/);
        if (official) return `I${official[1]}-${official[2].padStart(4, '0')}`;
    }

    let dateKey = String(nData.sitrem_date_key || nData.date_key || '').replace(/\D/g, '').slice(0, 8);
    if (dateKey.length !== 8) {
        let formatted = window.gemmaIncidentDateTime(aviso, nData);
        let date = formatted.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (date) dateKey = `${date[3]}${date[2]}${date[1]}`;
    }
    if (dateKey.length !== 8) {
        let now = window.gemmaMadridDateParts();
        dateKey = `${now.year}${now.month}${now.day}`;
    }

    let rawId = String((aviso && aviso.id) || '');
    let sequence = String(nData.sitrem_sequence || nData.sequence_number || '').replace(/\D/g, '');
    if (!sequence) {
        let trailing = rawId.match(/(\d{1,4})$/);
        sequence = trailing ? trailing[1] : '0';
    }
    return `I${dateKey}-${sequence.slice(-4).padStart(4, '0')}`;
};

window.gemmaMadridDateParts = function() {
    let parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date());
    let byType = {};
    parts.forEach(part => { if (part.type !== 'literal') byType[part.type] = part.value; });
    return byType;
};

window.gemmaMadridNow = function() {
    let p = window.gemmaMadridDateParts();
    return new Date(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`);
};

window.gemmaAvisoDate = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let candidates = [
        nData.created_at,
        nData.createdAt,
        nData.timestamp,
        nData.fecha_hora,
        nData.datetime,
        aviso && aviso.fecha,
        aviso && aviso.created_at,
        aviso && aviso.createdAt,
        nData.hora,
        aviso && aviso.hora
    ];

    for (let value of candidates) {
        if (value === undefined || value === null || value === '') continue;

        if (typeof value === 'number' || /^\d{10,13}$/.test(String(value).trim())) {
            let num = Number(value);
            if (!Number.isFinite(num)) continue;
            let date = new Date(num < 100000000000 ? num * 1000 : num);
            if (!Number.isNaN(date.getTime())) return date;
        }

        let text = String(value).trim();
        let iso = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (iso) {
            let date = new Date(`${iso[1]}-${iso[2]}-${iso[3]}T${iso[4].padStart(2, '0')}:${iso[5]}:${iso[6] || '00'}`);
            if (!Number.isNaN(date.getTime())) return date;
        }

        let spanish = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (spanish) {
            let date = new Date(`${spanish[3]}-${spanish[2].padStart(2, '0')}-${spanish[1].padStart(2, '0')}T${spanish[4].padStart(2, '0')}:${spanish[5]}:${spanish[6] || '00'}`);
            if (!Number.isNaN(date.getTime())) return date;
        }

        let onlyTime = text.match(/(\d{1,2}):(\d{2})/);
        if (onlyTime) {
            let p = window.gemmaMadridDateParts();
            let date = new Date(`${p.year}-${p.month}-${p.day}T${onlyTime[1].padStart(2, '0')}:${onlyTime[2]}:00`);
            let now = window.gemmaMadridNow();
            if (date.getTime() - now.getTime() > 60 * 60 * 1000) {
                date.setDate(date.getDate() - 1);
            }
            return date;
        }
    }

    return null;
};

window.gemmaAvisoCaducado = function(aviso, nData) {
    let date = window.gemmaAvisoDate(aviso, nData);
    if (!date) return false;
    return window.gemmaMadridNow().getTime() - date.getTime() >= window.gemmaAvisoTtlMs;
};

window.gemmaUnitsArray = function() {
    if (!activeUnitsDB) return [];
    if (Array.isArray(activeUnitsDB)) return activeUnitsDB.filter(Boolean);
    let arr = [];
    for (let k in activeUnitsDB) {
        if (activeUnitsDB[k]) {
            activeUnitsDB[k].src = activeUnitsDB[k].src || k;
            arr.push(activeUnitsDB[k]);
        }
    }
    return arr;
};

window.gemmaIsSummaResource = function(unit) {
    if (!unit || !unit.callsign) return false;
    let cs = String(unit.callsign).toUpperCase();
    if (unit.job === 'ambulance') return true;
    return /^(ALFA|UVI|VIR|UAD|ENF|ALFA-LIMA|SUMMA|SCU|PSICO|ECO|JOTA)/.test(cs);
};

window.gemmaVehicleIcon = function(callsign) {
    let cs = String(callsign || '').toUpperCase();
    if (/^(UAD|ENF)/.test(cs)) return 'img/gemmagis/coche.png';
    return 'img/gemmagis/ambulancia.png';
};

window.gemmaHashPoint = function(seed, kind) {
    let s = String(seed || '0');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    h = Math.abs(h);
    let cluster = h % 4;
    let south = window.gemma.bounds[0][0];
    let west = window.gemma.bounds[0][1];
    let north = window.gemma.bounds[1][0];
    let east = window.gemma.bounds[1][1];
    let width = east - west;
    let height = north - south;
    let bases = kind === 'resource'
        ? [[0.26, 0.24], [0.33, 0.56], [0.65, 0.38], [0.76, 0.70]]
        : [[0.21, 0.36], [0.39, 0.44], [0.55, 0.30], [0.70, 0.54]];
    let base = bases[cluster];
    let y = Math.max(south + 120, Math.min(north - 120, south + (base[0] * height) + ((h % 700) - 350)));
    let x = Math.max(west + 120, Math.min(east - 120, west + (base[1] * width) + (((h / 17) % 850) - 425)));
    return [y, x];
};

window.gemmaNormalizePosition = function(coords) {
    if (!coords) return null;
    let x = Number(coords.x);
    let y = Number(coords.y);
    let z = Number(coords.z || 0);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return {
        x: x,
        y: y,
        z: Number.isFinite(z) ? z : 0,
        heading: Number(coords.heading || 0),
        street: coords.street || 'SIN VIA',
        updated: coords.updated || null,
        src: coords.src
    };
};

window.gemmaGtaToMapPoint = function(coords) {
    let pos = window.gemmaNormalizePosition(coords);
    if (!pos) return null;
    let south = window.gemma.bounds[0][0];
    let west = window.gemma.bounds[0][1];
    let north = window.gemma.bounds[1][0];
    let east = window.gemma.bounds[1][1];
    let lat = Math.max(south, Math.min(north, pos.y));
    let lng = Math.max(west, Math.min(east, pos.x));
    return [lat, lng];
};

window.gemmaAvisoCoordinates = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let pos = nData.sige_pos || nData.gemma_pos || nData.gemmaPos || nData.gps || nData.gps_pos || nData.coords || nData.coordenadas || null;
    if (!pos && aviso) {
        pos = (aviso.x !== undefined && aviso.y !== undefined) ? aviso : null;
    }
    if (pos) {
        let lat = Number(pos.y !== undefined ? pos.y : pos.lat);
        let lng = Number(pos.x !== undefined ? pos.x : pos.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return {
                x: lng,
                y: lat,
                z: Number(pos.z || 0),
                heading: Number(pos.heading || 0),
                street: String(pos.street || pos.calle || ''),
                updated: pos.updated || null,
                src: pos.src
            };
        }
    }
    return null;
};

window.gemmaAvisoPoint = function(aviso) {
    let pos = window.gemmaAvisoCoordinates(aviso);
    if (pos) return [pos.y, pos.x];
    return window.gemmaHashPoint(aviso && aviso.id, 'incident');
};

window.gemmaFindAviso = function(id) {
    return window.gemmaGetAvisos(true).find(aviso => String(aviso.id) === String(id)) || null;
};

window.gemmaPrepareAvisoForSync = function(aviso, nData) {
    aviso.notas = JSON.stringify(nData);
    aviso.acceso = aviso.acceso || '';
    aviso.agencias = window.gemmaParseAgencias(aviso);
    aviso.tipo = aviso.tipo || 'NO TIPIFICADO';
    aviso.ubicacion = aviso.ubicacion || 'SIN UBICACION';
    return aviso;
};

window.gemmaSyncAviso = function(aviso) {
    if (!aviso) return;
    fetch(`https://${GetParentResourceName()}/actualizarRegistro112`, {
        method: 'POST',
        body: JSON.stringify(aviso)
    }).catch(e => {});
};

window.gemmaApplyIncidentLocationUpdate = function(update) {
    update = update || {};
    const incidentId = String(update.id || '');
    if (!incidentId || !update.notas) return;

    const lists = [];
    const addList = list => {
        if (Array.isArray(list) && !lists.includes(list)) lists.push(list);
    };
    if (typeof registro112Local !== 'undefined') addList(registro112Local);
    if (typeof avisosTASLocal !== 'undefined') addList(avisosTASLocal);
    addList(window.registro112Local);
    addList(window.avisosTASLocal);

    lists.forEach(list => {
        const index = list.findIndex(item => String(item && item.id) === incidentId);
        if (index === -1) return;
        list[index].notas = update.notas;
    });

    if (window.gemma.selectedAviso && String(window.gemma.selectedAviso) === incidentId) {
        const selected = window.gemmaFindAviso(incidentId);
        if (selected) window.gemmaOpenAvisoDetail(selected);
    }

    const activeTab = typeof currentActiveTab !== 'undefined' ? currentActiveTab : '';
    if (activeTab === 'gemmagis' && typeof window.gemmaRender === 'function') {
        window.gemmaRender({ tables: false, incidents: true, resources: false, invalidate: false });
    }
};

window.gemmaPersistIncidentLocation = async function(payload) {
    try {
        const response = await fetch(`https://${GetParentResourceName()}/gemmaUpdateIncidentLocation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload || {})
        });
        return await response.json();
    } catch (error) {
        return { ok: false, message: 'No se ha podido contactar con el modulo GEMMA.' };
    }
};

window.gemmaRefreshAvisoLocal = function(aviso, id) {
    if (!aviso && id !== undefined && id !== null) aviso = window.gemmaFindAviso(id);
    if (!aviso) return;

    let targetId = String(id !== undefined && id !== null ? id : aviso.id);
    let updateList = function(list) {
        if (!Array.isArray(list)) return;
        let idx = list.findIndex(a => String(a.id) === targetId);
        if (idx !== -1) list[idx] = aviso;
        else list.unshift(aviso);
    };

    if (typeof avisosTASLocal !== 'undefined') updateList(avisosTASLocal);
    if (typeof registro112Local !== 'undefined') updateList(registro112Local);
    if (Array.isArray(window.avisosTASLocal)) updateList(window.avisosTASLocal);
    if (Array.isArray(window.registro112Local)) updateList(window.registro112Local);

    if (typeof window.renderTasStatesTable === 'function') {
        let tasId = typeof tasAbiertoId !== 'undefined' ? tasAbiertoId : window.tasAbiertoId;
        if (String(tasId || '') === targetId) window.renderTasStatesTable(targetId);
    }
    if (typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS();
    if (typeof window.renderListaCECOP === 'function') window.renderListaCECOP();
    if (typeof window.renderMiniTas === 'function') {
        let panel = document.getElementById('panel-mini-tas');
        if (panel && !panel.classList.contains('hidden')) window.renderMiniTas();
    }
};

window.gemmaEstadoDesdeClave = function(clave) {
    let c = String(clave || '').toUpperCase();
    if (c === 'C2') return 'Movilizacion';
    if (c === 'C3') return 'Intervencion';
    if (c === 'C4') return 'Salida lugar';
    if (c === 'C5') return 'Transferencia';
    if (c === 'C6') return 'Finalizado';
    if (c === 'C8') return 'Disponible';
    if (c === 'C10') return 'No disponible';
    return 'Disponible';
};

window.gemmaUnitSrc = function(unit) {
    if (!unit) return null;
    let src = unit.src !== undefined ? unit.src : (unit.source !== undefined ? unit.source : unit.serverId);
    return src !== undefined && src !== null && src !== '' ? String(src) : null;
};

window.gemmaUnitPosition = function(unit) {
    let src = window.gemmaUnitSrc(unit);
    return src ? window.gemmaNormalizePosition(window.gemmaPositions[src]) : null;
};

window.gemmaUnitPoint = function(unit) {
    let pos = window.gemmaUnitPosition(unit);
    return pos ? window.gemmaGtaToMapPoint(pos) : null;
};

window.gemmaParseAgencias = function(aviso) {
    if (!aviso) return [];
    if (Array.isArray(aviso.agencias)) return aviso.agencias;
    if (Array.isArray(aviso.agencia)) return aviso.agencia;
    let raw = aviso.agencias || aviso.agencia || '';
    if (typeof raw === 'string') {
        try {
            let parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        } catch(e) {}
        return raw.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
};

window.gemmaEscapeHtml = function(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

window.gemmaResourceValue = function(values, callsign) {
    if (!values || typeof values !== 'object') return undefined;
    let wanted = window.gemmaCompactCallsign(callsign);
    for (let key of Object.keys(values)) {
        if (window.gemmaCompactCallsign(key) === wanted) return values[key];
    }
    return undefined;
};

window.gemmaIncidentResources = function(nData) {
    nData = nData && typeof nData === 'object' ? nData : {};
    let result = [];
    let seen = new Set();
    let append = value => {
        let callsign = typeof value === 'object' && value
            ? (value.callsign || value.recurso || value.resource || '')
            : value;
        callsign = String(callsign || '').trim();
        let key = window.gemmaCompactCallsign(callsign);
        if (!callsign || !key || seen.has(key)) return;
        seen.add(key);
        result.push(callsign);
    };
    (Array.isArray(nData.unidades_asignadas) ? nData.unidades_asignadas : []).forEach(append);
    (Array.isArray(nData.sitrem_resource_assignments) ? nData.sitrem_resource_assignments : []).forEach(append);
    return result;
};

window.gemmaResourceIsFinalized = function(nData, callsign) {
    nData = nData && typeof nData === 'object' ? nData : {};
    let isFinalValue = value => {
        if (value === true) return true;
        if (value && typeof value === 'object') return Object.keys(value).length > 0;
        let text = String(value || '').trim().toUpperCase();
        return Boolean(text) && !['FALSE', '0', 'NO'].includes(text);
    };
    let keys = window.gemmaResourceValue(nData.claves, callsign);
    if (keys && typeof keys === 'object' && Boolean(keys.C6)) return true;
    if (isFinalValue(window.gemmaResourceValue(nData.recursos_finalizados, callsign))) return true;
    if (isFinalValue(window.gemmaResourceValue(nData.finalizaciones, callsign))) return true;
    let stateText = String(window.gemmaResourceValue(nData.estados_recursos, callsign) || '').toUpperCase();
    if (stateText.includes('FINALIZ')) return true;

    let assignment = (Array.isArray(nData.sitrem_resource_assignments) ? nData.sitrem_resource_assignments : [])
        .find(item => window.gemmaCompactCallsign(item && (item.callsign || item.recurso || item.resource)) === window.gemmaCompactCallsign(callsign));
    if (!assignment) return false;
    return Boolean(String(assignment.finalization || assignment.finalizacion || '').trim())
        || String(assignment.status || assignment.estado || '').toUpperCase() === 'FINALIZADO';
};

window.gemmaIngestIncidentResourceStates = function(aviso) {
    if (!aviso) return;

    let nData = window.gemmaParseNotes(aviso.notas);
    let resources = window.gemmaIncidentResources(nData);
    let seen = new Set(resources.map(window.gemmaCompactCallsign));

    [nData.claves, nData.estados_recursos, nData.recursos_finalizados, nData.finalizaciones]
        .filter(values => values && typeof values === 'object' && !Array.isArray(values))
        .forEach(values => {
            Object.keys(values).forEach(callsign => {
                let compact = window.gemmaCompactCallsign(callsign);
                if (!compact || seen.has(compact)) return;
                seen.add(compact);
                resources.push(callsign);
            });
        });

    let changed = false;
    resources.forEach(callsign => {
        let key = window.gemmaNormalizeCallsign(callsign);
        if (!key) return;

        let keys = window.gemmaResourceValue(nData.claves, callsign);
        keys = keys && typeof keys === 'object' ? keys : {};
        let stateText = String(window.gemmaResourceValue(nData.estados_recursos, callsign) || '').toUpperCase();
        let finalized = window.gemmaResourceValue(nData.recursos_finalizados, callsign) === true
            || Boolean(window.gemmaResourceValue(nData.finalizaciones, callsign))
            || stateText.includes('FINALIZ');
        let syncedKey = finalized
            ? 'C6'
            : (['C6', 'C5', 'C4', 'C3', 'C2'].find(code => Boolean(keys[code])) || '');

        if (!syncedKey) return;
        window.gemmaResourceStates[key] = {
            clave: syncedKey,
            visual: syncedKey === 'C6' ? 'gris' : 'amarillo'
        };
        changed = true;
    });

    if (changed) window.gemmaSaveStates();
};

window.gemmaIncidentPriority = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let assignment = Array.isArray(nData.sitrem_resource_assignments) ? nData.sitrem_resource_assignments[0] : null;
    let candidates = [
        nData.sitrem_medical_priority,
        nData.clasificacion_inicial_prioridad,
        nData.medicalPriority,
        assignment && (assignment.priority !== undefined ? assignment.priority : assignment.prioridad),
        aviso && aviso.prioridad,
        nData.prioridad
    ];
    for (let value of candidates) {
        if (value === undefined || value === null || String(value).trim() === '') continue;
        let match = String(value).match(/[0-3]/);
        if (match) return match[0];
    }
    return '3';
};

window.gemmaIncidentClassification = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    return String(nData.sitrem_medical_classification || nData.clasificacion_inicial_medico
        || nData.motivo_consulta || (aviso && aviso.tipo) || 'NO TIPIFICADO');
};

window.gemmaIncidentAddress = function(aviso, nData) {
    nData = nData || window.gemmaParseNotes(aviso && aviso.notas);
    let streetType = String(nData.sitrem_street_type || nData.tipo_via || '').trim();
    let streetName = String(nData.sitrem_street_name || nData.nombre_via || '').trim();
    let numberType = String(nData.sitrem_number_type || nData.tipo_num || '').trim();
    let number = String(nData.sitrem_street_number || nData.numero_via || '').trim();
    let parts = [streetType, streetName, numberType, number].filter(Boolean);
    if (nData.sitrem_block) parts.push(`BLOQ ${nData.sitrem_block}`);
    if (nData.sitrem_stair) parts.push(`ESC ${nData.sitrem_stair}`);
    if (nData.sitrem_floor) parts.push(`PISO ${nData.sitrem_floor}`);
    if (nData.sitrem_door) parts.push(`PUERTA ${nData.sitrem_door}`);
    if (parts.length) return parts.join(' ');
    return String(nData.calle || (aviso && (aviso.calle || aviso.ubicacion)) || 'SIN DIRECCION');
};

window.gemmaGetAvisos = function(includeFinalizados) {
    let tas = typeof avisosTASLocal !== 'undefined' && Array.isArray(avisosTASLocal) ? avisosTASLocal : [];
    let registry = typeof registro112Local !== 'undefined' && Array.isArray(registro112Local) ? registro112Local : [];
    let sitremOpen = typeof window.sitremSummaGetOpenIncidents === 'function'
        ? window.sitremSummaGetOpenIncidents()
        : [];
    let byId = new Map();
    registry.concat(tas, sitremOpen).forEach(aviso => {
        if (!aviso || aviso.id === undefined || aviso.id === null) return;
        const id = String(aviso.id);
        const previous = byId.get(id);
        if (!previous) {
            byId.set(id, aviso);
            return;
        }

        const previousNotes = window.gemmaParseNotes(previous.notas);
        const incomingNotes = window.gemmaParseNotes(aviso.notas);
        const incomingPosition = window.gemmaAvisoCoordinates(aviso, incomingNotes);
        const previousPosition = window.gemmaAvisoCoordinates(previous, previousNotes);
        const position = incomingPosition || previousPosition;
        const mergedNotes = { ...previousNotes, ...incomingNotes };
        if (position) {
            mergedNotes.sige_pos = position;
            mergedNotes.gemma_pos = position;
            mergedNotes.gps_pos = position;
            mergedNotes.coords = position;
        }

        byId.set(id, {
            ...previous,
            ...aviso,
            x: position ? position.x : aviso.x,
            y: position ? position.y : aviso.y,
            z: position ? position.z : aviso.z,
            notas: JSON.stringify(mergedNotes)
        });
    });
    return Array.from(byId.values()).filter(aviso => {
        let nData = window.gemmaParseNotes(aviso.notas);
        const sourceId = String(aviso.id || '');
        const displayId = String(nData.sitrem_number || '');
        const sitremStatus = String(nData.sitrem_status || nData.sitrem_estado || '').trim().toUpperCase();
        const manuallyClosed = ['CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(sitremStatus)
            || Boolean(nData.sitrem_closed_at || nData.fecha_cierre_sitrem);
        if (manuallyClosed || window.gemmaClosedIncidentIds.has(sourceId)
            || (displayId && window.gemmaClosedIncidentIds.has(displayId))) return false;
        if (nData.borrador === true || nData.archivado_sige === true || String(nData.sige_status || '').toUpperCase() === 'BORRADOR') return false;
        if (nData.sitrem_open_registry !== true && window.gemmaAvisoCaducado(aviso, nData)) return false;
        let ags = window.gemmaParseAgencias(aviso);
        if (!ags.some(ag => ag === 'SUMMA 112' || ag === 'SAMUR-PC')) return false;
        const liveSitremIncident = nData.sitrem_open_registry === true;
        const finalizado = liveSitremIncident
            ? sitremStatus === 'FINALIZADO'
            : (String(nData.estado_global || '').toUpperCase() === 'FINALIZADO'
                || Boolean(window.checkAvisoFinalizado && window.checkAvisoFinalizado(aviso)));
        if (nData.archivado_cecop) return false;
        if (!includeFinalizados && finalizado && !liveSitremIncident) return false;
        return true;
    }).sort((left, right) => {
        let leftDate = window.gemmaAvisoDate(left) || new Date(0);
        let rightDate = window.gemmaAvisoDate(right) || new Date(0);
        return rightDate.getTime() - leftDate.getTime();
    });
};

window.gemmaClassifyResource = function(callsign) {
    const compact = window.gemmaCompactCallsign(callsign);
    if (compact.startsWith('ALFALIMA') || compact.startsWith('PSICO01') || compact.startsWith('ECO')
        || compact.startsWith('JOTA') || compact.startsWith('JEFE') || compact.startsWith('NEONATOS')
        || compact.startsWith('TRANSPLANTES')) return 'SERVICIO ESPECIAL';
    if (compact === 'SUMMA01') return 'HELICOPTERO';
    if (compact.startsWith('UVI')) return 'UVI';
    if (compact.startsWith('VIR')) return 'VIR';
    if (compact.startsWith('ALFA')) return 'SVB';
    if (compact.startsWith('UAD')) return 'UAD MEDICA';
    if (compact.startsWith('ENF')) return 'UAD ENFERMERIA';
    return 'OTROS';
};

window.gemmaResourceOrder = function(resource) {
    const type = String(resource && (resource.resourceType || window.gemmaClassifyResource(resource.callsign)) || '').toUpperCase();
    return ({ UVI: 1, VIR: 2, HELICOPTERO: 3, SVB: 4, 'UAD MEDICA': 5, 'UAD ENFERMERIA': 6, 'SERVICIO ESPECIAL': 7, OTROS: 8 })[type] || 99;
};

window.gemmaSpecialResourceOrder = function(resource) {
    const compact = window.gemmaCompactCallsign(resource && resource.callsign);
    if (compact.startsWith('ALFALIMA')) return 1;
    if (compact.startsWith('ECO')) return 2;
    if (compact.startsWith('JEFE')) return 3;
    if (compact.startsWith('PSICO')) return 4;
    if (compact.startsWith('NEONATOS')) return 5;
    if (compact.startsWith('TRANSPLANTES')) return 6;
    if (compact.startsWith('JOTA')) return 7;
    return 99;
};

window.gemmaSortResources = function(resources) {
    return resources.sort((left, right) => {
        const groupDifference = window.gemmaResourceOrder(left) - window.gemmaResourceOrder(right);
        if (groupDifference !== 0) return groupDifference;
        if (window.gemmaResourceOrder(left) === 7) {
            const specialDifference = window.gemmaSpecialResourceOrder(left) - window.gemmaSpecialResourceOrder(right);
            if (specialDifference !== 0) return specialDifference;
        }
        const leftManagerOrder = Number(left && left.managerOrder);
        const rightManagerOrder = Number(right && right.managerOrder);
        if (Number.isFinite(leftManagerOrder) && Number.isFinite(rightManagerOrder)
            && leftManagerOrder !== rightManagerOrder) return leftManagerOrder - rightManagerOrder;
        return String(left.callsign || '').localeCompare(String(right.callsign || ''), 'es', { numeric: true });
    });
};

window.gemmaApplyDispatchResources = function(result) {
    if (!result || result.ok !== true || !Array.isArray(result.resources)) return false;
    const seen = new Set();
    const resources = result.resources.map(resource => {
        const callsign = String(resource && resource.callsign || '').trim();
        return {
            ...(resource || {}),
            callsign,
            resourceType: String(resource && resource.resourceType || window.gemmaClassifyResource(callsign)).toUpperCase(),
            componentCount: Math.max(0, Number(resource && resource.componentCount) || 0),
            tabletSessionCount: Math.max(0, Number(resource && resource.tabletSessionCount) || 0),
            incidentCount: Math.max(0, Math.floor(Number(resource && resource.incidentCount) || 0)),
            onGuardia: resource && resource.onGuardia === true,
            guardStatus: String(resource && resource.guardStatus || (resource && resource.onGuardia === true ? 'GUARDIA' : 'NO GUARDIA')).toUpperCase()
        };
    }).filter(resource => {
        const key = window.gemmaCompactCallsign(resource.callsign);
        if (!key || !window.gemmaIsDeployableResource(resource.callsign) || !resource.resourceType || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
    const signature = JSON.stringify(resources);
    const changed = signature !== window.gemmaDispatchSignature;
    window.gemmaDispatchResources = resources;
    window.gemmaDispatchSignature = signature;
    if (changed && window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
        window.gemmaRender({ tables: true, incidents: false, resources: true, invalidate: false });
    }
    return true;
};

window.gemmaLoadDispatchResources = function() {
    const now = Date.now();
    if (window.gemmaDispatchLoading || (now - Number(window.gemmaDispatchLastRequest || 0)) < 500) return;
    window.gemmaDispatchLoading = true;
    window.gemmaDispatchLastRequest = now;
    fetch(`https://${GetParentResourceName()}/sitremSummaDispatchResources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: '{}'
    }).then(response => response.json()).then(result => {
        window.gemmaApplyDispatchResources(result || {});
    }).catch(() => {}).finally(() => {
        window.gemmaDispatchLoading = false;
    });
    fetch(`https://${GetParentResourceName()}/getUnitChannels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: '{}'
    }).catch(() => {});
};

window.gemmaGetResources = function() {
    const liveUnits = window.gemmaUnitsArray()
        .filter(window.gemmaIsSummaResource)
        .filter(unit => window.gemmaIsAllowedResource(unit.callsign));
    const liveByCallsign = new Map();
    liveUnits.forEach(unit => {
        const key = window.gemmaCompactCallsign(unit.callsign);
        if (!key) return;
        if (!liveByCallsign.has(key)) liveByCallsign.set(key, { unit, count: 0, sources: [] });
        const entry = liveByCallsign.get(key);
        entry.count += 1;
        const source = window.gemmaUnitSrc(unit);
        if (source && !entry.sources.includes(source)) entry.sources.push(source);
    });
    const dispatchByCallsign = new Map();
    window.gemmaDispatchResources.forEach(resource => {
        const key = window.gemmaCompactCallsign(resource.callsign);
        if (key && !dispatchByCallsign.has(key)) dispatchByCallsign.set(key, resource);
    });
    const resources = [];
    const seen = new Set();
    const catalogResources = window.gemmaGetUnitManagerResources();
    catalogResources.forEach(catalogResource => {
        const key = window.gemmaCompactCallsign(catalogResource.callsign);
        if (!key || seen.has(key)) return;
        const dispatchResource = dispatchByCallsign.get(key) || {};
        const liveEntry = liveByCallsign.get(key) || { unit: {}, count: 0, sources: [] };
        const live = liveEntry.unit || {};
        const dispatchSources = Array.isArray(dispatchResource.sources) ? dispatchResource.sources : [];
        const componentCount = Math.max(0, Number(dispatchResource.componentCount) || 0);
        const tabletSessionCount = Math.max(0, Number(dispatchResource.tabletSessionCount) || 0);
        const onGuardia = dispatchResource.onGuardia === true || tabletSessionCount > 0;
        resources.push({
            ...catalogResource,
            ...dispatchResource,
            ...live,
            callsign: catalogResource.callsign,
            category: catalogResource.category || dispatchResource.category || live.category || '',
            managerOrder: catalogResource.managerOrder,
            resourceType: dispatchResource.resourceType || catalogResource.resourceType
                || window.gemmaClassifyResource(catalogResource.callsign),
            src: window.gemmaUnitSrc(live) || String(dispatchSources[0] || liveEntry.sources[0] || ''),
            sources: dispatchSources.length ? dispatchSources : liveEntry.sources,
            onGuardia,
            guardStatus: String(dispatchResource.guardStatus || (onGuardia ? 'GUARDIA' : 'NO GUARDIA')).toUpperCase(),
            componentCount,
            tabletSessionCount,
            incidentCount: Math.max(0, Math.floor(Number(dispatchResource.incidentCount) || 0))
        });
        seen.add(key);
    });
    window.gemmaDispatchResources.forEach(dispatchResource => {
        const key = window.gemmaCompactCallsign(dispatchResource.callsign);
        if (!key || seen.has(key)) return;
        if (catalogResources.length) return;
        const liveEntry = liveByCallsign.get(key) || { unit: {}, count: 0, sources: [] };
        const live = liveEntry.unit || {};
        const sources = Array.isArray(dispatchResource.sources) ? dispatchResource.sources : [];
        const componentCount = Math.max(0, Number(dispatchResource.componentCount) || 0);
        const tabletSessionCount = Math.max(0, Number(dispatchResource.tabletSessionCount) || 0);
        const onGuardia = dispatchResource.onGuardia === true || tabletSessionCount > 0;
        resources.push({
            ...dispatchResource,
            ...live,
            callsign: dispatchResource.callsign,
            resourceType: dispatchResource.resourceType || window.gemmaClassifyResource(dispatchResource.callsign),
            src: window.gemmaUnitSrc(live) || String(sources[0] || liveEntry.sources[0] || ''),
            onGuardia,
            guardStatus: String(dispatchResource.guardStatus || (onGuardia ? 'GUARDIA' : 'NO GUARDIA')).toUpperCase(),
            componentCount,
            tabletSessionCount,
            incidentCount: Math.max(0, Math.floor(Number(dispatchResource.incidentCount) || 0))
        });
        seen.add(key);
    });
    liveUnits.forEach(unit => {
        const key = window.gemmaCompactCallsign(unit.callsign);
        if (!key || seen.has(key)) return;
        if (catalogResources.length) return;
        const liveEntry = liveByCallsign.get(key) || { count: 1, sources: [] };
        resources.push({
            ...unit,
            resourceType: window.gemmaClassifyResource(unit.callsign),
            onGuardia: false,
            guardStatus: 'NO GUARDIA',
            componentCount: 0,
            tabletSessionCount: 0,
            incidentCount: 0,
            sources: liveEntry.sources
        });
        seen.add(key);
    });
    return window.gemmaSortResources(resources);
};

window.gemmaGetLiveResources = function() {
    const resources = window.gemmaGetResources();
    const byCallsign = new Set(resources.map(resource => window.gemmaCompactCallsign(resource.callsign)));
    for (let src in window.gemmaPositions) {
        const pos = window.gemmaNormalizePosition(window.gemmaPositions[src]);
        if (!pos || !window.gemmaIsAllowedResource(pos.callsign)) continue;
        const key = window.gemmaCompactCallsign(pos.callsign);
        if (!key || byCallsign.has(key)) continue;
        resources.push({
            src: String(src),
            callsign: pos.callsign,
            nombre: pos.name || 'Recurso con GPS activo',
            job: 'ambulance',
            rango: 'GPS',
            resourceType: window.gemmaClassifyResource(pos.callsign),
            onGuardia: false,
            guardStatus: 'NO GUARDIA',
            componentCount: 0,
            tabletSessionCount: 0,
            incidentCount: 0
        });
        byCallsign.add(key);
    }
    return window.gemmaSortResources(resources);
};

window.gemmaNormalizedOperationalStatus = function(value) {
    return String(value || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
};

window.gemmaGuardOperationalStatuses = new Set([
    'GUARDIA',
    'FALTA MEDICO',
    'FALTA ENFERMERO',
    'FALTA TECNICO',
    'FUERA DE BASE'
]);

window.gemmaResourceOperationalStatus = function(resource) {
    const fallback = resource && resource.onGuardia === true ? 'GUARDIA' : 'NO GUARDIA';
    return window.gemmaNormalizedOperationalStatus(resource && (resource.guardStatus || resource.currentStatus) || fallback);
};

window.gemmaResourceIsOnGuardia = function(resource) {
    return window.gemmaGuardOperationalStatuses.has(window.gemmaResourceOperationalStatus(resource));
};

window.gemmaIsCancellationOutcome = function(value) {
    const normalized = window.gemmaNormalizedOperationalStatus(value).replace(/[^A-Z0-9]/g, '');
    return ['ANULINTERNA', 'ANULACIONINTERNA', 'ANULEXTERNA', 'ANULACIONEXTERNA', 'CANCELACION']
        .includes(normalized);
};

window.gemmaResourceHasActiveIncident = function(resource, assignmentIndex) {
    if (assignmentIndex instanceof Map) {
        const key = window.gemmaCompactCallsign(resource && resource.callsign);
        if (assignmentIndex.has(key)) {
            const timeline = window.gemmaResourceTimeline(resource.callsign, assignmentIndex);
            return Boolean(timeline && !timeline.finished);
        }
    }
    return ['ACTIVO', 'MOVILIZACION', 'INTERVENCION', 'SALIDA LUGAR', 'TRANSFERENCIA']
        .includes(window.gemmaNormalizedOperationalStatus(resource && (resource.guardStatus || resource.currentStatus)));
};

window.gemmaResourceMatchesFilters = function(resource, assignmentIndex) {
    const type = String(resource && (resource.resourceType || window.gemmaClassifyResource(resource.callsign)) || '').toUpperCase();
    const filters = window.gemmaResourceFilterTypes;
    const typeMatches = filters.has(type)
        || (filters.has('SVA') && ['UVI', 'VIR', 'HELICOPTERO'].includes(type));
    return typeMatches
        && (!window.gemmaResourceGuardOnly || window.gemmaResourceIsOnGuardia(resource))
        && (!window.gemmaResourceIncidentOnly || window.gemmaResourceHasActiveIncident(resource, assignmentIndex));
};

window.gemmaGetFilteredResources = function(existingAssignmentIndex) {
    const assignmentIndex = window.gemmaResourceIncidentOnly
        ? (existingAssignmentIndex instanceof Map
            ? existingAssignmentIndex
            : window.gemmaBuildAssignmentIndex(window.gemmaGetAvisos(true)))
        : null;
    return window.gemmaGetLiveResources()
        .filter(resource => window.gemmaResourceMatchesFilters(resource, assignmentIndex));
};

window.gemmaApplyResourceFilters = function() {
    const selected = new Set();
    document.querySelectorAll('[data-gemma-resource-filter]').forEach(input => {
        if (input.checked) selected.add(String(input.value || '').toUpperCase());
    });
    window.gemmaResourceFilterTypes = selected;
    const guardOnly = document.getElementById('gemma-resource-guard-only');
    window.gemmaResourceGuardOnly = Boolean(guardOnly && guardOnly.checked);
    const incidentOnly = document.getElementById('gemma-resource-incident-only');
    window.gemmaResourceIncidentOnly = Boolean(incidentOnly && incidentOnly.checked);
    if (window.gemmaLoggedIn && typeof window.gemmaRender === 'function') {
        window.gemmaRender({ tables: true, incidents: false, resources: true, invalidate: false });
    }
};

window.gemmaSelectAllResourceFilters = function(checked) {
    document.querySelectorAll('[data-gemma-resource-filter]').forEach(input => {
        input.checked = Boolean(checked);
    });
    window.gemmaApplyResourceFilters();
};

window.gemmaToggleResourceFilters = function(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('gemma-resource-filter-menu');
    if (menu) menu.classList.toggle('hidden');
};

window.gemmaInitializeResourceFilters = function() {
    document.querySelectorAll('[data-gemma-resource-filter]').forEach(input => {
        input.addEventListener('change', window.gemmaApplyResourceFilters);
    });
    const guardOnly = document.getElementById('gemma-resource-guard-only');
    if (guardOnly) guardOnly.addEventListener('change', window.gemmaApplyResourceFilters);
    const incidentOnly = document.getElementById('gemma-resource-incident-only');
    if (incidentOnly) incidentOnly.addEventListener('change', window.gemmaApplyResourceFilters);
    document.addEventListener('click', event => {
        const menu = document.getElementById('gemma-resource-filter-menu');
        const button = document.getElementById('gemma-resource-filter-button');
        if (menu && !menu.classList.contains('hidden') && !menu.contains(event.target) && event.target !== button) {
            menu.classList.add('hidden');
        }
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.gemmaInitializeResourceFilters, { once: true });
} else {
    window.gemmaInitializeResourceFilters();
}

window.gemmaBuildAssignmentIndex = function(avisos) {
    const index = new Map();
    (Array.isArray(avisos) ? avisos : []).forEach(aviso => {
        const nData = window.gemmaParseNotes(aviso.notas);
        window.gemmaIncidentResources(nData).forEach(callsign => {
            const key = window.gemmaCompactCallsign(callsign);
            if (!key) return;
            const current = index.get(key);
            const candidateFinalized = window.gemmaResourceIsFinalized(nData, callsign);
            const currentFinalized = current
                ? window.gemmaResourceIsFinalized(current.nData, callsign)
                : true;
            if (!current || (currentFinalized && !candidateFinalized)) {
                index.set(key, { aviso, nData });
            }
        });
    });
    return index;
};

window.gemmaFindAssignedAviso = function(callsign, assignmentIndex) {
    let cs = window.gemmaCompactCallsign(callsign);
    if (!cs) return null;

    if (assignmentIndex instanceof Map) {
        const entry = assignmentIndex.get(cs);
        return entry ? entry.aviso : null;
    }

    const current = window.gemmaBuildAssignmentIndex(window.gemmaGetAvisos(true)).get(cs);
    return current ? current.aviso : null;
};

window.gemmaResourcePriorityInfo = function(callsign, assignmentIndex, resource) {
    let aviso = window.gemmaFindAssignedAviso(callsign, assignmentIndex);
    const operationalStatus = window.gemmaResourceOperationalStatus(resource);
    const idlePriority = function(title) {
        return {
            text: '',
            css: window.gemmaResourceIsOnGuardia(resource) ? 'gemma-prio-guardia' : 'gemma-prio-no-disponible',
            title: title || operationalStatus
        };
    };

    if (!aviso) {
        const finishOutcome = String(resource && resource.finishOutcome || '');
        if (window.gemmaIsCancellationOutcome(finishOutcome)) {
            return { text: 'C', css: 'gemma-prio-cancelada', title: finishOutcome };
        }
        return idlePriority();
    }

    const indexed = assignmentIndex instanceof Map
        ? assignmentIndex.get(window.gemmaCompactCallsign(callsign))
        : null;
    let nData = indexed ? indexed.nData : window.gemmaParseNotes(aviso.notas);
    const timeline = window.gemmaResourceTimeline(callsign, assignmentIndex);
    if (timeline && timeline.finished) {
        const finalization = window.gemmaResourceValue(nData.finalizaciones, callsign) || {};
        const finishOutcome = String(finalization.resultado || finalization.outcome
            || timeline.assignment.finishOutcome || timeline.assignment.finalOutcome
            || (resource && resource.finishOutcome) || '');
        if (window.gemmaIsCancellationOutcome(finishOutcome)) {
            return { text: 'C', css: 'gemma-prio-cancelada', title: finishOutcome };
        }
        return idlePriority(finishOutcome || 'RECURSO FINALIZADO');
    }
    return {
        text: `P${window.gemmaIncidentPriority(aviso, nData)}`,
        css: 'gemma-prio-asignada',
        title: 'Aviso ' + window.gemmaIncidentDisplayId(aviso, nData)
    };
};

window.gemmaResourceTimeline = function(callsign, assignmentIndex) {
    const compactCallsign = window.gemmaCompactCallsign(callsign);
    let indexed = assignmentIndex instanceof Map ? assignmentIndex.get(compactCallsign) : null;
    if (!indexed) {
        const aviso = window.gemmaFindAssignedAviso(callsign);
        if (aviso) indexed = {
            aviso,
            nData: window.gemmaParseNotes(aviso.notas)
        };
    }
    if (!indexed || !indexed.aviso) return null;

    const nData = indexed.nData || {};
    const assignments = Array.isArray(nData.sitrem_resource_assignments)
        ? nData.sitrem_resource_assignments : [];
    const assignment = assignments.find(item => window.gemmaCompactCallsign(
        item && (item.callsign || item.recurso || item.resource)
    ) === compactCallsign) || {};
    const keys = window.gemmaResourceValue(nData.claves, callsign) || {};
    const times = {
        C1: String(keys.Alarma || assignment.transmitted || assignment.transmitido || assignment.assignedAt || ''),
        C2: String(keys.C2 || assignment.mobilization || assignment.movilizacion || ''),
        C3: String(keys.C3 || assignment.intervention || assignment.intervencion || ''),
        C4: String(keys.C4 || assignment.departure || assignment.salida || ''),
        C6: String(keys.C6 || assignment.finalization || assignment.finalizacion || '')
    };
    return {
        aviso: indexed.aviso,
        nData,
        assignment,
        times,
        displayId: window.gemmaIncidentDisplayId(indexed.aviso, nData),
        finished: Boolean(times.C6) || window.gemmaResourceIsFinalized(nData, callsign)
    };
};

window.gemmaStatusTimeText = function(value) {
    const text = String(value || '').trim();
    if (!text) return '--:--:--';
    const matches = [...text.matchAll(/(\d{1,2}):(\d{2})(?::(\d{2}))?/g)];
    if (!matches.length) return text;
    const match = matches[matches.length - 1];
    return `${match[1].padStart(2, '0')}:${match[2]}:${match[3] || '00'}`;
};

window.gemmaAssignmentElapsed = function(assignment) {
    let epoch = Number(assignment && (assignment.assignedAtEpoch || assignment.assigned_at_epoch)) || 0;
    if (epoch > 0 && epoch < 100000000000) epoch *= 1000;
    if (!epoch) return '';
    return `${Math.max(0, Math.floor((Date.now() - epoch) / 60000))} min`;
};

window.gemmaToggleResourceTimeline = function(callsign) {
    const key = window.gemmaCompactCallsign(callsign);
    window.gemmaExpandedResource = window.gemmaExpandedResource === key ? '' : key;
    window.gemmaRenderTables();
};

window.gemmaOpenResourceState = function(callsign, stateKey) {
    window.gemma.selectedResource = String(callsign || '');
    const unit = window.gemmaGetLiveResources()
        .find(resource => window.gemmaCompactCallsign(resource.callsign) === window.gemmaCompactCallsign(callsign));
    window.gemmaRenderTables();
    if (!unit) return;
    window.gemmaOpenResourceDetail(unit);
    const keyField = document.getElementById('gemma-resource-clave');
    if (keyField && Array.from(keyField.options).some(option => option.value === stateKey)) {
        keyField.value = stateKey;
        window.gemmaToggleResourceFinalization();
    }
};

window.gemmaGetResourceState = function(callsign, assignmentIndex) {
    let key = window.gemmaNormalizeCallsign(callsign);
    let compactKey = window.gemmaCompactCallsign(callsign);
    let validClaves = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C8', 'C10'];
    if (!window.gemmaResourceStates[key]) {
        window.gemmaResourceStates[key] = { clave: 'C1', visual: 'verde' };
    }

    try {
        const hasAssignmentIndex = assignmentIndex instanceof Map;
        let indexed = hasAssignmentIndex ? assignmentIndex.get(compactKey) : null;
        if (!hasAssignmentIndex) {
            const aviso = window.gemmaFindAssignedAviso(callsign);
            if (aviso) indexed = { aviso, nData: window.gemmaParseNotes(aviso.notas) };
        }
        if (indexed) {
            const nData = indexed.nData || {};
            let keys = window.gemmaResourceValue(nData.claves, key);
            let finalized = window.gemmaResourceValue(nData.recursos_finalizados, key) === true;
            if (keys || finalized) {
                keys = keys && typeof keys === 'object' ? keys : {};
                const syncedKey = finalized ? 'C6' : (['C6', 'C5', 'C4', 'C3', 'C2'].find(code => Boolean(keys[code])) || 'C1');
                const syncedVisual = syncedKey === 'C6' ? 'gris' : (syncedKey === 'C1' ? 'verde' : 'amarillo');
                const previous = window.gemmaResourceStates[key] || {};
                if (previous.clave !== syncedKey || previous.visual !== syncedVisual) {
                    window.gemmaResourceStates[key] = { clave: syncedKey, visual: syncedVisual };
                    window.gemmaSaveStates();
                }
            }
        }
    } catch (error) {
        void 0;
    }

    let clave = String(window.gemmaResourceStates[key].clave || 'C1').toUpperCase();
    if (/^\d+$/.test(clave)) clave = clave === '0' ? 'C1' : 'C' + clave;
    if (!validClaves.includes(clave)) clave = 'C1';
    window.gemmaResourceStates[key].clave = clave;

    if (!window.gemmaResourceStates[key].visual) {
        window.gemmaResourceStates[key].visual = 'verde';
    }

    return window.gemmaResourceStates[key];
};

window.gemmaResourceGpsText = function(unit) {
    let src = window.gemmaUnitSrc(unit);
    if (!src) return 'SIN SRC';
    let pos = window.gemmaUnitPosition(unit);
    if (!pos) return `SRC ${src} / SIN TELEMETRIA`;
    let p = window.gemmaGtaToMapPoint(pos);
    let mapText = p ? `MAP ${p[0].toFixed(1)}, ${p[1].toFixed(1)}` : 'MAP --';
    return `SRC ${src} / GTA X ${pos.x.toFixed(1)} Y ${pos.y.toFixed(1)} / ${mapText} / ${pos.street || 'SIN VIA'}`;
};

window.gemmaAvisoEstado = function(aviso) {
    let nData = window.gemmaParseNotes(aviso.notas);
    let storedStatus = String(nData.sitrem_status || nData.sitrem_estado || nData.estado_global || '').toUpperCase();
    let terminal = ['FINALIZADO', 'CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(storedStatus);
    if (terminal) {
        return { text: 'Finalizado', color: 'grey' };
    }
    if (storedStatus === 'ACTIVO') {
        return { text: 'Activo', color: 'yellow' };
    }

    let resources = window.gemmaIncidentResources(nData);
    if (resources.length) {
        let allFinalized = resources.every(callsign => window.gemmaResourceIsFinalized(nData, callsign));
        return allFinalized
            ? { text: 'Finalizado', color: 'grey' }
            : { text: 'Activo', color: 'yellow' };
    }

    if (window.checkAvisoFinalizado && window.checkAvisoFinalizado(aviso)) {
        return { text: 'Finalizado', color: 'grey' };
    }

    if (window.gemmaIncidentPresence[String(aviso.id || '')]
        || storedStatus.includes('TIEMPO DE ACTIV')) {
        return { text: 'En tiempo de activación', color: 'blue' };
    }
    return { text: 'En tiempo de activación', color: 'blue' };
};

window.gemmaShortIncidentId = function(value) {
    let text = String(value || '--').trim();
    if (!text || text === '--') return '--';
    text = text.replace(/\s+/g, '');
    return text.length > 4 ? text.slice(-4) : text;
};

function gemmaInuncamLayer(map) {
    const layer = L.layerGroup();
    L.control.layers({}, { 'INUNCAM · Aforos y cortes': layer }, { position: 'bottomright' }).addTo(map);
    let lastUpdate = 0, busy = false;
    const refresh = async function() {
        if (busy || !map.hasLayer(layer) || currentActiveTab !== 'gemmagis' || !window.gemmaLoggedIn) return;
        if (Date.now()-lastUpdate < 12000) return;
        busy = true;
        lastUpdate = Date.now();
        try {
            const resource = typeof GetParentResourceName === 'function' ? GetParentResourceName() : 'mdt_madrid';
            const response = await fetch('https://' + resource + '/inuncamOperations', {
                method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: '{}'
            });
            const data = await response.json();
            layer.clearLayers();
            if (!data || !map.hasLayer(layer)) return;
            const escape = window.gemmaEscapeHtml;
            const point = window.gemmaGtaToMapPoint;
            const operational = data.status === 'running' || data.status === 'paused';
            for (const sector of Object.values(data.sectors || {})) {
                if (!sector.enabled || !sector.station) continue;
                const boundary = sector.polygon.map(point).filter(Boolean);
                const flooded = operational && sector.level > sector.normal + 0.035;
                if (boundary.length >= 3) L.polygon(boundary, {
                    color: flooded ? '#35bcdd' : '#668ba2', fillOpacity: flooded ? 0.22 : 0.06, weight: 2, interactive: false
                }).addTo(layer);
                const where = point(sector.station.coords);
                if (!where) continue;
                const history = (sector.station.history || []).slice(-32);
                const low = Math.min(sector.normal, ...history.map((sample) => sample.level));
                const high = Math.max(low+0.25, ...history.map((sample) => sample.level));
                const trace = history.map((sample,i) => (
                    (5+150*i/Math.max(1,history.length-1)).toFixed(1) + ',' +
                    (40-34*(sample.level-low)/(high-low)).toFixed(1)
                )).join(' ');
                const popup = '<strong>' + escape(sector.name) + '</strong><br>' +
                    Number(sector.level).toFixed(2) + ' m · ' + escape(sector.band || 'Normal') +
                    '<br>Tendencia ' + (Number(sector.delta || 0)*60).toFixed(2) + ' m/min' +
                    '<br>' + (sector.station.operational ? 'Aforo operativo' : 'Aforo sin suministro') +
                    (trace ? '<br><svg width="160" height="43" viewBox="0 0 160 43" aria-label="Histórico de nivel">' +
                    '<polyline fill="none" stroke="#1689ac" stroke-width="2" points="' + trace + '"/></svg>' : '');
                L.circleMarker(where, { radius: 6, color: sector.station.operational ? '#35bcdd' : '#c98533', fillOpacity: 0.7 })
                    .bindPopup(popup).addTo(layer);
            }
            for (const scene of Object.values(data.scenes || {})) {
                if (!scene.road) continue;
                const where = point(scene.coords);
                if (!where) continue;
                const units = (scene.resources || []).join(', ');
                L.circleMarker(where, { radius: 6, color: '#db952b', fillOpacity: 0.75 }).bindPopup(
                    '<strong>' + escape(scene.label) + '</strong><br>Corte activo' +
                    (units ? '<br>Recursos: ' + escape(units) : '') +
                    (scene.eta ? '<br>Reapertura: ' + escape(scene.eta) : '')
                ).addTo(layer);
            }
        } catch {
            layer.clearLayers();
        } finally { busy = false; }
    };
    map.on('overlayadd', (event) => { if (event.layer === layer) { lastUpdate = 0; void refresh(); } });
    setInterval(refresh, 15000);
}

window.gemmaInitMap = function() {
    let el = document.getElementById('gemma-map');
    if (!el || window.gemma.initialized) return;
    if (typeof L === 'undefined') {
        el.innerHTML = '<div class="gemma-empty">Leaflet no esta disponible.</div>';
        return;
    }

    window.gemma.map = L.map(el, {
        crs: L.CRS.Simple,
        minZoom: -3,
        maxZoom: 3,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        zoomControl: false,
        attributionControl: false
    });
    window.gemma.image = L.imageOverlay('img/mapa.jpg', window.gemma.bounds).addTo(window.gemma.map);
    window.gemma.incidentLayerGroup = L.layerGroup().addTo(window.gemma.map);
    window.gemma.resourceLayerGroup = L.layerGroup().addTo(window.gemma.map);
    gemmaInuncamLayer(window.gemma.map);
    window.gemma.map.on('click', function(e) {
        if (!window.gemma.relocateAviso) return;
        window.gemmaSetAvisoLocation(window.gemma.relocateAviso, e.latlng);
    });
    window.gemma.map.on('zoomend', function() {
        window.gemmaRender({ tables: false, incidents: true, resources: true, invalidate: false });
    });
    window.gemma.map.fitBounds(window.gemma.bounds);
    window.gemma.initialized = true;
};

window.gemmaRenderPending = window.gemmaRenderPending || {
    tables: false,
    incidents: false,
    resources: false,
    invalidate: false
};
window.gemmaRenderTimer = window.gemmaRenderTimer || null;

window.gemmaRender = function(options) {
    if (currentActiveTab !== 'gemmagis') return;
    if (!window.gemmaLoggedIn) return;
    const fullRender = !options || typeof options !== 'object';
    const request = fullRender
        ? { tables: true, incidents: true, resources: true, invalidate: true }
        : options;
    window.gemmaRenderPending.tables = window.gemmaRenderPending.tables || request.tables === true;
    window.gemmaRenderPending.incidents = window.gemmaRenderPending.incidents || request.incidents === true;
    window.gemmaRenderPending.resources = window.gemmaRenderPending.resources || request.resources === true;
    window.gemmaRenderPending.invalidate = window.gemmaRenderPending.invalidate || request.invalidate === true;
    if (window.gemmaRenderTimer) return;

    window.gemmaRenderTimer = setTimeout(() => {
        window.gemmaRenderTimer = null;
        if (currentActiveTab !== 'gemmagis' || !window.gemmaLoggedIn) return;
        const pending = { ...window.gemmaRenderPending };
        window.gemmaRenderPending.tables = false;
        window.gemmaRenderPending.incidents = false;
        window.gemmaRenderPending.resources = false;
        window.gemmaRenderPending.invalidate = false;
        window.gemmaInitMap();
        if (pending.tables) window.gemmaRenderTables();
        if (pending.incidents) window.gemmaRenderIncidentMarkers();
        if (pending.resources) window.gemmaRenderResourceMarkers();
        if (pending.invalidate && window.gemma.map) window.gemma.map.invalidateSize();
    }, 70);
};

window.IncidentMapWaypoint = function(position, incidentId, options = {}) {
    if (position && !Array.isArray(position) && position.position) {
        options = position;
        incidentId = options.incidentId;
        position = options.position;
    }
    if (typeof L === 'undefined' || !position) return null;

    const size = Math.max(20, Math.min(52, Number(options.size) || 32));
    const scale = Math.max(0.5, Math.min(1.8, Number(options.scale) || 1)) * (size / 32);
    const statusColor = ['blue', 'yellow', 'grey'].includes(options.statusColor)
        ? options.statusColor
        : 'yellow';
    const requestedLabelColor = String(options.labelColor || '#4d205c').trim();
    const labelColor = /^#[0-9a-f]{3,8}$/i.test(requestedLabelColor)
        ? requestedLabelColor
        : '#4d205c';
    const icon = L.divIcon({
        className: '',
        html: `<div class="gemma-marker-incident gemma-inc-${statusColor}" style="--gemma-marker-scale:${scale};--gemma-incident-label-color:${labelColor}"><span class="gemma-incident-label">${window.gemmaEscapeHtml(incidentId)}</span><span class="gemma-incident-pin" aria-hidden="true"><span class="gemma-incident-target"></span></span></div>`,
        iconSize: [32, 42],
        iconAnchor: [16, 42]
    });
    const marker = L.marker(position, { icon });
    if (typeof options.onClick === 'function') marker.on('click', options.onClick);
    return marker;
};

window.gemmaRenderIncidentMarkers = function() {
    if (!window.gemma.incidentLayerGroup || typeof L === 'undefined') return;
    window.gemma.incidentLayerGroup.clearLayers();
    let zoom = window.gemma.map ? window.gemma.map.getZoom() : 1;
    let incidentScale = Math.max(0.68, Math.min(1.16, 0.80 + (zoom * 0.12)));

    window.gemmaGetAvisos(true).forEach(aviso => {
        let status = window.gemmaAvisoEstado(aviso);
        let p = window.gemmaAvisoPoint(aviso);
        let label = window.gemmaIncidentDisplayId(aviso);
        const marker = window.IncidentMapWaypoint(p, label, {
            size: 32,
            scale: incidentScale,
            labelColor: '#4d205c',
            statusColor: status.color,
            onClick: function() {
                window.gemmaSelectAviso(aviso.id);
            }
        });
        if (marker) marker.addTo(window.gemma.incidentLayerGroup);
    });
};

window.gemmaRenderResourceMarkers = function() {
    if (!window.gemma.resourceLayerGroup || typeof L === 'undefined') return;
    window.gemma.resourceLayerGroup.clearLayers();
    let zoom = window.gemma.map ? window.gemma.map.getZoom() : 1;
    let resourceScale = Math.max(0.74, Math.min(1.18, 0.84 + (zoom * 0.11)));

    window.gemmaGetFilteredResources().forEach(unit => {
        let p = window.gemmaUnitPoint(unit);
        if (!p) return;
        let icon = L.divIcon({
            className: '',
            html: `<div class="gemma-marker-resource" style="--gemma-marker-scale:${resourceScale}"><span class="pin"></span><img src="${window.gemmaVehicleIcon(unit.callsign)}"><div class="label">${window.gemmaEscapeHtml(unit.callsign)}</div></div>`,
            iconSize: [72, 44],
            iconAnchor: [36, 44]
        });
        L.marker(p, { icon }).addTo(window.gemma.resourceLayerGroup).on('click', function() {
            window.gemmaSelectResource(unit.callsign);
        });
    });
};

window.gemmaRenderMarkers = function() {
    window.gemmaRenderIncidentMarkers();
    window.gemmaRenderResourceMarkers();
};

window.gemmaRenderTables = function() {
    let avisosBody = document.getElementById('gemma-avisos-body');
    let resourcesBody = document.getElementById('gemma-resources-body');
    if (!avisosBody || !resourcesBody) return;

    let avisos = window.gemmaGetAvisos();
    const assignmentIndex = window.gemmaBuildAssignmentIndex(window.gemmaGetAvisos(true));
    if (window.gemma.selectedAviso && !avisos.some(aviso => String(aviso.id) === String(window.gemma.selectedAviso))) {
        window.gemma.selectedAviso = null;
        let panel = document.getElementById('gemma-detail-panel');
        if (panel) panel.classList.add('hidden');
    }
    avisosBody.innerHTML = avisos.length ? avisos.map(aviso => {
        let nData = window.gemmaParseNotes(aviso.notas);
        let status = window.gemmaAvisoEstado(aviso);
        let municipio = nData.municipio || 'MADRID';
        let calle = window.gemmaIncidentAddress(aviso, nData);
        let hora = window.gemmaIncidentDateTime(aviso, nData);
        let recursos = window.gemmaIncidentResources(nData).join(', ');
        let prio = window.gemmaIncidentPriority(aviso, nData);
        let classification = window.gemmaIncidentClassification(aviso, nData);
        let displayId = window.gemmaIncidentDisplayId(aviso, nData);
        let encodedId = encodeURIComponent(String(aviso.id));
        let selected = String(window.gemma.selectedAviso) === String(aviso.id) ? 'selected' : '';
        return `
            <tr class="${selected}" onclick="window.gemmaSelectAviso(decodeURIComponent('${encodedId}'))">
                <td>${window.gemmaEscapeHtml(prio)}</td>
                <td class="gemma-incident-link" title="Doble clic para abrir el formulario SITREM" ondblclick="event.stopPropagation(); window.gemmaOpenSitremIncident(decodeURIComponent('${encodedId}'))">${window.gemmaEscapeHtml(displayId)}</td>
                <td>${window.gemmaEscapeHtml(hora)}</td>
                <td>${window.gemmaEscapeHtml(municipio)}</td>
                <td title="${window.gemmaEscapeHtml(calle)}">${window.gemmaEscapeHtml(calle)}</td>
                <td title="${window.gemmaEscapeHtml(classification)}">${window.gemmaEscapeHtml(classification)}</td>
                <td>${window.gemmaEscapeHtml(status.text)}</td>
                <td title="${window.gemmaEscapeHtml(recursos)}">${window.gemmaEscapeHtml(recursos || '-')}</td>
            </tr>
        `;
    }).join('') : '<tr><td colspan="8">SIN AVISOS SANITARIOS PENDIENTES</td></tr>';

    let resources = window.gemmaGetFilteredResources(assignmentIndex);
    resourcesBody.innerHTML = resources.length ? resources.map(unit => {
        let priority = window.gemmaResourcePriorityInfo(unit.callsign, assignmentIndex, unit);
        const timeline = window.gemmaResourceTimeline(unit.callsign, assignmentIndex);
        let selected = String(window.gemma.selectedResource) === String(unit.callsign) ? 'selected' : '';
        let gpsClass = window.gemmaUnitPoint(unit) ? '' : ' no-gps';
        let encodedCallsign = encodeURIComponent(String(unit.callsign || ''));
        const timelineKey = window.gemmaCompactCallsign(unit.callsign);
        const expanded = timeline && window.gemmaExpandedResource === timelineKey;
        const tabletOnline = Math.max(0, Number(unit.tabletSessionCount) || 0) > 0;
        const incidentCount = Math.max(0, Math.floor(Number(unit.incidentCount) || 0));
        const keyDefinitions = [
            ['C1', 'Transmisi&oacute;n', '<i class="fa-solid fa-tower-broadcast"></i>'],
            ['C2', 'Movilizaci&oacute;n', '<img class="gemma-key-image gemma-key-light-image" src="img/tabsum/luz_estroboscopica_gemma.png" alt="">'],
            ['C3', 'Intervenci&oacute;n', '<img class="gemma-key-image gemma-key-engine-image" src="img/tabsum/motor_gemma.png" alt="">'],
            ['C4', 'Salida del lugar', '<img class="gemma-key-image gemma-key-laptop-image" src="img/tabsum/portatil_gemma.png" alt="">']
        ];
        const keyCells = keyDefinitions.map(([key, label, iconMarkup]) => {
            const value = timeline && timeline.times ? timeline.times[key] : '';
            const active = Boolean(value);
            const tabletTitle = key === 'C4' ? ` | Tablet: ${tabletOnline ? 'conectada' : 'sin sesi&oacute;n'}` : '';
            const title = `${label}${active ? `: ${window.gemmaStatusTimeText(value)}` : ': pendiente'}${tabletTitle}`;
            const tabletClass = key === 'C4' && tabletOnline ? ' has-tablet-session' : '';
            return `<td class="gemma-key-cell gemma-key-${key.toLowerCase()}${active ? ' is-active' : ''}${tabletClass}">
                <button type="button" title="${title}" aria-label="${title}" onclick="event.stopPropagation(); window.gemmaOpenResourceState(decodeURIComponent('${encodedCallsign}'), '${key}')">${iconMarkup}</button>
            </td>`;
        }).join('');
        const incidentCounterCell = `<td class="gemma-key-cell gemma-incident-count-cell" title="Incidentes transmitidos desde las 08:00"><span class="gemma-key-zero">${incidentCount}</span></td>`;
        const timelineDefinitions = [...keyDefinitions, ['C6', 'Finalizaci&oacute;n', '']];
        const incidentId = timeline ? encodeURIComponent(String(timeline.aviso.id || '')) : '';
        const expandedRow = expanded ? `
            <tr class="gemma-resource-timeline-row">
                <td colspan="8">
                    <div class="gemma-resource-timeline">
                        <div class="gemma-resource-times">
                            ${timelineDefinitions.map(([key, label]) => `<span title="${label}">${window.gemmaStatusTimeText(timeline.times[key])}</span>`).join('')}
                        </div>
                        <div class="gemma-resource-assignment">
                            <button type="button" title="Mostrar incidente en el mapa" onclick="event.stopPropagation(); window.gemmaSelectAviso(decodeURIComponent('${incidentId}'))">${window.gemmaEscapeHtml(timeline.displayId)}</button>
                            <span>${window.gemmaEscapeHtml(window.gemmaAssignmentElapsed(timeline.assignment))}</span>
                            <strong>${timeline.finished ? 'Fin.' : 'Activo'}</strong>
                        </div>
                    </div>
                </td>
            </tr>` : '';
        return `
            <tr class="gemma-resource-main-row ${selected}${gpsClass}" onclick="window.gemmaSelectResource(decodeURIComponent('${encodedCallsign}'))">
                <td class="${priority.css}" title="${priority.title}"><button type="button" onclick="event.stopPropagation(); window.gemmaToggleResourceTimeline(decodeURIComponent('${encodedCallsign}'))">${priority.text || '&nbsp;'}</button></td>
                <td class="gemma-indicativo" title="${window.gemmaEscapeHtml(unit.nombre || unit.guardStatus || '')}">${window.gemmaEscapeHtml(unit.callsign)}</td>
                ${keyCells}${incidentCounterCell}
                <td class="gemma-info-cell"><button type="button" title="Informaci&oacute;n del recurso" onclick="event.stopPropagation(); window.gemmaShowResourceInfo(decodeURIComponent('${encodedCallsign}'))"><i class="fa-solid fa-info"></i></button></td>
            </tr>${expandedRow}
        `;
    }).join('') : '<tr><td colspan="8">SIN RECURSOS PARA ESTE FILTRO</td></tr>';
};

window.gemmaSelectAviso = function(id) {
    window.gemma.selectedAviso = String(id);
    let aviso = window.gemmaFindAviso(id);
    if (window.gemma.map && aviso) window.gemma.map.setView(window.gemmaAvisoPoint(aviso), 0.8);
    window.gemmaRenderTables();
    window.gemmaOpenAvisoDetail(aviso);
};

window.gemmaOpenIncident = function(id) {
    let targetId = String(id || '');
    if (!targetId) return;
    if (typeof window.changeTab === 'function') window.changeTab('gemmagis');
    window.gemmaLogin();
    setTimeout(() => {
        let aviso = window.gemmaFindAviso(targetId);
        if (!aviso) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('El incidente no esta disponible en GEMMA-GIS.', 'error');
            }
            return;
        }
        window.gemmaSelectAviso(targetId);
    }, 120);
};

window.gemmaOpenSitremIncident = function(id) {
    let targetId = String(id || '');
    if (!targetId) return;
    if (typeof window.changeTab === 'function') window.changeTab('sitrem-summa');
    setTimeout(() => {
        if (typeof window.sitremSummaOpenIncident === 'function') {
            window.sitremSummaOpenIncident(targetId);
        }
    }, 80);
};

window.gemmaSelectResource = function(callsign) {
    window.gemma.selectedResource = String(callsign);
    let unit = window.gemmaGetLiveResources().find(u => String(u.callsign) === String(callsign));
    let p = window.gemmaUnitPoint(unit);
    if (window.gemma.map && p) window.gemma.map.setView(p, 1);
    window.gemmaCloseResourceDetail();
    window.gemmaRenderTables();
};

window.gemmaShowResourceInfo = function(callsign) {
    window.gemma.selectedResource = String(callsign);
    let unit = window.gemmaGetLiveResources().find(u => String(u.callsign) === String(callsign));
    let p = window.gemmaUnitPoint(unit);
    if (window.gemma.map && p) window.gemma.map.setView(p, 1);
    window.gemmaRenderTables();
    window.gemmaOpenResourceDetail(unit);
};

window.gemmaOpenAvisoDetail = function(aviso) {
    let panel = document.getElementById('gemma-detail-panel');
    if (!panel || !aviso) return;
    panel.classList.remove('gemma-resource-sheet');
    let nData = window.gemmaParseNotes(aviso.notas);
    let pos = nData.gemma_pos ? `${Number(nData.gemma_pos.y).toFixed(1)}, ${Number(nData.gemma_pos.x).toFixed(1)}` : 'AUTO';
    let classification = window.gemmaIncidentClassification(aviso, nData);
    let address = window.gemmaIncidentAddress(aviso, nData);
    let assigned = window.gemmaIncidentResources(nData).join(', ');
    let displayId = window.gemmaIncidentDisplayId(aviso, nData);
    let encodedId = encodeURIComponent(String(aviso.id));
    panel.classList.remove('hidden');
    panel.innerHTML = `
        <div class="gemma-detail-title">FICHA AVISO ${window.gemmaEscapeHtml(displayId)}</div>
        <div class="gemma-detail-row"><b>Tipificacion</b><span>${window.gemmaEscapeHtml(classification)}</span></div>
        <div class="gemma-detail-row"><b>Municipio</b><span>${nData.municipio || 'MADRID'}</span></div>
        <div class="gemma-detail-row"><b>Ubicacion</b><span>${window.gemmaEscapeHtml(address)}</span></div>
        <div class="gemma-detail-row"><b>Pos. GEMMA</b><span>${pos}</span></div>
        <div class="gemma-detail-row"><b>Recursos</b><span>${window.gemmaEscapeHtml(assigned || '-')}</span></div>
        <div class="gemma-detail-actions">
            <button class="gemma-open-incident-form" onclick="window.gemmaOpenSitremIncident(decodeURIComponent('${encodedId}'))">
                <i class="fa-solid fa-file-medical"></i> Formulario del incidente
            </button>
        </div>
        <div class="mt-2 flex gap-1">
            <button onclick="window.gemmaIniciarReubicacion(decodeURIComponent('${encodedId}'))">REUBICAR</button>
            <button onclick="window.gemmaBorrarReubicacion(decodeURIComponent('${encodedId}'))">AUTO</button>
        </div>
        <div id="gemma-reubicar-help" class="gemma-reubicar-help hidden">Click en el mapa para fijar la nueva posicion.</div>
    `;
};

window.gemmaResourceDetailText = function(...values) {
    const value = values.find(item => item !== undefined && item !== null && String(item).trim() !== '');
    return value === undefined ? '-' : String(value).trim();
};

window.gemmaCrewMemberText = function(...values) {
    for (const value of values) {
        if (value === undefined || value === null) continue;
        if (typeof value === 'object') {
            const tip = String(value.tip || value.badge || '').trim();
            const name = String(value.name || value.fullName || '').trim();
            const fallbackName = tip && name.toUpperCase() === `TIP ${tip}` ? '' : name;
            if (tip || fallbackName) return [tip, fallbackName].filter(Boolean).join(' - ');
            continue;
        }
        const text = String(value).trim();
        if (text) return text;
    }
    return '-';
};

window.gemmaResourceDateTime = function(value) {
    const raw = window.gemmaResourceDetailText(value);
    if (raw === '-') return raw;
    if (/^\d+$/.test(raw)) {
        let timestamp = Number(raw);
        if (timestamp > 0 && timestamp < 100000000000) timestamp *= 1000;
        const date = new Date(timestamp);
        if (!Number.isNaN(date.getTime())) {
            return date.toLocaleString('es-ES', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            }).replace(',', '');
        }
    }
    return raw;
};

window.gemmaCloseResourceDetail = function() {
    const panel = document.getElementById('gemma-detail-panel');
    if (!panel) return;
    panel.classList.add('hidden');
    panel.classList.remove('gemma-resource-sheet');
};

window.gemmaOperationalStatusOptions = function(currentStatus) {
    const current = String(currentStatus || '').trim().toUpperCase();
    const values = [...window.gemmaOperationalStatuses];
    const selected = window.gemmaIsIncidentKeyStatus(current) ? '' : current;
    if (selected && !values.includes(selected)) values.unshift(selected);
    return values.map(status => `<option value="${window.gemmaEscapeHtml(status)}"${status === selected ? ' selected' : ''}>${window.gemmaEscapeHtml(status)}</option>`).join('');
};

window.gemmaOpenResourceDetail = function(unit) {
    const panel = document.getElementById('gemma-detail-panel');
    if (!panel || !unit) return;
    const state = window.gemmaGetResourceState(unit.callsign);
    const timeline = window.gemmaResourceTimeline(unit.callsign);
    const assignedIncident = timeline ? timeline.aviso : window.gemmaFindAssignedAviso(unit.callsign);
    const assignedNotes = timeline ? timeline.nData : (assignedIncident ? window.gemmaParseNotes(assignedIncident.notas) : {});
    const storedFinalization = window.gemmaResourceValue(assignedNotes.finalizaciones, unit.callsign) || {};
    const assignment = timeline && timeline.assignment ? timeline.assignment : {};
    const position = window.gemmaUnitPosition(unit);
    const crew = unit.crew && typeof unit.crew === 'object' ? unit.crew : {};
    const callsign = String(unit.callsign || '');
    const encodedCallsign = encodeURIComponent(callsign);
    const rawOperationalStatus = String(unit.guardStatus || (unit.onGuardia ? 'GUARDIA' : 'NO GUARDIA')).toUpperCase();
    const operationalStatus = window.gemmaIsIncidentKeyStatus(rawOperationalStatus)
        ? (timeline && !timeline.finished ? 'ACTIVO' : (unit.onGuardia ? 'GUARDIA' : 'NO GUARDIA'))
        : rawOperationalStatus;
    const incidentDisplay = timeline ? timeline.displayId : '-';
    const assignedAt = window.gemmaResourceDateTime(
        assignment.activationDateTime || assignment.assignedDateTime || assignment.activationDate
        || assignment.assignedAt || unit.activatedAt || unit.assignedAt
    );
    const coordinatesAt = window.gemmaResourceDateTime(position && position.updated || unit.telemetryUpdatedAt || unit.updatedAt);
    const longitude = position ? position.x.toFixed(6) : '-';
    const latitude = position ? position.y.toFixed(6) : '-';
    const street = window.gemmaResourceDetailText(position && position.street, unit.street);
    const reportState = window.gemmaResourceDetailText(storedFinalization.resultado, unit.assistanceReport, 'PENDIENTE');
    const transmittedAt = window.gemmaStatusTimeText(timeline && timeline.times && timeline.times.C1);
    const assignmentStatus = window.gemmaResourceDetailText(assignment.status, timeline && timeline.finished ? 'FINALIZADO' : '', operationalStatus);
    const vehicle = window.gemmaResourceDetailText(unit.vehicle, unit.vehiclePlate, unit.plate, unit.matricula, unit.resourceNumber);

    panel.classList.remove('hidden');
    panel.classList.add('gemma-resource-sheet');
    panel.innerHTML = `
        <div class="gemma-resource-sheet-title">
            <span>Informaci&oacute;n del ${window.gemmaEscapeHtml(callsign)}</span>
            <button type="button" title="Cerrar ficha" onclick="window.gemmaCloseResourceDetail()">X</button>
        </div>
        <div class="gemma-resource-sheet-content">
            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Estado del Recurso</div>
                <div class="gemma-sheet-grid">
                    <div class="gemma-sheet-field"><b>Veh&iacute;culo:</b> ${window.gemmaEscapeHtml(vehicle)}</div>
                    <div class="gemma-sheet-field"><b>Operatividad:</b> ${window.gemmaEscapeHtml(assignedAt)}</div>
                </div>
                <div class="gemma-sheet-status-line">Su Estado es: <strong id="gemma-resource-current-operational-status">${window.gemmaEscapeHtml(operationalStatus)}</strong></div>
                <div class="gemma-sheet-status-controls">
                    <select id="gemma-resource-operational-status" aria-label="Estado operativo del recurso">${window.gemmaOperationalStatusOptions(operationalStatus)}</select>
                    <button id="gemma-resource-operational-save" type="button" onclick="window.gemmaChangeOperationalStatus(decodeURIComponent('${encodedCallsign}'))"><i class="fa-solid fa-pen-to-square"></i> Cambiar Estado</button>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Radios y Tel&eacute;fonos del recurso</div>
                <div class="gemma-sheet-grid">
                    <div class="gemma-sheet-field"><b>TLF M&oacute;vil:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.mobilePhone, unit.phoneMobile))}</div>
                    <div class="gemma-sheet-field"><b>Radio Port&aacute;til 1:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.radioPortable1, unit.tetra2))}</div>
                    <div class="gemma-sheet-field"><b>Radio Port&aacute;til 2:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.radioPortable2))}</div>
                    <div class="gemma-sheet-field"><b>Base:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.baseName, unit.base))}</div>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Transmisi&oacute;n Intervenci&oacute;n a TETRA</div>
                <div class="gemma-sheet-relay">
                    <div class="gemma-sheet-field"><b>Incidente:</b> ${window.gemmaEscapeHtml(incidentDisplay)}</div>
                    <div class="gemma-sheet-field"><b>Transmitido:</b> ${window.gemmaEscapeHtml(transmittedAt)}</div>
                    <div class="gemma-sheet-field"><b>Clave:</b> ${window.gemmaEscapeHtml(state.clave)}</div>
                    <div class="gemma-sheet-field"><b>Estado:</b> ${window.gemmaEscapeHtml(assignmentStatus)}</div>
                    <button type="button" disabled><i class="fa-solid fa-tower-broadcast"></i> Reenviar a Tetra</button>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Transmisi&oacute;n Intervenci&oacute;n a TABLET PC</div>
                <div class="gemma-sheet-relay">
                    <div class="gemma-sheet-field"><b>Incidente:</b> ${window.gemmaEscapeHtml(incidentDisplay)}</div>
                    <div class="gemma-sheet-field"><b>Transmitido:</b> ${window.gemmaEscapeHtml(window.gemmaStatusTimeText(timeline && timeline.times.C1))}</div>
                    <div class="gemma-sheet-field"><b>Dotaci&oacute;n:</b> ${window.gemmaEscapeHtml(String(unit.componentCount || 0))}</div>
                    <div class="gemma-sheet-field"><b>Estado:</b> ${window.gemmaEscapeHtml(assignmentStatus)}</div>
                    <button type="button" disabled><i class="fa-solid fa-tablet-screen-button"></i> Reenviar a Tablet</button>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Recepci&oacute;n Informe Asistencial</div>
                <div class="gemma-sheet-report">${window.gemmaEscapeHtml(reportState)}</div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">GPS y Telemetr&iacute;a</div>
                <div class="gemma-sheet-grid">
                    <div class="gemma-sheet-field"><b>Fecha Coordenadas</b></div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(coordinatesAt)}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(longitude)}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(latitude)}</div>
                    <div class="gemma-sheet-field"><b>Temp. Nevera:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.fridgeTemperature))}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(window.gemmaResourceDateTime(unit.fridgeUpdatedAt))}</div>
                    <div class="gemma-sheet-field"><b>Temp. Cabina:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.cabinTemperature))}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(window.gemmaResourceDateTime(unit.cabinUpdatedAt))}</div>
                    <div class="gemma-sheet-field"><b>Rotativos:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.beaconsStatus, 'SIN DATOS'))}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(window.gemmaResourceDateTime(unit.beaconsUpdatedAt))}</div>
                    <div class="gemma-sheet-field"><b>Motor:</b> ${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.engineStatus, 'SIN DATOS'))}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(window.gemmaResourceDateTime(unit.engineUpdatedAt))}</div>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Ubicaci&oacute;n TETRA Veh&iacute;culo <span>${window.gemmaEscapeHtml(coordinatesAt)}</span></div>
                <div class="gemma-sheet-grid">
                    <div class="gemma-sheet-field full">${window.gemmaEscapeHtml(street)}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(longitude)}</div>
                    <div class="gemma-sheet-field">${window.gemmaEscapeHtml(latitude)}</div>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Dotaci&oacute;n</div>
                <div class="gemma-sheet-crew">
                    <b>MED:</b><span>${window.gemmaEscapeHtml(window.gemmaCrewMemberText(crew.doctor, crew.med))}</span>
                    <b>ENF:</b><span>${window.gemmaEscapeHtml(window.gemmaCrewMemberText(crew.nurse, crew.enf))}</span>
                    <b>T1:</b><span>${window.gemmaEscapeHtml(window.gemmaCrewMemberText(crew.tes1, crew.t1))}</span>
                    <b>T2:</b><span>${window.gemmaEscapeHtml(window.gemmaCrewMemberText(crew.tes2, crew.t2))}</span>
                </div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Horario de la Unidad</div>
                <div class="gemma-sheet-report">${window.gemmaEscapeHtml(window.gemmaResourceDetailText(unit.schedule, unit.unitSchedule, 'SIN INFORMACIÓN'))}</div>
            </section>

            <section class="gemma-sheet-section">
                <div class="gemma-sheet-section-title">Control de Intervenci&oacute;n</div>
                <div class="gemma-sheet-intervention-controls">
                    <select id="gemma-resource-clave" aria-label="Clave" onchange="window.gemmaToggleResourceFinalization()">
                        <option value="C1">C1</option><option value="C2">C2</option><option value="C3">C3</option><option value="C4">C4</option>
                        <option value="C5">C5</option>
                    </select>
                    <button class="gemma-sheet-state-button" type="button" onclick="window.gemmaCambiarEstadoRecurso(decodeURIComponent('${encodedCallsign}'))">TRANSMITIR ESTADO</button>
                    <div id="gemma-resource-final-fields" class="hidden">
                        <select id="gemma-resource-final-outcome" aria-label="Estado de finalizacion">
                            <option value="">- ESTADO DE FINALIZACION -</option>
                            <option>TRASLADO PM CON VIDA</option><option>EXITUS DURANTE TRASLADO</option><option>OTRO RECURSO</option>
                            <option>RESOLUCION IN SITU</option><option>RECHAZA TRASLADO</option><option>EXITUS</option>
                            <option>RECHAZA ASISTENCIA</option><option>YA ASISTIDO</option><option>YA EVACUADO</option>
                            <option>SUS MEDIOS</option><option>PENDIENTE DE EVOLUCION</option><option>ANUL. INTERNA</option>
                            <option>ANUL. EXTERNA</option><option>CANCELACION</option>
                        </select>
                    </div>
                </div>
            </section>
            <div class="gemma-resource-sheet-spacer"></div>
            <button class="gemma-resource-refresh" type="button" onclick="window.gemmaRefreshResourceDetail(decodeURIComponent('${encodedCallsign}'))"><i class="fa-solid fa-arrows-rotate"></i> Actualizar Datos</button>
        </div>
    `;
    const interventionKey = document.getElementById('gemma-resource-clave');
    if (interventionKey) {
        interventionKey.value = ['C1', 'C2', 'C3', 'C4', 'C5'].includes(state.clave) ? state.clave : 'C1';
    }
    document.getElementById('gemma-resource-final-outcome').value = String(storedFinalization.resultado || '');
    window.gemmaToggleResourceFinalization();
};

window.gemmaChangeOperationalStatus = async function(callsign) {
    const field = document.getElementById('gemma-resource-operational-status');
    const button = document.getElementById('gemma-resource-operational-save');
    const status = String(field && field.value || '').trim().toUpperCase();
    if (!callsign || !status) return;
    if (button) button.disabled = true;

    let result;
    try {
        const response = await fetch(`https://${GetParentResourceName()}/gemmaSetOperationalResourceStatus`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ callsign, status })
        });
        result = await response.json();
    } catch (error) {
        result = { ok: false, message: 'No se ha podido contactar con el modulo de recursos.' };
    }
    if (button) button.disabled = false;
    if (!result || result.ok !== true) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(result && result.message ? result.message : 'No se pudo cambiar el estado del recurso.', 'error');
        }
        return;
    }

    if (Array.isArray(result.resources)) window.gemmaApplyDispatchResources(result);
    const resource = window.gemmaGetLiveResources().find(item => window.gemmaCompactCallsign(item.callsign) === window.gemmaCompactCallsign(callsign));
    if (resource) {
        resource.guardStatus = status;
        resource.onGuardia = window.gemmaResourceIsOnGuardia(resource);
        window.gemmaOpenResourceDetail(resource);
    }
    window.gemmaRender({ tables: true, incidents: false, resources: true, invalidate: false });
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion(`Estado de ${callsign}: ${status}`, 'exito');
};

window.gemmaRefreshResourceDetail = function(callsign) {
    window.gemmaDispatchLastRequest = 0;
    if (typeof window.gemmaLoadDispatchResources === 'function') window.gemmaLoadDispatchResources();
    fetch(`https://${GetParentResourceName()}/gemmaSolicitarGps`, {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: '{}'
    }).catch(() => {});
    setTimeout(() => {
        const resource = window.gemmaGetLiveResources().find(item => window.gemmaCompactCallsign(item.callsign) === window.gemmaCompactCallsign(callsign));
        if (resource) window.gemmaOpenResourceDetail(resource);
    }, 350);
};

window.gemmaToggleResourceFinalization = function() {
    let keyField = document.getElementById('gemma-resource-clave');
    let fields = document.getElementById('gemma-resource-final-fields');
    if (fields) fields.classList.toggle('hidden', !keyField || keyField.value !== 'C6');
};

window.gemmaApplyConfirmedResourceState = function(aviso, callsign, key, result, outcome, operativity) {
    if (!aviso) return;
    let nData = window.gemmaParseNotes(aviso.notas);
    nData.claves = nData.claves && typeof nData.claves === 'object' ? nData.claves : {};
    nData.estados_recursos = nData.estados_recursos && typeof nData.estados_recursos === 'object' ? nData.estados_recursos : {};
    nData.recursos_finalizados = nData.recursos_finalizados && typeof nData.recursos_finalizados === 'object' ? nData.recursos_finalizados : {};
    nData.finalizaciones = nData.finalizaciones && typeof nData.finalizaciones === 'object' ? nData.finalizaciones : {};
    nData.sitrem_resource_destinations = nData.sitrem_resource_destinations && typeof nData.sitrem_resource_destinations === 'object'
        ? nData.sitrem_resource_destinations : {};

    let storedCallsign = Object.keys(nData.claves)
        .find(item => window.gemmaCompactCallsign(item) === window.gemmaCompactCallsign(callsign)) || callsign;
    let keys = nData.claves[storedCallsign];
    if (!keys || typeof keys !== 'object') keys = { Alarma: '', C2: '', C3: '', C4: '', C5: '', C6: '' };
    let confirmedTime = String(result.time || result.finalization || '');
    if (Object.prototype.hasOwnProperty.call(keys, key)) keys[key] = confirmedTime;
    nData.claves[storedCallsign] = keys;

    if (key === 'C6') {
        nData.estados_recursos[storedCallsign] = operativity;
        nData.recursos_finalizados[storedCallsign] = true;
        nData.finalizaciones[storedCallsign] = {
            resultado: outcome,
            hora: confirmedTime,
            operatividad: operativity
        };
    } else {
        nData.estados_recursos[storedCallsign] = String(result.status || window.gemmaEstadoDesdeClave(key));
        if (key === 'C4' && result.destination) {
            nData.sitrem_resource_destinations[storedCallsign] = String(result.destination);
            nData.sitrem_suh_final = String(result.destination);
        }
    }
    if (Array.isArray(result.assignments)) nData.sitrem_resource_assignments = result.assignments;

    aviso.notas = JSON.stringify(nData);
    window.gemmaRefreshAvisoLocal(aviso, aviso.id);
};

window.gemmaCambiarEstadoRecurso = async function(callsign) {
    let st = window.gemmaGetResourceState(callsign);
    let keyField = document.getElementById('gemma-resource-clave');
    let key = keyField ? keyField.value : 'C1';
    let visual = st.visual || 'verde';
    let synchronizedKey = ['C2', 'C3', 'C4', 'C5', 'C6'].includes(key);

    let aviso = window.gemmaFindAssignedAviso(callsign);
    if (synchronizedKey) {
        if (!aviso) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('El recurso no tiene ningun incidente asignado.', 'error');
            }
            return;
        }

        let outcomeField = document.getElementById('gemma-resource-final-outcome');
        let operativityField = document.getElementById('gemma-resource-operational-status');
        let outcome = key === 'C6' && outcomeField ? outcomeField.value : '';
        let operativity = key === 'C6' && operativityField ? operativityField.value : 'GUARDIA';
        if (key === 'C6' && !outcome) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Selecciona un estado de finalizacion antes de transmitir C6.', 'error');
            }
            return;
        }

        let button = document.querySelector('#gemma-detail-panel button[onclick*="gemmaCambiarEstadoRecurso"]');
        if (button) button.disabled = true;
        let result;
        try {
            let response = await fetch(`https://${GetParentResourceName()}/gemmaSetResourceState`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=UTF-8' },
                body: JSON.stringify({
                    id: aviso.id,
                    incidentId: aviso.id,
                    callsign: callsign,
                    key: key,
                    outcome: outcome,
                    operativity: operativity
                })
            });
            result = await response.json();
        } catch (error) {
            result = { ok: false, message: 'No se ha podido contactar con el modulo de estados.' };
        }
        if (button) button.disabled = false;

        if (!result || result.ok !== true) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion(result && result.message ? result.message : 'No se ha podido registrar la clave.', 'error');
            }
            return;
        }
        window.gemmaApplyConfirmedResourceState(aviso, callsign, key, result, outcome, operativity);
    }

    st.clave = key;
    st.visual = visual;
    window.gemmaSaveStates();
    window.gemmaRender();
};

window.gemmaIniciarReubicacion = function(id) {
    window.gemma.relocateAviso = String(id);
    let help = document.getElementById('gemma-reubicar-help');
    if (help) help.classList.remove('hidden');
    if (typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion('Haz click en el mapa para reubicar el aviso.', 'info');
    }
};

window.gemmaSetAvisoLocation = async function(id, latlng) {
    let aviso = window.gemmaFindAviso(id);
    if (!aviso || !latlng) return;

    let y = Number(latlng.lat);
    let x = Number(latlng.lng);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    const result = await window.gemmaPersistIncidentLocation({ id: String(id), x: x, y: y });
    if (!result || result.ok !== true) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(result && result.message ? result.message : 'No se ha podido guardar la reubicacion.', 'error');
        }
        return;
    }

    aviso.notas = result.notas || aviso.notas;
    window.gemmaApplyIncidentLocationUpdate(result);
    window.gemma.relocateAviso = null;

    if (window.gemma.map) window.gemma.map.setView([y, x], Math.max(window.gemma.map.getZoom(), 0.8));
    window.gemmaRender();
    window.gemmaOpenAvisoDetail(aviso);
    if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Localizacion GEMMA actualizada.', 'exito');
};

window.gemmaBorrarReubicacion = async function(id) {
    let aviso = window.gemmaFindAviso(id);
    if (!aviso) return;

    const result = await window.gemmaPersistIncidentLocation({ id: String(id), clear: true });
    if (!result || result.ok !== true) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(result && result.message ? result.message : 'No se ha podido restaurar la ubicacion.', 'error');
        }
        return;
    }

    aviso.notas = result.notas || aviso.notas;
    window.gemmaApplyIncidentLocationUpdate(result);
    window.gemma.relocateAviso = null;
    window.gemmaRender();
    window.gemmaOpenAvisoDetail(aviso);
};

window.gemmaZoomIn = function() { if (window.gemma.map) window.gemma.map.zoomIn(); };
window.gemmaZoomOut = function() { if (window.gemma.map) window.gemma.map.zoomOut(); };
window.gemmaResetView = function() { if (window.gemma.map) window.gemma.map.fitBounds(window.gemma.bounds); };
