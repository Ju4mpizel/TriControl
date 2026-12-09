# Pasos de construcción · TriControl Natación V1

Cada paso tiene: qué vas a ver al terminar, el mensaje para Claude Code, cómo comprobarlo y el mensaje del commit.

**Regla de oro:** un paso por vez. Claude Code primero te describe en 5 líneas lo que vas a ver; si te cierra, le dices "dale"; si no, lo corriges antes de que programe. Al final revisas en el navegador y apruebas el commit.

Para abrir la demo de referencia: `pnpm dlx serve docs/demo`.

---

## Estado

⬜ Pendiente · ⏳ En curso · ✅ Hecho

| Paso | Qué | Estado |
|---|---|---|
| 1 | Proyecto base y piezas de interfaz | ✅ Hecho |
| 2 | Datos locales y datos de prueba | ✅ Hecho |
| 3 | Lógica de tiempos | ✅ Hecho |
| 4 | Login, eventos, etapa y distancia (J1, J2, J3) | ✅ Hecho |
| 5 | Mi carril con gorros (J5) | ✅ Hecho |
| 6 | Supabase: base, login real y roles | ⬜ Pendiente |
| 7 | Admin mínimo y eventos de prueba | ⬜ Pendiente |
| 8 | Largada y cronómetro sobre Supabase (J6, J7) | ⬜ Pendiente |
| 9 | Vista del participante (P1–P3) | ⬜ Pendiente |
| — | **Hito: prueba real con Cris** | ⬜ Pendiente |
| 10 | Podio (J9) | ⬜ Pendiente |
| 11 | Participantes y ficha (J8) | ⬜ Pendiente |
| 12 | Llamado de lista (J4) | ⬜ Pendiente |
| 13 | Administración completa (A1–A5) | ⬜ Pendiente |
| 14 | Pulido | ⬜ Pendiente |

---

## Paso 0 · Preparar la carpeta (lo haces tú)

```bash
mkdir tricontrol && cd tricontrol
git init -b main
# copia aquí: CLAUDE.md, SPEC-natacion.md, README.md y la carpeta docs/
git add . && git commit -m "docs: plan, spec y demo de TriControl"
```

Luego abre Claude Code en esa carpeta.

---

## Paso 1 · Proyecto base y piezas de interfaz

**Vas a ver:** una página `/ui` con todas las piezas de la app (botones, tarjetas, gorros, reloj grande, olas, avisos), en oscuro, con un selector para cambiar el acento entre natación, ciclismo y running.

**Mensaje para Claude Code:**
> Lee CLAUDE.md, SPEC-natacion.md y PLAN.md, y recorre la demo en docs/demo/index.html. Haz el paso 1: proyecto Vite + React + Tailwind + React Router + Motion + Zustand + PWA + Vitest + ESLint/Prettier, con las fuentes de @fontsource y el tema del CLAUDE.md (`--acc` según `data-phase` en `<html>`).
> Crea en `components/ui/` las piezas que usa la demo, con el mismo aspecto y animaciones: Button (primario, blanco, fantasma, emergencia; 44 y 52 px; se hunde al tocarlo), Card, Tag, Pill de estado, TopBar, TabBar inferior, Sheet (panel de confirmación desde abajo), Toast, CapIcon (gorro de color), CapPalette (11 colores + "+"), BigClock (mm:ss.d), Waves (olas animadas), LoginDecor (círculos + ícono tri.png) y EmptyState.
> Haz una página `/ui` que las muestre todas, con un selector de etapa para ver el cambio de color. Antes de programar, explícame en 5 líneas qué voy a ver.

**Comprobar:** abre `/ui` en el celular o a 390 px; todo se ve como la demo y el color cambia al elegir etapa.
**Commit:** `chore: proyecto base y piezas de interfaz`

---

## Paso 2 · Datos locales y datos de prueba

**Vas a ver:** en `/ui`, un panel "Datos de prueba" con botones Cargar (Recargar) y Borrar (con confirmación) y un resumen en vivo: 2 eventos · 3 distancias · 10 categorías · 37 participantes · 6 usuarios.

**Mensaje:**
> Paso 2: `data/db.js` con el esquema de la sección 4 del SPEC (Evento → Distancia `races` → Categoría), los repos en `data/repo/` (con hooks basados en `useLiveQuery` que devuelvan `undefined` mientras cargan y `null` si no existe) y `seed.js`:
> - Evento 1 "Triatlón Departamental" (hoy): una sola distancia Sprint (750 m = 15 largos, piscina 50 m, 6 carriles, máx. 5), 6 categorías por género y edad (Damas/Varones 18–29, 30–39, 40+) y una sola largada a las 07:00 (cuenta regresiva 5 s) con sus 25 nadadores. Sin gorros: los elige el juez en Mi carril.
> - Evento 2 "Copa Valle" (hoy): Olímpico (1500 m = 30 largos en 50 m) y Súper Sprint (350 m = 14 largos en 25 m), cada distancia con su largada (08:00 y 09:00), 12 nadadores.
> - Usuarios: 1 admin, 1 juez principal y 4 jueces con correo `@tricontrol.test`, asignados (`eventStaff`) a los dos eventos.
>
> Tests de las restricciones (dorsal único por evento, un carril por nadador, máximo por carril de la distancia, largada y categoría de la misma distancia) usando `fake-indexeddb`. Agrega en `/ui` el panel para cargar o borrar el seed. Explícame primero en 5 líneas.

**Comprobar:** cargar y borrar funcionan; `pnpm test` pasa.
**Commit:** `feat: base de datos local, repos y datos de prueba`

---

## Paso 3 · Lógica de tiempos

**Vas a ver:** nada nuevo en pantalla. Es el motor: todos los cálculos con tests.

**Mensaje:**
> Paso 3: lógica pura en `src/domain/` según la sección 5 del SPEC (respeta todas sus reglas: pausas, reinicios, correcciones que se pueden anular y vuelven a la hora anterior, empates a la décima, truncar). Necesito: estado de la largada, tiempo transcurrido con pausas, cuenta regresiva restante, parciales por nadador (con largo más rápido y aviso de doble toque), tiempo de natación, ritmo /100 m, puestos por distancia (con filtro por género o categoría), filtro de registros válidos, validaciones (incluida `checkDistance`: 350/50 = 7 largos, 310/50 inválido), modalidades con sus distancias por defecto y formatos (`mm:ss.d`, parcial `0:41.2`, ritmo y diferencia). Tests obligatorios: pausa dentro de un largo, reinicio, deshacer, corrección, anular corrección, empate a la décima y natación sin largar. Horas fijas en las fixtures. Explícame primero qué archivos vas a crear.

**Comprobar:** `pnpm test` pasa; pídele que te muestre los nombres de los tests de pausas y reinicios.
**Commit:** `feat: lógica de tiempos, parciales, puestos y validaciones`

---

## Paso 4 · Login, eventos, etapa y distancia (J1, J2, J3)

**Vas a ver:** la entrada de la app igual que la demo: login con cuentas de prueba → "Hola, Carlos" con sus eventos → "¿Dónde vas a estar?" → Natación: con una distancia, directo a las pestañas; con varias, "¿Qué distancia vas a controlar?".

**Mensaje:**
> Paso 4: pantallas J1, J2 y J3 del SPEC, iguales en aspecto y animaciones a la demo. Sesión en Zustand con persistencia y guardia de rutas. Después de elegir la distancia (o directo si hay una sola), por ahora ve a una pantalla provisional con las pestañas de abajo (Carril, Largada solo para juez principal, Cronómetro, Podio, Participantes) vacías. Explícame primero en 5 líneas qué veré en cada pantalla.

**Comprobar:** entra como juez principal y como juez: cada uno ve su rol; cerrar sesión vuelve al login; recargar mantiene la sesión.
**Commit:** `feat: login, eventos y elección de etapa y oleada`

---

## Paso 5 · Mi carril con gorros (J5)

**Vas a ver:** la pestaña Carril como en la demo: eliges carril, buscas nadadores, eliges hasta 5 y a cada uno le pones gorro con la paleta.

**Mensaje:**
> Paso 5: J5 · Mi carril, como la pestaña Carril de la demo. Carriles de otros jueces bloqueados con su nombre; nadadores de otros carriles apagados con "Carril X · Juez"; tope de maxPerLane; al elegir un nadador se abre la paleta de gorros (no hay color por defecto; sin elegir se ve "Sin gorro" en contorno gris); botón de gorro al lado de cada elegido para cambiarlo. Botón final "Confirmar carril". Todo guardado con el repo. Explícame primero en 5 líneas.

**Comprobar:** entra con dos jueces distintos y verifica que no pueden tomar el mismo carril ni el mismo nadador.
**Commit:** `feat: mi carril con asignación y color de gorros`

---

> **Cambio de plan (diciembre 2026).** Después del paso 5 la app pasa a **Supabase**: login real, datos compartidos entre celulares y tiempo real. Los roles globales quedan en `developer` y `user`, y la vista del participante se adelanta. Los pasos 1 a 5 quedan como se hicieron; su texto es historia (por ejemplo, el seed local y el "admin" del paso 2).

---

## Paso 6 · Supabase: base, login real y roles

**Antes (lo haces tú):** crea el proyecto en Supabase, copia la URL y la clave `anon` en `.env.local` (y en las variables de entorno de Vercel). Nunca la `service_role`.

**Vas a ver:** las mismas pantallas de hoy, pero con login real (correo y contraseña, con "Crear cuenta"), sin cuentas de prueba ni panel "Datos de prueba". Lo que toca un juez en un celular aparece en el otro al instante. Si eres developer, ves todos los eventos y un selector **"Ver como"** (Juez principal / Juez / Participante) para usar la app como cada rol.

**Mensaje:**
> Paso 6: Supabase según las secciones 3 y 4 del SPEC. Agrega `@supabase/supabase-js` (explica por qué) y `src/data/supabase.js` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (crea `.env.example`; nunca la `service_role`).
> - Migraciones en `supabase/migrations/` con el mismo modelo que Dexie: `profiles` (ligado a `auth.users`, con `globalRole` `developer` | `user`, `user` por defecto), `events` (con `isTest`), `eventStaff`, `races`, `categories`, `waves`, `participants` (con `email` y `userId` opcionales), `registrations`, `laneAssignments` y `timingEvents`. Columnas en snake_case; el repo traduce a camelCase. Las restricciones del SPEC también en la base (dorsal único por evento, un carril por nadador por largada, un carril por juez).
> - RLS en todas las tablas: el developer puede todo; el staff lee su evento y escribe lo que su rol permite; un user lee los eventos publicados (los de prueba solo si participa). Escribe tests de las políticas o un script que las pruebe.
> - Auth con correo y contraseña. El login (J1) mantiene su aspecto; se quitan las cuentas de prueba y el panel "Datos de prueba".
> - Los repos de eventos, distancias, largadas, categorías, inscripciones, staff y carriles pasan a Supabase, con Realtime para que los hooks se actualicen solos. Mantén el contrato de los hooks (`undefined` cargando, `null` si no existe): **las pantallas no cambian**. `timingEvents` sigue en Dexie hasta el paso 8.
> - Developer: ve todos los eventos sin estar asignado y tiene el selector "Ver como" (Juez principal, Juez; Participante aparece como "Próximamente" hasta el paso 9), guardado en la sesión.
> - El seed local se va. Para poder probar ya, un botón de developer **"Crear evento de prueba"** que crea en Supabase un evento como el Triatlón Departamental (una distancia Sprint, 25 nadadores, `isTest: true`, tú como juez principal). El paso 7 le suma lo demás.
> Explícame primero en 5 líneas qué voy a ver y qué tienes que pedirme (URL, clave, cuentas).

**Comprobar:** crea dos cuentas; hazte developer desde el panel de Supabase; crea el evento de prueba; asigna a la otra cuenta como juez; con dos navegadores, cada uno toma su carril y ve el del otro bloqueado al instante. Una cuenta `user` sin asignación no ve nada que no deba (pruébalo también contra la API).
**Commit:** `feat: Supabase con login real, roles y tiempo real`

---

## Paso 7 · Admin mínimo y eventos de prueba (solo developer)

**Vas a ver:** el developer arma un evento real en un par de minutos: nombre, fecha y lugar; una distancia con modalidad, piscina y carriles; participantes a mano y jueces. Los eventos de prueba llevan la etiqueta "PRUEBA" y un botón "Reiniciar tiempos".

**Mensaje:**
> Paso 7: admin mínimo, solo para developer, con el estilo de la app (la versión completa A1–A5 es el paso 13).
> - Crear, editar y borrar evento (nombre, fecha, lugar, `isTest`). Borrar pide confirmación en un Sheet y no se permite si ya tiene tiempos registrados que no sean de prueba.
> - Una distancia por evento: modalidad (rellena las distancias por defecto de `domain/modalities.js`), largo de piscina, carriles y máximo por carril, con "750 m = 15 largos" en vivo y error de `checkDistance`. La largada se crea sola.
> - Participantes a mano: nombre, apellido, dorsal, género, año de nacimiento y, opcional, el correo de su cuenta para vincularlo (`userId`; si la cuenta se crea después, se vincula al iniciar sesión por primera vez con ese correo). La categoría se sugiere con `categoryFor`.
> - Asignar jueces y juez principal por correo.
> - `isTest`: etiqueta "PRUEBA" en las tarjetas; esos eventos solo los ven developers y quienes participan (juez o participante). Botón "Reiniciar tiempos" con confirmación: anula (`voided`, con motivo, quién y cuándo) todos los `timingEvents` del evento y devuelve las largadas a idle. Nada se borra.
> - "Crear evento de prueba" (del paso 6) pasa a esta sección.
> Explícame primero en 5 líneas.

**Comprobar:** crea un evento desde cero con 6 participantes y 2 jueces; entra como cada juez y como un participante vinculado; marca el evento como prueba y verifica que otra cuenta no lo ve.
**Commit:** `feat: admin mínimo y eventos de prueba`

---

## Paso 8 · Largada y cronómetro sobre Supabase (J6, J7)

**Vas a ver:** la pestaña Largada del juez principal (cuenta regresiva, detener, reanudar, reiniciar) y la del Cronómetro de cada juez (reloj con olas, `+1` por largo, Salida, Abandonó, Deshacer, "Terminaron natación"), todo sincronizado entre celulares y funcionando sin señal, con un indicador de registros pendientes de subir.

**Mensaje:**
> Paso 8: J6 · Largada y J7 · Cronómetro, como las pestañas de la demo y las secciones J6 y J7 del SPEC (son los antiguos pasos 6 y 7, sin cambios de comportamiento).
> - Cada toque se guarda **primero en Dexie** (bandeja de salida) y se sube a Supabase con upsert por `id`; reintentos al volver la señal; indicador discreto "n pendientes".
> - La largada y los toques de los demás jueces llegan por Realtime y se fusionan con los locales.
> - Corrección de reloj: un RPC `server_now()` devuelve la hora del servidor; `lib/clock.js` calcula el desfase y `now()` lo aplica. Los cálculos siguen en `domain/` (paso 3).
> - Largada: mantener 1 s (anillo), número que late, vibración, Cancelar; Detener con Sheet; Reanudar o Reiniciar (avisa cuántos registros se anulan).
> - Cronómetro: "Largo n en m:ss.d", último largo, Salida con tiempo y puesto, doble toque, Deshacer, Abandonó con motivo, bloqueo sin largar o detenida, "x de n fuera del agua" y la lista "Terminaron natación" con su Sheet de parciales.
> Explícame primero en 5 líneas.

**Comprobar:** carrera completa con dos celulares y un cronómetro de mano al lado; pon un celular en modo avión a mitad de carrera, sigue tocando y verifica que al volver la señal todo se sube y los tiempos coinciden. Recarga en cada estado de la largada.
**Commit:** `feat: largada y cronómetro sincronizados con Supabase`

---

## Paso 9 · Vista del participante

**Vas a ver:** un participante entra con su cuenta, ve todas las triatlones (las suyas con "Participaste"), elige Natación y ve su dashboard: tiempo, puestos, ritmo, un gráfico de sus largos y la comparación con el evento, actualizándose en vivo mientras nada.

**Mensaje:**
> Paso 9: vista del participante (P1–P3 del SPEC), con el estilo de TriControl.
> - P1 · Triatlones: todas las triatlones (las de prueba solo si participa), agrupadas por día, con la etiqueta "Participaste" en las suyas.
> - P2 · Etapa: Natación habilitada; Ciclismo y Running "Próximamente".
> - P3 · Mi natación: cifras grandes (tiempo total, puesto general y en su categoría, ritmo /100 m); gráfico de barras de sus largos con el más rápido resaltado y una línea de promedio; tarjetas de promedio por largo, más rápido, más lento y regularidad (desviación entre largos); comparación con el promedio del evento y con el 1.º; tabla de largos con parcial y acumulado. En tiempo real. Si no participó: "No participaste en esta triatlón".
> - Gráficos con SVG propio y Motion, sin librerías de gráficos. Los cálculos nuevos (promedio, regularidad, comparación) van en `domain/` con tests de horas fijas.
> - En "Ver como" del developer se habilita Participante (elige a qué participante mirar).
> Explícame primero en 5 líneas.

**Comprobar:** durante una carrera de prueba, abre el dashboard de un nadador en otro celular y mira cómo se llenan las barras largo a largo.
**Commit:** `feat: vista del participante con su dashboard de natación`

---

## Hito · Prueba real con Cris

Con los pasos 6 a 9: un evento real (o de prueba) en piscina, con jueces en sus celulares y nadadores mirando su dashboard. Anota lo que falle o sobre en `IDEAS.md` y en la sección 9 del SPEC antes de seguir.

---

## Paso 10 · Podio (J9)

**Vas a ver:** el podio de un evento como en la demo: mini navbar de distancias (solo si hay 2 o más), filtro de categoría (Todas, Damas, Varones o grupo de edad), cuatro secciones desplegables (Natación funcionando; Ciclismo, Running y Oficial en "Próximamente"), que se reordena solo en vivo, y un botón para exportar CSV.

**Mensaje:**
> Paso 10: J9 · Podio como la demo y la sección J9 del SPEC. Siempre de un solo evento. Mini navbar arriba para cambiar de distancia, solo con 2 o más distancias; por defecto, la que está controlando el juez. Filtro de categoría: Todas, por género o por grupo de edad, recalculando puestos dentro del filtro (`rankRace` de `domain/ranking.js`). Cuatro secciones desplegables: Natación, Ciclismo, Running y Oficial; cada una muestra el top 3 en bloques (2-1-3) y, desplegada, la lista completa numerada con tiempo y diferencia con el primero; solo Natación funciona y las demás dicen "Próximamente". "Recién salió del agua", columnas que suben al entrar, reordenamiento animado con `layout` y Exportar CSV con las columnas del SPEC (incluida `distancia`). Pruébalo con un evento de una distancia y otro de dos. Explícame primero en 5 líneas.

**Commit:** `feat: podio en vivo y exportación CSV`

---

## Paso 11 · Participantes y ficha (J8)

**Vas a ver:** la lista de todos los nadadores con filtros; al tocar uno, su ficha con cada largo, el más rápido marcado, total, ritmo, puesto e historial. El juez principal puede corregir.

**Mensaje:**
> Paso 11: J8 · Participantes y ficha según el SPEC. Correcciones solo para el juez principal, en un Sheet, guardadas como CORRECTION (por la misma bandeja de salida del paso 8); el historial muestra los registros anulados tachados. Explícame primero en 5 líneas.

**Commit:** `feat: lista de participantes, ficha y correcciones`

---

## Paso 12 · Llamado de lista (J4)

**Vas a ver:** antes de Mi carril, el juez principal marca presentes con un toque y un contador "18 de 21".

**Mensaje:**
> Paso 12: J4 · Llamado de lista según el SPEC. Ahora el juez principal pasa por J4 después de elegir la distancia (hasta este paso entra a Carril como todos). Los ausentes no aparecen en Mi carril y pasan a DNS al largar. Largada avisa si hay presentes sin carril. Explícame primero en 5 líneas.

**Commit:** `feat: llamado de lista`

---

## Paso 13 · Administración completa (A1–A5)

**Vas a ver:** sobre el admin mínimo del paso 7: varias distancias por evento, categorías por género y edad, hora de largada y cuenta regresiva, importar participantes por CSV y la lista completa de eventos.

**Mensaje:**
> Paso 13: pantallas A1 a A5 del SPEC, ampliando el admin del paso 7 (sigue siendo solo para developer). A2 · Distancias y categorías: varias distancias por evento, modalidad con distancias por defecto editables, piscina con validación `checkDistance` y largos en vivo, y dentro de cada distancia sus categorías (nombre, género, rango de edad) y su largada (hora programada y cuenta regresiva). Si el evento tiene una sola distancia, la interfaz no muestra ese nivel. A4: filtros y CSV (`dorsal,nombre,apellido,distancia,categoria,genero,club`; `distancia` opcional con una sola), sugiriendo la categoría por género y edad (`categoryFor`), con vista previa y errores por fila antes de confirmar. A5: jueces y juez principal. Explícame primero en 5 líneas.

**Commit:** `feat: administración completa de eventos, distancias, categorías, participantes y jueces`

---

## Paso 14 · Pulido

**Mensaje:**
> Paso 14: revisa toda la app contra la demo y el SPEC; ajusta animaciones; Screen Wake Lock durante la carrera; divide el JavaScript por rutas (lazy); prueba la PWA instalada sin conexión con `pnpm preview` (incluida la bandeja de salida). Hazme una lista de lo que falte de la sección 7 del SPEC.

**Después:** simulacro completo en una piscina con jueces y nadadores reales.
**Commit:** `chore: pulido general y prueba sin conexión`
