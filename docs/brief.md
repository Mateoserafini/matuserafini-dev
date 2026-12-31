# Brief del portafolio — Mateo Serafini (`matuserafini.com`)

> Especificación vigente del proyecto. Reemplaza a `Info-vieja/Brief Portafolio Nuevo - Mateo Serafini.md`
> (se conserva solo como historial; su sección 3D quedó obsoleta).

---

## 1. Objetivo

- **Dominio:** `matuserafini.com` (hosteado en Vercel).
- **Objetivo híbrido:**
  1. Conseguir oportunidades laborales en empresas IT.
  2. Atraer clientes web / freelance como vidriera de marca personal.
- **Diferencial buscado:** un portafolio con personalidad propia, distinto al típico portafolio tech oscuro con foto.
- **Fecha de publicación:** sin fecha objetivo.

## 2. Posicionamiento

- **Rol:** Full-Stack Developer | Product Engineer.
- **Propuesta de valor:**
  - **ES:** *"Diseño, construyo y llevo a producción aplicaciones web completas — combinando ingeniería de software, criterio de producto y flujos de trabajo con IA."*
  - **EN:** *"I design, build, and ship full-stack web applications end to end — combining software engineering, product thinking, and AI-assisted workflows."*
- **Fuera del sitio:** hobbies, Olimpiadas INET y CoderZ, edad, listas genéricas de soft skills, Office/Canva/Photoshop, Bootstrap.

## 3. Datos personales

- **Nombre:** Mateo Serafini (Mateo Joaquín Serafini) — Córdoba, Argentina.
- **Email:** matuserafini@gmail.com
- **Teléfono / WhatsApp:** +54 9 351 5497398 *(incluido en Contacto con link directo a WhatsApp `wa.me/5493515497398`)*
- **GitHub:** [github.com/Mateoserafini](https://github.com/Mateoserafini)
- **LinkedIn:** [linkedin.com/in/mateo-serafini](https://www.linkedin.com/in/mateo-serafini/)

## 4. Formación y experiencia

- **Tecnicatura Universitaria en Programación — UTN (Córdoba).** Cursada finalizada; examen final en **marzo de 2027**.
  Mostrar como *"Cursada finalizada / En instancia de examen final"* y actualizar a *"Egresado"* al rendir.
- **Técnico en Programación** — Instituto Técnico La Falda (2016–2022).
- *(Opcional / secundario: Desarrollo Full Stack — CoderHouse, 2023–2024.)*
- **Profesor Ayudante de Cátedra — Instituto Técnico La Falda (2022):** Programación 1 y 2, Base de Datos 1 e
  Informática Aplicada (2 meses). Resumir en 1–2 líneas (comunicación técnica, trabajo en equipo).

## 5. Stack técnico (de repositorios reales)

- **Frontend:** TypeScript, React 19, Vite, Tailwind CSS, Astro, Zustand, TanStack Query.
- **Backend & datos:** Node.js, Express 5, Python, FastAPI, PostgreSQL (Neon / Docker), Drizzle, Prisma, Zod, SQL.
- **Auth e integraciones:** JWT (access + refresh httpOnly), Google OAuth, Upstash QStash (Web Push), Resend, Cloudinary.
- **Calidad & deploy:** Vitest, Supertest, Testing Library, Playwright, GitHub Actions, pnpm workspaces, Vercel, Docker, Git/GitHub.
- **Idiomas:** español (nativo), inglés (A2, B1 en curso).

## 6. Proyectos a mostrar

1. **Modular Hub** *(proyecto estrella)* — [modular-hub.matuserafini.com](https://modular-hub.matuserafini.com) ·
   [repo](https://github.com/Mateoserafini/utilities-modular-hub)
   - PWA multi-usuario: gestor de gastos (dólar + impuestos de tarjeta), habit tracker, recordatorios con calendario, grupos de gastos compartidos,
     notificaciones push y calculadoras (dividir gastos, cómo pagar).
   - Monorepo pnpm con `@hub/shared` (Zod + aritmética), React 19 + TS + Tailwind 4 + Vite, Express 5 + PostgreSQL + Drizzle,
     JWT + Google OAuth + verificación por email (Resend), Vitest/Supertest/Playwright, CI en GitHub Actions, deploy en Vercel.
2. **Gestora de Alumnos** — [gestora-alumnos.matuserafini.com](https://gestora-alumnos.matuserafini.com) ·
   [repo](https://github.com/Mateoserafini/gestor-alumnos)
   - PWA para que profesoras de secundario lleven cursos, alumnos y notas por núcleo. Hecha para una profesora que trabaja en varios colegios.
   - Reemplaza a Kit Korean Translation, que se sacó del sitio el 2026-12-27.
3. **Cumpa** *(TFI UTN, en equipo con Gonzalo Vega)* — [cumpa.vercel.app](https://cumpa.vercel.app/) ·
   [repo](https://github.com/Mateoserafini/cumpa) · [demo](https://youtu.be/pB1uiBZF01Y)
   - Adopción, tránsito y seguimiento fotográfico post-adopción (6 meses).
   - Rol principal en frontend e integración; validación de cuentas institucionales, notificaciones, cron jobs,
     Prisma + PostgreSQL (Neon), documentación técnica y 340 tests (30 archivos).

**Capturas:** se toman directamente de los sitios en producción.

## 7. Identidad de marca

- **Modo claro obligatorio.** Fondos claros cálidos (hueso / crema), tipografía carbón, acento verde yerba / verde bosque.
- **Concepto:** *Mateo + mate + código* (nombre, hábito real, Córdoba).
- **Isotipo:** SVG minimalista y monocromático (legible a 16–24 px) que combine un mate con un guiño de programación.
- **Firma de footer** para todos los sitios que desarrolle, linkeando a `matuserafini.com`:
  - Cercana: `[mate] Hecho con mate y código por Mateo Serafini`
  - Formal: `[mate] Desarrollado por Mateo Serafini`

## 8. Dirección visual: diorama voxel

### Decisión
El hero y la identidad visual son un **diorama 3D en estilo voxel (cubitos)** de "el rincón de Mateo": escritorio
con mate, termo, notebook, el gato y, más adelante, el avatar de Mateo. La escena reacciona al scroll y al mouse.

- **Estilo:** voxel con leve variación de color por cubo, sombreado suave, colores planos. Referencia: personaje voxel
  de buzo verde (captura compartida en la conversación del 2026-12-13).
- **Validado con prototipo:** se comparó facetado vs voxel con la misma escena (mate + termo) y se eligió voxel.

### Cómo se construye
- Los modelos se generan **en código** (Three.js / React Three Fiber) a partir de formas o grillas de color, sin
  depender de herramientas pagas ni de generadores de IA.
- Alternativa para editar a mano: **MagicaVoxel** (gratis) exportando a un formato que la escena cargue.
- Técnica del prototipo: un `InstancedMesh` por modelo, cubos de ~0,045–0,05 unidades y variación de luminosidad por
  cubo con un hash determinista.

### Elementos de la escena
1. **Props:**
   - Mate imperial negro de cuero con virola plateada, yerba y bombilla.
   - Termo Stanley gris con pico cebador, base de acero, manija y stickers de colores.
   - Notebook.
   - Escritorio de madera.
2. **Gato:** gris atigrado en cabeza, lomo y cola; pecho, panza y patas blancas; mancha blanca triangular en el hocico;
   ojos verde-amarillentos; nariz rosada; corte en la punta de la oreja izquierda. Animaciones posibles: respirar,
   mover cola y orejas, sentarse, reaccionar al clic.
3. **Avatar de Mateo:** mullet (flequillo, laterales rebajados, largo atrás), cejas marcadas, bigote sutil, arito
   plateado, buzo verde bosque, jean gris oscuro, zapatillas crema.

### Referencias
- `img/yo/` (8), `img/mi gato/` (7), `img/mate/` (4), `img/termo/` (3): fotos reales de referencia.

### Descartado (no repetir)
- Generadores Image-to-3D (TRELLIS, Tripo, Meshy) a partir de fotos: caras y pelos deformados; Tripo y Meshy cobran la exportación.
- Estilo facetado caricaturesco: los personajes requieren IA paga o un artista.
- Chibi y fotorrealismo.

## 9. Stack del sitio

- **Framework:** Astro con islas de React para las partes interactivas (diorama con Three.js / React Three Fiber).
- **Idiomas:** ES por defecto + EN con selector. Textos escritos por nosotros; la versión en inglés la revisa una traductora.
- **Formulario de contacto:** endpoint server en Vercel que envía con Resend.
- **Hosting:** Vercel con el dominio `matuserafini.com`.

## 10. Secciones

1. **Navbar:** isotipo + `Proyectos`, `Sobre mí`, `Contacto` + selector `ES / EN`.
2. **Hero:** diorama voxel + nombre + Full-Stack Developer | Product Engineer + propuesta de valor + CTAs (`Ver proyectos`, `Contactame`, GitHub, LinkedIn).
3. **Proyectos:** Modular Hub y Cumpa (capturas reales, problema, rol, stack, demo y repo).
4. **Sobre mí & stack:** presentación breve y humana + stack agrupado (sin barras de porcentaje).
5. **Trayectoria:** UTN y Técnico La Falda (incluye ayudantía).
6. **Contacto + footer:** formulario + links directos + firma del mate.

## 11. Fases propuestas

1. **Sitio publicable:** estructura, contenido ES/EN, proyectos, formulario y diorama con props (escritorio, mate, termo, notebook).
2. **Gato voxel** con animaciones.
3. **Avatar voxel de Mateo.**

## 12. Pendiente de definir

- Paleta exacta y tipografías (en el sitio real: fuente propia self-hosted).
- Diseño del isotipo (redondeado, estilo mate imperial negro + virola plateada + bombilla gris + código; finalistas en `design/home/isotipo-opciones.html`: Llaves `{ }`, Prompt `>_`, Vapor `</>` y sus combos).
- Qué hace el diorama en cada sección al scrollear.
- Rol de Mateo en Modular Hub (una línea) y capturas reales de Modular Hub y Cumpa.

## 13. Estado y feedback (2026-12-13)

- Propuestas en `design/home/` (canvas Gentle Design): 01 Escritorio en vivo, 02 Vitrina, 03 Cuaderno pixel.
  La escena voxel (mate, termo, notebook, gato, escritorio) funciona y gustó el estilo.
- **Feedback de Mateo:** no quiere el diorama "encerrado" en un recuadro o en una columna aparte. Quiere que la
  escena esté **integrada a toda la pantalla** y que **vaya haciendo cosas mientras se scrollea**, sin quedar
  separada del contenido. Ninguna de las 3 propuestas lo logra todavía.
- **Próximo paso (en marcha — `04-rincon-abierto.html`):** nueva dirección de diseño con la escena a pantalla completa detrás del contenido (canvas fijo, fondo transparente, sombra proyectada directo sobre el crema), avatar voxel de Mateo incluido y recorrido continuo guiado por el scroll:
  - **Inicio:** texto a la izquierda y rincón completo (Mateo, escritorio abierto, notebook, mate, termo, gato) a la derecha.
  - **Proyectos:** cámara hacia la notebook y Mateo codeando a la izquierda, contenido a la derecha.
  - **Sobre mí & stack:** cámara hacia mate + termo cebando + Mateo a la derecha, contenido a la izquierda.
  - **Trayectoria:** cámara sobre el gato y Mateo a la izquierda, contenido a la derecha.
  - **Contacto:** plano amplio cálido con Mateo saludando a la derecha y formulario a la izquierda.
  - Interacciones directas al clic sobre Mateo (saludo), gato (saltito + cola) y mate/termo (vapor + inclinación).
  - En mobile, cada sección tiene su ventana de escena sin recuadro, con su propio encuadre, y se puede tocar a Mateo, al gato y al mate; en `prefers-reduced-motion`, pose estática limpia sin vuelo continuo.
- Impeccable instalado en `.pi/skills/impeccable` (telemetría apagada) y registrado también para Antigravity mediante `.agents/skills.json`, `AGENTS.md` y `PRODUCT.md`.
- three.js vendorizado como build clásico r159 (`design/home/vendor/`): el canvas aísla los artboards y bloquea
  los imports de módulos ES.
- Siguiente hito tras validar `04-rincon-abierto.html`: migrar la dirección aprobada al proyecto real en Astro + React + Three.js + endpoint Resend para Vercel.
