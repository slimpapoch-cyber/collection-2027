(function () {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function tex(n, m, size, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = n; c.height = m; draw(c.getContext('2d'), n, m);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size[0], 1 / size[1]); t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t;
  }
  const blobs = (x, n, m, count, r, a, cols) => { for (let i = 0; i < count; i++) { const px = rnd() * n, py = rnd() * m, q = r * (0.5 + rnd()), c = cols[i % cols.length];
    for (const ox of [-n, 0, n]) for (const oy of [-m, 0, m]) { if (px + ox < -q || px + ox > n + q || py + oy < -q || py + oy > m + q) continue; const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, q); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px + ox - q, py + oy - q, q * 2, q * 2); } } };
  const weave = base => (x, n, m) => { x.fillStyle = base; x.fillRect(0, 0, n, m); blobs(x, n, m, 50, 50, 0.016, ['255,255,255', '60,58,55']);
    for (let i = 0; i < n; i += 4) for (let j = 0; j < m; j += 4) { const v = rnd(), k = ((i + j) / 4) % 2; x.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.16 * v})` : `rgba(50,48,46,${0.2 * (1 - v)})`; k ? x.fillRect(i, j, 4, 3) : x.fillRect(i, j, 3, 4); } };
  const grain = (base, dark, stave) => (x, n, m) => { x.fillStyle = base; x.fillRect(0, 0, n, m);
    if (stave) for (let j = 0; j < m; j += stave) { let i = 0; while (i < n) { const w = 180 + rnd() * 300; x.fillStyle = rnd() > 0.5 ? `rgba(255,250,235,${0.16 * rnd()})` : `rgba(${dark},${0.12 * rnd()})`; x.fillRect(i, j, w, stave); i += w; } }
    for (let i = 0; i < 620; i++) { const y = rnd() * m, a = 1 + rnd() * 5, f = Math.PI * 2 / n * (1 + Math.floor(rnd() * 2)), ph = rnd() * 6; x.strokeStyle = rnd() > 0.35 ? `rgba(${dark},${0.03 + rnd() * 0.1})` : `rgba(255,248,232,${0.04 + rnd() * 0.08})`; x.lineWidth = 0.6 + rnd() * 2.2; x.beginPath(); for (let k = 0; k <= n; k += 32) x.lineTo(k, y + Math.sin(k * f + ph) * a); x.stroke(); } };
  const pile = (x, n, m) => { x.fillStyle = '#b4b3b0'; x.fillRect(0, 0, n, m); blobs(x, n, m, 90, 60, 0.08, ['240,239,236', '96,95,92']);
    for (let i = 0; i < 26000; i++) { const px = rnd() * n, py = rnd() * m, a = rnd() * 6.3, l = 3 + rnd() * 5; x.strokeStyle = rnd() > 0.5 ? `rgba(250,249,246,${rnd() * 0.4})` : `rgba(84,82,79,${rnd() * 0.36})`; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } };
  const net = (x, n, m) => { x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, n, m); x.strokeStyle = '#fff'; x.lineWidth = n * 0.28; x.strokeRect(0, 0, n, m); };
  const tiles = (x, n, m) => { x.fillStyle = '#d9d0c2'; x.fillRect(0, 0, n, m); const h = n / 2;
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { x.save(); x.beginPath(); x.rect(a * h, b * h, h, h); x.clip(); x.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,240' : '150,136,116'},${rnd() * 0.1})`; x.fillRect(a * h, b * h, h, h);
      for (let i = 0; i < 40; i++) { const px = a * h + rnd() * h, py = b * h + rnd() * h, q = 40 + rnd() * 120, g = x.createRadialGradient(px, py, 0, px, py, q), c = rnd() > 0.5 ? '255,251,243' : '158,143,122'; g.addColorStop(0, `rgba(${c},.09)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2); } x.restore(); });
    x.strokeStyle = '#9c9080'; x.lineWidth = 5; x.strokeRect(0, 0, h, h); x.strokeRect(h, h, h, h); x.strokeRect(0, 0, n, m); };
  const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.6, envMapIntensity: 0.45 }, o));
  const wood = (base, dark, stave) => { const t = tex(1024, 512, [1.2, 0.6], grain(base, dark, stave)); return mat(0xffffff, { map: t, bumpMap: t, bumpScale: 0.0006, roughness: 0.52 }); };
  const cloth = (base, size, bump) => { const t = tex(512, 512, [size, size], weave(base)); return mat(0xffffff, { map: t, bumpMap: t, bumpScale: bump, roughness: 0.96, envMapIntensity: 0.3 }); };
  const pileT = tex(1024, 1024, [0.7, 0.7], pile), netT = tex(16, 16, [0.012, 0.012], net, false);
  const M = {
    sofa: cloth('#c9c8c6', 0.42, 0.0016), natural: wood('#d9bc8c', '150,104,52', 128), light: wood('#cda873', '122,82,40'), brown: wood('#a87343', '92,54,24'),
    leather: mat(0xcdb899, { roughness: 0.55 }), white: mat(0xf1f0ec, { roughness: 0.5 }), black: mat(0x1d1f21, { roughness: 0.55 }), chrome: mat(0xc9ccce, { metalness: 0.85, roughness: 0.25, envMapIntensity: 1 }),
    frame: mat(0xbabec1, { roughness: 0.55 }), seat: cloth('#8c9093', 0.3, 0.001), net: mat(0xaab0b4, { alphaMap: netT, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }),
    rug: mat(0xffffff, { map: pileT, bumpMap: pileT, bumpScale: 0.008, roughness: 1, envMapIntensity: 0.2 }),
    drum: mat(0x15181b, { roughness: 0.08, envMapIntensity: 1.3 }), gap: mat(0x55585a, { roughness: 0.9 }),
    floor: (t => mat(0xded9d0, { map: t, roughness: 0.62, envMapIntensity: 0.35 }))(tex(1024, 1024, [1.2, 1.2], tiles))
  };
  function smooth(g) {
    g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, map = new Map(), id = [];
    for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`; let v = map.get(k); if (!v) map.set(k, v = V(0, 0, 0)); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); id.push(v); }
    map.forEach(v => v.normalize()); id.forEach((v, i) => n.setXYZ(i, v.x, v.y, v.z));
  }
  function rb(w, h, d, r, o = {}) {
    const s = o.s || 3, m = o.m || [1, 1, 1], n = m.map(v => 2 * s + v), H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
    const g = new THREE.BoxGeometry(1, 1, 1, ...n), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, gi = 'xyz'.indexOf(o.g || 'x'), off = [rnd(), rnd()];
    const at = (t, i) => { const k = Math.round((t + 0.5) * n[i]); return k <= s ? -H[i] + r * k / s : k >= n[i] - s ? H[i] - r * (n[i] - k) / s : -H[i] + r + 2 * (H[i] - r) * (k - s) / m[i]; };
    const p = V(), q = V(), e = V();
    for (let i = 0; i < P.count; i++) {
      p.set(at(P.getX(i), 0), at(P.getY(i), 1), at(P.getZ(i), 2)); q.set(...[0, 1, 2].map(a => Math.max(r - H[a], Math.min(H[a] - r, p.getComponent(a)))));
      e.copy(p).sub(q).normalize(); p.copy(q).addScaledVector(e, r);
      const na = [N.getX(i), N.getY(i), N.getZ(i)].findIndex(v => Math.abs(v) > 0.5), ax = [0, 1, 2].filter(a => a !== na); if (ax[1] === gi) ax.reverse();
      U.setXY(i, p.getComponent(ax[0]) + off[0], p.getComponent(ax[1]) + off[1]);
      if (o.f) o.f(p, e); P.setXYZ(i, p.x, p.y, p.z); N.setXYZ(i, e.x, e.y, e.z);
    }
    if (o.f) smooth(g); return g;
  }
  const rrect = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  function board(shape, t, b, seg = 16) { const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: seg }); g.rotateX(-Math.PI / 2); g.translate(0, b - t, 0); return g; }
  function build(it) {
    const g = new THREE.Group(), [w, d, h] = it.s.map(v => v / 1000);
    const kit = grp => ({
      add(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; grp.add(o); return o; },
      bar(a, b, w1, w2, m, ratio = 1, r = 0.006) { const A = V(...a), B = V(...b), L = A.distanceTo(B), o = this.add(rb(w1, L, w1 * ratio, r, { g: 'y', f: w1 === w2 ? null : p => { const k = 1 + (w2 / w1 - 1) * (p.y / L + 0.5); p.x *= k; p.z *= k; } }), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; },
      cyl(r1, r2, l, m, x, y, z, n = 28) { return this.add(new THREE.CylinderGeometry(r1, r2, l, n), m, x, y, z); }
    });
    const K = kit(g);
    ({ sofa, coffee, rug, desk, dining, washer }[it.use] || (() => {}))();
    return g;
    function sofa() {
      const s = it.opt === 'L' ? -1 : 1, sd = 0.95, arm = 0.25, leg = 0.06, inner = w - 2 * arm, cw = inner * 0.4, mw = inner - cw, back = 0.25, top = 0.44, F = M.sofa;
      const zB = -d / 2, zF = zB + sd, mx = -s * cw / 2, cx = s * mw / 2;
      const pad = (W, n) => (p, e) => { const k = Math.sqrt(Math.abs(Math.sin(Math.PI * (p.x + W / 2) / (W / n)))); p.addScaledVector(e, 0.02 * k - 0.02); };
      const dm = sd - back + 0.04, dc = d - back + 0.04, mp = pad(mw, 3), cp = pad(cw, 2);
      K.add(rb(mw, top - leg, dm, 0.055, { s: 5, m: [96, 8, 14], f: mp }), F, mx, (top + leg) / 2, zF - dm / 2);
      K.add(rb(cw + 0.02, top - leg, dc, 0.055, { s: 5, m: [64, 8, 70], f: (p, e) => { cp(p, e); const q = (p.z - (zF - (d / 2 - dc / 2))) / 0.014; p.addScaledVector(e, -0.012 * Math.exp(-q * q)); } }), F, cx, (top + leg) / 2, d / 2 - dc / 2);
      [[mx, mw], [cx, cw]].forEach(([x, W]) => {
        const H = h - top + 0.05; const o = K.add(rb(W - 0.008, H, 0.23, 0.07, { s: 5, m: [46, 24, 4], f: (p, e) => {
          const px = p.x, py = p.y; p.addScaledVector(e, 0.018 * (1 - Math.pow(2 * px / W, 2)) * (1 - Math.pow(2 * py / H, 2)));
          if (e.z > 0.5) { const c = py / 0.016; p.z -= 0.007 * Math.exp(-c * c); [-0.21, 0.21].forEach(b => { const q = (Math.pow(px - b * W * 1.05, 2) + py * py) / 0.0016; p.z -= 0.026 * Math.exp(-q); }); } } }), F, x, top - 0.03 + H / 2, zB + 0.155); o.rotation.x = -0.09; });
      K.add(rb(inner + 0.1, 0.62 - leg, 0.11, 0.045, { m: [2, 2, 1] }), F, 0, (0.62 + leg) / 2, zB + 0.06);
      [-1, 1].forEach(a => K.add(rb(arm, 0.63 - leg, sd - 0.02, 0.1, { s: 6, m: [2, 10, 14], f: (p, e) => { p.x += e.x * 0.018 * (1 - Math.pow(p.y / 0.3, 2)); p.x -= Math.sign(e.x) * 0.018 * Math.abs(e.x); p.z += e.z > 0 ? 0.012 * (1 - Math.pow(p.y / 0.3, 2)) * e.z - 0.012 * e.z : 0; } }), F, a * (w - arm) / 2, (0.63 + leg) / 2, zB + sd / 2));
      [[-w / 2 + 0.12, zB + 0.1], [w / 2 - 0.12, zB + 0.1], [-w / 2 + 0.12, zF - 0.12], [w / 2 - 0.12, zF - 0.12], [mx - s * mw * 0.42, zF - 0.08], [mx + s * mw * 0.42, zF - 0.08], [cx - cw * 0.4, d / 2 - 0.09], [cx + cw * 0.4, d / 2 - 0.09]].forEach(([x, z]) => K.cyl(0.025, 0.021, leg + 0.03, M.black, x, (leg + 0.03) / 2, z, 16));
    }
    function coffee() {
      const s = new THREE.Shape(); s.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2);
      K.add(board(s, 0.026, 0.008, 72), M.natural, 0, h);
      [-1, 1].forEach(a => { [-1, 1].forEach(c => K.bar([a * w * 0.39, 0, c * d * 0.36], [a * w * 0.29, h - 0.024, c * d * 0.25], 0.028, 0.05, M.natural, 0.8, 0.01)); K.bar([a * w * 0.295, h - 0.045, -d * 0.24], [a * w * 0.295, h - 0.045, d * 0.24], 0.04, 0.04, M.natural, 0.6); });
    }
    function rug() {
      K.add(rb(w, 0.024, d, 0.012, { m: [60, 1, 44], f: (p, e) => { if (Math.abs(e.y) < 0.9) { p.x += (rnd() - 0.5) * 0.006; p.z += (rnd() - 0.5) * 0.006; } } }), M.rug, 0, 0.012);
    }
    function desk() {
      const t = 0.045, y = h - t, W = M.white, px = w / 2 - 0.235, pw = 0.4, pd = d - 0.06, ph = y - 0.1;
      K.add(rb(w, t, d, 0.003), M.light, 0, h - t / 2);
      const fx = -w / 2 + 0.05; [-1, 1].forEach(c => K.add(rb(0.04, y, 0.04, 0.003), W, fx, y / 2, c * (d / 2 - 0.05)));
      [0.02, y - 0.02].forEach(v => K.add(rb(0.04, 0.04, d - 0.1, 0.003), W, fx, v)); [-1, 1].forEach(c => K.add(rb(w - 0.12, 0.035, 0.03, 0.003), W, 0, y - 0.018, c * (d / 2 - 0.07)));
      K.add(rb(pw, ph - 0.025, pd, 0.004), W, px, 0.025 + (ph - 0.025) / 2, -0.01); [-1, 1].forEach(a => [-1, 1].forEach(c => { K.add(rb(0.05, 0.1, 0.05, 0.003), W, px + a * (pw / 2 - 0.04), ph + 0.05, c * (pd / 2 - 0.05)); K.cyl(0.018, 0.018, 0.025, M.black, px + a * 0.15, 0.0125, c * 0.2, 14); }));
      let top = ph - 0.006; const zf = pd / 2 - 0.01; K.add(rb(pw - 0.01, ph - 0.05, 0.004, 0.001), M.gap, px, 0.03 + (ph - 0.03) / 2, zf + 0.001);
      [0.27, 0.27, 0.46].forEach(k => { const H = (ph - 0.036) * k; K.add(rb(pw - 0.004, H - 0.006, 0.016, 0.002), W, px, top - H / 2, zf + 0.01);
        const s = new THREE.Shape(); s.moveTo(-0.075, 0); s.lineTo(0.075, 0); s.lineTo(0.05, -0.024); s.lineTo(-0.05, -0.024); K.add(new THREE.ShapeGeometry(s), M.gap, px, top - 0.003, zf + 0.0187); top -= H; });
      const c = new THREE.Group(); c.position.set(-0.13, 0, d / 2 + 0.2); c.rotation.y = Math.PI + 0.12; g.add(c); office(kit(c));
    }
    function office(C) {
      const F = M.frame;
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + 0.3, x = Math.sin(a), z = Math.cos(a); C.bar([x * 0.03, 0.125, z * 0.03], [x * 0.3, 0.075, z * 0.3], 0.05, 0.032, F, 0.7, 0.01); const o = C.cyl(0.028, 0.028, 0.045, M.black, x * 0.3, 0.028, z * 0.3, 20); o.rotation.set(0, a + 0.5, Math.PI / 2, 'YXZ'); }
      C.cyl(0.032, 0.036, 0.09, F, 0, 0.14, 0); C.cyl(0.015, 0.015, 0.22, M.chrome, 0, 0.29, 0); C.add(rb(0.2, 0.05, 0.24, 0.015), M.black, 0, 0.405, -0.02);
      C.add(rb(0.5, 0.075, 0.48, 0.036, { s: 5, m: [14, 2, 14], f: (p, e) => { p.y -= 0.03 * Math.pow(Math.max(0, p.z / 0.24), 3); p.y += e.y * 0.012 * (1 - 8 * p.x * p.x); } }), M.seat, 0, 0.465, 0.02);
      const S = (u, v) => V(u * (0.235 - 0.05 * Math.pow(Math.abs(v - 0.5) * 2, 3) - 0.015 * v), 0.52 + v * 0.55, -0.235 - 0.07 * v * v + 0.05 * Math.sin(v * Math.PI) * -1 + 0.055 * u * u);
      const pg = new THREE.PlaneGeometry(2, 1, 14, 18), P = pg.attributes.position, U = pg.attributes.uv; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) + 0.5, q = S(u, v); P.setXYZ(i, q.x, q.y, q.z); U.setXY(i, u * 0.235, v * 0.55); } pg.computeVertexNormals(); const net = C.add(pg, M.net); net.castShadow = false;
      const ring = []; for (let i = 0; i < 9; i++) ring.push(S(1, i / 9)); for (let i = 0; i < 4; i++) ring.push(S(1 - i / 2, 1)); for (let i = 0; i < 9; i++) ring.push(S(-1, 1 - i / 9)); for (let i = 0; i < 4; i++) ring.push(S(-1 + i / 2, 0));
      C.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 90, 0.015, 10, true), F);
      C.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.4, -0.1), V(0, 0.42, -0.27), V(0, 0.55, -0.34), V(0, 0.78, -0.335), V(0, 1.02, -0.325), V(0, 1.2, -0.35)]), 40, 0.02, 10), F);
      const hr = C.add(rb(0.29, 0.14, 0.05, 0.024, { s: 5, m: [12, 4, 1], f: p => { p.z += 1.6 * p.x * p.x; } }), M.seat, 0, 1.2, -0.31); hr.rotation.x = -0.12;
      [-1, 1].forEach(a => { C.bar([a * 0.22, 0.43, 0], [a * 0.285, 0.47, 0], 0.045, 0.045, F, 1, 0.01); C.bar([a * 0.285, 0.45, -0.01], [a * 0.29, 0.67, -0.03], 0.04, 0.04, F, 1.5, 0.012); C.add(rb(0.085, 0.028, 0.26, 0.013), F, a * 0.285, 0.685, 0.01); });
    }
    function dining() {
      const B = M.brown, y = h - 0.03;
      K.add(board(rrect(w, d, 0.07), 0.03, 0.007), B, 0, h);
      [-1, 1].forEach(a => { const x = a * (w / 2 - 0.2); [-1, 1].forEach(c => K.add(rb(0.035, y - 0.05, 0.085, 0.008, { g: 'y' }), B, x, 0.05 + (y - 0.05) / 2, c * 0.07)); K.add(rb(0.075, 0.05, d - 0.12, 0.014, { g: 'z' }), B, x, 0.025); K.add(rb(0.05, 0.045, d - 0.18, 0.008, { g: 'z' }), B, x, y - 0.023); });
      K.add(rb(w - 0.4, 0.085, 0.026, 0.006), B, 0, 0.33);
      [-1, 1].forEach(a => [-1, 1].forEach(c => { const o = new THREE.Group(); o.position.set(a * w * 0.235, 0, c * (d / 2 + 0.13)); if (c > 0) o.rotation.y = Math.PI; g.add(o); seat(kit(o)); }));
    }
    function seat(C) {
      const B = M.brown, sy = 0.42, R = 0.245;
      [-1, 1].forEach(a => [-1, 1].forEach(c => C.bar([a * 0.2, 0, c * 0.2], [a * 0.125, sy - 0.04, c * 0.125], 0.034, 0.05, B, 0.9, 0.008)));
      [0, Math.PI / 2].forEach(r => { const o = C.add(rb(0.34, 0.035, 0.05, 0.008), B, 0, sy - 0.055); o.rotation.y = r + Math.PI / 4; });
      C.add(board(rrect(0.47, 0.45, 0.15), 0.032, 0.008), B, 0, sy); C.add(board(rrect(0.43, 0.41, 0.14), 0.05, 0.02), M.leather, 0, sy + 0.042);
      const s = new THREE.Shape(), a0 = -0.28, a1 = Math.PI - a0; s.absarc(0, 0, R + 0.02, a0, a1, false); s.absarc(0, 0, R - 0.028, a1, a0, true); C.add(board(s, 0.028, 0.008, 40), B, 0, 0.69);
      const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
      [-62, 62].forEach(q => { const [x, z] = at(q, 0.2), [X, Z] = at(q, R); C.bar([x, sy - 0.01, z], [X, 0.668, Z], 0.034, 0.028, B, 0.8); });
      [-22, -7.5, 7.5, 22].forEach(q => { const [x, z] = at(q, 0.2), [X, Z] = at(q, R); C.bar([x, sy - 0.01, z], [X, 0.72, Z], 0.026, 0.024, B, 0.6); });
      C.add(rb(0.28, 0.105, 0.03, 0.014, { s: 4, m: [14, 3, 1], f: p => { p.z += 1.9 * p.x * p.x; if (p.y > 0) p.y -= 1.1 * p.x * p.x; } }), B, 0, 0.735, -R - 0.002);
    }
    function washer() {
      const W = M.white, z = d / 2 - 0.02;
      K.add(rb(w, h - 0.015, d - 0.03, 0.012, { s: 4 }), W, 0, (h + 0.015) / 2, -0.015);
      const ring = (r, t, m, zz) => K.add(new THREE.TorusGeometry(r, t, 14, 56), m, 0, h * 0.44, zz); ring(0.185, 0.022, M.chrome, z - 0.006); ring(0.165, 0.012, M.black, z + 0.006);
      const dome = K.add(new THREE.SphereGeometry(0.17, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), M.drum, 0, h * 0.44, z - 0.004); dome.rotation.x = Math.PI / 2; dome.scale.set(1, 0.22, 1);
      K.add(rb(w - 0.02, 0.003, 0.004, 0.001), M.gap, 0, h - 0.125, z + 0.005); K.add(rb(0.17, 0.075, 0.006, 0.003), W, -w / 2 + 0.115, h - 0.065, z + 0.006); K.add(rb(0.13, 0.045, 0.004, 0.002), M.drum, w / 2 - 0.11, h - 0.065, z + 0.006);
      const dial = K.cyl(0.028, 0.031, 0.022, M.chrome, 0.01, h - 0.065, z + 0.014); dial.rotation.x = Math.PI / 2; K.add(rb(0.11, 0.09, 0.004, 0.002), M.gap, -w / 2 + 0.08, 0.09, z + 0.0035); K.add(rb(0.106, 0.086, 0.005, 0.002), W, -w / 2 + 0.08, 0.09, z + 0.0045);
    }
  }
  window.LunaProps = { build, M };
})();
