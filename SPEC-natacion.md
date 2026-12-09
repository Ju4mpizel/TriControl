# SPEC · TriControl Natación V1

Versión 0.5 · diciembre 2026 · Supabase (datos, login y tiempo real) + Dexie como bandeja de salida sin conexión.

Referencia visual y de flujo: `docs/demo/index.html`. Orden de trabajo: `PLAN.md`.

## 1. Objetivo

Que un equipo de jueces pueda cronometrar la natación de un triatlón en **piscina**: el developer configura el evento, se inscribe a los participantes y se llama lista; cada juez toma su carril y asigna gorros; el juez principal larga, detiene o reinicia la natación de cada distancia; los jueces cuentan largos (guardando el tiempo de cada largo) y marcan la salida del agua; todos ven la lista de participantes, la ficha de cada uno y el podio; y cada participante ve, desde su cuenta, su propio dashboard de natación.

### Dentro de la V1
- Crear y configurar eventos, distancias (con modalidad, piscina y hora de largada) y categorías.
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
- Vista del participante: sus triatlones y su dashboard de natación.

### Fuera de la V1 (pero el modelo ya lo contempla)
- Aguas abiertas (teclado de dorsales). El campo `swimType` ya existe.
- T1, ciclismo, T2 y running.
- App en tiendas (Capacitor).
- Vista del participante en ciclismo y running (en la V1 solo natación).
- Admin global separado del developer. Ver `IDEAS.md`.
- Podios de Ciclismo, Running y clasificación Oficial (en la V1 aparecen como "Próximamente").
- Series u oleadas (varias largadas dentro de una distancia). En la V1 cada distancia tiene una sola largada; la tabla `waves` ya permite sumar más. Ver `IDEAS.md`.

> Los registros de tiempo se guardan primero en el celular (Dexie, bandeja de salida) y se suben a Supabase con upsert por `id` cuando hay señal. Por eso el diseño ya está listo para varios dispositivos: IDs generados en el dispositivo, eventos con hora, nada se borra.

## 1.1 Flujo completo

Este es el recorrido de cada rol, pantalla por pantalla. Para los jueces es el mismo de la demo, con dos agregados: elegir distancia (si hay varias) y llamado de lista.

**Juez principal**
Login (J1) → Mis eventos (J2) → Etapa y distancia (J3) → Llamado de lista (J4) → Mi carril (J5) → Largada (J6) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Juez**
Login (J1) → Mis eventos (J2) → Etapa y distancia (J3) → Mi carril (J5) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Participante** (cuenta `user` vinculada a una inscripción)
Login (J1) → Triatlones (P1) → Etapa (P2) → Mi natación (P3)

**Developer**
Login (J1) → Mis eventos (J2, ve todos) → lo mismo que el rol elegido en "Ver como" (Juez principal, Juez o Participante). Además, la administración: Eventos (A1) → Distancias y categorías (A2) → Participantes (A4) → Jueces (A5).

Una vez dentro de la natación de una distancia, la navegación es con **pestañas abajo**, como en la demo: Carril · Largada (solo juez principal) · Cronómetro · Podio · Participantes.

**Jerarquía:** Evento → Distancia → Categoría. Un evento tiene una o más distancias (Sprint, Olímpico…); cada distancia tiene sus categorías (grupos de competidores por género y edad) y **una sola largada**: todos sus nadadores salen juntos. En la V1 no hay series ni oleadas (ver `IDEAS.md`). **Si el evento tiene una sola distancia, la interfaz nunca muestra ese nivel**: no hay selector ni etiqueta de distancia.

**Eventos de prueba:** ya no hay seed local. El developer usa **"Crear evento de prueba"**, que crea en Supabase un evento como el Triatlón Departamental (una distancia Sprint de 750 m = 15 largos en piscina de 50 m, 6 carriles, máx. 5, categorías por género y edad y 25 nadadores en una sola largada) con `isTest: true`. Un evento de prueba:
- lleva la etiqueta **"PRUEBA"**;
- solo lo ven los developers y quienes participan en él (como juez o participante);
- tiene el botón **"Reiniciar tiempos"**, que anula (`voided`, con motivo, quién y cuándo) todos sus registros de tiempo y devuelve las largadas a idle. Nada se borra.

## 2. Glosario

| Término | Significado |
|---|---|
| Evento | Un triatlón en una fecha y lugar. |
| Distancia | Una prueba dentro del evento con sus metros de natación, ciclismo y running (Sprint, Olímpico…). En el código, `race`. |
| Modalidad | Tipo de distancia: Súper Sprint, Sprint, Paratriatlón, Olímpico, Half Ironman, Ironman, Ultraman o Personalizada. Elegirla rellena las distancias por defecto, que el admin puede editar. |
| Categoría | Grupo de competidores dentro de una distancia, por género y rango de edad (ej. Damas 30–39). |
| Largada | Salida de todos los nadadores de una distancia. Cada distancia tiene una. |
| Largo | Un recorrido de la piscina de punta a punta (ej. 50 m). Se cuenta **por largo**. |
| Carril | Carril de la piscina. Un juez controla un carril con hasta N nadadores. |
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

**Seguridad:** RLS en todas las tablas. La app usa solo la clave `anon` (`VITE_SUPABASE_ANON_KEY`); la `service_role` nunca entra al código ni al repositorio. Un user sin rol en un evento solo puede leer los eventos publicados (los de prueba, solo si participa) y nada de sus tiempos fuera de lo que muestra la vista del participante.

## 4. Modelo de datos (Supabase + Dexie)

El mismo modelo vive en Supabase (Postgres, migraciones en `supabase/migrations/`) y en Dexie. En Postgres las columnas van en snake_case y el repo traduce a camelCase; las pantallas solo ven el repo. Todas las tablas usan `id` (UUID generado en el dispositivo) y `createdAt` / `updatedAt` en ms. Dexie guarda los `timingEvents` primero (bandeja de salida) y los sube con upsert por `id`.

```js
profiles         { id,                 // = auth.users.id
                   name, email, globalRole: 'developer' | 'user' }
events           { id, name, date, location, status: 'draft' | 'scheduled' | 'live' | 'finished',
                   isTest }             // evento de prueba (etiqueta "PRUEBA")
eventStaff       { id, eventId, userId, role: 'judge' | 'head_judge' }
races            { id, eventId, name,   // en la interfaz: "Distancia"
                   modality: 'super_sprint' | 'sprint' | 'paratriathlon' | 'olympic'
                           | 'half_ironman' | 'ironman' | 'ultraman' | 'custom',
                   swimDistance,        // metros, ej. 750
                   bikeDistance,        // metros, ej. 20000
                   runDistance,         // metros, ej. 5000
                   swimType: 'pool' | 'open_water',
                   poolLength,          // metros, ej. 50 (solo pool)
                   lanes,               // n.º de carriles (solo pool)
                   maxPerLane,          // por defecto 5
                   minLengthSeconds }   // umbral de doble toque, por defecto 20
categories       { id, raceId, name,    // grupo de competidores, ej. "Damas 30–39"
                   gender?: 'F' | 'M',
                   ageMin?, ageMax? }
waves            { id, eventId, raceId, name, order,   // la largada de una distancia (una por distancia)
                   countdownSeconds,    // 3 | 5 | 10
                   scheduledStartAt?,   // ms, hora programada de largada (opcional)
                   status: 'idle' | 'countdown' | 'running' | 'stopped' | 'finished',
                   attempt }            // empieza en 1
participants     { id, firstName, lastName, gender?, birthYear?, club?,
                   email?,              // correo de su cuenta, para vincularla
                   userId? }            // su cuenta (profiles.id), si la tiene
registrations    { id, eventId, raceId, participantId, categoryId, waveId, bib,
                   capColor?,           // gorro; sin valor = "Sin gorro" (lo elige el juez en J5)
                   status: 'registered' | 'present' | 'absent' | 'swimming' | 'out' | 'dns' | 'dnf' | 'dsq',
                   statusReason? }
laneAssignments  { id, waveId, lane, registrationId, judgeId }
timingEvents     { id, eventId, waveId, attempt, registrationId?,
                   type,                // ver abajo
                   lapNumber?,          // solo LAP
                   capturedAt,          // ms, de lib/clock.js
                   judgeId, deviceId,
                   voided: false, voidedBy?, voidedAt?, voidReason?,
                   meta? }              // datos extra (ej. valores corregidos)
```

**Hora de largada:** `scheduledStartAt` es solo la hora **programada** (la que se muestra en J3). La hora **real** de largada sale del `WAVE_STARTED` válido del intento actual y nunca se guarda en la largada.

**Una largada por distancia:** en la V1, `waves` tiene exactamente un registro por distancia, creado junto con ella (`newRaceStart`). La interfaz nunca lo muestra como algo aparte: el juez elige la distancia. Se mantiene la tabla para que el dominio no cambie y se puedan sumar series más adelante.

**Vincular un participante a su cuenta:** si el admin carga el correo y la cuenta ya existe, se guarda `userId`; si se crea después, se vincula al iniciar sesión por primera vez con ese correo.

**Hora del servidor:** un RPC `server_now()` devuelve la hora de Supabase; `lib/clock.js` calcula el desfase del celular y `now()` lo corrige, para que los toques de distintos celulares sean comparables.

**Tipos de `timingEvents`:**
`WAVE_COUNTDOWN_STARTED`, `WAVE_COUNTDOWN_CANCELLED`, `WAVE_STARTED`, `WAVE_STOPPED`, `WAVE_RESUMED`, `WAVE_RESTARTED`, `LAP`, `SWIM_EXIT`, `STATUS_CHANGED`, `CORRECTION`.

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
- La largada, la categoría y la inscripción deben ser de la misma distancia.
- Una inscripción solo puede estar en **un** carril por largada.
- Un carril no puede tener más de `maxPerLane` nadadores (de su distancia).
- `lengthsRequired = swimDistance / poolLength` (debe ser entero; validar al configurar). Ej.: 350/50 = 7, 750/50 = 15, 1500/50 = 30, 1900/50 = 38, 3800/50 = 76; 310/50 no es válido.

## 5. Cálculos (`src/domain/`)

Todo con tests en Vitest.

- **Tiempo de la natación:** desde el `WAVE_STARTED` del intento actual. Los intervalos entre `WAVE_STOPPED` y `WAVE_RESUMED` **no cuentan** (regla de la V1, configurable más adelante).
- **Tiempo de largo:** `capturedAt` del LAP n menos el del LAP n−1 (o la largada si n = 1), restando pausas que caigan en medio.
- **Tiempo de natación:** `SWIM_EXIT` menos la largada, restando pausas.
- **Ritmo:** tiempo de natación por 100 m de la distancia.
- **Puesto:** orden por tiempo de natación dentro de la **distancia** (nunca entre distancias distintas). Con filtro (género o categoría), el puesto se recalcula dentro del grupo filtrado.
- **Solo cuentan** los eventos con `voided: false` y del `attempt` actual de la largada.
- **Correcciones:** un `CORRECTION` lleva en `meta` `{ targetId, previousCapturedAt, newCapturedAt }` y reemplaza la hora del registro original. Si hay varias sobre el mismo registro, vale la última válida. **Si se anula una corrección, el registro vuelve a la hora anterior** (la corrección previa válida o la original).
- **Numeración de largos:** por orden de toque válido. Si se deshace el largo 3, el siguiente toque es el 3. Los toques después de la salida no cuentan.
- **Empates:** se deciden **a la décima de segundo** (la precisión que se muestra). Mismo tiempo = mismo puesto, y el siguiente salta (1, 1, 3). Sin tiempo o con DNS/DNF/DSQ: al final, sin puesto.
- **Truncar, no redondear:** 41,29 s se muestra 0:41.2.
- **Cuenta regresiva:** `WAVE_COUNTDOWN_STARTED` guarda los segundos en `meta.seconds`.
- **Reinicio:** `WAVE_RESTARTED` lleva en `meta.attempt` el intento que se reinicia; el intento actual es ese + 1.
- **Natación terminada** (de una distancia): cuando todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.
- **Dashboard del participante:** promedio por largo, largo más rápido y más lento, **regularidad** (desviación estándar de sus largos), comparación con el promedio del evento (de los que terminaron en su distancia) y con el 1.º, y tiempo acumulado por largo.

## 6. Pantallas

### Admin (solo developer)

El admin mínimo (paso 7) cubre: crear, editar y borrar evento con `isTest`; una distancia con modalidad, piscina y carriles; participantes a mano con correo opcional; jueces. El resto llega en el paso 13.

**A1 · Eventos**
- [ ] Lista de eventos con estado; botón "Nuevo evento".
- [ ] Crear o editar: nombre, fecha, lugar y "Evento de prueba" (`isTest`).
- [ ] Borrar evento, con confirmación.
- [ ] "Crear evento de prueba" y, en los eventos de prueba, "Reiniciar tiempos" con confirmación (anula, no borra).

**A2 · Distancias y categorías** (dentro de un evento)
- [ ] Crear o editar distancia: nombre y modalidad. Elegir la modalidad rellena natación, ciclismo y running con los valores por defecto; el admin puede editarlos.
- [ ] Tipo de natación: Piscina / Aguas abiertas. Aguas abiertas aparece como "Próximamente" y deshabilitado.
- [ ] Piscina: largo de piscina (25 / 50 m u otro), n.º de carriles y máximo por carril. Muestra en vivo "750 m = 15 largos".
- [ ] Error claro si la distancia de natación no es múltiplo del largo de piscina.
- [ ] Dentro de cada distancia, crear o editar categorías: nombre, género y rango de edad opcionales.
- [ ] Si el evento tiene una sola distancia, se muestran directamente sus categorías.
- [ ] Largada de cada distancia: hora programada (opcional) y cuenta regresiva (3 / 5 / 10 s). Se crea sola con la distancia; no hay color de gorro por defecto.

(En la V1 no hay A3: las series u oleadas quedaron fuera. Ver `IDEAS.md`.)

**A4 · Participantes**
- [ ] Lista con buscador por dorsal o nombre y filtros por distancia (si hay más de una), categoría y estado.
- [ ] Alta manual: nombre, apellido, dorsal, género, año de nacimiento, distancia (si hay más de una), categoría (sugerida con `categoryFor`) y, opcional, el correo de su cuenta para vincularla.
- [ ] Importar CSV (`dorsal,nombre,apellido,distancia,categoria,genero,club`; `distancia` se puede omitir si hay una sola). Vista previa con errores por fila (dorsal repetido, distancia o categoría inexistente, categoría de otra distancia) antes de confirmar.

**A5 · Jueces**
- [ ] Asignar cuentas al evento como juez o juez principal, por correo.

### Juez

**J1 · Login** (igual a la demo)
- [x] Ícono de triatlón (`docs/demo/tri.png`) en la esquina superior derecha, logo y nombre TriControl, círculos decorativos abajo.
- [ ] Campos de correo y contraseña y botón "Ingresar", con Supabase Auth. Errores claros (correo o contraseña incorrectos, sin conexión).
- [ ] "Crear cuenta" con nombre, correo y contraseña. Toda cuenta nueva es `user`.
- [x] La sesión se guarda en el dispositivo; al reabrir la app entra directo a J2 (o P1 si no es juez ni developer).
- [ ] Sin cuentas de prueba ni panel "Datos de prueba" (eran de la versión local).

**J2 · Mis eventos**
- [x] "Hola, [nombre]" y botón para cerrar sesión.
- [x] "Tus eventos": tarjetas con fecha, nombre, lugar y etiqueta de rol ("Juez" o "Juez principal"). Agrupadas en Hoy, Próximos y Anteriores.
- [ ] Los eventos de prueba llevan la etiqueta "PRUEBA".
- [ ] Developer: ve todos los eventos y el selector "Ver como" (Juez principal, Juez, Participante).
- [x] **Siempre se muestra** (no se salta aunque haya un solo evento).
- [ ] Si es developer, botón "Administrar" que lleva a A1.

**J3 · Etapa**
- [x] Título "¿Dónde vas a estar?" con tres tarjetas grandes: Natación habilitada; Ciclismo y Running como "Próximamente".
- [x] Al elegir Natación, la app toma el acento azul (`data-phase="swim"`) con una transición suave.
- [x] Si el evento tiene una sola distancia, al elegir Natación entra directo a las pestañas.
- [x] Si tiene varias: "¿Qué distancia vas a controlar?", cada una con modalidad, metros, largos, n.º de nadadores y estado (Sin largar / En curso / Terminada).
- [ ] Al elegir la distancia: juez principal va a J4 (Llamado de lista); juez va a J5 (Mi carril). Hasta el paso 12, los dos entran a Carril.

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

**J6 · Largada** (solo juez principal)
- [ ] Estado de cada carril (n/máx, juez) y aviso de nadadores sin carril y de presentes sin asignar.
- [ ] Elegir cuenta regresiva (3 / 5 / 10 s).
- [ ] **Mantener 1 segundo** el botón LARGAR, que inicia la cuenta regresiva. Número grande y vibración por segundo. Botón **Cancelar largada**.
- [ ] Al llegar a 0 se registra `WAVE_STARTED`.
- [ ] En curso: botón rojo **Detener (emergencia)**, con confirmación → `WAVE_STOPPED`.
- [ ] Detenida: **Reanudar** (`WAVE_RESUMED`) o **Reiniciar largada**. Reiniciar avisa cuántos registros se anulan → `WAVE_RESTARTED`, anula los registros del intento, sube `attempt` y vuelve a idle.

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

**P3 · Mi natación** (se actualiza en tiempo real)
- [ ] Cifras grandes: tiempo total, puesto general y en su categoría, ritmo /100 m.
- [ ] Gráfico de barras de sus largos con el más rápido resaltado y una línea de promedio.
- [ ] Tarjetas: promedio por largo, más rápido, más lento y regularidad (desviación entre largos).
- [ ] Comparación con el promedio del evento y con el 1.º.
- [ ] Tabla de largos con parcial y acumulado.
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
   **Hito:** prueba real con Cris.
10. J9 Podio.
11. J8 Participantes y ficha, con correcciones.
12. J4 Llamado de lista.
13. A1 → A5 Admin completo, incluido importar CSV.
14. Pulido: animaciones, Wake Lock, prueba sin conexión con `pnpm preview`.

## 9. Pendiente de definir con jueces

- ¿Dónde termina exactamente la natación (pared, salida del agua o línea marcada)?
- Al reanudar tras una emergencia, ¿el tiempo detenido se descuenta (como en la V1) o el reloj sigue corriendo?
- ¿Cómo se resuelven dos nadadores que salen casi al mismo tiempo?
- ¿Quién más, además del juez principal, puede corregir?
- Reglas de la federación para DSQ en natación.

**A confirmar con Cris:**
- ¿La clasificación oficial es por tiempo total o por orden de llegada? ¿Por categoría, por género o general?
- ¿Qué categorías de edad y género se usan en las competencias de aquí?
