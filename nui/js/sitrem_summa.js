(function () {
    const resourceName = typeof GetParentResourceName === 'function' ? GetParentResourceName() : 'mdt_madrid';
    const state = {
        authenticated: false,
        session: {},
        rows: [],
        closedRows: [],
        archiveLoading: false,
        archivePage: 1,
        archivePageSize: 25,
        archiveTotal: 0,
        archiveTotalPages: 1,
        archiveSearchTimer: null,
        readOnly: false,
        loading: false,
        refreshTimer: null,
        medicalSaveTimer: null,
        callDetailsSaveTimer: null,
        pendingMedicalPayload: null,
        pendingCallDetailsPayload: null,
        inFlightWrites: new Set(),
        selectedCallId: null,
        activePresenceId: null,
        classificationTab: 'operator',
        selectedProposalIds: new Set(),
        selectedPatientId: null,
        resourceSubview: 'own',
        pendingManualRow: null,
        dispatchResources: [],
        dispatchUnitChannels: null,
        dispatchFilters: ['SVA', 'UVI', 'VIR', 'HELICOPTERO', 'UAD MEDICA', 'UAD ENFERMERIA', 'SVB', 'SERVICIO ESPECIAL'],
        resourceTabFilters: ['SVA', 'UVI', 'VIR', 'HELICOPTERO', 'UAD MEDICA', 'UAD ENFERMERIA', 'SVB', 'SERVICIO ESPECIAL'],
        dispatchIncidentOnly: false,
        resourceTabIncidentOnly: false,
        dispatchOnlyAvailable: false,
        dispatchPriorityFilter: '',
        dispatchResourcesOnly: false,
        dispatchCallId: null,
        selectedDispatchCallId: null,
        selectedDispatchCallsigns: new Set(),
        dispatchReservations: [],
        dispatchReservationRevision: 0,
        dispatchAssigning: false,
        selectedAssignedCallsign: null,
        dispatchLoading: false,
        dispatchLoadedAt: 0,
        resourceFinalizing: false,
        resourceStateSaving: false,
        incidentClosingId: null,
        incidentReopeningId: null,
        dispatchIncidentClickTimer: null,
        pendingExternalIncidentId: null,
        pendingExternalView: null,
        gemycTxChannel: null,
        gemycActiveChannels: new Set(),
        gemycTransmitting: false,
        contacts: [],
        contactsLoading: false,
        contactSavingSlot: null,
        resourceCallResources: [],
        resourceCallIdentities: [],
        resourceCallsLoading: false,
        resourceCallIdentity: '',
        resourceCallPlacing: null,
        incomingCalls: new Map(),
        incomingCallBusy: null,
        associationRows: [],
        selectedAssociationId: null,
        associationLoading: false,
        associationSearchTimer: null
    };

    const contactSlots = Object.freeze([
        { id: 'MEDICO_SVAE_1', label: 'MEDICO SVAE 1' },
        { id: 'MEDICO_SVAE_2', label: 'MEDICO SVAE 2' },
        { id: 'MEDICO_SVAE_3', label: 'MEDICO SVAE 3' },
        { id: 'MEDICO_SVAE_4', label: 'MEDICO SVAE 4' },
        { id: 'MEDICO_URGENTE_1', label: 'MEDICO URGENTE 1' },
        { id: 'MEDICO_URGENTE_2', label: 'MEDICO URGENTE 2' },
        { id: 'MEDICO_URGENTE_3', label: 'MEDICO URGENTE 3' },
        { id: 'MEDICO_URGENTE_4', label: 'MEDICO URGENTE 4' },
        { id: 'MESA_COORDINACION_1', label: 'MESA DE COORDINACION 1' },
        { id: 'MESA_COORDINACION_2', label: 'MESA DE COORDINACION 2' },
        { id: 'CCAS', label: 'CCAS' }
    ]);

    const incidentResourceStatuses = new Set([
        'ACTIVO', 'TRANSMITIDO', 'MOVILIZA', 'MOVILIZACION', 'INTERVENCION',
        'SALIDA L', 'SALIDA L.', 'SALIDA LUGAR', 'TRANSFERENCIA'
    ]);

    function normalizedOperationalStatus(value) {
        return upper(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    const medicalConsultationCatalog = [
        'ABORTO',
        'ADULTOS OTROS SINTOMAS NO ASOCIADOS A',
        'AFASIA/DISARTRIA: ALERTA CODIGO ICTUS',
        'AGRESION CON MAS DE 5 VICTIMAS',
        'AGRESION CON MENOS DE 5 VICTIMAS',
        'ALERTA DE MULTIPLES VICTIMAS NIVEL 1',
        'ALERTA DE MULTIPLES VICTIMAS NIVEL 2',
        'ALERTA DE MULTIPLES VICTIMAS NIVEL 3',
        'ALTERACION DEL COMPORTAMIENTO',
        'ALTERACION DEL COMPORTAMIENTO (POR DROGAS. ALCOHOL. O SIN RELACIÓN CON INTOXICACIÓN DE ALGUNA SUSTANCIA)',
        'ALTERACION DEL COMPORTAMIENTO. INGESTA DE ALCOHOL',
        'ALTERACION DEL COMPORTAMIENTO. SUSTANCIAS PSICOTROPICAS',
        'ALUMBRAMIENTO',
        'AMPUTACIÓN TRAUMATICA',
        'AMPUTACIÓN TRAUMATICA DE EXTREMIDADES SUPERIORES / INFERIORES',
        'AMPUTACIÓN TRAUMATICA POR MAQUINARIA PESADA',
        'ANAFILAXIA (CONSCIENTE)',
        'ANAFILAXIA (INCONSCIENTE)',
        'ANSIEDAD',
        'APLASTAMIENTO / ATRAPAMIENTO',
        'APLASTAMIENTO / ATRAPAMIENTO EN EXTREMIDADES',
        'ATRAGANTAMIENTO - NO RESPIRA O RESPIRA CON DIFICULTAD',
        'CAIDA DE MAS DE DOS METROS',
        'CEFALEA',
        'CEFALEA CON PERDIDA CONCIENCIA O ALTERACIONES',
        'COBERTURA PREVENTIVA NO PREVISTA',
        'CONFIRMACIÓN DE DEFUNCIÓN',
        'CONFUSIÓN/INCOHERENCIA',
        'CONSULTA MÉDICA OTROS',
        'CONVULSIONES',
        'COORDINACIÓN ENTRE RECURSOS. NO SUMMA',
        'COORDINACIÓN ENTRE RECURSOS. SUMMA',
        'COORDINACION DE TRANSPLANTES',
        'COORDINACION INTERHOSPITALARIA',
        'COORDINACION INTERHOSPITALARIA. TRANSPORTE NEONATAL',
        'CRISIS ASMATICA',
        'CURAS/CUIDADO DE HERIDAS SIN CAMBIOS',
        'DEPRESION',
        'DIFICULTAD PARA CAMINAR. PERDIDA DE EQUILIBRIO O COORDINACIÓN',
        'DIFICULTAD PARA HABLAR O ENTENDER',
        'DIFICULTAD RESPIRATORIA',
        'DIFICULTAD RESPIRATORIA NO PUEDE HABLAR',
        'DIFICULTAD RESPIRATORIA NO PUEDE HABLAR NORMALMENTE',
        'DISMINUCION DEL NIVEL DE CONSCIENCIA',
        'DISMINUCION DEL NIVEL DE CONSCIENCIA POR INTOXICACIÓN DE MONOXIDO',
        'DOLOR ABDOMINAL',
        'DOLOR DE CABEZA',
        'DOLOR DE CUELLO',
        'DOLOR DE ESPALDA',
        'DOLOR EN EXTREMIDAD INFERIOR',
        'DOLOR EN EXTREMIDAD SUPERIOR',
        'DOLOR LUMBAR',
        'DOLOR TORACICO',
        'DOLOR TORACICO. DE CARACTERISTICAS ISQUEMICAS',
        'DOLOR TORACICO. EN REGION ANTERIOR DE CARACTERISTICAS ISQUEMICAS',
        'DOLOR TORACICO. EN REGION ANTERIOR SIN CARACTERISTICAS ISQUEMICAS',
        'ELECTROCUTADO (COSCIENTE)',
        'ELECTROCUTADO (INCOSCIENTE)',
        'ENFERMO EN VIA PUBLICA (CONSCIENTE)',
        'ENFERMO EN VÍA PÚBLICA (INCOSCIENTE)',
        'EPISTAXIS',
        'ESTREÑIMIENTO',
        'FIEBRE',
        'FIEBRE 38º - 40º C',
        'FIEBRE CON CONVULSIONES',
        'GOLPE EN CABEZA CARA O CUELLO (CONSCIENTE)',
        'GOLPE EN CABEZA CARA O CUELLO (INCONSCIENTE)',
        'GOLPE EN EXTREMIDADES (BRAZO PIERNA) SIN MOVILIDAD',
        'HERIDA EN CABEZA CON SANGRADO ABUNDANTE',
        'HERIDA EN CUELLO CON SANGRADO ABUNDANTE',
        'HERIDA EN CUELLO SIN SANGRADO ABUNDANTE',
        'HERIDA EN EXTREMIDADES CON SANGRADO ABUNDANTE',
        'HERIDA POR ARMA BLANCA O DE FUEGO (EN TORAX, ABDOMEN)',
        'HERIDA POR DISPOSITIVO ELECTRÓNICO DE CONTROL (EN TORAX, ABDOMEN)',
        'HIPERGLUCEMIA',
        'HIPERTENSION',
        'INCONSCIENTE (PCR). 1 AFECTADO',
        'INCONSCIENTE (RESPIRA) 1 AFECTADO',
        'INCONSCIENTE SIN FILIAR CAUSA',
        'INTOXICACIÓN ALIMENTICIA',
        'INTOXICACION (CONSCIENTE)',
        'INTOXICACION (INCONSCIENTE)',
        'INTOXICACION POR MONOXIDO DE CARBONO (CONSCIENTE)',
        'INTOXICACION POR MONOXIDO DE CARBONO (INCONSCIENTE)',
        'LESIONADO EN VÍA PÚBLICA',
        'LESIONADO EN VÍA PÚBLICA. INCOSCIENTE',
        'LESIONADO EN VÍA PÚBLICA. TRAUMATISMO GRAVE',
        'LESIONADO EN VÍA PÚBLICA. TRAUMATISMO LEVE',
        'LUMBALGIA',
        'MAREOS',
        'MOLESTIAS GENITALES (DOLOR, PICOR ESCOZOR, ERUPCIÓN)',
        'MULTÍPARA',
        'NO HEMOFÍLICO - HEMORRAGIA ANAL ABUNDANTE',
        'PAL24',
        'PALPITACIONES',
        'PARALISIS O PERDIDA DE SENSIBILIDAD EN CARA, BRAZO O PIERNAS',
        'PARALISIS O PERDIDA DE SENSIBILIDAD EN CARA, BRAZO O PIERNAS (ALERTA CODIGO ICTUS)',
        'PARTO EN CURSO',
        'PRECIPITADO. TRAUMATISMO GRAVE (CONSCIENTE)',
        'PRECIPITADO. TRAUMATISMO GRAVE (INCONSCIENTE)',
        'QUEMADO. GRAN QUEMADO (CONSCIENTE)',
        'QUEMADO. GRAN QUEMADO (INCOSCIENTE)',
        'QUEMADURAS (EN TORAX, ABODOMEN)',
        'QUEMADURAS EN CARA CUELLO O EXTREMIDADES (CONSCIENTE)',
        'QUEMADURAS EN CARA CUELLO O EXTREMIDADES (INCONSCIENTE)',
        'SINDROME CONFUSIONAL AGUDO',
        'SINDROME CONFUSIONAL AGUDO RECIENTE (ALERTA CODIGO ICTUS)',
        'SUICIDIOS / INTENTO DE SUICIDIO.',
        'SUICIDIOS / INTENTO DE SUICIDIO. INGESTA DE PRODUCTOS',
        'SUICIDIOS / INTENTO DE SUICIDIO. POR ARMA BLANCA O ARMA DE FUEGO',
        'SUICIDIOS / INTENTO DE SUICIDIO. POR PRECIPITACION',
        'SVA POR PERSONAL AP',
        'SVA POR PERSONAL NO AP',
        'SVA POR PERSONAL RECURSO MOVIL',
        'SVB 0 POR BOMBEROS',
        'SVB 0 POR PERSONAL NO SUMMA',
        'SVB 0 POR PERSONAL RECURSO MOVIL',
        'SVB 0 POR POLICIA',
        'SVB 1 POR PERSONAL NO SUMMA / AP (ENFERMERIA)',
        'SVB 1 POR PERSONAL NO SUMMA / AP (MEDICINA)',
        'SVB 1 POR PERSONAL NO SUMMA / NO AP (ENFERMERIA)',
        'SVB 1 POR PERSONAL NO SUMMA / NO AP (MEDICINA)',
        'TEMBLOR / TEMBLORES',
        'VERTIGOS',
        'VOMITOS'
    ];

    const incidentCauseCatalog = [
        'ACCIDENTE LABORAL', 'AGRESION CON ARMAS', 'AGRESION SIN ARMAS', 'ATROPELLO', 'AUTOBUS', 'AVIÓN',
        'BUSQUEDA Y RESCATE', 'CAIDA', 'CAMION', 'DESAPARECIDO', 'ENFERMEDAD', 'EXPLOSION', 'INCENDIO',
        'INTENTO DE SUICIDIO/SUICIDIOS', 'MOTOCICLETA', 'OTRAS CAUSAS', 'OTROS ACCIDENTES',
        'POR INSTRUMENTO CORTANTE', 'POR PRECIPITACION', 'POR SUSTANCIAS PSICOTROPICAS', 'QUIMICO',
        'REYERTA', 'SOBREDOSIS', 'TOMA DE UNO O MAS REHENES', 'TURISMO'
    ];

    const municipalityCatalog = `LA ACEBEDA
AJALVIR
ALAMEDA DEL VALLE
ÁLAMO (EL)
ALCALÁ DE HENARES
ALCOBENDAS
ALCORCÓN
ALDEA DEL FRESNO
ALGETE
ALPEDRETE
AMBITE
ANCHUELO
ARANJUEZ
ARGANDA DEL REY
ARROYOMOLINOS
EL ATAZAR
BATRES
BECERRIL DE LA SIERRA
BELMONTE DEL TAJO
EL BERRUECO
BERZOSA DEL LOZOYA
BOADILLA DEL MONTE
EL BOALO
BRAOJOS
BREA DE TAJO
BRUNETE
BUITRAGO DE LOZOYA
BUSTARVIEJO
CABANILLAS DE LA SIERRA
LA CABRERA
CADALSO DE LOS VIDRIOS
CAMARMA DE ESTERUELAS
CAMPO REAL
CANENCIA
CARABAÑA
CASARRUBUELOS
CENICIENTOS
CERCEDILLA
CERVERA DE BUITRAGO
CHAPINERÍA
CHINCHÓN
CIEMPOZUELOS
COBEÑA
COLLADO MEDIANO
COLLADO VILLALBA
COLMENAR DE OREJA
COLMENAR DEL ARROYO
COLMENAR VIEJO
COLMENAREJO
CORPA
COSLADA
CUBAS DE LA SAGRA
DAGANZO DE ARRIBA
EL ESCORIAL
ESTREMERA
FRESNEDILLAS DE LA OLIVA
FRESNO DE TOROTE
FUENLABRADA
FUENTE EL SAZ DE JARAMA
FUENTIDUEÑA DE TAJO
GALAPAGAR
GARGANTA DE LOS MONTES
GARGANTILLA DEL LOZOYA Y PINILLA DE BUITRAGO
GASCONES
GETAFE
GRIÑÓN
GUADALIX DE LA SIERRA
GUADARRAMA
LA HIRUELA
HORCAJO DE LA SIERRA-AOSLOS
HORCAJUELO DE LA SIERRA
HOYO DE MANZANARES
HUMANES DE MADRID
LEGANÉS
LOECHES
LOZOYA
LOZOYUELA-NAVAS-SIETEIGLESIAS
MADARCOS
MADRID
MAJADAHONDA
MANZANARES EL REAL
MECO
MEJORADA DEL CAMPO
MIRAFLORES DE LA SIERRA
MOLAR (EL)
MOLINOS (LOS)
MONTEJO DE LA SIERRA
MORALEJA DE ENMEDIO
MORALZARZAL
MORATA DE TAJUÑA
MÓSTOLES
NAVACERRADA
NAVALAFUENTE
NAVALAGAMELLA
NAVALCARNERO
NAVARREDONDA Y SAN MAMÉS
NAVAS DEL REY
NUEVO BAZTÁN
OLMEDA DE LAS FUENTES
ORUSCO DE TAJUÑA
PARACUELLOS DE JARAMA
PARLA
PATONES DE ARRIBA
PATONES DE ABAJO
PEDREZUELA
PELAYOS DE LA PRESA
PERALES DE TAJUÑA
PEZUELA DE LAS TORRES
PINILLA DEL VALLE
PINTO
PIÑUECAR-GANDULLAS
POZUELO DE ALARCÓN
POZUELO DEL REY
PRÁDENA DEL RINCÓN
PUEBLA DE LA SIERRA
PUENTES VIEJAS
QUIJORNA
RASCAFRÍA
REDUEÑA
RIBATEJADA
RIVAS-VACIAMADRID
ROBLEDILLO DE LA JARA
ROBLEDO DE CHAVELA
ROBREGORDO
LAS ROZAS DE MADRID
ROZAS DE PUERTO REAL
SAN AGUSTÍN DE GUADALIX
SAN FERNANDO DE HENARES
SAN LORENZO DE EL ESCORIAL
SAN MARTÍN DE LA VEGA
SAN SEBASTIÁN DE LOS REYES
SANTA MARÍA DE LA ALAMEDA
SANTORCAZ
LOS SANTOS DE LA HUMOSA
LA SERNA DEL MONTE
SERRANILLOS DEL VALLE
SEVILLA LA NUEVA
SOMOSIERRA
SOTO DEL REAL
TALAMANCA DE JARAMA
TIELMES
TITULCIA
TORREJÓN DE ARDOZ
TORREJÓN DE LA CALZADA
TORREJÓN DE VELASCO
TORRELAGUNA
TORRELODONES
TORREMOCHA DE JARAMA
TORRES DE LA ALAMEDA
TRES CANTOS
VALDARACETE
VALDEAVERO
VALDELAGUNA
VALDEMANCO
VALDEMAQUEDA
VALDEMORILLO
VALDEMORO
VALDEOLMOS-ALALPARDO
VALDEPIÉLAGOS
VALDETORRES DE JARAMA
VALDILECHA
VALVERDE DE ALCALÁ
VELILLA DE SAN ANTONIO
EL VELLÓN
VENTURADA
VILLA DEL PRADO
VILLACONEJOS
VILLALBILLA
VILLAMANRIQUE DE TAJO
VILLAMANTA
VILLAMANTILLA
VILLANUEVA DE LA CAÑADA
VILLANUEVA DE PERALES
VILLANUEVA DEL PARDILLO
VILLAR DEL OLMO
VILLAREJO DE SALVANÉS
VILLAVICIOSA DE ODÓN
VILLAVIEJA DEL LOZOYA
ZARZALEJO`.split('\n');

    const hospitalCatalog = [
        'VALLECAS - H INFANTA LEONOR',
        'CLINICA DE LA CONCEPCION',
        'CLINICO SAN CARLOS',
        'DOCE DE OCTUBRE',
        'GETAFE-HOSPITAL UNIVERSITARIO DE GETAFE',
        'GOMEZ HULLA (MILITAR)',
        'GREGORIO MARAÑON',
        'LA PAZ',
        'LA PRINCESA',
        'LEGANES - SEVERO OCHOA',
        'RAMON Y CAJAL',
        'MOLAR - CUE',
        'PARLA - H INFANTA CRISTINA',
        'MAJADAHONDA - P HIERRO. NUEVO HOSPITAL',
        'ALCALA DE HENARES - H PRINCIPE DE ASTURIAS',
        'TORREJON - HOSPITAL UNIVERSITARIO DE TORREJON',
        'VALDEMORO - H INFANTA ELENA',
        'MOSTOLES - REY JUAN CARLOS',
        'SAN SEBASTIAN DE LOS REYES - H. INFANTA SOFIA',
        'ARGANDA - H. SURESTE',
        'FUNDACION ALCORCÓN',
        'HOSPITAL DEL TAJO (ARANJUEZ)',
        'COLLADO VILLALBA',
        'EL ESCORIAL',
        'EL HENARES',
        'FUENLABRADA - H. UNIVERSITARIO DE FUENLABRADA'
    ];

    const districtReferenceCenters = Object.freeze({
        ARGANZUELA: { suh: 'GREGORIO MARAÑON', sue: 'C.S LEGAZPI' },
        BARAJAS: { suh: 'LA PAZ', sue: 'C.S. ALAMEDA DE OSUNA' },
        CENTRO: { suh: 'CLINICA DE LA CONCEPCION', sue: 'C.S LAS CORTES' },
        CHAMARTIN: { suh: 'LA PAZ', sue: 'C.S SEGRE' },
        CHAMBERI: { suh: 'CLINICO SAN CARLOS', sue: 'C.S CASTELLÓ' },
        'FUENCARRAL-ELPARDO': { suh: 'LA PAZ', sue: 'C.S FUENTELARREINA' },
        MARCONI: { suh: 'DOCE DE OCTUBRE', sue: 'C.S. SAN FERMÍN' },
        MERCAMADRID: { suh: 'DOCE DE OCTUBRE', sue: 'C.S. ENSANCHE DE VALLECAS' },
        MONCLOA: { suh: 'CLINICO SAN CARLOS', sue: 'C.S VENTURA RODRIGUEZ' },
        SALAMANCA: { suh: 'GREGORIO MARAÑON', sue: 'C.S CASTELLÓ' },
        USERA: { suh: 'DOCE DE OCTUBRE', sue: 'C.S ORCASUR' },
        VALDEMINGOMEZ: { suh: 'VALLECAS - H INFANTA LEONOR', sue: 'C.S RIVAS VACIAMADRID' },
        VALLECAS: { suh: 'VALLECAS - H INFANTA LEONOR', sue: 'C.S. VILLA DE VALLECAS' }
    });

    const municipalityReferenceCenters = Object.freeze({
        MAJADAHONDA: { suh: 'MAJADAHONDA - P HIERRO. NUEVO HOSPITAL', sue: 'C.S MAJADAHONDA' },
        'BOADILLA DEL MONTE': { suh: 'MAJADAHONDA - P HIERRO. NUEVO HOSPITAL', sue: 'C.S MAJADAHONDA' }
    });

    function referenceCenterKey(value) {
        return String(value || '').trim().toLocaleUpperCase('es-ES')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function applyReferenceCenterFromLocation() {
        const municipality = document.getElementById('sitrem-call-municipality');
        const district = document.getElementById('sitrem-call-district');
        const suh = document.getElementById('sitrem-call-suh');
        const sue = document.getElementById('sitrem-call-sue');
        if (!suh || !sue) return false;
        const reference = municipalityReferenceCenters[referenceCenterKey(municipality && municipality.value)]
            || districtReferenceCenters[referenceCenterKey(district && district.value)];
        if (!reference) return false;
        suh.value = reference.suh;
        sue.value = reference.sue;
        return true;
    }

    const autocompleteState = {
        input: null,
        values: [],
        matches: [],
        selectedIndex: -1
    };

    function autocompleteSearchKey(value) {
        return String(value || '').toLocaleUpperCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function closeAutocompleteMenu() {
        const menu = document.getElementById('sitrem-autocomplete-menu');
        if (menu) menu.classList.add('hidden');
        autocompleteState.input = null;
        autocompleteState.matches = [];
        autocompleteState.selectedIndex = -1;
    }

    function positionAutocompleteMenu() {
        const menu = document.getElementById('sitrem-autocomplete-menu');
        const input = autocompleteState.input;
        if (!menu || !input || menu.classList.contains('hidden')) return;
        const rect = input.getBoundingClientRect();
        const availableBelow = Math.max(120, window.innerHeight - rect.bottom - 8);
        menu.style.left = `${Math.max(4, rect.left)}px`;
        menu.style.top = `${rect.bottom + 1}px`;
        menu.style.width = `${Math.max(280, rect.width + 24)}px`;
        menu.style.maxHeight = `${Math.min(310, availableBelow)}px`;
    }

    function renderAutocompleteMenu() {
        const menu = document.getElementById('sitrem-autocomplete-menu');
        const input = autocompleteState.input;
        if (!menu || !input) return;
        const query = autocompleteSearchKey(input.value.trim());
        autocompleteState.matches = autocompleteState.values.filter(value => autocompleteSearchKey(value).includes(query));
        autocompleteState.selectedIndex = -1;

        if (!autocompleteState.matches.length) {
            menu.innerHTML = '<div class="sitrem-autocomplete-empty">Sin coincidencias.</div>';
        } else {
            let lastLetter = '';
            menu.innerHTML = autocompleteState.matches.map((value, index) => {
                const letter = autocompleteSearchKey(value).charAt(0) || '#';
                const heading = query || letter === lastLetter ? '' : `<div class="sitrem-autocomplete-letter">${escapeHtml(letter)}</div>`;
                lastLetter = letter;
                return `${heading}<div class="sitrem-autocomplete-option" role="option" data-autocomplete-index="${index}">${escapeHtml(value)}</div>`;
            }).join('');
        }

        menu.classList.remove('hidden');
        positionAutocompleteMenu();
    }

    function openAutocompleteMenu(input, values) {
        autocompleteState.input = input;
        autocompleteState.values = values;
        renderAutocompleteMenu();
    }

    function selectAutocompleteOption(index) {
        const input = autocompleteState.input;
        const value = autocompleteState.matches[index];
        if (!input || !value) return;
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        closeAutocompleteMenu();
        input.focus();
    }

    function setAutocompleteSelection(index) {
        const menu = document.getElementById('sitrem-autocomplete-menu');
        if (!menu || !autocompleteState.matches.length) return;
        const total = autocompleteState.matches.length;
        autocompleteState.selectedIndex = (index + total) % total;
        menu.querySelectorAll('.sitrem-autocomplete-option').forEach((option, optionIndex) => {
            option.classList.toggle('active', optionIndex === autocompleteState.selectedIndex);
        });
        const active = menu.querySelector('.sitrem-autocomplete-option.active');
        if (active) active.scrollIntoView({ block: 'nearest' });
    }

    function setupSearchableCatalog(inputId, values) {
        const input = document.getElementById(inputId);
        const toggle = document.querySelector(`[data-sitrem-autocomplete-toggle="${inputId}"]`);
        if (!input) return;
        const sorted = [...new Set(values)].sort((left, right) => left.localeCompare(right, 'es', { sensitivity: 'base' }));

        input.addEventListener('focus', () => openAutocompleteMenu(input, sorted));
        input.addEventListener('click', () => openAutocompleteMenu(input, sorted));
        input.addEventListener('input', () => openAutocompleteMenu(input, sorted));
        input.addEventListener('keydown', event => {
            const menu = document.getElementById('sitrem-autocomplete-menu');
            const isOpen = menu && !menu.classList.contains('hidden') && autocompleteState.input === input;
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (!isOpen) openAutocompleteMenu(input, sorted);
                setAutocompleteSelection(autocompleteState.selectedIndex + 1);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                if (!isOpen) openAutocompleteMenu(input, sorted);
                setAutocompleteSelection(autocompleteState.selectedIndex - 1);
            } else if (event.key === 'Enter' && isOpen && autocompleteState.selectedIndex >= 0) {
                event.preventDefault();
                selectAutocompleteOption(autocompleteState.selectedIndex);
            } else if (event.key === 'Escape') {
                closeAutocompleteMenu();
            }
        });

        if (toggle) toggle.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            const menu = document.getElementById('sitrem-autocomplete-menu');
            if (menu && !menu.classList.contains('hidden') && autocompleteState.input === input) {
                closeAutocompleteMenu();
                return;
            }
            input.focus();
            openAutocompleteMenu(input, sorted);
        });
    }

    function closeManualIncident() {
        const modal = document.getElementById('sitrem-new-incident-modal');
        const createButton = document.getElementById('sitrem-new-incident-create');
        if (modal) modal.classList.add('hidden');
        if (createButton) {
            createButton.disabled = false;
            createButton.innerHTML = '<i class="fa-solid fa-plus"></i> Crear incidente';
        }
        closeAutocompleteMenu();
    }

    function openManualIncident() {
        const modal = document.getElementById('sitrem-new-incident-modal');
        if (!modal) return;
        ['sitrem-new-phone', 'sitrem-new-caller', 'sitrem-new-address', 'sitrem-new-cause', 'sitrem-new-classification', 'sitrem-new-description'].forEach(id => {
            const field = document.getElementById(id);
            if (field) field.value = '';
        });
        const municipality = document.getElementById('sitrem-new-municipality');
        const priority = document.getElementById('sitrem-new-priority');
        if (municipality) municipality.value = '';
        if (priority) priority.value = '2';
        modal.classList.remove('hidden');
        const address = document.getElementById('sitrem-new-address');
        if (address) address.focus();
    }

    async function createManualIncident() {
        const address = document.getElementById('sitrem-new-address');
        const municipality = document.getElementById('sitrem-new-municipality');
        const classification = document.getElementById('sitrem-new-classification');
        const cause = document.getElementById('sitrem-new-cause');
        const priority = document.getElementById('sitrem-new-priority');
        const phone = document.getElementById('sitrem-new-phone');
        const caller = document.getElementById('sitrem-new-caller');
        const description = document.getElementById('sitrem-new-description');
        const button = document.getElementById('sitrem-new-incident-create');
        if (!address || !button || button.disabled) return;
        if (!address.value.trim()) {
            proposalMessage('Debes indicar la direccion del incidente.', 'error');
            address.focus();
            return;
        }

        button.disabled = true;
        button.textContent = 'Creando...';
        const result = await post('sitremCreateManualIncident', {
            address: upper(address.value),
            municipality: upper(municipality && municipality.value ? municipality.value : ''),
            classification: upper(classification && classification.value ? classification.value : 'NO TIPIFICADO'),
            cause: upper(cause && cause.value ? cause.value : ''),
            priority: priority ? priority.value : '2',
            phone: phone ? phone.value.trim() : '',
            caller: caller ? caller.value.trim() : '',
            description: description ? description.value.trim() : '',
            operatorTip: state.session.tip || ''
        });
        if (!result || !result.ok) {
            button.disabled = false;
            button.innerHTML = '<i class="fa-solid fa-plus"></i> Crear incidente';
            proposalMessage((result && result.message) || 'No se pudo crear el incidente.', 'error');
        }
    }

    async function createBlankManualIncident() {
        const button = document.getElementById('sitrem-new-incident');
        if (!button || button.disabled) return;
        button.disabled = true;
        const now = madridDateTime();
        const temporaryId = `SITREM-PENDING-${Date.now()}`;
        const provisional = {
            sourceId: temporaryId,
            displayId: '',
            dateKey: now.dateKey,
            time: now.time,
            phone: '',
            caller: '',
            observations: '',
            locationObservations: '',
            priority: '2',
            operatorClassification: 'NO TIPIFICADO',
            medicalClassification: '',
            medicalPriority: '2',
            medicalResolution: '',
            medicalCause: '',
            resourceProposals: [],
            incidentNotes: [],
            incidentPatients: [],
            classification: 'NO TIPIFICADO',
            municipality: '',
            address: '',
            operator: state.session.tip || '',
            medicalIncident: '',
            medicalInitial: '',
            medicalValidator: '',
            incidentAgency: 'INCIDENTE 061',
            agencies: ['SUMMA 112'],
            status: 'ACTIVO',
            sitremStatus: 'EN TIEMPO DE ACTIVACI\u00d3N',
            relevant: true,
            closed: false,
            pending: true,
            provisional: true
        };
        state.rows = prepareIncidentNumbers([provisional, ...state.rows]);
        state.pendingManualRow = state.rows.find(row => row.sourceId === temporaryId) || provisional;
        state.classificationTab = 'operator';
        renderIncidents();
        showCallDetail(state.pendingManualRow);

        const result = await post('sitremCreateManualIncident', {
            address: '',
            municipality: '',
            classification: 'NO TIPIFICADO',
            cause: '',
            priority: '2',
            phone: '',
            caller: '',
            description: '',
            operatorTip: state.session.tip || ''
        });
        button.disabled = false;
        if (!result || !result.ok) {
            button.disabled = false;
            state.rows = state.rows.filter(row => row.sourceId !== temporaryId);
            state.pendingManualRow = null;
            showIncidentList();
            renderIncidents();
            proposalMessage((result && result.message) || 'No se pudo crear el incidente.', 'error');
        }
    }

    function post(endpoint, payload) {
        return fetch(`https://${resourceName}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload || {})
        }).then(async response => {
            const raw = await response.text();
            if (!raw) return { ok: false, message: `Sin respuesta del módulo ${endpoint}.` };
            try {
                return JSON.parse(raw);
            } catch (error) {
                return { ok: false, message: `Respuesta inválida del módulo ${endpoint}.` };
            }
        }).catch(() => ({ ok: false, message: `No se puede conectar con el módulo ${endpoint}.` }));
    }

    function renderGemycRadioState() {
        const selectedChannel = Number(state.gemycTxChannel || 0);
        document.querySelectorAll('[data-sitrem-radio-channel]').forEach(button => {
            const channel = Number(button.dataset.sitremRadioChannel);
            const selected = channel === selectedChannel;
            const available = state.gemycActiveChannels.has(channel);
            button.classList.toggle('is-selected', selected);
            button.classList.toggle('is-unavailable', !available);
            button.setAttribute('aria-selected', selected ? 'true' : 'false');
            button.setAttribute('aria-disabled', available ? 'false' : 'true');
            button.title = available ? 'Seleccionar canal para transmitir' : 'Activa primero este canal en GEMYC (F7)';
        });
        const ptt = document.getElementById('sitrem-gemyc-ptt-indicator');
        if (ptt) {
            ptt.classList.toggle('is-transmitting', state.gemycTransmitting === true);
            ptt.setAttribute('aria-pressed', state.gemycTransmitting === true ? 'true' : 'false');
        }
    }

    async function refreshGemycRadioState() {
        const result = await post('sitremGemycState');
        if (!result || !result.ok) return null;
        state.gemycTxChannel = Number(result.channel) || null;
        state.gemycActiveChannels = new Set((Array.isArray(result.channels) ? result.channels : [])
            .map(Number).filter(Boolean));
        state.gemycTransmitting = result.transmitting === true;
        renderGemycRadioState();
        return result;
    }

    async function selectGemycTxChannel(channel) {
        channel = Number(channel);
        if (!Number.isInteger(channel) || channel < 30001 || channel > 30006) return;
        await refreshGemycRadioState();
        const previousChannel = state.gemycTxChannel;
        state.gemycTxChannel = channel;
        renderGemycRadioState();
        const result = await post('sitremSetGemycTxChannel', { channel });
        if (result && result.ok) {
            state.gemycTxChannel = Number(result.channel) || channel;
            state.gemycActiveChannels = new Set((Array.isArray(result.channels) ? result.channels : [])
                .map(Number).filter(Boolean));
            renderGemycRadioState();
            return;
        }
        if (result && Array.isArray(result.channels)) {
            state.gemycActiveChannels = new Set(result.channels.map(Number).filter(Boolean));
        }
        state.gemycTxChannel = previousChannel;
        renderGemycRadioState();
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion((result && result.message) || 'No se pudo seleccionar el canal de GEMYC.', 'error');
        }
    }

    function trackWrite(request) {
        const tracked = Promise.resolve(request).finally(() => state.inFlightWrites.delete(tracked));
        state.inFlightWrites.add(tracked);
        return tracked;
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>'"]/g, character => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        })[character]);
    }

    function upper(value) {
        return String(value == null ? '' : value).trim().toLocaleUpperCase('es-ES');
    }

    function sanitizeDni(value) {
        const compact = upper(value).replace(/[^0-9A-Z]/g, '');
        const digits = compact.replace(/\D/g, '').slice(0, 8);
        const letter = (compact.match(/[A-Z]/g) || [''])[0];
        return `${digits}${letter}`;
    }

    function tipOnly(value) {
        const matches = String(value == null ? '' : value).match(/\d{1,4}/g);
        return matches && matches.length ? matches[matches.length - 1].slice(0, 4) : '';
    }

    function parseObject(value) {
        if (value && typeof value === 'object' && !Array.isArray(value)) return value;
        if (typeof value !== 'string' || !value.trim()) return {};
        try { return JSON.parse(value) || {}; } catch (error) { return {}; }
    }

    function normalizeResourceProposals(value) {
        let proposals = value;
        if (typeof proposals === 'string') {
            try { proposals = JSON.parse(proposals); } catch (error) { proposals = []; }
        }
        if (!Array.isArray(proposals)) return [];
        const unique = new Map();
        proposals.map((proposal, index) => ({
            id: String(proposal.id || `proposal-${index}`),
            resourceType: upper(proposal.resourceType || proposal.resource || proposal.tipo || ''),
            priority: String(proposal.priority ?? proposal.prioridad ?? '2'),
            createdAtEpoch: Number(proposal.createdAtEpoch || proposal.created_at_epoch || 0),
            createdAt: String(proposal.createdAt || proposal.fecha || ''),
            proposedBy: String(proposal.proposedBy || proposal.propuestoPor || proposal.tip || ''),
            cancelled: proposal.cancelled === true || proposal.cancelado === true,
            cancellationReason: String(proposal.cancellationReason || proposal.motivoCancelacion || ''),
            cancelledAtEpoch: Number(proposal.cancelledAtEpoch || proposal.cancelled_at_epoch || 0),
            cancelledAt: String(proposal.cancelledAt || proposal.fechaCancelacion || ''),
            fulfilledAtEpoch: Number(proposal.fulfilledAtEpoch || proposal.fulfilled_at_epoch || 0),
            fulfilledAt: String(proposal.fulfilledAt || proposal.fechaAtendida || ''),
            fulfilledBy: String(proposal.fulfilledBy || proposal.recursoAtendido || '')
        })).filter(proposal => proposal.resourceType && proposal.resourceType !== 'SVA').forEach(proposal => {
            const current = unique.get(proposal.resourceType);
            if (!current || proposal.createdAtEpoch > current.createdAtEpoch) {
                unique.set(proposal.resourceType, proposal);
            }
        });
        return Array.from(unique.values()).sort((left, right) =>
            right.createdAtEpoch - left.createdAtEpoch || left.resourceType.localeCompare(right.resourceType, 'es')
        );
    }

    function normalizeIncidentNotes(value) {
        let entries = value;
        if (typeof entries === 'string') {
            try { entries = JSON.parse(entries); } catch (error) { entries = []; }
        }
        if (!Array.isArray(entries)) return [];
        return entries.map((entry, index) => ({
            id: String(entry.id || `note-${index}`),
            text: String(entry.text || entry.note || entry.nota || '').slice(0, 1000),
            createdAtEpoch: Number(entry.createdAtEpoch || entry.created_at_epoch || 0),
            createdAt: String(entry.createdAt || entry.fecha || ''),
            author: tipOnly(entry.author || entry.autor || entry.tip || '')
        })).filter(entry => entry.text).sort((left, right) => right.createdAtEpoch - left.createdAtEpoch);
    }

    function normalizeIncidentPatients(value) {
        let entries = value;
        if (typeof entries === 'string') {
            try { entries = JSON.parse(entries); } catch (error) { entries = []; }
        }
        if (!Array.isArray(entries)) return [];
        return entries.map((entry, index) => ({
            id: String(entry.id || `patient-${index}`),
            name: upper(entry.name || entry.nombre || ''),
            surnameOne: upper(entry.surnameOne || entry.apellido1 || entry.primer_apellido || ''),
            surnameTwo: upper(entry.surnameTwo || entry.apellido2 || entry.segundo_apellido || ''),
            dni: sanitizeDni(entry.dni || entry.document || ''),
            phone: String(entry.phone || entry.telefono || ''),
            age: String(entry.age || entry.edad || '').replace(/\D/g, '').slice(0, 3),
            ageUnit: ['AÑOS', 'MESES', 'DÍAS'].includes(upper(entry.ageUnit || entry.unidadEdad))
                ? upper(entry.ageUnit || entry.unidadEdad)
                : 'AÑOS',
            sex: upper(entry.sex || entry.sexo || ''),
            description: String(entry.description || entry.descripcion || '').slice(0, 1000),
            affectedCode: upper(entry.affectedCode || entry.codigoAfectado || entry.code || '').slice(0, 40),
            createdBy: tipOnly(entry.createdBy || entry.creadoPor || entry.author || ''),
            createdAtEpoch: Number(entry.createdAtEpoch || entry.created_at_epoch || 0),
            createdAt: String(entry.createdAt || entry.fecha || ''),
            updatedBy: tipOnly(entry.updatedBy || entry.actualizadoPor || ''),
            updatedAtEpoch: Number(entry.updatedAtEpoch || entry.updated_at_epoch || 0),
            updatedAt: String(entry.updatedAt || entry.fechaActualizacion || '')
        })).filter(entry => entry.name || entry.surnameOne || entry.surnameTwo);
    }

    function normalizeAssignedResources(value) {
        let resources = value;
        if (typeof resources === 'string') {
            try { resources = JSON.parse(resources); } catch (error) { resources = []; }
        }
        if (!Array.isArray(resources)) return [];
        const unique = new Map();
        resources.forEach((item, index) => {
            const resource = item && typeof item === 'object' ? item : { callsign: item };
            const callsign = String(resource.callsign || resource.recurso || '').trim();
            if (!callsign) return;
            unique.set(callsign.toLocaleUpperCase('es-ES'), {
                id: String(resource.id || `assignment-${index}-${callsign}`),
                callsign,
                resourceType: upper(resource.resourceType || resource.tipo || classifyDispatchResource(callsign)),
                assignedAtEpoch: Number(resource.assignedAtEpoch || resource.assigned_at_epoch || 0),
                assignedAt: String(resource.assignedAt || resource.fecha || ''),
                assignedBy: tipOnly(resource.assignedBy || resource.asignadoPor || resource.tip || ''),
                componentCount: Number(resource.componentCount || resource.component_count || 0),
                transmitted: String(resource.transmitted || resource.transmitido || resource.assignedAt || ''),
                incidentId: String(resource.incidentId || resource.incident_id || ''),
                displayId: String(resource.displayId || resource.display_id || ''),
                priority: String(resource.priority || resource.prioridad || ''),
                status: upper(resource.status || resource.estado || 'ACTIVO'),
                classification: upper(resource.classification || resource.clasificacion || ''),
                address: upper(resource.address || resource.direccion || ''),
                agency: upper(resource.agency || resource.agencia || ''),
                mobilization: String(resource.mobilization || resource.movilizacion || ''),
                intervention: String(resource.intervention || resource.intervencion || ''),
                departure: String(resource.departure || resource.salida || ''),
                destination: upper(resource.destination || resource.seDirigeA || resource.se_dirige_a || ''),
                transfer: String(resource.transfer || resource.transferencia || ''),
                finalization: String(resource.finalization || resource.finalizacion || ''),
                finishOutcome: upper(resource.finishOutcome || resource.finalOutcome || resource.fin || resource.resultado || '')
            });
        });
        return Array.from(unique.values()).sort((left, right) => left.callsign.localeCompare(right.callsign, 'es'));
    }

    function allAssignedResourcesFinalized(value) {
        const assignments = normalizeAssignedResources(value);
        return assignments.length > 0 && assignments.every(assignment => (
            Boolean(String(assignment.finalization || '').trim()) || upper(assignment.status) === 'FINALIZADO'
        ));
    }

    function activeAssignedResources(value) {
        const assignments = normalizeAssignedResources(value && value.assignedResources !== undefined
            ? value.assignedResources
            : value);
        return assignments.filter(assignment => (
            !String(assignment.finalization || '').trim() && upper(assignment.status) !== 'FINALIZADO'
        ));
    }

    function updateCloseIncidentAvailability(row) {
        const button = document.getElementById('sitrem-call-close');
        if (!button) return;
        if (row && row.closed === true) {
            const unavailable = Boolean(state.incidentReopeningId);
            button.classList.remove('hidden');
            button.disabled = unavailable;
            button.title = 'Reabrir el incidente y devolverlo al listado activo';
            button.innerHTML = '<i class="fa-solid fa-arrow-rotate-left"></i><span>Reabrir Incidente</span>';
            return;
        }
        const active = row ? activeAssignedResources(row) : [];
        const unavailable = !row || state.readOnly || active.length > 0;
        button.classList.toggle('hidden', unavailable);
        button.disabled = unavailable;
        button.innerHTML = '<i class="fa-solid fa-circle-xmark"></i><span>Cerrar Incidente</span>';
        button.title = active.length
            ? `Finaliza primero: ${active.map(item => item.callsign).join(', ')}`
            : '';
    }

    function sitremAssignmentsFromNotes(notes) {
        const assigned = Array.isArray(notes && notes.unidades_asignadas) ? notes.unidades_asignadas : [];
        const assignedCallsigns = new Set(assigned.map(item => compactDispatchCallsign(
            item && typeof item === 'object' ? (item.callsign || item.recurso || '') : item
        )).filter(Boolean));
        const keyedValue = (values, callsign) => {
            if (!values || typeof values !== 'object' || Array.isArray(values)) return undefined;
            const wanted = compactDispatchCallsign(callsign);
            const entry = Object.entries(values).find(([key]) => compactDispatchCallsign(key) === wanted);
            return entry ? entry[1] : undefined;
        };
        return normalizeAssignedResources(notes && notes.sitrem_resource_assignments)
            .filter(item => assignedCallsigns.has(compactDispatchCallsign(item.callsign)))
            .map(item => {
                const keys = keyedValue(notes && notes.claves, item.callsign) || {};
                const finalization = keyedValue(notes && notes.finalizaciones, item.callsign) || {};
                const status = keyedValue(notes && notes.estados_recursos, item.callsign);
                return {
                    ...item,
                    transmitted: String(keys.Alarma || item.transmitted || item.assignedAt || ''),
                    mobilization: String(keys.C2 || item.mobilization || ''),
                    intervention: String(keys.C3 || item.intervention || ''),
                    departure: String(keys.C4 || item.departure || ''),
                    destination: upper(keyedValue(notes && notes.sitrem_resource_destinations, item.callsign) || item.destination || ''),
                    transfer: String(keys.C5 || item.transfer || ''),
                    finalization: String(keys.C6 || item.finalization || ''),
                    status: upper(status || item.status || 'ACTIVO'),
                    finishOutcome: upper(finalization.resultado || finalization.outcome || item.finishOutcome || '')
                };
            });
    }

    const proposalCacheKey = 'mdt_madrid:sitrem_resource_proposals:v1';

    function readProposalCache() {
        try {
            const parsed = JSON.parse(localStorage.getItem(proposalCacheKey) || '{}');
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function storeResourceProposals(incidentId, proposals) {
        const id = String(incidentId || '');
        if (!id || id.startsWith('SITREM-PENDING-')) return;
        const cache = readProposalCache();
        cache[id] = normalizeResourceProposals(proposals);
        try { localStorage.setItem(proposalCacheKey, JSON.stringify(cache)); } catch (error) { /* NUI storage unavailable */ }
    }

    function mergeResourceProposals(incidentId, proposals) {
        const cached = normalizeResourceProposals(readProposalCache()[String(incidentId || '')]);
        if (proposals === undefined || proposals === null) return cached;
        return normalizeResourceProposals(proposals);
    }

    function parseAgencies(row, notes) {
        let agencies = row.agencies != null ? row.agencies : row.agencia;
        if (typeof agencies === 'string') {
            try { agencies = JSON.parse(agencies); } catch (error) { agencies = [agencies]; }
        }
        if (!Array.isArray(agencies)) agencies = agencies ? [agencies] : [];
        const noteTargets = [notes.agencia, notes.agencia_destino, notes.agenciaDestino, notes.servicio];
        return agencies.concat(noteTargets).map(agency => {
            if (agency && typeof agency === 'object') {
                return String(agency.agencia || agency.name || agency.nombre || agency.label || '');
            }
            return String(agency || '');
        }).filter(Boolean);
    }

    function canonicalAgency(value) {
        return upper(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '');
    }

    function isSummaIncident(agencies, notes) {
        const names = agencies.concat(Object.keys(notes.states || {}));
        return names.some(name => {
            const canonical = canonicalAgency(name);
            return canonical === 'SUMMA112' || canonical === 'SUMMA' || canonical.startsWith('SUMMA112');
        });
    }

    function incidentTime(row, notes) {
        const candidates = [row.time, row.fecha, row.hora_aviso, row.hora, notes.hora_aviso, notes.hora];
        for (const candidate of candidates) {
            const match = String(candidate || '').match(/(?:^|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
            if (match) return `${match[1].padStart(2, '0')}:${match[2]}:${match[3] || '00'}`;
        }
        return '--:--:--';
    }

    function incidentDateKey(row, notes) {
        const direct = String(row.dateKey || row.date_key || '').replace(/\D/g, '');
        if (direct.length >= 8) return direct.slice(0, 8);
        const candidates = [row.fecha, row.date, notes.fecha, row.id];
        for (const candidate of candidates) {
            const value = String(candidate || '');
            let match = value.match(/(20\d{2})[-/]?(\d{2})[-/]?(\d{2})/);
            if (match) return `${match[1]}${match[2]}${match[3]}`;
            match = value.match(/(\d{2})\/(\d{2})\/(20\d{2})/);
            if (match) return `${match[3]}${match[2]}${match[1]}`;
        }
        const now = new Date();
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(now).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
        return `${parts.year}${parts.month}${parts.day}`;
    }

    function incidentSequence(sourceId, fallback) {
        const match = String(sourceId || '').match(/-(\d+)$/);
        const parsed = match ? Number.parseInt(match[1], 10) : Number.NaN;
        const value = Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
        return Math.min(Math.max(value, 1), 9999);
    }

    function prepareIncidentNumbers(rows) {
        const prepared = rows.map((row, index) => {
            const dateKey = row.dateKey || incidentDateKey(row, {});
            const suppliedNumber = String(row.displayId || row.id || '').trim();
            const displayId = /^I\d{8}-\d{4}$/.test(suppliedNumber)
                ? suppliedNumber
                : '';
            return { ...row, dateKey, displayId, _sitremOrder: index };
        });

        const rowsByDate = new Map();
        prepared.forEach(row => {
            if (!rowsByDate.has(row.dateKey)) rowsByDate.set(row.dateKey, []);
            rowsByDate.get(row.dateKey).push(row);
        });
        rowsByDate.forEach((datedRows, dateKey) => {
            const used = new Set(datedRows.map(row => {
                const match = row.displayId.match(/-(\d{4})$/);
                return match ? Number.parseInt(match[1], 10) : 0;
            }).filter(Boolean));
            const missing = datedRows.filter(row => !row.displayId).sort((left, right) => {
                const leftSequence = incidentSequence(left.sourceId, Number.MAX_SAFE_INTEGER);
                const rightSequence = incidentSequence(right.sourceId, Number.MAX_SAFE_INTEGER);
                return leftSequence - rightSequence || left._sitremOrder - right._sitremOrder;
            });
            let sequence = 1;
            missing.forEach(row => {
                while (used.has(sequence) && sequence < 9999) sequence += 1;
                row.displayId = `I${dateKey}-${String(sequence).padStart(4, '0')}`;
                used.add(sequence);
                sequence += 1;
            });
        });
        return prepared.map(({ _sitremOrder, ...row }) => row);
    }

    function madridParts() {
        const now = new Date();
        const time = new Intl.DateTimeFormat('es-ES', {
            timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false
        }).format(now);
        const day = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit' }).format(now);
        const month = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', month: '2-digit' }).format(now);
        return { time, day, month };
    }

    function madridDateTime() {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        }).formatToParts(new Date()).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
        return {
            dateKey: `${parts.year}${parts.month}${parts.day}`,
            time: `${parts.hour}:${parts.minute}:${parts.second}`
        };
    }

    function updateClock() {
        const current = madridParts();
        const time = document.getElementById('sitrem-summa-current-time');
        const day = document.getElementById('sitrem-summa-day');
        const month = document.getElementById('sitrem-summa-month');
        if (time) time.textContent = current.time;
        if (day) day.textContent = current.day;
        if (month) month.textContent = current.month;
    }

    function renderOperator() {
        const session = state.session || {};
        const name = document.getElementById('sitrem-summa-operator-name');
        const tip = document.getElementById('sitrem-summa-operator-tip');
        const connection = document.getElementById('sitrem-summa-connection-time');
        const label = document.getElementById('sitrem-summa-session-label');
        if (name) name.textContent = session.name || 'LOCUTOR';
        if (tip) tip.textContent = session.tip || '----';
        if (connection) connection.textContent = session.connectedAt || '--:--';
        if (label) label.textContent = `${session.profile || 'LOCUTOR'} · TIP ${session.tip || '---'}`;
        updateClock();
    }

    function setScreen(authenticated, session) {
        const login = document.getElementById('sitrem-summa-login');
        const workspace = document.getElementById('sitrem-summa-workspace');
        if (!login || !workspace) return;
        state.authenticated = authenticated === true;
        state.session = state.authenticated ? (session || {}) : {};
        login.classList.toggle('hidden', state.authenticated);
        workspace.classList.toggle('hidden', !state.authenticated);
        if (state.authenticated) {
            renderOperator();
            void refreshGemycRadioState();
        } else {
            closeContacts();
            closeResourceCalls();
            setIncomingCallsPanel(false);
            state.contacts = [];
            state.contactsLoading = false;
            state.contactSavingSlot = null;
            state.resourceCallResources = [];
            state.resourceCallIdentities = [];
            state.resourceCallsLoading = false;
            state.resourceCallIdentity = '';
            state.resourceCallPlacing = null;
            state.incomingCalls.clear();
            state.incomingCallBusy = null;
            renderIncomingCalls();
            if (typeof window.stopIncomingCallTone === 'function') window.stopIncomingCallTone('intercom');
        }
    }

    function setContactsFeedback(message, type) {
        const feedback = document.getElementById('sitrem-contacts-feedback');
        if (!feedback) return;
        feedback.textContent = String(message || '');
        feedback.classList.toggle('success', type === 'success');
    }

    function contactAssignment(slotId) {
        return (Array.isArray(state.contacts) ? state.contacts : [])
            .find(item => String(item && item.id || '') === slotId) || null;
    }

    function renderContacts() {
        const body = document.getElementById('sitrem-contacts-list');
        if (!body) return;
        if (state.contactsLoading && !state.contacts.length) {
            body.innerHTML = '<tr><td colspan="3" class="sitrem-contacts-loading">Cargando contactos...</td></tr>';
            return;
        }

        const ownTip = tipOnly(state.session && state.session.tip);
        body.innerHTML = contactSlots.map(slot => {
            const assignment = contactAssignment(slot.id);
            const assignedTip = tipOnly(assignment && assignment.tip);
            const isOwn = assignment && typeof assignment.mine === 'boolean'
                ? assignment.mine
                : (assignedTip !== '' && assignedTip === ownTip);
            const occupied = assignedTip !== '';
            const isSaving = state.contactSavingSlot === slot.id;
            const disabled = Boolean(state.contactsLoading || state.contactSavingSlot || (occupied && !isOwn));
            const buttonLabel = isSaving ? 'Procesando...' : (isOwn ? 'Salir' : (occupied ? 'Ocupado' : 'Logarse'));
            const buttonIcon = isOwn ? 'fa-right-from-bracket' : 'fa-right-to-bracket';
            const statusClass = occupied ? `is-online${isOwn ? ' is-own' : ''}` : '';
            return `<tr class="${isOwn ? 'is-own' : ''}">
                <td>${escapeHtml(slot.label)}</td>
                <td><span class="sitrem-contact-status ${statusClass}">${occupied ? `TIP ${escapeHtml(assignedTip)}` : 'SIN ASIGNAR'}</span></td>
                <td><button type="button" class="sitrem-contact-action ${isOwn ? 'is-logout' : ''}" data-sitrem-contact-slot="${escapeHtml(slot.id)}" ${disabled ? 'disabled' : ''}><i class="fa-solid ${buttonIcon}"></i>${buttonLabel}</button></td>
            </tr>`;
        }).join('');
    }

    async function loadContacts(showError) {
        if (!state.authenticated || state.contactsLoading) return;
        state.contactsLoading = true;
        renderContacts();
        const result = await post('sitremSummaContacts');
        state.contactsLoading = false;
        if (result && result.ok && Array.isArray(result.contacts)) {
            state.contacts = result.contacts;
            setContactsFeedback('');
        } else if (showError !== false) {
            setContactsFeedback((result && result.message) || 'No se pudo cargar la lista de contactos.');
        }
        renderContacts();
    }

    function openContacts() {
        if (!state.authenticated) return;
        closeResourceCalls();
        const modal = document.getElementById('sitrem-contacts-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        setContactsFeedback('');
        renderContacts();
        void loadContacts(true);
    }

    function closeContacts() {
        const modal = document.getElementById('sitrem-contacts-modal');
        if (modal) modal.classList.add('hidden');
    }

    async function toggleContactSlot(slotId) {
        if (!state.authenticated || state.contactSavingSlot) return;
        const slot = contactSlots.find(item => item.id === slotId);
        if (!slot) return;
        const assignment = contactAssignment(slotId);
        const ownTip = tipOnly(state.session && state.session.tip);
        const assignedTip = tipOnly(assignment && assignment.tip);
        const isOwn = assignment && typeof assignment.mine === 'boolean'
            ? assignment.mine
            : (assignedTip !== '' && assignedTip === ownTip);
        if (assignedTip && !isOwn) return;

        state.contactSavingSlot = slotId;
        setContactsFeedback('');
        renderContacts();
        const result = await post('sitremSummaSetContact', {
            slotId,
            logout: isOwn
        });
        state.contactSavingSlot = null;
        if (result && result.ok) {
            if (Array.isArray(result.contacts)) state.contacts = result.contacts;
            setContactsFeedback(
                result.message || (isOwn ? `Has salido de ${slot.label}.` : `TIP ${ownTip} conectado en ${slot.label}.`),
                'success'
            );
        } else {
            setContactsFeedback((result && result.message) || 'No se pudo actualizar la posicion.');
        }
        renderContacts();
    }

    function setResourceCallsFeedback(message, type) {
        const feedback = document.getElementById('sitrem-resource-calls-feedback');
        if (!feedback) return;
        feedback.textContent = String(message || '');
        feedback.classList.toggle('success', type === 'success');
    }

    function renderResourceCallIdentities() {
        const select = document.getElementById('sitrem-resource-call-identity');
        if (!select) return;
        const identities = Array.isArray(state.resourceCallIdentities) ? state.resourceCallIdentities : [];
        if (!identities.some(identity => String(identity && identity.id || '') === state.resourceCallIdentity)) {
            state.resourceCallIdentity = identities.length ? String(identities[0].id || '') : '';
        }
        select.innerHTML = identities.length
            ? identities.map(identity => `<option value="${escapeHtml(identity.id)}" ${String(identity.id) === state.resourceCallIdentity ? 'selected' : ''}>${escapeHtml(identity.label)}</option>`).join('')
            : '<option value="">SIN PUESTOS DISPONIBLES</option>';
        select.disabled = state.resourceCallsLoading || Boolean(state.resourceCallPlacing) || identities.length === 0;
    }

    function renderResourceCalls() {
        const body = document.getElementById('sitrem-resource-calls-list');
        if (!body) return;
        renderResourceCallIdentities();
        if (state.resourceCallsLoading && !state.resourceCallResources.length) {
            body.innerHTML = '<tr><td colspan="4" class="sitrem-contacts-loading">Cargando recursos operativos...</td></tr>';
            return;
        }
        const resources = Array.isArray(state.resourceCallResources) ? state.resourceCallResources : [];
        if (!resources.length) {
            body.innerHTML = '<tr><td colspan="4" class="sitrem-contacts-loading">No hay recursos operativos conectados.</td></tr>';
            return;
        }
        const canCall = Boolean(state.resourceCallIdentity) && !state.resourceCallPlacing;
        body.innerHTML = resources.map(resource => {
            const callsign = String(resource && resource.callsign || '');
            const placing = state.resourceCallPlacing === callsign;
            const componentCount = Math.max(0, Number(resource && resource.componentCount) || 0);
            return `<tr>
                <td title="${escapeHtml(resource.resourceType || '')}">${escapeHtml(callsign)}</td>
                <td><span class="sitrem-resource-call-status">${escapeHtml(resource.status || 'GUARDIA')}</span></td>
                <td>${componentCount}</td>
                <td><button type="button" class="sitrem-resource-call-action" data-sitrem-resource-call="${escapeHtml(callsign)}" ${canCall && !placing ? '' : 'disabled'}><i class="fa-solid fa-phone"></i>${placing ? 'Llamando...' : 'Llamar'}</button></td>
            </tr>`;
        }).join('');
    }

    async function loadResourceCalls(showError) {
        if (!state.authenticated || state.resourceCallsLoading || state.resourceCallPlacing) return;
        state.resourceCallsLoading = true;
        renderResourceCalls();
        const result = await post('sitremSummaResourceCallDirectory');
        state.resourceCallsLoading = false;
        if (result && result.ok) {
            state.resourceCallResources = Array.isArray(result.resources) ? result.resources : [];
            state.resourceCallIdentities = Array.isArray(result.identities) ? result.identities : [];
            setResourceCallsFeedback('');
        } else if (showError !== false) {
            setResourceCallsFeedback((result && result.message) || 'No se pudo cargar el directorio de recursos.');
        }
        renderResourceCalls();
    }

    function openResourceCalls() {
        if (!state.authenticated) return;
        closeContacts();
        const modal = document.getElementById('sitrem-resource-calls-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        setResourceCallsFeedback('');
        renderResourceCalls();
        void loadResourceCalls(true);
    }

    function closeResourceCalls() {
        const modal = document.getElementById('sitrem-resource-calls-modal');
        if (modal) modal.classList.add('hidden');
    }

    function renderIncomingCalls() {
        const toggle = document.getElementById('sitrem-incoming-calls-toggle');
        const badge = document.getElementById('sitrem-incoming-calls-badge');
        const list = document.getElementById('sitrem-incoming-calls-list');
        const calls = Array.from(state.incomingCalls.values());
        const count = calls.length;

        if (toggle) {
            toggle.classList.toggle('has-incoming-call', count > 0);
            toggle.setAttribute('aria-label', count > 0 ? `Llamadas entrantes (${count})` : 'Llamadas entrantes');
        }
        if (badge) {
            badge.textContent = String(count);
            badge.classList.toggle('hidden', count === 0);
        }
        if (!list) return;
        if (!count) {
            list.innerHTML = '<p class="sitrem-incoming-calls-empty">No hay llamadas entrantes.</p>';
            return;
        }
        list.innerHTML = calls.map(call => {
            const callId = String(call.callId || '');
            const busy = state.incomingCallBusy === callId;
            return `<article class="sitrem-incoming-call-row" data-sitrem-incoming-call="${escapeHtml(callId)}">
                <div class="sitrem-incoming-call-copy">
                    <strong><i class="fa-solid fa-phone-volume"></i> ${escapeHtml(call.origin || 'RECURSO SANITARIO')}</strong>
                    <small>Para ${escapeHtml(call.destination || 'CENTRO COORDINADOR')}</small>
                    <time>${escapeHtml(call.receivedAt || '')}</time>
                </div>
                <div class="sitrem-incoming-call-actions">
                    <button type="button" class="sitrem-incoming-call-answer" data-sitrem-incoming-action="answer" title="Contestar" ${busy ? 'disabled' : ''}><i class="fa-solid fa-phone"></i></button>
                    <button type="button" class="sitrem-incoming-call-reject" data-sitrem-incoming-action="reject" title="Rechazar" ${busy ? 'disabled' : ''}><i class="fa-solid fa-phone-slash"></i></button>
                </div>
            </article>`;
        }).join('');
    }

    function setIncomingCallsPanel(open) {
        const panel = document.getElementById('sitrem-incoming-calls-panel');
        const toggle = document.getElementById('sitrem-incoming-calls-toggle');
        if (panel) panel.classList.toggle('hidden', open !== true);
        if (toggle) toggle.setAttribute('aria-expanded', open === true ? 'true' : 'false');
    }

    function removeIncomingCall(callId) {
        const key = String(callId || '');
        if (!key) return false;
        const removed = state.incomingCalls.delete(key);
        if (state.incomingCallBusy === key) state.incomingCallBusy = null;
        renderIncomingCalls();
        if (!state.incomingCalls.size && typeof window.stopIncomingCallTone === 'function') {
            window.stopIncomingCallTone('intercom');
        }
        return removed;
    }

    async function actOnIncomingCall(callId, action) {
        const key = String(callId || '');
        if (!key || !state.incomingCalls.has(key) || state.incomingCallBusy) return;
        state.incomingCallBusy = key;
        renderIncomingCalls();
        window.intercomCallId = key;
        window.intercomMode = 'sige';
        if (typeof window.stopIncomingCallTone === 'function') window.stopIncomingCallTone('intercom');

        if (action === 'answer') {
            try {
                await fetch(`https://${resourceName}/contestarIntercom`, {
                    method: 'POST',
                    body: JSON.stringify({ callId: key, mode: 'sige' })
                });
            } catch (_) {
                state.incomingCallBusy = null;
                renderIncomingCalls();
            }
            return;
        }

        try {
            await fetch(`https://${resourceName}/colgarIntercom`, {
                method: 'POST',
                body: JSON.stringify({ callId: key, mode: 'sige' })
            });
        } finally {
            removeIncomingCall(key);
        }
    }

    window.sitremSummaReceiveIncomingCall = function (payload) {
        payload = payload && typeof payload === 'object' ? payload : {};
        const callId = String(payload.callId || '');
        if (!callId || payload.sitremContact !== true) return false;
        const genericIncoming = document.getElementById('intercom-incoming-call');
        if (genericIncoming) genericIncoming.classList.add('hidden');
        setIncomingCallsPanel(false);
        state.incomingCalls.set(callId, {
            callId,
            origin: String(payload.origen || 'RECURSO SANITARIO'),
            destination: String(payload.destino || 'CENTRO COORDINADOR'),
            receivedAt: madridDateTime().time
        });
        renderIncomingCalls();
        if (typeof window.playIncomingCallTone === 'function') window.playIncomingCallTone('intercom');
        return true;
    };

    window.sitremSummaRemoveIncomingCall = function (callId) {
        return removeIncomingCall(callId);
    };

    async function callResource(callsign) {
        callsign = String(callsign || '');
        if (!state.authenticated || !callsign || state.resourceCallPlacing || !state.resourceCallIdentity) return;
        state.resourceCallPlacing = callsign;
        setResourceCallsFeedback('');
        renderResourceCalls();
        if (typeof window.startCallingTone === 'function') window.startCallingTone();
        const result = await post('sitremSummaCallResource', {
            callsign,
            identity: state.resourceCallIdentity
        });
        if (!result || !result.ok) {
            state.resourceCallPlacing = null;
            if (typeof window.stopCallingTone === 'function') window.stopCallingTone();
            setResourceCallsFeedback((result && result.message) || 'No se pudo iniciar la llamada al recurso.');
            renderResourceCalls();
            return;
        }
        setResourceCallsFeedback(`Llamando a ${result.callsign || callsign} como ${result.callerName || ''}.`, 'success');
        if (typeof window.recursosLateralShowOutgoingPhone === 'function') {
            window.recursosLateralShowOutgoingPhone({
                callId: result.callId,
                peerName: result.callsign || callsign,
                callerName: result.callerName || ''
            });
        }
        window.setTimeout(closeResourceCalls, 250);
    }

    function normalizeLocalIncident(row) {
        const notes = parseObject(row.notas || row.seguimiento);
        const sourceId = String(row.sourceId || row.id || '');
        const agencies = parseAgencies(row, notes);
        const resourceProposals = mergeResourceProposals(sourceId, notes.sitrem_resource_proposals);
        const assignedResources = sitremAssignmentsFromNotes(notes);
        const hasActiveProposal = resourceProposals.some(proposal => !proposal.cancelled);
        let sitremStatus = upper(notes.sitrem_status || notes.sitrem_estado || 'PENDIENTE');
        const closed = ['CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(sitremStatus);
        if (!closed && assignedResources.length) {
            sitremStatus = allAssignedResourcesFinalized(assignedResources) ? 'FINALIZADO' : 'ACTIVO';
        }
        else if (!closed && hasActiveProposal) sitremStatus = 'EN TIEMPO DE ACTIVACIÓN';
        else if (closed && !['FINALIZADO', 'CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(sitremStatus)) sitremStatus = 'CERRADO';
        const operatorClassification = upper(row.tipo || 'NO TIPIFICADO');
        const medicalClassification = upper(notes.sitrem_medical_classification || notes.clasificacion_inicial_medico || '');
        const proposedPriority = resourceProposals.find(proposal => !proposal.cancelled)?.priority || '';
        const medicalPriority = String(notes.sitrem_medical_priority || proposedPriority || '');
        const incidentAgency = upper(notes.origen || '') === 'SITREM SUMMA' ? 'INCIDENTE 061' : 'INCIDENTE 112';
        const storedAddress = upper(row.ubicacion || '');
        const parsedLocation = parseIncidentAddress(storedAddress, notes.municipio || '');
        const streetType = upper(notes.sitrem_street_type || parsedLocation.type);
        const streetName = upper(notes.sitrem_street_name || parsedLocation.name);
        const numberType = upper(notes.sitrem_number_type || parsedLocation.numberType || 'NUM.');
        const streetNumber = upper(notes.sitrem_street_number || parsedLocation.number);
        const block = upper(notes.sitrem_block || '');
        const stair = upper(notes.sitrem_stair || '');
        const floor = upper(notes.sitrem_floor || '');
        const door = upper(notes.sitrem_door || '');
        return {
            sourceId,
            displayId: String(notes.sitrem_number || ''),
            dateKey: incidentDateKey(row, notes),
            time: incidentTime(row, notes),
            phone: String(notes.telefono || row.telefono_alertante || ''),
            caller: String(notes.nombre || row.nombre_alertante || ''),
            observations: String(notes.sitrem_observations || ''),
            locationObservations: String(notes.sitrem_location_observations || notes.observaciones_ubicacion || ''),
            priority: medicalPriority || String(row.prioridad || notes.prioridad || ''),
            operatorClassification,
            medicalClassification,
            medicalPriority,
            medicalResolution: String(notes.sitrem_medical_resolution || notes.descripcion || notes.comentarios_op || notes.observaciones || ''),
            medicalCause: upper(notes.sitrem_cause || ''),
            resourceProposals,
            assignedResources,
            incidentNotes: normalizeIncidentNotes(notes.sitrem_incident_notes),
            incidentPatients: normalizeIncidentPatients(notes.sitrem_patients),
            classification: medicalClassification || operatorClassification,
            municipality: String(notes.municipio || ''),
            placeType: upper(notes.sitrem_place_type || notes.tipo_lugar || ''),
            district: upper(notes.sitrem_district || notes.distrito || ''),
            suh: upper(notes.sitrem_suh || ''),
            sue: upper(notes.sitrem_sue || ''),
            suhFinal: upper(notes.sitrem_suh_final || ''),
            streetType,
            streetName,
            numberType,
            streetNumber,
            block,
            stair,
            floor,
            door,
            address: formatIncidentAddress(streetType, streetName, numberType, streetNumber, block, stair, floor, door) || storedAddress,
            operator: tipOnly(notes.sitrem_operator_tip || '')
                || (upper(notes.origen || '') === 'SITREM SUMMA' ? tipOnly(row.operador || '') : 'APP CIVIL'),
            medicalIncident: tipOnly(notes.sitrem_medical_initial_tip || notes.medico_incidente || notes.medicoIncidente || ''),
            medicalInitial: tipOnly(notes.sitrem_medical_initial_tip || notes.medico_incidente || notes.medicoIncidente || ''),
            medicalValidator: tipOnly(notes.sitrem_medical_validator_tip || notes.sitrem_medical_initial_tip || notes.medico_incidente || notes.medicoIncidente || ''),
            incidentAgency,
            agencies,
            status: sitremStatus,
            sitremStatus,
            closedAt: String(notes.sitrem_closed_at || notes.fecha_cierre_sitrem || ''),
            closedAtEpoch: Number(notes.sitrem_closed_at_epoch || notes.fecha_cierre_sitrem_epoch || 0),
            closedBy: tipOnly(notes.sitrem_closed_by || notes.cerrado_por_sitrem || ''),
            relevant: isSummaIncident(agencies, notes),
            closed,
            pending: !assignedResources.length && !hasActiveProposal
                && !['ASIGNADO', 'ABIERTO', 'EN CURSO', 'ACTIVO', 'FINALIZADO'].includes(sitremStatus)
        };
    }

    function normalizeServerIncident(row) {
        const sourceId = String(row.sourceId || row.source_id || row.id || '');
        const status = upper(row.status || 'ACTIVO');
        const resourceProposals = mergeResourceProposals(sourceId, row.resourceProposals || row.resource_proposals);
        const assignedResources = normalizeAssignedResources(row.assignedResources || row.assigned_resources);
        const hasActiveProposal = resourceProposals.some(proposal => !proposal.cancelled);
        let sitremStatus = upper(row.sitremStatus || row.sitrem_status || (row.pending === false ? 'ABIERTO' : 'PENDIENTE'));
        const closed = row.closed === true
            || ['CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(status)
            || (row.closed !== false && ['CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(sitremStatus));
        if (!closed && assignedResources.length) {
            sitremStatus = allAssignedResourcesFinalized(assignedResources) ? 'FINALIZADO' : 'ACTIVO';
        }
        else if (!closed && hasActiveProposal) sitremStatus = 'EN TIEMPO DE ACTIVACIÓN';
        else if (closed && !['FINALIZADO', 'CERRADO', 'RESUELTO', 'ARCHIVADO'].includes(sitremStatus)) sitremStatus = 'CERRADO';
        const operatorClassification = upper(row.operatorClassification || row.operator_classification || row.classification || 'NO TIPIFICADO');
        const medicalClassification = upper(row.medicalClassification || row.medical_classification || '');
        const proposedPriority = resourceProposals.find(proposal => !proposal.cancelled)?.priority || '';
        const medicalPriority = String(row.medicalPriority || row.medical_priority || proposedPriority || '');
        const storedAddress = upper(row.address || '');
        const parsedLocation = parseIncidentAddress(storedAddress, row.municipality || '');
        const streetType = upper(row.streetType || row.street_type || parsedLocation.type);
        const streetName = upper(row.streetName || row.street_name || parsedLocation.name);
        const numberType = upper(row.numberType || row.number_type || parsedLocation.numberType || 'NUM.');
        const streetNumber = upper(row.streetNumber || row.street_number || parsedLocation.number);
        const block = upper(row.block || '');
        const stair = upper(row.stair || '');
        const floor = upper(row.floor || '');
        const door = upper(row.door || '');
        return {
            ...row,
            sourceId,
            displayId: String(row.displayId || row.display_id || row.id || ''),
            dateKey: incidentDateKey(row, {}),
            time: incidentTime(row, {}),
            observations: String(row.observations || ''),
            locationObservations: String(row.locationObservations || row.location_observations || ''),
            operatorClassification,
            medicalClassification,
            medicalPriority,
            medicalResolution: String(row.medicalResolution || row.medical_resolution || ''),
            medicalCause: upper(row.medicalCause || row.medical_cause || ''),
            resourceProposals,
            assignedResources,
            incidentNotes: normalizeIncidentNotes(row.incidentNotes || row.incident_notes),
            incidentPatients: normalizeIncidentPatients(row.incidentPatients || row.incident_patients),
            classification: medicalClassification || operatorClassification,
            priority: medicalPriority || String(row.priority || ''),
            streetType,
            streetName,
            numberType,
            streetNumber,
            block,
            stair,
            floor,
            door,
            address: formatIncidentAddress(streetType, streetName, numberType, streetNumber, block, stair, floor, door) || storedAddress,
            placeType: upper(row.placeType || row.place_type || ''),
            district: upper(row.district || ''),
            suh: upper(row.suh || ''),
            sue: upper(row.sue || ''),
            suhFinal: upper(row.suhFinal || row.suh_final || ''),
            operator: tipOnly(row.operator || '')
                || (upper(row.incidentAgency || row.incident_agency || 'INCIDENTE 112').includes('112') ? 'APP CIVIL' : ''),
            medicalIncident: tipOnly(row.medicalIncident || row.medical_incident || row.medicalInitial || row.medical_initial || ''),
            medicalInitial: tipOnly(row.medicalInitial || row.medical_initial || row.medicalIncident || row.medical_incident || ''),
            medicalValidator: tipOnly(row.medicalValidator || row.medical_validator || row.medicalInitial || row.medical_initial || row.medicalIncident || row.medical_incident || ''),
            incidentAgency: upper(row.incidentAgency || row.incident_agency || 'INCIDENTE 112'),
            status,
            closedAt: String(row.closedAt || row.closed_at || ''),
            closedAtEpoch: Number(row.closedAtEpoch || row.closed_at_epoch || 0),
            closedBy: tipOnly(row.closedBy || row.closed_by || ''),
            relevant: row.relevant !== false,
            closed,
            pending: row.pending === true && !hasActiveProposal && !assignedResources.length
                && sitremStatus !== 'FINALIZADO',
            sitremStatus
        };
    }

    function loadSyncedIncidents() {
        const combined = [];
        if (Array.isArray(window.registro112Local)) combined.push(...window.registro112Local);
        if (Array.isArray(window.avisosTASLocal)) combined.push(...window.avisosTASLocal);
        const unique = new Map();
        combined.forEach(row => unique.set(String(row.id || ''), row));
        let rows = Array.from(unique.values())
            .map(normalizeLocalIncident)
            .filter(row => row.relevant && !row.closed);
        if (state.pendingManualRow && !rows.some(row => row.sourceId === state.pendingManualRow.sourceId)) {
            rows.unshift(state.pendingManualRow);
        }
        state.rows = prepareIncidentNumbers(rows);
        if (state.activePresenceId) {
            const activeRow = state.rows.find(row => row.sourceId === state.activePresenceId);
            if (activeRow) activeRow.sitremStatus = 'EN TIEMPO DE ACTIVACIÓN';
        }
        renderIncidents();
        void loadDispatchResources();
        const lastUpdate = document.getElementById('sitrem-summa-last-update');
        if (lastUpdate) lastUpdate.textContent = `Sincronizado ${madridParts().time}`;
    }

    function syncedIncidentRows() {
        const combined = [];
        if (Array.isArray(window.registro112Local)) combined.push(...window.registro112Local);
        if (Array.isArray(window.avisosTASLocal)) combined.push(...window.avisosTASLocal);

        const unique = new Map();
        combined.forEach(raw => {
            const incident = normalizeLocalIncident(raw || {});
            if (incident.sourceId && incident.relevant && !incident.closed) {
                unique.set(incident.sourceId, incident);
            }
        });
        return Array.from(unique.values());
    }

    function mergeIncomingIncident(rawIncident) {
        const incident = normalizeLocalIncident(rawIncident || {});
        if (!incident.sourceId || !incident.relevant) return false;

        if (incident.closed) {
            state.rows = state.rows.filter(row => row.sourceId !== incident.sourceId);
            state.closedRows = [
                incident,
                ...state.closedRows.filter(row => row.sourceId !== incident.sourceId)
            ];
            if (state.selectedCallId === incident.sourceId && state.readOnly) {
                showCallDetail(incident, { readOnly: true });
            } else if (state.selectedCallId === incident.sourceId) {
                showIncidentList();
            }
            renderIncidents();
            renderClosedIncidents();
            renderDispatch();
            return true;
        }

        state.rows = prepareIncidentNumbers([
            incident,
            ...state.rows.filter(row => row.sourceId !== incident.sourceId)
        ]);
        renderIncidents();
        renderDispatch();
        return true;
    }

    function isActivationStatus(value) {
        return upper(value) === 'EN TIEMPO DE ACTIVACIÓN';
    }

    function statusClass(value) {
        return isActivationStatus(value) ? 'sitrem-state-activation' : 'sitrem-state-pending';
    }

    function compareIncidentNumbersDescending(left, right) {
        return String(right.displayId || '').localeCompare(String(left.displayId || ''), 'es', {
            numeric: true,
            sensitivity: 'base'
        });
    }

    function incidentMatchesSearch(row, query) {
        const normalizedQuery = autocompleteSearchKey(query).trim();
        if (!normalizedQuery) return true;
        const searchable = [
            row.displayId, row.date, row.time, row.phone, row.caller, row.observations,
            row.priority, row.classification, row.municipality, incidentFullAddress(row),
            row.operator, row.medicalIncident, row.sitremStatus, row.closedBy, row.closedAt
        ].map(value => String(value || '')).join(' ');
        return autocompleteSearchKey(searchable).includes(normalizedQuery);
    }

    function isFinalizedIncident(row) {
        return upper(row && row.sitremStatus) === 'FINALIZADO';
    }

    function pendingDispatchIncident(incidentId = state.selectedDispatchCallId) {
        const wanted = String(incidentId || '');
        if (!wanted) return null;
        return state.rows.find(row => row.sourceId === wanted && !row.closed && !isFinalizedIncident(row)) || null;
    }

    function incidentTableMarkup(rows, emptyMessage) {
        if (!rows.length) {
            return `<tr class="sitrem-empty-row"><td colspan="12">${escapeHtml(emptyMessage)}</td></tr>`;
        }
        return rows.map((row, index) => `<tr data-incident-id="${escapeHtml(row.sourceId)}">
            <td class="sitrem-row-arrow">${index === 0 ? '&#9654;' : ''}</td>
            <td>${escapeHtml(row.displayId)}</td>
            <td>${escapeHtml(row.time || '--:--:--')}</td>
            <td title="${escapeHtml(row.caller)}">${escapeHtml(row.phone || '')}</td>
            <td title="${escapeHtml(row.observations)}">${escapeHtml(row.observations || '')}</td>
            <td class="sitrem-priority sitrem-priority-${escapeHtml(row.priority || '0')}">${escapeHtml(row.priority || '')}</td>
            <td title="${escapeHtml(row.classification)}">${escapeHtml(row.classification)}</td>
            <td>${escapeHtml(row.municipality)}</td>
            <td title="${escapeHtml(incidentFullAddress(row))}">${escapeHtml(incidentFullAddress(row))}</td>
            <td title="${escapeHtml(row.operator)}">${escapeHtml(row.operator)}</td>
            <td title="${escapeHtml(row.medicalIncident)}">${escapeHtml(row.medicalIncident)}</td>
            <td class="${statusClass(row.sitremStatus)}">${escapeHtml(row.sitremStatus || 'ABIERTO')}</td>
        </tr>`).join('');
    }

    function renderIncidents() {
        const body = document.getElementById('sitrem-summa-incidents-body');
        const total = document.getElementById('sitrem-summa-incident-count');
        const finalizedBody = document.getElementById('sitrem-summa-finalized-body');
        const finalizedCount = document.getElementById('sitrem-summa-finalized-count');
        const unassignedCount = document.getElementById('sitrem-summa-unassigned-count');
        const unassignedBody = document.getElementById('sitrem-summa-unassigned-body');
        if (!body || !total || !finalizedBody || !finalizedCount || !unassignedCount || !unassignedBody) return;

        const search = document.getElementById('sitrem-incident-search');
        const visibleRows = state.rows.filter(row => incidentMatchesSearch(row, search ? search.value : ''));
        const pendingRows = visibleRows.filter(row => row.pending === true && !isFinalizedIncident(row));
        const openRows = visibleRows
            .filter(row => row.pending !== true && !isFinalizedIncident(row))
            .sort(compareIncidentNumbersDescending);
        const finalizedRows = visibleRows
            .filter(isFinalizedIncident)
            .sort(compareIncidentNumbersDescending);
        total.textContent = String(openRows.length);
        finalizedCount.textContent = String(finalizedRows.length);
        unassignedCount.textContent = String(pendingRows.length);
        unassignedBody.innerHTML = pendingRows.length
            ? pendingRows.map((row, index) => {
                return `<tr data-incident-id="${escapeHtml(row.sourceId)}">
                    <td class="sitrem-row-arrow">${index === 0 ? '&#9654;' : ''}</td>
                    <td>${escapeHtml(row.displayId)}</td>
                    <td>${escapeHtml(row.time || '--:--:--')}</td>
                    <td title="${escapeHtml(row.caller)}">${escapeHtml(row.phone || '')}</td>
                    <td title="${escapeHtml(row.classification)}">${escapeHtml(row.classification)}</td>
                    <td title="${escapeHtml(row.municipality)}">${escapeHtml(row.municipality)}</td>
                    <td title="${escapeHtml(incidentFullAddress(row))}">${escapeHtml(incidentFullAddress(row))}</td>
                    <td title="${escapeHtml(row.operator)}">${escapeHtml(row.operator)}</td>
                    <td class="${statusClass(row.sitremStatus)}">${escapeHtml(row.sitremStatus || 'PENDIENTE')}</td>
                </tr>`;
            }).join('')
            : '<tr class="sitrem-empty-row"><td colspan="9">Sin llamadas pendientes.</td></tr>';

        body.innerHTML = incidentTableMarkup(openRows, 'No hay incidentes abiertos.');
        finalizedBody.innerHTML = incidentTableMarkup(finalizedRows, 'No hay incidentes finalizados.');
    }

    function parseIncidentAddress(address, municipality) {
        let value = upper(address)
            .replace(/\[\s*ACCESO\s*:[^\]]*\]/g, '')
            .replace(/\s*\|\s*ACCESO\s*:.*$/g, '')
            .trim();
        const town = upper(municipality);
        if (town && value.endsWith(`, ${town}`)) value = value.slice(0, -(town.length + 2)).trim();

        const streetTypes = [
            ['AVENIDA', /^(?:AVDA\.?|AVENIDA)\s+/],
            ['ACCESO', /^ACCESO\s+/],
            ['CALLE', /^(?:C\/?|CALLE)\s+/],
            ['CAÑADA', /^(?:CAÑADA|CANADA)\s+/],
            ['PASEO', /^(?:Pº\.?|PASEO)\s+/],
            ['PLAZA', /^(?:PZA\.?|PLAZA)\s+/],
            ['CARRETERA', /^(?:CTRA\.?|CARRETERA)\s+/],
            ['CAMINO', /^CAMINO\s+/],
            ['RONDA', /^RONDA\s+/],
            ['TERMINAL', /^TERMINAL\s+/],
            ['GLORIETA', /^(?:GTA\.?|GLORIETA)\s+/],
            ['TRAVESIA', /^(?:TRVA\.?|TRAVESIA|TRAVESÍA)\s+/]
        ];
        let type = '';
        for (const entry of streetTypes) {
            if (entry[1].test(value)) {
                type = entry[0];
                value = value.replace(entry[1], '').trim();
                break;
            }
        }
        if (!type && value) {
            for (const entry of streetTypes) {
                const paddedValue = `${value} `;
                if (entry[1].test(paddedValue) && !paddedValue.replace(entry[1], '').trim()) {
                    type = entry[0];
                    value = '';
                    break;
                }
            }
        }
        let numberType = '';
        let number = '';
        const numberMatch = value.match(/[\s,]+(?:(KM)\.?|N(?:[º°]|UM(?:ERO)?)?\.?|NUM\.?)?\s*(\d+[A-Z\-/]*)\s*$/i);
        if (numberMatch) {
            numberType = numberMatch[1] ? 'KM' : 'NUM.';
            number = upper(numberMatch[2]);
            value = value.slice(0, numberMatch.index).trim();
        }
        return { type, name: value, numberType, number, municipality: town };
    }

    function formatIncidentAddress(streetType, streetName, numberType, streetNumber, block, stair, floor, door) {
        const type = upper(streetType).trim();
        const name = upper(streetName).trim();
        const number = upper(streetNumber).trim();
        const parts = [type, name].filter(Boolean);
        if (number) parts.push(upper(numberType).trim() || 'NUM.', number);
        const details = [
            ['BLQ.', block],
            ['ESC.', stair],
            ['PISO', floor],
            ['PUERTA', door]
        ];
        details.forEach(([label, value]) => {
            const normalized = upper(value).trim();
            if (normalized) parts.push(label, normalized);
        });
        return parts.join(' ').trim();
    }

    function incidentFullAddress(row) {
        if (!row) return '';
        const parsed = parseIncidentAddress(row.address, row.municipality);
        return formatIncidentAddress(
            row.streetType || parsed.type,
            row.streetName || parsed.name,
            row.numberType || parsed.numberType,
            row.streetNumber || parsed.number,
            row.block,
            row.stair,
            row.floor,
            row.door
        ) || upper(row.address || '');
    }

    function callEditorHasFocus() {
        const callView = document.getElementById('sitrem-summa-call-view');
        const active = document.activeElement;
        return Boolean(callView
            && !callView.classList.contains('hidden')
            && active
            && callView.contains(active)
            && active.matches('input:not([readonly]), textarea:not([readonly]), select:not([disabled])'));
    }

    function setFieldValue(id, value, force = false) {
        const field = document.getElementById(id);
        if (!field) return;
        const editable = field.matches('input:not([readonly]), textarea:not([readonly]), select:not([disabled])');
        if (!force && editable && document.activeElement === field) return;
        field.value = value == null ? '' : String(value);
    }

    function uppercaseFieldPreservingCaret(field) {
        if (!field) return;
        const start = field.selectionStart;
        const end = field.selectionEnd;
        const normalized = field.value.toLocaleUpperCase('es-ES');
        if (normalized === field.value) return;
        field.value = normalized;
        if (typeof field.setSelectionRange === 'function' && start != null && end != null) {
            field.setSelectionRange(start, end);
        }
    }

    function setCallStatus(value) {
        const field = document.getElementById('sitrem-call-status');
        if (!field) return;
        field.value = value || 'PENDIENTE';
        field.classList.remove('sitrem-state-activation', 'sitrem-state-pending');
        field.classList.add(statusClass(value));
    }

    function setMedicalPriority(value) {
        const priority = document.getElementById('sitrem-medical-priority');
        if (!priority) return;
        const normalized = ['0', '1', '2', '3'].includes(String(value)) ? String(value) : '2';
        priority.value = normalized;
        priority.classList.remove('priority-0', 'priority-1', 'priority-2', 'priority-3');
        priority.classList.add(`priority-${normalized}`);
    }

    function switchClassificationTab(tabName) {
        const available = ['operator', 'initial-medical', 'final-medical'];
        const selected = available.includes(tabName) ? tabName : 'operator';
        state.classificationTab = selected;
        document.querySelectorAll('[data-sitrem-classification-tab]').forEach(button => {
            button.classList.toggle('active', button.dataset.sitremClassificationTab === selected);
        });
        document.querySelectorAll('.sitrem-classification-panel').forEach(panel => panel.classList.add('hidden'));
        const panel = document.getElementById(`sitrem-classification-${selected}`);
        if (panel) panel.classList.remove('hidden');
        if (selected === 'operator') renderIncidentNotes();
        if (selected === 'final-medical') renderResourceProposals();
    }

    function selectedRow() {
        return state.rows.find(row => row.sourceId === state.selectedCallId)
            || state.closedRows.find(row => row.sourceId === state.selectedCallId)
            || null;
    }

    function compactDispatchCallsign(value) {
        return upper(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '');
    }

    function isDeployableDispatchResource(value) {
        return compactDispatchCallsign(value) !== 'CENTROCOORDINADOR';
    }

    function classifyDispatchResource(callsign) {
        const compact = compactDispatchCallsign(callsign);
        if (compact.startsWith('ALFALIMA') || compact.startsWith('PSICO01') || compact.startsWith('ECO') || compact.startsWith('JOTA') || compact.startsWith('JEFE') || compact.startsWith('NEONATOS') || compact.startsWith('TRANSPLANTES')) return 'SERVICIO ESPECIAL';
        if (compact === 'SUMMA01' || compact === 'SUMMA02') return 'HELICOPTERO';
        if (compact.startsWith('UVI')) return 'UVI';
        if (compact.startsWith('VIR')) return 'VIR';
        if (compact.startsWith('UAD')) return 'UAD MEDICA';
        if (compact.startsWith('ENF')) return 'UAD ENFERMERIA';
        if (compact.startsWith('ALFA')) return 'SVB';
        return '';
    }

    function resourcesFromUnitChannels(channels) {
        const categories = channels && Array.isArray(channels.ambulance) ? channels.ambulance : [];
        const previous = new Map(state.dispatchResources.map(resource => [compactDispatchCallsign(resource.callsign), resource]));
        const seen = new Set();
        const resources = [];

        categories.forEach(category => {
            const categoryName = String(category && category.cat || 'SUMMA 112');
            const callsigns = category && Array.isArray(category.list) ? category.list : [];
            callsigns.forEach(value => {
                const callsign = String(value || '').trim();
                const compact = compactDispatchCallsign(callsign);
                const resourceType = classifyDispatchResource(callsign);
                if (!compact || !isDeployableDispatchResource(callsign) || !resourceType || seen.has(compact)
                    || compact.startsWith('ESPERANDO') || compact.startsWith('SCU')
                    || compact.startsWith('CENTRAL') || compact.startsWith('ALFA8')) return;

                const current = previous.get(compact) || {};
                seen.add(compact);
                resources.push({
                    callsign,
                    resourceType,
                    category: categoryName,
                    componentCount: Number(current.componentCount || 0),
                    onGuardia: current.onGuardia === true,
                    guardStatus: upper(current.guardStatus || (current.onGuardia === true ? 'GUARDIA' : 'NO GUARDIA')),
                    currentIncidentId: String(current.currentIncidentId || ''),
                    currentAddress: String(current.currentAddress || ''),
                    currentStatus: upper(current.currentStatus || ''),
                    transmitted: String(current.transmitted || ''),
                    mobilization: String(current.mobilization || ''),
                    intervention: String(current.intervention || ''),
                    departure: String(current.departure || ''),
                    destination: upper(current.destination || ''),
                    transfer: String(current.transfer || ''),
                    finalization: String(current.finalization || ''),
                    finishOutcome: upper(current.finishOutcome || '')
                });
            });
        });
        return resources;
    }

    function applyDispatchUnitChannels(channels) {
        state.dispatchUnitChannels = channels && typeof channels === 'object' ? channels : {};
        const resources = resourcesFromUnitChannels(state.dispatchUnitChannels);
        if (resources.length) state.dispatchResources = resources;
        state.dispatchLoading = false;
        renderDispatch();
    }

    function assignmentForCallsign(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        for (const row of state.rows) {
            const assignment = normalizeAssignedResources(row.assignedResources)
                .find(item => compactDispatchCallsign(item.callsign) === wanted
                    && !item.finalization
                    && !['FINALIZADO', 'FINALIZACION'].includes(normalizedOperationalStatus(item.status)));
            if (assignment) return { row, assignment };
        }
        return null;
    }

    function latestAssignmentForCallsign(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        let latest = null;
        for (const row of [...state.rows, ...state.closedRows]) {
            normalizeAssignedResources(row.assignedResources).forEach(assignment => {
                if (compactDispatchCallsign(assignment.callsign) !== wanted) return;
                const epoch = Number(assignment.assignedAtEpoch || 0);
                const shouldReplace = !latest
                    || epoch > latest.epoch
                    || (epoch === latest.epoch && !assignment.finalization && latest.assignment.finalization);
                if (shouldReplace) latest = { row, assignment, epoch };
            });
        }
        return latest;
    }

    function normalizeDispatchReservations(value) {
        if (!Array.isArray(value)) return [];
        const unique = new Map();
        value.forEach(item => {
            const callsign = String(item && item.callsign || '').trim();
            const incidentId = String(item && (item.incidentId || item.id) || '');
            const key = compactDispatchCallsign(callsign);
            if (!key || !incidentId) return;
            unique.set(key, {
                callsign,
                incidentId,
                displayId: String(item.displayId || incidentId),
                reservedBy: tipOnly(item.reservedBy || item.operatorTip || ''),
                reservedAt: String(item.reservedAt || '')
            });
        });
        return Array.from(unique.values());
    }

    function reservationForCallsign(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        return state.dispatchReservations.find(item => compactDispatchCallsign(item.callsign) === wanted) || null;
    }

    function dispatchCallsignIsSelected(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        for (const selected of state.selectedDispatchCallsigns) {
            if (compactDispatchCallsign(selected) === wanted) return true;
        }
        return false;
    }

    function selectedDispatchCallsigns() {
        return state.dispatchResources
            .filter(resource => dispatchCallsignIsSelected(resource.callsign))
            .map(resource => resource.callsign);
    }

    function syncDispatchReservations(incidentId = state.selectedDispatchCallId, callsigns = selectedDispatchCallsigns()) {
        state.dispatchReservationRevision += 1;
        void post('sitremResourceReservationAction', {
            id: String(incidentId || ''),
            callsigns,
            displayId: (state.rows.find(row => row.sourceId === String(incidentId || '')) || {}).displayId || '',
            operatorTip: state.session.tip || '',
            revision: state.dispatchReservationRevision
        });
    }

    function releaseDispatchReservations(incidentId = state.selectedDispatchCallId) {
        if (incidentId) syncDispatchReservations(incidentId, []);
        state.selectedDispatchCallsigns.clear();
    }

    function dispatchResourceForCallsign(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        return state.dispatchResources.find(resource => compactDispatchCallsign(resource.callsign) === wanted) || null;
    }

    function dispatchResourceOrder(resource) {
        return ({ UVI: 1, VIR: 2, HELICOPTERO: 3, SVB: 4, 'UAD MEDICA': 5, 'UAD ENFERMERIA': 6, 'SERVICIO ESPECIAL': 7 })[upper(resource && resource.resourceType)] || 99;
    }

    function dispatchSpecialResourceOrder(resource) {
        const compact = compactDispatchCallsign(resource && resource.callsign);
        if (compact.startsWith('ALFALIMA')) return 1;
        if (compact.startsWith('ECO')) return 2;
        if (compact.startsWith('JEFE')) return 3;
        if (compact.startsWith('PSICO')) return 4;
        if (compact.startsWith('NEONATOS')) return 5;
        if (compact.startsWith('TRANSPLANTES')) return 6;
        if (compact.startsWith('JOTA')) return 7;
        return 99;
    }

    function renderAssignedResources() {
        const body = document.getElementById('sitrem-assigned-resources-body');
        const removeButton = document.getElementById('sitrem-remove-assigned-resource');
        if (!body) return;
        const row = selectedRow();
        const assignments = row ? normalizeAssignedResources(row.assignedResources) : [];
        const assignedKeys = new Set(assignments.map(item => compactDispatchCallsign(item.callsign)));
        const reservationMap = new Map();
        if (row) {
            state.dispatchReservations
                .filter(item => item.incidentId === row.sourceId && !assignedKeys.has(compactDispatchCallsign(item.callsign)))
                .forEach(item => reservationMap.set(compactDispatchCallsign(item.callsign), item));
            if (state.selectedDispatchCallId === row.sourceId) {
                selectedDispatchCallsigns().forEach(callsign => {
                    const key = compactDispatchCallsign(callsign);
                    if (!assignedKeys.has(key) && !reservationMap.has(key)) {
                        reservationMap.set(key, {
                            callsign,
                            incidentId: row.sourceId,
                            displayId: row.displayId,
                            reservedBy: state.session.tip || '',
                            reservedAt: ''
                        });
                    }
                });
            }
        }
        const reservations = Array.from(reservationMap.values()).map((reservation, index) => {
            const resource = dispatchResourceForCallsign(reservation.callsign) || {};
            return {
                id: `reservation-${index}-${reservation.callsign}`,
                callsign: reservation.callsign,
                resourceType: upper(resource.resourceType || classifyDispatchResource(reservation.callsign)),
                assignedBy: tipOnly(reservation.reservedBy || ''),
                componentCount: Number(resource.componentCount || 0),
                transmitted: '',
                mobilization: '',
                intervention: '',
                departure: '',
                destination: '',
                transfer: '',
                finalization: '',
                finishOutcome: '',
                status: 'RESERVADO',
                reservationOnly: true
            };
        });
        const resources = [...assignments, ...reservations]
            .sort((left, right) => left.callsign.localeCompare(right.callsign, 'es', { numeric: true }));
        if (state.selectedAssignedCallsign && !resources.some(item => upper(item.callsign) === upper(state.selectedAssignedCallsign))) {
            state.selectedAssignedCallsign = null;
        }
        const selectedResource = resources.find(item => upper(item.callsign) === upper(state.selectedAssignedCallsign));
        if (removeButton) removeButton.disabled = !selectedResource
            || selectedResource.reservationOnly === true
            || Boolean(selectedResource.finalization);
        if (!resources.length) {
            body.innerHTML = '<tr class="sitrem-resource-empty"><td colspan="15"></td></tr>';
            return;
        }
        body.innerHTML = resources.map((assignment, index) => {
            const selected = upper(assignment.callsign) === upper(state.selectedAssignedCallsign);
            const liveResource = dispatchResourceForCallsign(assignment.callsign);
            const operativity = assignment.reservationOnly
                ? 'RESERVADO'
                : upper((liveResource && liveResource.guardStatus) || assignment.status || 'ACTIVO');
            const classes = [
                selected ? 'selected' : '',
                assignment.reservationOnly ? 'reserved' : '',
                assignment.finalization ? 'finished' : ''
            ].filter(Boolean).join(' ');
            return `<tr data-callsign="${escapeHtml(assignment.callsign)}" class="${classes}">
                <td>${selected || (!state.selectedAssignedCallsign && index === 0) ? '▶' : ''}</td>
                <td>${escapeHtml(assignment.resourceType)}</td><td>${escapeHtml(assignment.callsign)}</td><td></td>
                <td>${escapeHtml(assignment.transmitted)}</td><td>${escapeHtml(assignment.mobilization)}</td>
                <td>${escapeHtml(assignment.intervention)}</td><td>${escapeHtml(assignment.departure)}</td><td class="sitrem-resource-destination" title="${escapeHtml(assignment.destination)}">${escapeHtml(assignment.destination)}</td>
                <td>${escapeHtml(assignment.transfer)}</td><td>${escapeHtml(assignment.finalization)}</td>
                <td>${escapeHtml(operativity)}</td><td title="${escapeHtml(assignment.finishOutcome)}">${escapeHtml(assignment.finishOutcome)}</td>
                <td>${escapeHtml(assignment.assignedBy)}</td><td>${escapeHtml(String(assignment.componentCount || ''))}</td>
            </tr>`;
        }).join('');
    }

    function renderIncidentPatientsTable() {
        const body = document.getElementById('sitrem-incident-patients-body');
        if (!body) return;
        const row = selectedRow();
        const patients = row ? normalizeIncidentPatients(row.incidentPatients) : [];
        if (state.selectedPatientId && !patients.some(patient => patient.id === state.selectedPatientId)) {
            state.selectedPatientId = null;
        }
        if (!patients.length) {
            body.innerHTML = '<tr><td colspan="9"></td></tr>';
            return;
        }
        body.innerHTML = patients.map((patient, index) => {
            const selected = patient.id === state.selectedPatientId;
            return `<tr data-patient-id="${escapeHtml(patient.id)}" class="${selected ? 'selected' : ''}">
                <td>${selected || (!state.selectedPatientId && index === 0) ? '▶' : ''}</td>
                <td>${escapeHtml(patient.name)}</td><td>${escapeHtml(patient.surnameOne)}</td>
                <td>${escapeHtml(patient.surnameTwo)}</td><td>${escapeHtml(patient.dni)}</td>
                <td>${escapeHtml(patient.phone)}</td><td>${escapeHtml(patient.age ? `${patient.age} ${patient.ageUnit}` : '')}</td>
                <td>${escapeHtml(patient.sex)}</td><td title="${escapeHtml(patient.description)}">${escapeHtml(patient.description)}</td>
            </tr>`;
        }).join('');
    }

    function setResourceSubview(viewName) {
        const selected = viewName === 'patients' ? 'patients' : (viewName === 'external' ? 'external' : 'own');
        state.resourceSubview = selected;
        document.querySelectorAll('[data-sitrem-resource-view]').forEach(button => {
            button.classList.toggle('active', button.dataset.sitremResourceView === selected);
        });
        const resourcesView = document.getElementById('sitrem-assigned-resources-view');
        const patientsView = document.getElementById('sitrem-incident-patients-view');
        if (resourcesView) resourcesView.classList.toggle('hidden', selected === 'patients');
        if (patientsView) patientsView.classList.toggle('hidden', selected !== 'patients');
        if (selected === 'patients') renderIncidentPatientsTable(); else renderAssignedResources();
    }

    function activeDispatchFilters() {
        return state.dispatchResourcesOnly ? state.resourceTabFilters : state.dispatchFilters;
    }

    function activeDispatchIncidentFilter() {
        return state.dispatchResourcesOnly ? state.resourceTabIncidentOnly : state.dispatchIncidentOnly;
    }

    function hasDispatchTimelineValue(value) {
        return String(value || '').trim() !== '';
    }

    function resourceHasActiveIncident(resource) {
        if (!resource || !resource.callsign) return false;
        const active = assignmentForCallsign(resource.callsign);
        if (active && active.assignment) {
            const assignment = active.assignment;
            const assignmentStatus = normalizedOperationalStatus(assignment.status);
            if (assignment.finalization || ['FINALIZADO', 'FINALIZACION'].includes(assignmentStatus)) return false;
            return Boolean(assignment.incidentId || active.row)
                || [assignment.transmitted, assignment.mobilization, assignment.intervention,
                    assignment.departure, assignment.transfer].some(hasDispatchTimelineValue)
                || incidentResourceStatuses.has(assignmentStatus);
        }

        const resourceStatus = normalizedOperationalStatus(resource.currentStatus || resource.guardStatus);
        if (resource.finalization || ['FINALIZADO', 'FINALIZACION'].includes(resourceStatus)) return false;
        const latest = latestAssignmentForCallsign(resource.callsign);
        const latestStatus = latest && latest.assignment
            ? normalizedOperationalStatus(latest.assignment.status)
            : '';
        const latestIsFinalized = Boolean(latest && latest.assignment
            && (latest.assignment.finalization || ['FINALIZADO', 'FINALIZACION'].includes(latestStatus)));
        if (latestIsFinalized && !resource.currentIncidentId && !incidentResourceStatuses.has(resourceStatus)) return false;
        if (resource.currentIncidentId
            || [resource.transmitted, resource.mobilization, resource.intervention,
                resource.departure, resource.transfer].some(hasDispatchTimelineValue)
            || incidentResourceStatuses.has(resourceStatus)) return true;

        if (!latest || !latest.assignment) return false;
        if (latestIsFinalized) return false;
        return [latest.assignment.transmitted, latest.assignment.mobilization, latest.assignment.intervention,
            latest.assignment.departure, latest.assignment.transfer].some(hasDispatchTimelineValue)
            || incidentResourceStatuses.has(latestStatus);
    }

    function resourceIsInActiveState(resource) {
        if (!resource || resource.finalization) return false;
        const statuses = [resource.currentStatus, resource.guardStatus];
        const active = resource.callsign ? assignmentForCallsign(resource.callsign) : null;
        if (active && active.assignment) {
            if (active.assignment.finalization) return false;
            statuses.push(active.assignment.status);
        }
        return statuses.some(status => normalizedOperationalStatus(status) === 'ACTIVO');
    }

    function resourceMatchesDispatchFilters(resource) {
        const filters = new Set(activeDispatchFilters());
        const type = upper(resource.resourceType || classifyDispatchResource(resource.callsign));
        if (filters.size >= 8) return true;
        if (filters.has(type)) return true;
        return filters.has('SVA') && ['UVI', 'VIR', 'HELICOPTERO'].includes(type);
    }

    function latestResourceFinalOutcome(callsign) {
        const wanted = compactDispatchCallsign(callsign);
        let latest = null;
        for (const row of [...state.rows, ...state.closedRows]) {
            normalizeAssignedResources(row.assignedResources).forEach(item => {
                if (compactDispatchCallsign(item.callsign) !== wanted || !item.finalization || !item.finishOutcome) return;
                if (!latest || item.assignedAtEpoch >= latest.assignedAtEpoch) latest = item;
            });
        }
        return latest ? latest.finishOutcome : '';
    }

    function renderDispatchResources() {
        const body = document.getElementById('sitrem-dispatch-resources-body');
        const count = document.getElementById('sitrem-dispatch-resource-count');
        if (!body || !count) return;
        let resources = state.dispatchResources.filter(resource => resourceMatchesDispatchFilters(resource));
        if (activeDispatchIncidentFilter()) {
            resources = resources.filter(resource => resourceIsInActiveState(resource));
        }
        if (!state.dispatchResourcesOnly && state.dispatchOnlyAvailable) resources = resources.filter(resource =>
            dispatchCallsignIsSelected(resource.callsign)
            || (resource.onGuardia
                && !resourceHasActiveIncident(resource)
                && !reservationForCallsign(resource.callsign)));
        resources = [...resources].sort((left, right) => {
            const groupDifference = dispatchResourceOrder(left) - dispatchResourceOrder(right);
            if (groupDifference !== 0) return groupDifference;
            if (upper(left.resourceType) === 'SERVICIO ESPECIAL') {
                const specialDifference = dispatchSpecialResourceOrder(left) - dispatchSpecialResourceOrder(right);
                if (specialDifference !== 0) return specialDifference;
            }
            return left.callsign.localeCompare(right.callsign, 'es', { numeric: true });
        });
        count.textContent = String(resources.length);
        if (!resources.length) {
            body.innerHTML = `<tr><td colspan="16">${state.dispatchLoading ? 'Cargando recursos...' : 'No hay recursos activos con este filtro.'}</td></tr>`;
            return;
        }
        body.innerHTML = resources.map(resource => {
            const active = assignmentForCallsign(resource.callsign);
            const latest = active || latestAssignmentForCallsign(resource.callsign);
            const reservation = reservationForCallsign(resource.callsign);
            const selected = !state.dispatchResourcesOnly && dispatchCallsignIsSelected(resource.callsign);
            const selectedIncident = pendingDispatchIncident();
            const effectiveReservation = reservation || (!active && selected && selectedIncident ? {
                incidentId: selectedIncident.sourceId,
                displayId: selectedIncident.displayId
            } : null);
            const incident = latest && latest.row;
            const reservedIncident = !active && effectiveReservation
                ? state.rows.find(row => row.sourceId === effectiveReservation.incidentId) || null
                : null;
            const assignment = latest && latest.assignment;
            const occupied = Boolean(active);
            const reserved = !occupied && Boolean(effectiveReservation);
            const classes = [
                selected ? 'selected' : '',
                reserved ? 'reserved' : '',
                assignment && assignment.finalization && !reserved ? 'finished' : ''
            ].filter(Boolean).join(' ');
            const shownIncident = reserved
                ? (reservedIncident ? reservedIncident.displayId : effectiveReservation.displayId)
                : incident
                    ? (incident.displayId || (assignment && assignment.displayId))
                    : resource.currentIncidentId;
            const shownPriority = String((incident && incident.priority) || (assignment && assignment.priority) || '');
            const shownStatus = reserved
                ? 'RESERVADO'
                : assignment && assignment.finalization
                ? (resource.guardStatus || assignment.status)
                : occupied
                ? (resource.guardStatus || (assignment && assignment.status) || resource.currentStatus || 'ACTIVO')
                : resource.guardStatus;
            const shownClassification = String((incident && (incident.medicalClassification || incident.operatorClassification))
                || (assignment && assignment.classification) || '');
            const shownAddress = String((incident && incidentFullAddress(incident)) || (assignment && assignment.address)
                || resource.currentAddress || '');
            const shownAgency = String((incident && incident.incidentAgency) || (assignment && assignment.agency) || '');
            const shownDestination = String((assignment ? assignment.destination : resource.destination) || '');
            const finishOutcome = String(assignment
                ? (assignment.finishOutcome || '')
                : (resource.finishOutcome || latestResourceFinalOutcome(resource.callsign) || ''));
            return `<tr data-dispatch-callsign="${escapeHtml(resource.callsign)}" class="${classes}">
                <td>${selected ? '▶' : ''}</td><td class="sitrem-resource-callsign" title="Doble clic para transmitir el aviso">${escapeHtml(resource.callsign)}</td>
                <td>${escapeHtml(shownIncident)}</td><td>${escapeHtml(shownPriority)}</td>
                <td>${escapeHtml(shownStatus)}</td><td>${escapeHtml(assignment ? assignment.transmitted : resource.transmitted)}</td>
                <td>${escapeHtml(assignment ? assignment.mobilization : resource.mobilization)}</td><td>${escapeHtml(assignment ? assignment.intervention : resource.intervention)}</td>
                <td>${escapeHtml(assignment ? assignment.departure : resource.departure)}</td><td class="sitrem-resource-destination" title="${escapeHtml(shownDestination)}">${escapeHtml(shownDestination)}</td><td>${escapeHtml(assignment ? assignment.transfer : resource.transfer)}</td>
                <td>${escapeHtml(assignment ? assignment.finalization : '')}</td><td title="${escapeHtml(finishOutcome)}">${escapeHtml(finishOutcome)}</td>
                <td title="${escapeHtml(shownClassification)}">${escapeHtml(shownClassification)}</td><td title="${escapeHtml(shownAddress)}">${escapeHtml(shownAddress)}</td><td>${escapeHtml(shownAgency)}</td>
            </tr>`;
        }).join('');
    }

    function latestActiveResourceProposal(row) {
        return normalizeResourceProposals(row && row.resourceProposals)
            .filter(proposal => !proposal.cancelled)
            .sort((left, right) => right.createdAtEpoch - left.createdAtEpoch)[0] || null;
    }

    function resourceProposalTime(proposal) {
        const epoch = Number(proposal && proposal.createdAtEpoch);
        if (Number.isFinite(epoch) && epoch > 0) {
            return new Intl.DateTimeFormat('es-ES', {
                timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            }).format(new Date(epoch));
        }
        const match = String((proposal && proposal.createdAt) || '').match(/(?:^|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        return match ? `${match[1].padStart(2, '0')}:${match[2]}:${match[3] || '00'}` : '';
    }

    function dominantActiveResourceProposal(row) {
        return normalizeResourceProposals(row && row.resourceProposals)
            .filter(proposal => !proposal.cancelled)
            .sort((left, right) => {
                const priorityDifference = Number(left.priority || 3) - Number(right.priority || 3);
                return priorityDifference || right.createdAtEpoch - left.createdAtEpoch;
            })[0] || null;
    }

    function latestActivePriorityZeroProposal(row) {
        return normalizeResourceProposals(row && row.resourceProposals)
            .filter(proposal => !proposal.cancelled && String(proposal.priority) === '0')
            .sort((left, right) => right.createdAtEpoch - left.createdAtEpoch)[0] || null;
    }

    function priorityZeroProposalNeedsDispatch(row) {
        const proposal = latestActivePriorityZeroProposal(row);
        if (!proposal || proposal.fulfilledAtEpoch > 0) return false;
        const proposalSecond = Math.floor(Number(proposal.createdAtEpoch || 0) / 1000);
        return !normalizeAssignedResources(row && row.assignedResources).some(assignment => {
            const assignmentEpoch = Number(assignment.assignedAtEpoch || 0);
            if (!proposalSecond) return true;
            return Math.floor(assignmentEpoch / 1000) >= proposalSecond;
        });
    }

    function renderDispatchIncidents() {
        const body = document.getElementById('sitrem-dispatch-incidents-body');
        const count = document.getElementById('sitrem-dispatch-incident-count');
        if (!body || !count) return;
        let rows = state.rows.filter(row => !row.closed && !isFinalizedIncident(row));
        if (state.dispatchPriorityFilter !== '') {
            rows = rows.filter(row => String(row.priority || '') === state.dispatchPriorityFilter);
        }
        rows = [...rows].sort((left, right) => {
            const leftProposal = latestActiveResourceProposal(left);
            const rightProposal = latestActiveResourceProposal(right);
            const proposalDifference = Number(rightProposal && rightProposal.createdAtEpoch || 0)
                - Number(leftProposal && leftProposal.createdAtEpoch || 0);
            return proposalDifference || compareIncidentNumbersDescending(left, right);
        });
        count.textContent = String(rows.length);
        if (!rows.length) {
            body.innerHTML = '<tr><td colspan="11">Sin intervenciones pendientes.</td></tr>';
            return;
        }
        body.innerHTML = rows.map(row => {
            const selected = row.sourceId === state.selectedDispatchCallId;
            const latestProposal = latestActiveResourceProposal(row);
            const proposed = dominantActiveResourceProposal(row);
            const pendingPriorityZeroDispatch = priorityZeroProposalNeedsDispatch(row);
            const classes = [selected ? 'selected' : '', pendingPriorityZeroDispatch ? 'priority-zero-dispatch-pending' : ''].filter(Boolean).join(' ');
            const fullAddress = incidentFullAddress(row);
            return `<tr data-dispatch-incident="${escapeHtml(row.sourceId)}" class="${classes}">
                <td>${selected ? '▶' : ''}</td><td>${escapeHtml(row.displayId)}</td><td>${escapeHtml(row.time)}</td><td>${escapeHtml(resourceProposalTime(latestProposal))}</td>
                <td>${escapeHtml(row.operator)}</td><td title="${escapeHtml(row.care?.details || '')}">${escapeHtml(proposed ? proposed.resourceType : row.care?.required || '')}</td><td>${escapeHtml(row.priority)}</td>
                <td title="${escapeHtml(fullAddress)}">${escapeHtml(fullAddress)}</td><td>${escapeHtml(row.municipality)}</td>
                <td title="${escapeHtml(row.care?.details || '')}">${escapeHtml(row.care?.status || row.sitremStatus || 'PENDIENTE')}</td><td>${escapeHtml(row.incidentAgency || 'INCIDENTE 112')}</td>
            </tr>`;
        }).join('');
    }

    function updateDispatchSelection() {
        const label = document.getElementById('sitrem-dispatch-selection');
        if (state.dispatchResourcesOnly) {
            if (label) label.textContent = '';
            return;
        }
        const row = pendingDispatchIncident();
        const callsigns = selectedDispatchCallsigns();
        const conflict = callsigns.find(callsign => {
            const active = assignmentForCallsign(callsign);
            const reservation = reservationForCallsign(callsign);
            const resource = dispatchResourceForCallsign(callsign);
            return Boolean(active)
                || resourceHasActiveIncident(resource)
                || (reservation && (!row || reservation.incidentId !== row.sourceId))
                || (resource && resource.currentIncidentId && (!row || resource.currentIncidentId !== row.sourceId));
        });
        if (label) label.textContent = row && callsigns.length
            ? `${row.displayId}  |  ${callsigns.length} recurso${callsigns.length === 1 ? '' : 's'} reservado${callsigns.length === 1 ? '' : 's'}${conflict ? `  |  ${conflict} ocupado` : '  |  Doble clic en el recurso para transmitir'}`
            : row ? `${row.displayId}  |  Seleccione uno o varios recursos` : 'Seleccione un incidente en INTERVENCIONES PENDIENTES';
    }

    function renderDispatch() {
        if (state.selectedDispatchCallId && !pendingDispatchIncident()) {
            const staleIncidentId = state.selectedDispatchCallId;
            state.selectedDispatchCallId = null;
            state.selectedDispatchCallsigns.clear();
            syncDispatchReservations(staleIncidentId, []);
        }
        renderDispatchResources();
        renderDispatchIncidents();
        updateDispatchSelection();
    }

    function applyDispatchResources(result) {
        if (!result || !result.ok) return false;
        state.dispatchResources = (Array.isArray(result.resources) ? result.resources : []).map(resource => ({
            callsign: String(resource.callsign || ''),
            resourceType: upper(resource.resourceType || classifyDispatchResource(resource.callsign)),
            category: String(resource.category || ''),
            componentCount: Number(resource.componentCount || 0),
            onGuardia: resource.onGuardia === true,
            guardStatus: upper(resource.guardStatus || (resource.onGuardia === true ? 'GUARDIA' : 'NO GUARDIA')),
            currentIncidentId: String(resource.currentIncidentId || ''),
            currentAddress: String(resource.currentAddress || ''),
            currentStatus: upper(resource.currentStatus || ''),
            transmitted: String(resource.transmitted || ''),
            mobilization: String(resource.mobilization || ''),
            intervention: String(resource.intervention || ''),
            departure: String(resource.departure || ''),
            destination: upper(resource.destination || ''),
            transfer: String(resource.transfer || ''),
            finalization: String(resource.finalization || ''),
            finishOutcome: upper(resource.finishOutcome || '')
        })).filter(resource => resource.callsign && isDeployableDispatchResource(resource.callsign) && resource.resourceType);
        state.dispatchReservations = normalizeDispatchReservations(result.reservations || state.dispatchReservations);
        state.dispatchLoadedAt = Date.now();
        state.selectedDispatchCallsigns = new Set(selectedDispatchCallsigns()
            .filter(callsign => {
                const resource = dispatchResourceForCallsign(callsign);
                return !assignmentForCallsign(callsign) && !resourceHasActiveIncident(resource);
            }));
        renderAssignedResources();
        renderDispatch();
        return true;
    }

    async function loadDispatchResources(force = false) {
        if (state.dispatchLoading) return;
        if (!force && state.dispatchResources.length && (Date.now() - state.dispatchLoadedAt) < 2000) {
            renderDispatch();
            return;
        }
        state.dispatchLoading = true;
        renderDispatchResources();
        if (state.dispatchUnitChannels) applyDispatchUnitChannels(state.dispatchUnitChannels);
        const channelsRequest = fetch(`https://${resourceName}/getUnitChannels`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: '{}'
        }).catch(() => {});
        const result = await post('sitremSummaDispatchResources');
        await channelsRequest;
        state.dispatchLoading = false;
        if (!applyDispatchResources(result)) renderDispatch();
    }

    function openDispatchView(requireSelected = true, resourcesOnly = false) {
        const selected = selectedRow();
        const row = selected && !selected.closed ? selected : null;
        if (!row && requireSelected) {
            proposalMessage('Abre primero el incidente que quieres gestionar.', 'error');
            return;
        }
        const listView = document.getElementById('sitrem-summa-list-view');
        const callView = document.getElementById('sitrem-summa-call-view');
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const archiveView = document.getElementById('sitrem-archive-view');
        const title = document.getElementById('sitrem-summa-window-title');
        if ((dispatchView && !dispatchView.classList.contains('hidden')) || state.selectedDispatchCallsigns.size > 0) {
            releaseDispatchReservations();
        }
        state.dispatchResourcesOnly = resourcesOnly;
        state.dispatchCallId = row ? row.sourceId : null;
        state.selectedDispatchCallId = null;
        state.selectedDispatchCallsigns.clear();
        if (listView) listView.classList.add('hidden');
        if (callView) callView.classList.add('hidden');
        if (archiveView) archiveView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.remove('hidden');
        setCallReadOnly(false);
        closeFileMenu();
        if (dispatchView) dispatchView.classList.toggle('sitrem-resources-only', resourcesOnly);
        const available = document.getElementById('sitrem-dispatch-available');
        if (available) available.classList.toggle('active', !resourcesOnly && state.dispatchOnlyAvailable);
        if (title) title.textContent = resourcesOnly
            ? 'SITREM™ Formulario principal - [Recursos]'
            : 'SITREM™ Seguimiento de Incidentes - [Asignación de Recursos]';
        document.querySelectorAll('[data-sitrem-view]').forEach(button => {
            button.classList.toggle('active', button.dataset.sitremView === (resourcesOnly ? 'resources' : 'incidents'));
        });
        renderDispatch();
        void loadDispatchResources(true);
    }

    function closeDispatchView() {
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const resourcesOnly = state.dispatchResourcesOnly;
        if (dispatchView) dispatchView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.remove('sitrem-resources-only');
        const row = state.rows.find(item => item.sourceId === state.dispatchCallId) || selectedRow();
        const keepReservations = !resourcesOnly && row
            && state.selectedDispatchCallId === row.sourceId
            && state.selectedDispatchCallsigns.size > 0;
        if (!keepReservations) releaseDispatchReservations();
        state.dispatchResourcesOnly = false;
        if (row) showCallDetail(row, { preserveDispatchReservations: keepReservations });
        else showIncidentList();
    }

    function openDispatchFilter() {
        const modal = document.getElementById('sitrem-dispatch-filter-modal');
        if (!modal) return;
        const filters = activeDispatchFilters();
        modal.querySelectorAll('[data-sitrem-resource-type-filter]').forEach(input => {
            input.checked = filters.includes(input.value);
        });
        const incidentOnly = document.getElementById('sitrem-dispatch-filter-incident-only');
        if (incidentOnly) incidentOnly.checked = activeDispatchIncidentFilter();
        modal.classList.remove('hidden');
    }

    function closeDispatchFilter() {
        const modal = document.getElementById('sitrem-dispatch-filter-modal');
        if (modal) modal.classList.add('hidden');
    }

    function applyDispatchFilter() {
        const modal = document.getElementById('sitrem-dispatch-filter-modal');
        if (!modal) return;
        const filters = Array.from(modal.querySelectorAll('[data-sitrem-resource-type-filter]:checked'))
            .map(input => input.value);
        const incidentOnly = Boolean(document.getElementById('sitrem-dispatch-filter-incident-only')?.checked);
        if (state.dispatchResourcesOnly) {
            state.resourceTabFilters = filters;
            state.resourceTabIncidentOnly = incidentOnly;
        } else {
            state.dispatchFilters = filters;
            state.dispatchIncidentOnly = incidentOnly;
        }
        closeDispatchFilter();
        renderDispatch();
    }

    function applyAssignedResources(incidentId, assignments) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        row.assignedResources = normalizeAssignedResources(assignments);
        if (row.assignedResources.length) {
            row.sitremStatus = allAssignedResourcesFinalized(row.assignedResources) ? 'FINALIZADO' : 'ACTIVO';
        }
        const selected = row.assignedResources.find(item => upper(item.callsign) === upper(state.selectedAssignedCallsign));
        const modal = document.getElementById('sitrem-resource-finalization-modal');
        if (selected && selected.finalization && modal && !modal.classList.contains('hidden')) {
            closeResourceFinalization();
        }
        state.selectedDispatchCallsigns = new Set(Array.from(state.selectedDispatchCallsigns)
            .filter(callsign => !assignmentForCallsign(callsign)));
        renderIncidents();
        if (state.selectedCallId === row.sourceId) {
            setCallStatus(row.sitremStatus);
            updateCloseIncidentAvailability(row);
        }
        renderAssignedResources();
        renderDispatch();
    }

    function applyDispatchReservations(reservations) {
        state.dispatchReservations = normalizeDispatchReservations(reservations);
        renderAssignedResources();
        renderDispatch();
    }

    async function assignDispatchResources(targetCallsign) {
        const row = pendingDispatchIncident();
        if (!row) {
            proposalMessage('Selecciona primero el aviso en INTERVENCIONES PENDIENTES.', 'error');
            return;
        }
        const selectedCallsignList = selectedDispatchCallsigns();
        const wanted = compactDispatchCallsign(targetCallsign);
        let callsigns = wanted
            ? selectedCallsignList.filter(callsign => compactDispatchCallsign(callsign) === wanted)
            : selectedCallsignList;

        // La reserva confirmada por el servidor es suficiente para transmitir.
        // Esto cubre refrescos en tiempo real que hayan perdido la seleccion local.
        if (wanted && callsigns.length === 0) {
            const reservation = reservationForCallsign(targetCallsign);
            if (reservation && String(reservation.incidentId) === String(row.sourceId)) {
                const resource = dispatchResourceForCallsign(targetCallsign);
                callsigns = [resource ? resource.callsign : String(targetCallsign || '')];
            }
        }
        if (callsigns.length === 0) {
            proposalMessage('Reserva primero el recurso antes de transmitir el aviso.', 'error');
            return;
        }
        if (state.dispatchAssigning) return;
        const conflict = callsigns.find(callsign => {
            const current = assignmentForCallsign(callsign);
            const reservation = reservationForCallsign(callsign);
            return Boolean(current)
                || (reservation && reservation.incidentId !== row.sourceId);
        });
        if (conflict) {
            proposalMessage(`${conflict} esta ocupado por otro incidente.`, 'error');
            return;
        }
        state.dispatchAssigning = true;
        updateDispatchSelection();
        await flushPendingEdits();
        const result = await post('sitremAssignResourcesAction', {
            id: row.sourceId,
            callsigns,
            operatorTip: state.session.tip || ''
        });
        state.dispatchAssigning = false;
        if (!result || !result.ok) {
            proposalMessage((result && result.message) || 'No se pudo asignar el recurso.', 'error');
            updateDispatchSelection();
            return;
        }
        if (Array.isArray(result.assignments)) row.assignedResources = normalizeAssignedResources(result.assignments);
        row.pending = false;
        row.sitremStatus = upper(result.status || 'ACTIVO');
        const assignedKeys = new Set((result.assigned || callsigns).map(compactDispatchCallsign));
        state.selectedDispatchCallsigns = new Set(Array.from(state.selectedDispatchCallsigns)
            .filter(callsign => !assignedKeys.has(compactDispatchCallsign(callsign))));
        if (state.selectedCallId === row.sourceId) setCallStatus(row.sitremStatus);
        renderAssignedResources();
        renderIncidents();
        renderDispatch();
        const assignedCount = Array.isArray(result.assigned) ? result.assigned.length : callsigns.length;
        const partialFailure = Array.isArray(result.failures) && result.failures.length > 0;
        proposalMessage(
            result.message || `${assignedCount} recurso${assignedCount === 1 ? '' : 's'} asignado${assignedCount === 1 ? '' : 's'} a ${row.displayId}.`,
            partialFailure ? 'error' : 'exito'
        );
    }

    async function removeSelectedAssignedResource() {
        const row = selectedRow();
        const callsign = state.selectedAssignedCallsign;
        const button = document.getElementById('sitrem-remove-assigned-resource');
        if (!row || !callsign || !button || button.disabled) return;
        button.disabled = true;
        const result = await post('sitremSummaRemoveAssignedResource', {
            id: row.sourceId,
            callsign,
            operatorTip: state.session.tip || ''
        });
        button.disabled = false;
        if (!result || !result.ok) {
            proposalMessage((result && result.message) || 'No se pudo retirar el recurso.', 'error');
            return;
        }
        state.selectedAssignedCallsign = null;
        row.assignedResources = normalizeAssignedResources(result.assignments);
        row.sitremStatus = upper(result.status || (row.assignedResources.length ? 'ACTIVO' : 'EN TIEMPO DE ACTIVACIÓN'));
        row.pending = row.sitremStatus === 'PENDIENTE';
        if (state.selectedCallId === row.sourceId) setCallStatus(row.sitremStatus);
        renderAssignedResources();
        renderIncidents();
        renderDispatch();
        proposalMessage(`${callsign} retirado del incidente.`, 'exito');
    }

    function closeAssignedResourceContextMenu() {
        const menu = document.getElementById('sitrem-assigned-resource-context');
        if (!menu) return;
        menu.classList.add('hidden');
        menu.style.removeProperty('left');
        menu.style.removeProperty('top');
    }

    function openAssignedResourceContextMenu(clientX, clientY) {
        const menu = document.getElementById('sitrem-assigned-resource-context');
        const statesButton = document.getElementById('sitrem-assigned-resource-states');
        const workspace = document.getElementById('sitrem-summa-workspace');
        const row = selectedRow();
        if (!menu || !statesButton || !workspace || !row) return;

        const assignment = normalizeAssignedResources(row.assignedResources)
            .find(item => upper(item.callsign) === upper(state.selectedAssignedCallsign));
        statesButton.disabled = state.readOnly
            || state.resourceFinalizing
            || state.resourceStateSaving
            || !assignment
            || Boolean(assignment.finalization);
        statesButton.title = !assignment
            ? 'El recurso debe estar asignado antes de cambiar sus estados.'
            : assignment.finalization ? 'El recurso ya esta finalizado.' : '';

        menu.classList.remove('hidden');
        const workspaceRect = workspace.getBoundingClientRect();
        const scaleX = workspace.offsetWidth ? workspaceRect.width / workspace.offsetWidth : 1;
        const scaleY = workspace.offsetHeight ? workspaceRect.height / workspace.offsetHeight : 1;
        const requestedLeft = (clientX - workspaceRect.left) / (scaleX || 1);
        const requestedTop = (clientY - workspaceRect.top) / (scaleY || 1);
        const margin = 8;
        const maxLeft = Math.max(margin, workspace.clientWidth - menu.offsetWidth - margin);
        const maxTop = Math.max(margin, workspace.clientHeight - menu.offsetHeight - margin);
        menu.style.left = `${Math.max(margin, Math.min(requestedLeft, maxLeft))}px`;
        menu.style.top = `${Math.max(margin, Math.min(requestedTop, maxTop))}px`;
    }

    function closePatientContextMenu() {
        const menu = document.getElementById('sitrem-patient-context');
        if (!menu) return;
        menu.classList.add('hidden');
        menu.style.removeProperty('left');
        menu.style.removeProperty('top');
    }

    function openPatientContextMenu(clientX, clientY) {
        const menu = document.getElementById('sitrem-patient-context');
        const modifyButton = document.getElementById('sitrem-modify-patient');
        const workspace = document.getElementById('sitrem-summa-workspace');
        const patient = patientById(state.selectedPatientId);
        if (!menu || !modifyButton || !workspace || !patient) return;

        modifyButton.disabled = state.readOnly;
        modifyButton.title = state.readOnly ? 'El incidente cerrado es de solo lectura.' : '';
        menu.classList.remove('hidden');
        const workspaceRect = workspace.getBoundingClientRect();
        const scaleX = workspace.offsetWidth ? workspaceRect.width / workspace.offsetWidth : 1;
        const scaleY = workspace.offsetHeight ? workspaceRect.height / workspace.offsetHeight : 1;
        const requestedLeft = (clientX - workspaceRect.left) / (scaleX || 1);
        const requestedTop = (clientY - workspaceRect.top) / (scaleY || 1);
        const margin = 8;
        const maxLeft = Math.max(margin, workspace.clientWidth - menu.offsetWidth - margin);
        const maxTop = Math.max(margin, workspace.clientHeight - menu.offsetHeight - margin);
        menu.style.left = `${Math.max(margin, Math.min(requestedLeft, maxLeft))}px`;
        menu.style.top = `${Math.max(margin, Math.min(requestedTop, maxTop))}px`;
    }

    function closeResourceFinalization() {
        closeAssignedResourceContextMenu();
        const modal = document.getElementById('sitrem-resource-finalization-modal');
        const confirm = document.getElementById('sitrem-resource-finalization-confirm');
        if (modal) modal.classList.add('hidden');
        if (confirm) {
            confirm.disabled = false;
            confirm.innerHTML = '<i class="fa-solid fa-check"></i> Aceptar';
        }
    }

    function renderResourceStateControls(assignment) {
        const values = {
            C2: assignment && assignment.mobilization,
            C3: assignment && assignment.intervention,
            C4: assignment && assignment.departure,
            C5: assignment && assignment.transfer
        };
        document.querySelectorAll('[data-sitrem-resource-state-key]').forEach(button => {
            const key = button.dataset.sitremResourceStateKey;
            const value = String(values[key] || '');
            const previousKeys = { C3: 'C2', C4: 'C3', C5: 'C4' };
            const missingPrevious = previousKeys[key] && !String(values[previousKeys[key]] || '');
            button.classList.toggle('is-active', Boolean(value));
            button.disabled = state.readOnly || state.resourceStateSaving || Boolean(value)
                || Boolean(missingPrevious) || Boolean(assignment && assignment.finalization);
            button.title = missingPrevious ? `Primero debes registrar ${previousKeys[key]}.` : '';
            const time = button.querySelector('small');
            if (time) time.textContent = value || '-';
        });
    }

    function openResourceFinalization() {
        closeAssignedResourceContextMenu();
        const row = selectedRow();
        if (!row || state.readOnly || state.resourceFinalizing) return;
        const assignment = normalizeAssignedResources(row.assignedResources)
            .find(item => upper(item.callsign) === upper(state.selectedAssignedCallsign));
        if (!assignment) {
            proposalMessage('Selecciona un recurso asignado.', 'error');
            return;
        }
        if (assignment.finalization) {
            proposalMessage('Ese recurso ya tiene registrada la clave 6.', 'error');
            return;
        }

        const modal = document.getElementById('sitrem-resource-finalization-modal');
        const callsign = document.getElementById('sitrem-resource-finalization-callsign');
        const incident = document.getElementById('sitrem-resource-finalization-incident');
        const outcome = document.getElementById('sitrem-resource-finalization-outcome');
        const operativity = document.getElementById('sitrem-resource-finalization-operativity');
        if (!modal || !outcome || !operativity) return;
        if (callsign) callsign.textContent = assignment.callsign;
        if (incident) incident.textContent = `Incidente ${row.displayId || row.sourceId}`;
        outcome.selectedIndex = 0;
        const liveResource = dispatchResourceForCallsign(assignment.callsign);
        const currentOperativity = upper((liveResource && liveResource.guardStatus) || assignment.status || 'GUARDIA');
        operativity.value = Array.from(operativity.options).some(option => option.value === currentOperativity)
            ? currentOperativity
            : 'GUARDIA';
        renderResourceStateControls(assignment);
        modal.classList.remove('hidden');
        const nextState = modal.querySelector('[data-sitrem-resource-state-key]:not(:disabled)');
        (nextState || outcome).focus();
    }

    async function setAssignedResourceState(key) {
        const labels = { C2: 'Movilización', C3: 'Intervención', C4: 'Salida Lugar', C5: 'Transferencia' };
        const row = selectedRow();
        const callsign = state.selectedAssignedCallsign;
        const button = document.querySelector(`[data-sitrem-resource-state-key="${key}"]`);
        if (!labels[key] || !row || !callsign || !button || button.disabled || state.resourceStateSaving) return;

        state.resourceStateSaving = true;
        renderResourceStateControls(normalizeAssignedResources(row.assignedResources)
            .find(item => upper(item.callsign) === upper(callsign)));
        const result = await post('sitremSummaSetAssignedResourceState', {
            id: row.sourceId,
            callsign,
            key,
            operatorTip: state.session.tip || ''
        });
        state.resourceStateSaving = false;
        if (!result || !result.ok) {
            const current = normalizeAssignedResources(row.assignedResources)
                .find(item => upper(item.callsign) === upper(callsign));
            renderResourceStateControls(current);
            proposalMessage((result && result.message) || 'No se pudo registrar la clave de estado.', 'error');
            return;
        }

        row.assignedResources = normalizeAssignedResources(result.assignments);
        if (key === 'C4' && result.destination) {
            row.suhFinal = upper(result.destination);
            if (state.selectedCallId === row.sourceId) setFieldValue('sitrem-call-suh-final', row.suhFinal);
        }
        const updated = row.assignedResources.find(item => upper(item.callsign) === upper(callsign));
        renderResourceStateControls(updated);
        renderAssignedResources();
        renderDispatch();
        renderIncidents();
        proposalMessage(`${callsign} ha transmitido ${key} - ${labels[key]}.`, 'exito');
    }

    async function confirmResourceFinalization() {
        const row = selectedRow();
        const callsign = state.selectedAssignedCallsign;
        const outcome = document.getElementById('sitrem-resource-finalization-outcome');
        const operativity = document.getElementById('sitrem-resource-finalization-operativity');
        const confirm = document.getElementById('sitrem-resource-finalization-confirm');
        if (!row || !callsign || !outcome || !operativity || !confirm || state.resourceFinalizing) return;

        state.resourceFinalizing = true;
        confirm.disabled = true;
        confirm.textContent = 'Guardando...';
        await flushPendingEdits();
        const result = await post('sitremSummaFinalizeAssignedResource', {
            id: row.sourceId,
            callsign,
            outcome: outcome.value,
            operativity: operativity.value,
            operatorTip: state.session.tip || ''
        });
        state.resourceFinalizing = false;
        if (!result || !result.ok) {
            confirm.disabled = false;
            confirm.innerHTML = '<i class="fa-solid fa-check"></i> Aceptar';
            proposalMessage((result && result.message) || 'No se pudo finalizar el recurso.', 'error');
            return;
        }

        row.assignedResources = normalizeAssignedResources(result.assignments);
        closeResourceFinalization();
        renderAssignedResources();
        renderDispatch();
        renderIncidents();
        proposalMessage(`${result.callsign || callsign} ha transmitido la clave 6.`, 'exito');
    }

    function formatIncidentNoteDate(note) {
        const epoch = Number(note && note.createdAtEpoch);
        if (Number.isFinite(epoch) && epoch > 0) {
            return new Intl.DateTimeFormat('es-ES', {
                timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            }).format(new Date(epoch));
        }
        return String((note && note.createdAt) || '');
    }

    function incidentNoteRowsHtml(entries) {
        if (!entries.length) return '<tr><td colspan="4">Sin notas.</td></tr>';
        return entries.map((note, index) => `<tr data-note-id="${escapeHtml(note.id)}">
            <td>${index === 0 ? '▶' : ''}</td>
            <td title="${escapeHtml(note.text)}">${escapeHtml(note.text)}</td>
            <td>${escapeHtml(formatIncidentNoteDate(note))}</td>
            <td>${escapeHtml(note.author)}</td>
        </tr>`).join('');
    }

    function renderIncidentNotes() {
        const row = selectedRow();
        const entries = row ? normalizeIncidentNotes(row.incidentNotes) : [];
        const modalBody = document.getElementById('sitrem-notes-body');
        const operatorBody = document.getElementById('sitrem-operator-notes-body');
        const html = incidentNoteRowsHtml(entries);
        if (modalBody) modalBody.innerHTML = html;
        if (operatorBody) operatorBody.innerHTML = html;
    }

    function openIncidentNotes() {
        if (!selectedRow()) return;
        renderIncidentNotes();
        const modal = document.getElementById('sitrem-notes-modal');
        const field = document.getElementById('sitrem-note-text');
        if (modal) modal.classList.remove('hidden');
        if (field) {
            field.value = '';
            field.focus();
        }
    }

    function closeIncidentNotes() {
        const modal = document.getElementById('sitrem-notes-modal');
        const field = document.getElementById('sitrem-note-text');
        if (modal) modal.classList.add('hidden');
        if (field) field.value = '';
    }

    function renderIncidentAssociationRows() {
        const body = document.getElementById('sitrem-association-body');
        const confirm = document.getElementById('sitrem-association-confirm');
        if (!body) return;
        if (state.associationLoading) {
            body.innerHTML = '<tr><td colspan="5">Buscando incidentes relacionados...</td></tr>';
        } else if (!state.associationRows.length) {
            body.innerHTML = '<tr><td colspan="5">No se han encontrado incidentes relacionados.</td></tr>';
        } else {
            body.innerHTML = state.associationRows.map((incident, index) => `
                <tr data-association-incident-id="${escapeHtml(incident.sourceId)}" class="${state.selectedAssociationId === incident.sourceId ? 'selected' : ''}">
                    <td>${index === 0 ? '▶' : ''}</td>
                    <td>${escapeHtml(incident.displayId)}</td>
                    <td title="${escapeHtml(incident.address)}">${escapeHtml(incident.address)}</td>
                    <td title="${escapeHtml(incident.classification)}">${escapeHtml(incident.classification)}</td>
                    <td>${escapeHtml(incident.relation || 'RESULTADO DE BÚSQUEDA')}</td>
                </tr>
            `).join('');
        }
        if (confirm) confirm.disabled = !state.selectedAssociationId || state.associationLoading;
    }

    async function loadIncidentAssociationCandidates() {
        const row = selectedRow();
        const search = document.getElementById('sitrem-association-search');
        if (!row) return;
        state.associationLoading = true;
        state.selectedAssociationId = null;
        renderIncidentAssociationRows();
        const result = await post('sitremSummaSearchAssociatedIncidents', {
            id: row.sourceId,
            query: String(search && search.value || '').trim()
        });
        state.associationLoading = false;
        state.associationRows = result && result.ok && Array.isArray(result.rows)
            ? result.rows.map(item => ({
                sourceId: String(item.sourceId || ''),
                displayId: String(item.displayId || ''),
                address: String(item.address || ''),
                classification: String(item.classification || ''),
                relation: String(item.relation || '')
            })).filter(item => item.sourceId)
            : [];
        renderIncidentAssociationRows();
        const feedback = document.getElementById('sitrem-association-feedback');
        if (feedback) feedback.textContent = result && !result.ok ? String(result.message || 'No se pudo realizar la búsqueda.') : '';
    }

    async function openIncidentAssociation() {
        if (!selectedRow() || state.readOnly) return;
        await flushPendingEdits();
        const modal = document.getElementById('sitrem-associate-incidents-modal');
        const search = document.getElementById('sitrem-association-search');
        const reason = document.getElementById('sitrem-association-reason');
        const feedback = document.getElementById('sitrem-association-feedback');
        state.associationRows = [];
        state.selectedAssociationId = null;
        if (search) search.value = '';
        if (reason) reason.value = '';
        if (feedback) feedback.textContent = '';
        if (modal) modal.classList.remove('hidden');
        await loadIncidentAssociationCandidates();
        if (search) search.focus();
    }

    function closeIncidentAssociation() {
        window.clearTimeout(state.associationSearchTimer);
        state.associationRows = [];
        state.selectedAssociationId = null;
        state.associationLoading = false;
        const modal = document.getElementById('sitrem-associate-incidents-modal');
        if (modal) modal.classList.add('hidden');
    }

    async function confirmIncidentAssociation() {
        const row = selectedRow();
        const reason = document.getElementById('sitrem-association-reason');
        const confirm = document.getElementById('sitrem-association-confirm');
        const feedback = document.getElementById('sitrem-association-feedback');
        const targetId = String(state.selectedAssociationId || '');
        const reasonValue = String(reason && reason.value || '');
        if (!row || !targetId) return;
        if (!reasonValue) {
            if (feedback) feedback.textContent = 'Selecciona el motivo de la asociación.';
            if (reason) reason.focus();
            return;
        }
        if (confirm) confirm.disabled = true;
        if (feedback) feedback.textContent = 'Guardando asociación...';
        const result = await post('sitremSummaAssociateIncidents', {
            id: row.sourceId,
            targetId,
            reason: reasonValue,
            operatorTip: state.session.tip || ''
        });
        if (!result || !result.ok) {
            if (feedback) feedback.textContent = String(result && result.message || 'No se pudo asociar el incidente.');
            if (confirm) confirm.disabled = false;
            return;
        }
        const observations = String(result.observations || '');
        const updatedIds = Array.isArray(result.incidentIds) ? result.incidentIds : [row.sourceId, targetId];
        updatedIds.forEach(incidentId => applyCallDetailsUpdate(incidentId, { observations }));
        row.observations = observations;
        setFieldValue('sitrem-call-observations', observations);
        closeIncidentAssociation();
        proposalMessage(result.message || 'Incidentes asociados y observaciones sincronizadas.', 'exito');
    }

    function applyIncidentNotes(incidentId, entries) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        row.incidentNotes = normalizeIncidentNotes(entries);
        if (state.selectedCallId === row.sourceId) renderIncidentNotes();
    }

    async function saveIncidentNote() {
        let row = selectedRow();
        const field = document.getElementById('sitrem-note-text');
        const button = document.getElementById('sitrem-save-note');
        const text = String(field && field.value || '').trim();
        if (!row || !field || !button || button.disabled) return;
        if (!text) {
            proposalMessage('Escribe el contenido de la nota.', 'error');
            field.focus();
            return;
        }

        button.disabled = true;
        const result = await post('sitremNoteAction', {
            id: row.sourceId,
            sourceId: row.sourceId,
            displayId: row.displayId,
            text: text.slice(0, 1000),
            author: state.session.tip || ''
        });
        if (!result || !result.ok) {
            button.disabled = false;
            proposalMessage((result && result.message) || 'No se pudo guardar la nota.', 'error');
            return;
        }
        button.disabled = false;
        applyIncidentNotes(row.sourceId, result.notes || []);
        field.value = '';
        field.focus();
        proposalMessage('Nota guardada.', 'exito');
    }

    function patientById(patientId) {
        const row = selectedRow();
        if (!row) return null;
        return normalizeIncidentPatients(row.incidentPatients).find(patient => patient.id === String(patientId || '')) || null;
    }

    function resetPatientEditor(showForm = false, patient = null) {
        const form = document.getElementById('sitrem-patient-form');
        const empty = document.getElementById('sitrem-patient-empty');
        const saveButton = document.getElementById('sitrem-save-patient');
        const deleteButton = document.getElementById('sitrem-delete-patient');
        const values = {
            'sitrem-patient-id': patient ? patient.id : '',
            'sitrem-patient-name': patient ? patient.name : '',
            'sitrem-patient-surname-one': patient ? patient.surnameOne : '',
            'sitrem-patient-surname-two': patient ? patient.surnameTwo : '',
            'sitrem-patient-dni': patient ? patient.dni : '',
            'sitrem-patient-phone': patient ? patient.phone : '',
            'sitrem-patient-age': patient ? patient.age : '',
            'sitrem-patient-age-unit': patient ? patient.ageUnit : 'AÑOS',
            'sitrem-patient-code': patient ? patient.affectedCode : '',
            'sitrem-patient-description': patient ? patient.description : ''
        };
        Object.entries(values).forEach(([id, value]) => setFieldValue(id, value));
        document.querySelectorAll('input[name="sitrem-patient-sex"]').forEach(input => {
            input.checked = Boolean(patient && input.value === patient.sex);
        });
        if (form) form.classList.toggle('hidden', !showForm);
        if (empty) empty.classList.toggle('hidden', showForm);
        if (saveButton) saveButton.disabled = !showForm;
        if (deleteButton) deleteButton.disabled = !showForm || !patient;
        state.selectedPatientId = patient ? patient.id : null;
        renderIncidentPatientsTable();
    }

    function openPatients() {
        if (!selectedRow()) return;
        closePatientContextMenu();
        const modal = document.getElementById('sitrem-patients-modal');
        resetPatientEditor(false, null);
        if (modal) modal.classList.remove('hidden');
    }

    function closePatients() {
        closePatientContextMenu();
        const modal = document.getElementById('sitrem-patients-modal');
        if (modal) modal.classList.add('hidden');
        resetPatientEditor(false, null);
    }

    function startNewPatient() {
        resetPatientEditor(true, null);
        const name = document.getElementById('sitrem-patient-name');
        if (name) name.focus();
    }

    function editIncidentPatient(patientId) {
        const patient = patientById(patientId);
        if (!patient) return;
        closePatientContextMenu();
        const modal = document.getElementById('sitrem-patients-modal');
        if (modal) modal.classList.remove('hidden');
        resetPatientEditor(true, patient);
    }

    function applyIncidentPatients(incidentId, patients) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        row.incidentPatients = normalizeIncidentPatients(patients);
        if (state.selectedPatientId && !row.incidentPatients.some(patient => patient.id === state.selectedPatientId)) {
            state.selectedPatientId = null;
        }
        if (state.selectedCallId === row.sourceId) renderIncidentPatientsTable();
    }

    async function saveIncidentPatient() {
        const row = selectedRow();
        const button = document.getElementById('sitrem-save-patient');
        const nameField = document.getElementById('sitrem-patient-name');
        if (!row || !button || !nameField || button.disabled) return;
        const name = upper(nameField.value).trim();
        if (!name) {
            proposalMessage('Debes indicar el nombre del paciente.', 'error');
            nameField.focus();
            return;
        }

        const ageField = document.getElementById('sitrem-patient-age');
        const age = String(ageField && ageField.value || '').replace(/\D/g, '').slice(0, 3);
        const patientId = String(document.getElementById('sitrem-patient-id')?.value || `patient-${Date.now()}-${Math.floor(Math.random() * 10000)}`);
        const patientPayload = {
            id: row.sourceId,
            sourceId: row.sourceId,
            displayId: row.displayId,
            patientId,
            name,
            surnameOne: upper(document.getElementById('sitrem-patient-surname-one')?.value || '').trim(),
            surnameTwo: upper(document.getElementById('sitrem-patient-surname-two')?.value || '').trim(),
            dni: sanitizeDni(document.getElementById('sitrem-patient-dni')?.value || ''),
            phone: String(document.getElementById('sitrem-patient-phone')?.value || '').trim(),
            age,
            ageUnit: upper(document.getElementById('sitrem-patient-age-unit')?.value || 'AÑOS'),
            sex: upper(document.querySelector('input[name="sitrem-patient-sex"]:checked')?.value || ''),
            description: String(document.getElementById('sitrem-patient-description')?.value || '').trim(),
            operatorTip: state.session.tip || ''
        };
        button.disabled = true;
        const result = await post('sitremPatientAction', { ...patientPayload, action: 'save' });
        button.disabled = false;
        if (!result || !result.ok) {
            proposalMessage((result && result.message) || 'No se pudo guardar el paciente.', 'error');
            return;
        }

        let savedPatients = Array.isArray(result.patients)
            ? normalizeIncidentPatients(result.patients)
            : normalizeIncidentPatients(row.incidentPatients);
        const savedId = String(result.patientId || patientId);
        if (!Array.isArray(result.patients)) {
            const previousIndex = savedPatients.findIndex(patient => patient.id === savedId);
            const previousPatient = previousIndex >= 0 ? savedPatients[previousIndex] : {};
            const savedPatient = { ...previousPatient, ...patientPayload, id: savedId };
            if (previousIndex >= 0) savedPatients[previousIndex] = savedPatient;
            else savedPatients.push(savedPatient);
        }
        applyIncidentPatients(row.sourceId, savedPatients);
        closePatients();
        setResourceSubview('patients');
        proposalMessage('Paciente guardado en el incidente.', 'exito');
    }

    async function deleteIncidentPatient() {
        const row = selectedRow();
        const patientId = String(document.getElementById('sitrem-patient-id')?.value || state.selectedPatientId || '');
        const button = document.getElementById('sitrem-delete-patient');
        if (!row || !patientId || !button || button.disabled) return;
        button.disabled = true;
        const result = await post('sitremPatientAction', {
            id: row.sourceId,
            sourceId: row.sourceId,
            displayId: row.displayId,
            action: 'delete',
            patientId,
            operatorTip: state.session.tip || ''
        });
        if (!result || !result.ok) {
            button.disabled = false;
            proposalMessage((result && result.message) || 'No se pudo eliminar el paciente.', 'error');
            return;
        }
        const remainingPatients = Array.isArray(result.patients)
            ? result.patients
            : normalizeIncidentPatients(row.incidentPatients).filter(patient => patient.id !== patientId);
        applyIncidentPatients(row.sourceId, remainingPatients);
        resetPatientEditor(false, null);
        proposalMessage('Paciente eliminado del incidente.', 'exito');
    }

    function formatProposalDate(proposal) {
        const epoch = Number(proposal && proposal.createdAtEpoch);
        if (Number.isFinite(epoch) && epoch > 0) {
            return new Intl.DateTimeFormat('es-ES', {
                timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            }).format(new Date(epoch));
        }
        return String((proposal && proposal.createdAt) || '');
    }

    function formatCancellationTime(proposal) {
        if (!proposal || !proposal.cancelled) return '';
        const epoch = Number(proposal.cancelledAtEpoch);
        if (Number.isFinite(epoch) && epoch > 0) {
            return new Intl.DateTimeFormat('es-ES', {
                timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            }).format(new Date(epoch));
        }
        return String(proposal.cancelledAt || '');
    }

    function proposalRowsHtml(proposals, finalView) {
        if (!proposals.length) {
            return `<tr><td colspan="${finalView ? 6 : 5}">Sin recursos propuestos.</td></tr>`;
        }
        return proposals.map((proposal, index) => {
            const selected = !finalView && state.selectedProposalIds.has(proposal.id);
            const pointer = finalView ? (index === 0 ? '▶' : '') : (selected ? '▶' : '');
            const cancelled = formatCancellationTime(proposal);
            if (finalView) {
                return `<tr data-proposal-id="${escapeHtml(proposal.id)}">
                    <td>${pointer}</td><td>${escapeHtml(proposal.resourceType)}</td><td>${escapeHtml(proposal.priority)}</td>
                    <td>${escapeHtml(formatProposalDate(proposal))}</td><td>${escapeHtml(proposal.proposedBy)}</td>
                    <td>${cancelled}</td>
                </tr>`;
            }
            return `<tr data-proposal-id="${escapeHtml(proposal.id)}" class="${selected ? 'selected' : ''}">
                <td>${pointer}</td><td>${escapeHtml(proposal.resourceType)}</td><td>${escapeHtml(formatProposalDate(proposal))}</td>
                <td>${escapeHtml(proposal.proposedBy)}</td><td>${cancelled}</td>
            </tr>`;
        }).join('');
    }

    function renderResourceProposals() {
        const row = selectedRow();
        const proposals = row ? normalizeResourceProposals(row.resourceProposals) : [];
        const modalBody = document.getElementById('sitrem-resource-proposals-body');
        const finalBody = document.getElementById('sitrem-final-resource-proposals');
        const deleteButton = document.getElementById('sitrem-delete-resource-proposal');
        if (modalBody) modalBody.innerHTML = proposalRowsHtml(proposals, false);
        if (finalBody) finalBody.innerHTML = proposalRowsHtml(proposals, true);
        if (deleteButton) {
            const selected = proposals.filter(proposal => state.selectedProposalIds.has(proposal.id) && !proposal.cancelled);
            deleteButton.disabled = selected.length === 0;
        }
    }

    function openResourceProposals() {
        if (!selectedRow()) return;
        state.selectedProposalIds.clear();
        renderResourceProposals();
        const priority = document.getElementById('sitrem-resource-proposal-priority');
        if (priority) priority.value = '0';
        const modal = document.getElementById('sitrem-resource-proposals-modal');
        if (modal) modal.classList.remove('hidden');
    }

    function closeResourceProposals() {
        const modal = document.getElementById('sitrem-resource-proposals-modal');
        if (modal) modal.classList.add('hidden');
        state.selectedProposalIds.clear();
    }

    function applyResourceProposals(incidentId, proposals) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        row.resourceProposals = mergeResourceProposals(row.sourceId, proposals);
        storeResourceProposals(row.sourceId, row.resourceProposals);
        const activeProposal = row.resourceProposals
            .filter(proposal => !proposal.cancelled)
            .sort((left, right) => Number(left.priority) - Number(right.priority))[0];
        if (activeProposal && tipOnly(activeProposal.proposedBy)) {
            const medicalTip = tipOnly(activeProposal.proposedBy);
            const proposalPriority = ['0', '1', '2', '3'].includes(String(activeProposal.priority))
                ? String(activeProposal.priority)
                : row.medicalPriority;
            row.medicalIncident = medicalTip;
            row.medicalInitial = medicalTip;
            row.medicalValidator = medicalTip;
            row.medicalPriority = proposalPriority;
            row.priority = proposalPriority;
            if (state.selectedCallId === row.sourceId) {
                setFieldValue('sitrem-call-medical-initial', medicalTip);
                setFieldValue('sitrem-call-medical-validator', medicalTip);
                setMedicalPriority(proposalPriority);
            }
        }
        const validProposalIds = new Set(row.resourceProposals
            .filter(proposal => !proposal.cancelled)
            .map(proposal => proposal.id));
        state.selectedProposalIds = new Set(Array.from(state.selectedProposalIds)
            .filter(proposalId => validProposalIds.has(proposalId)));
        renderIncidents();
        renderDispatch();
        if (state.selectedCallId === row.sourceId) renderResourceProposals();
    }

    function proposalMessage(message, type) {
        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion(message, type || 'error');
        }
    }

    async function insertResourceProposal() {
        const row = selectedRow();
        const resourceType = document.getElementById('sitrem-resource-proposal-type');
        const priority = document.getElementById('sitrem-resource-proposal-priority');
        const button = document.getElementById('sitrem-insert-resource-proposal');
        if (!row || !resourceType || !priority || !button || button.disabled) return;
        button.disabled = true;
        await flushPendingEdits();

        const proposedBy = state.session.tip || state.session.plate || '----';
        const localProposal = {
            id: `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            resourceType: resourceType.value,
            priority: priority.value,
            createdAtEpoch: Date.now(),
            proposedBy,
            cancelled: false,
            cancellationReason: ''
        };
        row.resourceProposals = [localProposal, ...normalizeResourceProposals(row.resourceProposals)];
        storeResourceProposals(row.sourceId, row.resourceProposals);
        row.pending = false;
        row.sitremStatus = 'EN TIEMPO DE ACTIVACIÓN';
        row.medicalPriority = priority.value;
        row.priority = priority.value;
        row.medicalIncident = tipOnly(proposedBy);
        row.medicalInitial = tipOnly(proposedBy);
        row.medicalValidator = tipOnly(proposedBy);
        setMedicalPriority(priority.value);
        setCallStatus('EN TIEMPO DE ACTIVACIÓN');
        setFieldValue('sitrem-call-medical-initial', row.medicalInitial);
        setFieldValue('sitrem-call-medical-validator', row.medicalValidator);
        renderIncidents();
        state.selectedProposalIds.clear();
        renderResourceProposals();
        closeResourceProposals();
        switchClassificationTab('final-medical');
        proposalMessage('Propuesta añadida a la clasificación final.', 'exito');

        void post('sitremProposalAction', {
            action: 'add',
            id: row.sourceId,
            proposalId: localProposal.id,
            resourceType: resourceType.value,
            priority: priority.value,
            proposedBy
        });
        button.disabled = false;
    }

    async function deleteResourceProposal() {
        const row = selectedRow();
        const button = document.getElementById('sitrem-delete-resource-proposal');
        if (!row || !button || button.disabled) return;
        const selectedIds = new Set(state.selectedProposalIds);
        const proposals = normalizeResourceProposals(row.resourceProposals);
        const selected = proposals.filter(proposal => selectedIds.has(proposal.id) && !proposal.cancelled);
        if (!selected.length) return;

        const cancelledAtEpoch = Date.now();
        const cancelledAt = madridDateTime().time;
        row.resourceProposals = proposals.map(proposal => {
            if (!selectedIds.has(proposal.id) || proposal.cancelled) return proposal;
            return {
                ...proposal,
                cancelled: true,
                cancellationReason: '',
                cancelledAtEpoch,
                cancelledAt
            };
        });
        const hasActiveProposal = row.resourceProposals.some(item => !item.cancelled);
        if (!hasActiveProposal && !normalizeAssignedResources(row.assignedResources).length) {
            row.pending = true;
            row.sitremStatus = 'PENDIENTE';
            setCallStatus('PENDIENTE');
            renderIncidents();
        }
        storeResourceProposals(row.sourceId, row.resourceProposals);
        state.selectedProposalIds.clear();
        renderResourceProposals();
        proposalMessage(selected.length === 1
            ? 'Propuesta de recurso cancelada.'
            : `${selected.length} propuestas de recurso canceladas.`, 'exito');

        const result = await post('sitremProposalAction', {
            action: 'remove',
            id: row.sourceId,
            proposalIds: selected.map(proposal => proposal.id),
            cancelledAtEpoch
        });
        if (!result || !result.ok) {
            proposalMessage((result && result.message) || 'No se pudo guardar la cancelacion.', 'error');
        }
    }

    function applyMedicalUpdate(incidentId, data) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        const medicalClassification = upper(data.classification || '');
        const medicalPriority = ['0', '1', '2', '3'].includes(String(data.priority)) ? String(data.priority) : '2';
        row.medicalClassification = medicalClassification;
        row.medicalPriority = medicalPriority;
        row.medicalResolution = String(data.resolution ?? row.medicalResolution ?? '');
        row.medicalCause = upper(data.cause ?? row.medicalCause ?? '');
        row.medicalIncident = String(data.medicalIncident || row.medicalIncident || '');
        row.medicalInitial = String(data.medicalInitial || data.medicalIncident || row.medicalInitial || row.medicalIncident || '');
        row.medicalValidator = String(data.medicalValidator || data.medicalIncident || row.medicalValidator || row.medicalInitial || '');
        if (medicalClassification) row.operatorClassification = medicalClassification;
        row.classification = medicalClassification || row.operatorClassification;
        row.priority = medicalPriority;
        renderIncidents();
        renderDispatch();
        if (state.selectedCallId === row.sourceId && !callEditorHasFocus()) {
            setFieldValue('sitrem-call-medical-initial', row.medicalInitial);
            setFieldValue('sitrem-call-medical-validator', row.medicalValidator);
            setFieldValue('sitrem-medical-consultation', row.medicalClassification);
            if (medicalClassification) setFieldValue('sitrem-operator-consultation', medicalClassification);
            setFieldValue('sitrem-medical-resolution', row.medicalResolution);
            setFieldValue('sitrem-operator-cause', row.medicalCause);
            setMedicalPriority(row.medicalPriority);
        }
    }

    function queueMedicalSave() {
        const row = selectedRow();
        const consultation = document.getElementById('sitrem-medical-consultation');
        const priority = document.getElementById('sitrem-medical-priority');
        const resolution = document.getElementById('sitrem-medical-resolution');
        const cause = document.getElementById('sitrem-operator-cause');
        if (!row || !consultation || !priority || !resolution || !cause) return;
        const payload = {
            id: row.sourceId,
            classification: upper(consultation.value),
            priority: priority.value,
            resolution: resolution.value.slice(0, 1000),
            cause: upper(cause.value).slice(0, 100),
            operatorTip: state.session.tip || ''
        };
        row.medicalClassification = payload.classification;
        row.medicalPriority = payload.priority;
        row.medicalResolution = payload.resolution;
        row.medicalCause = payload.cause;
        row.medicalIncident = state.session.tip || row.medicalIncident || '';
        if (payload.classification) row.operatorClassification = payload.classification;
        row.classification = payload.classification || row.operatorClassification;
        if (payload.classification) setFieldValue('sitrem-operator-consultation', payload.classification);
        row.priority = payload.priority;
        renderIncidents();
        state.pendingMedicalPayload = payload;
        clearTimeout(state.medicalSaveTimer);
        state.medicalSaveTimer = setTimeout(() => {
            if (state.pendingMedicalPayload === payload) state.pendingMedicalPayload = null;
            void trackWrite(post('sitremSummaUpdateMedical', payload));
        }, 600);
    }

    function applyCallDetailsUpdate(incidentId, data) {
        const row = state.rows.find(item => item.sourceId === String(incidentId || ''));
        if (!row) return;
        row.phone = String(data.phone ?? row.phone ?? '');
        row.placeType = upper(data.placeType ?? data.place_type ?? row.placeType ?? '');
        row.municipality = upper(data.municipality ?? row.municipality ?? '');
        row.district = upper(data.district ?? row.district ?? '');
        row.suh = upper(data.suh ?? row.suh ?? '');
        row.sue = upper(data.sue ?? row.sue ?? '');
        row.suhFinal = upper(data.suhFinal ?? data.suh_final ?? row.suhFinal ?? '');
        row.streetType = upper(data.streetType ?? data.street_type ?? row.streetType ?? '');
        row.streetName = upper(data.streetName ?? data.street_name ?? row.streetName ?? '');
        row.numberType = upper(data.numberType ?? data.number_type ?? row.numberType ?? 'NUM.');
        row.streetNumber = upper(data.streetNumber ?? data.street_number ?? row.streetNumber ?? '');
        row.block = upper(data.block ?? row.block ?? '');
        row.stair = upper(data.stair ?? row.stair ?? '');
        row.floor = upper(data.floor ?? row.floor ?? '');
        row.door = upper(data.door ?? row.door ?? '');
        row.address = upper(data.address ?? row.address ?? '');
        row.observations = String(data.observations ?? row.observations ?? '');
        row.locationObservations = String(data.locationObservations ?? data.location_observations ?? row.locationObservations ?? '');
        renderIncidents();
        renderDispatch();
        if (state.selectedCallId === row.sourceId && !callEditorHasFocus()) {
            setFieldValue('sitrem-call-origin-phone', row.phone);
            setFieldValue('sitrem-call-place-type', row.placeType);
            setFieldValue('sitrem-call-municipality', row.municipality);
            setFieldValue('sitrem-call-street-type', row.streetType);
            setFieldValue('sitrem-call-street-name', row.streetName);
            setFieldValue('sitrem-call-number-type', row.numberType || 'NUM.');
            setFieldValue('sitrem-call-street-number', row.streetNumber);
            setFieldValue('sitrem-call-block', row.block);
            setFieldValue('sitrem-call-stair', row.stair);
            setFieldValue('sitrem-call-floor', row.floor);
            setFieldValue('sitrem-call-door', row.door);
            setFieldValue('sitrem-call-district', row.district);
            setFieldValue('sitrem-call-suh', row.suh);
            setFieldValue('sitrem-call-sue', row.sue);
            setFieldValue('sitrem-call-suh-final', row.suhFinal);
            setFieldValue('sitrem-call-observations', row.observations);
            setFieldValue('sitrem-call-location-observations', row.locationObservations);
        }
    }

    function queueCallDetailsSave() {
        const row = selectedRow();
        if (!row) return;
        const phone = document.getElementById('sitrem-call-origin-phone');
        const placeType = document.getElementById('sitrem-call-place-type');
        const municipality = document.getElementById('sitrem-call-municipality');
        const streetType = document.getElementById('sitrem-call-street-type');
        const streetName = document.getElementById('sitrem-call-street-name');
        const numberType = document.getElementById('sitrem-call-number-type');
        const streetNumber = document.getElementById('sitrem-call-street-number');
        const block = document.getElementById('sitrem-call-block');
        const stair = document.getElementById('sitrem-call-stair');
        const floor = document.getElementById('sitrem-call-floor');
        const door = document.getElementById('sitrem-call-door');
        const district = document.getElementById('sitrem-call-district');
        const suh = document.getElementById('sitrem-call-suh');
        const sue = document.getElementById('sitrem-call-sue');
        const suhFinal = document.getElementById('sitrem-call-suh-final');
        const observations = document.getElementById('sitrem-call-observations');
        const locationObservations = document.getElementById('sitrem-call-location-observations');
        const normalizedStreetType = upper(streetType ? streetType.value : '').slice(0, 30);
        const normalizedStreetName = upper(streetName ? streetName.value : '').slice(0, 180);
        const normalizedNumberType = upper(numberType ? numberType.value : 'NUM.').slice(0, 10);
        const normalizedStreetNumber = upper(streetNumber ? streetNumber.value : '').slice(0, 30);
        const normalizedBlock = upper(block ? block.value : '').slice(0, 20);
        const normalizedStair = upper(stair ? stair.value : '').slice(0, 20);
        const normalizedFloor = upper(floor ? floor.value : '').slice(0, 20);
        const normalizedDoor = upper(door ? door.value : '').slice(0, 20);
        const address = formatIncidentAddress(
            normalizedStreetType,
            normalizedStreetName,
            normalizedNumberType,
            normalizedStreetNumber,
            normalizedBlock,
            normalizedStair,
            normalizedFloor,
            normalizedDoor
        );
        const payload = {
            id: row.sourceId,
            phone: phone ? phone.value.trim().slice(0, 30) : '',
            placeType: upper(placeType ? placeType.value : '').slice(0, 50),
            municipality: upper(municipality ? municipality.value : '').slice(0, 100),
            district: upper(district ? district.value : '').slice(0, 100),
            suh: upper(suh ? suh.value : '').slice(0, 150),
            sue: upper(sue ? sue.value : '').slice(0, 150),
            suhFinal: upper(suhFinal ? suhFinal.value : '').slice(0, 150),
            streetType: normalizedStreetType,
            streetName: normalizedStreetName,
            numberType: normalizedNumberType,
            streetNumber: normalizedStreetNumber,
            block: normalizedBlock,
            stair: normalizedStair,
            floor: normalizedFloor,
            door: normalizedDoor,
            address: address.slice(0, 255),
            observations: observations ? observations.value.slice(0, 1200) : '',
            locationObservations: locationObservations ? locationObservations.value.slice(0, 500) : ''
        };
        row.phone = payload.phone;
        row.placeType = payload.placeType;
        row.municipality = payload.municipality;
        row.district = payload.district;
        row.suh = payload.suh;
        row.sue = payload.sue;
        row.suhFinal = payload.suhFinal;
        row.streetType = payload.streetType;
        row.streetName = payload.streetName;
        row.numberType = payload.numberType;
        row.streetNumber = payload.streetNumber;
        row.block = payload.block;
        row.stair = payload.stair;
        row.floor = payload.floor;
        row.door = payload.door;
        row.address = payload.address;
        row.observations = payload.observations;
        row.locationObservations = payload.locationObservations;
        renderIncidents();
        renderDispatch();
        state.pendingCallDetailsPayload = payload;
        clearTimeout(state.callDetailsSaveTimer);
        state.callDetailsSaveTimer = setTimeout(() => {
            if (state.pendingCallDetailsPayload === payload) state.pendingCallDetailsPayload = null;
            void trackWrite(post('sitremSummaUpdateCallDetails', payload));
        }, 500);
    }

    async function flushPendingEdits() {
        const requests = [];
        if (state.pendingMedicalPayload) {
            clearTimeout(state.medicalSaveTimer);
            requests.push(trackWrite(post('sitremSummaUpdateMedical', state.pendingMedicalPayload)));
            state.pendingMedicalPayload = null;
        }
        if (state.pendingCallDetailsPayload) {
            clearTimeout(state.callDetailsSaveTimer);
            requests.push(trackWrite(post('sitremSummaUpdateCallDetails', state.pendingCallDetailsPayload)));
            state.pendingCallDetailsPayload = null;
        }
        const inFlight = Array.from(state.inFlightWrites);
        if (!requests.length && !inFlight.length) return;
        await Promise.all(Array.from(new Set([...requests, ...inFlight])));
    }

    async function refreshIncidents() {
        const archiveView = document.getElementById('sitrem-archive-view');
        if (state.readOnly || (archiveView && !archiveView.classList.contains('hidden'))) {
            const selectedId = state.selectedCallId;
            await loadClosedIncidents();
            if (selectedId) {
                const archived = state.closedRows.find(row => row.sourceId === selectedId);
                if (archived) showCallDetail(archived, { readOnly: true });
            }
            return;
        }
        await flushPendingEdits();
        await loadIncidents();
    }

    async function leaveIncidentPresence() {
        if (!state.activePresenceId) return;
        state.activePresenceId = null;
        await post('sitremSummaLeaveIncident');
    }

    async function enterIncidentPresence(row) {
        if (!row || !row.sourceId || state.activePresenceId === row.sourceId) return;
        if (state.activePresenceId) await leaveIncidentPresence();
        state.activePresenceId = row.sourceId;
        if (upper(row.incidentAgency || '').includes('112')) {
            row.operator = tipOnly(row.operator || '') || 'APP CIVIL';
        } else if (state.session.tip) row.operator = state.session.tip;
        row.sitremStatus = normalizeAssignedResources(row.assignedResources).length
            ? 'ACTIVO'
            : 'EN TIEMPO DE ACTIVACIÓN';
        setCallStatus(row.sitremStatus);
        renderIncidents();
        await post('sitremSummaEnterIncident', { id: row.sourceId, operatorTip: state.session.tip || '' });
    }

    function closeFileMenu() {
        document.querySelectorAll('.sitrem-menu-dropdown').forEach(dropdown => dropdown.classList.add('hidden'));
    }

    function setCallReadOnly(enabled) {
        const callView = document.getElementById('sitrem-summa-call-view');
        const banner = document.getElementById('sitrem-readonly-banner');
        state.readOnly = enabled === true;
        if (!callView) return;
        callView.classList.toggle('sitrem-readonly', state.readOnly);
        if (banner) banner.classList.toggle('hidden', !state.readOnly);

        callView.querySelectorAll('input, select, textarea, button').forEach(control => {
            const canNavigate = control.matches('[data-sitrem-classification-tab], [data-sitrem-resource-view], #sitrem-call-close');
            if (state.readOnly && !canNavigate) {
                if (!control.disabled) {
                    control.dataset.sitremReadonlyDisabled = '1';
                    control.disabled = true;
                }
            } else if (!state.readOnly && control.dataset.sitremReadonlyDisabled === '1') {
                control.disabled = false;
                delete control.dataset.sitremReadonlyDisabled;
            }
        });
    }

    function renderClosedIncidents() {
        const body = document.getElementById('sitrem-archive-body');
        const count = document.getElementById('sitrem-archive-count');
        if (!body || !count) return;
        const rows = state.closedRows
            .sort((left, right) =>
                Number(right.closedAtEpoch || 0) - Number(left.closedAtEpoch || 0)
                || compareIncidentNumbersDescending(left, right)
            );
        count.textContent = String(state.archiveTotal);
        body.innerHTML = rows.length ? rows.map((row, index) => `
            <tr data-closed-incident-id="${escapeHtml(row.sourceId)}">
                <td class="sitrem-row-arrow">${index === 0 ? '▶' : ''}</td>
                <td>${escapeHtml(row.displayId || '')}</td>
                <td>${escapeHtml(row.date || '')}</td>
                <td>${escapeHtml(row.time || '--:--:--')}</td>
                <td title="${escapeHtml(row.classification || '')}">${escapeHtml(row.classification || '')}</td>
                <td title="${escapeHtml(row.municipality || '')}">${escapeHtml(row.municipality || '')}</td>
                <td title="${escapeHtml(incidentFullAddress(row))}">${escapeHtml(incidentFullAddress(row))}</td>
                <td>${escapeHtml(row.operator || '')}</td>
                <td>${escapeHtml(row.medicalIncident || '')}</td>
                <td>${escapeHtml(row.closedBy || '')}</td>
                <td>${escapeHtml(row.closedAt || '')}</td>
            </tr>
        `).join('') : '<tr class="sitrem-empty-row"><td colspan="11">No hay incidentes cerrados.</td></tr>';
        const label = document.getElementById('sitrem-archive-page-label');
        const previous = document.getElementById('sitrem-archive-page-prev');
        const next = document.getElementById('sitrem-archive-page-next');
        if (label) label.textContent = `Página ${state.archivePage} de ${state.archiveTotalPages}`;
        if (previous) previous.disabled = state.archiveLoading || state.archivePage <= 1;
        if (next) next.disabled = state.archiveLoading || state.archivePage >= state.archiveTotalPages;
    }

    async function loadClosedIncidents(page = state.archivePage) {
        if (!state.authenticated || state.archiveLoading) return;
        state.archivePage = Math.max(1, Number(page) || 1);
        state.archiveLoading = true;
        const body = document.getElementById('sitrem-archive-body');
        if (body) body.innerHTML = '<tr class="sitrem-empty-row"><td colspan="11">Cargando archivo...</td></tr>';
        const search = document.getElementById('sitrem-archive-search');
        const result = await post('sitremSummaClosedIncidents', {
            page: state.archivePage,
            search: search ? search.value.trim() : ''
        });
        state.archiveLoading = false;
        if (!result || !result.ok) {
            if (body) body.innerHTML = `<tr class="sitrem-empty-row"><td colspan="11">${escapeHtml((result && result.message) || 'No se pudo cargar el archivo.')}</td></tr>`;
            return;
        }
        state.closedRows = (Array.isArray(result.rows) ? result.rows : [])
            .map(normalizeServerIncident)
            .filter(row => row.relevant && row.closed);
        state.archivePage = Math.max(1, Number(result.page) || 1);
        state.archivePageSize = Math.max(1, Number(result.pageSize) || 25);
        state.archiveTotal = Math.max(0, Number(result.total) || 0);
        state.archiveTotalPages = Math.max(1, Number(result.totalPages) || 1);
        renderClosedIncidents();
    }

    async function showClosedIncidentArchive() {
        await flushPendingEdits();
        await leaveIncidentPresence();
        const listView = document.getElementById('sitrem-summa-list-view');
        const callView = document.getElementById('sitrem-summa-call-view');
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const archiveView = document.getElementById('sitrem-archive-view');
        const title = document.getElementById('sitrem-summa-window-title');
        releaseDispatchReservations();
        closeResourceProposals();
        closeIncidentNotes();
        closeIncidentAssociation();
        closePatients();
        closeResourceFinalization();
        closeDispatchFilter();
        closeIncidentDialog();
        closeAutocompleteMenu();
        setCallReadOnly(false);
        if (listView) listView.classList.add('hidden');
        if (callView) callView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.add('hidden');
        if (archiveView) archiveView.classList.remove('hidden');
        if (title) title.textContent = 'SITREM™ Formulario principal - [Incidentes cerrados]';
        state.selectedCallId = null;
        state.archivePage = 1;
        document.querySelectorAll('[data-sitrem-view]').forEach(button => button.classList.remove('active'));
        closeFileMenu();
        await loadClosedIncidents();
    }

    function closeIncidentDialog() {
        const modal = document.getElementById('sitrem-close-incident-modal');
        const confirm = document.getElementById('sitrem-close-incident-confirm');
        if (modal) modal.classList.add('hidden');
        if (confirm && !state.incidentClosingId && !state.incidentReopeningId) {
            confirm.disabled = false;
            confirm.innerHTML = '<i class="fa-solid fa-box-archive"></i> Cerrar incidente';
        }
    }

    function openIncidentCloseDialog() {
        const row = selectedRow();
        const modal = document.getElementById('sitrem-close-incident-modal');
        const title = document.getElementById('sitrem-close-incident-title');
        const message = document.getElementById('sitrem-close-incident-message');
        const confirm = document.getElementById('sitrem-close-incident-confirm');
        if (!row || !modal || !confirm) return;
        if (row.closed === true) {
            if (title) title.textContent = 'Reabrir incidente';
            if (message) message.textContent = 'El incidente volverá al listado y podrá modificarse de nuevo.';
            confirm.innerHTML = '<i class="fa-solid fa-arrow-rotate-left"></i> Reabrir incidente';
            modal.classList.remove('hidden');
            return;
        }
        if (state.readOnly) return;
        const active = activeAssignedResources(row);
        if (active.length) {
            proposalMessage(`Finaliza primero los recursos abiertos: ${active.map(item => item.callsign).join(', ')}.`, 'error');
            updateCloseIncidentAvailability(row);
            return;
        }
        if (title) title.textContent = 'Cerrar incidente';
        if (message) message.textContent = 'El incidente pasará al archivo y quedará disponible únicamente en modo lectura.';
        confirm.innerHTML = '<i class="fa-solid fa-box-archive"></i> Cerrar incidente';
        modal.classList.remove('hidden');
    }

    async function reopenSelectedIncident() {
        const row = state.closedRows.find(item => item.sourceId === state.selectedCallId);
        const confirm = document.getElementById('sitrem-close-incident-confirm');
        if (!row || !row.closed || !confirm || confirm.disabled || state.incidentReopeningId) return;
        state.incidentReopeningId = row.sourceId;
        confirm.disabled = true;
        confirm.textContent = 'Reabriendo...';
        const result = await post('sitremSummaReopenIncident', {
            id: row.sourceId,
            operatorTip: state.session.tip || ''
        });
        if (!result || !result.ok) {
            state.incidentReopeningId = null;
            confirm.disabled = false;
            confirm.innerHTML = '<i class="fa-solid fa-arrow-rotate-left"></i> Reabrir incidente';
            proposalMessage((result && result.message) || 'No se pudo reabrir el incidente.', 'error');
            return;
        }

        const reopenedIncident = normalizeServerIncident(result.incident || {
            ...row,
            closed: false,
            closedAt: '',
            closedAtEpoch: 0,
            closedBy: ''
        });
        state.closedRows = state.closedRows.filter(item => item.sourceId !== row.sourceId);
        state.rows = [
            reopenedIncident,
            ...state.rows.filter(item => item.sourceId !== reopenedIncident.sourceId)
        ];
        state.incidentReopeningId = null;
        closeIncidentDialog();
        renderClosedIncidents();
        renderIncidents();
        renderDispatch();
        showCallDetail(reopenedIncident);
        proposalMessage(`Incidente ${reopenedIncident.displayId || row.displayId} reabierto.`, 'exito');
    }

    async function confirmIncidentArchiveAction() {
        const row = selectedRow();
        if (row && row.closed === true) await reopenSelectedIncident();
        else await closeSelectedIncident();
    }

    async function closeSelectedIncident() {
        const row = state.rows.find(item => item.sourceId === state.selectedCallId);
        const confirm = document.getElementById('sitrem-close-incident-confirm');
        if (!row || row.closed || !confirm || confirm.disabled || state.incidentClosingId) return;
        const active = activeAssignedResources(row);
        if (active.length) {
            closeIncidentDialog();
            updateCloseIncidentAvailability(row);
            proposalMessage(`Finaliza primero los recursos abiertos: ${active.map(item => item.callsign).join(', ')}.`, 'error');
            return;
        }
        state.incidentClosingId = row.sourceId;
        confirm.disabled = true;
        confirm.textContent = 'Cerrando...';
        await flushPendingEdits();
        const result = await post('sitremSummaCloseIncident', {
            id: row.sourceId,
            operatorTip: state.session.tip || ''
        });
        if (!result || !result.ok) {
            state.incidentClosingId = null;
            confirm.disabled = false;
            confirm.innerHTML = '<i class="fa-solid fa-box-archive"></i> Cerrar incidente';
            proposalMessage((result && result.message) || 'No se pudo cerrar el incidente.', 'error');
            return;
        }

        const closedIncident = normalizeServerIncident(result.incident || {
            ...row,
            closed: true,
            sitremStatus: 'CERRADO',
            closedBy: state.session.tip || ''
        });
        state.rows = state.rows.filter(item => item.sourceId !== row.sourceId);
        state.closedRows = [
            closedIncident,
            ...state.closedRows.filter(item => item.sourceId !== closedIncident.sourceId)
        ];
        state.activePresenceId = null;
        state.selectedCallId = null;
        state.incidentClosingId = null;
        closeIncidentDialog();
        renderIncidents();
        proposalMessage(`Incidente ${closedIncident.displayId || row.displayId} archivado.`, 'exito');
        await showClosedIncidentArchive();
    }

    function showIncidentList({ leavePresence = true } = {}) {
        const listView = document.getElementById('sitrem-summa-list-view');
        const callView = document.getElementById('sitrem-summa-call-view');
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const archiveView = document.getElementById('sitrem-archive-view');
        const title = document.getElementById('sitrem-summa-window-title');
        if ((dispatchView && !dispatchView.classList.contains('hidden')) || state.selectedDispatchCallsigns.size > 0) {
            releaseDispatchReservations();
        }
        if (leavePresence) void flushPendingEdits().then(leaveIncidentPresence);
        if (listView) listView.classList.remove('hidden');
        if (callView) callView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.add('hidden');
        if (archiveView) archiveView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.remove('sitrem-resources-only');
        setCallReadOnly(false);
        state.dispatchResourcesOnly = false;
        if (title) title.textContent = 'SITREM™ Formulario principal - [Listado de Incidentes]';
        document.querySelectorAll('[data-sitrem-view]').forEach(button => {
            button.classList.toggle('active', button.dataset.sitremView === 'calls');
        });
        closeResourceProposals();
        closeIncidentNotes();
        closePatients();
        closeResourceFinalization();
        closeDispatchFilter();
        closeIncidentDialog();
        closeFileMenu();
        state.selectedCallId = null;
        const newIncidentButton = document.getElementById('sitrem-new-incident');
        if (newIncidentButton) newIncidentButton.disabled = false;
    }

    function showCallDetail(row, options = {}) {
        if (document.body.dataset.mdtProgram === 'summaApp') {
            const field = document.getElementById('sitrem-call-origin-phone');
            if (field && !document.getElementById('ops-summa-recall')) {
                const recall = document.createElement('button');
                recall.id = 'ops-summa-recall';
                recall.type = 'button';
                recall.textContent = 'Rellamar';
                recall.onclick = () => window.parent.openPhone(field.value);
                field.after(recall);
            }
        }
        if (!row) return;
        closeIncidentAssociation();
        const readOnly = options.readOnly === true || row.closed === true;
        const listView = document.getElementById('sitrem-summa-list-view');
        const callView = document.getElementById('sitrem-summa-call-view');
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const archiveView = document.getElementById('sitrem-archive-view');
        const title = document.getElementById('sitrem-summa-window-title');
        if (options.preserveDispatchReservations !== true
            && ((dispatchView && !dispatchView.classList.contains('hidden')) || state.selectedDispatchCallsigns.size > 0)) {
            releaseDispatchReservations();
        }
        const location = parseIncidentAddress(row.address, row.municipality);
        state.selectedCallId = row.sourceId;
        closeFileMenu();
        closeIncidentDialog();
        closeResourceFinalization();
        setCallReadOnly(false);
        if (readOnly) void leaveIncidentPresence();
        else void enterIncidentPresence(row);
        if (listView) listView.classList.add('hidden');
        if (callView) callView.classList.remove('hidden');
        if (dispatchView) dispatchView.classList.add('hidden');
        if (archiveView) archiveView.classList.add('hidden');
        if (dispatchView) dispatchView.classList.remove('sitrem-resources-only');
        state.dispatchResourcesOnly = false;
        if (title) title.textContent = readOnly
            ? 'SITREM™ Formulario principal - [Incidente cerrado · Solo lectura]'
            : 'SITREM™ Formulario principal - [Llamadas]';
        document.querySelectorAll('[data-sitrem-view]').forEach(button => {
            button.classList.toggle('active', button.dataset.sitremView === 'calls');
        });
        setFieldValue('sitrem-call-number', row.displayId);
        setFieldValue('sitrem-call-origin-phone', row.phone);
        setFieldValue('sitrem-call-time', row.time);
        setCallStatus(row.sitremStatus || 'PENDIENTE');
        const incidentSuffix = upper(row.incidentAgency || '').includes('061') ? '061' : '112';
        if (incidentSuffix === '112') row.operator = tipOnly(row.operator || '') || 'APP CIVIL';
        setFieldValue('sitrem-call-operator', row.operator);
        setFieldValue('sitrem-call-origin-code', `MADRID-${incidentSuffix}`);
        setFieldValue('sitrem-call-incident-class', `INCIDENTE ${incidentSuffix}`);
        setFieldValue('sitrem-call-medical-initial', row.medicalInitial || row.medicalIncident || '');
        setFieldValue('sitrem-call-medical-validator', row.medicalValidator || row.medicalInitial || row.medicalIncident || '');
        setFieldValue('sitrem-operator-consultation', row.operatorClassification || row.classification);
        setFieldValue('sitrem-medical-consultation', row.medicalClassification || '');
        setFieldValue('sitrem-medical-resolution', row.medicalResolution || '');
        setFieldValue('sitrem-operator-cause', row.medicalCause || '');
        setFieldValue('sitrem-call-observations', row.observations || '');
        setMedicalPriority(row.medicalPriority || row.priority || '2');
        setFieldValue('sitrem-call-place-type', row.placeType || '');
        setFieldValue('sitrem-call-municipality', location.municipality);
        setFieldValue('sitrem-call-street-type', row.streetType || location.type);
        setFieldValue('sitrem-call-street-name', row.streetName || location.name);
        setFieldValue('sitrem-call-number-type', row.numberType || location.numberType || 'NUM.');
        setFieldValue('sitrem-call-street-number', row.streetNumber || location.number);
        setFieldValue('sitrem-call-block', row.block || '');
        setFieldValue('sitrem-call-stair', row.stair || '');
        setFieldValue('sitrem-call-floor', row.floor || '');
        setFieldValue('sitrem-call-door', row.door || '');
        setFieldValue('sitrem-call-district', row.district || '');
        setFieldValue('sitrem-call-suh', row.suh || '');
        setFieldValue('sitrem-call-sue', row.sue || '');
        setFieldValue('sitrem-call-suh-final', row.suhFinal || '');
        setFieldValue('sitrem-call-location-observations', row.locationObservations || '');
        renderIncidentNotes();
        renderResourceProposals();
        setResourceSubview('own');
        switchClassificationTab(state.classificationTab);
        setCallReadOnly(readOnly);
        updateCloseIncidentAvailability(row);
    }

    async function loadIncidents() {
        if (!state.authenticated || state.loading) return;
        state.loading = true;
        const refresh = document.getElementById('sitrem-summa-refresh');
        if (refresh) refresh.classList.add('loading');
        const result = await post('sitremSummaIncidents');
        state.loading = false;
        if (refresh) refresh.classList.remove('loading');
        if (!result || !result.ok) {
            loadSyncedIncidents();
            return;
        }
        const dispatchView = document.getElementById('sitrem-dispatch-view');
        const dispatchWasOpen = dispatchView && !dispatchView.classList.contains('hidden');
        let rows = (Array.isArray(result.rows) ? result.rows : [])
            .map(normalizeServerIncident)
            .filter(row => row.relevant && !row.closed);
        const mergedRows = new Map(rows.map(row => [row.sourceId, row]));
        syncedIncidentRows().forEach(row => {
            if (!mergedRows.has(row.sourceId)) mergedRows.set(row.sourceId, row);
        });
        rows = Array.from(mergedRows.values());
        if (state.pendingManualRow && !rows.some(row => row.sourceId === state.pendingManualRow.sourceId)) {
            rows.unshift(state.pendingManualRow);
        }
        state.rows = prepareIncidentNumbers(rows);
        await loadDispatchResources();
        renderIncidents();
        if (state.selectedCallId) {
            if (state.readOnly) {
                const archived = state.closedRows.find(item => item.sourceId === state.selectedCallId);
                if (archived) showCallDetail(archived, { readOnly: true });
                else showIncidentList();
                return;
            }
            const row = state.rows.find(item => item.sourceId === state.selectedCallId);
            if (row && dispatchWasOpen) {
                renderAssignedResources();
                renderDispatch();
            } else if (row) {
                if (!callEditorHasFocus()) showCallDetail(row);
            } else if (!callEditorHasFocus()) showIncidentList();
        }
        const lastUpdate = document.getElementById('sitrem-summa-last-update');
        if (lastUpdate) lastUpdate.textContent = `Actualizado ${madridParts().time}`;
    }

    function scheduleRefresh() {
        if (!state.authenticated) return;
        clearTimeout(state.refreshTimer);
        state.refreshTimer = setTimeout(loadIncidents, 350);
    }

    function closeModule() {
        window.sitremSummaMinimized = false;
        if (typeof window.mdtResetDesktopWindow === 'function') window.mdtResetDesktopWindow('sitrem-summa');
        closeResourceProposals();
        closeIncidentNotes();
        closeIncidentAssociation();
        closePatients();
        closeResourceFinalization();
        closeDispatchFilter();
        closeIncidentDialog();
        closeContacts();
        closeFileMenu();
        void flushPendingEdits().then(leaveIncidentPresence);
        if (typeof window.changeTab === 'function') window.changeTab('home');
    }

    window.sitremSummaMinimize = function () {
        if (typeof window.mdtMinimizeDesktopWindow === 'function') {
            window.mdtMinimizeDesktopWindow('sitrem-summa');
            return;
        }
        if (typeof window.changeTab === 'function') window.changeTab('home');
    };

    window.sitremSummaToggleMaximize = function (button) {
        if (typeof window.mdtToggleDesktopWindowMaximize === 'function') {
            window.mdtToggleDesktopWindowMaximize(button, 'sitrem-summa');
        }
    };

    async function submitLogin(event) {
        event.preventDefault();
        const tipInput = document.getElementById('sitrem-summa-tip');
        const profileInput = document.getElementById('sitrem-summa-profile');
        const passwordInput = document.getElementById('sitrem-summa-password');
        const error = document.getElementById('sitrem-summa-login-error');
        const submitButton = event.currentTarget && event.currentTarget.querySelector('button[type="submit"]');
        const tip = String(tipInput && tipInput.value ? tipInput.value : '').trim();
        const profile = String(profileInput && profileInput.value ? profileInput.value : 'LOCUTOR');
        const password = String(passwordInput && passwordInput.value ? passwordInput.value : '');
        if (error) error.textContent = '';

        if (!tip || !password) {
            if (error) error.textContent = 'Introduce tu TIP y la contrasena.';
            return;
        }

        if (submitButton) submitButton.disabled = true;
        const result = await post('sitremSummaLogin', {
            tip,
            password,
            profile,
            connectedAt: madridParts().time
        });
        if (submitButton) submitButton.disabled = false;

        if (!result || result.ok !== true || !result.session) {
            if (error) error.textContent = String(result && result.message ? result.message : 'No se pudo iniciar la sesion.');
            return;
        }

        setScreen(true, result.session);
        void loadIncidents().then(() => {
            if (state.pendingExternalIncidentId) {
                void openIncidentFromExternalNavigation(state.pendingExternalIncidentId);
            } else if (state.pendingExternalView === 'incidents') {
                state.pendingExternalView = null;
                openDispatchView(false, false);
            } else if (state.pendingExternalView === 'archive') {
                state.pendingExternalView = null;
                void showClosedIncidentArchive();
            }
        });
    }

    function logout() {
        void flushPendingEdits().then(leaveIncidentPresence);
        void post('sitremSummaLogout');
        closeContacts();
        state.rows = [];
        state.closedRows = [];
        state.pendingExternalIncidentId = null;
        state.pendingExternalView = null;
        setCallReadOnly(false);
        showIncidentList({ leavePresence: false });
        setScreen(false, {});
        const password = document.getElementById('sitrem-summa-password');
        if (password) password.value = '';
    }

    window.addEventListener('mdt-preview-refresh', async () => {
        if (document.body.dataset.mdtProgram !== 'summaApp') return;
        const result = await post('sitremSummaSession');
        if (Boolean(result?.authenticated) !== state.authenticated) setScreen(Boolean(result?.authenticated), result?.session);
        if (state.authenticated) {
            state.dispatchLoadedAt = 0;
            await loadIncidents();
            const row = selectedRow();
            if (row) applyIncidentNotes(row.sourceId, row.incidentNotes || []);
        }
    });

    window.sitremSummaOpen = async function () {
        const error = document.getElementById('sitrem-summa-login-error');
        if (error) error.textContent = '';
        const sessionResult = await post('sitremSummaSession');
        if (sessionResult && sessionResult.authenticated === true && sessionResult.session) {
            setScreen(true, sessionResult.session);
            if (state.pendingExternalView === 'incidents') {
                state.pendingExternalView = null;
                openDispatchView(false, false);
                void loadIncidents();
                return;
            }
            if (state.pendingExternalView === 'archive') {
                state.pendingExternalView = null;
                void showClosedIncidentArchive();
                return;
            }
            const row = selectedRow();
            if (row && state.readOnly) showCallDetail(row, { readOnly: true });
            else if (row) void enterIncidentPresence(row);
            void loadIncidents();
            return;
        }
        setScreen(false, {});
        if (sessionResult && sessionResult.message && error) error.textContent = sessionResult.message;
    };

    async function openIncidentFromExternalNavigation(incidentId) {
        const targetId = String(incidentId || '');
        if (!targetId) return false;
        if (!state.authenticated) {
            state.pendingExternalIncidentId = targetId;
            setScreen(false, {});
            return false;
        }

        for (let attempt = 0; state.loading && attempt < 30; attempt += 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (!state.loading) await loadIncidents();

        let row = state.rows.find(item => item.sourceId === targetId || item.displayId === targetId);
        if (row) {
            state.pendingExternalIncidentId = null;
            showCallDetail(row);
            return true;
        }

        await loadClosedIncidents();
        row = state.closedRows.find(item => item.sourceId === targetId || item.displayId === targetId);
        if (!row) {
            const lookup = await post('sitremSummaClosedIncidents', { page: 1, search: targetId });
            if (lookup && lookup.ok && Array.isArray(lookup.rows)) {
                row = lookup.rows
                    .map(normalizeServerIncident)
                    .find(item => item.sourceId === targetId || item.displayId === targetId);
            }
        }
        if (row) {
            state.pendingExternalIncidentId = null;
            showCallDetail(row, { readOnly: true });
            return true;
        }

        if (typeof window.mostrarNotificacion === 'function') {
            window.mostrarNotificacion('No se ha encontrado el incidente en SITREM.', 'error');
        }
        return false;
    }

    window.sitremSummaOpenIncident = function (incidentId) {
        state.pendingExternalView = null;
        return openIncidentFromExternalNavigation(incidentId);
    };

    window.sitremSummaOpenIncidentResources = function () {
        state.pendingExternalIncidentId = null;
        state.pendingExternalView = 'incidents';
        if (!state.authenticated) {
            setScreen(false, {});
            return false;
        }
        state.pendingExternalView = null;
        openDispatchView(false, false);
        return true;
    };

    function incidentForGemma(row) {
        const assignedResources = normalizeAssignedResources(row && row.assignedResources);
        const rawPosition = row && row.position && typeof row.position === 'object'
            ? row.position
            : row;
        const positionX = Number(rawPosition && (rawPosition.x ?? rawPosition.lng ?? rawPosition.longitude));
        const positionY = Number(rawPosition && (rawPosition.y ?? rawPosition.lat ?? rawPosition.latitude));
        const incidentPosition = Number.isFinite(positionX) && Number.isFinite(positionY)
            ? {
                x: positionX,
                y: positionY,
                z: Number(rawPosition.z || rawPosition.altitude || 0),
                heading: Number(rawPosition.heading || 0),
                street: String(rawPosition.street || row.address || ''),
                updated: rawPosition.updated || null,
                src: rawPosition.src,
                origen: String(rawPosition.origin || rawPosition.origen || '112')
            }
            : null;
        const keys = {};
        const resourceStates = {};
        const finalizedResources = {};
        const finalizations = {};
        assignedResources.forEach(resource => {
            const callsign = String(resource.callsign || '').trim();
            if (!callsign) return;
            keys[callsign] = {
                Alarma: resource.transmitted || '',
                C2: resource.mobilization || '',
                C3: resource.intervention || '',
                C4: resource.departure || '',
                C5: resource.transfer || '',
                C6: resource.finalization || ''
            };
            resourceStates[callsign] = resource.status || '';
            if (resource.finalization) finalizedResources[callsign] = true;
            if (resource.finishOutcome || resource.finalization) {
                finalizations[callsign] = {
                    resultado: resource.finishOutcome || '',
                    hora: resource.finalization || ''
                };
            }
        });

        const dateKey = String(row && row.dateKey || '').replace(/\D/g, '').slice(0, 8);
        const dateTime = dateKey.length === 8
            ? `${dateKey.slice(0, 4)}-${dateKey.slice(4, 6)}-${dateKey.slice(6, 8)} ${row.time || '00:00:00'}`
            : String(row && row.time || '');
        const notes = {
            sitrem_open_registry: true,
            sitrem_number: row.displayId || '',
            sitrem_date_key: dateKey,
            sitrem_status: row.sitremStatus || row.status || '',
            sitrem_estado: row.sitremStatus || row.status || '',
            sitrem_medical_priority: row.medicalPriority || row.priority || '',
            clasificacion_inicial_prioridad: row.medicalPriority || row.priority || '',
            sitrem_medical_classification: row.medicalClassification || row.classification || '',
            clasificacion_inicial_medico: row.medicalClassification || row.classification || '',
            motivo_consulta: row.medicalClassification || row.classification || '',
            sitrem_cause: row.medicalCause || '',
            municipio: row.municipality || '',
            sitrem_street_type: row.streetType || '',
            sitrem_street_name: row.streetName || '',
            sitrem_number_type: row.numberType || '',
            sitrem_street_number: row.streetNumber || '',
            sitrem_block: row.block || '',
            sitrem_stair: row.stair || '',
            sitrem_floor: row.floor || '',
            sitrem_door: row.door || '',
            sitrem_resource_assignments: assignedResources,
            unidades_asignadas: assignedResources,
            claves: keys,
            estados_recursos: resourceStates,
            recursos_finalizados: finalizedResources,
            finalizaciones: finalizations,
            fecha_hora: dateTime,
            origen: String(row.incidentAgency || '').includes('061') ? 'SITREM SUMMA' : '112'
        };
        if (incidentPosition) {
            notes.sige_pos = incidentPosition;
            notes.gemma_pos = incidentPosition;
            notes.gps_pos = incidentPosition;
            notes.coords = incidentPosition;
        }

        return {
            id: String(row.sourceId || ''),
            displayId: String(row.displayId || ''),
            fecha: dateTime,
            hora: String(row.time || ''),
            operador: String(row.operator || ''),
            agencia: ['SUMMA 112'],
            agencias: ['SUMMA 112'],
            tipo: String(row.classification || row.operatorClassification || 'NO TIPIFICADO'),
            ubicacion: String(row.address || ''),
            prioridad: String(row.medicalPriority || row.priority || ''),
            x: incidentPosition ? incidentPosition.x : row.x,
            y: incidentPosition ? incidentPosition.y : row.y,
            z: incidentPosition ? incidentPosition.z : row.z,
            notas: JSON.stringify(notes)
        };
    }

    window.sitremSummaGetOpenIncidents = function () {
        return state.rows
            .filter(row => row && row.relevant && !row.closed)
            .map(incidentForGemma);
    };

    window.sitremSummaOpenClosedIncidents = function () {
        state.pendingExternalIncidentId = null;
        state.pendingExternalView = 'archive';
        if (!state.authenticated) {
            setScreen(false, {});
            return false;
        }
        state.pendingExternalView = null;
        void showClosedIncidentArchive();
        return true;
    };

    async function consultSelectedIncidentInGis() {
        const row = selectedRow();
        if (!row) {
            if (typeof window.mostrarNotificacion === 'function') {
                window.mostrarNotificacion('Selecciona primero un incidente.', 'error');
            }
            return;
        }
        await flushPendingEdits();
        if (typeof window.gemmaOpenIncident === 'function') {
            window.gemmaOpenIncident(row.sourceId);
        }
    }

    window.addEventListener('message', event => {
        const action = event.data && event.data.action;
        if (action === 'sitrem_summa_contacts_updated') {
            state.contacts = Array.isArray(event.data.contacts) ? event.data.contacts : [];
            state.contactSavingSlot = null;
            renderContacts();
            return;
        }
        if (action === 'tablet_phone_connected') {
            state.resourceCallPlacing = null;
            if (typeof window.stopCallingTone === 'function') window.stopCallingTone();
            renderResourceCalls();
            return;
        }
        if (action === 'tablet_phone_failed') {
            state.resourceCallPlacing = null;
            if (typeof window.stopCallingTone === 'function') window.stopCallingTone();
            setResourceCallsFeedback(event.data.reason || 'No se pudo completar la llamada.');
            renderResourceCalls();
            return;
        }
        if (action === 'tablet_phone_ended') {
            state.resourceCallPlacing = null;
            if (typeof window.stopCallingTone === 'function') window.stopCallingTone();
            renderResourceCalls();
            return;
        }
        if (action === 'ring_intercom' && event.data.sitremContact === true) {
            window.sitremSummaReceiveIncomingCall(event.data);
            return;
        }
        if (action === 'cancelar_ring_sige_intercom' || action === 'cerrar_intercom_linea') {
            removeIncomingCall(event.data.callId || event.data.lineCallId);
            return;
        }
        if (action === 'intercom_linea_conectada' && event.data.sitremContact === true) {
            removeIncomingCall(event.data.callId || event.data.lineCallId);
            setIncomingCallsPanel(false);
            return;
        }
        if (action === 'error_intercom' && event.data.callId) {
            removeIncomingCall(event.data.callId);
            return;
        }
        if (action === 'sitrem_gemyc_channel_state') {
            state.gemycTxChannel = Number(event.data.channel) || null;
            state.gemycActiveChannels = new Set((Array.isArray(event.data.channels) ? event.data.channels : [])
                .map(Number).filter(Boolean));
            renderGemycRadioState();
            return;
        }
        if (action === 'sitrem_gemyc_ptt_state') {
            state.gemycTransmitting = event.data.active === true;
            if (!event.data.privateCall && Number(event.data.channel)) {
                state.gemycTxChannel = Number(event.data.channel);
            }
            renderGemycRadioState();
            return;
        }
        if (action === 'sitrem_summa_incident_presence') {
            const presence = event.data.data || {};
            const row = state.rows.find(item => item.sourceId === String(presence.id || ''));
            if (row) {
                if (presence.active && row.pending) {
                    row.sitremStatus = 'EN TIEMPO DE ACTIVACIÓN';
                    renderIncidents();
                    if (state.selectedCallId === row.sourceId) setCallStatus(row.sitremStatus);
                } else if (presence.active) {
                    const assignedResources = normalizeAssignedResources(row.assignedResources);
                    row.sitremStatus = assignedResources.length
                        ? (allAssignedResourcesFinalized(assignedResources) ? 'FINALIZADO' : 'ACTIVO')
                        : 'EN TIEMPO DE ACTIVACIÓN';
                    renderIncidents();
                    if (state.selectedCallId === row.sourceId) setCallStatus(row.sitremStatus);
                } else {
                    void loadIncidents();
                }
            }
            return;
        }
        if (action === 'sitrem_summa_medical_updated') {
            applyMedicalUpdate(event.data.id, event.data.data || {});
            return;
        }
        if (action === 'sitrem_summa_operator_updated') {
            const row = state.rows.find(item => item.sourceId === String(event.data.id || ''));
            if (row) {
                const updatedOperatorTip = tipOnly(event.data.operatorTip || row.operator || '');
                row.operator = updatedOperatorTip
                    || (upper(row.incidentAgency || '').includes('112') ? 'APP CIVIL' : '');
                renderIncidents();
                renderDispatch();
                if (state.selectedCallId === row.sourceId) setFieldValue('sitrem-call-operator', row.operator);
            }
            return;
        }
        if (action === 'sitrem_summa_call_details_updated') {
            applyCallDetailsUpdate(event.data.id, event.data.data || {});
            return;
        }
        if (action === 'sitrem_summa_notes_updated') {
            applyIncidentNotes(event.data.id, event.data.notes || []);
            return;
        }
        if (action === 'sitrem_summa_patients_updated') {
            applyIncidentPatients(event.data.id, event.data.patients || []);
            return;
        }
        if (action === 'sitrem_summa_patient_action_result') {
            const result = event.data.result || {};
            if (!result.ok) {
                proposalMessage(result.message || 'No se pudo guardar el paciente.', 'error');
                void loadIncidents();
            } else if (result.id && Array.isArray(result.patients)) {
                applyIncidentPatients(result.id, result.patients);
            }
            return;
        }
        if (action === 'sitrem_summa_resource_proposals_updated') {
            applyResourceProposals(event.data.id, event.data.proposals || []);
            return;
        }
        if (action === 'sitrem_summa_incident_status_updated') {
            const row = state.rows.find(item => item.sourceId === String(event.data.id || ''));
            if (row) {
                const status = upper(event.data.status || 'PENDIENTE');
                row.pending = !['ASIGNADO', 'ABIERTO', 'EN CURSO', 'ACTIVO', 'EN TIEMPO DE ACTIVACIÓN', 'FINALIZADO'].includes(status);
                row.sitremStatus = status;
                renderIncidents();
                if (state.selectedCallId === row.sourceId) setCallStatus(row.sitremStatus);
            }
            return;
        }
        if (action === 'sitrem_summa_incident_closed') {
            const incident = normalizeServerIncident(event.data.incident || {});
            if (incident.sourceId) {
                state.rows = state.rows.filter(row => row.sourceId !== incident.sourceId);
                state.closedRows = [
                    incident,
                    ...state.closedRows.filter(row => row.sourceId !== incident.sourceId)
                ];
                renderIncidents();
                renderClosedIncidents();
                renderDispatch();
                if (state.selectedCallId === incident.sourceId) {
                    state.activePresenceId = null;
                    showCallDetail(incident, { readOnly: true });
                }
            }
            return;
        }
        if (action === 'sitrem_summa_incident_reopened') {
            const incident = normalizeServerIncident(event.data.incident || {});
            if (incident.sourceId) {
                state.closedRows = state.closedRows.filter(row => row.sourceId !== incident.sourceId);
                state.rows = [
                    incident,
                    ...state.rows.filter(row => row.sourceId !== incident.sourceId)
                ];
                renderClosedIncidents();
                renderIncidents();
                renderDispatch();
                if (state.selectedCallId === incident.sourceId) showCallDetail(incident);
            }
            return;
        }
        if (action === 'sitrem_summa_resource_assignments_updated') {
            applyAssignedResources(event.data.id, event.data.assignments || []);
            return;
        }
        if (action === 'sitrem_summa_resource_reservations_updated') {
            applyDispatchReservations(event.data.reservations || []);
            return;
        }
        if (action === 'sitrem_summa_resource_reservation_result') {
            const result = event.data.result || {};
            if (Number(result.revision || 0) < state.dispatchReservationRevision) return;
            if (Array.isArray(result.reservations)) applyDispatchReservations(result.reservations);
            if (Array.isArray(result.conflicts) && result.conflicts.length) {
                const conflictKeys = new Set(result.conflicts.map(item => compactDispatchCallsign(item.callsign || item)));
                state.selectedDispatchCallsigns = new Set(Array.from(state.selectedDispatchCallsigns)
                    .filter(callsign => !conflictKeys.has(compactDispatchCallsign(callsign))));
                renderDispatch();
            }
            return;
        }
        if (action === 'sitrem_summa_incident_created') {
            const incident = normalizeServerIncident(event.data.incident || {});
            if (incident.sourceId && incident.relevant && !incident.closed) {
                state.rows = state.rows.filter(row => row.sourceId !== incident.sourceId);
                state.rows = prepareIncidentNumbers([incident, ...state.rows]);
                renderIncidents();
                renderDispatch();
            }
            return;
        }
        if (action === 'sync_units') {
            const dispatchView = document.getElementById('sitrem-dispatch-view');
            if (dispatchView && !dispatchView.classList.contains('hidden')) {
                setTimeout(loadDispatchResources, 120);
            }
            return;
        }
        if (action === 'sitrem_summa_dispatch_resources') {
            state.dispatchLoading = false;
            applyDispatchResources(event.data.result || {});
            return;
        }
        if (action === 'sitrem_summa_resource_proposal_action_result') {
            const result = event.data.result || {};
            if (!result.ok) {
                proposalMessage(result.message || 'No se pudo completar la operacion.', 'error');
                return;
            }
            if (event.data.actionType === 'add') return;
            if (event.data.actionType === 'remove') {
                state.selectedProposalIds.clear();
                renderResourceProposals();
            }
            return;
        }
        if (action === 'sitrem_summa_manual_incident_result') {
            const result = event.data.result || {};
            const button = document.getElementById('sitrem-new-incident-create');
            const toolbarButton = document.getElementById('sitrem-new-incident');
            if (toolbarButton) {
                toolbarButton.disabled = false;
            }
            if (!result.ok) {
                const provisionalId = state.pendingManualRow && state.pendingManualRow.sourceId;
                state.pendingManualRow = null;
                if (provisionalId) state.rows = state.rows.filter(row => row.sourceId !== provisionalId);
                if (state.selectedCallId === provisionalId) showIncidentList();
                renderIncidents();
                if (button) {
                    button.disabled = false;
                    button.innerHTML = '<i class="fa-solid fa-plus"></i> Crear incidente';
                }
                proposalMessage(result.message || 'No se pudo crear el incidente.', 'error');
                return;
            }
            const provisionalId = state.pendingManualRow && state.pendingManualRow.sourceId;
            state.pendingManualRow = null;
            if (provisionalId) state.rows = state.rows.filter(row => row.sourceId !== provisionalId);
            if (state.selectedCallId === provisionalId) state.selectedCallId = null;
            if (state.activePresenceId === provisionalId) void leaveIncidentPresence();
            closeManualIncident();
            proposalMessage(`Incidente ${result.displayId || result.id || ''} creado.`, 'exito');
            void (async () => {
                let row = null;
                for (let attempt = 0; attempt < 3 && !row; attempt += 1) {
                    await loadIncidents();
                    row = state.rows.find(item => item.sourceId === String(result.sourceId || '')) || null;
                    if (!row) await new Promise(resolve => setTimeout(resolve, 250));
                }
                if (row) showCallDetail(row);
            })();
            return;
        }
        if (action === 'close' || action === 'force_close_mdt') {
            closeManualIncident();
            closeAutocompleteMenu();
            closeResourceProposals();
            closeIncidentNotes();
            closePatients();
            closeDispatchFilter();
            closeIncidentDialog();
            closeFileMenu();
            releaseDispatchReservations();
            void flushPendingEdits().then(leaveIncidentPresence);
            return;
        }
        if (action === 'nuevo_aviso_tas' || action === 'actualizar_aviso') {
            mergeIncomingIncident(event.data.aviso || {});
        }
        if (['nuevo_aviso_tas', 'actualizar_aviso', 'aviso_eliminado', 'sync_tas_estado', 'sync_tas_comment'].includes(action)) {
            scheduleRefresh();
        }
    });

    window.addEventListener('unitChannelsUpdated', event => {
        applyDispatchUnitChannels(event.detail && event.detail.channels || {});
    });

    window.sitremSummaLeaveIncident = function () {
        void flushPendingEdits().then(leaveIncidentPresence);
    };

    function populateReferenceSelects() {
        setupSearchableCatalog('sitrem-call-municipality', municipalityCatalog);
        setupSearchableCatalog('sitrem-call-suh', hospitalCatalog);
        setupSearchableCatalog('sitrem-call-suh-final', hospitalCatalog);
    }

    document.addEventListener('DOMContentLoaded', function () {
        populateReferenceSelects();
        const detachedAutocompleteMenu = document.getElementById('sitrem-autocomplete-menu');
        if (detachedAutocompleteMenu && detachedAutocompleteMenu.parentElement !== document.body) {
            document.body.appendChild(detachedAutocompleteMenu);
        }
        const form = document.getElementById('sitrem-summa-login-form');
        if (form) form.addEventListener('submit', submitLogin);
        document.querySelectorAll('[data-sitrem-summa-close]').forEach(button => button.addEventListener('click', closeModule));
        const minimizeButton = document.getElementById('sitrem-window-minimize');
        if (minimizeButton) minimizeButton.addEventListener('click', window.sitremSummaMinimize);
        const maximizeButton = document.getElementById('sitrem-window-maximize');
        if (maximizeButton) maximizeButton.addEventListener('click', () => window.sitremSummaToggleMaximize(maximizeButton));
        const closeWindowButton = document.getElementById('sitrem-window-close');
        if (closeWindowButton) closeWindowButton.addEventListener('click', closeModule);
        const logoutButton = document.getElementById('sitrem-summa-logout');
        if (logoutButton) logoutButton.addEventListener('click', logout);
        const openContactsButton = document.getElementById('sitrem-open-contacts');
        if (openContactsButton) openContactsButton.addEventListener('click', openContacts);
        ['sitrem-contacts-close', 'sitrem-contacts-exit'].forEach(id => {
            const button = document.getElementById(id);
            if (button) button.addEventListener('click', closeContacts);
        });
        const contactsRefresh = document.getElementById('sitrem-contacts-refresh');
        if (contactsRefresh) contactsRefresh.addEventListener('click', () => loadContacts(true));
        const contactsList = document.getElementById('sitrem-contacts-list');
        if (contactsList) contactsList.addEventListener('click', event => {
            const button = event.target.closest('[data-sitrem-contact-slot]');
            if (!button || button.disabled) return;
            void toggleContactSlot(button.dataset.sitremContactSlot);
        });
        const contactsModal = document.getElementById('sitrem-contacts-modal');
        if (contactsModal) contactsModal.addEventListener('mousedown', event => {
            if (event.target === contactsModal) closeContacts();
        });
        const openResourceCallsButton = document.getElementById('sitrem-open-resource-calls');
        if (openResourceCallsButton) openResourceCallsButton.addEventListener('click', openResourceCalls);
        ['sitrem-resource-calls-close', 'sitrem-resource-calls-exit'].forEach(id => {
            const button = document.getElementById(id);
            if (button) button.addEventListener('click', closeResourceCalls);
        });
        const resourceCallsRefresh = document.getElementById('sitrem-resource-calls-refresh');
        if (resourceCallsRefresh) resourceCallsRefresh.addEventListener('click', () => loadResourceCalls(true));
        const resourceCallIdentity = document.getElementById('sitrem-resource-call-identity');
        if (resourceCallIdentity) resourceCallIdentity.addEventListener('change', event => {
            state.resourceCallIdentity = String(event.target.value || '');
            renderResourceCalls();
        });
        const resourceCallsList = document.getElementById('sitrem-resource-calls-list');
        if (resourceCallsList) resourceCallsList.addEventListener('click', event => {
            const button = event.target.closest('[data-sitrem-resource-call]');
            if (!button || button.disabled) return;
            void callResource(button.dataset.sitremResourceCall);
        });
        const resourceCallsModal = document.getElementById('sitrem-resource-calls-modal');
        if (resourceCallsModal) resourceCallsModal.addEventListener('mousedown', event => {
            if (event.target === resourceCallsModal) closeResourceCalls();
        });
        const incomingCallsToggle = document.getElementById('sitrem-incoming-calls-toggle');
        const incomingCallsPanel = document.getElementById('sitrem-incoming-calls-panel');
        const incomingCallsClose = document.getElementById('sitrem-incoming-calls-close');
        const incomingCallsList = document.getElementById('sitrem-incoming-calls-list');
        if (incomingCallsToggle) incomingCallsToggle.addEventListener('click', event => {
            event.stopPropagation();
            setIncomingCallsPanel(incomingCallsPanel && incomingCallsPanel.classList.contains('hidden'));
        });
        if (incomingCallsClose) incomingCallsClose.addEventListener('click', () => setIncomingCallsPanel(false));
        if (incomingCallsList) incomingCallsList.addEventListener('click', event => {
            const actionButton = event.target.closest('[data-sitrem-incoming-action]');
            const row = event.target.closest('[data-sitrem-incoming-call]');
            if (!actionButton || !row || actionButton.disabled) return;
            void actOnIncomingCall(row.dataset.sitremIncomingCall, actionButton.dataset.sitremIncomingAction);
        });
        document.addEventListener('mousedown', event => {
            if (!incomingCallsPanel || incomingCallsPanel.classList.contains('hidden')) return;
            if (incomingCallsPanel.contains(event.target) || (incomingCallsToggle && incomingCallsToggle.contains(event.target))) return;
            setIncomingCallsPanel(false);
        });
        renderIncomingCalls();
        document.querySelectorAll('[data-sitrem-radio-channel]').forEach(button => {
            button.addEventListener('click', () => selectGemycTxChannel(button.dataset.sitremRadioChannel));
        });
        renderGemycRadioState();
        const fileMenuButton = document.getElementById('sitrem-file-menu-button');
        const fileMenuDropdown = document.getElementById('sitrem-file-menu-dropdown');
        if (fileMenuButton) fileMenuButton.addEventListener('click', event => {
            event.stopPropagation();
            const shouldOpen = fileMenuDropdown && fileMenuDropdown.classList.contains('hidden');
            closeFileMenu();
            if (shouldOpen) fileMenuDropdown.classList.remove('hidden');
        });
        const componentsMenuButton = document.getElementById('sitrem-components-menu-button');
        const componentsMenuDropdown = document.getElementById('sitrem-components-menu-dropdown');
        if (componentsMenuButton) componentsMenuButton.addEventListener('click', event => {
            event.stopPropagation();
            const shouldOpen = componentsMenuDropdown && componentsMenuDropdown.classList.contains('hidden');
            closeFileMenu();
            if (shouldOpen) componentsMenuDropdown.classList.remove('hidden');
        });
        const graphicsMenuButton = document.getElementById('sitrem-graphics-menu-button');
        const graphicsMenuDropdown = document.getElementById('sitrem-graphics-menu-dropdown');
        if (graphicsMenuButton) graphicsMenuButton.addEventListener('click', event => {
            event.stopPropagation();
            if (graphicsMenuDropdown) graphicsMenuDropdown.classList.toggle('hidden');
        });
        const openGemmaGis = document.getElementById('sitrem-open-gemma-gis');
        if (openGemmaGis) openGemmaGis.addEventListener('click', async () => {
            closeFileMenu();
            await flushPendingEdits();
            await leaveIncidentPresence();
            if (typeof window.changeTab === 'function') window.changeTab('gemmagis');
        });
        const openClosedIncidents = document.getElementById('sitrem-open-closed-incidents');
        if (openClosedIncidents) openClosedIncidents.addEventListener('click', showClosedIncidentArchive);
        const archiveBack = document.getElementById('sitrem-archive-back');
        if (archiveBack) archiveBack.addEventListener('click', showIncidentList);
        const archiveRefresh = document.getElementById('sitrem-archive-refresh');
        if (archiveRefresh) archiveRefresh.addEventListener('click', loadClosedIncidents);
        const incidentSearch = document.getElementById('sitrem-incident-search');
        if (incidentSearch) incidentSearch.addEventListener('input', renderIncidents);
        const archiveSearch = document.getElementById('sitrem-archive-search');
        if (archiveSearch) archiveSearch.addEventListener('input', () => {
            window.clearTimeout(state.archiveSearchTimer);
            state.archiveSearchTimer = window.setTimeout(() => {
                state.archivePage = 1;
                void loadClosedIncidents(1);
            }, 300);
        });
        const archivePrevious = document.getElementById('sitrem-archive-page-prev');
        if (archivePrevious) archivePrevious.addEventListener('click', () => loadClosedIncidents(state.archivePage - 1));
        const archiveNext = document.getElementById('sitrem-archive-page-next');
        if (archiveNext) archiveNext.addEventListener('click', () => loadClosedIncidents(state.archivePage + 1));
        const archiveBody = document.getElementById('sitrem-archive-body');
        if (archiveBody) archiveBody.addEventListener('dblclick', event => {
            const rowElement = event.target.closest('tr[data-closed-incident-id]');
            if (!rowElement) return;
            const row = state.closedRows.find(item => item.sourceId === rowElement.dataset.closedIncidentId);
            if (row) showCallDetail(row, { readOnly: true });
        });
        const refreshButton = document.getElementById('sitrem-summa-refresh');
        if (refreshButton) refreshButton.addEventListener('click', refreshIncidents);
        const newIncidentButton = document.getElementById('sitrem-new-incident');
        if (newIncidentButton) newIncidentButton.addEventListener('click', createBlankManualIncident);
        const closeNewIncident = document.getElementById('sitrem-new-incident-close');
        if (closeNewIncident) closeNewIncident.addEventListener('click', closeManualIncident);
        const cancelNewIncident = document.getElementById('sitrem-new-incident-cancel');
        if (cancelNewIncident) cancelNewIncident.addEventListener('click', closeManualIncident);
        const createNewIncident = document.getElementById('sitrem-new-incident-create');
        if (createNewIncident) createNewIncident.addEventListener('click', createManualIncident);
        const newIncidentModal = document.getElementById('sitrem-new-incident-modal');
        if (newIncidentModal) newIncidentModal.addEventListener('mousedown', event => {
            if (event.target === newIncidentModal) closeManualIncident();
        });
        const unassignedBody = document.getElementById('sitrem-summa-unassigned-body');
        if (unassignedBody) unassignedBody.addEventListener('dblclick', event => {
            const rowElement = event.target.closest('tr[data-incident-id]');
            if (!rowElement) return;
            const row = state.rows.find(item => item.sourceId === rowElement.dataset.incidentId && item.pending === true);
            showCallDetail(row);
        });
        const incidentsBody = document.getElementById('sitrem-summa-incidents-body');
        if (incidentsBody) incidentsBody.addEventListener('dblclick', event => {
            const rowElement = event.target.closest('tr[data-incident-id]');
            if (!rowElement) return;
            const row = state.rows.find(item => item.sourceId === rowElement.dataset.incidentId
                && item.pending !== true && !isFinalizedIncident(item));
            showCallDetail(row);
        });
        const finalizedBody = document.getElementById('sitrem-summa-finalized-body');
        if (finalizedBody) finalizedBody.addEventListener('dblclick', event => {
            const rowElement = event.target.closest('tr[data-incident-id]');
            if (!rowElement) return;
            const row = state.rows.find(item => item.sourceId === rowElement.dataset.incidentId
                && isFinalizedIncident(item));
            showCallDetail(row);
        });
        const closeCall = document.getElementById('sitrem-call-close');
        if (closeCall) closeCall.addEventListener('click', openIncidentCloseDialog);
        const closeIncidentCancel = document.getElementById('sitrem-close-incident-cancel');
        if (closeIncidentCancel) closeIncidentCancel.addEventListener('click', closeIncidentDialog);
        const closeIncidentConfirm = document.getElementById('sitrem-close-incident-confirm');
        if (closeIncidentConfirm) closeIncidentConfirm.addEventListener('click', confirmIncidentArchiveAction);
        const closeIncidentModal = document.getElementById('sitrem-close-incident-modal');
        if (closeIncidentModal) closeIncidentModal.addEventListener('mousedown', event => {
            if (event.target === closeIncidentModal) closeIncidentDialog();
        });
        const callRefresh = document.getElementById('sitrem-call-refresh');
        if (callRefresh) callRefresh.addEventListener('click', refreshIncidents);
        const consultGis = document.getElementById('sitrem-consult-gis');
        if (consultGis) consultGis.addEventListener('click', consultSelectedIncidentInGis);
        const openDispatchFollow = document.getElementById('sitrem-open-dispatch-follow');
        if (openDispatchFollow) openDispatchFollow.addEventListener('click', () => openDispatchView(true, false));
        const removeAssigned = document.getElementById('sitrem-remove-assigned-resource');
        if (removeAssigned) removeAssigned.addEventListener('click', removeSelectedAssignedResource);
        const assignedResourcesBody = document.getElementById('sitrem-assigned-resources-body');
        if (assignedResourcesBody) assignedResourcesBody.addEventListener('click', event => {
            const row = event.target.closest('tr[data-callsign]');
            if (!row) return;
            closeAssignedResourceContextMenu();
            state.selectedAssignedCallsign = row.dataset.callsign;
            renderAssignedResources();
        });
        if (assignedResourcesBody) assignedResourcesBody.addEventListener('contextmenu', event => {
            const row = event.target.closest('tr[data-callsign]');
            if (!row) return;
            event.preventDefault();
            state.selectedAssignedCallsign = row.dataset.callsign;
            renderAssignedResources();
            openAssignedResourceContextMenu(event.clientX, event.clientY);
        });
        const assignedResourceStates = document.getElementById('sitrem-assigned-resource-states');
        if (assignedResourceStates) assignedResourceStates.addEventListener('click', () => {
            if (assignedResourceStates.disabled) return;
            closeAssignedResourceContextMenu();
            openResourceFinalization();
        });
        const resourceFinalizationClose = document.getElementById('sitrem-resource-finalization-close');
        if (resourceFinalizationClose) resourceFinalizationClose.addEventListener('click', closeResourceFinalization);
        const resourceFinalizationCancel = document.getElementById('sitrem-resource-finalization-cancel');
        if (resourceFinalizationCancel) resourceFinalizationCancel.addEventListener('click', closeResourceFinalization);
        const resourceFinalizationConfirm = document.getElementById('sitrem-resource-finalization-confirm');
        if (resourceFinalizationConfirm) resourceFinalizationConfirm.addEventListener('click', confirmResourceFinalization);
        document.querySelectorAll('[data-sitrem-resource-state-key]').forEach(button => {
            button.addEventListener('click', () => setAssignedResourceState(button.dataset.sitremResourceStateKey));
        });
        const resourceFinalizationModal = document.getElementById('sitrem-resource-finalization-modal');
        if (resourceFinalizationModal) resourceFinalizationModal.addEventListener('mousedown', event => {
            if (event.target === resourceFinalizationModal && !state.resourceFinalizing) closeResourceFinalization();
        });
        document.querySelectorAll('[data-sitrem-resource-view]').forEach(button => {
            button.addEventListener('click', () => setResourceSubview(button.dataset.sitremResourceView));
        });
        const incidentPatientsBody = document.getElementById('sitrem-incident-patients-body');
        if (incidentPatientsBody) {
            incidentPatientsBody.addEventListener('click', event => {
                const row = event.target.closest('tr[data-patient-id]');
                if (!row) return;
                closePatientContextMenu();
                state.selectedPatientId = row.dataset.patientId;
                renderIncidentPatientsTable();
            });
            incidentPatientsBody.addEventListener('contextmenu', event => {
                const row = event.target.closest('tr[data-patient-id]');
                if (!row) return;
                event.preventDefault();
                state.selectedPatientId = row.dataset.patientId;
                renderIncidentPatientsTable();
                openPatientContextMenu(event.clientX, event.clientY);
            });
            incidentPatientsBody.addEventListener('dblclick', event => {
                if (state.readOnly) return;
                const row = event.target.closest('tr[data-patient-id]');
                if (!row) return;
                editIncidentPatient(row.dataset.patientId);
            });
        }
        const modifyPatientButton = document.getElementById('sitrem-modify-patient');
        if (modifyPatientButton) modifyPatientButton.addEventListener('click', () => {
            if (modifyPatientButton.disabled || !state.selectedPatientId) return;
            editIncidentPatient(state.selectedPatientId);
        });
        const dispatchResourcesBody = document.getElementById('sitrem-dispatch-resources-body');
        if (dispatchResourcesBody) {
            dispatchResourcesBody.addEventListener('click', event => {
                const row = event.target.closest('tr[data-dispatch-callsign]');
                if (!row) return;
                if (state.dispatchResourcesOnly) return;
                if (state.dispatchAssigning) return;
                const incident = pendingDispatchIncident();
                if (!incident) {
                    proposalMessage('Selecciona primero una intervención pendiente.', 'error');
                    return;
                }
                const callsign = row.dataset.dispatchCallsign;
                const active = assignmentForCallsign(callsign);
                const reservation = reservationForCallsign(callsign);
                const resource = dispatchResourceForCallsign(callsign);
                if (active
                    || resourceHasActiveIncident(resource)
                    || (reservation && reservation.incidentId !== incident.sourceId)
                    || (resource && resource.currentIncidentId && resource.currentIncidentId !== incident.sourceId)) return;
                const reservedForIncident = reservation
                    && String(reservation.incidentId) === String(incident.sourceId);
                const onlySelected = state.selectedDispatchCallsigns.size === 1
                    && dispatchCallsignIsSelected(callsign);

                // No se reemplaza la fila entre los dos clics cuando ya esta
                // reservada. De lo contrario el navegador no genera dblclick.
                if (!event.ctrlKey && !event.metaKey && (onlySelected || reservedForIncident)) {
                    state.selectedDispatchCallsigns = new Set([callsign]);
                    updateDispatchSelection();
                    return;
                }
                if (event.ctrlKey || event.metaKey) {
                    if (dispatchCallsignIsSelected(callsign)) {
                        state.selectedDispatchCallsigns = new Set(Array.from(state.selectedDispatchCallsigns)
                            .filter(selected => compactDispatchCallsign(selected) !== compactDispatchCallsign(callsign)));
                    } else {
                        state.selectedDispatchCallsigns.add(callsign);
                    }
                } else {
                    state.selectedDispatchCallsigns = new Set([callsign]);
                }
                renderDispatch();
                syncDispatchReservations();
            });
            dispatchResourcesBody.addEventListener('dblclick', event => {
                const callsignCell = event.target.closest('td.sitrem-resource-callsign');
                const row = callsignCell && callsignCell.closest('tr[data-dispatch-callsign]');
                if (!row || state.dispatchResourcesOnly) return;
                event.preventDefault();
                const callsign = row.dataset.dispatchCallsign;
                const incident = pendingDispatchIncident();
                const reservation = reservationForCallsign(callsign);
                const reservedForIncident = incident && reservation
                    && String(reservation.incidentId) === String(incident.sourceId);
                if (!incident || (!dispatchCallsignIsSelected(callsign) && !reservedForIncident)) return;
                state.selectedDispatchCallsigns.add(callsign);
                void assignDispatchResources(callsign);
            });
        }
        const dispatchIncidentsBody = document.getElementById('sitrem-dispatch-incidents-body');
        if (dispatchIncidentsBody) {
            dispatchIncidentsBody.addEventListener('click', event => {
                const row = event.target.closest('tr[data-dispatch-incident]');
                if (!row) return;
                clearTimeout(state.dispatchIncidentClickTimer);
                state.dispatchIncidentClickTimer = setTimeout(() => {
                    if (state.selectedDispatchCallId && state.selectedDispatchCallId !== row.dataset.dispatchIncident) {
                        syncDispatchReservations(state.selectedDispatchCallId, []);
                        state.selectedDispatchCallsigns.clear();
                    }
                    state.selectedDispatchCallId = row.dataset.dispatchIncident;
                    renderDispatch();
                }, 220);
            });
            dispatchIncidentsBody.addEventListener('dblclick', event => {
                clearTimeout(state.dispatchIncidentClickTimer);
                const incidentCell = event.target.closest('td');
                if (!incidentCell || incidentCell.cellIndex !== 1) return;
                const rowElement = event.target.closest('tr[data-dispatch-incident]');
                if (!rowElement) return;
                const row = state.rows.find(item => item.sourceId === rowElement.dataset.dispatchIncident);
                if (row) showCallDetail(row, { preserveDispatchReservations: true });
            });
        }
        const dispatchFilter = document.getElementById('sitrem-dispatch-filter');
        if (dispatchFilter) dispatchFilter.addEventListener('click', openDispatchFilter);
        const dispatchAll = document.getElementById('sitrem-dispatch-all');
        if (dispatchAll) dispatchAll.addEventListener('click', () => {
            const filters = ['SVA', 'UVI', 'VIR', 'HELICOPTERO', 'UAD MEDICA', 'UAD ENFERMERIA', 'SVB', 'SERVICIO ESPECIAL'];
            if (state.dispatchResourcesOnly) {
                state.resourceTabFilters = filters;
                state.resourceTabIncidentOnly = false;
            }
            else {
                state.dispatchFilters = filters;
                state.dispatchIncidentOnly = false;
                state.dispatchOnlyAvailable = false;
            }
            const available = document.getElementById('sitrem-dispatch-available');
            if (available && !state.dispatchResourcesOnly) available.classList.remove('active');
            renderDispatch();
        });
        const dispatchAvailable = document.getElementById('sitrem-dispatch-available');
        if (dispatchAvailable) dispatchAvailable.addEventListener('click', () => {
            state.dispatchOnlyAvailable = !state.dispatchOnlyAvailable;
            dispatchAvailable.classList.toggle('active', state.dispatchOnlyAvailable);
            renderDispatch();
        });
        const dispatchRefresh = document.getElementById('sitrem-dispatch-refresh');
        if (dispatchRefresh) dispatchRefresh.addEventListener('click', loadDispatchResources);
        const dispatchExit = document.getElementById('sitrem-dispatch-exit');
        if (dispatchExit) dispatchExit.addEventListener('click', closeDispatchView);
        document.querySelectorAll('input[name="sitrem-dispatch-order"]').forEach(input => input.addEventListener('change', renderDispatch));
        const dispatchFilterModal = document.getElementById('sitrem-dispatch-filter-modal');
        if (dispatchFilterModal) dispatchFilterModal.addEventListener('mousedown', event => {
            if (event.target === dispatchFilterModal) closeDispatchFilter();
        });
        ['sitrem-dispatch-filter-close', 'sitrem-dispatch-filter-cancel'].forEach(id => {
            const button = document.getElementById(id);
            if (button) button.addEventListener('click', closeDispatchFilter);
        });
        const dispatchFilterApply = document.getElementById('sitrem-dispatch-filter-apply');
        if (dispatchFilterApply) dispatchFilterApply.addEventListener('click', applyDispatchFilter);
        const dispatchFilterAll = document.getElementById('sitrem-dispatch-filter-select-all');
        if (dispatchFilterAll) dispatchFilterAll.addEventListener('click', () => {
            const modal = document.getElementById('sitrem-dispatch-filter-modal');
            if (modal) modal.querySelectorAll('[data-sitrem-resource-type-filter]').forEach(input => { input.checked = true; });
            const incidentOnly = document.getElementById('sitrem-dispatch-filter-incident-only');
            if (incidentOnly) incidentOnly.checked = false;
        });
        const dispatchFilterClear = document.getElementById('sitrem-dispatch-filter-clear');
        if (dispatchFilterClear) dispatchFilterClear.addEventListener('click', () => {
            const modal = document.getElementById('sitrem-dispatch-filter-modal');
            if (modal) modal.querySelectorAll('[data-sitrem-resource-type-filter]').forEach(input => { input.checked = false; });
            const incidentOnly = document.getElementById('sitrem-dispatch-filter-incident-only');
            if (incidentOnly) incidentOnly.checked = false;
        });
        const dispatchPriorityFilter = document.getElementById('sitrem-dispatch-priority-filter');
        if (dispatchPriorityFilter) dispatchPriorityFilter.addEventListener('change', () => {
            state.dispatchPriorityFilter = dispatchPriorityFilter.value;
            renderDispatchIncidents();
        });
        const callsTab = document.querySelector('[data-sitrem-view="calls"]');
        if (callsTab) callsTab.addEventListener('click', showIncidentList);
        const incidentsTab = document.querySelector('[data-sitrem-view="incidents"]');
        if (incidentsTab) incidentsTab.addEventListener('click', () => openDispatchView(false, false));
        const resourcesTab = document.querySelector('[data-sitrem-view="resources"]');
        if (resourcesTab) resourcesTab.addEventListener('click', () => openDispatchView(false, true));
        document.querySelectorAll('[data-sitrem-classification-tab]').forEach(button => {
            button.addEventListener('click', () => switchClassificationTab(button.dataset.sitremClassificationTab));
        });
        const medicalConsultation = document.getElementById('sitrem-medical-consultation');
        if (medicalConsultation) medicalConsultation.addEventListener('input', () => {
            uppercaseFieldPreservingCaret(medicalConsultation);
            queueMedicalSave();
        });
        const operatorCause = document.getElementById('sitrem-operator-cause');
        if (operatorCause) operatorCause.addEventListener('input', () => {
            uppercaseFieldPreservingCaret(operatorCause);
            queueMedicalSave();
        });
        const medicalPriority = document.getElementById('sitrem-medical-priority');
        if (medicalPriority) medicalPriority.addEventListener('change', () => {
            setMedicalPriority(medicalPriority.value);
            queueMedicalSave();
        });
        const copyClassification = document.getElementById('sitrem-copy-operator-classification');
        if (copyClassification) copyClassification.addEventListener('click', () => {
            const operatorConsultation = document.getElementById('sitrem-operator-consultation');
            if (!medicalConsultation || !operatorConsultation) return;
            medicalConsultation.value = operatorConsultation.value;
            queueMedicalSave();
            medicalConsultation.focus();
        });
        const medicalResolution = document.getElementById('sitrem-medical-resolution');
        if (medicalResolution) medicalResolution.addEventListener('input', queueMedicalSave);
        ['sitrem-call-origin-phone', 'sitrem-call-place-type', 'sitrem-call-street-type', 'sitrem-call-street-name', 'sitrem-call-number-type', 'sitrem-call-street-number', 'sitrem-call-block', 'sitrem-call-stair', 'sitrem-call-floor', 'sitrem-call-door', 'sitrem-call-suh', 'sitrem-call-sue', 'sitrem-call-suh-final', 'sitrem-call-observations', 'sitrem-call-location-observations'].forEach(id => {
            const field = document.getElementById(id);
            if (field) field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', queueCallDetailsSave);
        });
        const municipality = document.getElementById('sitrem-call-municipality');
        if (municipality) {
            municipality.addEventListener('input', queueCallDetailsSave);
            municipality.addEventListener('change', () => {
                applyReferenceCenterFromLocation();
                queueCallDetailsSave();
            });
        }
        const district = document.getElementById('sitrem-call-district');
        if (district) district.addEventListener('change', () => {
            applyReferenceCenterFromLocation();
            queueCallDetailsSave();
        });
        const openNotes = document.getElementById('sitrem-open-notes');
        if (openNotes) openNotes.addEventListener('click', openIncidentNotes);
        const closeNotes = document.getElementById('sitrem-close-notes');
        if (closeNotes) closeNotes.addEventListener('click', closeIncidentNotes);
        const saveNote = document.getElementById('sitrem-save-note');
        if (saveNote) saveNote.addEventListener('click', saveIncidentNote);
        const openAssociation = document.getElementById('sitrem-open-associate-incidents');
        if (openAssociation) openAssociation.addEventListener('click', openIncidentAssociation);
        const closeAssociation = document.getElementById('sitrem-association-close');
        if (closeAssociation) closeAssociation.addEventListener('click', closeIncidentAssociation);
        const refreshAssociation = document.getElementById('sitrem-association-refresh');
        if (refreshAssociation) refreshAssociation.addEventListener('click', loadIncidentAssociationCandidates);
        const confirmAssociation = document.getElementById('sitrem-association-confirm');
        if (confirmAssociation) confirmAssociation.addEventListener('click', confirmIncidentAssociation);
        const associationReason = document.getElementById('sitrem-association-reason');
        if (associationReason) associationReason.addEventListener('change', () => {
            if (confirmAssociation) confirmAssociation.disabled = !state.selectedAssociationId || !associationReason.value;
        });
        const associationSearch = document.getElementById('sitrem-association-search');
        if (associationSearch) associationSearch.addEventListener('input', () => {
            window.clearTimeout(state.associationSearchTimer);
            state.associationSearchTimer = window.setTimeout(loadIncidentAssociationCandidates, 280);
        });
        const associationBody = document.getElementById('sitrem-association-body');
        if (associationBody) associationBody.addEventListener('click', event => {
            const incidentRow = event.target.closest('tr[data-association-incident-id]');
            if (!incidentRow) return;
            state.selectedAssociationId = String(incidentRow.dataset.associationIncidentId || '');
            renderIncidentAssociationRows();
            if (confirmAssociation) confirmAssociation.disabled = !state.selectedAssociationId || !(associationReason && associationReason.value);
        });
        const noteText = document.getElementById('sitrem-note-text');
        if (noteText) noteText.addEventListener('keydown', event => {
            if (!(event.ctrlKey && event.key === 'Enter')) return;
            event.preventDefault();
            void saveIncidentNote();
        });
        const notesModal = document.getElementById('sitrem-notes-modal');
        if (notesModal) notesModal.addEventListener('click', event => {
            if (event.target === notesModal) closeIncidentNotes();
        });
        const openPatientsButton = document.getElementById('sitrem-open-patients');
        if (openPatientsButton) openPatientsButton.addEventListener('click', openPatients);
        const closePatientsButton = document.getElementById('sitrem-close-patients');
        if (closePatientsButton) closePatientsButton.addEventListener('click', closePatients);
        const newPatientButton = document.getElementById('sitrem-new-patient');
        if (newPatientButton) newPatientButton.addEventListener('click', startNewPatient);
        const savePatientButton = document.getElementById('sitrem-save-patient');
        if (savePatientButton) savePatientButton.addEventListener('click', saveIncidentPatient);
        const deletePatientButton = document.getElementById('sitrem-delete-patient');
        if (deletePatientButton) deletePatientButton.addEventListener('click', deleteIncidentPatient);
        const patientsModal = document.getElementById('sitrem-patients-modal');
        if (patientsModal) patientsModal.addEventListener('mousedown', event => {
            if (event.target === patientsModal) closePatients();
        });
        const patientForm = document.getElementById('sitrem-patient-form');
        if (patientForm) patientForm.addEventListener('submit', event => {
            event.preventDefault();
            void saveIncidentPatient();
        });
        const patientAge = document.getElementById('sitrem-patient-age');
        if (patientAge) patientAge.addEventListener('input', () => {
            patientAge.value = patientAge.value.replace(/\D/g, '').slice(0, 3);
        });
        const patientDni = document.getElementById('sitrem-patient-dni');
        if (patientDni) patientDni.addEventListener('input', () => {
            patientDni.value = sanitizeDni(patientDni.value);
        });
        const openProposals = document.getElementById('sitrem-open-resource-proposals');
        if (openProposals) openProposals.addEventListener('click', openResourceProposals);
        const closeProposals = document.getElementById('sitrem-close-resource-proposals');
        if (closeProposals) closeProposals.addEventListener('click', closeResourceProposals);
        const proposalsModal = document.getElementById('sitrem-resource-proposals-modal');
        if (proposalsModal) proposalsModal.addEventListener('click', event => {
            if (event.target === proposalsModal) closeResourceProposals();
        });
        const proposalsBody = document.getElementById('sitrem-resource-proposals-body');
        if (proposalsBody) proposalsBody.addEventListener('click', event => {
            const proposalRow = event.target.closest('tr[data-proposal-id]');
            if (!proposalRow) return;
            const incident = selectedRow();
            const proposalId = proposalRow.dataset.proposalId;
            const proposal = incident && normalizeResourceProposals(incident.resourceProposals)
                .find(item => item.id === proposalId);
            if (!proposal || proposal.cancelled) return;
            if (event.ctrlKey) {
                if (state.selectedProposalIds.has(proposalId)) state.selectedProposalIds.delete(proposalId);
                else state.selectedProposalIds.add(proposalId);
            } else {
                state.selectedProposalIds = new Set([proposalId]);
            }
            renderResourceProposals();
        });
        const insertProposal = document.getElementById('sitrem-insert-resource-proposal');
        if (insertProposal) insertProposal.addEventListener('click', insertResourceProposal);
        const deleteProposal = document.getElementById('sitrem-delete-resource-proposal');
        if (deleteProposal) deleteProposal.addEventListener('click', deleteResourceProposal);
        const tipInput = document.getElementById('sitrem-summa-tip');
        if (tipInput) tipInput.addEventListener('input', () => {
            tipInput.value = tipInput.value.replace(/\D/g, '').slice(0, 4);
        });
        const autocompleteMenu = document.getElementById('sitrem-autocomplete-menu');
        if (autocompleteMenu) autocompleteMenu.addEventListener('mousedown', event => {
            const option = event.target.closest('[data-autocomplete-index]');
            if (!option) return;
            event.preventDefault();
            selectAutocompleteOption(Number(option.dataset.autocompleteIndex));
        });
        document.addEventListener('mousedown', event => {
            if (!event.target.closest('.sitrem-file-menu')) closeFileMenu();
            if (!event.target.closest('#sitrem-assigned-resource-context')) closeAssignedResourceContextMenu();
            if (!event.target.closest('#sitrem-patient-context')) closePatientContextMenu();
            if (!autocompleteState.input || event.target.closest('.sitrem-autocomplete-field') || event.target.closest('#sitrem-autocomplete-menu')) return;
            closeAutocompleteMenu();
        });
        window.addEventListener('resize', () => {
            positionAutocompleteMenu();
            closeAssignedResourceContextMenu();
            closePatientContextMenu();
        });
        setupSearchableCatalog('sitrem-medical-consultation', medicalConsultationCatalog);
        setupSearchableCatalog('sitrem-operator-cause', incidentCauseCatalog);
        setupSearchableCatalog('sitrem-new-classification', medicalConsultationCatalog);
        setupSearchableCatalog('sitrem-new-cause', incidentCauseCatalog);
        updateClock();
        setInterval(updateClock, 15000);
        setInterval(() => {
            const modal = document.getElementById('sitrem-resource-calls-modal');
            if (state.authenticated && modal && !modal.classList.contains('hidden')) {
                void loadResourceCalls(false);
            }
        }, 5000);
    });
})();
