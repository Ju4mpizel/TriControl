# SPEC · TriControl Natación V1

Versión 0.2 · diciembre 2026 · todo local (Dexie), sin backend.

Referencia visual y de flujo: `docs/demo/index.html`. Orden de trabajo: `PLAN.md`.

## 1. Objetivo

Que un equipo de jueces pueda cronometrar la natación de un triatlón en **piscina**: el admin configura el evento, se inscribe a los participantes y se llama lista; cada juez toma su carril y asigna gorros; el juez principal larga, detiene o reinicia la oleada; los jueces cuentan largos (guardando el tiempo de cada largo) y marcan la salida del agua; todos ven la lista de participantes, la ficha de cada uno y el podio.

### Dentro de la V1
- Crear y configurar eventos, categorías (piscina) y oleadas.
- Inscribir participantes (manual e importando CSV).
- Llamado de lista.
- Mi carril con colores de gorro.
- Largada con cuenta regresiva, detener de emergencia, reanudar y reiniciar.
- Cronómetro: `+1` por largo con tiempo de cada largo, salida del agua y deshacer.
- Lista de participantes y ficha con parciales.
- Correcciones por el juez principal, con historial.
- Podio en vivo por categoría.
- Exportar resultados a CSV.
- PWA instalable que funciona sin conexión.

### Fuera de la V1 (pero el modelo ya lo contempla)
- Aguas abiertas (teclado de dorsales). El campo `swimType` ya existe.
- Supabase, login real y sincronización entre celulares. En la V1 cada dispositivo tiene sus datos.
- T1, ciclismo, T2 y running.
- App en tiendas (Capacitor).

> Como en la V1 no hay sincronización, la prueba "multijuez" se hace en un solo dispositivo cambiando de perfil. El diseño de datos ya debe estar listo para varios dispositivos (IDs de dispositivo, eventos con hora, nada se borra).

## 1.1 Flujo completo

Este es el recorrido de cada rol, pantalla por pantalla. Es el mismo de la demo, con dos agregados: elegir oleada y llamado de lista.

**Juez principal**
Login (J1) → Mis eventos (J2) → Etapa y oleada (J3) → Llamado de lista (J4) → Mi carril (J5) → Largada (J6) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Juez**
Login (J1) → Mis eventos (J2) → Etapa y oleada (J3) → Mi carril (J5) → Cronómetro (J7) → Podio (J9) / Participantes (J8)

**Admin**
Login (J1) → Eventos (A1) → Categorías (A2) → Oleadas (A3) → Participantes (A4) → Jueces (A5)

Una vez dentro de una oleada, la navegación es con **pestañas abajo**, como en la demo: Carril · Largada (solo juez principal) · Cronómetro · Podio · Participantes.

**Sobre los datos de prueba:** para poder probar sin configurar nada, `seed.js` crea un evento con categorías, oleadas (cada una con su color de gorro por defecto), participantes y usuarios. En la app real todo esto lo crea el admin. Cuando el seed está cargado, la app muestra un aviso pequeño "Datos de prueba".

## 2. Glosario

| Término | Significado |
|---|---|
| Evento | Un triatlón en una fecha y lugar. |
| Categoría | Grupo con sus distancias (Súper Sprint, Sprint, Infantil B…). |
| Oleada | Grupo que larga junto. Puede incluir una o varias categorías. |
| Largo | Un recorrido de la piscina de punta a punta (ej. 50 m). Se cuenta **por largo**. |
| Carril | Carril de la piscina. Un juez controla un carril con hasta N nadadores. |
| Gorro | Color del gorro del nadador, para encontrarlo rápido en el agua. |
| Intento | Número de largada de una oleada. Sube con cada reinicio (falsa salida). |

## 3. Roles (V1 local)

En la V1 no hay autenticación real, pero **sí hay pantalla de login** (como la demo): se entra con el correo de un usuario del seed o tocando una de las "cuentas de prueba". El rol se define **por evento**.

| Rol | Alcance | Puede |
|---|---|---|
| Admin | Global | Todo lo de configuración: eventos, categorías, oleadas, participantes, asignar jueces y juez principal. |
| Juez principal | Por evento | Lo mismo que un juez + largar, detener, reanudar y reiniciar oleadas; corregir tiempos; cambiar estados (DNF/DSQ). |
| Juez | Por evento | Llamado de lista, tomar un carril, asignar gorros, contar largos, marcar salidas, deshacer sus propios registros. |
| Participante | Por evento | Fuera de la V1 (solo existe como dato). |

## 4. Modelo de datos (Dexie)

Todas las tablas usan `id` string (UUID generado en el dispositivo) y `createdAt` / `updatedAt` en ms.

```js
users            { id, name, email, globalRole: 'admin' | 'user' }
events           { id, name, date, location, status: 'draft' | 'scheduled' | 'live' | 'finished' }
eventStaff       { id, eventId, userId, role: 'judge' | 'head_judge' }
categories       { id, eventId, name, gender?, ageMin?, ageMax?,
                   swimType: 'pool' | 'open_water',
                   swimDistance,        // metros, ej. 300
                   poolLength,          // metros, ej. 50 (solo pool)
                   lanes,               // n.º de carriles (solo pool)
                   maxPerLane,          // por defecto 5
                   minLengthSeconds }   // umbral de doble toque, por defecto 20
waves            { id, eventId, name, categoryIds: [], order,
                   defaultCapColor,     // ej. 'Amarillo'
                   countdownSeconds,    // 3 | 5 | 10
                   scheduledStartAt?,   // ms, hora programada de largada (opcional)
                   status: 'idle' | 'countdown' | 'running' | 'stopped' | 'finished',
                   attempt }            // empieza en 1
participants     { id, firstName, lastName, gender?, birthYear?, club? }
registrations    { id, eventId, participantId, categoryId, waveId, bib,
                   capColor?,           // si es distinto del de la oleada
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

**Hora de largada:** `scheduledStartAt` es solo la hora **programada** (la que se muestra en J3). La hora **real** de largada sale del `WAVE_STARTED` válido del intento actual y nunca se guarda en la oleada.

**Tipos de `timingEvents`:**
`WAVE_COUNTDOWN_STARTED`, `WAVE_COUNTDOWN_CANCELLED`, `WAVE_STARTED`, `WAVE_STOPPED`, `WAVE_RESUMED`, `WAVE_RESTARTED`, `LAP`, `SWIM_EXIT`, `STATUS_CHANGED`, `CORRECTION`.

**Restricciones:**
- `bib` único por evento.
- Una inscripción solo puede estar en **un** carril por oleada.
- Un carril no puede tener más de `maxPerLane` nadadores.
- `lengthsRequired = swimDistance / poolLength` (debe ser entero; validar al configurar).

## 5. Cálculos (`src/domain/`)

Todo con tests en Vitest.

- **Tiempo de la oleada:** desde el `WAVE_STARTED` del intento actual. Los intervalos entre `WAVE_STOPPED` y `WAVE_RESUMED` **no cuentan** (regla de la V1, configurable más adelante).
- **Tiempo de largo:** `capturedAt` del LAP n menos el del LAP n−1 (o la largada si n = 1), restando pausas que caigan en medio.
- **Tiempo de natación:** `SWIM_EXIT` menos la largada, restando pausas.
- **Ritmo:** tiempo por 100 m.
- **Puesto:** orden por tiempo de natación dentro de la **categoría** (no entre categorías con distancias distintas).
- **Solo cuentan** los eventos con `voided: false` y del `attempt` actual de la oleada.
- **Correcciones:** un `CORRECTION` lleva en `meta` `{ targetId, previousCapturedAt, newCapturedAt }` y reemplaza la hora del registro original. Si hay varias sobre el mismo registro, vale la última válida. **Si se anula una corrección, el registro vuelve a la hora anterior** (la corrección previa válida o la original).
- **Numeración de largos:** por orden de toque válido. Si se deshace el largo 3, el siguiente toque es el 3. Los toques después de la salida no cuentan.
- **Empates:** se deciden **a la décima de segundo** (la precisión que se muestra). Mismo tiempo = mismo puesto, y el siguiente salta (1, 1, 3). Sin tiempo o con DNS/DNF/DSQ: al final, sin puesto.
- **Truncar, no redondear:** 41,29 s se muestra 0:41.2.
- **Cuenta regresiva:** `WAVE_COUNTDOWN_STARTED` guarda los segundos en `meta.seconds`.
- **Reinicio:** `WAVE_RESTARTED` lleva en `meta.attempt` el intento que se reinicia; el intento actual es ese + 1.
- **Oleada terminada:** cuando todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.

## 6. Pantallas

### Admin

**A1 · Eventos**
- [ ] Lista de eventos con estado; botón "Nuevo evento".
- [ ] Crear o editar: nombre, fecha, lugar.

**A2 · Categorías** (dentro de un evento)
- [ ] Crear o editar categoría: nombre, género y edad opcionales.
- [ ] Tipo de natación: Piscina / Aguas abiertas. Aguas abiertas aparece como "Próximamente" y deshabilitado.
- [ ] Piscina: largo de piscina (25 / 50 m u otro), distancia, n.º de carriles y máximo por carril. Muestra en vivo "300 m = 6 largos".
- [ ] Error claro si la distancia no es múltiplo del largo de piscina.

**A3 · Oleadas**
- [ ] Crear oleada: nombre, categorías incluidas, color de gorro por defecto (paleta), cuenta regresiva (3 / 5 / 10 s).
- [ ] Ordenar oleadas.

**A4 · Participantes**
- [ ] Lista con buscador por dorsal o nombre y filtros por categoría y estado.
- [ ] Alta manual: nombre, apellido, categoría, oleada, dorsal.
- [ ] Importar CSV (`dorsal,nombre,apellido,categoria,oleada,genero,club`). Vista previa con errores por fila (dorsal repetido, categoría inexistente) antes de confirmar.

**A5 · Jueces**
- [ ] Asignar usuarios al evento como juez o juez principal.

### Juez

**J1 · Login** (igual a la demo)
- [ ] Ícono de triatlón (`docs/demo/tri.png`) en la esquina superior derecha, logo y nombre TriControl, círculos decorativos abajo.
- [ ] Campos de correo y contraseña y botón "Ingresar". En la V1 la contraseña no se valida: el correo debe existir en `users`; si no, error claro.
- [ ] "Cuentas de prueba": un botón por usuario del seed, con nombre y rol.
- [ ] La sesión se guarda en el dispositivo; al reabrir la app entra directo a J2.
- [ ] En un rincón discreto: cargar o borrar los datos de prueba, y el aviso "Datos de prueba" cuando están cargados.

**J2 · Mis eventos**
- [ ] "Hola, [nombre]" y botón para cerrar sesión.
- [ ] "Tus eventos": tarjetas con fecha, nombre, lugar y etiqueta de rol ("Juez" o "Juez principal"). Agrupadas en Hoy, Próximos y Anteriores.
- [ ] **Siempre se muestra** (no se salta aunque haya un solo evento).
- [ ] Si el usuario es admin, botón "Administrar" que lleva a A1.

**J3 · Etapa**
- [ ] Título "¿Dónde vas a estar?" con tres tarjetas grandes: Natación habilitada; Ciclismo y Running como "Próximamente".
- [ ] Al elegir Natación, la app toma el acento azul (`data-phase="swim"`) con una transición suave.
- [ ] Luego "¿Qué oleada vas a controlar?": cada oleada con nombre, categorías, n.º de nadadores, gorro con su nombre ("gorro amarillo"), hora de largada y estado (Sin largar / En curso / Terminada). Si hay una sola, entra directo.
- [ ] Al elegir oleada: juez principal va a J4 (Llamado de lista); juez va a J5 (Mi carril).

**J4 · Llamado de lista**
- [ ] Lista de inscritos de la oleada, con buscador por dorsal.
- [ ] Un toque marca presente (estado `present`). Contador "18 de 21 presentes".
- [ ] Botón para marcar ausentes a los que faltan (`absent`). Al largar, los ausentes pasan a `dns`.

**J5 · Mi carril**
- [ ] Selector de carril (1..N). Los carriles tomados por otro juez se ven deshabilitados con su nombre.
- [ ] Lista general con buscador. Los ya asignados a otro carril se ven apagados con "Carril X · Juez".
- [ ] Tope de `maxPerLane`; los demás se deshabilitan al llegar.
- [ ] Al elegir un nadador se abre la **paleta de gorros**: Blanco, Amarillo, Naranja, Rojo, Rosa, Verde, Celeste, Azul, Morado, Negro, Plata y "+" (selector libre). Por defecto, el color de la oleada.
- [ ] Botón con el gorro al lado de cada elegido para cambiarlo.
- [ ] Cuando la oleada ya largó, el carril queda bloqueado.

**J6 · Largada** (solo juez principal)
- [ ] Estado de cada carril (n/máx, juez) y aviso de nadadores sin carril y de presentes sin asignar.
- [ ] Elegir cuenta regresiva (3 / 5 / 10 s).
- [ ] **Mantener 1 segundo** el botón LARGAR, que inicia la cuenta regresiva. Número grande y vibración por segundo. Botón **Cancelar largada**.
- [ ] Al llegar a 0 se registra `WAVE_STARTED`.
- [ ] En curso: botón rojo **Detener (emergencia)**, con confirmación → `WAVE_STOPPED`.
- [ ] Detenida: **Reanudar** (`WAVE_RESUMED`) o **Reiniciar largada**. Reiniciar avisa cuántos registros se anulan → `WAVE_RESTARTED`, anula los registros del intento, sube `attempt` y vuelve a idle.

**J7 · Cronómetro**
- [ ] Reloj grande `mm:ss.d` de la oleada. Estados: esperando, cuenta regresiva, en curso, detenida (en rojo).
- [ ] Una fila por nadador: gorro, dorsal, nombre, `largos/total`, barra segmentada y estado.
- [ ] `+1` registra un `LAP` con su hora. Debajo se ve "Largo 3 en 0:41.2". Vibración corta.
- [ ] Penúltimo largo completado: "Último largo".
- [ ] Todos los largos completos: el botón cambia a **Salida** → `SWIM_EXIT`. Muestra tiempo y puesto.
- [ ] Si un largo dura menos que `minLengthSeconds`: aviso de posible doble toque, con opción de anularlo.
- [ ] **Deshacer** anula el último registro propio (no borra).
- [ ] Con la oleada detenida o sin largar: `+1` y Salida deshabilitados, con un mensaje claro.
- [ ] Indicador "x de n fuera del agua".

**J8 · Participantes**
- [ ] Lista de todos los inscritos del evento, con buscador y filtros (categoría, oleada, estado). Muestra gorro, dorsal, nombre, estado y tiempo.
- [ ] Al tocar uno se abre su **ficha**: datos, carril y juez, cada largo con su parcial (marcando el más rápido), tiempo total, ritmo /100 m, puesto en su categoría e historial de registros (incluidos los anulados, tachados).
- [ ] Juez principal: corregir la hora de un registro, anular un largo, marcar DNF o DSQ con motivo. Todo queda en el historial.

**J9 · Podio**
- [ ] Podio por categoría (no hay podio general entre distancias distintas). Marcado como "tiempos no oficiales".
- [ ] Top 3 en bloques (2-1-3), el resto en lista con la diferencia con el primero.
- [ ] Aviso "Recién salió del agua". Animación al reordenarse (Motion `layout`).
- [ ] Botón **Exportar CSV**: `puesto,dorsal,nombre,categoria,oleada,largos,parciales,tiempo_natacion,estado`.

## 7. Validaciones y casos borde

- [ ] No se puede largar una oleada sin al menos un nadador asignado.
- [ ] Aviso (no bloqueo) si hay presentes sin carril al largar.
- [ ] No se puede sumar un largo por encima del total.
- [ ] Un mismo dorsal no puede estar en dos carriles.
- [ ] Si la app se cierra en plena carrera, al volver el estado se reconstruye desde Dexie (el reloj sigue bien porque se calcula desde `WAVE_STARTED`).
- [ ] Mantener la pantalla encendida durante la carrera (Screen Wake Lock API, si existe).

## 8. Orden de construcción

El detalle, con el mensaje para Claude Code de cada paso, está en `PLAN.md`. Resumen:

1. Proyecto base y piezas de interfaz (con una página `/ui` para verlas).
2. `data/db.js`, `data/repo/*` y `seed.js` con un evento de prueba completo.
3. `domain/` con tests: tiempo de oleada con pausas, parciales, tiempo de natación, puestos y validaciones.
4. J1 → J2 → J3 (login, eventos, etapa y oleada), igual a la demo.
5. J5 Mi carril con gorros.
6. J6 Largada (cuenta regresiva, detener, reanudar, reiniciar).
7. J7 Cronómetro.
8. J9 Podio.
9. J8 Participantes y ficha, con correcciones.
10. J4 Llamado de lista.
11. A1 → A5 Admin, incluido importar CSV.
12. Pulido: animaciones, Wake Lock, prueba sin conexión con `pnpm preview`.

## 9. Pendiente de definir con jueces

- ¿Dónde termina exactamente la natación (pared, salida del agua o línea marcada)?
- Al reanudar tras una emergencia, ¿el tiempo detenido se descuenta (como en la V1) o el reloj sigue corriendo?
- ¿Cómo se resuelven dos nadadores que salen casi al mismo tiempo?
- ¿Quién más, además del juez principal, puede corregir?
- Reglas de la federación para DSQ en natación.
