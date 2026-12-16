# Feature: astro-site — del prototipo a matuserafini.com

Migrar el prototipo `design/home/04-rincon-abierto.html` a un sitio Astro desplegable en Vercel y corregir los hallazgos de la auditoría (puntos 1-19).
Rama: `feat/astro-site`. Decisiones del usuario en L2. Push, dominio y producción quedan en manos del usuario.

## Specs

- **S1 Repo:** el repo es público, así que `img/` e `Info-vieja/` se ignoran y nunca entran al historial. README en UTF-8.
- **S2 Stack:** Astro + `@astrojs/vercel`, con páginas estáticas y un único endpoint server. `three` desde npm en lugar del vendor. Fuentes self-hosted, sin Google Fonts.
- **S3 Idiomas:** rutas estáticas `/` (ES) y `/en/` (EN) con `hreflang`. El selector ES/EN navega entre ellas.
- **S4 Contenido:** todo el contenido del prototipo, más el rol en Modular Hub. Mensaje del usuario: "en tu rol como en modular hub, yo soy el desarrollador principal ... no tengo nada y le hice para mi mismo, así que ponle algo que se te ocurra".
- **S5 Accesibilidad y header:**
  - Los links repetidos ("Ver código" / "Ver sitio") nombran el proyecto.
  - Aviso de pestaña nueva.
  - El foco se mueve al saltar de sección.
  - El brand no se parte entre 520 y 600 px.
  - En pantallas bajas la escena no pisa el nav.
  - Se quitan las meta de plantilla.
- **S6 Escena:** Three.js plano en TS (sin R3F).
  - Carga diferida con fallback SVG.
  - Render pausado fuera de vista, con la pestaña oculta y cuando no hay movimiento.
  - En mobile: DPR ≤ 1.5, sombra 1024, sin antialias.
  - Raycast como máximo una vez por frame.
  - Manejo de `webglcontextlost` y `webglcontextrestored`.
  - Escucha cambios en vivo de `prefers-reduced-motion`.
  - `outputColorSpace`.
  - Interacciones también por teclado vía HUD.
  - Sin `window.__rincon` ni comentarios de dev.
  - El termo conserva el vapor del mate (brief: "mate/termo (vapor + inclinación)").
- **S7 Contacto:** `POST /api/contact` con Resend.
  - Validación Zod en servidor y `maxlength`.
  - Honeypot y rate-limit en memoria.
  - `RESEND_API_KEY` solo en variables de entorno.
  - Estados reales de envío, éxito y error.
  - Formato de variables para el usuario: "dame un formato con el cual querés que yo las rellene y avísame cuando querés que estén cargados".
- **S8 SEO:**
  - Title y description por idioma.
  - `canonical`, `hreflang`, `og:*`, `twitter:*`.
  - Imagen OG 1200×630.
  - JSON-LD Person, `robots.txt`, sitemap.
  - Favicon SVG + PNG + `apple-touch-icon`.
- **S9 Capturas:** "Y las capturas de Modular Hub Hazlas vos" (también Cumpa), tomadas de producción.
- **S10 Verificación:**
  - Tests del endpoint.
  - Playwright: ES/EN, formulario, reduced-motion, fallback sin WebGL, mobile.
  - Linters del proyecto.
  - Build OK.
- **S11 CV:** "crees un botón en algún un lado para que si un reclutador entra en mi portafolio, puede descargar automáticamente mi CV. Si el reclutador entra en inglés, en la pantalla que está en inglés, que descargue el que está en inglés. Si entra el que está en español, que descargue el que está en español." The CVs live in `CVs/` and must not reach GitHub ("no quiero que los publiques en github así que agregalos al gitignore"), so they are served from a private Vercel Blob store (`cv/es.pdf`, `cv/en.pdf`).
- **S12 Fecha UTN:** "pone que voy a rendirlo en marzo del 2027, no en marzo así solo".

## Tasks

- T1 · S1 · inline · higiene del repo · e142c12 ✅
- T2 · S2 S3 S4 S5 · inline · scaffold Astro, contenido e i18n · 82a760c ✅
- T3 · S6 · writer · port de la escena · 7402c8e ✅
- T4 · S7 · writer · endpoint de contacto + formulario + tests · 8ee76f0, fa1e440 ✅ (revisión nativa aprobada, review-ffeb87422b929c90)
- T5 · S8 · inline · SEO · 2fe29f9 ✅
- T6 · S9 · inline · capturas · 2fe29f9 (Cumpa) ⏳ Modular Hub: producción solo muestra el login; espera captura del usuario
- T7 · S10 · worker · verificación · bc10474 ✅ (Vitest 20/20, Playwright 12/12, astro check 0)
- T8 · S11 · worker · botón de descarga del CV + endpoint · 0477b6d ✅ (revisión nativa aprobada review-574833850448cf0c; prod 200)
- T9 · S12 · inline · "marzo de 2027" / "March 2027" · 0477b6d ✅

## Log

- **L1** (pedido original): "revisa esta aplicación que estuve desarrollando que es para desplegar como mi portafolio en Vercell quiero que la audites, revises, que opinas de como está diseñado y todo eso pasarle filtros de todo para saber si tiene alguna debilidad o lo que sea revísala completa, por favor"
- **L2:** "prepara un plan de implementacion para solucionar todo lo que planteaste". Decisiones:
  - Rutas separadas `/` y `/en/`.
  - Three.js plano en TS.
  - Honeypot + límite en memoria.
  - Repo público: ignorar `img/` e `Info-vieja/`.
- **L3:** "darle arranca en tu rol como en modular hub, yo soy el desarrollador principal, la verdad que no tengo ni idea de como ponerlo, el desarrollador principal, la verdad que no tengo nada y le hice para mi mismo, así que ponle algo que se te ocurra, la verdad que no se como ponerlo y bueno eso, y generame las API key en Vercell y yo ya las completo con las cosas de Resend también dame un formato con el cual querés que yo las rellene y avísame cuando querés que estén cargados Y las capturas de Modular Hub Hazlas vos Y me fijo yo de buscar alguna captura más Y también igual le tengo que implementar un par de cosas más Todavía no está lista, lista del todo Que sería como una página de inicio Para que la gente no salte directamente al login sino como que entiendo un poco el proyecto y demás, pero eso lo voy a hacer por otro lado. Primero quiero terminar de armar mejor el portafolio y después ir haciendo las últimas terminaciones."
- **L4:** El CLI de Vercel no está instalado ni logueado, así que no se pueden crear variables en Vercel desde acá. Se entrega `.env.example` con el formato y las instrucciones.
- **L5:** `.env.example` bloqueado por la política de seguridad; el formato de variables quedó en README.
- **L6:** `pnpm build` local falla en Windows con EPERM al crear symlinks (adaptador de Vercel). En Vercel (Linux) no aplica. Solución local: activar el Modo desarrollador de Windows.
- **L7:** Hallazgos no bloqueantes de la revisión (seguimiento): no hay timeout en Resend ni en el fetch del cliente; el bucket compartido `unknown` si no hay clientAddress; Playwright fijado a Edge.
- **L8:** "Te comento, acabo de cargarte acá una nueva carpeta que se llama CVs ... no quiero que los publiques en github así que agregalos al gitignore." / "en marzo del 2027 también". Decisión técnica: un store privado de Vercel Blob (`matuserafini-cvs`), porque los archivos ignorados no llegan a los deploys desde Git.
