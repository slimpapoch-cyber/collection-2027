(function () {
  const IN = 25.4, WHITE = 0xf4f3ef, WALL_H = 2.6, DOOR_H = 2.0, WIN = [0.9, 2.1], T = 0.1;
  const cache = new Map(), matCache = new Map();
  const PO = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.75, envMapIntensity: 0.25 }, o));
  const whiteMat = std(WHITE, { color: new THREE.Color(WHITE), roughness: 0.48, envMapIntensity: 0.4, side: THREE.DoubleSide, ...PO }), edgeMat = new THREE.LineBasicMaterial({ color: 0x5c5850, transparent: true, opacity: 0.32 });
  const isGlass = m => /Glass/i.test(m.name);
  function conv(m) {
    if (matCache.has(m)) return matCache.get(m);
    const nm = m.name || '', oak = /OAK/i.test(nm);
    const n = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : new THREE.Color(0xffffff), map: m.map || null, roughness: 0.6, metalness: 0, envMapIntensity: 0.28, side: THREE.DoubleSide, transparent: m.opacity < 1, opacity: m.opacity, ...PO });
    if (n.map) { n.map.encoding = THREE.sRGBEncoding; n.color.set(oak ? 0xeaf8ff : 0xffffff); }
    if (/Hinge|nickel|Aluminium|Aluminum|steel|slide_rail/i.test(nm)) { n.metalness = 0.6; n.roughness = 0.32; }
    if (/Glass/i.test(nm)) { n.transparent = true; n.opacity = Math.min(n.opacity, 0.2); n.roughness = 0.04; n.metalness = 0; n.envMapIntensity = 1.4; n.depthWrite = false; }
    n.name = nm; n.userData.oak = oak; matCache.set(m, n); return n;
  }
  function load(key) {
    if (cache.has(key)) return cache.get(key);
    const pr = new Promise((ok, bad) => new THREE.ColladaLoader().load(`models/${key}.dae`, col => {
      const sc = col.scene, strip = [], meshes = [];
      sc.traverse(x => { if (x.isLine || x.isLineSegments || x.isPoints || x.isCamera) strip.push(x); });
      strip.forEach(x => x.parent && x.parent.remove(x));
      sc.updateMatrixWorld(true);
      const inv = sc.matrixWorld.clone().invert(), mm = x => { const b = new THREE.Box3().setFromObject(x).applyMatrix4(inv); b.min.multiplyScalar(IN); b.max.multiplyScalar(IN); return b; };
      sc.traverse(x => {
        if (!x.isMesh) return;
        x.castShadow = x.receiveShadow = true;
        x.material = Array.isArray(x.material) ? x.material.map(conv) : conv(x.material);
        if (Array.isArray(x.material) && x.material.some(isGlass) && x.material.some(m => !isGlass(m))) { const s = x.material.find(m => !isGlass(m)); x.material = x.material.map(m => isGlass(m) ? s : m); }
        if ([].concat(x.material).every(isGlass)) x.castShadow = false;
        meshes.push(x);
      });
      if (key === 'C9') {
        const z = new THREE.Box3();
        meshes.forEach(x => { const b = mm(x), s = b.getSize(new THREE.Vector3()); if (s.x > 380 && s.x < 480 && s.z > 380 && s.z < 480 && s.y < 8) z.union(b); });
        meshes.forEach(x => { if (![].concat(x.material).some(m => m.userData.oak)) return; const b = mm(x), s = b.getSize(new THREE.Vector3());
          x.userData.stay = (s.z < 40 && s.x > 300 && s.y > 200) || (!z.isEmpty() && s.y < 20 && s.x > 800 && Math.abs(b.min.z - z.min.z) < 30); });
      }
      meshes.forEach(x => {
        if ([].concat(x.material).every(isGlass)) return;
        const s = mm(x).getSize(new THREE.Vector3()); if (Math.max(s.x, s.y, s.z) < 200) return;
        x.add(new THREE.LineSegments(creases(x.geometry, 28), edgeMat));
      });
      const wb = new THREE.Box3().setFromObject(sc);
      sc.position.x -= (wb.min.x + wb.max.x) / 2; sc.position.z -= wb.min.z; sc.position.y -= wb.min.y;
      const g = new THREE.Group(); g.add(sc); ok(g);
    }, undefined, bad));
    cache.set(key, pr); pr.catch(() => cache.delete(key)); return pr;
  }
  function creases(geo, deg) {
    const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, ids = new Map(), pts = [], idx = i => { i = ix ? ix.getX(i) : i; const k = `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`; let v = ids.get(k); if (v === undefined) { v = pts.length; ids.set(k, v); pts.push(new THREE.Vector3().fromBufferAttribute(p, i)); } return v; };
    const edges = new Map(), seen = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), cos = Math.cos(deg * Math.PI / 180), out = [];
    for (let i = 0; i < n; i += 3) {
      const t = [idx(i), idx(i + 1), idx(i + 2)]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
      const f = [...t].sort((x, y) => x - y).join(); if (seen.has(f)) continue; seen.add(f);
      const nr = a.copy(pts[t[1]]).sub(pts[t[0]]).cross(b.copy(pts[t[2]]).sub(pts[t[0]])).normalize().clone();
      for (let k = 0; k < 3; k++) { const x = Math.min(t[k], t[(k + 1) % 3]), y = Math.max(t[k], t[(k + 1) % 3]), key = x * 1e6 + y; let e = edges.get(key); if (!e) edges.set(key, e = { x, y, n: [] }); e.n.push(nr); }
    }
    edges.forEach(e => { if (e.n.length === 1 || e.n.some(v => Math.abs(v.dot(e.n[0])) < cos)) out.push(pts[e.x], pts[e.y]); });
    return new THREE.BufferGeometry().setFromPoints(out);
  }
  let blobT = null;
  function contact(w, d) {
    if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#fff'; x.fillRect(26, 26, 76, 76); blobT = new THREE.CanvasTexture(c); }
    const pad = 128 / 76, m = new THREE.Mesh(new THREE.PlaneGeometry(w * pad, d * pad), contact.m || (contact.m = new THREE.MeshBasicMaterial({ color: 0x2a2118, alphaMap: blobT, transparent: true, opacity: 0.42, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.003; m.renderOrder = -1; return m;
  }
  window.LunaRoom3D = function (el, first, api) {
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.sRGBEncoding;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.86; R.localClippingEnabled = true; R.shadowMap.autoUpdate = false;
    el.prepend(R.domElement);
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
    if (THREE.RoomEnvironment) { const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; pm.dispose(); }
    S.add(new THREE.HemisphereLight(0xfffaf0, 0xa8957a, 0.26));
    const suns = Array.from({ length: 6 }, () => { const l = new THREE.DirectionalLight(0xfff1df, 0.92 / 6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0011;    S.add(l); S.add(l.target); return l; });
    const fill = new THREE.DirectionalLight(0xf3f1ee, 0.3); S.add(fill);
    const room = new THREE.Group(); S.add(room);
    const prog = el.querySelector('.v-load');
    let st = first, walls = [], center = new THREE.Vector3(), span = 4, alive = true, raf = 0, ver = 0, zoomed = false, dirty = 3;
    let yaw = 0.62, pitch = 0.68, dist = 0, ty = yaw, tp = pitch, td = 8, drag = null, last = performance.now(), own = [];
    const wallMat = std(0xded7cb, { roughness: 0.95 }), floorMat = LunaProps.M.floor, trim = std(0xf2f0eb, { roughness: 0.5 }), leafMat = std(0xcfcac1, { transparent: true, opacity: 0.45 }), frameMat = std(0x6d665b);
    const glass = std(0xcfe0e8, { roughness: 0.1, transparent: true, opacity: 0.35 });
    const cube = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
    const drop = () => { own.forEach(o => o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.userData.tmp) { x.material.map.dispose(); x.material.dispose(); } })); own = []; };
    const FR = [[0, 1], [-1, 0], [0, -1], [1, 0]], cur = id => st.items.find(i => i.id === id), groups = new Map();
    const struct = s => JSON.stringify([s.W, s.L, s.door, s.win, s.finish, s.items.map(i => [i.id, i.key, i.opt])]);
    const seat = (o, it) => { o.rotation.y = -it.r * Math.PI / 2; o.position.set((it.x + it.w / 2) / 1000, 0, (it.y + it.h / 2) / 1000); };
    const body = it => new THREE.Box3(new THREE.Vector3(it.x / 1000, 0, it.y / 1000), new THREE.Vector3((it.x + it.w) / 1000, it.s[2] / 1000, (it.y + it.h) / 1000));
    const mark = new THREE.Group(), lineM = new THREE.LineBasicMaterial({ color: 0x1e2428 }), padM = new THREE.MeshBasicMaterial({ color: 0x1e2428, transparent: true, opacity: 0.2, depthWrite: false });
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), lineM), pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), padM), rotB = el.querySelector('.pl-3r');
    pad.rotation.x = -Math.PI / 2; mark.add(frame, pad); mark.visible = false; S.add(mark);
    function select() {
      const it = cur(st.sel); mark.visible = !!it; if (rotB) rotB.hidden = !it; dirty = 3; if (!it) return;
      const q = body(it), s = q.getSize(new THREE.Vector3()), m = q.getCenter(new THREE.Vector3());
      frame.scale.set(s.x + 0.012, s.y + 0.012, s.z + 0.012); frame.position.copy(m); pad.scale.set(s.x + 0.12, s.z + 0.12, 1); pad.position.set(m.x, 0.004, m.z);
      const k = it.bad ? 0xb3341f : 0x1e2428; lineM.color.setHex(k); padM.color.setHex(k); padM.opacity = it.bad ? 0.4 : 0.2;
    }
    function build() {
      groups.clear();
      const my = ++ver; room.clear(); drop(); walls = [];
      const W = st.W / 1000, L = st.L / 1000, put = o => { room.add(o); own.push(o); };
      center.set(W / 2, 0.85, L / 2); span = Math.max(W, L);
      contact(1, 1); contact.m.clippingPlanes = [[1, 0, 0], [-1, 0, W], [0, 1, 0], [0, -1, L]].map(q => new THREE.Plane(new THREE.Vector3(q[0], 0, q[1]), q[2]));
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, L), floorMat); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, L / 2); fl.receiveShadow = true; put(fl);
      { const U = fl.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * W, U.getY(i) * L);
        const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * L / W); const x = c.getContext('2d'), e = 256 / W * 0.45, H = c.height;
        [[0, 0, e, 0], [256, 0, 256 - e, 0], [0, 0, 0, e], [0, H, 0, H - e]].forEach(q => { const k = x.createLinearGradient(...q); k.addColorStop(0, 'rgba(60,46,30,.3)'); k.addColorStop(0.35, 'rgba(60,46,30,.1)'); k.addColorStop(1, 'rgba(60,46,30,0)'); x.fillStyle = k; x.fillRect(0, 0, 256, H); });
        const ao = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); ao.rotation.x = -Math.PI / 2; ao.position.set(W / 2, 0.002, L / 2); ao.renderOrder = -2; ao.userData.tmp = true; put(ao); }
      for (let w = 0; w < 4; w++) {
        const g = new THREE.Group(), len = w % 2 ? L : W, ext = w % 2 ? 0 : T;
        const cuts = [['door', st.door], ['win', st.win]].filter(([, o]) => o.wall === w).map(([k, o]) => ({ k, a: o.at / 1000, b: (o.at + o.w) / 1000, lo: k === 'door' ? 0 : WIN[0], hi: k === 'door' ? DOOR_H : WIN[1] })).sort((p, q) => p.a - q.a);
        const seg = (a, b, lo, hi) => { if (b - a < 0.001 || hi - lo < 0.001) return; g.add(cube(b - a, hi - lo, T, wallMat, (a + b) / 2, (lo + hi) / 2, 0)); if (lo === 0) [-1, 1].forEach(k => g.add(cube(b - a, 0.09, 0.012, trim, (a + b) / 2, 0.045, k * (T / 2 + 0.006))));
          if (hi >= WALL_H) { const cap = cube(b - a, 0.012, T + 0.002, frameMat, (a + b) / 2, WALL_H + 0.006, 0); cap.castShadow = false; g.add(cap); } };
        let t = -ext;
        cuts.forEach(c => { seg(t, c.a, 0, WALL_H); seg(c.a, c.b, 0, c.lo); seg(c.a, c.b, c.hi, WALL_H); t = c.b;
          if (c.k === 'win') { const p = cube(c.b - c.a, c.hi - c.lo, 0.02, glass, (c.a + c.b) / 2, (c.lo + c.hi) / 2, 0); p.castShadow = false; g.add(p); const mid = (c.a + c.b) / 2, my = (c.lo + c.hi) / 2; g.add(cube(c.b - c.a + 0.06, 0.035, T + 0.06, trim, mid, c.lo, 0)); g.add(cube(c.b - c.a, 0.05, 0.06, trim, mid, c.hi - 0.025, 0)); [c.a + 0.025, mid, c.b - 0.025].forEach(q => g.add(cube(0.05, c.hi - c.lo, 0.06, trim, q, my, 0))); } });
        seg(t, len + ext, 0, WALL_H);
        if (w % 2) g.rotation.y = -Math.PI / 2;
        g.position.set(...[[0, 0, -T / 2], [W + T / 2, 0, 0], [0, 0, L + T / 2], [-T / 2, 0, 0]][w]);
        g.traverse(x => { x.castShadow = false; });
        walls.push({ g, n: [[0, 1], [-1, 0], [0, -1], [1, 0]][w], mid: [[W / 2, 0], [W, L / 2], [W / 2, L], [0, L / 2]][w] }); put(g);
      }
      { const o = st.door, n = [[0, 1], [-1, 0], [0, -1], [1, 0]][o.wall], w = o.w / 1000, h = o.at / 1000 + (o.flip ? w : 0), hp = [[h, 0], [W, h], [h, L], [0, h]][o.wall];
        const lg = new THREE.Group(); lg.add(cube(0.035, DOOR_H - 0.01, w, leafMat, 0, DOOR_H / 2, w / 2)); lg.position.set(hp[0], 0, hp[1]); lg.rotation.y = Math.atan2(n[0], n[1]); lg.children[0].castShadow = false; put(lg); }
      st.items.filter(i => i.use).forEach(it => { const o = LunaProps.build(it), [w, d] = it.s; if (it.use === 'sofa' || it.use === 'washer') o.add(contact(w / 1000, d / 1000)); seat(o, it); groups.set(it.id, o); put(o); });
      const cabs = st.items.filter(i => !i.use), keys = [...new Set(cabs.map(i => i.key))];
      if (prog) { prog.hidden = !keys.length; prog.textContent = 'กำลังโหลดโมเดล'; }
      Promise.all(keys.map(load)).then(list => {
        if (my !== ver || !alive) return;
        cabs.forEach(it => {
          const c = list[keys.indexOf(it.key)].clone(true), o = new THREE.Group(); c.position.z = -it.s[1] / 2000; o.add(c); o.add(contact(it.s[0] / 1000, it.s[1] / 1000));
          c.traverse(x => { if (!x.isMesh || !(st.finish === 'O1' || x.userData.stay)) return; x.material = Array.isArray(x.material) ? x.material.map(m => m.userData.oak ? whiteMat : m) : (x.material.userData.oak ? whiteMat : x.material); });
          seat(o, cur(it.id) || it); groups.set(it.id, o); room.add(o);   
        });
        if (prog) prog.hidden = true;
        R.shadowMap.needsUpdate = true; dirty = 3;
      }).catch(e => { console.error(e); if (prog && my === ver) { prog.hidden = false; prog.textContent = 'โหลดโมเดลไม่สำเร็จ'; } });
      suns.forEach((l, i) => { const a = i * Math.PI / 3, r = i % 2 ? 0.3 : 0.16; l.position.set(center.x + span * (-0.55 + Math.cos(a) * r), span * 1.7, center.z + span * (0.75 + Math.sin(a) * r)); l.target.position.copy(center);
        Object.assign(l.shadow.camera, { left: -span * 0.85, right: span * 0.85, top: span * 0.85, bottom: -span * 0.85, near: 0.1, far: span * 3.4 }); l.shadow.camera.updateProjectionMatrix(); });
      R.shadowMap.needsUpdate = true; dirty = 3;
      fill.position.set(center.x + span, span, center.z - span);
      if (!zoomed) td = fit();
    }
    const fit = () => { const v = C.fov / 2 * Math.PI / 180, h = Math.atan(Math.tan(v) * C.aspect); return Math.hypot(st.W / 2000, st.L / 2000, 1.3) * 1.0 / Math.sin(Math.min(v, h)); };
    function size() { const r = el.getBoundingClientRect(); if (r.width < 2) return; R.setSize(r.width, r.height, false); C.aspect = r.width / r.height; C.updateProjectionMatrix(); dirty = 3; if (!zoomed) td = fit(); }
    const ro = new ResizeObserver(size); ro.observe(el);
    const cv = R.domElement;
    cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'ห้อง 3 มิติ ลากสินค้าเพื่อย้าย ปุ่มลูกศรเลื่อนทีละ 1 ซม. R หมุน Delete ลบ');
    const ray = new THREE.Raycaster(), v3 = new THREE.Vector3();
    const aim = e => { const q = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - q.left) / q.width * 2 - 1, y: 1 - (e.clientY - q.top) / q.height * 2 }, C); return ray.ray; };
    function pick(e) { const l = aim(e); let hit = null, near = Infinity; st.items.forEach(it => { const o = groups.get(it.id); let p;
      if (it.use && o) { const q = ray.intersectObject(o, true).find(x => x.object.material !== contact.m); p = q && q.point; } else p = l.intersectBox(body(it), v3);
      if (!p) return; const d = p.distanceTo(l.origin); if (d < near) { near = d; hit = { it, h: p.y }; } }); return hit; }
    const onPlane = (e, h) => { const p = aim(e).intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -h), v3); return p && [p.x * 1000, p.z * 1000]; };
    cv.addEventListener('pointerdown', e => {
      if (drag || e.button) return; e.preventDefault(); cv.style.outline = 'none'; cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId);
      const h = pick(e); drag = { pid: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, next: null }; cv.style.cursor = h ? 'move' : 'grabbing';
      if (h) { drag.id = h.it.id; drag.h = h.h; if (st.sel !== h.it.id) api.pick(h.it.id); const p = onPlane(e, h.h), it = cur(drag.id); drag.off = p && [p[0] - it.x, p[1] - it.y]; }
    });
    function follow() {
      const e = drag && drag.next; if (!e) return; drag.next = null;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
      if (drag.id) { const p = drag.far > 4 && drag.off && onPlane(e, drag.h); if (p) api.move(drag.id, p[0] - drag.off[0], p[1] - drag.off[1]); return; }
      ty -= dx * 0.008; tp = Math.max(0.12, Math.min(1.45, tp + dy * 0.005)); drag.x = e.clientX; drag.y = e.clientY;
    }
    cv.addEventListener('pointermove', e => { if (!drag) { cv.style.cursor = e.pointerType === 'mouse' && pick(e) ? 'move' : 'grab'; return; } if (e.pointerId === drag.pid) drag.next = e; });
    const up = e => { if (!drag || e.pointerId !== drag.pid) return; if (e.type === 'pointerup') { drag.next = e; follow(); } const d = drag; drag = null; cv.style.cursor = 'grab'; if (d.id) api.drop(); else if (d.far < 5 && e.type === 'pointerup') api.pick(null); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('blur', () => { cv.style.outline = ''; });
    cv.addEventListener('keydown', e => api.key(e, Math.round(yaw / (Math.PI / 2))));
    const zoom = k => { zoomed = true; td = Math.max(span * 0.8, Math.min(span * 5, td * (1 + k))); };
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY * 0.0012); }, { passive: false });
    function loop() {
      if (!alive) return; raf = requestAnimationFrame(loop); follow();
      const now = performance.now(), f = 1 - Math.pow(0.88, Math.min(0.4, (now - last) / 1000) * 60); last = now;
      if (dirty <= 0 && Math.abs(ty - yaw) + Math.abs(tp - pitch) < 1e-4 && Math.abs(td - dist) < 1e-3) return;
      dirty--;
      yaw += (ty - yaw) * f; pitch += (tp - pitch) * f; dist = dist ? dist + (td - dist) * f : td;
      C.position.set(center.x + Math.sin(yaw) * Math.cos(pitch) * dist, center.y + Math.sin(pitch) * dist, center.z + Math.cos(yaw) * Math.cos(pitch) * dist); C.lookAt(center);
      walls.forEach(w => { w.g.visible = (C.position.x - w.mid[0]) * w.n[0] + (C.position.z - w.mid[1]) * w.n[1] > 0; });
      R.render(S, C);
      const it = rotB && cur(st.sel); if (it) { const q = cv.getBoundingClientRect(); v3.set((it.x + it.w / 2) / 1000, it.s[2] / 1000, (it.y + it.h / 2) / 1000).project(C);
        rotB.style.transform = `translate(${Math.max(6, Math.min(q.width - 50, (v3.x + 1) / 2 * q.width - 22))}px, ${Math.max(6, Math.min(q.height - 50, (1 - v3.y) / 2 * q.height - 60))}px)`; }
    }
    let sig = struct(st); size(); build(); select(); loop();
    return {
      update(s) {
        const k = struct(s), same = k === sig; st = s; sig = k;
        if (same) { groups.forEach((o, id) => seat(o, cur(id))); R.shadowMap.needsUpdate = true; } else build();
        select();
      },
      view(i) { const v = [[0.62, 0.68], [0, 1.45]][i], P2 = 2 * Math.PI; ty = v[0] + P2 * Math.round((yaw - v[0]) / P2); tp = v[1]; zoomed = false; td = fit(); },
      zoom,
      dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); if (rotB) rotB.hidden = true; drop(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); }
    };
  };
})();
