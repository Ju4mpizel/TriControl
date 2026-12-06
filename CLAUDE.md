# TriControl

App para que los jueces de un triatlón cronometren a los competidores desde sus celulares, con o sin internet, y los resultados se calculen solos. Empezamos solo con **natación**.

## Antes de cualquier tarea

1. Lee `SPEC-natacion.md` (qué construir) y `PLAN.md` (en qué orden).
2. Abre la demo `docs/demo/index.html` (`pnpm dlx serve docs/demo`). **Es la referencia visual y de flujo de toda la app.** Las pantallas deben verse y comportarse como ella, salvo que el SPEC diga otra cosa.
3. **Antes de programar un paso, describe en 5 líneas qué verá el usuario en pantalla al terminarlo y espera su aprobación.**
4. Haz un paso a la vez. No adelantes pantallas de pasos siguientes.
5. Las ideas nuevas que no estén en el SPEC van a `IDEAS.md` y no se programan sin aprobación.

## Stack

- **React + Vite**, en **JavaScript** (sin TypeScript). JSDoc para tipos en `data/` y `domain/`.
- **pnpm**. Nunca npm ni yarn.
- **Tailwind CSS** (v4, plugin de Vite).
- **Motion** (`motion/react`) para animaciones.
- **React Router**.
- **Zustand** para estado de interfaz y sesión (con persistencia).
- **Dexie** + `dexie-react-hooks` para guardar todo en el dispositivo.
- **vite-plugin-pwa** para instalar y funcionar sin conexión.
- **Vitest**, **ESLint** y **Prettier**.
- Fuentes con **@fontsource-variable/inter** y **@fontsource-variable/space-grotesk** (nunca Google Fonts: deben funcionar sin internet).
- Iconos con **lucide-react**.

Fases futuras (todavía NO): Supabase, TanStack Query y Capacitor.

## Comandos

```bash
pnpm install
pnpm dev        # desarrollo
pnpm build      # producción
pnpm preview    # probar el build y el modo sin conexión
pnpm test       # Vitest
pnpm lint       # ESLint
```

Un paso está terminado cuando `pnpm lint`, `pnpm test` y `pnpm build` pasan sin errores y lo verificaste en el navegador a 390 px de ancho.

## Estructura

```
PLAN.md                 orden de construcción, prompts y tabla de estado
IDEAS.md                ideas fuera del SPEC, para decidir más adelante
docs/
└─ demo/                demo HTML de referencia (no se modifica)
src/
├─ app/                 router, layout, providers, tema por etapa
├─ features/
│  ├─ auth/             login (J1)
│  ├─ events/           mis eventos, etapa y distancia (J2, J3)
│  ├─ checkin/          llamado de lista (J4)
│  ├─ swim/             mi carril, largada, cronómetro (J5, J6, J7)
│  ├─ participants/     lista y ficha (J8)
│  ├─ podium/           podio (J9)
│  └─ admin/            configuración (A1–A5)
├─ components/ui/       piezas reutilizables (ver Diseño)
├─ domain/              lógica pura: tiempos, parciales, puestos, validaciones
├─ data/
│  ├─ db.js             esquema Dexie
│  ├─ repo/             ÚNICA puerta de acceso a datos + hooks (useWave, useLane…)
│  └─ seed.js           datos de prueba
├─ lib/                 clock.js, ids.js, csv.js, haptics.js
└─ styles/index.css     variables del tema y clases de Tailwind
```

Los tests van al lado de cada archivo (`ranking.js` + `ranking.test.js`).

## Reglas de arquitectura

1. **Las pantallas nunca usan Dexie directamente**, solo `src/data/repo/*`. Así, pasar a Supabase solo cambia el repo.
2. **La fuente de verdad son los `timingEvents`.** Cada toque es un registro nuevo con su hora. Los tiempos se **calculan** en `src/domain/`, nunca se guardan.
3. **Nunca borrar registros de tiempo.** Deshacer, corregir o reiniciar marcan `voided: true` con motivo, quién y cuándo.
4. **IDs** con `crypto.randomUUID()`.
5. **La hora sale de `lib/clock.js`** (`now()`), nunca de `Date.now()` suelto.
6. **`src/domain/` es JavaScript puro**, sin React ni Dexie, y con tests usando horas fijas.

## Diseño

Oscuro, minimalista, blanco y negro, con **un solo color de acento según la etapa**. Copiar el aspecto de `docs/demo/index.html`.

- Fondo `#0A0A0B`, superficie `#141416`, superficie 2 `#1C1C1F`, borde `#232326`, texto `#FAFAFA`, secundario `#9B9BA1`.
- Acento `--acc` según `data-phase` en `<html>`: sin etapa = blanco `#FAFAFA`, natación `#4F8CFF`, ciclismo `#FACC15`, running `#4ADE80`.
- Emergencia: `#F87171`. Botones de acento siempre con **texto negro**.
- **Space Grotesk** para dorsales, títulos y cifras grandes; **Inter** para texto; `tabular-nums` en tiempos.
- Botones de acción del juez de **52 px** de alto como mínimo; nada táctil por debajo de 44 px.
- Bordes redondeados generosos (14–24 px), tarjetas con borde fino, mucho aire.
- Sin emojis, sin degradados chillones, sin mayúsculas forzadas en títulos.
- Textos de la interfaz en español (Bolivia, tuteo).

### Animaciones (Motion)

Deben sentirse rápidas y útiles, nunca lentas ni decorativas en exceso:

- Transición suave entre pantallas (fade + 8 px hacia arriba, ~250 ms).
- Botones que se hunden al tocarlos (`whileTap={{ scale: 0.97 }}`).
- Listas que se reordenan con `layout` (podio, carril).
- Barra de largo que se llena al tocar `+1` y pulso en la fila.
- Cuenta regresiva con número que late.
- Columnas del podio que suben al entrar.
- Olas animadas detrás del reloj de natación; círculos y el ícono `docs/demo/tri.png` en el login.
- Todo respeta `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`).
- En el cronómetro, nada que distraiga al juez.

## Convenciones

- Componentes funcionales, uno por archivo, `PascalCase.jsx`.
- Código y nombres de archivo en **inglés**; textos de la interfaz en **español**.
- Sin dependencias nuevas sin explicar por qué.
- Formatos: `mm:ss` en listas, `mm:ss.d` en cronómetro y parciales. Truncar, no redondear.
- `.prettierignore` incluye `*.md` y `docs/`.

## Git

- Rama `main`. Un commit por paso de `PLAN.md`, con el mensaje que indica ese paso.
- No hagas commit sin que el usuario lo apruebe.
- Al terminar un paso, marca sus casillas en `SPEC-natacion.md`.
- Al empezar un paso, márcalo ⏳ en PLAN.md; al terminarlo y hacer commit, márcalo ✅.
