// ── CURSOR (desktop only) ──
if (window.matchMedia('(pointer: fine)').matches) {
  const cur = document.getElementById('cur');
  const curR = document.getElementById('cur-r');
  let rx = 0, ry = 0, mx = window.innerWidth / 2, my = window.innerHeight / 2;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  (function animCursor() {
    rx += (mx - rx) * 0.12; ry += (my - ry) * 0.12;
    cur.style.left  = mx + 'px'; cur.style.top  = my + 'px';
    curR.style.left = rx + 'px'; curR.style.top = ry + 'px';
    requestAnimationFrame(animCursor);
  })();
}

// ── NAV SCROLL ──
const navEl = document.getElementById('nav');
window.addEventListener('scroll', () => {
  navEl.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

// ── HAMBURGER ──
const ham = document.getElementById('hamburger');
const mob = document.getElementById('mobNav');
ham.addEventListener('click', () => {
  const isOpen = mob.classList.toggle('open');
  ham.classList.toggle('open', isOpen);
  ham.setAttribute('aria-expanded', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
});
function closeMob() {
  mob.classList.remove('open');
  ham.classList.remove('open');
  ham.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

// ── THREE.JS HERO 3D BLOB ──
// Wait for Three.js to load
window.addEventListener('load', function () {
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('hero-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // cap for performance

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 50);
  camera.position.set(0, 0, 5);

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    setBlobPos();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const l1 = new THREE.PointLight(0x00c27a, 3, 18); l1.position.set(4, 3, 3); scene.add(l1);
  const l2 = new THREE.PointLight(0x7c6aff, 2, 12); l2.position.set(-3, -2, 2); scene.add(l2);
  const l3 = new THREE.PointLight(0xffffff, 1.5, 10); l3.position.set(0, 4, 3); scene.add(l3);

  // Lower segment count for performance, still looks great
  const geo = new THREE.SphereGeometry(1.5, 64, 64);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.08, metalness: 0.3 });
  const blob = new THREE.Mesh(geo, mat);
  scene.add(blob);

  // Responsive blob position & size
  function setBlobPos() {
    const w = window.innerWidth;
    if (w <= 480) {
      // Small mobile — small blob bottom right
      blob.position.set(1.8, -2.2, -0.5);
      blob.scale.setScalar(0.85);
    } else if (w <= 768) {
      // Mobile — medium blob, lower right
      blob.position.set(2.2, -1.5, -0.3);
      blob.scale.setScalar(1.0);
    } else if (w <= 1024) {
      // Tablet — right side
      blob.position.set(2.8, 0, -0.2);
      blob.scale.setScalar(1.1);
    } else {
      // Desktop — right side behind photo
      blob.position.set(3.0, 0.2, 0);
      blob.scale.setScalar(1.2);
    }
  }
  setBlobPos();

  // Original vertex positions for morphing
  const pos     = geo.attributes.position;
  const origPos = new Float32Array(pos.array);

  // Particles — fewer for performance
  const pCount = 350;
  const pGeo = new THREE.BufferGeometry();
  const pArr = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pArr[i * 3]     = (Math.random() - 0.5) * 18;
    pArr[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pArr[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x00c27a, size: 0.04, transparent: true, opacity: 0.3 });
  scene.add(new THREE.Points(pGeo, pMat));

  // Mouse (desktop only)
  let mouseX = 0, mouseY = 0;
  if (window.matchMedia('(pointer: fine)').matches) {
    document.addEventListener('mousemove', e => {
      mouseX = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  let t = 0;
  let rafId;
  function animate() {
    rafId = requestAnimationFrame(animate);
    t += 0.006;

    // Morph
    for (let i = 0; i < pos.count; i++) {
      const ox = origPos[i * 3], oy = origPos[i * 3 + 1], oz = origPos[i * 3 + 2];
      const n  = Math.sin(ox * 2.2 + t) * Math.cos(oy * 1.8 + t * 0.7) * Math.sin(oz * 1.5 + t * 0.9) * 0.2;
      pos.setXYZ(i, ox * (1 + n), oy * (1 + n), oz * (1 + n));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    blob.rotation.x += 0.003;
    blob.rotation.y += 0.004;

    // Subtle camera mouse follow (desktop)
    camera.position.x += (mouseX * 0.25 - camera.position.x) * 0.02;
    camera.position.y += (-mouseY * 0.15 - camera.position.y) * 0.02;
    camera.lookAt(0, 0, 0);

    // Pulse lights
    l1.intensity = 2.8 + Math.sin(t * 1.3) * 0.5;
    l2.intensity = 1.8 + Math.cos(t * 1.1) * 0.4;

    renderer.render(scene, camera);
  }
  animate();

  // Pause animation when tab is hidden (performance)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(rafId); } else { animate(); }
  });
});

// ── SCROLL REVEALS ──
const io = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const siblings = [...entry.target.parentElement.children];
    const delay = siblings.indexOf(entry.target) * 90;
    setTimeout(() => entry.target.classList.add('vis'), delay);
    io.unobserve(entry.target);
  });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal, .proj-card, .stat-box').forEach(el => io.observe(el));

// ── ANIMATED COUNTERS ──
const cio = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = +el.dataset.target;
    const dur = 1600;
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
    cio.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll('[data-target]').forEach(el => cio.observe(el));

// ── CONTACT FORM ──
function sendMsg() {
  const name  = document.getElementById('cName').value.trim();
  const email = document.getElementById('cEmail').value.trim();
  const msg   = document.getElementById('cMsg').value.trim();
  if (!name || !email || !msg) {
    alert('Please fill in your name, email and message!');
    return;
  }
  document.getElementById('formWrap').innerHTML = `
    <div class="form-success">
      <h3>Message Sent ✦</h3>
      <p>Thanks <strong>${name}</strong>! I'll get back to you at <strong>${email}</strong> within 24 hours.</p>
    </div>
  `;
}
