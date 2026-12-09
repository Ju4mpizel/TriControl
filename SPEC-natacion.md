# SPEC · TriControl Natación V1

Versión 0.6 · diciembre 2026 · modelo v2 (`docs/DATABASE.md`) · Supabase (datos, login y tiempo real) + Dexie como bandeja de salida sin conexión.

Referencia visual y de flujo: `docs/demo/index.html`. Modelo de datos: `docs/DATABASE.md`. Orden de trabajo: `PLAN.md`.

## 1. Objetivo

Que un equipo de jueces pueda cronometrar la natación de un triatlón en **piscina**: el developer configura el evento, se inscribe a los participantes y se llama lista; cada juez toma su carril y asigna gorros; el juez principal larga, detiene o reinicia la natación de cada distancia; los jueces cuentan largos (guardando el tiempo de cada largo) y marcan la salida del agua; todos ven la lista de participantes, la ficha de cada uno y el podio; y cada participante ve, desde su cuenta, su propio dashboard de natación.

### Dentro de la V1
- Crear y configurar eventos (con cupo, modalidad y la configuración de natación: piscina o aguas abiertas, hora de largada) y categorías.
- Inscribir participantes (manual e importando CSV).
- Llamado de lista.
- Mi carril con colores de gorro.
- Largada con cuenta regresiva, detener de emergencia, reanudar y reiniciar.
- Cronómetro: `+1` por largo con tiempo de cada largo, salida del agua, deshacer, abandono (DNF) y lista de los que terminaron natación.
- Lista de participantes y ficha con parciales.
- Correcciones por el juez principal, con historial.
- Podio en vivo por distancia, con filtro de categoría y secciones por disciplina (en la V1 solo Natación funciona).
- Exportar resultados a CSV.
- PWA instalable que funciona sin conexión.
- Supabase: login real con correo y contraseña, datos compartidos entre celulares y tiempo real.
- Roles globales `developer` y `user`, con "Ver como" para el developer.
- Eventos de prueba (`isTest`) con "Reiniciar tiempos".
- Vista del participante: sus triatlones y su dashboard de natación con estadísticas, historia y consejos.
- Cronometraje en aguas abiertas: jueces en boyas con teclado de dorsales (paso posterior a la prueba con Cris, que es en piscina).

### Fuera de la V1 (pero el modelo ya lo contempla)
- T1, ciclismo, T2 y running.
- App en tiendas (Capacitor).
- Vista del participante en ciclismo y running (en la V1 solo natación).
- Admin global separado del developer. Ver `IDEAS.md`.
- Podios de Ciclismo, Running y clasificación Oficial (en la V1 aparecen como "Próximamente").
- Series u oleadas (varias largadas dentro de una distancia). Confirmado con Cris: todos largan juntos repartidos en los carriles. Si algún día hacen falta, `docs/DATABASE.md` explica cómo sumarlas. Ver `IDEAS.md`.

> Los registros de tiempo se guardan primero en el celular (Dexie, bandeja de salida) y se suben a Supabase con upsert por `id` cuando hay señal. Por eso el diseño ya está listo para varios dispositivos: IDs generados en el dispositivo, eventos con hora, nada se borra.

## 1.1 Flujo completo

Este es el recorrido de cada rol, pantalla por pantalla. Para los jueces es el mismo de la demo, con dos agregados: elegir distancia (si hay varias) y llamado de lista.

**Juez principal**
Login (J1) → Mis eventos (J2) → Etapa y distancia (J3) → Llamado de lista (J4) → Mi carril (J5) → Largada (J6) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Juez**
Login (J1) → Mis eventos (J2) → Etapa y distancia (J3) → Mi carril (J5) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Juez en aguas abiertas** (paso de aguas abiertas)
Login (J1) → Mis eventos (J2) → Etapa y distancia (J3) → Mi boya (J5b) → Registro de dorsales (J7b) → Podio (J9) / Participantes (J8)

**Participante** (cuenta `user` vinculada a una inscripción)
Login (J1) → Triatlones (P1) → Etapa (P2) → Mi natación (P3)

**Developer**
Login (J1) → Mis eventos (J2, ve todos) → lo mismo que el rol elegido en "Ver como" (Juez principal, Juez o Participante). Además, la administración: Eventos (A1) → Configuración del evento (A2) → Participantes (A4) → Jueces (A5).

Una vez dentro de la natación de una distancia, la navegación es con **pestañas abajo**, como en la demo: Carril · Largada (solo juez principal) · Cronómetro · Podio · Participantes.

**Jerarquía:** Evento → Distancia → Categoría. Un evento tiene una o más distancias (Sprint, Olímpico…); cada distancia tiene sus categorías (grupos de competidores por género y edad) y **una sola largada**: todos sus nadadores salen juntos (confirmado con Cris). No hay tabla de largadas: carriles, boyas y tiempos cuelgan directo de la distancia (`raceId`). Casi siempre hay una distancia por evento. **Si el evento tiene una sola distancia, la interfaz nunca muestra ese nivel**: no hay selector ni etiqueta de distancia.

**Eventos de prueba:** ya no hay seed local. El developer usa **"Crear evento de prueba"**, que crea en Supabase un evento como el Triatlón Departamental (una distancia Sprint de 750 m = 15 largos en piscina de 50 m, 6 carriles, máx. 5, categorías por género y edad y 25 nadadores) con `isTest: true`. Un evento de prueba:
- lleva la etiqueta **"PRUEBA"**;
- solo lo ven los developers y quienes participan en él (como juez o participante);
- tiene el botón **"Reiniciar tiempos"**, que anula (`voided`, con motivo, quién y cuándo) todos sus registros de tiempo y la natación vuelve a "sin largar". Nada se borra.

## 2. Glosario

| Término | Significado |
|---|---|
| Evento | Un triatlón en una fecha y lugar. |
| Distancia | Una prueba dentro del evento con sus metros de natación, ciclismo y running (Sprint, Olímpico…). En el código, `race`. |
| Modalidad | Tipo de distancia: Súper Sprint, Sprint, Paratriatlón, Olímpico, Half Ironman, Ironman, Ultraman o Personalizada. Elegirla rellena las distancias por defecto, que el admin puede editar. |
| Categoría | Grupo de competidores dentro de una distancia, por género y rango de edad (ej. Damas 30–39). |
| Largada | Salida de todos los nadadores de una distancia. Cada distancia tiene una; su configuración (hora, cuenta regresiva) vive en la distancia. |
| Largo | Un recorrido de la piscina de punta a punta (ej. 50 m). Se cuenta **por largo**. |
| Carril | Carril de la piscina. Solo se usan los **carriles habilitados** de la distancia (ej. 2 a 7). Un juez controla un carril con hasta N nadadores. |
| Aguas abiertas | Natación en lago, río o mar, en un circuito de una o más vueltas. |
| Punto de control (boya) | Lugar del circuito con nombre, orden y metros desde la largada, donde un juez registra los dorsales que pasan. El último es la salida del agua. |
| Tramo | Recorrido entre dos puntos de control. En aguas abiertas es lo que el largo en piscina. |
| Gorro | Color del gorro del nadador, para encontrarlo rápido en el agua. No hay color por defecto: lo elige el juez en Mi carril. |
| Intento | Número de largada de una distancia. Sube con cada reinicio (falsa salida). |
| Evento de prueba | Evento con `isTest: true`, para ensayar. Etiqueta "PRUEBA" y "Reiniciar tiempos". |
| Ver como | Selector del developer para usar la app exactamente como Juez principal, Juez o Participante. |

## 3. Roles

Login real con Supabase Auth (correo y contraseña). Hay dos niveles de rol.

**Globales** (`profiles.globalRole`):

| Rol | Puede |
|---|---|
| Developer | Todo, en todos los eventos, sin necesitar asignación como juez. Administra eventos, distancias, participantes y jueces, crea eventos de prueba y tiene el selector **"Ver como"**. |
| User | Lo que le den sus roles por evento. Toda cuenta nueva es `user`. |

El rol de admin se separará del developer más adelante (ver `IDEAS.md`). Hacerse developer se hace a mano en Supabase; la app nunca lo ofrece.

**Por evento:**

| Rol | Cómo se obtiene | Puede |
|---|---|---|
| Juez principal | `eventStaff.role = 'head_judge'` | Lo mismo que un juez + largar, detener, reanudar y reiniciar la natación de cada distancia; corregir tiempos; cambiar estados (DNF/DSQ). |
| Juez | `eventStaff.role = 'judge'` | Llamado de lista, tomar un carril, asignar gorros, contar largos, marcar salidas, marcar abandono (DNF) con motivo, deshacer sus propios registros. |
| Participante | Inscripción cuyo `participants.userId` es su cuenta | Ver sus triatlones y su dashboard (P1–P3). Solo lectura. |

**Ver como:** el developer elige Juez principal, Juez o Participante (y, en ese caso, a qué participante mirar) y la app se ve y se comporta **exactamente** como para ese rol. Se guarda en la sesión del dispositivo.

**Seguridad:** RLS en todas las tablas. La app usa solo la publishable key (`sb_publishable_...`, en `VITE_SUPABASE_PUBLISHABLE_KEY`); la secret key (`sb_secret_...`) nunca entra al código ni al repositorio. Un user sin rol en un evento solo puede leer los eventos publicados (los de prueba, solo si participa) y nada de sus tiempos fuera de lo que muestra la vista del participante.

## 4. Modelo de datos

**La referencia es `docs/DATABASE.md` (versión 2)**: tablas, diagrama, restricciones, RLS, Realtime y `server_now()`. Aquí va solo lo que la app necesita saber.

- Vive en Supabase (Postgres, migraciones en `supabase/migrations/`) en snake_case; el repo traduce a camelCase y las pantallas solo ven el repo.
- Dexie queda como **bandeja de salida**: los `timingEvents` se guardan primero en el celular y se suben con upsert por `id`.
- Tablas: `profiles`, `events` (con `isTest` y `maxParticipants`), `races`, `swimCheckpoints`, `categories`, `eventStaff`, `participants` (con `userId`, `email` y `club` opcionales), `registrations`, `laneAssignments`, `checkpointAssignments` y `timingEvents` (con `receivedAt`).
- **No hay tabla `waves`.** Cada distancia tiene una sola largada. `laneAssignments` y `timingEvents` llevan `raceId`. El estado de la largada (sin largar, cuenta regresiva, en curso, detenida, terminada) y el intento actual **se calculan** de los `timingEvents`; no se guardan.
- **Toda la configuración de natación vive en `races`:**

| Campo | Piscina | Aguas abiertas |
|---|---|---|
| `swimType` | `'pool'` | `'open_water'` |
| `swimDistance` | metros totales, múltiplo de `poolLength` | metros totales |
| `poolLength` | 25, 50… | — |
| `laneNumbers` | carriles habilitados, ej. `[2,3,4,5,6,7]` | — |
| `maxPerLane` | ej. 5 | — |
| `openWaterLaps` | — | vueltas al circuito |
| `minSplitSeconds` | aviso de doble toque por largo | aviso de doble registro por tramo |
| `scheduledStartAt` | hora programada de largada | igual |
| `countdownSeconds` | 3, 5 o 10 | igual |

- **Aguas abiertas:** `swimCheckpoints` (boyas: `position`, `name`, `distanceFromStart`, `isExit`; exactamente una salida) y `checkpointAssignments` (qué juez está en cada punto; puede haber varios).
- **Gorro:** `registrations.capColor` es opcional; sin valor = "Sin gorro" (lo elige el juez en J5).

**Hora de largada:** `scheduledStartAt` es solo la hora **programada** (la que se muestra en J3). La hora **real** sale del `WAVE_STARTED` válido del intento actual y nunca se guarda.

**Vincular un participante a su cuenta:** si el admin carga el correo y la cuenta ya existe, se guarda `userId`; si se crea después, se vincula al iniciar sesión por primera vez con ese correo.

**Hora del servidor:** un RPC `server_now()` devuelve la hora de Supabase; `lib/clock.js` calcula el desfase del celular y `now()` lo corrige, para que los toques de distintos celulares sean comparables.

**Tipos de `timingEvents`:**
`WAVE_COUNTDOWN_STARTED`, `WAVE_COUNTDOWN_CANCELLED`, `WAVE_STARTED`, `WAVE_STOPPED`, `WAVE_RESUMED`, `WAVE_RESTARTED`, `LAP` (piscina), `CHECKPOINT` (aguas abiertas: `checkpointId` y `lapNumber` = vuelta), `SWIM_EXIT`, `STATUS_CHANGED`, `CORRECTION`. Los `WAVE_*` conservan el nombre por compatibilidad con el dominio, pero se refieren a la largada de la distancia.

**Distancias por defecto** (`src/domain/modalities.js`; natación / ciclismo / running):

| Modalidad | Natación | Ciclismo | Running |
|---|---|---|---|
| Súper Sprint | 350 m | 10 km | 2,5 km |
| Sprint | 750 m | 20 km | 5 km |
| Paratriatlón | 750 m | 20 km | 5 km |
| Olímpico | 1500 m | 40 km | 10 km |
| Half Ironman | 1900 m | 90 km | 21,1 km |
| Ironman | 3800 m | 180 km | 42,2 km |
| Ultraman | 10 km | 415 km | 85 km |
| Personalizada | (vacío) | (vacío) | (vacío) |

**Abandono:** "Abandonó" registra un `STATUS_CHANGED` con su hora y `meta: { status: 'dnf', reason }`, y pone la inscripción en `dnf` con `statusReason`. No hace falta completar los largos.

**Restricciones:**
- `bib` único por evento.
- La categoría y la inscripción deben ser de la misma distancia.
- Una inscripción solo puede estar en **un** carril por distancia; un carril tiene un solo juez y debe estar en `laneNumbers`.
- Un carril no puede tener más de `maxPerLane` nadadores (de su distancia).
- Aguas abiertas: posiciones de boya únicas por distancia y exactamente una salida (`isExit`).
- Cupo: si el evento tiene `maxParticipants`, no se inscribe por encima.
- `lengthsRequired = swimDistance / poolLength` (debe ser entero; validar al configurar). Ej.: 350/50 = 7, 750/50 = 15, 1500/50 = 30, 1900/50 = 38, 3800/50 = 76; 310/50 no es válido.

## 5. Cálculos (`src/domain/`)

Todo con tests en Vitest.

- **Tiempo de la natación:** desde el `WAVE_STARTED` del intento actual. Los intervalos entre `WAVE_STOPPED` y `WAVE_RESUMED` **no cuentan** (regla de la V1, configurable más adelante).
- **Tiempo de largo:** `capturedAt` del LAP n menos el del LAP n−1 (o la largada si n = 1), restando pausas que caigan en medio.
- **Tiempo de natación:** `SWIM_EXIT` menos la largada, restando pausas.
- **Ritmo:** tiempo de natación por 100 m de la distancia.
- **Puesto:** orden por tiempo de natación dentro de la **distancia** (nunca entre distancias distintas). Con filtro (género o categoría), el puesto se recalcula dentro del grupo filtrado.
- **Solo cuentan** los eventos con `voided: false` y del `attempt` actual de la distancia.
- **Tiempo de tramo** (aguas abiertas): `capturedAt` del `CHECKPOINT` menos el del punto anterior (o la largada), restando pausas. Se identifica por boya y vuelta.
- **Correcciones:** un `CORRECTION` lleva en `meta` `{ targetId, previousCapturedAt, newCapturedAt }` y reemplaza la hora del registro original. Si hay varias sobre el mismo registro, vale la última válida. **Si se anula una corrección, el registro vuelve a la hora anterior** (la corrección previa válida o la original).
- **Numeración de largos:** por orden de toque válido. Si se deshace el largo 3, el siguiente toque es el 3. Los toques después de la salida no cuentan.
- **Empates:** se deciden **a la décima de segundo** (la precisión que se muestra). Mismo tiempo = mismo puesto, y el siguiente salta (1, 1, 3). Sin tiempo o con DNS/DNF/DSQ: al final, sin puesto.
- **Truncar, no redondear:** 41,29 s se muestra 0:41.2.
- **Cuenta regresiva:** `WAVE_COUNTDOWN_STARTED` guarda los segundos en `meta.seconds`.
- **Reinicio:** `WAVE_RESTARTED` lleva en `meta.attempt` el intento que se reinicia; el intento actual es ese + 1.
- **Natación terminada** (de una distancia): cuando todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.
- **Estadísticas del participante** (todas con tests de horas fijas; "parciales" = largos en piscina o tramos en aguas abiertas):
  - Por carrera: tiempo, puesto general y en su categoría, **percentil** ("más rápido que el X%": porcentaje de los que terminaron en su distancia con peor tiempo), ritmo /100 m, parciales con acumulado, promedio, más rápido y más lento.
  - **Regularidad:** coeficiente de variación de sus parciales (desviación estándar / promedio). Menos es más parejo.
  - **Ritmo por mitades:** ritmo /100 m de la primera mitad de la distancia contra la segunda. Segunda más rápida = **split negativo**; más lenta = **split positivo**. Con un número impar de largos, el largo del medio se reparte entre las dos mitades.
  - **Comparación:** promedio del evento y promedio de su categoría (de los que terminaron en su distancia), el 1.º, y la **distribución** de tiempos del evento con su posición.
  - **Historia:** sus inscripciones anteriores con la misma `swimDistance` y el mismo `swimType` → récord personal (con aviso si lo acaba de batir), evolución en el tiempo y mejora o retroceso contra la anterior.
  - **Consejos automáticos** por reglas simples y explicables, sin IA, con umbrales fijos en `domain/`: caída de ritmo (segunda mitad claramente más lenta), largo atípico (un parcial muy lejos de su promedio), regularidad (alta o baja frente al evento) y tramo más lento en aguas abiertas. Cada consejo dice qué número lo provocó.

## 6. Pantallas

### Admin (solo developer)

El admin mínimo (paso 7) cubre: crear, editar y borrar evento con el formulario de A2 (evento + cuadro de natación + cuadros de ciclismo y running); participantes a mano con correo opcional; jueces. Categorías, CSV y el resto llegan en el paso 14.

**A1 · Eventos**
- [ ] Lista de eventos con estado; botón "Nuevo evento".
- [ ] Crear o editar: nombre, fecha, lugar y "Evento de prueba" (`isTest`).
- [ ] Borrar evento, con confirmación.
- [ ] "Crear evento de prueba" y, en los eventos de prueba, "Reiniciar tiempos" con confirmación (anula, no borra).

**A2 · Configuración del evento** (un solo formulario)

*Evento:*
- [ ] Nombre, fecha, lugar, cupo máximo (opcional), modalidad y "Evento de prueba".
- [ ] La modalidad rellena las distancias por defecto de natación, ciclismo y running (`domain/modalities.js`); se pueden editar.

*Cuadro azul "Natación":*
- [ ] Distancia en metros.
- [ ] Tipo: **Piscina** o **Aguas abiertas**.
- [ ] Piscina: largo de piscina con los largos calculados en vivo ("750 m = 15 largos"), error claro si no es múltiplo; **carriles habilitados** (ej. del 2 al 7) y máximo por carril.
- [ ] Aguas abiertas: se desactiva lo de carriles y aparecen las **vueltas al circuito** y los **puntos de control** (boyas con nombre, orden y metros desde la largada; se agregan, ordenan y borran; el último es la salida del agua).
- [ ] Común: hora de largada (opcional), cuenta regresiva (3 / 5 / 10 s) y aviso de doble toque (segundos mínimos por largo o tramo).

*Debajo:*
- [ ] Cuadro amarillo "Ciclismo" y cuadro verde "Running" con su distancia y la etiqueta "Próximamente".

*Categorías* (paso 14):
- [ ] Crear o editar categorías: nombre, género y rango de edad opcionales.
- [ ] Si el evento tuviera más de una distancia, cada una tiene su cuadro de natación y sus categorías; con una sola, la interfaz no muestra ese nivel.

(No hay A3: las series u oleadas quedaron fuera. Ver `IDEAS.md`.)

**A4 · Participantes**
- [ ] Lista con buscador por dorsal o nombre y filtros por distancia (si hay más de una), categoría y estado.
- [ ] Alta manual: nombre, apellido, dorsal, género, año de nacimiento, club (opcional), distancia (si hay más de una), categoría (sugerida con `categoryFor`) y, opcional, el correo de su cuenta para vincularla.
- [ ] Importar CSV (`dorsal,nombre,apellido,distancia,categoria,genero,club`; `distancia` se puede omitir si hay una sola). Vista previa con errores por fila (dorsal repetido, distancia o categoría inexistente, categoría de otra distancia) antes de confirmar.

**A5 · Jueces**
- [ ] Asignar cuentas al evento como juez o juez principal, por correo.

### Juez

**J1 · Login** (igual a la demo)
- [x] Ícono de triatlón (`docs/demo/tri.png`) en la esquina superior derecha, logo y nombre TriControl, círculos decorativos abajo.
- [x] Campos de correo y contraseña y botón "Ingresar", con Supabase Auth. Errores claros (correo o contraseña incorrectos, sin conexión).
- [x] "Crear cuenta" con nombre, correo y contraseña. Toda cuenta nueva es `user`.
- [x] La sesión se guarda en el dispositivo; al reabrir la app entra directo a J2 (o P1 si no es juez ni developer).
- [x] Sin cuentas de prueba ni panel "Datos de prueba" (eran de la versión local).

**J2 · Mis eventos**
- [x] "Hola, [nombre]" y botón para cerrar sesión.
- [x] "Tus eventos": tarjetas con fecha, nombre, lugar y etiqueta de rol ("Juez" o "Juez principal"). Agrupadas en Hoy, Próximos y Anteriores.
- [x] Los eventos de prueba llevan la etiqueta "PRUEBA".
- [x] Developer: ve todos los eventos y el selector "Ver como" (Juez principal, Juez, Participante).
- [x] **Siempre se muestra** (no se salta aunque haya un solo evento).
- [ ] Si es developer, botón "Administrar" que lleva a A1.

**J3 · Etapa**
- [x] Título "¿Dónde vas a estar?" con tres tarjetas grandes: Natación habilitada; Ciclismo y Running como "Próximamente".
- [x] Al elegir Natación, la app toma el acento azul (`data-phase="swim"`) con una transición suave.
- [x] Si el evento tiene una sola distancia, al elegir Natación entra directo a las pestañas.
- [x] Si tiene varias: "¿Qué distancia vas a controlar?", cada una con modalidad, metros, largos, n.º de nadadores y estado (Sin largar / En curso / Terminada).
- [ ] Al elegir la distancia: juez principal va a J4 (Llamado de lista); juez va a J5 (Mi carril), o a J5b (Mi boya) en aguas abiertas. Hasta el paso 13, los dos entran a Carril.

**J4 · Llamado de lista**
- [ ] Lista de inscritos de la distancia, con buscador por dorsal.
- [ ] Un toque marca presente (estado `present`). Contador "18 de 21 presentes".
- [ ] Botón para marcar ausentes a los que faltan (`absent`). Al largar, los ausentes pasan a `dns`.

**J5 · Mi carril**
- [x] Selector de carril (1..N). Los carriles tomados por otro juez se ven deshabilitados con su nombre.
- [x] Lista general con buscador. Los ya asignados a otro carril se ven apagados con "Carril X · Juez".
- [x] Tope de `maxPerLane`; los demás se deshabilitan al llegar.
- [x] Al elegir un nadador se abre la **paleta de gorros**: Blanco, Amarillo, Naranja, Rojo, Rosa, Verde, Celeste, Azul, Morado, Negro, Plata y "+" (selector libre). No hay color por defecto: sin elegir, el gorro se ve como contorno gris ("Sin gorro").
- [x] Botón con el gorro al lado de cada elegido para cambiarlo.
- [x] Cuando la natación ya largó, el carril queda bloqueado.

**J5 (nota del modelo v2):**
- [x] El selector muestra solo los **carriles habilitados** de la distancia (`laneNumbers`, ej. 2 a 7), no 1..N.

**J6 · Largada** (solo juez principal)
- [ ] Estado de cada carril (n/máx, juez) y aviso de nadadores sin carril y de presentes sin asignar.
- [ ] Elegir cuenta regresiva (3 / 5 / 10 s).
- [ ] **Mantener 1 segundo** el botón LARGAR, que inicia la cuenta regresiva. Número grande y vibración por segundo. Botón **Cancelar largada**.
- [ ] Al llegar a 0 se registra `WAVE_STARTED`.
- [ ] En curso: botón rojo **Detener (emergencia)**, con confirmación → `WAVE_STOPPED`.
- [ ] Detenida: **Reanudar** (`WAVE_RESUMED`) o **Reiniciar largada**. Reiniciar avisa cuántos registros se anulan → `WAVE_RESTARTED`, anula los registros del intento, sube el intento y la natación vuelve a "sin largar".

**J7 · Cronómetro**
- [ ] Reloj grande `mm:ss.d` de la natación. Estados: esperando, cuenta regresiva, en curso, detenida (en rojo).
- [ ] Cada toque se guarda primero en el celular y se sube cuando hay señal; indicador discreto "n pendientes". Los toques de otros jueces y la largada llegan en tiempo real.
- [ ] Una fila por nadador: gorro, dorsal, nombre, `largos/total`, barra segmentada y estado.
- [ ] `+1` registra un `LAP` con su hora. Debajo se ve "Largo 3 en 0:41.2". Vibración corta.
- [ ] Penúltimo largo completado: "Último largo".
- [ ] Todos los largos completos: el botón cambia a **Salida** → `SWIM_EXIT`. Muestra tiempo y puesto.
- [ ] Si un largo dura menos que `minLengthSeconds`: aviso de posible doble toque, con opción de anularlo.
- [ ] **Deshacer** anula el último registro propio (no borra).
- [ ] Con la natación detenida o sin largar: `+1` y Salida deshabilitados, con un mensaje claro.
- [ ] Indicador "x de n fuera del agua".
- [ ] Cada nadador en el agua tiene la opción **Abandonó**: pide un motivo y confirma en un Sheet; registra `STATUS_CHANGED` con su hora, marca `dnf` y lo saca de la lista de nadadores en el agua, sin completar largos.
- [ ] Debajo de los nadadores en el agua, la lista **Terminaron natación**: gorro, dorsal, nombre, tiempo y puesto (en su distancia). Los que abandonaron aparecen al final con "DNF".
- [ ] Al tocar uno de los que terminaron se abre un **Sheet** con cada largo y su parcial (`mm:ss.d`), el más rápido marcado, el tiempo total y el ritmo /100 m.

### Juez en aguas abiertas (paso de aguas abiertas)

**J5b · Mi boya**
- [ ] Lista de puntos de control de la distancia (nombre, orden, metros; la salida marcada). El juez elige el suyo (`checkpointAssignments`); puede haber varios jueces por punto.

**J7b · Registro de dorsales**
- [ ] Reloj de la natación arriba, igual que J7.
- [ ] **Teclado numérico grande**: el juez escribe el dorsal y confirma; se registra un `CHECKPOINT` con su hora, la boya y la vuelta que corresponde a ese nadador. En la boya de salida, la última vuelta registra `SWIM_EXIT`.
- [ ] Lista de los últimos pasos (dorsal, nombre, vuelta, hora) con Deshacer (anula, no borra).
- [ ] Aviso si el dorsal no existe, ya pasó esa vuelta por esa boya o el tramo es más corto que `minSplitSeconds`.
- [ ] Contador "x de n pasaron" por vuelta.
- [ ] Tramos entre boyas en la ficha (J8), en el podio y en el dashboard del participante.

**J8 · Participantes**
- [ ] Lista de todos los inscritos del evento, con buscador y filtros (distancia si hay más de una, categoría, estado). Muestra gorro, dorsal, nombre, estado y tiempo.
- [ ] Al tocar uno se abre su **ficha**: datos, carril y juez, cada largo con su parcial (marcando el más rápido), tiempo total, ritmo /100 m, puesto en su distancia y en su categoría e historial de registros (incluidos los anulados, tachados).
- [ ] Juez principal: corregir la hora de un registro, anular un largo, marcar DNF o DSQ con motivo. Todo queda en el historial.

**J9 · Podio**
- [ ] Siempre de **un solo evento**. Marcado como "tiempos no oficiales".
- [ ] **Mini navbar** arriba para cambiar de distancia, solo si el evento tiene 2 o más. Por defecto, la distancia que está controlando el juez. Nunca hay podio entre distancias distintas.
- [ ] **Filtro de categoría:** Todas, por género (Damas / Varones) o por grupo de edad (las categorías de la distancia). Los puestos se recalculan dentro del filtro.
- [ ] Cuatro secciones **desplegables**: Natación, Ciclismo, Running y Oficial. Cada una muestra el top 3 en bloques (2-1-3) y, al desplegarla, la lista completa numerada con tiempo y diferencia con el primero. En la V1 solo **Natación** funciona; las otras tres muestran "Próximamente".
- [ ] Aviso "Recién salió del agua". Animación al reordenarse (Motion `layout`).
- [ ] Botón **Exportar CSV**: `puesto,dorsal,nombre,distancia,categoria,largos,parciales,tiempo_natacion,estado`.

### Participante

**P1 · Triatlones**
- [ ] Todas las triatlones (las de prueba solo si participa), agrupadas en Hoy, Próximos y Anteriores.
- [ ] Etiqueta "Participaste" en las suyas.

**P2 · Etapa**
- [ ] Natación habilitada; Ciclismo y Running como "Próximamente". Al elegir Natación, acento azul.

**P3 · Mi natación** (se actualiza en tiempo real; cálculos de la sección 5)
- [ ] Cifras grandes: tiempo total, puesto general y en su categoría, ritmo /100 m y percentil ("Más rápido que el 72%").
- [ ] Gráfico de barras de sus largos (o tramos) con el más rápido resaltado y una línea de promedio.
- [ ] Tarjetas: promedio por largo, más rápido, más lento y regularidad.
- [ ] Ritmo por mitades: primera contra segunda, con la etiqueta "Split negativo" o "Split positivo".
- [ ] Comparación con el promedio del evento, el promedio de su categoría y el 1.º.
- [ ] Gráfico de distribución de tiempos del evento, marcando su posición.
- [ ] Tabla de largos (o tramos) con parcial y acumulado.
- [ ] Historia en triatlones anteriores de la misma distancia y tipo: récord personal (con aviso "Nuevo récord personal"), gráfico de evolución y mejora contra la anterior. Sin historia, no se muestra.
- [ ] Consejos automáticos (caída de ritmo, largo atípico, regularidad, tramo más lento en aguas abiertas), cada uno con el dato que lo explica.
- [ ] Si no participó: "No participaste en esta triatlón".
- [ ] Gráficos con SVG propio y Motion, sin librerías de gráficos, con el estilo de TriControl.

## 7. Validaciones y casos borde

- [ ] No se puede largar una distancia sin al menos un nadador asignado.
- [ ] Aviso (no bloqueo) si hay presentes sin carril al largar.
- [ ] No se puede sumar un largo por encima del total.
- [ ] "Abandonó" pide un motivo; no se puede confirmar vacío.
- [ ] Un mismo dorsal no puede estar en dos carriles.
- [ ] Si la app se cierra en plena carrera, al volver el estado se reconstruye desde Dexie y Supabase (el reloj sigue bien porque se calcula desde `WAVE_STARTED`).
- [ ] Sin señal, los toques se guardan en el celular y se suben al volver; nunca se pierde ni se duplica uno (upsert por `id`).
- [ ] RLS: una cuenta sin rol no puede leer ni escribir nada fuera de lo permitido, ni siquiera llamando a la API directamente.
- [ ] Mantener la pantalla encendida durante la carrera (Screen Wake Lock API, si existe).

## 8. Orden de construcción

El detalle, con el mensaje para Claude Code de cada paso, está en `PLAN.md`. Resumen:

1. Proyecto base y piezas de interfaz (con una página `/ui` para verlas).
2. `data/db.js`, `data/repo/*` y datos de prueba locales.
3. `domain/` con tests: tiempo de natación con pausas, parciales, puestos y validaciones.
4. J1 → J2 → J3 (login, eventos, etapa y distancia), igual a la demo.
5. J5 Mi carril con gorros.
6. Supabase: migraciones, login real, roles developer/user, RLS, repos con Realtime y "Ver como".
7. Admin mínimo y eventos de prueba (`isTest`, "Reiniciar tiempos").
8. J6 Largada y J7 Cronómetro sobre Supabase, con bandeja de salida y hora del servidor.
9. P1–P3 Vista del participante con su dashboard.
   **Hito:** prueba real con Cris (en piscina).
10. Cronometraje en aguas abiertas (J5b, J7b): juez en una boya, teclado de dorsales, tramos.
11. J9 Podio.
12. J8 Participantes y ficha, con correcciones.
13. J4 Llamado de lista.
14. A1 → A5 Admin completo, incluido importar CSV.
15. Pulido: animaciones, Wake Lock, prueba sin conexión con `pnpm preview`.

## 9. Pendiente de definir con jueces

- ¿Dónde termina exactamente la natación (pared, salida del agua o línea marcada)?
- Al reanudar tras una emergencia, ¿el tiempo detenido se descuenta (como en la V1) o el reloj sigue corriendo?
- ¿Cómo se resuelven dos nadadores que salen casi al mismo tiempo?
- ¿Quién más, además del juez principal, puede corregir?
- Reglas de la federación para DSQ en natación.

**A confirmar con Cris:**
- ¿La clasificación oficial es por tiempo total o por orden de llegada? ¿Por categoría, por género o general?
- ¿Qué categorías de edad y género se usan en las competencias de aquí?
