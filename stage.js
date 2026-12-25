/* The 3D: the word made of dots, the chrome knot and the walk through the archive. Plus smooth scrolling and the count-up.
   main.js fetches this file after the first screen has been drawn. The page still works if it never arrives.

   Two rules keep it light:
   1. Work is done in small steps with a breath in between, and the knot and the walk are only built when someone heads for them.
   2. Nothing moves by itself for more than 5 seconds. Scrolling, touching or moving the mouse wakes it up again. */

const root = document.documentElement;
const breath = () => new Promise((go) => setTimeout(go, 0)); // lets taps and scrolling in between two steps
const picked = () => root.hasAttribute('data-picked');       // a section is picked, so the knot and the walk are hidden

/* Settings worth knowing */
const DOTS = { phone: 3800, computer: 14000 }; // dots in the big word
const REST_AFTER = 4500;                       // milliseconds of movement after the last touch, scroll or mouse move
const BODY = 0.15;                             // strength of the faint letters behind the dots

/* Pieces in the walk: anything in work.js with a "walk" number */
const PIECES = (window.ARCHIVED?.work || [])
  .filter((w) => w?.walk && w.kind !== 'website')
  .sort((a, b) => a.walk - b.walk);

export async function start({ reduced, watermark, spareMoment }) {
  // ask for all the libraries at once, then use them one at a time
  const threeSoon = import('three');
  threeSoon.catch(() => {}); // handled below, where it is needed
  const [{ gsap }, { ScrollTrigger }, smooth] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), reduced ? null : import('lenis')]);
  if (root.classList.contains('no-webgl')) return; // it took too long and main.js already settled for the still version
  gsap.registerPlugin(ScrollTrigger);
  const lenis = smooth ? smoothScroll(smooth.default, gsap, ScrollTrigger) : null;
  window.addEventListener('section:change', () => { lenis?.resize(); ScrollTrigger.refresh(); });
  if (!reduced) countUp(gsap);
  await breath();
  const THREE = await threeSoon;
  await breath();
  await build3D({ THREE, gsap, ScrollTrigger, reduced, watermark, spareMoment });
}

/* ---------- Smooth scroll ---------- */
function smoothScroll(Lenis, gsap, ScrollTrigger) {
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    const el = id === '#top' ? 0 : document.getElementById(id.slice(1));
    if (el === null) return;
    e.preventDefault();
    const gap = el ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0; // room for the switch bar
    lenis.scrollTo(el, { offset: -gap, duration: 1.4 });
    if (id !== '#top') el.setAttribute('tabindex', '-1'), el.focus({ preventScroll: true });
  });
  // sections.js decides what shows, this keeps the scrolling in step
  window.addEventListener('section:go', (e) => {
    e.preventDefault();
    lenis.scrollTo(e.detail.target || 0, { duration: 1, immediate: e.detail.instant, force: true });
  });
  window.addEventListener('viewer:open', () => lenis.stop());
  window.addEventListener('viewer:close', () => lenis.start());
  if (document.querySelector('dialog[open]')) lenis.stop();
  return lenis;
}

/* ---------- Stat count-up ---------- */
function countUp(gsap) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = +el.dataset.count;
    const o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 1.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => (el.textContent = Math.round(o.v)),
    });
  });
}

/* =========================================================
   3D stage
   ========================================================= */
async function build3D({ THREE, gsap, ScrollTrigger, reduced, watermark, spareMoment }) {
  const canvas = document.getElementById('stage');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    root.classList.add('no-webgl');
    canvas.remove();
    return;
  }
  renderer.debug.checkShaderErrors = false; // checking makes the browser stop and wait for the graphics card
  await breath();

  // the canvas is as tall as the screen with the phone's address bar tucked away, so it never has to resize while scrolling
  const view = { w: 1, h: 1 };
  const measure = () => { view.w = canvas.clientWidth || innerWidth; view.h = canvas.clientHeight || innerHeight; };
  measure();
  const isSmall = () => view.w < 720;
  const dpr = () => Math.min(window.devicePixelRatio, isSmall() ? 1.5 : 2);
  renderer.setPixelRatio(dpr());
  renderer.setSize(view.w, view.h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const navy = () => renderer.setClearColor(0x0c1322, 1);
  navy();

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0c1322, 10, 30);
  const camera = new THREE.PerspectiveCamera(45, view.w / view.h, 0.1, 100);
  const CAM_Z = 9;
  camera.position.set(0, 0, CAM_Z);
  const visible = (z = 0) => {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (CAM_Z - z);
    return { h, w: h * camera.aspect };
  };

  // Scroll-driven state. loose = how far the dots have drifted out of the word (0 = formed, 1 = scattered)
  const S = { loose: 0, scatter: 0, shape: 0, flight: 0 };
  const uTime = { value: 0 };
  const mouse = new THREE.Vector2(99, 99); // where the cursor is in the scene, starts off-screen
  const pointer = new THREE.Vector2(0, 0); // normalized -1..1
  let touching = 0, push = 0;

  // movement runs until restAt, slowing down over the last moments. redraw = something changed, draw once even at rest
  let restAt = 0, redraw = true, spin = 0, heading = false; // heading = someone is on their way to the knot and the walk
  const wake = (ms = REST_AFTER) => { restAt = Math.max(restAt, performance.now() + ms); };

  /* ---------- 1. Particle wordmark ---------- */
  const heroWord = document.querySelector('.hero-word');
  const solidWord = document.querySelector('.hero-solid');
  const particles = buildParticles();
  scene.add(particles.body, particles.points);
  let lift = 0; // how high the word sits when the page is at the top
  const place = () => { particles.mat.uniforms.uLift.value = lift + (window.scrollY / view.h) * visible(0).h; }; // it goes up with the page, so it stays next to "studio"

  // picks random points inside the same shape as the still wordmark, so the dots land exactly on top of it
  function buildParticles() {
    const box = solidWord.viewBox.baseVal, aspect = box.height / box.width;
    const drawWord = (W, more) => {
      const c = document.createElement('canvas');
      c.width = W; c.height = Math.ceil(W * aspect);
      const ctx = c.getContext('2d', more);
      ctx.scale(W / box.width, W / box.width);
      ctx.fill(new Path2D(solidWord.querySelector('path').getAttribute('d')));
      return { c, ctx };
    };
    const W = 700, word = drawWord(W, { willReadFrequently: true }), H = word.c.height;
    const ink = word.ctx.getImageData(0, 0, W, H).data;

    const n = isSmall() ? DOTS.phone : DOTS.computer;
    const pos = new Float32Array(n * 3), scat = new Float32Array(n * 3), rnd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, tries = 0;
      do { x = Math.random() * W; y = Math.random() * H; tries++; } while (tries < 60 && ink[((y | 0) * W + (x | 0)) * 4 + 3] < 128);
      pos[i * 3] = x / W - 0.5;              // -0.5..0.5 across the word
      pos[i * 3 + 1] = aspect / 2 - y / W;   // same scale vertically, centred
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
      const r = 5 + Math.random() * 9, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      scat[i * 3] = r * Math.sin(ph) * Math.cos(th);
      scat[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      scat[i * 3 + 2] = r * Math.cos(ph) - 4;
      rnd[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aScatter', new THREE.BufferAttribute(scat, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime, uScale: { value: 12 }, uLift: { value: 1.1 }, uPush: { value: 0 },
        uScatter: { value: 0 }, uAlpha: { value: 1 }, uMouse: { value: mouse },
        uSize: { value: 26 * dpr() }, uYellow: { value: new THREE.Color('#FFC53D') }, uPaper: { value: new THREE.Color('#E8EBF1') }, uBlue: { value: new THREE.Color('#3D5CFF') },
      },
      vertexShader: /* glsl */`
        uniform float uTime, uScale, uLift, uScatter, uSize, uPush;
        uniform vec2 uMouse;
        attribute vec3 aScatter; attribute float aRand;
        varying float vRand; varying float vScatter;
        void main(){
          vec3 p = position * uScale; p.y += uLift;
          // cursor pushes formed letters apart
          vec2 d = p.xy - uMouse; float dist = length(d);
          p.xy += normalize(d + 1e-4) * smoothstep(1.6, 0.0, dist) * 0.55 * uPush * (1.0 - uScatter);
          // drift
          p += vec3(sin(uTime*0.7 + aRand*40.0), cos(uTime*0.6 + aRand*30.0), 0.0) * 0.025;
          float t = smoothstep(0.0, 1.0, clamp(uScatter * 1.25 - aRand * 0.25, 0.0, 1.0));
          vec3 s = aScatter + vec3(sin(uTime*0.15 + aRand*6.28), cos(uTime*0.12 + aRand*6.28), 0.0) * 0.6;
          vec3 fin = mix(p, s, t);
          vec4 mv = modelViewMatrix * vec4(fin, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.35 + aRand * 0.4) / -mv.z;
          vRand = aRand; vScatter = t;
        }`,
      fragmentShader: /* glsl */`
        uniform float uAlpha; uniform vec3 uYellow, uPaper, uBlue;
        varying float vRand; varying float vScatter;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.15, d);
          vec3 col = mix(uPaper, uYellow, step(0.86, vRand));
          col = mix(col, uBlue, vScatter * step(0.55, vRand) * 0.8);
          gl_FragColor = vec4(col, a * uAlpha * (0.55 + vRand * 0.45));
        }`,
    });
    const points = new THREE.Points(g, mat);
    points.frustumCulled = false;
    points.renderOrder = 1;

    // The faint letters behind the dots, so the word stays easy to read. They share the dots' own numbers and camera, and the
    // cursor pushes them aside in the same way: whatever the mouse, the scrolling or the window does, the two move as one.
    const { uScale, uLift, uPush, uMouse, uScatter } = mat.uniforms;
    const big = drawWord(isSmall() ? 800 : 1400).c;
    const body = new THREE.Mesh(new THREE.PlaneGeometry(1.5, aspect + 0.5), new THREE.ShaderMaterial({ // a little room around the word, for letters that are pushed out
      transparent: true, depthWrite: false,
      uniforms: { uScale, uLift, uPush, uMouse, uScatter, uWord: { value: new THREE.CanvasTexture(big) }, uTall: { value: big.height / big.width }, uTop: { value: aspect / 2 }, uShow: { value: BODY } },
      vertexShader: /* glsl */`
        uniform float uScale, uLift; varying vec2 vAt;
        void main(){
          vec3 p = position * uScale; p.y += uLift; vAt = p.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uWord; uniform float uScale, uLift, uPush, uScatter, uTall, uTop, uShow; uniform vec2 uMouse; varying vec2 vAt;
        void main(){
          // the dots here were pushed away from the cursor: look up where they came from
          vec2 d = vAt - uMouse; float now = length(d), was = now;
          for (int i = 0; i < 7; i++) was = now - 0.55 * uPush * (1.0 - uScatter) * (1.0 - smoothstep(0.0, 1.6, was));
          vec2 p = (uMouse + d / max(now, 1e-4) * was - vec2(0.0, uLift)) / uScale;
          vec2 uv = vec2(p.x + 0.5, 1.0 - (uTop - p.y) / uTall);
          vec2 inside = step(0.0, uv) * step(uv, vec2(1.0));
          gl_FragColor = vec4(0.910, 0.922, 0.945, texture2D(uWord, uv).a * inside.x * inside.y * step(0.0, was) * uShow);
        }`,
    }));
    body.frustumCulled = false;
    points.visible = body.visible = !reduced; // animations off: the still wordmark stays
    return { points, body, mat, aspect };
  }

  // place the particle word inside the .hero-word box, centred, as large as the box allows (the still word uses the same numbers in styles.css)
  function fitParticles() {
    const { w, h } = visible(0);
    const r = heroWord.getBoundingClientRect();
    const box = { w: (r.width / view.w) * w, h: (r.height / view.h) * h };
    const u = particles.mat.uniforms;
    u.uScale.value = Math.min(box.w * 0.92, (box.h * 0.9) / particles.aspect, 30);
    const cy = (r.top + r.height / 2 + window.scrollY) / view.h; // 0..1 from top of the page
    lift = (0.5 - cy) * h;
    place();
    u.uSize.value = (isSmall() ? 25 : 34) * dpr();
  }
  fitParticles();
  await breath();

  /* ---------- 2. Chrome centerpiece. Computers and tablets only: phones have no room beside the stats ---------- */
  let shape = null, makingShape = false;
  async function makeShape() {
    if (shape || makingShape || picked() || view.w < 720) return;
    makingShape = true;
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    await spareMoment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // what the chrome reflects
    pmrem.dispose();
    await spareMoment();
    const shapeMat = new THREE.MeshPhysicalMaterial({ color: 0xcfd6e6, metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.2 });
    shapeMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float w = sin(position.x*2.6 + uTime*1.1) * sin(position.y*2.9 + uTime*0.9) * sin(position.z*2.2 + uTime*0.7);
         transformed += normal * w * 0.12;`
      );
    };
    const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.38, 260, 40), shapeMat);
    mesh.scale.setScalar(0.0001);
    const keyY = new THREE.PointLight(0xffc53d, 40, 20); keyY.position.set(4, 3, 4); scene.add(keyY);
    const keyB = new THREE.PointLight(0x3d5cff, 60, 20); keyB.position.set(-4, -2, 3); scene.add(keyB);
    await renderer.compileAsync(mesh, camera, scene);
    scene.add(mesh);
    shape = mesh;
    redraw = true;
  }

  /* ---------- 3. Archive flight ---------- */
  const gallery = new THREE.Group();
  gallery.visible = false;
  scene.add(gallery);
  const cards = [];
  const SPACING = 6;
  const FLIGHT_START = -2; // first card's z
  const FLIGHT_DIST = (PIECES.length - 1) * SPACING + (CAM_Z - FLIGHT_START) - 3.2;
  const SIG_FONT = '800 64px "Grenze Gotisch", serif';

  // bake a corner signature into the picture
  function signedTexture(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const s = c.width / 1600;
    x.font = SIG_FONT.replace('64px', `${Math.round(64 * Math.max(s, 0.45))}px`);
    x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 10 * s;
    const g = x.createLinearGradient(c.width * 0.7, 0, c.width, 0);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#FFC53D'); g.addColorStop(1, '#ffffff');
    x.fillStyle = g; x.globalAlpha = 0.9;
    x.fillText('archived', c.width - 26 * Math.max(s, .5), c.height - 22 * Math.max(s, .5));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }

  // a copy that fits the screen: small on phones, middle on most computers, full only on very sharp or large screens
  function pictureFor(p) {
    const sharp = view.h * dpr() > 1150;
    const end = isSmall() ? '-sm' : sharp ? '' : p.kind === 'thumbnail' ? '-md' : '-sm';
    const load = (src) => { const img = new Image(); img.src = src; return img.decode().then(() => img); };
    return load(`work/${p.file}${end}.webp`).catch(() => load(`work/${p.file}.webp`)); // no such copy? use the full picture
  }

  function layoutCards() {
    const small = isSmall();
    cards.forEach((m, i) => {
      const a = m.userData.aspect || 16 / 9;
      const hgt = small ? (a < 1.1 ? 2.4 : 1.7) : (a < 1.1 ? 3.0 : 2.5);
      m.scale.set(hgt * a, hgt, 1);
      const side = i % 2 === 0 ? -1 : 1;
      m.position.set(side * (small ? 0.55 : 2.1), (i % 3 - 1) * 0.35, FLIGHT_START - i * SPACING);
      m.rotation.y = -side * 0.18;
    });
  }

  async function hangPictures() {
    if (cards.length || reduced || !PIECES.length) return;
    // holographic watermark: tiled "archived studio" mask with a gold-to-blue sheen sweeping across each card
    const wmTex = new THREE.CanvasTexture(await watermark);
    wmTex.wrapS = wmTex.wrapT = THREE.RepeatWrapping;
    const cardVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
    const cardFrag = `
      uniform sampler2D uMap, uWm; uniform float uOpacity, uTime, uAspect, uHas; uniform vec3 uGold, uBlue;
      varying vec2 vUv;
      void main(){
        vec4 base = uHas > 0.5 ? texture2D(uMap, vUv) : vec4(0.09,0.12,0.2,1.0);
        vec2 wuv = vec2(vUv.x * uAspect, vUv.y) * 1.6;
        float wm = texture2D(uWm, wuv).a;
        float band = pow(max(0.0, sin((vUv.x * 1.3 + vUv.y) * 3.2 - uTime * 1.4)), 10.0);
        vec3 holo = mix(uGold, uBlue, smoothstep(0.0, 1.0, vUv.y + 0.25 * sin(uTime * 0.6)));
        vec3 col = base.rgb + wm * (0.07 + band * 0.45) * holo;
        gl_FragColor = vec4(col, base.a * uOpacity);
        #include <colorspace_fragment>
      }`;
    const flat = new THREE.PlaneGeometry(1, 1);
    PIECES.forEach((p) => {
      const mat = new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: {
          uMap: { value: null }, uWm: { value: wmTex }, uOpacity: { value: 0 }, uTime, uAspect: { value: 16 / 9 }, uHas: { value: 0 },
          uGold: { value: new THREE.Color('#FFC53D') }, uBlue: { value: new THREE.Color('#7D95FF') },
        },
        vertexShader: cardVert, fragmentShader: cardFrag,
      });
      const mesh = new THREE.Mesh(flat, mat);
      mesh.userData.piece = p;
      gallery.add(mesh);
      cards.push(mesh);
    });
    layoutCards();
    await renderer.compileAsync(gallery, camera, scene);
    // two at a time, first piece of the walk first
    const waiting = [...cards];
    const hang = async () => {
      for (let m = waiting.shift(); m; m = waiting.shift()) {
        const img = await pictureFor(m.userData.piece).catch(() => null);
        if (!img) continue; // stays a plain navy card
        await spareMoment(250);
        const t = signedTexture(img);
        renderer.initTexture(t);
        m.material.uniforms.uMap.value = t;
        m.material.uniforms.uHas.value = 1;
        m.userData.aspect = m.material.uniforms.uAspect.value = img.naturalWidth / img.naturalHeight;
        layoutCards();
        redraw = true;
      }
    };
    await Promise.all([hang(), hang()]);
  }

  /* ---------- Scroll timelines ---------- */
  const proofEl = document.querySelector('.proof');
  const caption = document.querySelector('.fc-name');
  const count = document.querySelector('.fc-count');
  let lastIdx = -1;
  if (!reduced) {
    gsap.to(S, { scatter: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(S, { shape: 1, ease: 'none', scrollTrigger: {
      // wait until the picker has scrolled clear of the knot before it grows
      trigger: '.proof', scrub: true, invalidateOnRefresh: true,
      start: () => (window.innerWidth >= 960 ? 'top 35%' : 'top 12%'),
      end: () => (window.innerWidth >= 960 ? 'center center' : 'top -20%'),
    } });
    gsap.to(S, {
      flight: 1, ease: 'none',
      scrollTrigger: {
        trigger: '.flight', start: 'top 40%', end: 'bottom bottom', scrub: 0.6, // starts early, so the first picture is there when the walk begins
      },
    });
  }
  await breath();

  // pause while the solid work sections fully cover the canvas
  const solids = ['view', 'websites'].map((id) => document.getElementById(id)); // the first of these that is on the page
  const covered = () => solids.some((n) => n.getClientRects().length && n.getBoundingClientRect().top <= 0);

  /* ---------- Input ---------- */
  window.addEventListener('scroll', () => wake(), { passive: true });
  window.addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / view.w) * 2 - 1, -(e.clientY / view.h) * 2 + 1);
    const { w, h } = visible(0);
    mouse.set(pointer.x * w / 2, pointer.y * h / 2);
    touching = 1;
    wake();
  }, { passive: true });
  const letGo = (e) => { if (e.type === 'pointerleave' || e.pointerType !== 'mouse') touching = 0; }; // the letters close up again
  document.documentElement.addEventListener('pointerleave', letGo);
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  window.addEventListener('resize', () => {
    const { w, h } = view;
    measure();
    if (w === view.w && h === view.h && renderer.getPixelRatio() === dpr()) return; // only the address bar moved
    camera.aspect = view.w / view.h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr());
    renderer.setSize(view.w, view.h, false);
    fitParticles();
    layoutCards();
    redraw = true;
    if (heading) makeShape();
  });
  document.fonts?.ready.then(() => { fitParticles(); redraw = true; });

  /* ---------- Render ---------- */
  const tilt = new THREE.Vector2();
  const ease = (x) => x * x * (3 - 2 * x);
  let last = performance.now();

  function frame() {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), left = restAt - now;
    last = now;
    if (document.hidden || covered() || (left <= 0 && !redraw)) return; // at rest or out of sight: do nothing
    redraw = false;
    const pace = reduced ? 0 : Math.min(1, Math.max(0, left / 1400));   // slows to a stop instead of freezing
    uTime.value += dt * pace;
    spin += dt * pace;

    const f = picked() || !PIECES.length ? 0 : S.flight; // the knot and the walk belong to the full page
    const enter = Math.min(1, f * 9);            // first ~11% of flight: shape leaves, cards arrive

    // particles
    push += (touching - push) * 0.14;
    const u = particles.mat.uniforms;
    u.uPush.value = push;
    place();
    u.uScatter.value = Math.min(1, S.loose + S.scatter);
    u.uAlpha.value = (1 - S.scatter * 0.55) * (1 - ease(enter) * 0.75);
    particles.body.material.uniforms.uShow.value = BODY * (1 - ease(Math.min(1, S.scatter * 3))); // gone by the time the dots have come loose

    // animations off: the knot waits for its own section and holds still
    if (reduced) S.shape = proofEl.getBoundingClientRect().top < window.innerHeight * 0.2 ? 1 : 0;
    else tilt.lerp(pointer, 0.05);

    // chrome shape
    if (shape) {
      const sv = picked() ? 0 : ease(S.shape) * (1 - ease(Math.min(1, f * 14)));
      const vis = visible(0);
      const wide = view.w >= 960;
      shape.visible = view.w >= 720 && sv > 0;
      shape.scale.setScalar(Math.max(0.0001, sv * (wide ? Math.min(vis.h * 0.13, vis.w * 0.075) : vis.h * 0.1)));
      shape.position.x = wide ? vis.w * 0.27 : vis.w * 0.26;
      shape.position.y = wide ? 0 : vis.h * 0.3;
      shape.rotation.x = 0.6 + spin * 0.18 + tilt.y * 0.4 + S.scatter * 1.2;
      shape.rotation.y = 0.8 + spin * 0.24 + tilt.x * 0.6;
    }

    // flight
    gallery.visible = f > 0.001;
    camera.position.z = CAM_Z - f * FLIGHT_DIST;
    const lean = 0.25 + 0.75 * enter;            // only a little at the top, so the word never leans into "studio" or the line under it
    camera.position.x += (tilt.x * 0.4 * lean - camera.position.x) * 0.06;
    camera.position.y += (tilt.y * 0.25 * lean - camera.position.y) * 0.06;
    camera.lookAt(camera.position.x * 0.5, camera.position.y * 0.5, camera.position.z - 10);
    for (const m of cards) {
      const dz = camera.position.z - m.position.z;           // distance in front of camera
      const far = THREE.MathUtils.smoothstep(dz, 7, 16);      // 1 when far away, fades in from the fog
      const near = THREE.MathUtils.smoothstep(dz, 0.6, 2.2);  // 0 once it passes the camera
      m.material.uniforms.uOpacity.value = enter * (1 - far) * near;
    }
    // the caption names the picture you are looking at: the nearest one that hasn't gone past yet
    const idx = Math.min(PIECES.length - 1, Math.max(0, Math.ceil((FLIGHT_START + 1.5 - camera.position.z) / SPACING)));
    if (gallery.visible && idx !== lastIdx) {
      lastIdx = idx;
      caption.textContent = PIECES[idx].title;
      count.textContent = `${idx + 1} of ${PIECES.length}`;
    }
    renderer.render(scene, camera);
  }

  // some phones take the graphics away while the page is in the background: the still word stands in until they're back
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('live'));
  canvas.addEventListener('webglcontextrestored', () => { navy(); redraw = true; root.classList.toggle('live', !reduced); });

  /* ---------- The opening: the solid word comes loose into dots, then files itself back into letters ---------- */
  if (!reduced) {
    await renderer.compileAsync(scene, camera);
    await breath();
  }
  renderer.render(scene, camera); // the formed word, still hidden behind the solid one
  gsap.ticker.add(frame);
  if (!reduced) {
    wake(4800); // opening and settling together stay under 5 seconds
    root.classList.add('live');
    if (window.scrollY < view.h * 0.25) {
      gsap.timeline().to(S, { loose: 0.27, duration: 0.9, ease: 'power2.out' }).to(S, { loose: 0, duration: 1.8, ease: 'power2.inOut' });
    }
  }

  /* ---------- The knot and the walk are built when someone scrolls toward them, not before ---------- */
  const headFor = async () => {
    if (heading || picked() || window.scrollY < 60 || covered()) return;
    heading = true;
    await makeShape();
    await hangPictures();
  };
  window.addEventListener('scroll', headFor, { passive: true });
  headFor();
}
