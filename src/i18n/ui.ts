export type Lang = 'es' | 'en';

export const LANGS: Lang[] = ['es', 'en'];

export const pathFor = (lang: Lang): string => (lang === 'es' ? '/' : '/en/');

type Fact = { dt: string; dd: string };
type Link = { href: string; label: string };
type Project = {
  id: string;
  name: string;
  badge?: string;
  lead: string;
  facts: Fact[];
  links: Link[];
  shot: { alt: string };
};

export interface Dict {
  htmlLang: string;
  locale: string;
  title: string;
  description: string;
  skip: string;
  brandLabel: string;
  navLabel: string;
  nav: { projects: string; about: string; contact: string };
  langLabel: string;
  newTab: string;
  sceneLabel: string;
  hero: { role: string; vp: string; ctaProjects: string; ctaContact: string; ctaCv: string };
  projects: { title: string; items: Project[] };
  about: { title: string; intro: string; body: string; stack: { color: string; name: string; items: string }[] };
  background: { title: string; items: { title: string; org: string; text: string }[] };
  contact: {
    title: string;
    lead: string;
    phoneLabel: string;
    formLabel: string;
    name: string;
    email: string;
    message: string;
    send: string;
  };
  hud: { label: string; desk: string; laptop: string; mate: string; cat: string; hi: string; tip: string };
  footer: { sig: string };
}

const es: Dict = {
  htmlLang: 'es',
  locale: 'es_AR',
  title: 'Mateo Serafini, Product Engineer',
  description:
    'Portafolio de Mateo Serafini, Product Engineer en Córdoba, Argentina. Proyectos full-stack en producción, arquitectura web y flujos de trabajo con IA.',
  skip: 'Saltar al contenido',
  brandLabel: 'Mateo Serafini, inicio',
  navLabel: 'Principal',
  nav: { projects: 'Proyectos', about: 'Sobre mí', contact: 'Contacto' },
  langLabel: 'Idioma',
  newTab: '(se abre en una pestaña nueva)',
  sceneLabel:
    'Escena voxel del rincón de Mateo: Mateo con buzo verde bosque, su gato gris, mate imperial, termo Stanley con stickers y notebook con código',
  hero: {
    role: 'Product Engineer',
    vp: 'Diseño, construyo y llevo a producción aplicaciones web completas, combinando ingeniería de software, criterio de producto y flujos de trabajo con IA.',
    ctaProjects: 'Ver proyectos',
    ctaContact: 'Contactame',
    ctaCv: 'Descargar CV',
  },
  projects: {
    title: 'Proyectos',
    items: [
      {
        id: 'modular-hub',
        name: 'Modular Hub',
        badge: 'Destacado',
        lead: 'App web multiusuario (PWA) para el día a día: gastos con dólar e impuestos de tarjeta, hábitos, recordatorios con fecha o rutinas, y calculadoras para dividir cuentas o decidir cómo pagar. Tiene una cuenta demo para recorrerla sin registrarse.',
        facts: [
          { dt: 'Rol', dd: 'Desarrollador principal. Lo diseñé, lo construí y lo mantengo de punta a punta, porque lo necesitaba para ordenar mis propios gastos y hábitos.' },
          { dt: 'Arquitectura', dd: 'Monorepo pnpm con <code>@hub/shared</code> para esquemas Zod y aritmética compartida.' },
          { dt: 'Stack', dd: 'React 19, TypeScript, Tailwind 4 y Vite en el frontend; Express 5, PostgreSQL y Drizzle en el backend.' },
          { dt: 'Notificaciones', dd: 'Web Push por dispositivo con claves VAPID: recordatorios a su hora, aviso si no cargaste gastos y hábitos pendientes, con horario silencioso. Upstash QStash dispara los envíos cada 5 minutos.' },
          { dt: 'Acceso', dd: 'JWT (access en memoria y refresh en cookie httpOnly), Google OAuth, verificación por email con Resend y cuenta demo que se borra a las 24 horas.' },
          { dt: 'Calidad y deploy', dd: 'Vitest, Supertest y Playwright; CI en GitHub Actions; desplegado en Vercel.' },
        ],
        links: [
          { href: 'https://modular-hub.matuserafini.com', label: 'Ver app en vivo' },
          { href: 'https://github.com/Mateoserafini/utilities-modular-hub', label: 'Ver código' },
        ],
        shot: { alt: 'Captura de Modular Hub en producción' },
      },
      {
        id: 'cumpa',
        name: 'Cumpa',
        lead: 'Plataforma de adopción, tránsito y seguimiento fotográfico post-adopción durante 6 meses. La armamos con Gonzalo Vega como Trabajo Final Integrador de la UTN.',
        facts: [
          { dt: 'Rol', dd: 'Rol principal en frontend e integración.' },
          { dt: 'Incluye', dd: 'Validación de cuentas institucionales, notificaciones y cron jobs.' },
          { dt: 'Datos', dd: 'Prisma y PostgreSQL en Neon.' },
          { dt: 'Calidad y docs', dd: 'Documentación técnica y 340 tests automatizados en 30 archivos.' },
        ],
        links: [
          { href: 'https://cumpa.vercel.app/', label: 'Ver sitio' },
          { href: 'https://github.com/Mateoserafini/cumpa', label: 'Ver código' },
          { href: 'https://youtu.be/pB1uiBZF01Y', label: 'Ver video demo' },
        ],
        shot: { alt: 'Captura de Cumpa en producción' },
      },
      {
        id: 'kit-korean-translation',
        name: 'Kit Korean Translation',
        lead: 'App de escritorio para traducir novelas web coreanas al español. Arma con la API de Gemini un glosario por lote de 25 capítulos (personajes, habilidades, lugares y términos), lo reviso en un bucle rápido y después traduce cada capítulo respetando esos nombres.',
        facts: [
          { dt: 'Rol', dd: 'Desarrollador principal. La hice para mí, para seguir las novelas que leo sin perder la consistencia de los nombres entre capítulos.' },
          { dt: 'IA aplicada', dd: 'Extracción de entidades con Gemini, detección de duplicados entre variantes de hangul y glosarios congelados por lote: el lote 3 nunca muestra lo que pasa en el capítulo 900.' },
          { dt: 'Stack', dd: 'Electron, React 19, TypeScript, Tailwind 4 y Vite (electron-vite); Zod para los esquemas y la API key guardada con safeStorage.' },
          { dt: 'Calidad', dd: 'Lógica pura separada de Electron y testeada con Vitest; CI en GitHub Actions.' },
        ],
        links: [{ href: 'https://github.com/Mateoserafini/kit-korean-translation', label: 'Ver código' }],
        shot: { alt: 'Captura de Kit Korean Translation: bucle de revisión de entidades de un lote' },
      },
    ],
  },
  about: {
    title: 'Sobre mí',
    intro:
      'Soy Mateo, de Córdoba, Argentina. Me gusta agarrar una idea desde cero y llevarla hasta producción: pensar el producto, modelar la base de datos, armar la API y pulir la interfaz.',
    body: 'Ya terminé de cursar la carrera de Técnico Superior en Programación en la UTN y en marzo de 2027 rindo el examen final. Hoy trabajo con flujos de desarrollo asistidos por IA y casi siempre con el mate cerca de la compu.',
    stack: [
      { color: 'var(--orange)', name: 'Frontend', items: 'TypeScript, React 19, Vite, Tailwind CSS, Astro, Zustand, TanStack Query.' },
      { color: 'var(--amber)', name: 'Backend y datos', items: 'Node.js, Express 5, Python, FastAPI, PostgreSQL (Neon, Docker), Drizzle, Prisma, Zod, SQL.' },
      { color: 'var(--pink)', name: 'Auth, integraciones e IA', items: 'JWT (access + refresh httpOnly), Google OAuth, Gemini API, Resend, Cloudinary.' },
      { color: 'var(--teal)', name: 'Calidad y deploy', items: 'Vitest, Supertest, Testing Library, Playwright, GitHub Actions, pnpm workspaces, Vercel, Docker, Git/GitHub.' },
      { color: 'var(--blue)', name: 'Idiomas', items: 'Español (nativo), inglés (intermedio).' },
    ],
  },
  background: {
    title: 'Trayectoria',
    items: [
      { title: 'Técnico Superior en Programación', org: 'UTN, Córdoba', text: 'Cursada finalizada. En instancia de examen final, que rindo en marzo de 2027.' },
      {
        title: 'Técnico en Programación',
        org: 'Instituto Técnico La Falda (2016 a 2022)',
        text: 'En 2022 trabajé dos meses como profesor ayudante de cátedra en Programación 1 y 2, Base de Datos 1 e Informática Aplicada.',
      },
    ],
  },
  contact: {
    title: 'Contacto',
    lead: 'Si estás armando un producto o buscás sumar a alguien a tu equipo, escribime por acá o por cualquiera de estos canales.',
    phoneLabel: 'WhatsApp o teléfono: +54 9 351 5497398',
    formLabel: 'Formulario de contacto',
    name: 'Nombre',
    email: 'Email',
    message: 'Mensaje',
    send: 'Enviar mensaje',
  },
  hud: {
    label: 'Recorrido por el escritorio',
    desk: 'Escritorio',
    laptop: 'Notebook',
    mate: 'Mate',
    cat: 'Gato',
    hi: 'Saludo',
    tip: 'Hacé clic en Mateo, el gato o el mate',
  },
  footer: { sig: 'Hecho con mate y código por Mateo Serafini' },
};

const en: Dict = {
  htmlLang: 'en',
  locale: 'en_US',
  title: 'Mateo Serafini, Product Engineer',
  description:
    'Portfolio of Mateo Serafini, Product Engineer in Córdoba, Argentina. Full-stack projects in production, web architecture and AI-assisted workflows.',
  skip: 'Skip to content',
  brandLabel: 'Mateo Serafini, home',
  navLabel: 'Main',
  nav: { projects: 'Projects', about: 'About', contact: 'Contact' },
  langLabel: 'Language',
  newTab: '(opens in a new tab)',
  sceneLabel:
    "Voxel scene of Mateo's corner: Mateo in a forest-green hoodie, his grey tabby cat, imperial mate, Stanley thermos with stickers and laptop with code",
  hero: {
    role: 'Product Engineer',
    vp: 'I design, build, and ship full-stack web applications end to end, combining software engineering, product thinking, and AI-assisted workflows.',
    ctaProjects: 'View projects',
    ctaContact: 'Get in touch',
    ctaCv: 'Download CV',
  },
  projects: {
    title: 'Projects',
    items: [
      {
        id: 'modular-hub',
        name: 'Modular Hub',
        badge: 'Featured',
        lead: 'Multi-user PWA for everyday life: expenses with the USD rate and card taxes, habits, dated or recurring reminders, and calculators for splitting bills or choosing how to pay. A demo account lets you try it without signing up.',
        facts: [
          { dt: 'Role', dd: 'Lead developer. I designed, built, and maintain it end to end because I needed it to keep my own expenses and habits in order.' },
          { dt: 'Architecture', dd: 'pnpm monorepo with <code>@hub/shared</code> for shared Zod schemas and arithmetic.' },
          { dt: 'Stack', dd: 'React 19, TypeScript, Tailwind 4 and Vite on the frontend; Express 5, PostgreSQL and Drizzle on the backend.' },
          { dt: 'Notifications', dd: 'Per-device Web Push with VAPID keys: reminders on time, a nudge when no expenses were logged, and pending habits, with quiet hours. Upstash QStash triggers the sends every 5 minutes.' },
          { dt: 'Auth', dd: 'JWT (in-memory access token and httpOnly refresh cookie), Google OAuth, email verification via Resend, and a demo account deleted after 24 hours.' },
          { dt: 'Quality and deploy', dd: 'Vitest, Supertest and Playwright; GitHub Actions CI; hosted on Vercel.' },
        ],
        links: [
          { href: 'https://modular-hub.matuserafini.com', label: 'Live app' },
          { href: 'https://github.com/Mateoserafini/utilities-modular-hub', label: 'Source code' },
        ],
        shot: { alt: 'Screenshot of Modular Hub in production' },
      },
      {
        id: 'cumpa',
        name: 'Cumpa',
        lead: 'Platform for pet adoption, foster care and 6-month post-adoption photo follow-up. Built with Gonzalo Vega as our UTN final degree project.',
        facts: [
          { dt: 'Role', dd: 'Lead on frontend and backend integration.' },
          { dt: 'Includes', dd: 'Institutional account verification, notifications and scheduled cron jobs.' },
          { dt: 'Data', dd: 'Prisma with PostgreSQL on Neon.' },
          { dt: 'Testing and docs', dd: 'Technical documentation and 340 automated tests across 30 files.' },
        ],
        links: [
          { href: 'https://cumpa.vercel.app/', label: 'Visit site' },
          { href: 'https://github.com/Mateoserafini/cumpa', label: 'Source code' },
          { href: 'https://youtu.be/pB1uiBZF01Y', label: 'Video demo' },
        ],
        shot: { alt: 'Screenshot of Cumpa in production' },
      },
      {
        id: 'kit-korean-translation',
        name: 'Kit Korean Translation',
        lead: 'Desktop app for translating Korean web novels into Spanish. It uses the Gemini API to build a glossary for each batch of 25 chapters (characters, skills, places and terms), I review it in a fast loop, and then it translates each chapter keeping those names.',
        facts: [
          { dt: 'Role', dd: 'Lead developer. I built it for myself, to follow the novels I read without losing name consistency across chapters.' },
          { dt: 'Applied AI', dd: 'Entity extraction with Gemini, duplicate detection across hangul variants, and glossaries frozen per batch: batch 3 never shows what happens in chapter 900.' },
          { dt: 'Stack', dd: 'Electron, React 19, TypeScript, Tailwind 4 and Vite (electron-vite); Zod for schemas and the API key stored with safeStorage.' },
          { dt: 'Quality', dd: 'Pure logic kept apart from Electron and tested with Vitest; GitHub Actions CI.' },
        ],
        links: [{ href: 'https://github.com/Mateoserafini/kit-korean-translation', label: 'Source code' }],
        shot: { alt: 'Screenshot of Kit Korean Translation: entity review loop for a batch' },
      },
    ],
  },
  about: {
    title: 'About me',
    intro:
      'I am Mateo, from Córdoba, Argentina. I enjoy taking a product from an early idea to production: shaping the UX, modeling the database, writing the API and polishing the frontend.',
    body: 'I finished all coursework for the Higher Technician degree in Programming at UTN and take my final exam in March 2027. I work daily with AI-assisted development workflows, usually with a mate right next to my laptop.',
    stack: [
      { color: 'var(--orange)', name: 'Frontend', items: 'TypeScript, React 19, Vite, Tailwind CSS, Astro, Zustand, TanStack Query.' },
      { color: 'var(--amber)', name: 'Backend and data', items: 'Node.js, Express 5, Python, FastAPI, PostgreSQL (Neon, Docker), Drizzle, Prisma, Zod, SQL.' },
      { color: 'var(--pink)', name: 'Auth, APIs and AI', items: 'JWT (access + httpOnly refresh), Google OAuth, Gemini API, Resend, Cloudinary.' },
      { color: 'var(--teal)', name: 'Quality and deploy', items: 'Vitest, Supertest, Testing Library, Playwright, GitHub Actions, pnpm workspaces, Vercel, Docker, Git/GitHub.' },
      { color: 'var(--blue)', name: 'Languages', items: 'Spanish (native), English (intermediate).' },
    ],
  },
  background: {
    title: 'Background',
    items: [
      { title: 'Higher Technician in Programming', org: 'UTN, Córdoba', text: 'Coursework completed; final exam scheduled for March 2027.' },
      {
        title: 'Technician in Programming',
        org: 'Instituto Técnico La Falda (2016 to 2022)',
        text: 'Worked for two months in 2022 as a teaching assistant for Programming 1 and 2, Databases 1, and Applied Computing.',
      },
    ],
  },
  contact: {
    title: 'Contact',
    lead: 'If you are building a product or looking to add someone to your team, send me a note here or write directly.',
    phoneLabel: 'WhatsApp or phone: +54 9 351 5497398',
    formLabel: 'Contact form',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    send: 'Send message',
  },
  hud: {
    label: 'Desk tour',
    desk: 'Desk',
    laptop: 'Notebook',
    mate: 'Mate',
    cat: 'Cat',
    hi: 'Say hi',
    tip: 'Click Mateo, the cat, or the mate',
  },
  footer: { sig: 'Made with mate and code by Mateo Serafini' },
};

export const dict: Record<Lang, Dict> = { es, en };
