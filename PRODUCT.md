# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro con islas de React para interactividad (diorama 3D con Three.js / React Three Fiber), endpoint server en Vercel con Resend para el formulario de contacto, desplegado en Vercel (`matuserafini.com`). Prototipos de diseño actuales en HTML autónomo bajo `design/home/` usando Three.js r159 vendorizado.

## Users

1. **Recruiters y líderes técnicos de empresas IT:** evalúan en pocos minutos criterio de producto, profundidad técnica full-stack, calidad de código/testing y capacidad de llevar productos a producción.
2. **Potenciales clientes web / freelance:** buscan un desarrollador confiable, claro y con personalidad propia para diseñar y construir productos web completos.

## Product Purpose

Sitio portafolio bilingüe (ES por defecto / EN con selector) de Mateo Serafini (`matuserafini.com`) con objetivo híbrido: conseguir oportunidades laborales en empresas IT y atraer clientes freelance como vidriera de marca personal.

## Positioning

**Full-Stack Developer | Product Engineer** (Córdoba, Argentina) que diseña, construye y lleva a producción aplicaciones web completas de punta a punta — combinando ingeniería de software, criterio de producto y flujos de trabajo con IA — presentado mediante una escena 3D voxel propia y genuina en lugar de un portafolio tech oscuro con foto estática.

## Operating Context

- Visitantes en escritorio (reclutadores, tech leads, clientes revisando desde oficina/navegador diurno) y mobile (enlaces desde LinkedIn, CV o WhatsApp).
- Proyectos reales en producción verificables por enlace (`modular-hub.matuserafini.com`, `cumpa.vercel.app`, `gestora-alumnos.matuserafini.com`) y repositorios públicos en GitHub.

## Capabilities and Constraints

- **Idiomas:** ES por defecto + selector EN que traduce toda la interfaz y validaciones.
- **Secciones requeridas:** Navbar (isotipo + Proyectos, Sobre mí, Contacto + ES/EN), Hero (escena voxel + nombre + Full-Stack Developer | Product Engineer + propuesta de valor + CTAs + GitHub/LinkedIn), Proyectos (Modular Hub destacado + Gestora de Alumnos + Cumpa), Sobre mí & Stack agrupado (sin barras de porcentaje), Trayectoria (UTN Córdoba en instancia de examen final en marzo + Instituto Técnico La Falda con ayudantía 2022), Contacto (formulario validado para Resend + links directos) y Footer con firma del mate.
- **Exclusiones explícitas:** no incluir Kit Korean Translation (retirado el 2026-12-27), hobbies, Olimpiadas INET, CoderZ, edad, listas de soft skills, Office, Canva, Photoshop ni Bootstrap.
- **Restricciones 3D:** modelos construidos proceduralmente en código con Three.js (`InstancedMesh`) en estilo voxel; sin dependencias pagas ni generadores Image-to-3D. La escena no debe estar encerrada en un recuadro ni separada del contenido.
- **Pendientes por cerrar:** capturas reales de Modular Hub y Cumpa; rol en una línea para Modular Hub; fuentes self-hosted finales en Astro.

## Brand Commitments

- **Modo claro obligatorio:** fondos cálidos claros (hueso / crema), tipografía carbón, acento verde yerba / verde bosque.
- **Concepto:** *Mateo + mate + código*.
- **Isotipo:** mate minimalista monocromático con guiño de código (legible a 16–24 px).
- **Firma de footer:** `[mate] Hecho con mate y código por Mateo Serafini` (y versión formal para clientes externos).
- **Escena voxel:** el rincón de Mateo con su avatar voxel (mullet, cejas marcadas, bigote sutil, arito plateado, buzo verde bosque, jean gris oscuro, zapatillas crema), su gato gris atigrado con pecho blanco y muesca en la oreja izquierda, mate imperial negro con virola plateada y Sol de Mayo, termo Stanley gris con stickers, notebook y escritorio de madera.

## Evidence on Hand

- Brief maestro: `docs/brief.md`
- Fotos reales de referencia: `img/yo/` (8), `img/mi gato/` (7), `img/mate/` (4), `img/termo/` (3)
- Proyectos verificables:
  - Modular Hub: `https://modular-hub.matuserafini.com` · `https://github.com/Mateoserafini/utilities-modular-hub`
  - Cumpa: `https://cumpa.vercel.app/` · `https://github.com/Mateoserafini/cumpa` · `https://youtu.be/pB1uiBZF01Y`
- Ausencias que no deben fabricarse: testimonios de clientes, métricas inventadas de tráfico/usuarios, capturas falsas de proyectos.

## Product Principles

1. **Integración total entre escena y contenido:** el mundo voxel es el espacio donde vive la página, no un widget encerrado en una caja.
2. **Personalidad sin sacrificar claridad profesional:** calidez, mate y oficio voxel conviven con información técnica directa y escaneable para recruiters.
3. **Veracidad absoluta:** solo proyectos reales, stack respaldado por repositorios y estado académico honesto.
4. **Fluidez y accesibilidad:** experiencia impecable en escritorio y mobile, con soporte real para `prefers-reduced-motion` y fallback sin WebGL.

## Accessibility & Inclusion

- Contraste mínimo WCAG AA (≥4.5:1 en texto de cuerpo, ≥3:1 en texto grande y controles).
- Navegación completa por teclado, skip link, estados `aria-pressed` / `aria-invalid` / `role="status"` y soporte para `prefers-reduced-motion: reduce`.
