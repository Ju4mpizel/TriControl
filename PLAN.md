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
| 5 | Mi carril con gorros (J5) | ⬜ Pendiente |
| 6 | Largada (J6) | ⬜ Pendiente |
| 7 | Cronómetro (J7) | ⬜ Pendiente |
| 8 | Podio (J9) | ⬜ Pendiente |
| 9 | Participantes y ficha (J8) | ⬜ Pendiente |
| 10 | Llamado de lista (J4) | ⬜ Pendiente |
| 11 | Administración (A1–A5) | ⬜ Pendiente |
| 12 | Pulido y prueba real | ⬜ Pendiente |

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

## Paso 6 · Largada (J6)

**Vas a ver:** la pestaña Largada del juez principal: estado de carriles, cuenta regresiva (3/5/10 s), mantener LARGAR, detener de emergencia, reanudar y reiniciar.

**Mensaje:**
> Paso 6: J6 · Largada, como la pestaña Largada de la demo, guardando cada acción como timingEvent (ver tipos en el SPEC). Mantener 1 s para iniciar la cuenta regresiva (con anillo que se llena), número grande que late, vibración por segundo y Cancelar. En curso: Detener (emergencia) con confirmación en un Sheet. Detenida: Reanudar o Reiniciar largada (avisa cuántos registros se anulan). El reloj sale siempre del dominio (paso 3). Explícame primero en 5 líneas.

**Comprobar:** larga, detén, reanuda y reinicia; recarga la página en cada estado y el reloj sigue correcto.
**Commit:** `feat: largada con cuenta regresiva, detener y reiniciar`

---

## Paso 7 · Cronómetro (J7)

**Vas a ver:** la pestaña Cronómetro como en la demo: reloj con olas, una fila por nadador con gorro, `+1` por largo con su tiempo, Salida, Abandonó, Deshacer, bloqueo si la natación está detenida y, debajo, la lista "Terminaron natación".

**Mensaje:**
> Paso 7: J7 · Cronómetro, como la demo. Cada `+1` es un LAP; muestra "Largo n en m:ss.d"; aviso de último largo; con todos los largos el botón pasa a Salida (SWIM_EXIT) y muestra tiempo y puesto; aviso de posible doble toque con opción de anular; Deshacer anula el último registro propio; todo bloqueado si no largó o está detenida. Opción "Abandonó" por nadador (motivo obligatorio, `STATUS_CHANGED` con DNF). Debajo, la lista "Terminaron natación" (gorro, dorsal, nombre, tiempo y puesto en su distancia); al tocar uno, un Sheet con cada largo y su parcial, el más rápido marcado, total y ritmo /100 m. Animación de barra que se llena y pulso en la fila. Explícame primero en 5 líneas.

**Comprobar:** haz una carrera completa de 5 nadadores con un cronómetro de mano al lado y compara tiempos.
**Commit:** `feat: cronómetro con largos, parciales y salida`

---

## Paso 8 · Podio (J9)

**Vas a ver:** el podio de un evento como en la demo: mini navbar de distancias (solo si hay 2 o más), filtro de categoría (Todas, Damas, Varones o grupo de edad), cuatro secciones desplegables (Natación funcionando; Ciclismo, Running y Oficial en "Próximamente"), que se reordena solo, y un botón para exportar CSV.

**Mensaje:**
> Paso 8: J9 · Podio como la demo y la sección J9 del SPEC. Siempre de un solo evento. Mini navbar arriba para cambiar de distancia, solo con 2 o más distancias; por defecto, la que está controlando el juez. Filtro de categoría: Todas, por género o por grupo de edad, recalculando puestos dentro del filtro (`rankRace` de `domain/ranking.js`). Cuatro secciones desplegables: Natación, Ciclismo, Running y Oficial; cada una muestra el top 3 en bloques (2-1-3) y, desplegada, la lista completa numerada con tiempo y diferencia con el primero; en la V1 solo Natación funciona y las demás dicen "Próximamente". "Recién salió del agua", columnas que suben al entrar, reordenamiento animado con `layout` y Exportar CSV con las columnas del SPEC (incluida `distancia`). Pruébalo con los dos eventos del seed (con una y con dos distancias). Explícame primero en 5 líneas.

**Commit:** `feat: podio en vivo y exportación CSV`

---

## Paso 9 · Participantes y ficha (J8)

**Vas a ver:** la lista de todos los nadadores con filtros; al tocar uno, su ficha con cada largo, el más rápido marcado, total, ritmo, puesto e historial. El juez principal puede corregir.

**Mensaje:**
> Paso 9: J8 · Participantes y ficha según el SPEC. Correcciones solo para el juez principal, en un Sheet, guardadas como CORRECTION; el historial muestra los registros anulados tachados. Explícame primero en 5 líneas.

**Commit:** `feat: lista de participantes, ficha y correcciones`

---

## Paso 10 · Llamado de lista (J4)

**Vas a ver:** antes de Mi carril, el juez principal marca presentes con un toque y un contador "18 de 21".

**Mensaje:**
> Paso 10: J4 · Llamado de lista según el SPEC. Ahora el juez principal pasa por J4 después de elegir la distancia (hasta este paso entra a Carril como todos). Los ausentes no aparecen en Mi carril y pasan a DNS al largar. Largada avisa si hay presentes sin carril. Explícame primero en 5 líneas.

**Commit:** `feat: llamado de lista`

---

## Paso 11 · Administración (A1–A5)

**Vas a ver:** el admin crea un triatlón completo desde cero: evento, distancias (eligiendo la modalidad, que rellena natación, ciclismo y running; piscina con "750 m = 15 largos"), categorías por género y edad, hora de largada de cada distancia, participantes (manual o CSV) y jueces.

**Mensaje:**
> Paso 11: pantallas A1 a A5 del SPEC, con el mismo estilo. A2 · Distancias y categorías: modalidad con distancias por defecto (`domain/modalities.js`) editables, piscina con validación `checkDistance` y largos en vivo, y dentro de cada distancia sus categorías (nombre, género, rango de edad) y su largada (hora programada y cuenta regresiva; se crea sola con la distancia). Si el evento tiene una sola distancia, la interfaz no muestra ese nivel. A4: alta manual y CSV (`dorsal,nombre,apellido,distancia,categoria,genero,club`; `distancia` opcional con una sola), sugiriendo la categoría por género y edad (`categoryFor`), con vista previa y errores por fila antes de confirmar. A5: jueces y juez principal. Explícame primero en 5 líneas.

**Commit:** `feat: administración de eventos, distancias, categorías, participantes y jueces`

---

## Paso 12 · Pulido y prueba real

**Mensaje:**
> Paso 12: revisa toda la app contra la demo y el SPEC; ajusta animaciones; Screen Wake Lock durante la carrera; divide el JavaScript por rutas (lazy); prueba la PWA instalada sin conexión con `pnpm preview`. Hazme una lista de lo que falte de la sección 7 del SPEC.

**Después:** simulacro en una piscina con jueces y nadadores reales.
**Commit:** `chore: pulido general y prueba sin conexión`
