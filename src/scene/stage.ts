import * as THREE from 'three';
import { FLOOR_Y } from './voxels';
import { buildDesk, buildChair, buildMate, buildTermo, buildNotebook } from './models';
import { buildCat } from './cat';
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

// Below DESKTOP_MIN each section has its own scene window (.mobile-stage-spacer) with a 2D
// canvas, so these framings have no horizontal shift and are sized for that wide-ish window.
const MOBILE_FRAMES: Pick<Chapter, 'p' | 't' | 'W' | 'H'>[] = [
  { p: [0.45, 1.32, 5.15], t: [0, 0.14, -0.04], W: 3.2, H: 2.65 },
  { p: [1.05, 1.1, 3.45], t: [0.1, 0.15, -0.25], W: 1.9, H: 1.75 },
  { p: [-0.95, 1.13, 2.85], t: [-0.52, 0.32, -0.1], W: 1.75, H: 1.7 },
  { p: [1.75, 0.87, 3.05], t: [0.55, 0.16, -0.12], W: 1.75, H: 1.6 },
  { p: [-0.48, 1.32, 4.55], t: [0, 0.14, -0.04], W: 3.2, H: 2.45 },
];
const MOBILE_CHAPTERS: Chapter[] = CHAPTERS.map((c, i) => ({ ...c, ...MOBILE_FRAMES[i], shift: 0 }));

const DESKTOP_MIN = 960;
const INTERACTIVE = 'a,button,input,textarea,label,.scene-hud';
const STEAM_COUNT = 8;
const TORSO_Y = 24 * 0.028;
// Mobile: camera orbit while a window crosses the screen, and how close to the screen a
// window has to be to stay alive.
const ORBIT = 0.25;
const NEAR = 100;
// A touch that moves further than this is a scroll or a drag, not a tap.
const TAP_SLOP = 10;
const UP = new THREE.Vector3(0, 1, 0);

// Section boundary position, as a fraction of the viewport height, where the camera
// leaves the current chapter and where it settles on the next one.
const TRAVEL_START = 0.7;
const TRAVEL_END = 0.25;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** A mobile scene window: its copy of the rendered scene and its own eased state. */
interface SceneWindow {
  spacer: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  top: number;
  height: number;
  orbit: number;
  joints: THREE.Euler[];
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  fallback: HTMLElement | null;
}

/** Builds the scene and starts the on-demand render loop. Throws if WebGL is unavailable. */
export function initScene({ canvas, fallback }: SceneOptions): void {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarseQuery = window.matchMedia('(pointer: coarse)');
  const isWide = () => window.innerWidth >= DESKTOP_MIN;
  const isLite = () => !isWide() || coarseQuery.matches;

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
  // Joints that ease towards their goal; each window keeps its own copy.
  const eased = [mateo.head, mateo.armR.shoulder, mateo.armR.elbow, mateo.armL.shoulder, mateo.armL.elbow].map((g) => g.rotation);
  const windows: SceneWindow[] = sections.map((s) => {
    const spacer = s!.querySelector<HTMLElement>('.mobile-stage-spacer')!;
    const view = spacer.querySelector('canvas')!;
    return { spacer, canvas: view, ctx: view.getContext('2d')!, top: 0, height: 0, orbit: 0, joints: eased.map((e) => e.clone()) };
  });
  const main = document.querySelector('main');
  const hintEl = document.getElementById('spacer-tip');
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
  let contextLost = false;
  let reduced = reducedQuery.matches;

  let raf = 0;
  let lastNow: number | null = null;
  let resizePending = true;

  // Mobile layout: document positions cached until the layout changes.
  let wide = isWide();
  let sectionTops: number[] = [];
  let orbit = 0;

  // Pointer work is coalesced and handled once per frame.
  let pendingMove: { x: number; y: number; target: EventTarget | null } | null = null;
  let pendingDown: { x: number; y: number; target: EventTarget | null } | null = null;
  let touchStart: { x: number; y: number; target: EventTarget | null } | null = null;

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

  const isNear = (win: SceneWindow) =>
    win.top + win.height > window.scrollY - NEAR && win.top < window.scrollY + window.innerHeight + NEAR;

  // -ORBIT as the window enters from below, +ORBIT as it leaves above.
  function orbitGoal(win: SceneWindow) {
    const across = (window.scrollY + window.innerHeight / 2 - win.top - win.height / 2) / ((window.innerHeight + win.height) / 2);
    return reduced ? 0 : Math.max(-1, Math.min(1, across)) * ORBIT;
  }

  /** Sets camera, props and joints as that window last had them. */
  function aimWindow(index: number) {
    const c = MOBILE_CHAPTERS[index];
    const win = windows[index];
    cur.p.set(...c.p);
    cur.t.set(...c.t);
    cur.shift = 0;
    cur.W = c.W;
    cur.H = c.H;
    cur.termoTilt = c.termoTilt;
    cur.lidAngle = c.lidAngle;
    scrollProgress = index;
    orbit = win.orbit;
    eased.forEach((e, n) => e.copy(win.joints[n]));
    termo.rotation.z = cur.termoTilt;
    notebook.hinge.rotation.x = cur.lidAngle;
    cam.aspect = win.canvas.width / win.canvas.height;
    cam.updateProjectionMatrix();
    frameCamera();
  }

  /** Renders one chapter and copies it into its window. A damping of 1 settles the pose. */
  function paintWindow(index: number, now: number, damp: number) {
    const win = windows[index];
    const { width, height } = win.canvas;
    // A lost context renders nothing; keep the picture the window already has.
    if (renderer.getContext().isContextLost() || !width || !height) return;
    win.orbit = lerp(win.orbit, orbitGoal(win), damp);
    aimWindow(index);
    if (reduced) applyStaticPose();
    else {
      poseScene(now, damp);
      win.joints.forEach((joint, n) => joint.copy(eased[n]));
    }
    const ratio = renderer.getPixelRatio();
    renderer.setViewport(0, 0, width / ratio, height / ratio);
    renderer.render(scene, cam);
    win.ctx.clearRect(0, 0, width, height);
    // The viewport starts at the bottom left of the buffer, drawImage at the top left.
    win.ctx.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  }

  function resizeRenderer(width: number, height: number, ratio: number) {
    if (width === w && height === h && ratio === renderer.getPixelRatio()) return;
    w = width;
    h = height;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }

  /** Fits every window canvas to its box. Resizing clears it, so it is repainted at once. */
  function sizeWindows(repaint: boolean) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const boxes = windows.map(({ canvas: view }) => [view.clientWidth, view.clientHeight]);
    resizeRenderer(Math.max(1, ...boxes.map((b) => b[0])), Math.max(1, ...boxes.map((b) => b[1])), ratio);
    windows.forEach((win, i) => {
      const width = Math.floor(boxes[i][0] * ratio);
      const height = Math.floor(boxes[i][1] * ratio);
      const resized = win.canvas.width !== width || win.canvas.height !== height;
      if (resized) Object.assign(win.canvas, { width, height });
      if (resized || repaint) {
        win.orbit = orbitGoal(win);
        paintWindow(i, performance.now(), 1);
      }
    });
  }

  // Navigation follows the section being read.
  function sampleReading() {
    const centre = window.scrollY + window.innerHeight / 2;
    const reading = Math.max(0, sectionTops.filter((top) => top <= centre).length - 1);
    if (reading !== activeIndex) {
      activeIndex = reading;
      syncUI();
    }
  }

  function sampleScroll() {
    if (!wide) return sampleReading();
    const vh = window.innerHeight || 900;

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

  // Only the full-screen canvas gives way to the fallback; windows keep their picture.
  function syncContext() {
    const blank = contextLost && wide;
    canvas.hidden = blank;
    if (fallback) fallback.hidden = !blank;
  }

  /** Re-reads the layout: viewport size, breakpoint and the position of every scene window. */
  function measure() {
    const crossed = wide !== isWide();
    wide = isWide();
    syncContext();
    if (!wide) {
      const docTop = (el: Element | null) => (el?.getBoundingClientRect().top ?? 0) + window.scrollY;
      sectionTops = sections.map(docTop);
      for (const win of windows) {
        win.top = docTop(win.spacer);
        win.height = win.spacer.offsetHeight;
      }
      if (!contextLost) sizeWindows(crossed);
    }
    resizePending = true;
    sampleScroll();
    schedule();
  }

  function frameCamera() {
    const sh = wide ? cur.shift : 0;
    const d0 = v1.copy(cur.p).sub(cur.t).length();
    const Weff = cur.W * (sh ? 0.5 / Math.max(0.2, 0.5 - Math.abs(sh)) : 1);
    const k = Math.max(1, Weff / (0.536 * cam.aspect * d0), cur.H / (0.536 * d0));
    v2.copy(cur.p).sub(cur.t);
    if (!wide) v2.applyAxisAngle(UP, orbit);
    cam.position.copy(cur.t).addScaledVector(v2, k);
    cam.lookAt(cur.t);
    if (sh) cam.setViewOffset(w, h, -sh * w, 0, w, h);
    else cam.clearViewOffset();
  }

  function applySize() {
    resizePending = false;
    // Full-viewport touch screens get fewer pixels.
    const ratio = Math.min(window.devicePixelRatio || 1, isLite() ? 1.5 : 2);
    resizeRenderer(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight), ratio);
    // Mobile painting leaves its own viewport and aspect behind.
    renderer.setViewport(0, 0, w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }

  function hitTest(clientX: number, clientY: number): string | null {
    let target = canvas;
    if (!wide) {
      const index = windows.findIndex(({ canvas: view }) => {
        const r = view.getBoundingClientRect();
        return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
      });
      if (index < 0) return null;
      aimWindow(index);
      scene.updateMatrixWorld();
      cam.updateMatrixWorld();
      target = windows[index].canvas;
    }
    const rect = target.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    if (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return null;
    raycaster.setFromCamera(pointer, cam);
    const hits = raycaster.intersectObjects(pickTargets, false);
    return hits.length ? (hits[0].object.userData.hitTag as string) : null;
  }

  function trigger(tag: string | null) {
    if (tag === 'mateo') wavePulse = 2.4;
    else if (tag === 'cat') catBounce = 1.6;
    else if (tag === 'mate') steamBoost = 2.6;
  }

  // The mobile hint only shows while a tap can do something.
  function syncHint() {
    if (hintEl) hintEl.hidden = tipHidden || reduced || contextLost;
  }

  function hideTip() {
    if (tipHidden) return;
    tipHidden = true;
    if (tipEl) tipEl.style.opacity = '0';
    syncHint();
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
        // The laptop has no reaction, so on mobile tapping it keeps the hint.
        if (tag && (wide || tag !== 'notebook')) {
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
    advance(dt);
    poseScene(now, damp);
  }

  /** What happens once per frame however many windows are painted. */
  function advance(dt: number) {
    yaw += (ptx * 0.1 - yaw) * (1 - Math.exp(-4.5 * dt));
    pitch += (pty * 0.028 - pitch) * (1 - Math.exp(-4.5 * dt));
    root.rotation.y = yaw;
    root.rotation.x = pitch;

    wavePulse = Math.max(0, wavePulse - dt);
    catBounce = Math.max(0, catBounce - dt);
    steamBoost = Math.max(0, steamBoost - dt);
  }

  function poseScene(now: number, damp: number) {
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
    aR.shoulder.rotation.x = lerp(aR.shoulder.rotation.x, lerp(restRShX, waveRShX, waveAmt), Math.min(1, damp * 1.6));
    aR.shoulder.rotation.z = lerp(aR.shoulder.rotation.z, lerp(restRShZ, waveRShZ, waveAmt), Math.min(1, damp * 1.6));
    aR.elbow.rotation.x = lerp(aR.elbow.rotation.x, lerp(restRElX, waveRElX, waveAmt), Math.min(1, damp * 1.7));
    aR.elbow.rotation.z = lerp(aR.elbow.rotation.z, lerp(restRElZ, waveRElZ, waveAmt), Math.min(1, damp * 1.7));

    const leftElX = -1.16 + Math.sin(t * 10.5 + 1.2) * 0.045 * isProjects;
    const aL = mateo.armL;
    aL.shoulder.rotation.x = lerp(aL.shoulder.rotation.x, -0.58, Math.min(1, damp * 1.4));
    aL.shoulder.rotation.z = lerp(aL.shoulder.rotation.z, 0.14, Math.min(1, damp * 1.4));
    aL.elbow.rotation.x = lerp(aL.elbow.rotation.x, leftElX, Math.min(1, damp * 1.5));
    aL.elbow.rotation.z = lerp(aL.elbow.rotation.z, -0.2, Math.min(1, damp * 1.5));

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

  // On mobile only windows near the screen move, and none does under reduced motion.
  const canRender = () => !document.hidden && !contextLost && (wide || (!reduced && windows.some(isNear)));

  function tick(now: number) {
    raf = 0;
    if (!canRender()) {
      // Pointer positions are stale once the page has moved on.
      pendingMove = pendingDown = null;
      lastNow = null;
      return;
    }
    if (wide && resizePending) applySize();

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
    if (wide) {
      animate(now, dt);
      renderer.render(scene, cam);
    } else {
      advance(dt);
      const damp = 1 - Math.exp(-5.8 * dt);
      windows.forEach((win, i) => {
        if (isNear(win)) paintWindow(i, now, damp);
      });
    }
    // Idle breathing, tail and steam keep running while the scene is on screen.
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
  // A mouse acts on press. Touch and pen wait for the release of a still pointer, so a
  // scroll that starts on the scene (which also fires pointercancel) never triggers it.
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (reduced) return;
      const press = { x: e.clientX, y: e.clientY, target: e.target };
      if (e.pointerType !== 'mouse') {
        touchStart = press;
        return;
      }
      pendingDown = press;
      schedule();
    },
    { passive: true },
  );
  window.addEventListener('pointercancel', () => (touchStart = null), { passive: true });
  window.addEventListener(
    'pointerup',
    (e) => {
      const start = touchStart;
      touchStart = null;
      if (!start || reduced || Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP_SLOP) return;
      pendingDown = start;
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
  window.addEventListener('resize', measure, { passive: true });
  // Fonts, lazy images and form messages move the scene windows without a window resize.
  if (main) new ResizeObserver(measure).observe(main);
  document.addEventListener('visibilitychange', schedule);
  coarseQuery.addEventListener('change', () => {
    resizePending = true;
    schedule();
  });
  reducedQuery.addEventListener('change', (e) => {
    reduced = e.matches;
    if (reduced) document.body.classList.remove('scene-hover');
    syncHint();
    sampleScroll();
    if (!wide && !contextLost) {
      // Windows are painted up front, so each needs the pose of the new setting now.
      ptx = pty = yaw = pitch = wavePulse = catBounce = steamBoost = 0;
      root.rotation.set(0, 0, 0);
      sizeWindows(true);
    }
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
    syncContext();
    syncHint();
  });
  // three.js re-uploads GPU resources on its own restore handler; we resume rendering.
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    syncContext();
    syncHint();
    resizePending = true;
    if (!wide) sizeWindows(true);
    schedule();
  });

  if (hudEl && footEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (es) => hudEl.classList.toggle('hud-hidden', es[0].isIntersecting),
      { threshold: 0.05 },
    ).observe(footEl);
  }

  syncContext();
  syncHint();
  measure();
  syncUI();
}
