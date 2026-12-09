# Base de datos · TriControl (Supabase)

Versión 2 · diciembre 2026. Modelo para la V1 con Supabase.

Cambios respecto al modelo local (Dexie):
- Cuentas reales (`profiles`) y participantes que se pueden vincular a una cuenta.
- **Sin tabla `waves`:** cada distancia tiene una sola largada (confirmado con Cris: todos largan juntos repartidos en los carriles). Carriles y tiempos cuelgan directo de la distancia (`race_id`).
- **Aguas abiertas:** tabla `swim_checkpoints` (boyas) y `checkpoint_assignments` (qué juez está en cada punto).

GitHub dibuja el diagrama automáticamente.

```mermaid
erDiagram
  profiles ||--o{ events : crea
  profiles ||--o{ event_staff : es_juez
  profiles |o--o{ participants : vinculado
  events ||--o{ races : tiene
  events ||--o{ event_staff : asigna
  events ||--o{ registrations : inscribe
  races ||--o{ categories : agrupa
  races ||--o{ swim_checkpoints : boyas
  participants ||--o{ registrations : se_inscribe
  races ||--o{ registrations : corre
  categories |o--o{ registrations : pertenece
  races ||--o{ lane_assignments : carriles
  registrations ||--o| lane_assignments : en_carril
  profiles ||--o{ lane_assignments : juez
  swim_checkpoints ||--o{ checkpoint_assignments : vigilado
  profiles ||--o{ checkpoint_assignments : juez
  races ||--o{ timing_events : registra
  registrations |o--o{ timing_events : de
  swim_checkpoints |o--o{ timing_events : en_boya
  profiles ||--o{ timing_events : toma

  profiles {
    uuid id PK
    text full_name
    text email
    text global_role
  }
  events {
    uuid id PK
    text name
    date date
    text location
    text status
    bool is_test
    int max_participants
    uuid created_by FK
  }
  races {
    uuid id PK
    uuid event_id FK
    text name
    text modality
    int swim_distance
    int bike_distance
    int run_distance
    text swim_type
    int pool_length
    int_array lane_numbers
    int max_per_lane
    int open_water_laps
    int min_split_seconds
    timestamptz scheduled_start_at
    int countdown_seconds
  }
  swim_checkpoints {
    uuid id PK
    uuid race_id FK
    int position
    text name
    int distance_from_start
    bool is_exit
  }
  categories {
    uuid id PK
    uuid race_id FK
    text name
    text gender
    int age_min
    int age_max
  }
  event_staff {
    uuid id PK
    uuid event_id FK
    uuid user_id FK
    text role
  }
  participants {
    uuid id PK
    uuid user_id FK
    text first_name
    text last_name
    text gender
    int birth_year
    text club
    text email
  }
  registrations {
    uuid id PK
    uuid event_id FK
    uuid race_id FK
    uuid category_id FK
    uuid participant_id FK
    int bib
    text cap_color
    text status
    text status_reason
  }
  lane_assignments {
    uuid id PK
    uuid race_id FK
    int lane
    uuid registration_id FK
    uuid judge_id FK
  }
  checkpoint_assignments {
    uuid id PK
    uuid checkpoint_id FK
    uuid judge_id FK
  }
  timing_events {
    uuid id PK
    uuid event_id FK
    uuid race_id FK
    int attempt
    uuid registration_id FK
    uuid checkpoint_id FK
    text type
    int lap_number
    timestamptz captured_at
    uuid judge_id FK
    text device_id
    bool voided
    uuid voided_by FK
    timestamptz voided_at
    text void_reason
    jsonb meta
    timestamptz received_at
  }
```

## Tablas

| Tabla | Para qué | Notas |
|---|---|---|
| `profiles` | Una fila por cuenta | `id` = `auth.users.id`. `global_role`: `developer` o `user`. Se crea sola al registrarse (trigger). Toda cuenta nueva es `user`; a `developer` se pasa a mano en Supabase. |
| `events` | Cada triatlón | `is_test = true` → evento de prueba. `max_participants` opcional (cupo). |
| `races` | Cada distancia del evento ("Distancia" en la interfaz) | Modalidad, metros de cada disciplina y toda la configuración de natación (ver abajo). Casi siempre hay una por evento. |
| `swim_checkpoints` | Puntos de control en aguas abiertas (boyas) | Ordenados por `position`, con metros desde la largada. El que tiene `is_exit = true` es la salida del agua. Solo para `swim_type = 'open_water'`. |
| `categories` | Grupos por género y edad dentro de una distancia | Para el puesto "en tu categoría" y los filtros del podio. |
| `event_staff` | Jueces del evento | `role`: `head_judge` o `judge`. Único por (`event_id`, `user_id`). |
| `participants` | La persona que compite | `user_id` opcional: si se vincula a una cuenta, ve su dashboard. `club` opcional (texto). Una misma persona participa en muchos eventos. |
| `registrations` | La inscripción de un participante en una distancia | Dorsal único por evento, gorro elegido por el juez (`cap_color`, opcional) y estado. |
| `lane_assignments` | Piscina: quién nada en qué carril y con qué juez | Un nadador en un solo carril por distancia. |
| `checkpoint_assignments` | Aguas abiertas: qué juez está en cada boya | Un punto puede tener uno o varios jueces. |
| `timing_events` | **Cada toque de un juez** | Fuente de verdad. Nunca se borra: se anula con `voided`. El `id` lo genera el celular (para no duplicar al sincronizar). `received_at` = hora de llegada al servidor. |

### Configuración de natación en `races`

| Campo | Piscina | Aguas abiertas |
|---|---|---|
| `swim_type` | `'pool'` | `'open_water'` |
| `swim_distance` | metros totales (debe ser múltiplo de `pool_length`) | metros totales |
| `pool_length` | 25, 50, 150, 500… | — |
| `lane_numbers` | carriles habilitados, ej. `{2,3,4,5,6,7}` | — |
| `max_per_lane` | ej. 5 | — |
| `open_water_laps` | — | vueltas al circuito |
| `min_split_seconds` | aviso de doble toque por largo | aviso de doble registro por tramo |
| `scheduled_start_at` | hora programada de largada | igual |
| `countdown_seconds` | 3, 5 o 10 | igual |

La hora **real** de largada no se guarda aquí: sale del registro `WAVE_STARTED`.

### Tipos de `timing_events`

| Tipo | Cuándo |
|---|---|
| `WAVE_COUNTDOWN_STARTED` / `WAVE_COUNTDOWN_CANCELLED` | Cuenta regresiva (segundos en `meta.seconds`). |
| `WAVE_STARTED` | Largada de la distancia. |
| `WAVE_STOPPED` / `WAVE_RESUMED` | Emergencia y reanudación. |
| `WAVE_RESTARTED` | Falsa salida: sube el intento (`attempt`). |
| `LAP` | Piscina: un largo (`lap_number`). |
| `CHECKPOINT` | Aguas abiertas: un nadador pasa por una boya (`checkpoint_id`, `lap_number` = vuelta). |
| `SWIM_EXIT` | Salida del agua. |
| `STATUS_CHANGED` | DNF, DSQ, DNS, con motivo en `meta`. |
| `CORRECTION` | Corrige la hora de otro registro (`meta.targetId`, `previousCapturedAt`, `newCapturedAt`). |

(Los `WAVE_*` mantienen ese nombre por compatibilidad con el dominio ya escrito; se refieren a la largada de la distancia.)

## Restricciones

- `registrations`: único (`event_id`, `bib`).
- `lane_assignments`: único (`race_id`, `registration_id`). Un trigger valida que cada carril tenga un solo juez, que el carril esté en `lane_numbers` y que no pase de `max_per_lane`.
- `swim_checkpoints`: único (`race_id`, `position`); exactamente un punto con `is_exit` por distancia de aguas abiertas.
- `event_staff`: único (`event_id`, `user_id`).
- `timing_events`: `id` es la clave primaria y se sube con `upsert`, así reenviar no duplica. Nada de `DELETE` (bloqueado por RLS).

## Seguridad (RLS), resumen

| Quién | Puede |
|---|---|
| `developer` | Todo. |
| Juez del evento | Leer el evento; tomar carril o punto; insertar `timing_events` propios y anular los suyos. |
| Juez principal | Lo mismo + registros de largada (`WAVE_*`), correcciones y cambios de estado de cualquiera. |
| `user` | Ver eventos que no son de prueba; ver sus propios tiempos (inscripciones vinculadas por `participants.user_id`) y los resultados generales de los eventos para comparar. |
| Eventos de prueba | Solo developers y los usuarios vinculados como participantes. |

## Estadísticas del participante

No necesitan tablas: se calculan en `src/domain/` a partir de `timing_events` y `registrations`.

- Por carrera: tiempo, puesto general y en categoría, percentil ("más rápido que el X%"), ritmo /100 m, parciales, promedio, más rápido y más lento, regularidad (coeficiente de variación), primera mitad contra segunda mitad.
- Comparación: promedio del evento, promedio de su categoría, el 1.º y distribución de tiempos del evento.
- Historia: todas sus inscripciones con la misma `swim_distance` y el mismo `swim_type` → récord personal, evolución y mejora contra la anterior.
- Consejos: reglas simples sobre esos números (caída de ritmo, largo atípico, regularidad, tramo más lento en aguas abiertas).

## Funciones del servidor

- `server_now()` → devuelve `now()` del servidor, para corregir el reloj de cada celular.

## Realtime

Activado en `lane_assignments`, `checkpoint_assignments`, `timing_events` y `registrations`.

## Si algún día hay series

Se agrega una tabla `waves` (`id`, `race_id`, nombre, hora) y una columna `wave_id` opcional en `lane_assignments` y `timing_events`. Lo existente sigue funcionando. Anotado en `IDEAS.md`.
