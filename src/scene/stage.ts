import * as THREE from 'three';
import { FLOOR_Y } from './voxels';
import { buildDesk, buildChair, buildMate, buildTermo, buildNotebook, buildCat } from './models';
import { buildMateo } from './mateo';

type V3 = [number, number, number];

interface Chapter {
  id: string;
  p: V3;
  t: V3;
  shift: number;
  W: number;
  H: number;
  termoTilt: number;
  lidAngle: number;
}

interface Pose {
  p: THREE.Vector3;
  t: THREE.Vector3;
  shift: number;
  W: number;
  H: number;
  termoTilt: number;
  lidAngle: number;
}

// Camera keyframes per chapter: position, target, horizontal shift and framing size.
const CHAPTERS: Chapter[] = [
  { id: 'hero', p: [0.68, 1.38, 4.85], t: [0.02, 0.16, -0.05], shift: 0.225, W: 3.25, H: 2.65, termoTilt: 0, lidAngle: -0.24 },
  { id: 'projects', p: [1.05, 1.05, 3.45], t: [-0.08, 0.36, -0.04], shift: -0.295, W: 2.55, H: 2.0, termoTilt: 0, lidAngle: -0.18 },
  { id: 'about', p: [-0.88, 1.04, 2.85], t: [-0.36, 0.42, 0.02], shift: 0.235, W: 1.95, H: 1.75, termoTilt: -0.18, lidAngle: -0.26 },
  { id: 'background', p: [1.75, 0.96, 3.05], t: [0.46, 0.32, 0.02], shift: -0.26, W: 2.15, H: 1.85, termoTilt: 0, lidAngle: -0.24 },
  { id: 'contact', p: [-0.48, 1.32, 4.55], t: [0.02, 0.22, -0.04], shift: 0.23, W: 3.15, H: 2.6, termoTilt: 0, lidAngle: -0.24 },
];

const MOBILE_HERO = { p: [0.45, 1.32, 5.15] as V3, t: [0, 0.14, -0.04] as V3, shift: 0, W: 3.2, H: 2.65 };

const DESKTOP_MIN = 960;
const INTERACTIVE = 'a,button,input,textarea,label,.scene-hud';
const STEAM_COUNT = 8;
const TORSO_Y = 24 * 0.028;
// Below this stage opacity (mobile, scrolled past the hero) nothing is worth rendering.
const FADED_OPACITY = 0.15;

// Section boundary position, as a fraction of the viewport height, where the camera
// leaves the current chapter and where it settles on the next one.
const TRAVEL_START = 0.7;
const TRAVEL_END = 0.25;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export interface SceneOptions {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  fallback: HTMLElement | null;
}

/** Builds the scene and starts the on-demand render loop. Throws if WebGL is unavailable. */
export function initScene({ stage, canvas, fallback }: SceneOptions): void {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarseQuery = window.matchMedia('(pointer: coarse)');
  const isLite = () => window.innerWidth < DESKTOP_MIN || coarseQuery.matches;

  const lite = isLite();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !lite,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);

  scene.add(new THREE.HemisphereLight(0xfff9ee, 0xcab89c, 1.24));
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.95);
  sun.position.set(2.8, 4.8, 4.2);
  sun.castShadow = true;
  const shadowSize = lite ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 15 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.018;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xeef5e8, 0.5);
  rim.position.set(-3.2, 2.2, -2.5);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.13 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  root.add(floor);

  const desk = buildDesk();
  const chair = buildChair();
  const mateo = buildMateo();
  const mate = buildMate();
  const termo = buildTermo();
  const notebook = buildNotebook();
  const cat = buildCat();
  root.add(desk, chair, mateo.root, mate, termo, notebook.group, cat.group);

  const steamGeo = new THREE.BoxGeometry(0.019, 0.019, 0.019);
  const steam: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let n = 0; n < STEAM_COUNT; n++) {
    const m = new THREE.Mesh(
      steamGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
    );
    root.add(m);
    steam.push(m);
  }

  const sections = CHAPTERS.map((c) => document.querySelector<HTMLElement>(`[data-chapter="${c.id}"]`));
  const navLinks = document.querySelectorAll<HTMLElement>('[data-nav]');
  const hudBtns = document.querySelectorAll<HTMLButtonElement>('[data-chapter-btn]');
  const hudEl = document.getElementById('scene-hud');
  const tipEl = document.getElementById('scene-tip');
  const footEl = document.querySelector('footer.foot');

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const first = CHAPTERS[0];
  const cur: Pose = { p: new THREE.Vector3(...first.p), t: new THREE.Vector3(...first.t), shift: first.shift, W: first.W, H: first.H, termoTilt: 0, lidAngle: -0.24 };
  const goal: Pose = { p: cur.p.clone(), t: cur.t.clone(), shift: cur.shift, W: cur.W, H: cur.H, termoTilt: 0, lidAngle: -0.24 };

  let w = 1;
  let h = 1;
  let ptx = 0;
  let pty = 0;
  let yaw = 0;
  let pitch = 0;
  let activeIndex = 0;
  let scrollProgress = 0;
  let wavePulse = 0;
  let catBounce = 0;
  let steamBoost = 0;
  let tipHidden = false;
  let stageFaded = false;
  let contextLost = false;
  let reduced = reducedQuery.matches;

  let raf = 0;
  let lastNow: number | null = null;
  let resizePending = true;

  // Pointer work is coalesced and handled once per frame.
  let pendingMove: { x: number; y: number; target: EventTarget | null } | null = null;
  let pendingDown: { x: number; y: number; target: EventTarget | null } | null = null;

  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickTargets: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (obj.userData.hitTag) pickTargets.push(obj);
  });

  function snapPose() {
    cur.p.copy(goal.p);
    cur.t.copy(goal.t);
    cur.shift = goal.shift;
    cur.W = goal.W;
    cur.H = goal.H;
    cur.termoTilt = goal.termoTilt;
    cur.lidAngle = goal.lidAngle;
  }

  function sampleScroll() {
    const vh = window.innerHeight || 900;

    if (window.innerWidth < DESKTOP_MIN) {
      const fade = Math.max(0.1, 1 - Math.max(0, window.scrollY - 40) / (vh * 0.55));
      stage.style.opacity = fade.toFixed(3);
      stageFaded = fade < FADED_OPACITY;
      goal.p.set(...MOBILE_HERO.p);
      goal.t.set(...MOBILE_HERO.t);
      goal.shift = 0;
      goal.W = MOBILE_HERO.W;
      goal.H = MOBILE_HERO.H;
      goal.termoTilt = 0;
      goal.lidAngle = -0.24;
      scrollProgress = 0;
      if (activeIndex !== 0) {
        activeIndex = 0;
        syncUI();
      }
      return;
    }

    stage.style.opacity = '1';
    stageFaded = false;

    // Hold each chapter's pose while its section is read, however long it is, and travel
    // to the next one only while the boundary between both sections crosses the viewport.
    let idx = 0;
    let frac = 0;
    for (let i = 1; i < sections.length; i++) {
      const top = sections[i]?.getBoundingClientRect().top ?? Infinity;
      const travel = (vh * TRAVEL_START - top) / (vh * (TRAVEL_START - TRAVEL_END));
      if (travel <= 0) break;
      idx = i - 1;
      frac = travel;
    }

    const nextIdx = Math.min(CHAPTERS.length - 1, idx + 1);
    const e = smoothstep(Math.max(0, Math.min(1, frac)));
    const A = CHAPTERS[idx];
    const B = CHAPTERS[nextIdx];

    goal.p.set(lerp(A.p[0], B.p[0], e), lerp(A.p[1], B.p[1], e), lerp(A.p[2], B.p[2], e));
    goal.t.set(lerp(A.t[0], B.t[0], e), lerp(A.t[1], B.t[1], e), lerp(A.t[2], B.t[2], e));
    goal.shift = lerp(A.shift, B.shift, e);
    goal.W = lerp(A.W, B.W, e);
    goal.H = lerp(A.H, B.H, e);
    goal.termoTilt = lerp(A.termoTilt, B.termoTilt, e);
    goal.lidAngle = lerp(A.lidAngle, B.lidAngle, e);

    scrollProgress = idx + e;
    const nearest = Math.round(scrollProgress);
    if (nearest !== activeIndex) {
      activeIndex = nearest;
      syncUI();
    }
    if (tipEl && !tipHidden) tipEl.classList.toggle('tip-hidden', window.scrollY > vh * 0.35);
  }

  function syncUI() {
    const chId = CHAPTERS[activeIndex].id;
    hudBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.chapterBtn === chId ? 'true' : 'false'));
    const navMap: Record<string, string> = { projects: 'proyectos', about: 'sobre', contact: 'contacto' };
    navLinks.forEach((a) => {
      if (a.dataset.nav === navMap[chId]) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    hudEl?.classList.toggle('hud-left', chId === 'projects' || chId === 'background');
  }

  function frameCamera() {
    const sh = w >= DESKTOP_MIN ? cur.shift : 0;
    const d0 = v1.copy(cur.p).sub(cur.t).length();
    const Weff = cur.W * (sh ? 0.5 / Math.max(0.2, 0.5 - Math.abs(sh)) : 1);
    const k = Math.max(1, Weff / (0.536 * cam.aspect * d0), cur.H / (0.536 * d0));
    cam.position.copy(cur.t).addScaledVector(v2.copy(cur.p).sub(cur.t), k);
    cam.lookAt(cur.t);
    if (sh) cam.setViewOffset(w, h, -sh * w, 0, w, h);
    else if (w < DESKTOP_MIN) cam.setViewOffset(w, h, 0, h * 0.24, w, h);
    else cam.clearViewOffset();
  }

  function applySize() {
    resizePending = false;
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLite() ? 1.5 : 2));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    sampleScroll();
  }

  function hitTest(clientX: number, clientY: number): string | null {
    if (window.innerWidth < DESKTOP_MIN) return null;
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, cam);
    const hits = raycaster.intersectObjects(pickTargets, false);
    return hits.length ? (hits[0].object.userData.hitTag as string) : null;
  }

  function trigger(tag: string | null) {
    if (tag === 'mateo') wavePulse = 2.4;
    else if (tag === 'cat') catBounce = 1.6;
    else if (tag === 'mate') steamBoost = 2.6;
  }

  function hideTip() {
    if (tipHidden || !tipEl) return;
    tipHidden = true;
    tipEl.style.opacity = '0';
  }

  function processPointer() {
    // A single raycast per frame serves both hover and click.
    const down = pendingDown;
    const move = pendingMove;
    pendingDown = null;
    pendingMove = null;
    if (down) {
      const onUi = (down.target as Element | null)?.closest?.(INTERACTIVE);
      if (!onUi) {
        const tag = hitTest(down.x, down.y);
        if (tag) {
          trigger(tag);
          hideTip();
        }
      }
    }
    if (move && !down) {
      const onUi = (move.target as Element | null)?.closest?.(INTERACTIVE);
      document.body.classList.toggle('scene-hover', !onUi && !!hitTest(move.x, move.y));
    }
  }

  function applyStaticPose() {
    mateo.torso.position.y = TORSO_Y;
    mateo.head.rotation.set(0, 0, 0);
    mateo.armR.shoulder.rotation.set(-0.58, 0, -0.14);
    mateo.armR.elbow.rotation.set(-1.16, 0, 0.22);
    mateo.armL.shoulder.rotation.set(-0.58, 0, 0.14);
    mateo.armL.elbow.rotation.set(-1.16, 0, -0.2);
    root.rotation.set(0, 0, 0);
    cat.tail.rotation.y = 0;
    cat.group.scale.y = 1;
    cat.group.position.y = 0;
    termo.rotation.z = cur.termoTilt;
    termo.position.y = 0;
    notebook.hinge.rotation.x = cur.lidAngle;
    steam.forEach((m) => (m.visible = false));
  }

  function animate(now: number, dt: number) {
    const damp = 1 - Math.exp(-5.8 * dt);
    cur.p.lerp(goal.p, damp);
    cur.t.lerp(goal.t, damp);
    cur.shift = lerp(cur.shift, goal.shift, damp);
    cur.W = lerp(cur.W, goal.W, damp);
    cur.H = lerp(cur.H, goal.H, damp);
    cur.termoTilt = lerp(cur.termoTilt, goal.termoTilt, damp);
    cur.lidAngle = lerp(cur.lidAngle, goal.lidAngle, damp);

    frameCamera();

    yaw += (ptx * 0.1 - yaw) * (1 - Math.exp(-4.5 * dt));
    pitch += (pty * 0.028 - pitch) * (1 - Math.exp(-4.5 * dt));
    root.rotation.y = yaw;
    root.rotation.x = pitch;

    wavePulse = Math.max(0, wavePulse - dt);
    catBounce = Math.max(0, catBounce - dt);
    steamBoost = Math.max(0, steamBoost - dt);

    const t = now * 0.001;

    mateo.torso.position.y = TORSO_Y + Math.sin(t * 2.0) * 0.007;
    const isProjects = Math.max(0, 1 - Math.abs(scrollProgress - 1));
    const isAbout = Math.max(0, 1 - Math.abs(scrollProgress - 2));
    const isContact = Math.max(0, 1 - Math.abs(scrollProgress - 4));
    const waveAmt = Math.min(1, (wavePulse > 0 ? Math.sin(Math.min(1, wavePulse) * Math.PI * 0.5) : 0) + isContact * 0.9);

    const targetHeadY = ptx * 0.22 + isProjects * 0.24 - isAbout * 0.2;
    const targetHeadX = pty * 0.09 + isProjects * 0.14 + Math.sin(t * 1.3) * 0.022;
    mateo.head.rotation.y = lerp(mateo.head.rotation.y, targetHeadY, damp);
    mateo.head.rotation.x = lerp(mateo.head.rotation.x, targetHeadX, damp);

    // Right arm rests on the desk and lifts into a wave; left arm stays on the keyboard.
    const restRShX = -0.58 - isAbout * 0.06;
    const restRShZ = -0.14;
    const restRElX = -1.16 + isProjects * (Math.sin(t * 9.5) * 0.04);
    const restRElZ = 0.22;

    const waveRShX = -0.24;
    const waveRShZ = -1.92;
    const waveRElX = -0.1;
    const waveRElZ = -1.24 + Math.sin(t * 7.2) * 0.26;

    const aR = mateo.armR;
    aR.shoulder.rotation.x = lerp(aR.shoulder.rotation.x, lerp(restRShX, waveRShX, waveAmt), damp * 1.6);
    aR.shoulder.rotation.z = lerp(aR.shoulder.rotation.z, lerp(restRShZ, waveRShZ, waveAmt), damp * 1.6);
    aR.elbow.rotation.x = lerp(aR.elbow.rotation.x, lerp(restRElX, waveRElX, waveAmt), damp * 1.7);
    aR.elbow.rotation.z = lerp(aR.elbow.rotation.z, lerp(restRElZ, waveRElZ, waveAmt), damp * 1.7);

    const leftElX = -1.16 + Math.sin(t * 10.5 + 1.2) * 0.045 * isProjects;
    const aL = mateo.armL;
    aL.shoulder.rotation.x = lerp(aL.shoulder.rotation.x, -0.58, damp * 1.4);
    aL.shoulder.rotation.z = lerp(aL.shoulder.rotation.z, 0.14, damp * 1.4);
    aL.elbow.rotation.x = lerp(aL.elbow.rotation.x, leftElX, damp * 1.5);
    aL.elbow.rotation.z = lerp(aL.elbow.rotation.z, -0.2, damp * 1.5);

    notebook.hinge.rotation.x = cur.lidAngle;
    const boost = steamBoost > 0 ? Math.sin(Math.min(1, steamBoost) * Math.PI) : 0;
    termo.rotation.z = cur.termoTilt - boost * 0.2;
    termo.position.y = boost * 0.06;

    const tailSpeed = catBounce > 0 ? 7.5 : 1.7;
    const tailAmp = catBounce > 0 ? 0.22 : 0.1;
    cat.tail.rotation.y = Math.sin(t * tailSpeed) * tailAmp;
    cat.group.scale.y = 1 + Math.sin(t * 2.4) * 0.014;
    cat.group.position.y = catBounce > 0 ? Math.abs(Math.sin(catBounce * Math.PI * 2)) * 0.075 : 0;

    const steamEnergy = 1 + (steamBoost > 0 ? 0.85 : 0) + isAbout * 0.35;
    steam.forEach((m, n) => {
      m.visible = true;
      const q = (now * 0.00028 * steamEnergy + n / steam.length) % 1;
      m.position.set(-0.76 + Math.sin(q * 6.2 + n * 1.9) * 0.025, 0.34 + q * 0.3, 0.2 + Math.cos(q * 5.0 + n) * 0.02);
      m.material.opacity = Math.sin(Math.PI * q) * Math.min(0.82, 0.5 * steamEnergy);
      m.scale.setScalar((1 - q * 0.35) * (steamBoost > 0 ? 1.25 : 1));
    });
  }

  const canRender = () => !document.hidden && !contextLost && !stageFaded;

  function tick(now: number) {
    raf = 0;
    if (!canRender()) {
      lastNow = null;
      return;
    }
    if (resizePending) applySize();

    const dt = lastNow === null ? 1 / 60 : Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;

    if (reduced) {
      // Static pose and instant camera: one frame per event, no loop.
      pendingMove = null;
      pendingDown = null;
      ptx = pty = yaw = pitch = 0;
      wavePulse = catBounce = steamBoost = 0;
      snapPose();
      frameCamera();
      applyStaticPose();
      renderer.render(scene, cam);
      lastNow = null;
      return;
    }

    processPointer();
    animate(now, dt);
    renderer.render(scene, cam);
    // Idle breathing, tail and steam keep running while the stage is visible.
    raf = requestAnimationFrame(tick);
  }

  function schedule() {
    if (!raf && canRender()) raf = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (reduced) return;
      ptx = (e.clientX / window.innerWidth - 0.5) * 2;
      pty = (e.clientY / window.innerHeight - 0.5) * 2;
      pendingMove = { x: e.clientX, y: e.clientY, target: e.target };
      schedule();
    },
    { passive: true },
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (reduced) return;
      pendingDown = { x: e.clientX, y: e.clientY, target: e.target };
      schedule();
    },
    { passive: true },
  );
  window.addEventListener(
    'scroll',
    () => {
      sampleScroll();
      schedule();
    },
    { passive: true },
  );
  window.addEventListener(
    'resize',
    () => {
      resizePending = true;
      schedule();
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', schedule);
  coarseQuery.addEventListener('change', () => {
    resizePending = true;
    schedule();
  });
  reducedQuery.addEventListener('change', (e) => {
    reduced = e.matches;
    if (reduced) document.body.classList.remove('scene-hover');
    schedule();
  });

  // Keyboard-accessible equivalent of clicking a model.
  const hudTags: Record<string, string> = { about: 'mate', background: 'cat', contact: 'mateo' };
  hudBtns.forEach((b) =>
    b.addEventListener('click', () => {
      if (reduced) return;
      trigger(hudTags[b.dataset.chapterBtn ?? ''] ?? null);
      schedule();
    }),
  );

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    contextLost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
  });
  // three.js re-uploads GPU resources on its own restore handler; we resume rendering.
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    canvas.hidden = false;
    if (fallback) fallback.hidden = true;
    resizePending = true;
    schedule();
  });

  if (hudEl && footEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (es) => hudEl.classList.toggle('hud-hidden', es[0].isIntersecting),
      { threshold: 0.05 },
    ).observe(footEl);
  }

  canvas.hidden = false;
  if (fallback) fallback.hidden = true;
  applySize();
  syncUI();
  schedule();
}
