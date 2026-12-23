(function () {
  const D2R = Math.PI / 180, IN = 25.4;
  const WHITE = 0xf4f2ed;
  function BeginViewer(el, opts) {
    const o = Object.assign({ key: null, dims: [0, 0, 0], onReady: null, onChange: null }, opts);
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.outputEncoding = THREE.sRGBEncoding;
    const LOOK = Object.assign({ tone: 'none', exposure: 1.0, env: 0.25, hemi: 0.6, key: 0.9, fill: 0.3, shadow: 0.08, contact: 0.45, rough: 0.55, wood: 0xeaf8ff,
      sun: [-2.2, 3.0, 1.4] }, opts && opts.look);
    const TONES = { none: THREE.NoToneMapping, aces: THREE.ACESFilmicToneMapping, lin: THREE.LinearToneMapping };
    R.toneMapping = TONES[LOOK.tone]; R.toneMappingExposure = LOOK.exposure;
    el.prepend(R.domElement);
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
    if (THREE.RoomEnvironment) { const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; pm.dispose(); }
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x9c8a70, LOOK.hemi); S.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e6, LOOK.key);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004;
    S.add(sun); S.add(sun.target);
    const fill = new THREE.DirectionalLight(0xffeedd, LOOK.fill); fill.position.set(-4, 2.5, 3); S.add(fill);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.ShadowMaterial({ opacity: LOOK.shadow }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
    const wrap = new THREE.Group(); S.add(wrap);
    const dimG = new THREE.Group(); S.add(dimG);
    const st = { finish: 'oak', xray: false, dims: true, mirror: false };
    let root = null, rootInv = new THREE.Matrix4(), P = null, movers = [], meshes = [], radius = 1, center = new THREE.Vector3();
    let yaw = -35 * D2R, pitch = 14 * D2R, dist = 6, ty = yaw, tp = pitch, td = dist, idle = 0, drag = null, moved = 0, raf = 0, alive = true;
    const labels = [];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loader = new THREE.ColladaLoader();
    const prog = el.querySelector('.v-load');
    loader.load(`models/${o.key}.dae`, col => { if (alive) setup(col.scene); },
      x => { if (prog && x.total) prog.textContent = `กำลังโหลดโมเดล ${Math.round(x.loaded / x.total * 100)}%`; },
      e => { if (prog) prog.textContent = 'โหลดโมเดลไม่สำเร็จ'; console.error(e); });
    const matCache = new Map(), whiteMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.5, side: THREE.DoubleSide });
    function conv(m) {
      if (matCache.has(m)) return matCache.get(m);
      const nm = m.name || '';
      const n = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : new THREE.Color(0xffffff), map: m.map || null,
        roughness: LOOK.rough, metalness: 0, envMapIntensity: LOOK.env, side: THREE.DoubleSide, transparent: m.opacity < 1, opacity: m.opacity });
      if (n.map) { n.map.encoding = THREE.sRGBEncoding; n.map.anisotropy = R.capabilities.getMaxAnisotropy(); n.color.set(/Oak/i.test(nm) ? LOOK.wood : 0xffffff); }
      if (/Hinge|nickel|Aluminium/i.test(nm)) { n.metalness = 0.6; n.roughness = 0.32; }
      if (/Mirror/i.test(nm)) { n.color.set(0xc9d3d8); n.metalness = 0.2; n.roughness = 0.08; }
      if (/LED/i.test(nm)) { n.emissive = new THREE.Color(0xffe2a8); n.emissiveIntensity = 0.9; }
      n.name = nm; n.userData.oak = /Oak/i.test(nm); n.userData.hw = /Hafele|Hinge|Aluminium|screw/i.test(nm);
      matCache.set(m, n); return n;
    }
    const xrCache = new Map();
    function xr(m) {
      if (xrCache.has(m)) return xrCache.get(m);
      const n = m.clone(); n.transparent = true; n.opacity = 0.2; n.depthWrite = false; xrCache.set(m, n); return n;
    }
    const hwCache = new Map();
    function hwx(m) {
      if (hwCache.has(m)) return hwCache.get(m);
      const n = m.clone(); n.color = new THREE.Color(/roller|polyamide/i.test(m.name) ? 0x2f3236 : 0x7d858c);
      n.metalness = 0.55; n.roughness = 0.35; n.emissive = new THREE.Color(0x1b1d20); hwCache.set(m, n); return n;
    }
    function boxSL(obj) { return new THREE.Box3().setFromObject(obj).applyMatrix4(rootInv); }
    const RX_SLIDE = /^SLIDING[ _]DOOR/i, RX_DOOR = /^DOOR([ _]|$)/i;
    const RX_BOX = /^HO[ _]BOX/;
    function isMoverName(n) { return RX_SLIDE.test(n) || RX_DOOR.test(n) || RX_BOX.test(n) || (/DRAWER/.test(n) && !/KIT|CHEST/.test(n)); }
    function setup(sc) {
      root = sc; wrap.add(root);
      const strip = [];
      root.traverse(x => { if (x.isLine || x.isLineSegments || x.isPoints || x.isCamera) strip.push(x); });
      strip.forEach(x => x.parent && x.parent.remove(x));
      root.updateMatrixWorld(true);
      const wb = new THREE.Box3().setFromObject(root), wc = wb.getCenter(new THREE.Vector3());
      root.position.x -= wc.x; root.position.z -= wc.z; root.position.y -= wb.min.y;
      root.updateMatrixWorld(true);
      rootInv.copy(root.matrixWorld).invert();
      P = boxSL(root);
      root.traverse(x => {
        if (!x.isMesh) return;
        x.castShadow = x.receiveShadow = true;
        x.material = Array.isArray(x.material) ? x.material.map(conv) : conv(x.material);
        x.userData.base = x.material; meshes.push(x);
      });
      root.traverse(x => {
        if (!x.name || !isMoverName(x.name) || !x.children.length) return;
        let p = x.parent; while (p) { if (p.userData.mover) return; p = p.parent; }
        x.userData.mover = true; movers.push(makeMover(x));
      });
      const inMover = new Set(); movers.forEach(m => m.node.traverse(x => inMover.add(x)));
      meshes.forEach(ms => {
        const oak = [].concat(ms.material).some(m => m.userData.oak);
        if (!oak) return;
        const mv = movers.find(m => m.set.has(ms));
        const b = boxSL(ms), mm = v => v * IN;
        if (mv) {
          if (mv.type !== 'drawer') { ms.userData.front = true; return; }
          const a = mv.axis, s = mv.sign, mb = mv.box;
          const thick = mm(b.max[a] - b.min[a]);
          const outer = s < 0 ? mm(b.min[a] - mb.min[a]) : mm(mb.max[a] - b.max[a]);
          if (thick <= 22 && outer <= 4) ms.userData.front = true;
        } else if (!o.key.startsWith('BED_6FT')) {
          const ty = mm(b.max.y - b.min.y), off = mm(b.min.y - P.min.y);
          if (ty <= 20 && off <= 6 && mm(b.max.x - b.min.x) > 100 && mm(b.max.z - b.min.z) > 100) ms.userData.front = true;
        }
      });
      const sph = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
      radius = sph.radius; center.copy(sph.center); center.y -= radius * 0.1;
      dist = td = fitDist();
      placeSun(); contactShadow();
      Object.assign(sun.shadow.camera, { left: -radius * 1.6, right: radius * 1.6, top: radius * 1.6, bottom: -radius * 1.6, near: 0.1, far: radius * 8 });
      sun.shadow.camera.updateProjectionMatrix();
      buildDims(); paint();
      if (prog) prog.remove();
      o.onReady && o.onReady({ movers: movers.length, doors: movers.filter(m => m.type !== 'drawer').length });
    }
    function placeSun() {
      const s = LOOK.sun; sun.position.set(center.x + radius * s[0], radius * s[1], center.z + radius * s[2]); sun.target.position.copy(center);
    }
    let contact = null;
    function contactShadow() {
      const b = new THREE.Box3().setFromObject(root), w = b.max.x - b.min.x, d = b.max.z - b.min.z, pad = Math.max(w, d) * 0.35;
      const N = 256, cv2 = document.createElement('canvas'); cv2.width = cv2.height = N;
      const x = cv2.getContext('2d'), sx = N / (w + pad * 2), sz = N / (d + pad * 2);
      x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
      x.filter = `blur(${Math.round(N * 0.045)}px)`; x.fillStyle = '#fff';
      x.fillRect(pad * sx, pad * sz, w * sx, d * sz);
      const tex = new THREE.CanvasTexture(cv2);
      contact = new THREE.Mesh(new THREE.PlaneGeometry(w + pad * 2, d + pad * 2),
        new THREE.MeshBasicMaterial({ color: 0x2a2118, alphaMap: tex, transparent: true, opacity: LOOK.contact, depthWrite: false }));
      contact.rotation.x = -Math.PI / 2; contact.position.set((b.min.x + b.max.x) / 2, 0.001, (b.min.z + b.max.z) / 2); contact.renderOrder = -1;
      S.add(contact);
    }
    function makeMover(node) {
      const set = new Set(); node.traverse(x => set.add(x));
      const box = boxSL(node), rel0 = rootInv.clone().multiply(node.matrixWorld);
      const m = { node, set, box, rel0, c: 0, t: 0, axis: 'y', sign: -1 };
      const n = node.name;
      if (RX_SLIDE.test(n)) {
        m.type = 'slide';
        const others = []; root.traverse(x => { if (x !== node && !set.has(x) && RX_SLIDE.test(x.name || '')) others.push(boxSL(x)); });
        const front = others.every(b => box.min.y <= b.min.y);
        m.amount = front ? (box.max.x - box.min.x) - 40 / IN : 0;
      } else if (RX_DOOR.test(n)) {
        m.type = 'door';
        const cups = []; node.traverse(x => { if (/HINGE[ _]CUP/i.test(x.name || '')) cups.push(boxSL(x).getCenter(new THREE.Vector3()).x); });
        const cx = (box.min.x + box.max.x) / 2, hx = cups.length ? cups.reduce((a, b) => a + b, 0) / cups.length : box.min.x;
        m.left = hx < cx; m.pivot = new THREE.Vector3(m.left ? box.min.x : box.max.x, box.max.y, 0);
        m.angle = (m.left ? -1 : 1) * 100 * D2R;
      } else {
        m.type = 'drawer';
        if (RX_BOX.test(n)) {
          m.axis = 'x'; m.sign = (box.min.x + box.max.x) / 2 > (P.min.x + P.max.x) / 2 ? 1 : -1;
          m.amount = (box.max.x - box.min.x) * 0.8; node.matrixAutoUpdate = false; return m;
        }
        let slide = null; node.traverse(x => { if (!slide && /HAFELE.*(DRW|CAB)/i.test(x.name || '')) slide = boxSL(x); });
        if (slide && (slide.max.x - slide.min.x) > (slide.max.y - slide.min.y)) {
          m.axis = 'x'; m.sign = (box.min.x + box.max.x) / 2 > (P.min.x + P.max.x) / 2 ? 1 : -1;
        }
        const depth = box.max[m.axis] - box.min[m.axis];
        m.amount = depth * 0.72;
      }
      node.matrixAutoUpdate = false;
      return m;
    }
    const _T = new THREE.Matrix4(), _A = new THREE.Matrix4(), _B = new THREE.Matrix4(), _M = new THREE.Matrix4();
    function applyMover(m) {
      const c = m.c;
      if (m.type === 'door') {
        _A.makeTranslation(m.pivot.x, m.pivot.y, 0); _B.makeRotationZ(m.angle * c); _T.multiplyMatrices(_A, _B);
        _A.makeTranslation(-m.pivot.x, -m.pivot.y, 0); _T.multiply(_A);
      } else if (m.type === 'slide') { _T.makeTranslation(m.amount * c, 0, 0); }
      else { const v = m.amount * c * m.sign; _T.makeTranslation(m.axis === 'x' ? v : 0, m.axis === 'y' ? v : 0, 0); }
      _M.copy(root.matrixWorld).multiply(_T).multiply(m.rel0);
      _A.copy(m.node.parent.matrixWorld).invert();
      m.node.matrix.multiplyMatrices(_A, _M); m.node.matrixWorldNeedsUpdate = true;
    }
    function paint() {
      meshes.forEach(ms => {
        let mats = [].concat(ms.userData.base);
        if (st.finish === 'two' && ms.userData.front) mats = mats.map(m => (m.userData.oak ? whiteMat : m));
        if (st.xray) mats = mats.map(m => (m.userData.hw ? hwx(m) : xr(m)));
        ms.material = Array.isArray(ms.userData.base) ? mats : mats[0];
        ms.castShadow = !st.xray || [].concat(ms.userData.base).some(m => m.userData.hw);
      });
    }
    function buildDims() {
      dimG.clear(); labels.forEach(l => l.el.remove()); labels.length = 0;
      const b = new THREE.Box3().setFromObject(root), off = radius * 0.08;
      const mat = new THREE.LineBasicMaterial({ color: 0x5a3b26 });
      const seg = (a, c) => { const g = new THREE.BufferGeometry().setFromPoints([a, c]); dimG.add(new THREE.Line(g, mat)); };
      const tick = 0.03;
      const W = [new THREE.Vector3(b.min.x, 0.002, b.max.z + off), new THREE.Vector3(b.max.x, 0.002, b.max.z + off)];
      const H = [new THREE.Vector3(b.max.x + off, 0, b.max.z), new THREE.Vector3(b.max.x + off, b.max.y, b.max.z)];
      const Dd = [new THREE.Vector3(b.max.x + off, 0.002, b.min.z), new THREE.Vector3(b.max.x + off, 0.002, b.max.z)];
      [W, H, Dd].forEach(([a, c]) => seg(a, c));
      seg(W[0].clone().add(new THREE.Vector3(0, 0, -tick)), W[0].clone().add(new THREE.Vector3(0, 0, tick)));
      seg(W[1].clone().add(new THREE.Vector3(0, 0, -tick)), W[1].clone().add(new THREE.Vector3(0, 0, tick)));
      seg(H[0].clone().add(new THREE.Vector3(-tick, 0, 0)), H[0].clone().add(new THREE.Vector3(tick, 0, 0)));
      seg(H[1].clone().add(new THREE.Vector3(-tick, 0, 0)), H[1].clone().add(new THREE.Vector3(tick, 0, 0)));
      const d = o.dims, L = o.dimLabels || ['W', 'D', 'H'];
      [[W, `${L[0]} ${d[0] ?? '—'}`], [Dd, `${L[1]} ${d[1] ?? '—'}`], [H, `${L[2]} ${d[2] ?? '—'}`]].forEach(([pp, t]) => {
        const e = document.createElement('span'); e.className = 'v-dim'; e.textContent = t; el.appendChild(e);
        labels.push({ el: e, p: pp[0].clone().lerp(pp[1], 0.5) });
      });
      dimG.visible = st.dims;
    }
    const _v = new THREE.Vector3();
    function placeLabels(w, h) {
      labels.forEach(l => {
        _v.copy(l.p).project(C);
        const vis = st.dims && _v.z < 1;
        l.el.style.display = vis ? '' : 'none';
        if (vis) l.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w}px,${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%)`;
      });
    }
    function fitDist() {
      const v = C.fov / 2 * D2R, h = Math.atan(Math.tan(v) * C.aspect);
      return radius / Math.sin(Math.min(v, h)) * 1.12;
    }
    let userZoom = false;
    function size() {
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      R.setSize(r.width, r.height, false); C.aspect = r.width / r.height; C.updateProjectionMatrix();
      if (root && !userZoom) td = fitDist();
    }
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const cv = R.domElement;
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); idle = 0; });
    cv.addEventListener('pointermove', e => {
      if (!drag) { hover(e); return; }
      const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy);
      ty -= dx * 0.008; tp = Math.max(-0.05, Math.min(1.35, tp + dy * 0.005)); drag = [e.clientX, e.clientY];
      if (moved > 4) o.onChange && o.onChange({ view: -1 });
    });
    cv.addEventListener('pointerup', e => { if (drag && moved < 5) pick(e); drag = null; });
    cv.addEventListener('pointercancel', () => { drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY * 0.0012); }, { passive: false });
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function hit(e) {
      if (!root) return null;
      const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, C);
      const h = ray.intersectObject(root, true).find(i => !st.xray || [].concat(i.object.material).some(m => m.opacity > 0.5));
      return h ? movers.find(m => m.set.has(h.object)) : null;
    }
    function hover(e) { cv.style.cursor = hit(e) ? 'pointer' : 'grab'; }
    function pick(e) { const m = hit(e); if (m) { m.t = m.t ? 0 : 1; idle = 0; o.onChange && o.onChange({ open: movers.some(x => x.t) }); } }
    function zoom(k) { userZoom = true; td = Math.max(radius * 1.2, Math.min(radius * 8, td * (1 + k))); idle = 0; }
    function loop() {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      idle++; if (!drag && idle > 420 && !calm && !movers.some(m => m.t)) ty += 0.0025;
      if (!isFinite(td)) td = isFinite(dist) ? dist : 6;
      yaw += (ty - yaw) * 0.1; pitch += (tp - pitch) * 0.1; dist += (td - dist) * 0.1; if (!isFinite(dist)) dist = td;
      C.position.set(center.x + Math.sin(yaw) * Math.cos(pitch) * dist, center.y + Math.sin(pitch) * dist, center.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      C.lookAt(center);
      if (root) {
        wrap.scale.x += ((st.mirror ? -1 : 1) - wrap.scale.x) * 0.25;
        if (Math.abs(wrap.scale.x - (st.mirror ? -1 : 1)) < 0.01) wrap.scale.x = st.mirror ? -1 : 1;
        S.updateMatrixWorld();
        movers.forEach(m => { m.c += (m.t - m.c) * (calm ? 1 : 0.09); if (Math.abs(m.t - m.c) < 0.001) m.c = m.t; applyMover(m); });
      }
      R.render(S, C);
      const r = el.getBoundingClientRect(); placeLabels(r.width, r.height);
    }
    loop();
    const VIEWS = [[-35, 14], [0, 6], [90, 6], [180, 8], [-20, 62]];
    return {
      setFinish(f) { st.finish = f; paint(); },
      setXray(v) { st.xray = v; paint(); },
      setDims(v) { st.dims = v; dimG.visible = v; },
      setMirror(v) { st.mirror = v; },
      setOpen(v) { movers.forEach(m => (m.t = v ? 1 : 0)); idle = 0; },
      isOpen() { return movers.some(m => m.t); },
      setView(i) {
        const v = VIEWS[i]; let a = v[0] * D2R;
        while (a - ty > Math.PI) a -= 2 * Math.PI; while (ty - a > Math.PI) a += 2 * Math.PI;
        ty = a; tp = v[1] * D2R; idle = 0;
      },
      zoom,
      tune(t) {
        Object.assign(LOOK, t); R.toneMapping = TONES[LOOK.tone]; R.toneMappingExposure = LOOK.exposure; hemi.intensity = LOOK.hemi; sun.intensity = LOOK.key; fill.intensity = LOOK.fill;
        if (root) placeSun(); matCache.forEach(n => (n.needsUpdate = true));
        ground.material.opacity = LOOK.shadow; if (contact) contact.material.opacity = LOOK.contact;
        matCache.forEach(n => { n.envMapIntensity = LOOK.env; if (!n.userData.hw && !/Mirror/i.test(n.name)) n.roughness = LOOK.rough; if (n.map && n.userData.oak) n.color.set(LOOK.wood); });
        return LOOK;
      },
      debug() {
        const mats = new Set(); meshes.forEach(ms => [].concat(ms.material).forEach(m => mats.add(`${m.name}|op${m.opacity}|tr${m.transparent}`)));
        return { movers: movers.map(m => ({ n: m.node.name, type: m.type, t: m.t, c: +m.c.toFixed(2), axis: m.axis, sign: m.sign, amt: +(m.amount * IN).toFixed(0) })),
          fronts: meshes.filter(m => m.userData.front).length, meshes: meshes.length, mats: [...mats],
          cam: { dist: +dist.toFixed(2), td: +td.toFixed(2), fit: +fitDist().toFixed(2), radius: +radius.toFixed(2), aspect: +C.aspect.toFixed(2), userZoom } };
      },
      dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); labels.forEach(l => l.el.remove()); R.dispose(); R.forceContextLoss(); R.domElement.remove(); }
    };
  }
  window.BeginViewer = BeginViewer;
})();
