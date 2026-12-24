(function () {

    'use strict';



    let perfilActual = null;
    let documentosPerfilCache = [];
    let plantillaAgentesCache = [];
    let altaJugadoresCache = [];
    let configPlantillaCache = null;



    function esc(texto) {

        return String(texto || '')

            .replace(/&/g, '&amp;')

            .replace(/</g, '&lt;')

            .replace(/>/g, '&gt;')

            .replace(/"/g, '&quot;')

            .replace(/'/g, '&#39;');

    }



    function mostrarVistaPlantilla(vista) {
        const map = {
            lista: 'vista-lista-agentes',
            perfil: 'vista-perfil-agente',
            alta: 'vista-alta-empleo',
        };
        Object.keys(map).forEach((key) => {
            const el = document.getElementById(map[key]);
            if (el) el.classList.toggle('hidden', key !== vista);
        });
    }

    window.resetVistaPlantilla = function () {
        perfilActual = null;
        mostrarVistaPlantilla('lista');
        window.cerrarListaDocsPerfil();
    };

    function jobLabel(job) {
        const mapa = {
            ambulance: 'SAMUR/SUMMA',
            firefighter: 'Bomberos CM',
            operador112: 'Madrid 112',
        };
        return mapa[job] || job || '---';
    }

    window.abrirPerfilAgentePorIndice = function (index) {
        const agente = plantillaAgentesCache[index];
        if (agente) window.abrirPerfilAgente(agente);
    };

    window.abrirPerfilAgente = function (agente) {

        if (typeof agente === 'string') {

            try { agente = JSON.parse(agente); } catch (e) { return; }

        }

        if (!agente) return;



        perfilActual = agente;
        mostrarVistaPlantilla('perfil');
        window.cerrarListaDocsPerfil();
        document.getElementById('perfil-nombre').innerText = agente.nombre || '---';

        document.getElementById('perfil-tip').innerText = agente.placa || 'Sin asignar';

        const placaInput = document.getElementById('perfil-placa-input');
        if (placaInput) placaInput.value = String(agente.placa || '').replace(/^TIP-/i, '').replace(/[^0-9]/g, '');

        document.getElementById('perfil-rango').innerText = agente.rango || '---';

        document.getElementById('perfil-tlf').innerText = agente.telefono || '---';

        document.getElementById('perfil-banco').innerText = agente.banco || '---';

        if (document.getElementById('perfil-cuerpo')) {

            document.getElementById('perfil-cuerpo').innerText = agente.jobLabel || jobLabel(agente.job);

        }



        window.cargarNotasPerfil();
        window.actualizarBotonesDocsPerfil(agente.job);
        window.cargarConfigRangoPerfil();
    };



    window.cerrarPerfilAgente = function () {
        perfilActual = null;
        mostrarVistaPlantilla('lista');
    };

    window.cargarConfigRangoPerfil = function () {
        fetch(`https://${GetParentResourceName()}/solicitarConfigAlta`, {
            method: 'POST',
            body: JSON.stringify({}),
        }).catch(() => {});
    };

    function aplicarConfigRangoPerfil(config) {
        configPlantillaCache = config || {};
        const gradeSelect = document.getElementById('perfil-grade');
        const panel = document.getElementById('perfil-rango-panel');
        const btn = document.getElementById('perfil-btn-cambiar-rango');
        const aviso = document.getElementById('perfil-rango-aviso');
        if (!gradeSelect || !panel || !perfilActual) return;

        const miGrade = Number(configPlantillaCache.miGrade);
        const miIdentifier = configPlantillaCache.miIdentifier || '';
        const grados = Array.isArray(configPlantillaCache.grados) ? configPlantillaCache.grados : [];
        const agenteGrade = Number(perfilActual.grade) || 0;
        const esPropio = miIdentifier && perfilActual.identifier === miIdentifier;
        const puedeGestionar = !esPropio && agenteGrade < miGrade;

        const gradosPermitidos = grados.filter((g) => Number(g.grade) < miGrade);
        gradeSelect.innerHTML = gradosPermitidos.map((g) =>
            `<option value="${Number(g.grade)}">${esc(g.label)}</option>`
        ).join('');

        if (!gradosPermitidos.length) {
            gradeSelect.innerHTML = '<option value="">Sin rangos disponibles</option>';
        } else {
            const actual = gradosPermitidos.find((g) => Number(g.grade) === agenteGrade);
            gradeSelect.value = actual ? String(agenteGrade) : String(gradosPermitidos[0].grade);
        }

        gradeSelect.disabled = !puedeGestionar;
        if (btn) btn.disabled = !puedeGestionar;

        if (aviso) {
            if (esPropio) {
                aviso.textContent = 'No puedes cambiar tu propio rango.';
                aviso.classList.remove('hidden');
            } else if (agenteGrade >= miGrade) {
                aviso.textContent = 'No puedes modificar el rango de alguien de igual o superior categoría.';
                aviso.classList.remove('hidden');
            } else {
                aviso.textContent = 'Solo puedes asignar rangos inferiores al tuyo.';
                aviso.classList.toggle('hidden', puedeGestionar);
            }
        }
    }

    window.cambiarRangoPlantilla = function () {
        if (!perfilActual || !perfilActual.identifier) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('No hay agente seleccionado.', 'error');
            }
            return;
        }

        const gradeSelect = document.getElementById('perfil-grade');
        if (!gradeSelect || gradeSelect.disabled) return;

        const nuevoGrade = Number(gradeSelect.value);
        if (Number.isNaN(nuevoGrade)) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Selecciona un rango válido.', 'error');
            }
            return;
        }

        if (nuevoGrade === Number(perfilActual.grade)) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('El agente ya tiene ese rango.', 'error');
            }
            return;
        }

        fetch(`https://${GetParentResourceName()}/cambiarRangoPlantilla`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({
                identifier: perfilActual.identifier,
                nombre: perfilActual.nombre,
                job: perfilActual.job,
                grade: nuevoGrade,
                grade_actual: perfilActual.grade || 0,
            }),
        }).catch(() => {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('No se pudo enviar el cambio de rango.', 'error');
            }
        });
    };

    window.actualizarPlacaPlantilla = function () {
        if (!perfilActual || !perfilActual.identifier) {
            if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No hay agente seleccionado.', 'error');
            return;
        }

        const input = document.getElementById('perfil-placa-input');
        const placa = String(input && input.value || '').replace(/\D/g, '').slice(0, 8);
        if (!placa) {
            if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('Introduce un numero TIP valido.', 'error');
            return;
        }
        if (input) input.value = placa;

        fetch(`https://${GetParentResourceName()}/actualizarPlacaPlantilla`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({
                identifier: perfilActual.identifier,
                nombre: perfilActual.nombre || '',
                job: perfilActual.job || '',
                grade: perfilActual.grade || 0,
                placa,
            }),
        }).catch(() => {
            if (typeof window.mostrarNotificacion === 'function') window.mostrarNotificacion('No se pudo guardar el TIP.', 'error');
        });
    };

    window.despedirAgentePlantilla = function () {
        if (!perfilActual || !perfilActual.identifier) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('No hay agente seleccionado.', 'error');
            }
            return;
        }

        const nombre = perfilActual.nombre || 'este agente';
        window.targetDeleteId = perfilActual.identifier;
        window.targetDeleteType = 'despedir_plantilla';
        window._despidoPlantillaPayload = {
            identifier: perfilActual.identifier,
            nombre: perfilActual.nombre || '',
            job: perfilActual.job || '',
            grade: perfilActual.grade || 0,
        };

        const title = document.getElementById('confirm-title');
        const desc = document.getElementById('confirm-desc');
        const iconBg = document.getElementById('confirm-icon-bg');
        const icon = document.getElementById('confirm-icon');
        const btnOk = document.getElementById('btn-confirmar-borrado');

        if (title) title.innerText = 'DESPEDIR AGENTE';
        if (desc) {
            desc.innerHTML = '¿Confirmas el despido de <b>' + esc(nombre) + '</b>?<br><span class="text-slate-500 text-xs">Se le quitará el empleo actual y saldrá de la plantilla.</span>';
        }
        if (iconBg) {
            iconBg.className = 'w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border-2 relative z-10 bg-red-500/20 border-red-500/50';
        }
        if (icon) icon.className = 'text-5xl fa-solid fa-user-xmark text-red-400';
        if (btnOk) btnOk.innerText = 'SÍ, DESPEDIR';

        const confirmModal = document.getElementById('modal-confirmacion');
        if (confirmModal) confirmModal.classList.remove('hidden');
    };

    const oldEjecutarBorradoPlantilla = window.ejecutarBorrado;
    window.ejecutarBorrado = function () {
        if (window.targetDeleteType === 'despedir_plantilla') {
            const payload = window._despidoPlantillaPayload || {
                identifier: window.targetDeleteId,
            };
            fetch(`https://${GetParentResourceName()}/despedirEmpleoPlantilla`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=UTF-8' },
                body: JSON.stringify(payload),
            }).catch(function () {});
            if (typeof window.cerrarConfirmacion === 'function') {
                window.cerrarConfirmacion();
            }
            const btnOk = document.getElementById('btn-confirmar-borrado');
            if (btnOk) btnOk.innerText = 'SÍ, ELIMINAR';
            window._despidoPlantillaPayload = null;
            return;
        }
        if (typeof oldEjecutarBorradoPlantilla === 'function') {
            return oldEjecutarBorradoPlantilla.apply(this, arguments);
        }
    };

    const oldCerrarConfirmacionPlantilla = window.cerrarConfirmacion;
    window.cerrarConfirmacion = function () {
        const btnOk = document.getElementById('btn-confirmar-borrado');
        if (btnOk) btnOk.innerText = 'SÍ, ELIMINAR';
        window._despidoPlantillaPayload = null;
        if (typeof oldCerrarConfirmacionPlantilla === 'function') {
            return oldCerrarConfirmacionPlantilla.apply(this, arguments);
        }
    };



    window.abrirAltaEmpleo = function () {
        if (typeof currentActiveTab !== 'undefined' && currentActiveTab !== 'plantilla' && typeof window.changeTab === 'function') {
            window.changeTab('plantilla');
        }
        mostrarVistaPlantilla('alta');
        fetch(`https://${GetParentResourceName()}/solicitarConfigAlta`, {
            method: 'POST',
            body: JSON.stringify({}),
        }).catch(() => {});
        window.buscarJugadoresAlta('');
    };



    window.cerrarAltaEmpleo = function () {
        mostrarVistaPlantilla('lista');
    };



    window.cerrarListaDocsPerfil = function () {

        const menu = document.getElementById('perfil-menu-botones');

        const docs = document.getElementById('perfil-lista-documentos');

        if (menu && docs) {

            docs.classList.add('hidden');

            menu.classList.remove('hidden');

        }

    };



    window.cargarListaAgentes = function () {

        const tbody = document.getElementById('lista-agentes-body');

        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-slate-500 font-bold uppercase animate-pulse">Cargando datos...</td></tr>';

        window.cerrarPerfilAgente();

        window.cerrarAltaEmpleo();

        if (window.__plantillaLoadTimer) clearTimeout(window.__plantillaLoadTimer);
        window.__plantillaLoadToken = (window.__plantillaLoadToken || 0) + 1;
        const token = window.__plantillaLoadToken;
        window.__plantillaLoadTimer = setTimeout(function () {
            if (token !== window.__plantillaLoadToken) return;
            const body = document.getElementById('lista-agentes-body');
            if (!body) return;
            if (body.innerHTML.indexOf('Cargando datos') >= 0) {
                body.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-red-400 font-bold uppercase text-xs">No se pudo cargar la plantilla. Reintenta.</td></tr>';
            }
        }, 15000);

        fetch(`https://${GetParentResourceName()}/pedirDatosPlantilla`, {

            method: 'POST',

            body: JSON.stringify({}),

        }).catch(() => {});

    };



    window.cargarNotasPerfil = function () {

        if (!perfilActual || !perfilActual.identifier) return;

        const cont = document.getElementById('perfil-notas-lista');

        if (cont) {

            cont.innerHTML = '<p class="text-center text-slate-500 text-[10px] uppercase animate-pulse py-4">Cargando notas...</p>';

        }

        fetch(`https://${GetParentResourceName()}/solicitarNotasPlantilla`, {

            method: 'POST',

            body: JSON.stringify({ identifier: perfilActual.identifier }),

        }).catch(() => {});

    };



    window.guardarNotaPerfil = function () {

        if (!perfilActual || !perfilActual.identifier) return;

        const input = document.getElementById('perfil-nota-input');

        const categoria = document.getElementById('perfil-nota-categoria');

        const texto = input ? String(input.value || '').trim() : '';

        if (!texto) {

            if (typeof window.mostrarNotificacion === 'function') {

                window.mostrarNotificacion('Escribe una nota antes de guardar.', 'error');

            }

            return;

        }

        fetch(`https://${GetParentResourceName()}/guardarNotaPlantilla`, {

            method: 'POST',

            body: JSON.stringify({

                identifier: perfilActual.identifier,

                nombre: perfilActual.nombre,

                categoria: categoria ? categoria.value : 'general',

                nota: texto,

            }),

        }).catch(() => {});

        if (input) input.value = '';

    };



    window.buscarExpedientesAgente = function (tipo) {

        if (!perfilActual) return;



        const tipElement = document.getElementById('perfil-tip');

        const tipPuro = tipElement ? tipElement.innerText.replace(/^TIP-/i, '').trim() : '';

        const menu = document.getElementById('perfil-menu-botones');

        const docs = document.getElementById('perfil-lista-documentos');

        const contenedor = document.getElementById('perfil-contenido-docs');



        if (menu) menu.classList.add('hidden');

        if (docs) docs.classList.remove('hidden');

        if (contenedor) {

            contenedor.innerHTML = '<p class="text-center text-slate-500 mt-10 uppercase text-[10px] animate-pulse">Consultando base de datos...</p>';

        }



        fetch(`https://${GetParentResourceName()}/buscarDocumentosPerfil`, {

            method: 'POST',

            body: JSON.stringify({

                tipo: tipo,

                tip: tipPuro,

                nombre: perfilActual.nombre,

                identifier: perfilActual.identifier,

            }),

        }).catch(() => {});

    };



    window.abrirDocumentoPerfil = function (tipo, id) {

        const doc = documentosPerfilCache.find((item) => String(item.id) === String(id));

        if (!doc || !doc.detalle) {

            if (typeof window.mostrarNotificacion === 'function') {

                window.mostrarNotificacion('No se pudo abrir el documento.', 'error');

            }

            return;

        }



        const detalle = doc.detalle;

        if (tipo === 'turnos') {

            if (typeof historialLocal !== 'undefined' && !historialLocal.find((p) => String(p.id) === String(id))) {

                historialLocal.unshift(detalle);

            }

            if (typeof window.leerParte === 'function') window.leerParte(id);


        }

    };



    window.buscarJugadoresAlta = function (termino) {

        fetch(`https://${GetParentResourceName()}/buscarJugadoresAlta`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ termino: termino || '' }),
        }).catch(() => {});

    };



    window.seleccionarJugadorAlta = function (index) {
        const jugador = altaJugadoresCache[index];
        if (!jugador) return;
        if (!jugador.online || !jugador.src) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Solo puedes incorporar ciudadanos conectados.', 'error');
            }
            return;
        }

        const nombre = document.getElementById('alta-nombre');
        const src = document.getElementById('alta-src');
        const identifier = document.getElementById('alta-identifier');

        if (nombre) nombre.value = jugador.nombre || '';
        if (src) src.value = String(jugador.src);
        if (identifier) identifier.value = jugador.identifier || '';
    };



    window.actualizarBotonesDocsPerfil = function (job) {
    };

    window.enviarAltaEmpleo = function () {
        const grade = document.getElementById('alta-grade');
        const placa = document.getElementById('alta-placa');
        const src = document.getElementById('alta-src');
        const identifier = document.getElementById('alta-identifier');
        const nombre = document.getElementById('alta-nombre');
        const darMotorola = document.getElementById('alta-dar-motorola');

        const srcVal = src ? String(src.value || '').trim() : '';
        const identifierVal = identifier ? String(identifier.value || '').trim() : '';
        const placaVal = placa ? String(placa.value || '').trim() : '';

        if (!srcVal && !identifierVal) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Selecciona un ciudadano conectado de la lista.', 'error');
            }
            return;
        }
        if (!placaVal) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Indica el número TIP del agente.', 'error');
            }
            return;
        }
        if (!grade || grade.options.length === 0) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('No hay rangos disponibles para tu cuerpo.', 'error');
            }
            return;
        }

        fetch(`https://${GetParentResourceName()}/asignarEmpleoPlantilla`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({
                grade: Number(grade.value),
                placa: placaVal,
                src: srcVal ? Number(srcVal) : null,
                identifier: identifierVal,
                nombre: nombre ? nombre.value : '',
                dar_motorola: !!(darMotorola && darMotorola.checked),
            }),
        }).catch(() => {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('No se pudo enviar la incorporación.', 'error');
            }
        });
    };



    window.filtrarPlantilla = function () {

        const texto = document.getElementById('buscador-plantilla').value.toLowerCase();

        document.querySelectorAll('#lista-agentes-body tr').forEach((fila) => {

            fila.style.display = fila.textContent.toLowerCase().includes(texto) ? '' : 'none';

        });

    };



    function etiquetaCategoria(cat) {
        const mapa = {
            general: 'General',
            arma_reglamentaria: 'Arma reglamentaria',
            material: 'Material / dotación',
            disciplina: 'Disciplina',
            formacion: 'Formación',
            sancion: 'Sanción',
            medico: 'Aptitud médica',
        };
        return mapa[cat] || cat || 'General';
    }

    function pintarNotas(notas) {
        const cont = document.getElementById('perfil-notas-lista');
        const count = document.getElementById('perfil-notas-count');
        if (count) count.textContent = `${(notas && notas.length) || 0} notas`;
        if (!cont) return;
        if (!notas || !notas.length) {
            cont.innerHTML = '<p class="text-center text-slate-500 text-[10px] uppercase py-6">Sin anotaciones en el expediente.</p>';
            return;
        }
        cont.innerHTML = notas.map((nota) => `
            <div class="plantilla-nota-item">
                <div class="plantilla-nota-top">
                    <span class="plantilla-nota-cat">${esc(etiquetaCategoria(nota.categoria))}</span>
                    <span class="plantilla-nota-fecha">${esc(nota.fecha || '')}</span>
                </div>
                <p class="plantilla-nota-texto">${esc(nota.nota || '')}</p>
                <div class="plantilla-nota-autor">${esc(nota.autor_nombre || 'Mando')}</div>
            </div>
        `).join('');
    }

    function aplicarConfigAlta(config) {
        configPlantillaCache = config || {};
        const cuerpo = document.getElementById('alta-cuerpo-label');
        const jobHidden = document.getElementById('alta-job');
        const gradeSelect = document.getElementById('alta-grade');
        const motorolaWrap = document.getElementById('alta-motorola-wrap');
        const motorolaCheck = document.getElementById('alta-dar-motorola');
        const job = config.job || '';
        const puedeMotorola = job === 'ambulance' || job === 'firefighter';
        if (cuerpo) cuerpo.value = config.jobLabel || jobLabel(config.job);
        if (jobHidden) jobHidden.value = config.job || '';
        if (motorolaWrap) {
            motorolaWrap.classList.toggle('hidden', !puedeMotorola);
            motorolaWrap.style.display = puedeMotorola ? 'flex' : 'none';
        }
        if (motorolaCheck && !puedeMotorola) motorolaCheck.checked = false;
        if (!gradeSelect) return;
        const grados = Array.isArray(config.grados) ? config.grados : [];
        gradeSelect.innerHTML = grados.map((g) =>
            `<option value="${Number(g.grade)}">${esc(g.label)}</option>`
        ).join('');
        if (!grados.length) {
            gradeSelect.innerHTML = '<option value="0">Sin rangos configurados</option>';
        }
        if (perfilActual) {
            aplicarConfigRangoPerfil(config);
        }
    }



    function pintarBusquedaAlta(datos) {
        altaJugadoresCache = Array.isArray(datos) ? datos : [];
        const cont = document.getElementById('alta-resultados');
        if (!cont) return;
        if (!altaJugadoresCache.length) {
            cont.innerHTML = '<p class="text-slate-500 text-[10px] uppercase text-center py-6">No hay ciudadanos conectados. Solo se puede incorporar gente en línea.</p>';
            return;
        }
        cont.innerHTML = altaJugadoresCache.map((jugador, index) => {
            const estado = jugador.online ? '<span class="text-emerald-400">EN LÍNEA</span>' : '<span class="text-red-400">OFFLINE</span>';
            return `
                <button type="button" onclick="window.seleccionarJugadorAlta(${index})" class="alta-resultado-item">
                    <div>
                        <div class="text-white font-bold text-sm">${esc(jugador.nombre)}</div>
                        <div class="text-[10px] text-slate-400 uppercase">${esc(jobLabel(jugador.job))} · Grado ${esc(jugador.grade)} · ${estado}</div>
                    </div>
                    <span class="text-[10px] font-black text-theme uppercase">Seleccionar</span>
                </button>
            `;
        }).join('');
    }



    window.addEventListener('message', function (event) {

        const data = event.data;

        const tbody = document.getElementById('lista-agentes-body');



        if (data.action === 'cargarPlantilla' && tbody) {
            if (window.__plantillaLoadTimer) {
                clearTimeout(window.__plantillaLoadTimer);
                window.__plantillaLoadTimer = null;
            }
            plantillaAgentesCache = Array.isArray(data.datos) ? data.datos : [];
            tbody.innerHTML = '';
            if (!plantillaAgentesCache.length) {
                tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center">No hay agentes registrados</td></tr>';
                return;
            }
            plantillaAgentesCache.forEach((agente, index) => {
                const tr = document.createElement('tr');
                tr.className = 'hover:bg-white/5 border-b border-white/5';
                tr.innerHTML = `
                    <td class="p-4 font-bold text-white uppercase text-xs">${esc(agente.nombre)}</td>
                    <td class="p-4 text-[10px] font-black uppercase text-slate-400">${esc(agente.jobLabel || jobLabel(agente.job))}</td>
                    <td class="p-4 font-bold text-slate-400 uppercase text-[10px] tracking-widest">${esc(agente.rango)}</td>
                    <td class="p-4 text-center font-mono text-theme font-bold text-xs">${esc(agente.placa)}</td>
                    <td class="p-4 text-center">
                        <button onclick="window.abrirPerfilAgentePorIndice(${index})" class="bg-white/10 hover:bg-theme px-3 py-1 rounded text-[10px] font-black uppercase transition-all">Perfil</button>
                    </td>`;
                tbody.appendChild(tr);
            });
        }



        if (data.action === 'cargarDocumentosPerfil') {
            documentosPerfilCache = Array.isArray(data.datos) ? data.datos : [];
            const contenedor = document.getElementById('perfil-contenido-docs');
            const tituloDocs = document.getElementById('perfil-titulo-docs');
            const docsCount = document.getElementById('perfil-docs-count');
            const titulos = {
                turnos: 'INFORMES DE TURNO',
            };
            if (tituloDocs) tituloDocs.innerText = titulos[data.tipo] || 'DOCUMENTACIÓN';
            if (docsCount) docsCount.textContent = `${data.total || documentosPerfilCache.length} registros encontrados`;
            if (!contenedor) return;
            if (!documentosPerfilCache.length) {
                contenedor.innerHTML = '<p class="text-center text-slate-500 mt-10 uppercase text-[10px]">Sin registros para este agente en esta categoría</p>';
                return;
            }
            contenedor.innerHTML = documentosPerfilCache.map((doc) => `
                <div onclick="window.abrirDocumentoPerfil('${esc(data.tipo)}', '${esc(doc.id)}')" class="bg-white/5 hover:bg-white/10 p-4 rounded-xl border border-white/5 cursor-pointer flex justify-between items-center transition-colors mb-2 group">
                    <div>
                        <span class="text-white font-bold block group-hover:text-theme transition-colors">${esc(doc.titulo)}</span>
                        <span class="text-xs text-slate-400">${esc(doc.fecha)}</span>
                    </div>
                    <span class="text-xs bg-theme/20 text-theme px-3 py-1 rounded font-bold uppercase">Leer</span>
                </div>
            `).join('');
        }

        if (data.action === 'cargarConfigAlta') {
            aplicarConfigAlta(data.config || {});
        }

        if (data.action === 'incorporacionCompletada') {
            const placa = document.getElementById('alta-placa');
            const nombre = document.getElementById('alta-nombre');
            const src = document.getElementById('alta-src');
            const identifier = document.getElementById('alta-identifier');
            const darMotorola = document.getElementById('alta-dar-motorola');
            if (placa) placa.value = '';
            if (nombre) nombre.value = '';
            if (src) src.value = '';
            if (identifier) identifier.value = '';
            if (darMotorola) darMotorola.checked = false;
            window.buscarJugadoresAlta('');
            if (typeof window.cargarListaAgentes === 'function') {
                window.cargarListaAgentes();
            }
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Incorporación completada correctamente.', 'exito');
            }
        }

        if (data.action === 'despidoCompletado') {
            perfilActual = null;
            mostrarVistaPlantilla('lista');
            if (typeof window.cargarListaAgentes === 'function') {
                window.cargarListaAgentes();
            }
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion(data.mensaje || 'Agente despedido de la plantilla.', 'exito');
            }
            const btnOk = document.getElementById('btn-confirmar-borrado');
            if (btnOk) btnOk.innerText = 'SÍ, ELIMINAR';
        }

        if (data.action === 'notifPlantilla') {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion(data.mensaje || 'Aviso', data.tipo || 'error');
            }
        }

        if (data.action === 'rangoActualizado') {
            if (perfilActual && data.identifier === perfilActual.identifier) {
                perfilActual.grade = Number(data.grade) || perfilActual.grade;
                perfilActual.rango = data.rango || perfilActual.rango;
                const rangoEl = document.getElementById('perfil-rango');
                if (rangoEl) rangoEl.innerText = perfilActual.rango || '---';
                aplicarConfigRangoPerfil(configPlantillaCache || {});
            }
            const idx = plantillaAgentesCache.findIndex((a) => a.identifier === data.identifier);
            if (idx >= 0) {
                plantillaAgentesCache[idx].grade = Number(data.grade) || plantillaAgentesCache[idx].grade;
                plantillaAgentesCache[idx].rango = data.rango || plantillaAgentesCache[idx].rango;
                const tbody = document.getElementById('lista-agentes-body');
                if (tbody && tbody.children[idx] && tbody.children[idx].children[2]) {
                    tbody.children[idx].children[2].textContent = plantillaAgentesCache[idx].rango;
                }
            }
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion(data.mensaje || 'Rango actualizado.', 'exito');
            }
        }

        if (data.action === 'placaPlantillaActualizada') {
            const formatted = data.placa ? `TIP-${data.placa}` : 'Sin asignar';
            if (perfilActual && data.identifier === perfilActual.identifier) {
                perfilActual.placa = formatted;
                const tip = document.getElementById('perfil-tip');
                const input = document.getElementById('perfil-placa-input');
                if (tip) tip.innerText = formatted;
                if (input) input.value = data.placa || '';
            }
            const idx = plantillaAgentesCache.findIndex((agent) => agent.identifier === data.identifier);
            if (idx >= 0) plantillaAgentesCache[idx].placa = formatted;
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion(data.mensaje || 'TIP actualizado.', 'exito');
            }
        }



        if (data.action === 'cargarNotasPlantilla') {

            if (!perfilActual || data.identifier !== perfilActual.identifier) return;

            pintarNotas(data.notas || []);

        }



        if (data.action === 'cargarBusquedaAlta') {

            pintarBusquedaAlta(data.datos || []);

        }

    });

})();
