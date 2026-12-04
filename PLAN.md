# Pasos de construcción · TriControl Natación V1

Cada paso tiene: qué vas a ver al terminar, el mensaje para Claude Code, cómo comprobarlo y el mensaje del commit.

**Regla de oro:** un paso por vez. Claude Code primero te describe en 5 líneas lo que vas a ver; si te cierra, le dices "dale"; si no, lo corriges antes de que programe. Al final revisas en el navegador y apruebas el commit.

Para abrir la demo de referencia: `pnpm dlx serve docs/demo`.

---

## Estado

⬜ Pendiente · ⏳ En curso · ✅ Hecho

| Paso | Qué | Estado |
|---|---|---|
| 1 | Proyecto base y piezas de interfaz | ⬜ Pendiente |
| 2 | Datos locales y datos de prueba | ⬜ Pendiente |
| 3 | Lógica de tiempos | ⬜ Pendiente |
| 4 | Login, eventos, etapa y oleada (J1, J2, J3) | ⬜ Pendiente |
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

**Vas a ver:** en `/ui`, un panelcito "Datos de prueba" con botones Cargar y Borrar y un resumen (1 evento, 2 categorías, 2 oleadas, 25 participantes, 6 usuarios).

**Mensaje:**
> Paso 2: `data/db.js` con el esquema de la sección 4 del SPEC, los repos en `data/repo/` (con hooks basados en `useLiveQuery` que devuelvan `undefined` mientras cargan y `null` si no existe) y `seed.js`: un evento de hoy con 2 categorías de piscina 50 m (Sprint 750 m = 15 largos y Súper Sprint 300 m = 6 largos, 6 carriles, máx. 5), 2 oleadas (gorro amarillo y naranja, cuenta regresiva 5 s), ~25 participantes y usuarios: 1 admin, 1 juez principal y 4 jueces, cada uno con correo. Tests de las restricciones (dorsal único, un carril por nadador, máximo por carril). Agrega en `/ui` el panel para cargar o borrar el seed. Explícame primero en 5 líneas.

**Comprobar:** cargar y borrar funcionan; `pnpm test` pasa.
**Commit:** `feat: base de datos local, repos y datos de prueba`

---

## Paso 3 · Lógica de tiempos

**Vas a ver:** nada nuevo en pantalla. Es el motor: todos los cálculos con tests.

**Mensaje:**
> Paso 3: lógica pura en `src/domain/` según la sección 5 del SPEC (respeta todas sus reglas: pausas, reinicios, correcciones que se pueden anular y vuelven a la hora anterior, empates a la décima, truncar). Necesito: estado de la oleada, tiempo transcurrido con pausas, cuenta regresiva restante, parciales por nadador (con largo más rápido y aviso de doble toque), tiempo de natación, ritmo /100 m, puestos por categoría, filtro de registros válidos, validaciones y formatos. Tests obligatorios: pausa dentro de un largo, reinicio, deshacer, corrección, anular corrección, empate a la décima y oleada sin largar. Horas fijas en las fixtures. Explícame primero qué archivos vas a crear.

**Comprobar:** `pnpm test` pasa; pídele que te muestre los nombres de los tests de pausas y reinicios.
**Commit:** `feat: lógica de tiempos, parciales, puestos y validaciones`

---

## Paso 4 · Login, eventos, etapa y oleada (J1, J2, J3)

**Vas a ver:** la entrada de la app igual que la demo: login con cuentas de prueba → "Hola, Carlos" con sus eventos → "¿Dónde vas a estar?" → "¿Qué oleada vas a controlar?".

**Mensaje:**
> Paso 4: pantallas J1, J2 y J3 del SPEC, iguales en aspecto y animaciones a la demo. Sesión en Zustand con persistencia y guardia de rutas. Después de elegir oleada, por ahora ve a una pantalla provisional con las pestañas de abajo (Carril, Largada solo para juez principal, Cronómetro, Podio, Participantes) vacías. Explícame primero en 5 líneas qué veré en cada pantalla.

**Comprobar:** entra como juez principal y como juez: cada uno ve su rol; cerrar sesión vuelve al login; recargar mantiene la sesión.
**Commit:** `feat: login, eventos y elección de etapa y oleada`

---

## Paso 5 · Mi carril con gorros (J5)

**Vas a ver:** la pestaña Carril como en la demo: eliges carril, buscas nadadores, eliges hasta 5 y a cada uno le pones gorro con la paleta.

**Mensaje:**
> Paso 5: J5 · Mi carril, como la pestaña Carril de la demo. Carriles de otros jueces bloqueados con su nombre; nadadores de otros carriles apagados con "Carril X · Juez"; tope de maxPerLane; al elegir un nadador se abre la paleta con el gorro de la oleada preseleccionado; botón de gorro al lado de cada elegido para cambiarlo. Botón final "Confirmar carril". Todo guardado con el repo. Explícame primero en 5 líneas.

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

**Vas a ver:** la pestaña Cronómetro como en la demo: reloj con olas, una fila por nadador con gorro, `+1` por largo con su tiempo, Salida, Deshacer y bloqueo si la oleada está detenida.

**Mensaje:**
> Paso 7: J7 · Cronómetro, como la demo. Cada `+1` es un LAP; muestra "Largo n en m:ss.d"; aviso de último largo; con todos los largos el botón pasa a Salida (SWIM_EXIT) y muestra tiempo y puesto; aviso de posible doble toque con opción de anular; Deshacer anula el último registro propio; todo bloqueado si no largó o está detenida. Animación de barra que se llena y pulso en la fila. Explícame primero en 5 líneas.

**Comprobar:** haz una carrera completa de 5 nadadores con un cronómetro de mano al lado y compara tiempos.
**Commit:** `feat: cronómetro con largos, parciales y salida`

---

## Paso 8 · Podio (J9)

**Vas a ver:** el podio por categoría como en la demo, que se reordena solo, y un botón para exportar CSV.

**Mensaje:**
> Paso 8: J9 · Podio como la demo, por categoría, con "Recién salió del agua", columnas que suben al entrar, reordenamiento animado con `layout` y Exportar CSV con las columnas del SPEC. Explícame primero en 5 líneas.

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
> Paso 10: J4 · Llamado de lista según el SPEC. Ahora el juez principal pasa por J4 después de elegir oleada. Los ausentes no aparecen en Mi carril y pasan a DNS al largar. Largada avisa si hay presentes sin carril. Explícame primero en 5 líneas.

**Commit:** `feat: llamado de lista`

---

## Paso 11 · Administración (A1–A5)

**Vas a ver:** el admin crea un triatlón completo desde cero: evento, categorías ("300 m = 6 largos"), oleadas con gorro, participantes (manual o CSV) y jueces.

**Mensaje:**
> Paso 11: pantallas A1 a A5 del SPEC, con el mismo estilo. Importar CSV con vista previa y errores por fila antes de confirmar. Explícame primero en 5 líneas.

**Commit:** `feat: administración de eventos, categorías, oleadas, participantes y jueces`

---

## Paso 12 · Pulido y prueba real

**Mensaje:**
> Paso 12: revisa toda la app contra la demo y el SPEC; ajusta animaciones; Screen Wake Lock durante la carrera; divide el JavaScript por rutas (lazy); prueba la PWA instalada sin conexión con `pnpm preview`. Hazme una lista de lo que falte de la sección 7 del SPEC.

**Después:** simulacro en una piscina con jueces y nadadores reales.
**Commit:** `chore: pulido general y prueba sin conexión`
