// ==========================================
// MÓDULO EXCLUSIVO BOMBEROS (MDT CECOP)
// ==========================================

let bomberoActual = "";
let rangoBomberoActual = "";
let incidenteSeleccionadoBomberos = null;

// Esta función se llama desde script.js cuando el job es 'firefighter'
window.initBomberos = function(nombre, rango) {
    bomberoActual = nombre;
    rangoBomberoActual = rango;

    // Rellenar el desplegable de camiones
    let selectCamiones = document.getElementById('bomberos-select-camion');
    if(selectCamiones && typeof CALLSIGNS !== 'undefined' && CALLSIGNS['firefighter']) {
        selectCamiones.innerHTML = '';
        CALLSIGNS['firefighter'].forEach(cat => {
            let optgroup = document.createElement('optgroup');
            optgroup.label = cat.cat;
            cat.list.forEach(callsign => {
                let opt = document.createElement('option');
                opt.value = callsign;
                opt.innerText = callsign;
                optgroup.appendChild(opt);
            });
            selectCamiones.appendChild(optgroup);
        });
    }

    // Arrancar reloj interno de la tablet de bomberos
    setInterval(() => {
        let d = new Date();
        let el = document.getElementById('bomberos-reloj-top');
        if(el) el.innerText = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    }, 1000);

    renderListaIncidentesBomberos();
};

function renderListaIncidentesBomberos() {
    let tbody = document.getElementById('bomberos-lista-incidentes');
    if (!tbody) return;
    
    // Filtrar solo los avisos donde haya agencias de bomberos requeridas (Con parche anti-crasheos)
    let avisosBomberos = avisosTASLocal.filter(aviso => {
        if(!aviso.agencias) return false;
        let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
        if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
        return ags.includes("BOMBEROS C.M") || ags.includes("BOMBEROS AYTO");
    });

    tbody.innerHTML = '';
    
    if(avisosBomberos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center p-4 italic text-slate-500">Sin incidentes activos en CECOP.</td></tr>';
        let logCont = document.getElementById('bomberos-comentarios-log');
        if(logCont) logCont.innerHTML = '';
        incidenteSeleccionadoBomberos = null;
        return;
    }

    avisosBomberos.sort((a, b) => b.id - a.id);

    avisosBomberos.forEach(aviso => {
        let nData = window.parseNotas ? window.parseNotas(aviso.notas) : { states: {} };
        
        let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
        if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }
        
        // Coger el estado de BOMBEROS C.M. por defecto
        let miAgencia = "BOMBEROS C.M"; 
        if(ags.includes("BOMBEROS AYTO")) miAgencia = "BOMBEROS AYTO";

        let stObj = nData.states[miAgencia] || { estado: "Pendiente de asignacion de recurso" };
        
        let colorEstado = "bg-white text-black";
        if(stObj.estado.includes("Pendiente")) colorEstado = "bg-red-200 text-red-900 font-bold";
        if(stObj.estado.includes("Envío") || stObj.estado === "Asignado") colorEstado = "bg-yellow-200 text-yellow-900 font-bold";
        if(stObj.estado.includes("Interviniendo") || stObj.estado.includes("Lugar") || stObj.estado.includes("Intervención")) colorEstado = "bg-green-200 text-green-900 font-bold";

        let isSelected = incidenteSeleccionadoBomberos === aviso.id;
        let bgFila = isSelected ? "bg-blue-50 border-y border-blue-400" : "hover:bg-slate-50 border-b border-slate-200";

        let tr = `
            <tr onclick="window.seleccionarIncidenteBomberos(${aviso.id})" class="${bgFila} cursor-pointer transition-colors">
                <td class="p-1 border-r border-slate-200 text-center font-bold text-red-800">${aviso.id}</td>
                <td class="p-1 border-r border-slate-200 text-center"><div class="px-1 text-[9px] uppercase border border-black/20 ${colorEstado} truncate">${stObj.estado}</div></td>
                <td class="p-1 border-r border-slate-200 font-bold truncate max-w-[200px]">${aviso.tipo}</td>
                <td class="p-1 border-r border-slate-200 truncate max-w-[200px]">${aviso.ubicacion}</td>
                <td class="p-1 text-center font-mono text-[10px]">${nData.hora || '--:--'}</td>
            </tr>
        `;
        tbody.insertAdjacentHTML('beforeend', tr);
    });
}

window.seleccionarIncidenteBomberos = function(id) {
    incidenteSeleccionadoBomberos = id;
    renderListaIncidentesBomberos(); // Para remarcar la fila seleccionada
    
    let aviso = avisosTASLocal.find(a => a.id === id);
    let logCont = document.getElementById('bomberos-comentarios-log');
    if(!aviso || !logCont) return;

    let nData = window.parseNotas ? window.parseNotas(aviso.notas) : { log: [] };
    
    let html = `<div class="font-bold border-b border-slate-300 pb-1 mb-2 text-blue-900 text-xs">BITÁCORA DEL INCIDENTE #${id}</div>`;
    
    if(nData.log && nData.log.length > 0) {
        nData.log.forEach(l => {
            html += `<div class="mb-1 pb-1 border-b border-dashed border-slate-200">
                <span class="font-bold text-slate-800">${l.author}</span> <span class="text-slate-400">(${l.time})</span><br>
                <span class="text-slate-700">${l.text}</span>
            </div>`;
        });
    } else {
        html += `<div class="italic text-slate-500">Sin bitácora registrada.</div>`;
    }

    logCont.innerHTML = html;
    logCont.scrollTop = logCont.scrollHeight;
};

window.enviarComentarioBomberos = function() {
    if(!incidenteSeleccionadoBomberos) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Selecciona un incidente de la lista primero.", "error");
        else alert("Selecciona un incidente de la lista primero.");
        return;
    }

    let input = document.getElementById('bomberos-input-comentario');
    let texto = input.value.trim();
    if(texto === '') return;

    let d = new Date(); 
    let timeStr = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    
    let commObj = {
        time: timeStr,
        author: bomberoActual + " (BOMBEROS)",
        text: texto
    };

    fetch(`https://${GetParentResourceName()}/addTASComment`, { 
        method: 'POST', 
        body: JSON.stringify({ id: incidenteSeleccionadoBomberos, comment: commObj }) 
    });

    input.value = '';
};

window.actualizarEstadoBombero = function() {
    if(!incidenteSeleccionadoBomberos) {
        if(typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion("Selecciona un incidente de la lista primero.", "error");
        else alert("Selecciona un incidente de la lista primero.");
        return;
    }

    let selectSt = document.getElementById('bomberos-estado-recurso');
    let nuevoEstado = selectSt.value;

    let aviso = avisosTASLocal.find(a => a.id === incidenteSeleccionadoBomberos);
    if(!aviso) return;

    let ags = Array.isArray(aviso.agencias) ? aviso.agencias : [];
    if(typeof aviso.agencias === 'string') { try { ags = JSON.parse(aviso.agencias); } catch(e){} }

    let miAgencia = "BOMBEROS C.M"; 
    if(ags.includes("BOMBEROS AYTO")) miAgencia = "BOMBEROS AYTO";

    let d = new Date(); 
    let timeStr = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', timeZone: 'Europe/Madrid'});
    
    let estadoData = {
        agencia: miAgencia,
        estado: nuevoEstado,
        comentario: "Actualizado por recurso en calle",
        tiempo: timeStr
    };

    // 1. Envío al servidor
    fetch(`https://${GetParentResourceName()}/cambiarEstadoTAS`, { 
        method: 'POST', 
        body: JSON.stringify({ id: incidenteSeleccionadoBomberos, estado: estadoData }) 
    }).catch(e=>{});

    // ====================================================================
    // 2. MAGIA DE SINCRONIZACIÓN LOCAL (Refresca el CECOP al instante)
    // ====================================================================
    let nData = window.parseNotas ? window.parseNotas(aviso.notas) : { states: {} };
    if(!nData.states) nData.states = {};
    
    nData.states[miAgencia] = estadoData;
    aviso.notas = JSON.stringify(nData);
    aviso.estado = nuevoEstado;

    // Refrescamos todas las vistas posibles de la tablet
    if(typeof window.renderTasStatesTable === 'function') window.renderTasStatesTable(incidenteSeleccionadoBomberos);
    if(typeof window.renderizarListaTAS === 'function') window.renderizarListaTAS(); 
    if(typeof window.renderListaCECOP === 'function') window.renderListaCECOP(); 
    renderListaIncidentesBomberos();

    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("Estado actualizado a: " + nuevoEstado, "exito");
    }
};

window.unirseCamionBomberos = function() {
    let callsign = document.getElementById('bomberos-select-camion').value;
    if(!callsign) return;

    fetch(`https://${GetParentResourceName()}/setUnit`, { 
        method: 'POST', 
        body: JSON.stringify({ 
            callsign: callsign, 
            nombre: bomberoActual, 
            job: 'firefighter', 
            rango: rangoBomberoActual 
        }) 
    });

    if(typeof window.mostrarNotificacion === 'function') {
        window.mostrarNotificacion("Te has subido a la unidad " + callsign, "info");
    }

    setTimeout(() => {
        let divDotacion = document.getElementById('bomberos-dotacion-lista');
        if(!divDotacion) return;
        
        let html = `<ul class="list-disc pl-4 text-slate-700">`;
        let hayAlguien = false;

        for (let src in activeUnitsDB) { 
            if (activeUnitsDB[src].callsign === callsign) {
                hayAlguien = true;
                html += `<li class="font-bold">${activeUnitsDB[src].nombre} <span class="font-normal text-[8px] bg-slate-200 px-1 border border-slate-300">${activeUnitsDB[src].rango}</span></li>`;
            }
        }
        html += `</ul>`;

        if(!hayAlguien) html = '<div class="italic text-slate-500">Unidad vacía.</div>';
        
        divDotacion.innerHTML = html;
    }, 500);
};

const checkBomberosInterval = setInterval(() => {
    if(currentJob === 'firefighter' && document.getElementById('bomberos-container') && !document.getElementById('bomberos-container').classList.contains('hidden')) {
        // Reservado para auto-refrescos si fueran necesarios en el futuro
    }
}, 2000);
