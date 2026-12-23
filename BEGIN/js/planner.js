window.BeginPlanner = function (root, ctx) {
  const { B, offer, fmt, priceOf, byKey, addQ, offName, toast } = ctx;
  const P = B.products, SK = 'begin-plan-v2', SK1 = 'begin-plan-v1';
  const WALK = 600, TALL = 1000, HEAD = 500, T = 100, M = 420;
  const SHORT = { BED_6FT: 'Bed 6 ft', BEDSIDE: 'Bedside', WARDROBE_3DOOR: '3-Door', WARDROBE_SLIDING: 'Sliding', DRESSING_TABLE: 'Dressing', CHEST_6_DRAWER: '6-Drawer', CHEST_3_DRAWER: '3-Drawer' };
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  const r10 = v => Math.round(v / 10) * 10, cm = v => Math.round(v / 10);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const $ = s => root.querySelector(s);
  const RT = {
    master: { name: 'ห้องนอนใหญ่', sub: 'Master', W: 4000, L: 4500, door: { wall: 2, at: 1600, w: 800, flip: false }, win: { wall: 1, at: 1200, w: 1400 },
      fill(a, sz, W, L) { const bd = sz('BED_6FT'), bs = sz('BEDSIDE'), w3 = sz('WARDROBE_3DOOR'), c6 = sz('CHEST_6_DRAWER'), bx = (W - bd[0]) / 2;
        a('BED_6FT', bx, 0, 0); a('BEDSIDE', bx - bs[0], 0, 0); a('BEDSIDE', bx + bd[0], 0, 0); a('WARDROBE_3DOOR', 0, L - w3[1], 2); a('DRESSING_TABLE', 0, 2400, 3); a('CHEST_6_DRAWER', W - c6[0], L - c6[1], 2); } },
    std: { name: 'ห้องนอนมาตรฐาน', sub: 'Standard', W: 3500, L: 4000, door: { wall: 2, at: 2500, w: 800, flip: false }, win: { wall: 1, at: 1000, w: 1200 },
      fill(a, sz, W, L) { const bd = sz('BED_6FT'), bs = sz('BEDSIDE'), wd = sz('WARDROBE_3DOOR'), bx = (W - bd[0]) / 2;
        a('BED_6FT', bx, 0, 0); a('BEDSIDE', bx - bs[0], 0, 0); a('BEDSIDE', bx + bd[0], 0, 0); a('WARDROBE_3DOOR', 0, L - wd[1], 2); } },
    small: { name: 'ห้องนอนเล็ก / คอนโด', sub: 'Compact', W: 3100, L: 3500, door: { wall: 2, at: 1500, w: 800, flip: false }, win: { wall: 1, at: 1000, w: 1200 },
      fill(a, sz, W, L) { const bd = sz('BED_6FT'), bs = sz('BEDSIDE'), ws = sz('WARDROBE_SLIDING'), bx = (W - bd[0]) / 2;
        a('BED_6FT', bx, 0, 0); a('BEDSIDE', bx - bs[0], 0, 0); a('BEDSIDE', bx + bd[0], 0, 0); a('WARDROBE_SLIDING', 0, L - ws[1], 2); } },
    walkin: { name: 'ห้องแต่งตัว / Walk-in', sub: 'Dressing', W: 2500, L: 3500, door: { wall: 2, at: 0, w: 800, flip: true }, win: { wall: 1, at: 1800, w: 1200 },
      fill(a, sz, W, L) { const w3 = sz('WARDROBE_3DOOR'), ws = sz('WARDROBE_SLIDING'), c6 = sz('CHEST_6_DRAWER');
        a('WARDROBE_3DOOR', 0, 0, 3); a('WARDROBE_SLIDING', W - ws[1], 0, 1); a('DRESSING_TABLE', 0, 1800, 3); a('CHEST_6_DRAWER', W - c6[0], L - c6[1], 2); } }
  };
  let A = null; try { A = JSON.parse(localStorage.getItem(SK)); } catch (e) { A = null; }
  if (!A || !A.rooms || !RT[A.room]) {
    let o = null; try { o = JSON.parse(localStorage.getItem(SK1)); } catch (e) { o = null; }
    A = { room: 'std', finish: (o && o.finish) || 'oak', rooms: {} };
    if (o && Array.isArray(o.items)) A.rooms.std = { W: o.W, L: o.L, seq: o.seq, items: o.items, door: o.door, win: o.win, offer: o.offer };
  }
  let S = null, fresh = false;
  let sel = null, k = 0.2, drag = null, last3 = '';
  let mode = window.__planMode === '3d' && window.BeginRoom3D ? '3d' : '2d';
  if (window.__room3d) { window.__room3d.dispose(); window.__room3d = null; }
  const save = () => {
    A.rooms[A.room] = { W: S.W, L: S.L, seq: S.seq, items: S.items, door: S.door, win: S.win, offer: S.offer }; A.finish = S.finish;
    localStorage.setItem(SK, JSON.stringify(A));
  };
  function loadRoom(id) {
    A.room = id; const R = A.rooms[id], t = RT[id];
    fresh = !R;
    S = R ? { ...R, door: { ...R.door }, win: { ...R.win }, finish: A.finish }
          : { W: t.W, L: t.L, finish: A.finish, seq: 0, items: [], door: { ...t.door }, win: { ...t.win }, offer };
    S.items = (S.items || []).filter(i => byKey(i.key));
    sel = null;
  }
  const size = p => (offer === 'E2' && p.e2size) ? p.e2size.split('×').map(s => +s.trim()) : p.d;
  const box = it => { const s = size(byKey(it.key)), q = it.r % 2; return { x: it.x, y: it.y, w: q ? s[1] : s[0], h: q ? s[0] : s[1], H: s[2], s }; };
  const EPS = 10;
  const hit = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
  const inside = b => b.x > -1 && b.y > -1 && b.x + b.w < S.W + 1 && b.y + b.h < S.L + 1;
  const strip = (b, [dx, dy], d) => dx ? { x: dx > 0 ? b.x + b.w : b.x - d, y: b.y, w: d, h: b.h } : { x: b.x, y: dy > 0 ? b.y + b.h : b.y - d, w: b.w, h: d };
  const wlen = w => w % 2 ? S.L : S.W;
  const wallPt = (w, t) => [[t, 0], [S.W, t], [t, S.L], [0, t]][w];
  const opRect = (o, d) => [{ x: o.at, y: 0, w: o.w, h: d }, { x: S.W - d, y: o.at, w: d, h: o.w }, { x: o.at, y: S.L - d, w: o.w, h: d }, { x: 0, y: o.at, w: d, h: o.w }][o.wall];
  const gapRect = o => [[o.at, -T, o.w, T], [S.W, o.at, T, o.w], [o.at, S.L, o.w, T], [-T, o.at, T, o.w]][o.wall];
  const zones = it => {
    const b = box(it), f = DIR[it.r], out = [{ d: f, z: strip(b, f, WALK), side: 0 }];
    if (it.key === 'BED_6FT' && it.opt && it.opt !== 'N') {
      const r = [f[1], -f[0]], d = it.opt === 'L' ? [-r[0], -r[1]] : r, z = strip(b, d, WALK);
      if (f[1] > 0) { z.y += HEAD; z.h -= HEAD; } else if (f[1] < 0) z.h -= HEAD; else if (f[0] > 0) { z.x += HEAD; z.w -= HEAD; } else z.w -= HEAD;
      out.push({ d, z, side: 1 });
    }
    return out;
  };
  function free(it, [dx, dy], z) {
    let g;
    if (dx) {
      const f = dx > 0 ? z.x : z.x + z.w; g = dx > 0 ? S.W - f : f;
      S.items.forEach(o => { if (o === it) return; const c = box(o);
        if (c.y < z.y + z.h - 1 && z.y < c.y + c.h - 1) { const v = dx > 0 ? c.x - f : f - (c.x + c.w); if (v > -1) g = Math.min(g, v); } });
    } else {
      const f = dy > 0 ? z.y : z.y + z.h; g = dy > 0 ? S.L - f : f;
      S.items.forEach(o => { if (o === it) return; const c = box(o);
        if (c.x < z.x + z.w - 1 && z.x < c.x + c.w - 1) { const v = dy > 0 ? c.y - f : f - (c.y + c.h); if (v > -1) g = Math.min(g, v); } });
    }
    return Math.max(0, g);
  }
  function check() {
    const st = new Map(), warn = [];
    S.items.forEach(it => st.set(it.id, { bad: false, z: [] }));
    S.items.forEach((it, n) => {
      const p = byKey(it.key), b = box(it), s = st.get(it.id);
      if (!inside(b)) { s.bad = true; warn.push(['r', it.id, `${p.en} เกินขอบห้อง`]); }
      S.items.slice(n + 1).forEach(o => { if (hit(b, box(o))) { s.bad = st.get(o.id).bad = true; warn.push(['r', it.id, `${p.en} ชนกับ ${byKey(o.key).en}`]); } });
      if (hit(b, opRect(S.door, S.door.w))) { s.bad = true; warn.push(['r', it.id, `${p.en} ขวางบานประตู`]); }
      if (b.H > TALL && hit(b, opRect(S.win, 300))) warn.push(['a', it.id, `${p.en} สูง ${cm(b.H)} ซม. อาจบังหน้าต่าง`]);
      zones(it).forEach(({ d, z, side }) => {
        const g = free(it, d, z), ok = g >= WALK; s.z.push({ r: z, ok });
        if (!ok) warn.push(['a', it.id, `${side ? 'ฝั่งลิ้นชัก' : 'ด้านหน้า'} ${p.en} เหลือ ${cm(g)} ซม.`]);
      });
    });
    return { st, warn };
  }
  function place(key, from, quiet) {
    const p = byKey(key); if (!p) return;
    const it = { id: S.seq = (S.seq || 0) + 1, key, x: 0, y: 0, r: from ? from.r : 0, opt: from ? from.opt : (p.options ? p.options.items[0][0] : null) };
    const bodies = S.items.map(box), door = opRect(S.door, S.door.w), r0 = it.r;
    const strict = bodies.concat(S.items.flatMap(o => zones(o).map(z => z.z)), [door], box(it).H > TALL ? [opRect(S.win, 300)] : []), loose = bodies.concat([door]);
    const steps = (n, e) => { const a = []; for (let v = 0; v <= e; v += 50) a.push(v); if (e > 0 && e % 50) a.push(e); return a; };
    const scan = (r, obs, tight) => {
      it.r = r; const b = box(it);
      for (const y of steps(S.L, S.L - b.h)) for (const x of steps(S.W, S.W - b.w)) {
        const c = { x, y, w: b.w, h: b.h };
        if (tight && ![c.y < 1, c.x + c.w > S.W - 1, c.y + c.h > S.L - 1, c.x < 1][r]) continue;
        if (obs.some(o => hit(c, o))) continue;
        if (tight) { const fz = strip(c, DIR[r], WALK); if (!inside(fz) || bodies.some(o => hit(fz, o))) continue; }
        it.x = x; it.y = y; return true;
      }
      return false;
    };
    const good = [0, 1, 2, 3].some(n => scan((r0 + n) % 4, strict, true)), found = good || scan(r0, loose, false);
    const b = box(it);
    if (!found) { it.x = r10(Math.max(0, (S.W - b.w) / 2)); it.y = r10(Math.max(0, (S.L - b.h) / 2)); }
    S.items.push(it); sel = it.id;
    if (!quiet) { save(); render(); toast(good ? `วาง ${p.en} แล้ว · ลากเพื่อย้าย` : found ? `ที่ว่างเหลือน้อย · ดูจุดเตือนใต้แปลน` : `ที่ว่างไม่พอ · วาง ${p.en} ไว้กลางห้อง`); }
  }
  function sample() {
    S.items = []; S.seq = 0;
    const add = (key, x, y, r, opt) => { const p = byKey(key), s = size(p), w = r % 2 ? s[1] : s[0], h = r % 2 ? s[0] : s[1];
      S.items.push({ id: ++S.seq, key, x: clamp(r10(x), 0, Math.floor((S.W - w) / 10) * 10), y: clamp(r10(y), 0, Math.floor((S.L - h) / 10) * 10), r, opt: opt || (p.options ? p.options.items[0][0] : null) }); };
    RT[A.room].fill(add, key => size(byKey(key)), S.W, S.L);
    sel = null;
  }
  function syncOffer() {
    if (S.offer && S.offer !== offer) S.items.forEach(it => {
      const p = byKey(it.key), so = v => (v === 'E2' && p.e2size) ? p.e2size.split('×').map(s => +s.trim()) : p.d, dd = so(S.offer)[1] - so(offer)[1];
      if (it.r === 2) it.y += dd; else if (it.r === 1) it.x += dd;
    });
    if (S.offer !== offer) { S.offer = offer; save(); }
  }
  loadRoom(A.room); if (fresh) { sample(); S.offer = offer; save(); } else syncOffer();
  const row = p => { const s = size(p), pr = priceOf(p, offer, p.options && p.options.items[0][0]);
    return `<div class="pl-p"><img src="${B.img.pack(p.key)}" alt=""><div><b>${p.en}</b><small>${cm(s[0])} × ${cm(s[1])} ซม. · ${fmt(pr)}</small></div>
      <div class="pl-step"><button data-unplace="${p.key}" aria-label="ลด ${p.en} 1 ชิ้น" disabled>−</button><b class="pl-c" data-n="${p.key}">0</b><button data-place="${p.key}" aria-label="เพิ่ม ${p.en} 1 ชิ้น">+</button></div></div>`; };
  const ICON = { rot: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.5 3.5v4h-4"/>', dup: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M15.5 5.5v-1a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h1"/>', del: '<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 11v5M13.8 11v5"/>' };
  const btn3 = (a, t) => `<button data-act="${a}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[a]}</svg></button>`;
  root.innerHTML = `
    <div class="pl-h"><div><span class="eyebrow">Room planner · BEGIN · <span id="plRn">${RT[A.room].name}</span></span><h1>จัดห้องตามขนาดจริง</h1>
      <p class="lead">ใส่ขนาดห้อง ลากสินค้าวางบนแปลน ระบบเช็กทางเดินให้</p></div>
      <div class="pl-acts noprint"><button class="ghost" id="plPrint">พิมพ์แปลน</button><button class="btn" id="plQuote">ส่งเข้าใบเสนอราคา</button></div></div>
    <div class="pl-rooms noprint" id="plRooms" role="group" aria-label="ประเภทห้อง">${Object.keys(RT).map(id => `<button data-room="${id}" aria-pressed="${id === A.room}"><b>${RT[id].name}</b><small>${cm(RT[id].W) / 100} × ${cm(RT[id].L) / 100} ม.</small></button>`).join('')}</div>
    <div class="pl">
      <div class="pl-a">
        <div class="pl-box"><p class="lbl">ขนาดห้อง <em>ซม.</em></p>
          <div class="pl-in"><label>กว้าง<input id="plW" type="number" inputmode="numeric" min="150" max="900" step="10" value="${cm(S.W)}"></label>
            <label>ยาว<input id="plL" type="number" inputmode="numeric" min="150" max="900" step="10" value="${cm(S.L)}"></label></div>
          <div class="pl-pre">${[[300, 300], [300, 350], [350, 400], [400, 450]].map(([w, l]) => `<button data-pre="${w},${l}">${(w / 100).toFixed(1)} × ${(l / 100).toFixed(1)} ม.</button>`).join('')}</div></div>
        <div class="pl-box"><p class="lbl">ประตู · หน้าต่าง <em>ลากบนแปลนเพื่อย้าย</em></p>
          <div class="pl-in"><label>ประตูกว้าง<select id="plDw">${[700, 800, 900].map(v => `<option value="${v}"${v === S.door.w ? ' selected' : ''}>${v / 10} ซม.</option>`).join('')}</select></label>
            <label>หน้าต่างกว้าง<input id="plWw" type="number" inputmode="numeric" min="40" max="400" step="10" value="${cm(S.win.w)}"></label></div>
          <button class="small" id="plFlip">สลับข้างบานพับประตู</button></div>
      </div>
      <div class="pl-m">
        <div class="pl-vt"><div class="seg" id="plMode" role="group" aria-label="มุมมอง"><button data-mode="2d" aria-pressed="true">แปลน 2D</button><button data-mode="3d" aria-pressed="false">ดูแบบ 3D</button></div>
          <div class="seg" id="pl3c" hidden><button data-v3="0">มุม 3/4</button><button data-v3="1">มองจากบน</button><button data-z3="-0.15" aria-label="ซูมเข้า">+</button><button data-z3="0.15" aria-label="ซูมออก">−</button></div></div>
        <div class="pl-tool" id="plTool"></div>
        <div class="pl-cv" id="plCv"><svg id="plSvg" class="pl-svg" tabindex="0" role="application" aria-label="แปลนห้องมองจากด้านบน ลากสินค้าเพื่อย้าย"></svg></div>
        <div class="pl-3d" id="pl3d" hidden><div class="v-load">กำลังโหลดโมเดล…</div>
          <div class="pl-3b noprint" role="group" aria-label="จัดการสินค้าที่เลือก" hidden>${btn3('rot', 'หมุน 90°')}${btn3('dup', 'ทำซ้ำ')}${btn3('del', 'ลบ')}</div>
          <div class="pl-3w" id="pl3w" role="status" hidden></div>
          <span class="pl-3n">ภาพจำลองจากโมเดลจริง · ความสูงผนัง/ประตู/หน้าต่างเพื่อการแสดงผลเท่านั้น</span></div>
        <div class="pl-leg"><span><i class="lg-g"></i>ช่องเล็ก 10 ซม. · ช่องใหญ่ 1 ม.</span><span><i class="lg-f"></i>เส้นเข้ม = ด้านหน้า</span><span><i class="lg-z"></i>พื้นที่ใช้งาน 60 ซม.</span><span><i class="lg-w"></i>ไม่ถึง 60 ซม.</span><span><i class="lg-r"></i>ชน / เกินห้อง</span></div>
        <ul class="pl-warn" id="plWarn" aria-live="polite"></ul>
        <div class="pl-sum" id="plSum"></div>
      </div>
      <div class="pl-b">
        <div class="pl-box"><p class="lbl">ผิว</p><div class="seg" id="plFin">${B.finishes.map(f => `<button data-f="${f.key}" aria-pressed="${f.key === S.finish}">${f.en}</button>`).join('')}</div></div>
        <div class="pl-box"><p class="lbl">สินค้า <em>ขนาด ${offName(offer)} · ราคา ${offName(offer)}</em></p><div class="pl-list">${P.map(row).join('')}</div>
          ${offer === 'E2' ? '<p class="flag">ใช้ขนาดของข้อเสนอ E-2 · ชิ้นที่ไม่ระบุใช้ขนาดแบบ BEGIN</p>' : ''}
          <div class="pl-pre"><button id="plSample">วางชุดตัวอย่าง</button><button id="plClear">ล้างห้อง</button></div></div>
        <p class="note-s">ระยะ 60 ซม. (ทางเดิน/เปิดลิ้นชัก/เปิดบาน) และเกณฑ์ "สูงเกิน 100 ซม. อาจบังหน้าต่าง" เป็นค่าตั้งต้นสำหรับวางแผน ไม่ใช่สเปกสินค้า ·
          เตียง: ซ้าย/ขวา = มองจากปลายเตียง และไม่มีลิ้นชักในช่วง 50 ซม. ทางหัวเตียง</p>
      </div>
    </div>`;
  const svg = $('#plSvg');
  function scene(st) {
    const lw = 1 / k, fs = 12 / k, halo = `stroke-width="${3.2 / k}"`, dash = `stroke-dasharray="${5 / k} ${4 / k}"`;
    const oakPat = (id, rot) => `<pattern id="${id}" width="1400" height="700" patternUnits="userSpaceOnUse"${rot ? ' patternTransform="rotate(90)"' : ''}><image href="${B.img.oak}" width="1400" height="700" preserveAspectRatio="xMidYMid slice"/></pattern>`;
    let h = `<defs><pattern id="plG1" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#efeeea" stroke-width="${lw}"/></pattern>
      <pattern id="plG2" width="1000" height="1000" patternUnits="userSpaceOnUse"><path d="M1000 0H0V1000" fill="none" stroke="#d9d7d1" stroke-width="${lw}"/></pattern>
      ${oakPat('plOak0', 0)}${oakPat('plOak1', 1)}</defs>`;
    h += `<rect x="${-T}" y="${-T}" width="${S.W + 2 * T}" height="${S.L + 2 * T}" fill="#2a2926"/>
      <rect width="${S.W}" height="${S.L}" fill="#fff"/><rect width="${S.W}" height="${S.L}" fill="url(#plG1)"/><rect width="${S.W}" height="${S.L}" fill="url(#plG2)"/>`;
    const ty = -T - fs * 0.9, tx = -T - fs * 0.9;
    h += `<text class="pl-rd" x="${S.W / 2}" y="${ty}" font-size="${fs}">กว้าง ${cm(S.W)} ซม.</text>
      <text class="pl-rd" x="${tx}" y="${S.L / 2}" font-size="${fs}" transform="rotate(-90 ${tx} ${S.L / 2})">ยาว ${cm(S.L)} ซม.</text>`;
    [['door', S.door], ['win', S.win]].forEach(([kind, o]) => {
      const g = gapRect(o), n = DIR[o.wall], hr = opRect(o, kind === 'door' ? o.w : 320);
      const mid = wallPt(o.wall, o.at + o.w / 2), off = T + fs * (o.wall % 2 ? 0.9 : 1.1);
      const lab = [mid[0] - n[0] * off, mid[1] - n[1] * off + (o.wall % 2 ? 0 : fs * 0.35)];
      const lrot = o.wall % 2 ? ` transform="rotate(${o.wall === 1 ? 90 : -90} ${lab[0]} ${lab[1]})" dominant-baseline="middle"` : '';
      h += `<g class="pl-op" data-op="${kind}"><rect class="pl-hit" x="${Math.min(g[0], hr.x)}" y="${Math.min(g[1], hr.y)}" width="${Math.max(g[0] + g[2], hr.x + hr.w) - Math.min(g[0], hr.x)}" height="${Math.max(g[1] + g[3], hr.y + hr.h) - Math.min(g[1], hr.y)}"/>`;
      if (kind === 'door') {
        const a = wallPt(o.wall, o.at), b = wallPt(o.wall, o.at + o.w), he = o.flip ? b : a, ot = o.flip ? a : b, le = [he[0] + n[0] * o.w, he[1] + n[1] * o.w];
        const cr = (le[0] - he[0]) * (ot[1] - he[1]) - (le[1] - he[1]) * (ot[0] - he[0]);
        h += `<rect x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[3]}" fill="#fff"/>
          <path class="pl-sw" d="M${he} L${le} A${o.w} ${o.w} 0 0 ${cr > 0 ? 1 : 0} ${ot} Z"/><path class="pl-arc" d="M${le} A${o.w} ${o.w} 0 0 ${cr > 0 ? 1 : 0} ${ot}" ${dash}/>
          <line class="pl-leaf" x1="${he[0]}" y1="${he[1]}" x2="${le[0]}" y2="${le[1]}"/>`;
      } else {
        const hz = g[2] > g[3], l1 = hz ? `M${g[0]} ${g[1] + g[3] / 2}h${g[2]}` : `M${g[0] + g[2] / 2} ${g[1]}v${g[3]}`;
        h += `<rect class="pl-win" x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[3]}"/><path class="pl-winl" d="${l1}"/>`;
      }
      h += `<text class="pl-ol" x="${lab[0]}" y="${lab[1]}" font-size="${fs * 0.9}"${lrot}>${kind === 'door' ? 'ประตู' : 'หน้าต่าง'} ${cm(o.w)}</text></g>`;
    });
    S.items.forEach(it => st.get(it.id).z.forEach(z => { if (z.r.w > 0 && z.r.h > 0) h += `<rect class="pl-z${z.ok ? '' : ' warn'}" x="${z.r.x}" y="${z.r.y}" width="${z.r.w}" height="${z.r.h}" ${dash}/>`; }));
    S.items.forEach(it => {
      const b = box(it), s = st.get(it.id), f = DIR[it.r];
      const fe = f[0] ? (f[0] > 0 ? [b.x + b.w, b.y, b.x + b.w, b.y + b.h] : [b.x, b.y, b.x, b.y + b.h]) : (f[1] > 0 ? [b.x, b.y + b.h, b.x + b.w, b.y + b.h] : [b.x, b.y, b.x + b.w, b.y]);
      const F = 40, fr = f[0] ? { x: f[0] > 0 ? b.x + b.w - F : b.x, y: b.y, w: F, h: b.h } : { x: b.x, y: f[1] > 0 ? b.y + b.h - F : b.y, w: b.w, h: F };
      const nm = SHORT[it.key], cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const vert = b.h > b.w * 1.2 && nm.length * fs * 0.6 > b.w * 0.9, span = (vert ? b.h : b.w) * k, two = span > 96 && (vert ? b.w : b.h) * k > 40;
      h += `<g class="pl-it${it.id === sel ? ' on' : ''}${s.bad ? ' bad' : ''}" data-id="${it.id}">
        <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#plOak${it.r % 2})"/>
        ${S.finish === 'two' ? `<rect x="${fr.x}" y="${fr.y}" width="${fr.w}" height="${fr.h}" fill="#f7f6f2"/>` : ''}
        <rect class="pl-body" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>
        <line class="pl-fe" x1="${fe[0]}" y1="${fe[1]}" x2="${fe[2]}" y2="${fe[3]}"/>
        <g${vert ? ` transform="rotate(-90 ${cx} ${cy})"` : ''}>${span > 44 ? `<text class="pl-t" x="${cx}" y="${cy + (two ? -fs * 0.2 : fs * 0.35)}" font-size="${fs}" ${halo}>${nm}</text>` : ''}
        ${two ? `<text class="pl-t s" x="${cx}" y="${cy + fs * 1}" font-size="${fs * 0.86}" ${halo}>${cm(b.s[0])} × ${cm(b.s[1])}</text>` : ''}</g></g>`;
    });
    const it = S.items.find(i => i.id === sel);
    if (it) {
      const b = box(it), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      [[b.x, cy, 0, cy, b.x], [b.x + b.w, cy, S.W, cy, S.W - b.x - b.w], [cx, b.y, cx, 0, b.y], [cx, b.y + b.h, cx, S.L, S.L - b.y - b.h]].forEach(([x1, y1, x2, y2, v]) => {
        if (v < 5) return;
        h += `<line class="pl-dl" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text class="pl-dt" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 + fs * 0.35}" font-size="${fs}" ${halo}>${cm(v)}</text>`;
      });
    }
    return h;
  }
  function render() {
    svg.setAttribute('viewBox', `${-M} ${-M} ${S.W + 2 * M} ${S.L + 2 * M}`);
    const rc = svg.getBoundingClientRect();
    if (rc.width) k = Math.min(rc.width / (S.W + 2 * M), rc.height / (S.L + 2 * M));
    const { st, warn } = check();
    if (mode !== '3d') svg.innerHTML = scene(st);
    if (mode === '3d') {
      const snap3 = { sel, W: S.W, L: S.L, door: { ...S.door }, win: { ...S.win }, finish: S.finish,
        items: S.items.map(i => { const b = box(i); return { id: i.id, bad: st.get(i.id).bad, key: i.key, s: b.s, x: b.x, y: b.y, w: b.w, h: b.h, r: i.r, opt: i.opt }; }) };
      const sig = JSON.stringify(snap3);
      if (!window.__room3d) { window.__room3d = window.BeginRoom3D($('#pl3d'), snap3, api3); last3 = sig; }
      else if (sig !== last3) { window.__room3d.update(snap3); last3 = sig; }
      const bad = warn.filter(w => w[0] === 'r'), w3 = $('#pl3w');
      w3.hidden = !bad.length; w3.textContent = bad.length ? bad[0][2] + (bad.length > 1 ? ` · และอีก ${bad.length - 1} จุด` : '') : '';
    }
    const it = S.items.find(i => i.id === sel);
    if (mode === '3d' && !it) $('#plTool').innerHTML = `<span class="hint">ลากสินค้าเพื่อย้าย · คลิกสินค้าเพื่อหมุน ทำซ้ำ หรือลบ · ลากพื้นที่ว่างเพื่อหมุนมุมมอง</span>`;
    else if (!it) $('#plTool').innerHTML = `<span class="hint">คลิกสินค้าบนแปลนเพื่อหมุน ทำซ้ำ หรือลบ · ลากเพื่อย้าย · ลากประตู/หน้าต่างไปผนังอื่นได้</span>`;
    else {
      const p = byKey(it.key), b = box(it);
      $('#plTool').innerHTML = `<b class="pl-sel">${p.en}<small>${cm(b.s[0])} × ${cm(b.s[1])} × ${cm(b.s[2])} ซม.</small></b>
        <button class="small" data-act="rot">หมุน 90°</button><button class="small" data-act="dup">ทำซ้ำ</button><button class="small" data-act="del">ลบ</button>
        ${p.options ? `<span class="seg pl-opt">${p.options.items.filter(o => o[0] !== 'H').map(o => `<button data-opt="${o[0]}" aria-pressed="${it.opt === o[0]}">${o[1]}</button>`).join('')}</span>` : ''}`;
    }
    $('#plWarn').innerHTML = warn.length ? warn.map(([t, id, m]) => `<li class="${t}"><button data-sel="${id}">${m}</button></li>`).join('')
      : S.items.length ? '<li class="ok">ไม่มีชิ้นชนกัน · พื้นที่ใช้งานผ่านเกณฑ์ 60 ซม. ทุกชิ้น</li>' : '';
    const n = S.items.length, area = S.items.reduce((s, i) => { const b = box(i); return s + b.w * b.h; }, 0);
    const tot = S.items.reduce((s, i) => s + (priceOf(byKey(i.key), offer, i.opt) || 0), 0);
    const pend = S.items.some(i => priceOf(byKey(i.key), offer, i.opt) == null);
    $('#plSum').innerHTML = n ? `<div><span>วางแล้ว</span><b>${n} ชิ้น</b></div><div><span>เฟอร์นิเจอร์ใช้พื้นที่</span><b>${Math.round(area / (S.W * S.L) * 100)}%</b></div>
      <div><span>รวม ${offName(offer)} · ${B.finishes.find(f => f.key === S.finish).en}${pend ? ' (ไม่รวมรายการรอราคา)' : ''}</span><b>${fmt(tot)}</b></div>`
      : '<p class="hint">ห้องยังว่าง · กด "+ วาง" ที่รายการสินค้า</p>';
    root.querySelectorAll('[data-n]').forEach(e => { const c = S.items.filter(i => i.key === e.dataset.n).length; e.textContent = c; e.classList.toggle('on', !!c); const m = e.parentNode.querySelector('[data-unplace]'); if (m) m.disabled = !c; });
  }
  const pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  function snap(it, b, x, y) {
    const t = 10 / k, xs = [0, S.W - b.w], ys = [0, S.L - b.h];
    S.items.forEach(o => { if (o === it) return; const c = box(o); xs.push(c.x + c.w, c.x - b.w, c.x, c.x + c.w - b.w); ys.push(c.y + c.h, c.y - b.h, c.y, c.y + c.h - b.h); });
    let bx = r10(x), by = r10(y), mx = t, my = t;
    xs.forEach(v => { const d = Math.abs(v - x); if (d < mx) { mx = d; bx = v; } });
    ys.forEach(v => { const d = Math.abs(v - y); if (d < my) { my = d; by = v; } });
    return [bx, by];
  }
  function act(a) {
    const it = S.items.find(i => i.id === sel); if (!it) return;
    if (a === 'rot') {
      const b0 = box(it), cx = b0.x + b0.w / 2, cy = b0.y + b0.h / 2; it.r = (it.r + 1) % 4;
      const b1 = box(it); it.x = r10(cx - b1.w / 2); it.y = r10(cy - b1.h / 2);
      if (b1.w <= S.W) it.x = clamp(it.x, 0, S.W - b1.w); if (b1.h <= S.L) it.y = clamp(it.y, 0, S.L - b1.h);
    }
    if (a === 'del') { S.items = S.items.filter(i => i !== it); sel = null; }
    if (a === 'dup') return place(it.key, it);
    save(); render();
  }
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-id],[data-op]');
    if (!g) { sel = null; render(); return; }
    const p = pt(e);
    if (g.dataset.op) drag = { op: g.dataset.op };
    else { const it = S.items.find(i => i.id === +g.dataset.id); sel = it.id; drag = { it, dx: p.x - it.x, dy: p.y - it.y }; }
    svg.setPointerCapture(e.pointerId); svg.focus({ preventScroll: true }); e.preventDefault(); render();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const p = pt(e);
    if (drag.op) {
      const o = S[drag.op], ds = [p.y, S.W - p.x, S.L - p.y, p.x].map(Math.abs);
      o.wall = ds.indexOf(Math.min(...ds));
      o.at = clamp(r10((o.wall % 2 ? p.y : p.x) - o.w / 2), 0, Math.max(0, wlen(o.wall) - o.w));
    } else { const b = box(drag.it); [drag.it.x, drag.it.y] = snap(drag.it, b, p.x - drag.dx, p.y - drag.dy); }
    render();
  });
  const end = () => { if (drag) { drag = null; save(); } };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  function onKey(e, q) {
    const it = S.items.find(i => i.id === sel); if (!it) return;
    const s = e.shiftKey ? 100 : 10, mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (mv && mode === '3d') { const [a, b] = mv, c = Math.round(Math.cos(q * Math.PI / 2)), n = Math.round(Math.sin(q * Math.PI / 2)), o = box(it);
      it.x = clamp(it.x + a * c + b * n, 0, Math.max(0, S.W - o.w)); it.y = clamp(it.y - a * n + b * c, 0, Math.max(0, S.L - o.h)); save(); render(); }
    else if (mv) { it.x += mv[0]; it.y += mv[1]; save(); render(); }
    else if (e.key === 'r' || e.key === 'R') act('rot');
    else if (e.key === 'Delete' || e.key === 'Backspace') act('del');
    else if (e.key === 'Escape') { sel = null; render(); }
    else return;
    e.preventDefault();
  }
  svg.addEventListener('keydown', e => onKey(e, 0));
  const api3 = {
    pick(id) { sel = id; render(); },
    move(id, x, y) {
      const it = S.items.find(i => i.id === id); if (!it) return; const b = box(it), cx = v => clamp(v, 0, Math.max(0, S.W - b.w)), cy = v => clamp(v, 0, Math.max(0, S.L - b.h));
      const [nx, ny] = snap(it, b, cx(x), cy(y)).map((v, i) => i ? cy(v) : cx(v)); if (nx === it.x && ny === it.y) return;
      it.x = nx; it.y = ny; render();
    },
    drop: () => save(),
    key: (e, q) => onKey(e, q)
  };
  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.room) switchRoom(t.dataset.room);
    else if (t.dataset.mode) setMode(t.dataset.mode);
    else if (t.dataset.v3 && window.__room3d) window.__room3d.view(+t.dataset.v3);
    else if (t.dataset.z3 && window.__room3d) window.__room3d.zoom(+t.dataset.z3);
    else if (t.dataset.place) { place(t.dataset.place); if (mode === '3d') toast('วางแล้ว · ดูตำแหน่งได้ทั้ง 2D และ 3D'); }
    else if (t.dataset.unplace) {
      const same = S.items.filter(i => i.key === t.dataset.unplace), it = same.find(i => i.id === sel) || same[same.length - 1];
      if (it) { S.items = S.items.filter(i => i !== it); if (sel === it.id) sel = null; save(); render(); }
    }
    else if (t.dataset.act) act(t.dataset.act);
    else if (t.dataset.opt) { const it = S.items.find(i => i.id === sel); if (it) { it.opt = t.dataset.opt; save(); render(); } }
    else if (t.dataset.sel) { sel = +t.dataset.sel; render(); }
    else if (t.dataset.pre) { const [w, l] = t.dataset.pre.split(',').map(Number); setRoom(w * 10, l * 10); }
    else if (t.dataset.f) { S.finish = t.dataset.f; root.querySelectorAll('#plFin button').forEach(b => b.setAttribute('aria-pressed', b === t)); save(); render(); }
    else if (t.id === 'plFlip') { S.door.flip = !S.door.flip; save(); render(); }
    else if (t.id === 'plSample') { sample(); save(); render(); toast('วางชุดตัวอย่างแล้ว'); }
    else if (t.id === 'plClear') { S.items = []; sel = null; save(); render(); }
    else if (t.id === 'plPrint') { if (mode === '3d') setMode('2d'); sel = null; render(); print(); }
    else if (t.id === 'plQuote') {
      if (!S.items.length) return toast('ยังไม่มีสินค้าในแปลน');
      S.items.forEach(i => addQ(i.key, S.finish, i.opt, offer));
      toast(`ส่ง ${S.items.length} ชิ้นเข้าใบเสนอราคาแล้ว`);
    }
  });
  function setMode(m) {
    if (m === '3d' && !window.BeginRoom3D) return;
    mode = window.__planMode = m;
    root.querySelectorAll('#plMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    $('#plCv').hidden = m === '3d'; $('#pl3d').hidden = m !== '3d'; $('#pl3c').hidden = m !== '3d';
    if (m === '2d' && window.__room3d) { window.__room3d.dispose(); window.__room3d = null; last3 = ''; }
    sel = m === '3d' ? null : sel;
    render();
  }
  function switchRoom(id) {
    if (!RT[id] || id === A.room) return;
    save(); loadRoom(id);
    if (fresh) { sample(); S.offer = offer; save(); } else syncOffer();
    root.querySelectorAll('#plRooms button').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === id));
    $('#plRn').textContent = RT[id].name;
    $('#plW').value = cm(S.W); $('#plL').value = cm(S.L); $('#plWw').value = cm(S.win.w); $('#plDw').value = S.door.w;
    last3 = ''; save(); render();
  }
  function setRoom(W, L) {
    S.W = clamp(r10(W), 1500, 9000); S.L = clamp(r10(L), 1500, 9000);
    [S.door, S.win].forEach(o => { o.w = Math.min(o.w, wlen(o.wall)); o.at = clamp(o.at, 0, wlen(o.wall) - o.w); });
    $('#plW').value = cm(S.W); $('#plL').value = cm(S.L); save(); render();
  }
  const num = (el, f) => el.addEventListener('change', () => { const v = +el.value; if (v > 0) f(v * 10); });
  num($('#plW'), v => setRoom(v, S.L)); num($('#plL'), v => setRoom(S.W, v));
  num($('#plWw'), v => { S.win.w = clamp(r10(v), 400, Math.min(4000, wlen(S.win.wall))); S.win.at = clamp(S.win.at, 0, wlen(S.win.wall) - S.win.w); $('#plWw').value = cm(S.win.w); save(); render(); });
  $('#plDw').addEventListener('change', e => { S.door.w = +e.target.value; S.door.at = clamp(S.door.at, 0, wlen(S.door.wall) - S.door.w); save(); render(); });
  if (window.__planRO) window.__planRO.disconnect();
  window.__planRO = new ResizeObserver(() => render());
  window.__planRO.observe($('#plCv'));
  if (mode === '3d') setMode('3d');
  if (ctx.room && RT[ctx.room] && ctx.room !== A.room) switchRoom(ctx.room);
  if (ctx.add) place(ctx.add); else render();
};
