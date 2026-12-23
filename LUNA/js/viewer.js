(function () {
  const D2R = Math.PI / 180, IN = 25.4;
  const WHITE = 0xf4f3ef;
  function LunaViewer(el, opts) {
    const o = Object.assign({ key: null, dims: [0, 0, 0], onReady: null, onChange: null }, opts);
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.outputEncoding = THREE.sRGBEncoding;
    const LOOK = Object.assign({ tone: 'aces', exposure: 0.9, env: 0.28, hemi: 0.32, key: 1.8, fill: 0.16, shadow: 0.28, contact: 0.55, rough: 0.6, wood: 0xeaf8ff,
      edge: 0x5c5850, edgeOpacity: 0.75, sun: [-2.2, 3.0, 1.4] }, opts && opts.look);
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
    const st = { finish: 'o1', xray: false, dims: true, peg: true };
    const flat = new Set();
    let peg = null;
    let root = null, rootInv = new THREE.Matrix4(), movers = [], meshes = [], radius = 1, center = new THREE.Vector3(), hasOak = false, baskets = [];
    let yaw = 35 * D2R, pitch = 14 * D2R, dist = 6, ty = yaw, tp = pitch, td = dist, idle = 0, drag = null, moved = 0, raf = 0, alive = true;
    const labels = [];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prog = el.querySelector('.v-load');
    let spec = null;
    fetch(`models/${o.key}.json?v=20261218h`).then(r => r.json()).then(j => {
      spec = j;
      new THREE.ColladaLoader().load(`models/${o.key}.dae`, col => { if (alive) setup(col.scene); },
        x => { if (prog && x.total) prog.textContent = `กำลังโหลดโมเดล ${Math.round(x.loaded / x.total * 100)}%`; },
        e => { if (prog) prog.textContent = 'โหลดโมเดลไม่สำเร็จ'; console.error(e); });
    }).catch(e => { if (prog) prog.textContent = 'โหลดข้อมูลชิ้นส่วนไม่สำเร็จ'; console.error(e); });
    const PO = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    const matCache = new Map(), whiteMat = new THREE.MeshStandardMaterial(Object.assign({ color: WHITE, roughness: LOOK.rough, side: THREE.DoubleSide, envMapIntensity: LOOK.env }, PO));
    const edgeMat = new THREE.LineBasicMaterial({ color: LOOK.edge, transparent: true, opacity: LOOK.edgeOpacity });
    const edges = [];
    function conv(m) {
      if (matCache.has(m)) return matCache.get(m);
      const nm = m.name || '';
      const n = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : new THREE.Color(0xffffff), map: m.map || null,
        roughness: LOOK.rough, metalness: 0, envMapIntensity: LOOK.env, side: THREE.DoubleSide, transparent: m.opacity < 1, opacity: m.opacity, ...PO });
      const oak = /OAK/i.test(nm);
      if (n.map) { n.map.encoding = THREE.sRGBEncoding; n.map.anisotropy = R.capabilities.getMaxAnisotropy(); n.color.set(oak ? LOOK.wood : 0xffffff); }
      if (/Hinge|nickel|Aluminium|Aluminum|steel|slide_rail/i.test(nm)) { n.metalness = 0.6; n.roughness = 0.32; }
      if (/Glass/i.test(nm)) { n.transparent = true; n.opacity = Math.min(n.opacity, 0.35); n.roughness = 0.05; n.metalness = 0.1; n.depthWrite = false; }
      n.name = nm; n.userData.oak = oak; n.userData.hw = /Hafele|Hinge|Aluminium|screw|slide|roller|wheel|pivot/i.test(nm);
      if (oak) hasOak = true;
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
      root.traverse(x => {
        if (!x.isMesh) return;
        x.castShadow = x.receiveShadow = true;
        x.material = Array.isArray(x.material) ? x.material.map(conv) : conv(x.material);
        if (Array.isArray(x.material) && x.material.some(m => /Glass/i.test(m.name)) && x.material.some(m => !/Glass/i.test(m.name))) {
          const solid = x.material.find(m => !/Glass/i.test(m.name));
          x.material = x.material.map(m => (/Glass/i.test(m.name) ? solid : m));
        }
        x.userData.base = x.material; meshes.push(x);
      });
      meshes.forEach(x => {
        if (!x.geometry || [].concat(x.material).every(m => /Glass/i.test(m.name))) return;
        x.geometry.computeBoundingBox(); const s = x.geometry.boundingBox.getSize(new THREE.Vector3());
        if (Math.max(s.x, s.y, s.z) * IN * (x.getWorldScale(new THREE.Vector3()).x || 1) < 25) return;
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(x.geometry, 28), edgeMat); l.raycast = () => {}; l.renderOrder = 1;
        x.add(l); edges.push(l);
      });
      const byIdx = new Map();
      root.traverse(x => {
        const mm = /^LM(\d+)_\d+$/.exec(x.name || ''); if (!mm) return;
        let p = x.parent; while (p) { if (/^LM\d+_\d+$/.test(p.name || '')) return; p = p.parent; }
        const i = +mm[1]; if (!byIdx.has(i)) byIdx.set(i, []); byIdx.get(i).push(x);
      });
      (spec.movers || []).forEach((sp, i) => { const nodes = byIdx.get(i); if (nodes && nodes.length) movers.push(makeMover(sp, nodes)); });
      movers.filter(m => m.type === 'tilt').forEach(m => m.nodes.forEach(n => n.traverse(x => {
        if (!/PLIM/i.test(x.name || '') || baskets.some(b => b.node === x || x.parent && b.set.has(x))) return;
        const set = new Set(); x.traverse(y => set.add(y));
        const box = new THREE.Box3().setFromObject(x).applyMatrix4(rootInv);
        baskets.push({ node: x, set, mover: m, k: 0, t: 0, rel0: rootInv.clone().multiply(x.matrixWorld), bc: box.getCenter(new THREE.Vector3()), minz: box.min.z, h: box.max.z - box.min.z });
      })));
      baskets.forEach(b => { b.node.matrixAutoUpdate = false; b.open = moverMat(b.mover, 1, new THREE.Matrix4()); b.q = new THREE.Quaternion().setFromRotationMatrix(b.open); });
      findPeg();
      if (spec.whiteFlat) meshes.forEach(x => {
        if (![].concat(x.userData.base).some(m => m.userData.oak)) return;
        const s = new THREE.Box3().setFromObject(x).applyMatrix4(rootInv).getSize(new THREE.Vector3());
        if (s.z * 25.4 < 40 && s.x * 25.4 > 300 && s.y * 25.4 > 200) flat.add(x);
      });
      const sph = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
      radius = sph.radius; center.copy(sph.center); center.y -= radius * 0.1;
      dist = td = fitDist();
      placeSun(); contactShadow();
      Object.assign(sun.shadow.camera, { left: -radius * 1.6, right: radius * 1.6, top: radius * 1.6, bottom: -radius * 1.6, near: 0.1, far: radius * 8 });
      sun.shadow.camera.updateProjectionMatrix();
      buildDims(); paint();
      if (prog) prog.remove();
      idle = 3;
      o.onReady && o.onReady({ movers: movers.length, wanted: (spec.movers || []).length, hasOak, baskets: baskets.length, hasPeg: !!peg });
    }
    function findPeg() {
      const box = x => new THREE.Box3().setFromObject(x).applyMatrix4(rootInv);
      const mm = v => v * 25.4;
      const boards = meshes.filter(x => { const s = box(x).getSize(new THREE.Vector3()); return mm(s.x) > 380 && mm(s.x) < 480 && mm(s.z) > 380 && mm(s.z) < 480 && mm(s.y) < 8 && !movers.some(m => m.set.has(x)); });
      if (!boards.length) return;
      const zone = new THREE.Box3(); boards.forEach(b => zone.union(box(b)));
      const top = root.getObjectByName('SketchUp') || root;
      const nodes = top.children.filter(c => {
        if (movers.some(m => m.set.has(c))) return false;
        const b = box(c), s = b.getSize(new THREE.Vector3());
        if (b.isEmpty() || (mm(s.x) > 800 && !(mm(s.y) > 50 && mm(s.z) > 300))) return false;
        return b.min.z > zone.min.z - 20 / 25.4 && b.max.z < zone.max.z + 20 / 25.4 && b.min.x > zone.min.x - 5 / 25.4 && b.max.x < zone.max.x + 5 / 25.4;
      });
      const back = new Set(meshes.filter(x => {
        if (![].concat(x.userData.base).some(m => m.userData.oak)) return false;
        const b = box(x), s = b.getSize(new THREE.Vector3());
        return mm(s.y) < 20 && b.min.y > zone.min.y - 1 && Math.abs(b.min.z - zone.min.z) < 30 / 25.4 && mm(s.x) > 800;
      }));
      if (nodes.length) peg = { nodes, back };
    }
    function placeSun() {
      const s = LOOK.sun; sun.position.set(center.x + radius * s[0], radius * s[1], center.z + radius * s[2]); sun.target.position.copy(center);
    }
    let contact = null;
    function contactShadow() {
      const b = new THREE.Box3().setFromObject(root), w = b.max.x - b.min.x, d = b.max.z - b.min.z, pad = Math.max(w, d) * 0.35;
      const N = 256, cv2 = document.createElement('canvas'); cv2.width = cv2.height = N;
      const x = cv2.getContext('2d'), sx = N / (w + pad * 2), sz = N / (d + pad * 2);
      x.filter = `blur(${Math.round(N * 0.045)}px)`; x.fillStyle = '#fff';
      x.fillRect(pad * sx, pad * sz, w * sx, d * sz);
      const tex = new THREE.CanvasTexture(cv2);
      contact = new THREE.Mesh(new THREE.PlaneGeometry(w + pad * 2, d + pad * 2),
        new THREE.MeshBasicMaterial({ color: 0x2a2118, alphaMap: tex, transparent: true, opacity: LOOK.contact, depthWrite: false }));
      contact.rotation.x = -Math.PI / 2; contact.position.set((b.min.x + b.max.x) / 2, 0.001, (b.min.z + b.max.z) / 2); contact.renderOrder = -1;
      S.add(contact);
    }
    function makeMover(sp, nodes) {
      const D = new THREE.Matrix4().fromArray(sp.m);
      const q = new THREE.Quaternion(), t = new THREE.Vector3(), s = new THREE.Vector3();
      D.decompose(t, q, s);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      const m = { type: sp.type, nodes, set: new Set(), c: 0, t: 0, ang: 0, t0: t.clone() };
      nodes.forEach(n => { n.traverse(x => m.set.add(x)); n.userData.rel0 = rootInv.clone().multiply(n.matrixWorld); n.matrixAutoUpdate = false; });
      if (ang > 1e-3) {
        const sgn = q.w < 0 ? -1 : 1, k = Math.sin(ang / 2);
        const u = new THREE.Vector3(q.x * sgn / k, q.y * sgn / k, q.z * sgn / k).normalize();
        const tpar = u.clone().multiplyScalar(u.dot(t)), tperp = t.clone().sub(tpar);
        const p = tperp.clone().add(u.clone().cross(tperp).multiplyScalar(1 / Math.tan(ang / 2))).multiplyScalar(0.5);
        Object.assign(m, { ang, u, p, tpar });
      }
      return m;
    }
    const _T = new THREE.Matrix4(), _A = new THREE.Matrix4(), _B = new THREE.Matrix4(), _M = new THREE.Matrix4();
    function moverMat(m, c, out) {
      if (m.ang) {
        const a = new THREE.Matrix4(), b = new THREE.Matrix4();
        out.makeTranslation(m.p.x + m.tpar.x * c, m.p.y + m.tpar.y * c, m.p.z + m.tpar.z * c);
        out.multiply(b.makeRotationAxis(m.u, m.ang * c)).multiply(a.makeTranslation(-m.p.x, -m.p.y, -m.p.z));
      } else out.makeTranslation(m.t0.x * c, m.t0.y * c, m.t0.z * c);
      return out;
    }
    function setWorld(n, slMat, rel0) {
      _M.copy(root.matrixWorld).multiply(slMat).multiply(rel0);
      _A.copy(n.parent.matrixWorld).invert();
      n.matrix.multiplyMatrices(_A, _M); n.matrixWorldNeedsUpdate = true;
    }
    function applyMover(m) {
      moverMat(m, m.c, _T);
      m.nodes.forEach(n => { setWorld(n, _T, n.userData.rel0); n.updateMatrixWorld(true); });
    }
    const LIFT = 470 / IN, FRONT = -330 / IN;
    const _P = new THREE.Vector3(), _Q = new THREE.Quaternion(), _U = new THREE.Vector3(), _K = new THREE.Matrix4();
    function applyBasket(b) {
      if (b.k <= 0) { _K.copy(moverMat(b.mover, b.mover.c, _K)); setWorld(b.node, _K, b.rel0); return; }
      const up = _U.set(0, 0, LIFT).applyQuaternion(b.q);
      const p1 = b.bc.clone().applyMatrix4(b.open).add(up);
      if (b.k <= 0.5) {
        const s = ease(b.k / 0.5);
        _K.makeTranslation(up.x * s, up.y * s, up.z * s).multiply(b.open);
      } else {
        const s = ease((b.k - 0.5) / 0.5);
        const p2 = new THREE.Vector3(b.bc.x, FRONT, b.bc.z - b.minz);
        const mid = new THREE.Vector3((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, Math.max(p1.z, p2.z) + 60 / IN);
        _P.copy(p1).multiplyScalar((1 - s) * (1 - s)).addScaledVector(mid, 2 * s * (1 - s)).addScaledVector(p2, s * s);
        _Q.copy(b.q).slerp(new THREE.Quaternion(), s);
        _K.makeRotationFromQuaternion(_Q).setPosition(_P);
        _K.multiply(_A.makeTranslation(-b.bc.x, -b.bc.y, -b.bc.z));
      }
      setWorld(b.node, _K, b.rel0);
    }
    const ease = s => s * s * (3 - 2 * s);
    function paint() {
      edges.forEach(l => (l.visible = !st.xray));
      meshes.forEach(ms => {
        let mats = [].concat(ms.userData.base);
        if (st.finish === 'o1' || flat.has(ms) || (st.peg && peg && peg.back.has(ms))) mats = mats.map(m => (m.userData.oak ? whiteMat : m));
        if (st.xray) mats = mats.map(m => (m.userData.hw ? hwx(m) : xr(m)));
        ms.material = Array.isArray(ms.userData.base) ? mats : mats[0];
        ms.castShadow = !st.xray || [].concat(ms.userData.base).some(m => m.userData.hw);
      });
    }
    function buildDims() {
      dimG.clear(); labels.forEach(l => l.el.remove()); labels.length = 0;
      const b = new THREE.Box3().setFromObject(root), off = radius * 0.08;
      const mat = new THREE.LineBasicMaterial({ color: 0x5a5a55 });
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
      const d = o.dims;
      [[W, `W ${d[0] / 10} cm`], [Dd, `D ${d[1] / 10} cm`], [H, `H ${d[2] / 10} cm`]].forEach(([pp, t]) => {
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
    cv.addEventListener('pointerup', e => { if (drag && moved < 5) pick(e); drag = null; idle = 0; });
    cv.addEventListener('pointercancel', () => { drag = null; idle = 0; });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY * 0.0012); }, { passive: false });
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function hit(e) {
      if (!root) return null;
      const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, C);
      const h = ray.intersectObject(root, true).find(i => !st.xray || [].concat(i.object.material).some(m => m.opacity > 0.5));
      if (!h) return null;
      const b = baskets.find(x => x.set.has(h.object));
      if (b && (b.k > 0 || b.mover.c > 0.98)) return { basket: b };
      const m = movers.find(x => x.set.has(h.object));
      return m ? { mover: m } : null;
    }
    function hover(e) { cv.style.cursor = hit(e) ? 'pointer' : 'grab'; }
    function changed() { o.onChange && o.onChange({ open: movers.some(x => x.t), basketsOut: baskets.some(b => b.t) }); }
    function pick(e) {
      const h = hit(e); if (!h) return;
      if (h.basket) h.basket.t = h.basket.t ? 0 : 1;
      else {
        const m = h.mover; m.t = m.t ? 0 : 1;
        if (!m.t) baskets.forEach(b => { if (b.mover === m) b.t = 0; });
        if (m.t && m.type === 'slide') movers.forEach(x => { if (x !== m && x.type === 'slide') x.t = 0; });
      }
      idle = 0; changed();
    }
    function zoom(k) { userZoom = true; td = Math.max(radius * 1.2, Math.min(radius * 8, td * (1 + k))); idle = 0; }
    const SPIN = 0.15;
    let last = performance.now();
    function loop() {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      const now = performance.now(), dt = Math.min(0.4, (now - last) / 1000); last = now; idle += dt;
      if (root && !drag && idle > 4 && !calm && !movers.some(m => m.t) && !baskets.some(b => b.t)) ty += SPIN * dt;
      if (!isFinite(td)) td = isFinite(dist) ? dist : 6;
      const n60 = dt * 60, cam = 1 - Math.pow(0.9, n60), door = 1 - Math.pow(0.91, n60);
      yaw += (ty - yaw) * cam; pitch += (tp - pitch) * cam; dist += (td - dist) * cam; if (!isFinite(dist)) dist = td;
      C.position.set(center.x + Math.sin(yaw) * Math.cos(pitch) * dist, center.y + Math.sin(pitch) * dist, center.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      C.lookAt(center);
      if (root) {
        S.updateMatrixWorld();
        movers.forEach(m => {
          const hold = baskets.some(b => b.mover === m && (b.t || b.k > 0.001));
          const tgt = hold ? 1 : m.t;
          m.c += (tgt - m.c) * (calm ? 1 : door); if (Math.abs(tgt - m.c) < 0.001) m.c = tgt; applyMover(m);
        });
        baskets.forEach(b => {
          if (b.mover.c >= 0.999 || b.k > 0) { const d = b.t - b.k, step = calm ? 1 : 0.022 * n60; b.k = Math.abs(d) < step ? b.t : b.k + Math.sign(d) * step; }
          applyBasket(b);
        });
      }
      R.render(S, C);
      const r = el.getBoundingClientRect(); placeLabels(r.width, r.height);
    }
    loop();
    const VIEWS = [[35, 14], [0, 6], [90, 6], [180, 8], [20, 62]];
    return {
      setFinish(f) { st.finish = f; paint(); },
      setXray(v) { st.xray = v; paint(); },
      setPeg(v) { st.peg = v; if (peg) peg.nodes.forEach(n => (n.visible = v)); paint(); },
      setDims(v) { st.dims = v; dimG.visible = v; },
      setOpen(v) { let s = 0; movers.forEach(m => (m.t = v && !(m.type === 'slide' && s++) ? 1 : 0)); if (!v) baskets.forEach(b => (b.t = 0)); idle = 0; },
      setBaskets(v) { baskets.forEach(b => { b.t = v ? 1 : 0; if (v) b.mover.t = 1; }); idle = 0; },
      basketsOut() { return baskets.some(b => b.t); },
      isOpen() { return movers.some(m => m.t); },
      setView(i) {
        const v = VIEWS[i]; let a = v[0] * D2R;
        while (a - ty > Math.PI) a -= 2 * Math.PI; while (ty - a > Math.PI) a += 2 * Math.PI;
        ty = a; tp = v[1] * D2R; idle = 0;
      },
      zoom,
      root: () => root,
      debug() {
        const mats = new Set(); meshes.forEach(ms => [].concat(ms.material).forEach(m => mats.add(m.name)));
        return { movers: movers.map(m => ({ type: m.type, nodes: m.nodes.map(n => n.name), ang: +(m.ang / D2R).toFixed(1), c: +m.c.toFixed(2) })),
          wanted: spec && spec.movers.length, meshes: meshes.length, hasOak, mats: [...mats] };
      },
      dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); labels.forEach(l => l.el.remove()); S.traverse(x => { if (x.geometry) x.geometry.dispose(); }); R.dispose(); R.forceContextLoss(); R.domElement.remove(); }
    };
  }
  window.LunaViewer = LunaViewer;
})();
