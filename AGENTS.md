# AGENTS.md — matuserafini-dev (`matuserafini.com`)

Instrucciones y contexto permanente del proyecto para Antigravity (y cualquier agente compatible).

## 1. Fuente de verdad del proyecto

- **Especificación principal:** [`docs/brief.md`](./docs/brief.md) (reemplaza a `Info-vieja/Brief Portafolio Nuevo - Mateo Serafini.md`, que queda solo como historial).
- **Verdad de producto (Impeccable):** [`PRODUCT.md`](./PRODUCT.md).
- **Referencias fotográficas reales:**
  - `img/yo/` (8 fotos de Mateo: cara, mullet, buzo verde bosque, arito)
  - `img/mi gato/` (7 fotos del gato real)
  - `img/mate/` (4 fotos del mate imperial negro con virola plateada y Sol de Mayo dorado)
  - `img/termo/` (3 fotos del termo Stanley gris con stickers)

## 2. Reglas de contenido y posicionamiento (no negociables)

- **Rol:** `Full-Stack Developer | Product Engineer` (nunca "Junior", "Estudiante de...", ni "AI Engineer" puro).
- **Propuesta de valor:**
  - ES: *"Diseño, construyo y llevo a producción aplicaciones web completas — combinando ingeniería de software, criterio de producto y flujos de trabajo con IA."*
  - EN: *"I design, build, and ship full-stack web applications end to end — combining software engineering, product thinking, and AI-assisted workflows."*
- **Idiomas:** Español (ES) por defecto + selector a Inglés (EN).
- **Proyectos activos a mostrar:**
  1. **Modular Hub** (proyecto estrella) — `https://modular-hub.matuserafini.com` · `https://github.com/Mateoserafini/utilities-modular-hub`
  2. **Gestora de Alumnos** (PWA para profesoras de secundario) — `https://gestora-alumnos.matuserafini.com` · `https://github.com/Mateoserafini/gestor-alumnos`. No decir que ya se usa con alumnos reales hasta que Mateo lo confirme.
  3. **Cumpa** (TFI UTN con Gonzalo Vega) — `https://cumpa.vercel.app/` · `https://github.com/Mateoserafini/cumpa` · `https://youtu.be/pB1uiBZF01Y`
  - Solo estos tres y en este orden, igual que en el CV. **Kit Korean Translation** se sacó del sitio el 2026-12-27.
- **Nivel de inglés:** A2, B1 en curso.
- **Fuente de verdad del perfil:** `C:\dev\Actualizador-de-contexto\documentacion\perfil-tecnico-general.md` (Hoja de Verdad). La página y los CVs se alinean a ella.
- **Skills:** no listar Gemini API; la IA se menciona solo como flujo de trabajo.
- **Formación:**
  - Tecnicatura Universitaria en Programación (EN: University Technician in Programming) — UTN Córdoba (*"Cursada finalizada / En instancia de examen final"* — se rinde en marzo de 2027).
  - Técnico en Programación — Instituto Técnico La Falda (2016–2022), incluyendo ayudantía de cátedra 2022 en 1–2 líneas.
- **Excluido del sitio (nunca agregar):** hobbies, Olimpiadas INET, CoderZ, edad, listas genéricas de soft skills, Office/Canva/Photoshop, Bootstrap.
- **Firma de footer:** isotipo mate+código + *"Hecho con mate y código por Mateo Serafini"* (EN: *"Made with mate and code by Mateo Serafini"*), linkeando a `https://matuserafini.com`.

## 3. Identidad visual y dirección 3D (Voxel integrado)

- **Modo claro obligatorio:** fondos claros cálidos (hueso / crema), tipografía carbón de alto contraste, acento verde yerba / verde bosque. Descartar estética tech oscura genérica.
- **Sin recuadro:** la escena 3D **nunca** debe quedar encerrada en una tarjeta, ventana con borde ni columna rígida separada. El canvas WebGL va integrado a pantalla completa con fondo transparente (`position: fixed; inset: 0`), proyectando sombra suave directamente sobre el fondo crema de la página, y la cámara/objetos se coreografían con el scroll alrededor del contenido. En mobile (<960px) cada sección abre una ventana sin borde (`.mobile-stage-spacer`) con su propio canvas 2D: el canvas WebGL queda oculto y cada frame se copia a las ventanas cercanas a la pantalla. Todas se pintan antes de cerrar el loader, así ninguna aparece vacía, y la escena nunca queda detrás del texto.
- **Estilo 3D elegido:** **voxel procedural en código** (Three.js / React Three Fiber) usando un `InstancedMesh` por modelo/grupo articulado, cubos de `0.035–0.05` unidades y variación determinista de luminosidad HSL por cubo (`hash`).
- **Personajes y props obligatorios en escena:**
  1. **Avatar voxel de Mateo:** mullet (flequillo texturizado, laterales rebajados, largo atrás), cejas marcadas, bigote sutil, arito plateado en la oreja izquierda, buzo verde bosque, jean gris oscuro, zapatillas crema.
  2. **Gato voxel:** gris atigrado en cabeza/lomo/cola, pecho/panza/patas blancas, mancha blanca triangular en el hocico, ojos verde-amarillentos, nariz rosada y muesca en la punta de la oreja izquierda.
  3. **Props:** escritorio de madera (abierto/con patas para que se vea el avatar completo), mate imperial negro con virola plateada, Sol de Mayo dorado, yerba y bombilla con vapor; termo Stanley gris con pico cebador, manija y stickers de colores; notebook con código en pantalla.
- **Descartado (no repetir):** Image-to-3D (TRELLIS, Tripo, Meshy), chibi, fotorrealismo, estilo facetado caricaturesco.
- **Accesibilidad y rendimiento:** respetar `prefers-reduced-motion: reduce`, ofrecer fallback SVG limpio si WebGL no está disponible, y simplificar la escena en mobile para mantener lectura impecable. En mobile se puede tocar a Mateo, al gato y al mate (un swipe no dispara nada), solo se renderiza con la ventana en pantalla, y sin WebGL o con movimiento reducido no hay aviso de toque.

## 4. Stack objetivo de producción

- **Framework:** Astro + islas de React para interactividad y diorama Three.js / React Three Fiber.
- **Contacto:** endpoint server en Vercel usando Resend.
- **Deploy:** Vercel (`matuserafini.com`).
- **Prototipos previos:** `design/home/` usa Three.js r159 vendorizado (`design/home/vendor/three.0.159.0.min.js`) para funcionar sin bundler ni red.

## 5. Skills instaladas y verificación de calidad en Antigravity

Todas las skills están configuradas para descubrimiento automático en Antigravity (`.agents/skills/` y `.agents/skills.json`):

1. **`impeccable`** (`.pi/skills/impeccable/`, registrada vía `.agents/skills.json`):
   - Antes de cualquier cambio de UI, leer `.pi/skills/impeccable/reference/craft-floor.md`.
   - Detector: `.\.pi\skills\impeccable\scripts\impeccable.cmd detect --json <archivo>`.
   - Playbooks en `.pi/skills/impeccable/reference/` (`critique.md`, `audit.md`, `polish.md`, `layout.md`, `typeset.md`, `animate.md`, `delight.md`, `harden.md`, `adapt.md`, `optimize.md`).
2. **`hallmark`** (`.agents/skills/hallmark/`):
   - Anti-AI-slop design floor (tokens en `:root`, escala de espaciado de 4px, `overflow-x: clip`, `:focus-visible`, `:disabled`, sin guiones largos en copy, sin blur decorativo, sin estados ocultos que dependan de JS).
   - Verificador: `node .agents/skills/hallmark/scripts/sloplint.mjs <archivo>` (y `--render` cuando haya navegador headless).
3. **`design-taste-frontend` (Taste Skill)** (`.agents/skills/design-taste-frontend/`):
   - Estándar de dirección de arte, ritmo de secciones, contraste, microinteracciones y linting de copy.
   - Verificadores: `node .agents/skills/design-taste-frontend/scripts/copy-lint.mjs <archivo> --kind service`, `consistency.mjs`, `perf.mjs`, `assets/layout/check.mjs`.
4. **`humanizer`** (`.agents/skills/humanizer/`):
   - Elimina marcas de escritura IA (contrastes *"no es X: es Y"*, guiones largos repetidos, tríadas forzadas, adjetivos inflados, frases de relleno) preservando los hechos y la voz real de Mateo.
   - Aplicarla siempre antes de cerrar copy en ES o EN.
