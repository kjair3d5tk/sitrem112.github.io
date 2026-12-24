// =================================================================
// DICCIONARIO DE TIPIFICACIONES Y TRIAJE - SÉNECA 112
// =================================================================

const DICCIONARIO_112 = {
    entornos: [
        "CARRETERA",
        "DOMICILIO",
        "METRO",
        "RENFE",
        "VIA PUBLICA",
        "ESTABLECIMIENTO",
        "RESIDENCIA",
        "HOSPITAL",
        "COMISARIA",
        "AEROPUERTO",
        "CENTRO DE ESTUDIOS",
        "LOCAL PUBLICO"
    ],
    categorias: {
        Accidente: {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_1",
                    texto: "¿Se trata de un accidente sin una variación más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Accidente",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Accidente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_2",
                    texto: "¿La persona se ha caído al agua, está sumergida, se está ahogando o ha sido sacada del agua?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Ahogamiento",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Ahogamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_3",
                    texto: "¿La persona ha quedado aplastada por un objeto, vehículo, árbol, estructura o maquinaria?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Aplastamiento",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Aplastamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_4",
                    texto: "¿Hay pérdida total o parcial de un miembro o parte del cuerpo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Amputación",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Amputación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_5",
                    texto: "¿La persona ha recibido una descarga eléctrica o sigue en contacto con electricidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Electrocución",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Electrocución; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_6",
                    texto: "¿Ha ocurrido durante el trabajo o en un entorno laboral?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Accidente Laboral",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Accidente Laboral; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_7",
                    texto: "¿La persona se ha caído?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Caída",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Caída; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_8",
                    texto: "¿La caída ha sido desde 3 metros o más, o desde una altura importante?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Caída gran altura (3)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Caída gran altura (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_9",
                    texto: "¿La persona necesita ser rescatada o no se puede acceder a ella con normalidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente / Precisa Rescate",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente ? PT: Precisa Rescate; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Accidente Aéreo": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_10",
                    texto: "¿El incidente encaja como Accidente Aéreo sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Aéreo / Accidente Aéreo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Aéreo ? PT: Accidente Aéreo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_11",
                    texto: "¿Se trata de una situación aeronáutica declarada como alarma general o riesgo inminente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Aéreo / Riesgo de/Nivel: Alarma General",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Aéreo ? PT: Riesgo de/Nivel: Alarma General; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_12",
                    texto: "¿Se ha declarado emergencia o accidente aéreo confirmado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Aéreo / Accidente/Nivel: Emergencia",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Aéreo ? PT: Accidente/Nivel: Emergencia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_13",
                    texto: "¿La aeronave transporta pasajeros?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Aéreo / Aeronave de pasajeros",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Aéreo ? PT: Aeronave de pasajeros; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_14",
                    texto: "¿Hay 5 o más pasajeros afectados o a bordo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Aéreo / Nº de pasajeros (5)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Aéreo ? PT: Nº de pasajeros (5); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Accidente Ferroviario": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_15",
                    texto: "¿El incidente encaja como Accidente Ferroviario sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Accidente Ferroviario",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Accidente Ferroviario; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_16",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_17",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_18",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_19",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_20",
                    texto: "¿Están implicadas mercancías peligrosas, productos químicos, combustibles o señalización ADR?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Mercancías Peligrosas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Mercancías Peligrosas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_21",
                    texto: "¿El accidente ocurre dentro de un túnel?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Accidente en Túnel",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Accidente en Túnel; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_22",
                    texto: "¿La magnitud del incidente es elevada o afecta a muchas personas/infraestructura?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / De Gran Envergadura",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: De Gran Envergadura; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_23",
                    texto: "¿Ha habido arrollamiento por tren o vehículo ferroviario?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente Ferroviario / Arrollamiento",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente Ferroviario ? PT: Arrollamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Accidente por Árbol": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_24",
                    texto: "¿El incidente encaja como Accidente por Árbol sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Accidente por Árbol",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Accidente por Árbol; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_25",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_26",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_27",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_28",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_29",
                    texto: "¿El incidente afecta a la circulación o bloquea una vía?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Afecta al Tráfico",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Afecta al Tráfico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_30",
                    texto: "¿Se da esta condición de la tabla: “Riesgo de”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Accidente por Árbol / Riesgo de",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Accidente por Árbol ? PT: Riesgo de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Aglomeraciones: {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_31",
                    texto: "¿El incidente encaja como Aglomeraciones sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Aglomeraciones / Aglomeraciones",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Aglomeraciones ? PT: Aglomeraciones; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_32",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Aglomeraciones / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Aglomeraciones ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_33",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Aglomeraciones / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Aglomeraciones ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_34",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Aglomeraciones / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Aglomeraciones ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_35",
                    texto: "¿Hay 10 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Aglomeraciones / Con Múltiples Atrapados (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Aglomeraciones ? PT: Con Múltiples Atrapados (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Agresión": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_36",
                    texto: "¿Hay agresión física, sexual o violencia en curso o reciente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Agresión",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Agresión; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_37",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_38",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_39",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_40",
                    texto: "¿Confirma que no hay armas visibles ni usadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Sin Armas",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Sin Armas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_41",
                    texto: "¿Hay armas o alguien está armado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión / Con Armas",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión ? PT: Con Armas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Agresión Sexual": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_42",
                    texto: "¿El incidente encaja como Agresión Sexual sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión Sexual / Agresión Sexual",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión Sexual ? PT: Agresión Sexual; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_43",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión Sexual / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión Sexual ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_44",
                    texto: "¿Hay 3 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión Sexual / Con Múltiples Heridos (3)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión Sexual ? PT: Con Múltiples Heridos (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_45",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Agresión Sexual / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Agresión Sexual ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Alarma: {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_46",
                    texto: "¿El incidente encaja como Alarma sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / Alarma",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: Alarma; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_47",
                    texto: "¿La alarma corresponde a incendio o humo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / De Incendio",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: De Incendio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_48",
                    texto: "¿La alarma corresponde a robo, intrusión o entrada no autorizada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / De Robo / De Intrusión",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: De Robo / De Intrusión; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_49",
                    texto: "¿La alarma corresponde a atraco o robo con intimidación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / De Atraco",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: De Atraco; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_50",
                    texto: "¿La alarma procede de un taxi o sistema de alarma de taxi?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / Del Sistema Taxi",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: Del Sistema Taxi; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_51",
                    texto: "¿Está implicado un vehículo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / De Vehículo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: De Vehículo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_52",
                    texto: "¿La llamada es por molestias causadas por una alarma sonando?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alarma / Molestias causadas por la Alarma",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alarma ? PT: Molestias causadas por la Alarma; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Alergia - Anafilaxia": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_53",
                    texto: "¿El incidente encaja como Alergia - Anafilaxia sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alergia - Anafilaxia / Alergia - Anafilaxia",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alergia - Anafilaxia ? PT: Alergia - Anafilaxia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_54",
                    texto: "¿Presenta dificultad respiratoria, hinchazón de cara/labios/lengua, mareo intenso o empeoramiento rápido tras alergia?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alergia - Anafilaxia / Shock Anafiláctico",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alergia - Anafilaxia ? PT: Shock Anafiláctico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Alerta - Menor Desaparecido": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_55",
                    texto: "¿El incidente encaja como Alerta - Menor Desaparecido sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alerta - Menor Desaparecido / Alerta - Menor Desaparecido",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alerta - Menor Desaparecido ? PT: Alerta - Menor Desaparecido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Alerta Sanitaria": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_56",
                    texto: "¿El incidente encaja como Alerta Sanitaria sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Alerta Sanitaria / Alerta Sanitaria",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Alerta Sanitaria ? PT: Alerta Sanitaria; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Allanamiento de Morada": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_57",
                    texto: "¿El incidente encaja como Allanamiento de Morada sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Allanamiento de Morada / Allanamiento de Morada",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Allanamiento de Morada ? PT: Allanamiento de Morada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_58",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Allanamiento de Morada / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Allanamiento de Morada ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Amenaza: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_59",
                    texto: "¿Hay una amenaza directa o verbal en curso?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza / Amenaza",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza ? PT: Amenaza; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_60",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_61",
                    texto: "¿La amenaza parece motivada por LGTBIfobia o discriminación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza / Manifiesta Motivo LGTBI",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza ? PT: Manifiesta Motivo LGTBI; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Amenaza de Bomba": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_62",
                    texto: "¿El incidente encaja como Amenaza de Bomba sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza de Bomba / Amenaza de Bomba",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza de Bomba ? PT: Amenaza de Bomba; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_63",
                    texto: "¿La amenaza de bomba afecta directamente al centro Madrid 112?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza de Bomba / Contra el centro MADRID112",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza de Bomba ? PT: Contra el centro MADRID112; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_64",
                    texto: "¿La amenaza afecta a un edificio o instalación de la Administración Regional?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Amenaza de Bomba / Contra edificio/instalación Administración Regional",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Amenaza de Bomba ? PT: Contra edificio/instalación Administración Regional; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Animal: {
            instruccionesGenerales: "No se acerque ni intente capturarlo. Mantenga distancia, evite que otras personas se acerquen y describa especie/tamaño.",
            preguntas: [
                {
                    id: "pt_65",
                    texto: "¿El incidente encaja como Animal sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Animal",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Animal; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_66",
                    texto: "¿El animal supone peligro para personas o tráfico?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Peligroso",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Peligroso; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_67",
                    texto: "¿Se trata de una especie protegida o fauna silvestre protegida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Protegido",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Protegido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_68",
                    texto: "¿El animal/persona presenta heridas visibles o dolor tras el incidente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Herido",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Herido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_69",
                    texto: "¿El animal/persona está fallecido o aparentemente sin vida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Muerto",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Muerto; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_70",
                    texto: "¿El animal está suelto y sin control?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Suelto",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Suelto; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_71",
                    texto: "¿Se comunica un animal perdido?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Animal / Perdido",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Animal ? PT: Perdido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Armas: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_72",
                    texto: "¿El incidente encaja como Armas sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Armas / Armas",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Armas ? PT: Armas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_73",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Armas / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Armas ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Atraco / Robo con Violencia o Intimidación": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_74",
                    texto: "¿El incidente encaja como Atraco / Robo con Violencia o Intimidación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Atraco / Robo con Violencia o Intimidación / Atraco / Robo con Violencia o Intimidación",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Atraco / Robo con Violencia o Intimidación ? PT: Atraco / Robo con Violencia o Intimidación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_75",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Atraco / Robo con Violencia o Intimidación / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Atraco / Robo con Violencia o Intimidación ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_76",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Atraco / Robo con Violencia o Intimidación / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Atraco / Robo con Violencia o Intimidación ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Avería": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_77",
                    texto: "¿El incidente encaja como Avería sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Avería / Avería",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Avería ? PT: Avería; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_78",
                    texto: "¿Existe riesgo actual para personas, bienes, tráfico o servicios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Avería / Con Riesgo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Avería ? PT: Con Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_79",
                    texto: "¿La avería o corte dura 30 minutos o más?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Avería / Duración del corte en minutos (30)",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Avería ? PT: Duración del corte en minutos (30); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_80",
                    texto: "¿La avería afecta a 2 o más calles?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Avería / Número calles afectadas (2)",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Avería ? PT: Número calles afectadas (2); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Búsqueda": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_81",
                    texto: "¿El incidente encaja como Búsqueda sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Búsqueda / Búsqueda",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Búsqueda ? PT: Búsqueda; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Carencia de Productos Esenciales": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_82",
                    texto: "¿El incidente encaja como Carencia de Productos Esenciales sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Carencia de Productos Esenciales / Carencia de Productos Esenciales",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Carencia de Productos Esenciales ? PT: Carencia de Productos Esenciales; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_83",
                    texto: "¿Es un riesgo o aviso preventivo antes de que ocurra el daño?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Carencia de Productos Esenciales / Riesgo de / Aviso de",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Carencia de Productos Esenciales ? PT: Riesgo de / Aviso de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Catástrofe Natural": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_84",
                    texto: "¿El incidente encaja como Catástrofe Natural sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Catástrofe Natural / Catástrofe Natural",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Catástrofe Natural ? PT: Catástrofe Natural; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Conflicto entre Particulares": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_85",
                    texto: "¿El incidente encaja como Conflicto entre Particulares sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Conflicto entre Particulares / Conflicto entre Particulares",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Conflicto entre Particulares ? PT: Conflicto entre Particulares; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_86",
                    texto: "¿Se da esta condición de la tabla: “Relativo a Menores en Casos de Separación”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Conflicto entre Particulares / Relativo a Menores en Casos de Separación",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Conflicto entre Particulares ? PT: Relativo a Menores en Casos de Separación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Consulta: {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_87",
                    texto: "¿El incidente encaja como Consulta sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Consulta / Consulta",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Consulta ? PT: Consulta; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Convulsiones: {
            instruccionesGenerales: "No sujete a la persona ni introduzca nada en la boca; retire objetos cercanos y, al terminar, colóquela de lado si respira.",
            preguntas: [
                {
                    id: "pt_88",
                    texto: "¿El incidente encaja como Convulsiones sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Convulsiones / Convulsiones",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Convulsiones ? PT: Convulsiones; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_89",
                    texto: "¿Se da esta condición de la tabla: “Antecedentes de Epilepsia”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Convulsiones / Antecedentes de Epilepsia",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Convulsiones ? PT: Antecedentes de Epilepsia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_90",
                    texto: "¿Se da esta condición de la tabla: “Fiebre Alta”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Convulsiones / Fiebre Alta",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Convulsiones ? PT: Fiebre Alta; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_91",
                    texto: "¿Se da esta condición de la tabla: “Inconsciente”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Convulsiones / Inconsciente",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Convulsiones ? PT: Inconsciente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Daños": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_92",
                    texto: "¿El incidente encaja como Daños sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños / Daños",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños ? PT: Daños; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_93",
                    texto: "¿Se da esta condición de la tabla: “En Bienes Privados”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños / En Bienes Privados",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños ? PT: En Bienes Privados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_94",
                    texto: "¿Se da esta condición de la tabla: “En Bienes Públicos”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños / En Bienes Públicos",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños ? PT: En Bienes Públicos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_95",
                    texto: "¿Se da esta condición de la tabla: “En Mobiliario Urbano”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños / En Mobiliario Urbano",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños ? PT: En Mobiliario Urbano; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_96",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Daños Estructurales": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_97",
                    texto: "¿El incidente encaja como Daños Estructurales sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Daños Estructurales",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Daños Estructurales; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_98",
                    texto: "¿Es un riesgo o aviso preventivo antes de que ocurra el daño?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Riesgo de / Aviso de",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Riesgo de / Aviso de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_99",
                    texto: "¿Se da esta condición de la tabla: “Hundimiento / Derrumbamiento”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Hundimiento / Derrumbamiento",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Hundimiento / Derrumbamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_100",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_101",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_102",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_103",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Daños Estructurales / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Daños Estructurales ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Dolor no Traumático": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_104",
                    texto: "¿El incidente encaja como Dolor no Traumático sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Dolor no Traumático / Dolor no Traumático",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Dolor no Traumático ? PT: Dolor no Traumático; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_105",
                    texto: "¿El dolor es en el pecho, opresivo o asociado a falta de aire/sudoración/mareo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Dolor no Traumático / De Pecho",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Dolor no Traumático ? PT: De Pecho; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Domicilio: {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_106",
                    texto: "¿Ocurre dentro de un domicilio o vivienda?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Domicilio / Domicilio",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Domicilio ? PT: Domicilio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_107",
                    texto: "¿Ocurre dentro de un domicilio o vivienda?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Domicilio / Persona No Responde a Llamada en su Domicilio",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Domicilio ? PT: Persona No Responde a Llamada en su Domicilio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_108",
                    texto: "¿Se solicita apertura de puerta sin indicios de riesgo para personas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Domicilio / Petición Apertura Puerta, Sin Riesgo",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Domicilio ? PT: Petición Apertura Puerta, Sin Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_109",
                    texto: "¿Existe riesgo actual para personas, bienes, tráfico o servicios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Domicilio / Petición Apertura Puerta, Con Riesgo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Domicilio ? PT: Petición Apertura Puerta, Con Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Emergencia Social": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_110",
                    texto: "¿El incidente encaja como Emergencia Social sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Emergencia Social",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Emergencia Social; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_111",
                    texto: "¿Se comunica una entrega anónima de un recién nacido/menor en adopción?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Entrega Anónima de niño en Adopción",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Entrega Anónima de niño en Adopción; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_112",
                    texto: "¿Hay un menor que necesita atención o soporte médico/social?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Menor Precisa Atención/Soporte Médico",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Menor Precisa Atención/Soporte Médico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_113",
                    texto: "¿La persona necesita alojamiento urgente o albergue?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Petición de Albergue / Alojamiento",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Petición de Albergue / Alojamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_114",
                    texto: "¿Hay una persona en situación de abandono o desamparo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Abandono / Desamparo",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Abandono / Desamparo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_115",
                    texto: "¿Hay menores implicados en mendicidad o explotación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Emergencia Social / Mendicidad de Menores",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Emergencia Social ? PT: Mendicidad de Menores; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Enfermedad: {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_116",
                    texto: "¿El incidente encaja como Enfermedad sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Enfermedad",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Enfermedad; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_117",
                    texto: "¿Nota palpitaciones, ritmo irregular, taquicardia o sensación de arritmia?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Arritmia / Palpitaciones",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Arritmia / Palpitaciones; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_118",
                    texto: "¿La persona está mareada, inestable o con sensación de desmayo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Mareo",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Mareo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_119",
                    texto: "¿Tiene desviación de boca, dificultad para hablar o pérdida de fuerza en cara/brazo/pierna?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Parálisis Facial",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Parálisis Facial; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_120",
                    texto: "¿La persona es diabética y presenta bajada/subida de azúcar, malestar o síntomas compatibles?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Patología Diabética (Excepto Coma)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Patología Diabética (Excepto Coma); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_121",
                    texto: "¿Tiene dificultad respiratoria intensa, labios morados, no puede hablar o empeora rápido?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Patología Respiratoria Grave",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Patología Respiratoria Grave; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_122",
                    texto: "¿Tiene dificultad respiratoria leve o moderada pero está consciente y habla?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Enfermedad / Patología Respiratoria Leve",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Enfermedad ? PT: Patología Respiratoria Leve; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Escape de Sustancias": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_123",
                    texto: "¿El incidente encaja como Escape de Sustancias sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Escape de Sustancias",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Escape de Sustancias; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_124",
                    texto: "¿La sustancia o riesgo es nuclear o radiológico?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Nucleares / Radiológicas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Nucleares / Radiológicas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_125",
                    texto: "¿La sustancia o riesgo es biológico/bacteriológico?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Bacteriológicos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Bacteriológicos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_126",
                    texto: "¿La sustancia implicada es química?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Químicas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Químicas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_127",
                    texto: "¿Hay olor/fuga de gas o sospecha de gas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Gas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Gas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_128",
                    texto: "¿El vertido/fuga es de gasolina, gasóleo u otro hidrocarburo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Hidrocarburos (Gasolina, Gasóleo, etc)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Hidrocarburos (Gasolina, Gasóleo, etc); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_129",
                    texto: "¿Es un riesgo o aviso preventivo antes de que ocurra el daño?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Riesgo de / Aviso de",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Riesgo de / Aviso de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_130",
                    texto: "¿Existe nube tóxica, vapor peligroso o afectación por inhalación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Escape de Sustancias / Nube Tóxica",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Escape de Sustancias ? PT: Nube Tóxica; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Estafa: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_131",
                    texto: "¿El incidente encaja como Estafa sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Estafa / Estafa",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Estafa ? PT: Estafa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_132",
                    texto: "¿La estafa se ha producido por internet, teléfono, SMS, banca online o medios digitales?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Estafa / Ciberestafa",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Estafa ? PT: Ciberestafa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_133",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Estafa / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Estafa ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Exhibicionismo: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_134",
                    texto: "¿El incidente encaja como Exhibicionismo sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Exhibicionismo / Exhibicionismo",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Exhibicionismo ? PT: Exhibicionismo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_135",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Exhibicionismo / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Exhibicionismo ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_136",
                    texto: "¿El exhibicionismo se ha realizado ante menores?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Exhibicionismo / Ante Menores",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Exhibicionismo ? PT: Ante Menores; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_137",
                    texto: "¿El exhibicionismo se ha realizado ante adultos?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Exhibicionismo / Ante Adultos",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Exhibicionismo ? PT: Ante Adultos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Explosión": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_138",
                    texto: "¿El incidente encaja como Explosión sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Explosión",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Explosión; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_139",
                    texto: "¿Hay indicios de atentado o intencionalidad terrorista?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Posible Atentado Terrorista",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Posible Atentado Terrorista; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_140",
                    texto: "¿Se ha encontrado un artefacto o existe riesgo de explosión?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Riesgo de Explosión-Hallazgo Artefacto",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Riesgo de Explosión-Hallazgo Artefacto; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_141",
                    texto: "¿Hay personas atrapadas o encerradas por la explosión/incidente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_142",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_143",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_144",
                    texto: "¿Hay 10 o más víctimas o afectados?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Con Múltiples Víctimas (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Con Múltiples Víctimas (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_145",
                    texto: "¿Está implicado un vehículo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / De Vehículo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: De Vehículo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_146",
                    texto: "¿Ocurre en una industria química o instalación con productos peligrosos?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Explosión / Industria Química",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Explosión ? PT: Industria Química; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Falsificación": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_147",
                    texto: "¿El incidente encaja como Falsificación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Falsificación / Falsificación",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Falsificación ? PT: Falsificación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_148",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Falsificación / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Falsificación ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_149",
                    texto: "¿La falsificación afecta a moneda o billetes?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Falsificación / De Moneda",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Falsificación ? PT: De Moneda; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_150",
                    texto: "¿La falsificación afecta a documentos, identidad, permisos o certificados?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Falsificación / De Documentos",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Falsificación ? PT: De Documentos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Filtración de Agua": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_151",
                    texto: "¿El incidente encaja como Filtración de Agua sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Filtración de Agua / Filtración de Agua",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Filtración de Agua ? PT: Filtración de Agua; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Hemorragia: {
            instruccionesGenerales: "Presione directamente la herida con paño limpio; no retire apósitos empapados, añada más encima.",
            preguntas: [
                {
                    id: "pt_152",
                    texto: "¿El incidente encaja como Hemorragia sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Hemorragia / Hemorragia",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Hemorragia ? PT: Hemorragia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_153",
                    texto: "¿La persona necesita ser rescatada o no se puede acceder a ella con normalidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Hemorragia / Precisa Rescate",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Hemorragia ? PT: Precisa Rescate; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_154",
                    texto: "¿La persona está inconsciente o ha perdido el conocimiento?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Hemorragia / Inconsciencia",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Hemorragia ? PT: Inconsciencia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_155",
                    texto: "¿La hemorragia se debe a golpe, caída, corte, accidente o traumatismo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Hemorragia / De Origen Traumático",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Hemorragia ? PT: De Origen Traumático; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_156",
                    texto: "¿La hemorragia aparece sin golpe o traumatismo previo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Hemorragia / De Origen No Traumático",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Hemorragia ? PT: De Origen No Traumático; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Herido: {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_157",
                    texto: "¿El animal/persona presenta heridas visibles o dolor tras el incidente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Herido",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Herido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_158",
                    texto: "¿Hay heridas abiertas, cortes o laceraciones?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Heridas",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Heridas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_159",
                    texto: "¿Parece haber fractura, deformidad o imposibilidad de mover una extremidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Fractura",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Fractura; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_160",
                    texto: "¿Hay lesión por golpe, caída o impacto?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Lesión Traumática (Golpe)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Lesión Traumática (Golpe); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_161",
                    texto: "¿Ha recibido golpe en la cabeza o hay alteración neurológica tras el golpe?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Traumatismo Cráneo Encefálico",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Traumatismo Cráneo Encefálico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_162",
                    texto: "¿La lesión afecta al ojo o visión?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Lesión Ocular",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Lesión Ocular; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_163",
                    texto: "¿La persona ha estado expuesta a frío intenso o presenta congelación/hipotermia?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Exposición al Frío / Congelación",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Exposición al Frío / Congelación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_164",
                    texto: "¿La persona ha estado expuesta a calor y presenta mareo, confusión, piel caliente o debilidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Exposición al Calor / Golpe Calor / Insolación",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Exposición al Calor / Golpe Calor / Insolación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_165",
                    texto: "¿La lesión se debe a mordedura, ataque o contacto con animal?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Herido / Ataque de Animal",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Herido ? PT: Ataque de Animal; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Incendio: {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_166",
                    texto: "¿El incidente encaja como Incendio sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio / Incendio",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio ? PT: Incendio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_167",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_168",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Incendio de Vegetación": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_169",
                    texto: "¿El incidente encaja como Incendio de Vegetación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Incendio de Vegetación",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Incendio de Vegetación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_170",
                    texto: "¿Arde vegetación forestal, monte, matorral o zona natural?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Incendio Forestal",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Incendio Forestal; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_171",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_172",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_173",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_174",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_175",
                    texto: "¿Se observa columna de humo o indicios de incendio de vegetación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Posible Incendio, Columna de Humo",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Posible Incendio, Columna de Humo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_176",
                    texto: "¿Se trata de una quema controlada comunicada o autorizada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Comunicación de Quema Controlada",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Comunicación de Quema Controlada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_177",
                    texto: "¿El incidente afecta a la circulación o bloquea una vía?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Incendio de Vegetación / Afecta al Tráfico",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Incendio de Vegetación ? PT: Afecta al Tráfico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Inconsciencia: {
            instruccionesGenerales: "Compruebe respiración. Si respira, posición lateral de seguridad; si no respira, iniciar RCP.",
            preguntas: [
                {
                    id: "pt_178",
                    texto: "¿La persona está inconsciente o ha perdido el conocimiento?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inconsciencia / Inconsciencia",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inconsciencia ? PT: Inconsciencia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_179",
                    texto: "¿La persona sigue inconsciente en este momento?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inconsciencia / No Recuperada",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inconsciencia ? PT: No Recuperada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_180",
                    texto: "¿La persona ha recuperado la consciencia tras el episodio?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inconsciencia / Recuperada",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inconsciencia ? PT: Recuperada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_181",
                    texto: "¿La persona necesita ser rescatada o no se puede acceder a ella con normalidad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inconsciencia / Precisa Rescate",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inconsciencia ? PT: Precisa Rescate; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Información sobre Incidente": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_182",
                    texto: "¿El incidente encaja como Información sobre Incidente sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Información sobre Incidente / Información sobre Incidente",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Información sobre Incidente ? PT: Información sobre Incidente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Infracción Administrativa": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_183",
                    texto: "¿El incidente encaja como Infracción Administrativa sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Infracción Administrativa / Infracción Administrativa",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Infracción Administrativa ? PT: Infracción Administrativa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_184",
                    texto: "¿Existe riesgo actual para personas, bienes, tráfico o servicios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Infracción Administrativa / Con Riesgo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Infracción Administrativa ? PT: Con Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Intoxicación": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_185",
                    texto: "¿El incidente encaja como Intoxicación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Intoxicación / Intoxicación",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Intoxicación ? PT: Intoxicación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_186",
                    texto: "¿La persona no puede hablar con normalidad, está somnolienta o no está alerta?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Intoxicación / No puede Hablar / No está Alerta",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Intoxicación ? PT: No puede Hablar / No está Alerta; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_187",
                    texto: "¿Puede tratarse de sobredosis o consumo de drogas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Intoxicación / Sobredosis por Drogas",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Intoxicación ? PT: Sobredosis por Drogas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_188",
                    texto: "¿La intoxicación es por humo, gas, vapores o inhalación de sustancias?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Intoxicación / Por Inhalación",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Intoxicación ? PT: Por Inhalación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Intoxicación Etílica": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_189",
                    texto: "¿El incidente encaja como Intoxicación Etílica sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Intoxicación Etílica / Intoxicación Etílica",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Intoxicación Etílica ? PT: Intoxicación Etílica; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Inundación": {
            instruccionesGenerales: "No atraviese zonas inundadas; suba a una zona segura y corte electricidad solo si puede hacerlo sin riesgo.",
            preguntas: [
                {
                    id: "pt_190",
                    texto: "¿El incidente encaja como Inundación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Inundación",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Inundación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_191",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_192",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_193",
                    texto: "¿Hay alguna persona atrapada o que no pueda salir por sus medios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Con Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Con Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_194",
                    texto: "¿Hay 3 o más personas atrapadas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Con Múltiples Atrapados (3)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Con Múltiples Atrapados (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_195",
                    texto: "¿Hay una bolsa de agua o encharcamiento que afecta a personas, viviendas o circulación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Bolsa de Agua / Encharcamiento",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Bolsa de Agua / Encharcamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_196",
                    texto: "¿Ocurre en instalaciones, trenes, túneles o estaciones de Metro?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Inundación / Nivel de Agua Inferior a 10 Centímetros",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Inundación ? PT: Nivel de Agua Inferior a 10 Centímetros; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Joyería, Incidente de Seguridad": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_197",
                    texto: "¿El incidente encaja como Joyería, Incidente de Seguridad sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Joyería, Incidente de Seguridad / Joyería, Incidente de Seguridad",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Joyería, Incidente de Seguridad ? PT: Joyería, Incidente de Seguridad; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_198",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Joyería, Incidente de Seguridad / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Joyería, Incidente de Seguridad ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_199",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Joyería, Incidente de Seguridad / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Joyería, Incidente de Seguridad ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Malos Tratos": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_200",
                    texto: "¿El incidente encaja como Malos Tratos sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Malos Tratos / Malos Tratos",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Malos Tratos ? PT: Malos Tratos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_201",
                    texto: "¿La víctima es menor de edad?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Malos Tratos / A Menor",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Malos Tratos ? PT: A Menor; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_202",
                    texto: "¿El agresor/maltratador está cerca o existe riesgo inmediato?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Malos Tratos / Proximidad del Maltratador / Situación de Riesgo",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Malos Tratos ? PT: Proximidad del Maltratador / Situación de Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Medio Ambiente": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_203",
                    texto: "¿El incidente encaja como Medio Ambiente sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Medio Ambiente / Medio Ambiente",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Medio Ambiente ? PT: Medio Ambiente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_204",
                    texto: "¿El incidente afecta a animales silvestres o fauna?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Medio Ambiente / Perjuicio a la Fauna",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Medio Ambiente ? PT: Perjuicio a la Fauna; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_205",
                    texto: "¿El incidente afecta a vegetación, árboles, plantas o flora?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Medio Ambiente / Perjuicio a la Flora",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Medio Ambiente ? PT: Perjuicio a la Flora; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_206",
                    texto: "¿Ocurre en un espacio protegido o zona ambiental sensible?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Medio Ambiente / Afecta a un Espacio Protegido",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Medio Ambiente ? PT: Afecta a un Espacio Protegido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_207",
                    texto: "¿Hay vertidos no controlados al suelo, agua o entorno?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Medio Ambiente / Vertidos Incontrolados",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Medio Ambiente ? PT: Vertidos Incontrolados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Meteorología Adversa": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_208",
                    texto: "¿El incidente encaja como Meteorología Adversa sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Meteorología Adversa / Meteorología Adversa",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Meteorología Adversa ? PT: Meteorología Adversa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_209",
                    texto: "¿Ocurre en instalaciones, trenes, túneles o estaciones de Metro?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Meteorología Adversa / En Zona AEMET: Metropolitana y Henares",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Meteorología Adversa ? PT: En Zona AEMET: Metropolitana y Henares; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_210",
                    texto: "¿Se da esta condición de la tabla: “En Zona AEMET: Sierra de Madrid”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Meteorología Adversa / En Zona AEMET: Sierra de Madrid",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Meteorología Adversa ? PT: En Zona AEMET: Sierra de Madrid; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_211",
                    texto: "¿Se da esta condición de la tabla: “En Zona AEMET: Sur, Vegas y Oeste”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Meteorología Adversa / En Zona AEMET: Sur, Vegas y Oeste",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Meteorología Adversa ? PT: En Zona AEMET: Sur, Vegas y Oeste; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Muerte: {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_212",
                    texto: "¿El incidente encaja como Muerte sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Muerte",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Muerte; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_213",
                    texto: "¿La muerte era esperada por enfermedad avanzada o situación conocida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Muerte Esperada",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Muerte Esperada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_214",
                    texto: "¿Se trata de persona terminal o anciana con fallecimiento esperado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Enfermo Terminal / Persona Anciana",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Enfermo Terminal / Persona Anciana; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_215",
                    texto: "¿Se desconoce la causa de la muerte?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Muerte por Causas Desconocidas",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Muerte por Causas Desconocidas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_216",
                    texto: "¿Hay indicios de muerte violenta, accidente, agresión o suicidio?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Muerte Violenta",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Muerte Violenta; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_217",
                    texto: "¿Se ha encontrado un cadáver?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Muerte / Hallazgo de Cadáver",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Muerte ? PT: Hallazgo de Cadáver; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Mujer: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_218",
                    texto: "¿El incidente encaja como Mujer sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Mujer",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Mujer; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_219",
                    texto: "¿Hay armas o alguien está armado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Con Armas",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Con Armas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_220",
                    texto: "¿Hay una amenaza directa o verbal en curso?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Amenaza",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Amenaza; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_221",
                    texto: "¿El autor sigue presente en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Autor Presente",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Autor Presente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_222",
                    texto: "¿Hay agresión física, sexual o violencia en curso o reciente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Agresión",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Agresión; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_223",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Mujer / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Mujer ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "No Emergencia": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_224",
                    texto: "¿El incidente encaja como No Emergencia sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / No Emergencia",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: No Emergencia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_225",
                    texto: "¿La llamada parece errónea pero se escucha audio ambiente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Llamada Errónea con Audio",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Llamada Errónea con Audio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_226",
                    texto: "¿La llamada parece errónea y no hay audio útil?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Llamada Errónea sin Audio",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Llamada Errónea sin Audio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_227",
                    texto: "¿La llamada parece de fax, módem o error técnico?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Llamada Errónea Técnica (Fax/Modem)",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Llamada Errónea Técnica (Fax/Modem); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_228",
                    texto: "¿Se ha encontrado un objeto perdido?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Hallazgo de Objeto Perdido",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Hallazgo de Objeto Perdido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_229",
                    texto: "¿La persona comunica la pérdida de un objeto?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Comunicación de Pérdida de Objeto",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Comunicación de Pérdida de Objeto; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_230",
                    texto: "¿La llamada parece una broma sin emergencia real?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Llamada de Broma",
                        prioridad: 2,
                        agencias: [],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Llamada de Broma; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_231",
                    texto: "¿La llamada parece maliciosa, reiterada o con intención de interferir?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "No Emergencia / Llamada Maliciosa",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como No Emergencia ? PT: Llamada Maliciosa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Olor Alarmante": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_232",
                    texto: "¿El incidente encaja como Olor Alarmante sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Olor Alarmante / Olor Alarmante",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Olor Alarmante ? PT: Olor Alarmante; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_233",
                    texto: "¿El alertante no puede seguir instrucciones o está desorientado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Olor Alarmante / Incapacidad del Llamante para Seguir Instrucciones",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Olor Alarmante ? PT: Incapacidad del Llamante para Seguir Instrucciones; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_234",
                    texto: "¿El olor procede de zona común, escalera, garaje o espacio compartido?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Olor Alarmante / En Zona de Uso Común",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Olor Alarmante ? PT: En Zona de Uso Común; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_235",
                    texto: "¿El olor es compatible con gas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Olor Alarmante / Olor a Gas",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Olor Alarmante ? PT: Olor a Gas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Otros Incidentes": {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_236",
                    texto: "¿El incidente encaja como Otros Incidentes sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Otros Incidentes",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Otros Incidentes; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_237",
                    texto: "¿Se da esta condición de la tabla: “Incidente Desconocido, Localización Conocida”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente Desconocido, Localización Conocida",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente Desconocido, Localización Conocida; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_238",
                    texto: "¿Se da esta condición de la tabla: “Incidente Desconocido, Localización Desconocida”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente Desconocido, Localización Desconocida",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente Desconocido, Localización Desconocida; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_239",
                    texto: "¿Se da esta condición de la tabla: “Llamada Idioma Desconocido, Localización Conocida”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Llamada Idioma Desconocido, Localización Conocida",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Llamada Idioma Desconocido, Localización Conocida; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_240",
                    texto: "¿Se da esta condición de la tabla: “Llamada Idioma Desconocido, Localización Desconocida”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Llamada Idioma Desconocido, Localización Desconocida",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Llamada Idioma Desconocido, Localización Desconocida; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_241",
                    texto: "¿Se da esta condición de la tabla: “Incidente No Contemplado, Relativo al Ámbito de Seguridad”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente No Contemplado, Relativo al Ámbito de Seguridad",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente No Contemplado, Relativo al Ámbito de Seguridad; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_242",
                    texto: "¿Se da esta condición de la tabla: “Incidente No Contemplado, Relativo al Ámbito Sanitario”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente No Contemplado, Relativo al Ámbito Sanitario",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente No Contemplado, Relativo al Ámbito Sanitario; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_243",
                    texto: "¿Se da esta condición de la tabla: “Incidente No Contemplado, Relativo al Ámbito de Rescate”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente No Contemplado, Relativo al Ámbito de Rescate",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente No Contemplado, Relativo al Ámbito de Rescate; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_244",
                    texto: "¿Se da esta condición de la tabla: “Incidente No Contemplado, de Ámbito Desconocido”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Otros Incidentes / Incidente No Contemplado, de Ámbito Desconocido",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Otros Incidentes ? PT: Incidente No Contemplado, de Ámbito Desconocido; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Paro Cardio-Respiratorio": {
            instruccionesGenerales: "Ponga el teléfono en manos libres. Compruebe respiración; si no respira, inicie compresiones torácicas y pida un DEA si hay cerca.",
            preguntas: [
                {
                    id: "pt_245",
                    texto: "¿El incidente encaja como Paro Cardio-Respiratorio sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Paro Cardio-Respiratorio / Paro Cardio-Respiratorio",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Paro Cardio-Respiratorio ? PT: Paro Cardio-Respiratorio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_246",
                    texto: "¿El paro ha sido presenciado o acaba de ocurrir?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Paro Cardio-Respiratorio / Presenciado",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Paro Cardio-Respiratorio ? PT: Presenciado; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_247",
                    texto: "¿La persona ha recuperado la consciencia tras el episodio?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Paro Cardio-Respiratorio / Recuperada",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Paro Cardio-Respiratorio ? PT: Recuperada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_248",
                    texto: "¿El acceso al afectado es difícil o requiere medios especiales?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Paro Cardio-Respiratorio / Difícil Acceso",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Paro Cardio-Respiratorio ? PT: Difícil Acceso; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Persona No Localizada": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_249",
                    texto: "¿El incidente encaja como Persona No Localizada sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / Persona No Localizada",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: Persona No Localizada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_250",
                    texto: "¿Se notifica la desaparición/extravío en entorno urbano?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / Notificación de Extravío en Medio Urbano",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: Notificación de Extravío en Medio Urbano; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_251",
                    texto: "¿Se ha localizado a una persona que constaba como extraviada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / Localización de Persona Extraviada",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: Localización de Persona Extraviada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_252",
                    texto: "¿La persona está perdida en un evento o aglomeración?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / En Acontecimiento Masivo",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: En Acontecimiento Masivo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_253",
                    texto: "¿Ocurre dentro de un domicilio o vivienda?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / No ha regresado al Domicilio",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: No ha regresado al Domicilio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_254",
                    texto: "¿Han pasado 24 horas o más desde la última vez que se tuvo noticia?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Persona No Localizada / Horas Transcurridas (24)",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Persona No Localizada ? PT: Horas Transcurridas (24); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Petición Transporte Sanitario": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_255",
                    texto: "¿El incidente encaja como Petición Transporte Sanitario sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Petición Transporte Sanitario / Petición Transporte Sanitario",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Petición Transporte Sanitario ? PT: Petición Transporte Sanitario; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_256",
                    texto: "¿El transporte sanitario se solicita por una situación urgente o clínicamente necesaria ahora?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Petición Transporte Sanitario / Urgente",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Petición Transporte Sanitario ? PT: Urgente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_257",
                    texto: "¿El transporte sanitario solicitado no es urgente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Petición Transporte Sanitario / No Urgente",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Petición Transporte Sanitario ? PT: No Urgente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Plan de Protección Civil": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_258",
                    texto: "¿El incidente encaja como Plan de Protección Civil sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Plan de Protección Civil",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Plan de Protección Civil; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_259",
                    texto: "¿Está relacionado con activación o gestión de PLATERCAM?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / PLATERCAM",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: PLATERCAM; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_260",
                    texto: "¿El plan o incidencia está relacionado con incendios forestales?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Por Incendios Forestales",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Por Incendios Forestales; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_261",
                    texto: "¿El plan o incidencia está relacionado con nieve, hielo o episodio invernal?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Por Inclemencias Invernales",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Por Inclemencias Invernales; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_262",
                    texto: "¿El plan o incidencia está relacionado con inundaciones?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Por Inundaciones",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Por Inundaciones; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_263",
                    texto: "¿El plan está activado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Activado",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Activado; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_264",
                    texto: "¿El plan está desactivado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Plan de Protección Civil / Desactivado",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Plan de Protección Civil ? PT: Desactivado; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Quemaduras: {
            instruccionesGenerales: "Enfríe la quemadura con agua corriente templada/fría 10-20 minutos si es seguro; no aplique pomadas ni rompa ampollas.",
            preguntas: [
                {
                    id: "pt_265",
                    texto: "¿El incidente encaja como Quemaduras sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Quemaduras",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Quemaduras; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_266",
                    texto: "¿Ha ocurrido durante el trabajo o en un entorno laboral?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Accidente Laboral",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Accidente Laboral; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_267",
                    texto: "¿Las quemaduras se han producido en un incendio activo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Hay Incendio",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Hay Incendio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_268",
                    texto: "¿Las quemaduras afectan al cuello?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Quemaduras en el Cuello",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Quemaduras en el Cuello; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_269",
                    texto: "¿Las quemaduras afectan a genitales?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Quemaduras en Genitales",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Quemaduras en Genitales; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_270",
                    texto: "¿Las quemaduras afectan a la cara?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Quemaduras en la Cara",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Quemaduras en la Cara; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_271",
                    texto: "¿En adulto, la zona quemada supera aproximadamente el 18% de superficie corporal?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Zona afectada más del 18% (Adultos)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Zona afectada más del 18% (Adultos); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_272",
                    texto: "¿En niño, la zona quemada supera aproximadamente el 10% de superficie corporal?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Quemaduras / Zona afectada supera el 10% (Niños)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Quemaduras ? PT: Zona afectada supera el 10% (Niños); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Reclamación": {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_273",
                    texto: "¿El incidente encaja como Reclamación sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Reclamación",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Reclamación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_274",
                    texto: "¿Se da esta condición de la tabla: “Por la Atención Telefónica Prestada por Madrid 112”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Por la Atención Telefónica Prestada por Madrid 112",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Por la Atención Telefónica Prestada por Madrid 112; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_275",
                    texto: "¿Se da esta condición de la tabla: “Por la Atención Telefónica Prestada por Especialista 112”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Por la Atención Telefónica Prestada por Especialista 112",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Por la Atención Telefónica Prestada por Especialista 112; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_276",
                    texto: "¿Se da esta condición de la tabla: “Por la Asistencia Recibida de un Servicio de Intervención”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Por la Asistencia Recibida de un Servicio de Intervención",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Por la Asistencia Recibida de un Servicio de Intervención; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_277",
                    texto: "¿Se da esta condición de la tabla: “Por Molestias Causadas por los Servicios de Intervención”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Por Molestias Causadas por los Servicios de Intervención",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Por Molestias Causadas por los Servicios de Intervención; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_278",
                    texto: "¿Se da esta condición de la tabla: “Por la Atención Telefónica Prestada por otro Teléfono de Emergencia”?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Reclamación / Por la Atención Telefónica Prestada por otro Teléfono de Emergencia",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Reclamación ? PT: Por la Atención Telefónica Prestada por otro Teléfono de Emergencia; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Rescate: {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_279",
                    texto: "¿El incidente encaja como Rescate sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rescate / Rescate",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rescate ? PT: Rescate; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_280",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rescate / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rescate ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_281",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rescate / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rescate ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_282",
                    texto: "¿La persona está atrapada y no puede liberarse por sí misma?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rescate / Persona Atrapada",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rescate ? PT: Persona Atrapada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_283",
                    texto: "¿La persona está encerrada en un ascensor?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rescate / Persona Encerrada en Ascensor",
                        prioridad: 0,
                        agencias: [
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rescate ? PT: Persona Encerrada en Ascensor; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Robo: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_284",
                    texto: "¿El incidente encaja como Robo sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Robo / Robo",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Robo ? PT: Robo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_285",
                    texto: "¿El autor o los autores siguen presentes en el lugar?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Robo / Autor/es Presente/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Robo ? PT: Autor/es Presente/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_286",
                    texto: "¿La llamada la realiza una tercera persona?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Robo / Comunicado por Tercera Persona",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Robo ? PT: Comunicado por Tercera Persona; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Rotura de Presa": {
            instruccionesGenerales: "No se exponga al riesgo. Aléjese, avise a quienes estén cerca, no use ascensores y espere en zona segura.",
            preguntas: [
                {
                    id: "pt_287",
                    texto: "¿El incidente encaja como Rotura de Presa sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rotura de Presa / Rotura de Presa",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rotura de Presa ? PT: Rotura de Presa; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_288",
                    texto: "¿Es un riesgo o aviso preventivo antes de que ocurra el daño?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Rotura de Presa / Riesgo de / Aviso de",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO",
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Rotura de Presa ? PT: Riesgo de / Aviso de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Samur: {
            instruccionesGenerales: "Mantenga a la persona localizada y acompañada si es seguro; no fuerce situaciones y avise si cambia el riesgo.",
            preguntas: [
                {
                    id: "pt_289",
                    texto: "¿El incidente encaja como Samur sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Samur / Samur",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Samur ? PT: Samur; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Secuestro: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_290",
                    texto: "¿El incidente encaja como Secuestro sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Secuestro / Secuestro",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Secuestro ? PT: Secuestro; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_291",
                    texto: "¿El secuestro o privación de libertad está ocurriendo ahora mismo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Secuestro / Incidente Produciéndose en este Momento",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Secuestro ? PT: Incidente Produciéndose en este Momento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Simulacro: {
            instruccionesGenerales: "Mantenga la línea, confirme dirección exacta y no se exponga a riesgos.",
            preguntas: [
                {
                    id: "pt_292",
                    texto: "¿El incidente encaja como Simulacro sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Simulacro / Simulacro",
                        prioridad: 2,
                        agencias: [
                            "C. Madrid"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Simulacro ? PT: Simulacro; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Sospecha: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_293",
                    texto: "¿El incidente encaja como Sospecha sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Sospecha",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Sospecha; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_294",
                    texto: "¿Hay personas sospechosas en la zona?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Persona/s Sospechosa/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Persona/s Sospechosa/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_295",
                    texto: "¿Cuántas personas sospechosas hay?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Número de Personas Sospechosas (0)",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Número de Personas Sospechosas (0); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_296",
                    texto: "¿Hay una carta, paquete u objeto sospechoso?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Carta / Paquete Sospechoso",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Carta / Paquete Sospechoso; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_297",
                    texto: "¿La sospecha se relaciona con posible delito común?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Sospecha Vinculada a Delincuencia Común",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Sospecha Vinculada a Delincuencia Común; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_298",
                    texto: "¿La sospecha puede estar vinculada a terrorismo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Sospecha Vinculada a Terrorismo",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Sospecha Vinculada a Terrorismo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_299",
                    texto: "¿Hay vehículos sospechosos?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Vehículo/s Sospechoso/s",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Vehículo/s Sospechoso/s; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_300",
                    texto: "¿El vehículo sospechoso tiene ocupantes dentro?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Sospecha / Con Ocupantes",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Sospecha ? PT: Con Ocupantes; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        Suicidio: {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_301",
                    texto: "¿El incidente encaja como Suicidio sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Suicidio / Suicidio",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Suicidio ? PT: Suicidio; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_302",
                    texto: "¿La conducta suicida implica riesgo de precipitación desde altura?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Suicidio / Por Precipitación",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Suicidio ? PT: Por Precipitación; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_303",
                    texto: "¿La conducta suicida implica gas, humo o intoxicación?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Suicidio / Por Gas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Suicidio ? PT: Por Gas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Tocoginecología": {
            instruccionesGenerales: "Mantenga a la persona en reposo, vigile consciencia y respiración, no le dé comida/bebida y siga instrucciones telefónicas.",
            preguntas: [
                {
                    id: "pt_304",
                    texto: "¿El incidente encaja como Tocoginecología sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Tocoginecología",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Tocoginecología; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_305",
                    texto: "¿Es su primer parto y el parto está en curso?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Parto en Curso - Primípara",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Parto en Curso - Primípara; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_306",
                    texto: "¿Ya ha tenido partos previos y el parto está en curso?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Parto en Curso - Multípara",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Parto en Curso - Multípara; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_307",
                    texto: "¿El embarazo no ha llegado a término?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Gestación No ha Llegado a Término",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Gestación No ha Llegado a Término; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_308",
                    texto: "¿Hay sospecha de aborto o pérdida gestacional?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Aborto",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Aborto; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_309",
                    texto: "¿Existe otra patología ginecológica u obstétrica no recogida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Otras Patologías",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Otras Patologías; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_310",
                    texto: "¿Las contracciones son cada 3 minutos o menos?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tocoginecología / Intervalo de las Contracciones minutos (3)",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tocoginecología ? PT: Intervalo de las Contracciones minutos (3); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Tráfico, Accidente de": {
            instruccionesGenerales: "Protéjase primero: sitúese fuera de la calzada si es seguro, señalice sin ponerse en riesgo y no mueva heridos salvo peligro inminente.",
            preguntas: [
                {
                    id: "pt_311",
                    texto: "¿El incidente encaja como Tráfico, Accidente de sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Tráfico, Accidente de",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Tráfico, Accidente de; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_312",
                    texto: "¿Están implicadas mercancías peligrosas, productos químicos, combustibles o señalización ADR?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Mercancías Peligrosas",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Mercancías Peligrosas; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_313",
                    texto: "¿Hay alguna persona herida?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Con Heridos",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Con Heridos; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_314",
                    texto: "¿Hay 10 o más personas heridas?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Con Múltiples Heridos (10)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Con Múltiples Heridos (10); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_315",
                    texto: "¿Hay una persona atropellada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Atropello",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Atropello; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_316",
                    texto: "¿Hay personas atrapadas o encerradas por la explosión/incidente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Atrapados",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Atrapados; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_317",
                    texto: "¿Hay vehículo volcado, aplastado o que ha dado vueltas de campana?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Vehículo Volcado (También con vehículo aplastado, vueltas de campana, etc)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Vehículo Volcado (También con vehículo aplastado, vueltas de campana, etc); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_318",
                    texto: "¿El vehículo tiene daños estructurales graves, airbag activado, salida de vía o choque fuerte?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Graves Daños Estructurales (EJ.: choque frontal o lateral, activación airbag, salida vía, etc)",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Graves Daños Estructurales (EJ.: choque frontal o lateral, activación airbag, salida vía, etc); después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_319",
                    texto: "¿La llamada procede de eCall y no hay comunicación de voz?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Accidente de / Llamada E-Call Sin Voz",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Accidente de ? PT: Llamada E-Call Sin Voz; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Tráfico, Alteración del": {
            instruccionesGenerales: "Protéjase primero: sitúese fuera de la calzada si es seguro, señalice sin ponerse en riesgo y no mueva heridos salvo peligro inminente.",
            preguntas: [
                {
                    id: "pt_320",
                    texto: "¿El incidente encaja como Tráfico, Alteración del sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Tráfico, Alteración del",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Tráfico, Alteración del; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_321",
                    texto: "¿Hay un obstáculo en la calzada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Obstáculo en Calzada",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Obstáculo en Calzada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_322",
                    texto: "¿Hay hielo en la calzada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Hielo en Calzada",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Hielo en Calzada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_323",
                    texto: "¿Hay nieve en la calzada?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Nieve en Calzada",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Nieve en Calzada; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_324",
                    texto: "¿Se necesita limpieza de carretera por suciedad, vertido, ramas, barro u obstáculo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Se Precisa Limpieza de Carretera",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Se Precisa Limpieza de Carretera; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_325",
                    texto: "¿La llamada es una petición de ayuda en carretera?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Alteración del / Petición de Ayuda en Carretera",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Alteración del ? PT: Petición de Ayuda en Carretera; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Tráfico, Infracción": {
            instruccionesGenerales: "Protéjase primero: sitúese fuera de la calzada si es seguro, señalice sin ponerse en riesgo y no mueva heridos salvo peligro inminente.",
            preguntas: [
                {
                    id: "pt_326",
                    texto: "¿El incidente encaja como Tráfico, Infracción sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Infracción / Tráfico, Infracción",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Infracción ? PT: Tráfico, Infracción; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_327",
                    texto: "¿Existe riesgo actual para personas, bienes, tráfico o servicios?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Tráfico, Infracción / Con Riesgo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Tráfico, Infracción ? PT: Con Riesgo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Trastorno Psiquiátrico": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_328",
                    texto: "¿El incidente encaja como Trastorno Psiquiátrico sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Trastorno Psiquiátrico",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Trastorno Psiquiátrico; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_329",
                    texto: "¿Es un paciente psiquiátrico en tratamiento que se ha descompensado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Paciente Descompensado, en Tratamiento",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Paciente Descompensado, en Tratamiento; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_330",
                    texto: "¿El paciente está violento o agresivo?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Paciente Violento / Agresivo",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Paciente Violento / Agresivo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_331",
                    texto: "¿La llamada la realiza el propio paciente?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Comunicado por el Paciente",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Comunicado por el Paciente; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_332",
                    texto: "¿La llamada la realiza una tercera persona?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Comunicado por Tercera Persona",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Comunicado por Tercera Persona; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_333",
                    texto: "¿Existe orden de ingreso y se solicita ambulancia psiquiátrica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Trastorno Psiquiátrico / Petición de Ambulancia Psiquiátrica con Orden de Ingreso",
                        prioridad: 1,
                        agencias: [
                            "SANITARIOS"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Trastorno Psiquiátrico ? PT: Petición de Ambulancia Psiquiátrica con Orden de Ingreso; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        },
        "Vehículo": {
            instruccionesGenerales: "Póngase a salvo, no se enfrente al autor, mantenga distancia y facilite descripción, dirección y sentido de huida si lo ve.",
            preguntas: [
                {
                    id: "pt_334",
                    texto: "¿El incidente encaja como Vehículo sin una PT más específica?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Vehículo / Vehículo",
                        prioridad: 0,
                        agencias: [
                            "SANITARIOS",
                            "BOMBEROS",
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Vehículo ? PT: Vehículo; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_335",
                    texto: "¿El vehículo presenta síntomas de abandono?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Vehículo / Con Síntomas de Abandono",
                        prioridad: 2,
                        agencias: [
                            "POLICIA",
                            "GUARDIA CIVIL DE TRÁFICO"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Vehículo ? PT: Con Síntomas de Abandono; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                },
                {
                    id: "pt_336",
                    texto: "¿El vehículo presenta síntomas de haber sido sustraído o manipulado?",
                    tipo: "sino",
                    resultadoSi: {
                        subcategoria: "Vehículo / Con Síntomas de Sustracción",
                        prioridad: 2,
                        agencias: [
                            "POLICIA"
                        ],
                        instruccionesEspecificas: "Confirmar localización exacta, teléfono de retorno, número de afectados y riesgos activos. Clasificar como Vehículo ? PT: Con Síntomas de Sustracción; después preguntar SG y despachar/transferir según tabla oficial."
                    }
                }
            ]
        }
    }
};

// Metadatos operativos que convierten las PT cuantitativas en campos reales.
// Las preguntas derivadas reutilizan el valor de su pregunta base para no pedir
// dos veces, por ejemplo, el numero de heridos y el umbral de multiples heridos.
const CAMPOS_NUMERICOS_112 = {
    pt_8:   { etiqueta: "Altura de la caida", unidad: "metros", min: 0, max: 1000, step: 0.1, operador: "gte", umbral: 3 },
    pt_14:  { etiqueta: "Numero de pasajeros afectados o a bordo", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 5, actualizaAfectados: true },
    pt_16:  { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_17:  { derivadaDe: "pt_16", operador: "gte", umbral: 10 },
    pt_18:  { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_19:  { derivadaDe: "pt_18", operador: "gte", umbral: 3 },
    pt_25:  { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_26:  { derivadaDe: "pt_25", operador: "gte", umbral: 10 },
    pt_27:  { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_28:  { derivadaDe: "pt_27", operador: "gte", umbral: 3 },
    pt_32:  { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_33:  { derivadaDe: "pt_32", operador: "gte", umbral: 10 },
    pt_34:  { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_35:  { derivadaDe: "pt_34", operador: "gte", umbral: 10 },
    pt_37:  { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_38:  { derivadaDe: "pt_37", operador: "gte", umbral: 10 },
    pt_43:  { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_44:  { derivadaDe: "pt_43", operador: "gte", umbral: 3 },
    pt_79:  { etiqueta: "Duracion de la averia o corte", unidad: "minutos", min: 0, max: 99999, step: 1, operador: "gte", umbral: 30 },
    pt_80:  { etiqueta: "Numero de calles afectadas", unidad: "calles", min: 0, max: 999, step: 1, operador: "gte", umbral: 2 },
    pt_100: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_101: { derivadaDe: "pt_100", operador: "gte", umbral: 10 },
    pt_102: { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_103: { derivadaDe: "pt_102", operador: "gte", umbral: 3 },
    pt_141: { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_142: { derivadaDe: "pt_141", operador: "gte", umbral: 3 },
    pt_143: { etiqueta: "Numero de personas heridas o afectadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_144: { derivadaDe: "pt_143", operador: "gte", umbral: 10 },
    pt_167: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_168: { derivadaDe: "pt_167", operador: "gte", umbral: 10 },
    pt_171: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_172: { derivadaDe: "pt_171", operador: "gte", umbral: 10 },
    pt_173: { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_174: { derivadaDe: "pt_173", operador: "gte", umbral: 3 },
    pt_191: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_192: { derivadaDe: "pt_191", operador: "gte", umbral: 10 },
    pt_193: { etiqueta: "Numero de personas atrapadas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_194: { derivadaDe: "pt_193", operador: "gte", umbral: 3 },
    pt_196: { etiqueta: "Nivel del agua", unidad: "centimetros", min: 0, max: 9999, step: 1, operador: "lte", umbral: 10 },
    pt_254: { etiqueta: "Tiempo desde la ultima noticia", unidad: "horas", min: 0, max: 99999, step: 1, operador: "gte", umbral: 24 },
    pt_271: { etiqueta: "Superficie corporal afectada en adulto", unidad: "%", min: 0, max: 100, step: 1, operador: "gte", umbral: 18 },
    pt_272: { etiqueta: "Superficie corporal afectada en nino", unidad: "%", min: 0, max: 100, step: 1, operador: "gte", umbral: 10 },
    pt_280: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_281: { derivadaDe: "pt_280", operador: "gte", umbral: 10 },
    pt_295: { etiqueta: "Numero de personas sospechosas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1 },
    pt_310: { etiqueta: "Intervalo entre contracciones", unidad: "minutos", min: 1, max: 999, step: 1, operador: "lte", umbral: 3 },
    pt_313: { etiqueta: "Numero de personas heridas", unidad: "personas", min: 0, max: 999, step: 1, operador: "gte", umbral: 1, actualizaAfectados: true },
    pt_314: { derivadaDe: "pt_313", operador: "gte", umbral: 10 }
};

// En trafico no se movilizan sanitarios sin heridos ni bomberos sin una
// necesidad tecnica: mercancias peligrosas, atrapados, vuelco, danos graves
// o un vehiculo inmovilizado que precise retirada tecnica.
const AJUSTES_TRAFICO_112 = {
    pt_311: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_312: { prioridad: 0, agencias: ["BOMBEROS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_313: { prioridad: 1, agencias: ["SANITARIOS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_314: { prioridad: 0, agencias: ["SANITARIOS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_315: { prioridad: 0, agencias: ["SANITARIOS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_316: { prioridad: 0, agencias: ["SANITARIOS", "BOMBEROS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_317: { prioridad: 0, agencias: ["BOMBEROS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_318: { prioridad: 0, agencias: ["BOMBEROS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_319: { prioridad: 1, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_320: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_321: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_322: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_323: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_324: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_325: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_326: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_327: { prioridad: 1, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_334: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_335: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] },
    pt_336: { prioridad: 2, agencias: ["POLICIA", "GUARDIA CIVIL DE TRÁFICO"] }
};

const categoriaAlteracionTrafico = DICCIONARIO_112.categorias["Tráfico, Alteración del"];
if (categoriaAlteracionTrafico && !categoriaAlteracionTrafico.preguntas.some(pregunta => pregunta.id === "pt_337")) {
    categoriaAlteracionTrafico.preguntas.push({
        id: "pt_337",
        texto: "¿Hay un vehículo inmovilizado que bloquea la vía o precisa retirada técnica?",
        tipo: "sino",
        resultadoSi: {
            subcategoria: "Tráfico, Alteración del / Vehículo Inmovilizado",
            prioridad: 1,
            agencias: ["BOMBEROS", "POLICIA", "GUARDIA CIVIL DE TRÁFICO"],
            instruccionesEspecificas: "Confirme la ubicación y posición del vehículo, la vía afectada y si existe riesgo inmediato para los ocupantes o el tráfico."
        }
    });
}

Object.values(DICCIONARIO_112.categorias).forEach(categoria => {
    (categoria.preguntas || []).forEach(pregunta => {
        const ajusteTrafico = AJUSTES_TRAFICO_112[pregunta.id];
        if (ajusteTrafico) Object.assign(pregunta.resultadoSi, ajusteTrafico);

        const campoNumerico = CAMPOS_NUMERICOS_112[pregunta.id];
        if (campoNumerico) {
            const confirmaCantidad = !campoNumerico.derivadaDe
                && campoNumerico.actualizaAfectados === true
                && Number(campoNumerico.umbral) === 1;
            pregunta.tipo = campoNumerico.derivadaDe
                ? "derivada"
                : (confirmaCantidad ? "sino_numero" : "numero");
            pregunta.numero = { ...campoNumerico, requiereConfirmacion: confirmaCantidad };
        }

        const agencias = Array.isArray(pregunta.resultadoSi.agencias)
            ? pregunta.resultadoSi.agencias
            : [];
        pregunta.resultadoSi.requiereAfectados = agencias.includes("SANITARIOS")
            || !!(campoNumerico && campoNumerico.actualizaAfectados);
    });
});
