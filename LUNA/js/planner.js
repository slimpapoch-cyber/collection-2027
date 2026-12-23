window.LunaPlanner = function (root, ctx) {
  const { D, fmt, addQ, toast, load3 } = ctx;
  const SK = 'luna-plan-v1', WALK = 600, SEAT = 900, TALL = 1000, T = 100, M = 600;
  const ALL = D.items.map(i => ({ key: i.k, name: i.name, size: i.size, price: i.price, luna: true, hasO2: i.hasO2 })).concat(D.extras.map(e => ({ ...e, key: e.id })));
  const byKey = k => ALL.find(p => p.key === k);
  const SHORT = { C1: 'ถาดหลังบาน', C2: 'บานกระจก', C3: 'กระจกบน', C4: '3 ลิ้นชัก', C5: '4 ลิ้นชัก', C6: 'ช่องโล่ง', C7: 'ตะกร้าผ้า', C8: 'ซักรีดสูง', C9: 'เพ็กบอร์ด' };
  const ROOMS = {
    living: { name: 'ห้องนั่งเล่น', W: 4000, L: 5000, pre: [[350, 400], [400, 500], [450, 600]], extras: ['1308515', '1169608', '1308158'],
      door: { wall: 2, at: 3000, w: 800, flip: true }, win: { wall: 1, at: 1500, w: 1600 },
      set: [['1308158', 690, 2450, 2], ['C2', 0, 0, 0], ['C9', 800, 0, 0], ['C3', 1700, 0, 0], ['C6', 2500, 0, 0], ['C5', 3600, 1500, 1], ['C4', 3600, 2300, 1], ['1308515', 0, 3520, 2, 'R'], ['1169608', 1290, 2900, 2]] },
    work: { name: 'ห้องทำงาน', W: 3000, L: 3500, pre: [[250, 300], [300, 350], [350, 400]], extras: ['1277912'],
      door: { wall: 2, at: 2000, w: 800, flip: true }, win: { wall: 1, at: 1300, w: 1200 },
      set: [['C3', 0, 0, 0], ['C2', 800, 0, 0], ['C9', 1600, 0, 0], ['C5', 0, 1300, 3], ['C4', 0, 2100, 3], ['1277912', 2400, 1300, 1]] },
    dining: { name: 'ห้องรับประทานอาหาร', W: 3500, L: 4000, pre: [[300, 350], [350, 400], [400, 500]], extras: ['1327462'],
      door: { wall: 2, at: 2500, w: 800, flip: true }, win: { wall: 1, at: 1400, w: 1400 },
      set: [['C6', 0, 0, 3], ['C1', 0, 800, 3], ['C5', 1900, 0, 0], ['C4', 2700, 0, 0], ['1327462', 1500, 1500, 1]] },
    laundry: { name: 'ห้องซักล้าง', W: 2500, L: 3000, pre: [[200, 250], [250, 300], [300, 300]], extras: ['washer'],
      door: { wall: 2, at: 1600, w: 800, flip: true }, win: { wall: 3, at: 600, w: 900 },
      set: [['C8', 600, 0, 0], ['C1', 1600, 0, 0], ['C7', 0, 500, 3], ['washer', 0, 1550, 3]] }
  };
  const SMALL = {
    living: { W: 3500, L: 4000, door: { wall: 2, at: 2700, w: 800, flip: true }, win: { wall: 1, at: 1500, w: 1600 },
      set: [['1308158', 690, 1450, 2], ['C2', 0, 0, 0], ['C9', 800, 0, 0], ['C3', 1700, 0, 0], ['C6', 2500, 0, 0], ['C5', 3100, 1000, 1], ['1308515', 0, 2520, 2, 'R'], ['1169608', 1290, 1900, 2]] },
    work: { W: 2500, L: 3000, door: { wall: 2, at: 1700, w: 800, flip: true }, win: { wall: 1, at: 1000, w: 1200 },
      set: [['C3', 0, 0, 0], ['C2', 800, 0, 0], ['C9', 1600, 0, 0], ['C5', 0, 1300, 3], ['C4', 0, 2100, 3], ['1277912', 1900, 1000, 1]] },
    dining: { W: 3000, L: 3500, door: { wall: 2, at: 2200, w: 800, flip: true }, win: { wall: 1, at: 1100, w: 1400 },
      set: [['C6', 0, 0, 3], ['C1', 0, 800, 3], ['C5', 1400, 0, 0], ['C4', 2200, 0, 0], ['1327462', 1300, 1100, 1]] },
    laundry: { W: 2000, L: 2500, door: { wall: 2, at: 1200, w: 800, flip: true }, win: { wall: 3, at: 1050, w: 900 },
      set: [['C8', 0, 0, 0], ['C1', 1000, 0, 0], ['C7', 0, 1000, 3], ['washer', 1400, 1000, 1]] }
  };
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  const r10 = v => Math.round(v / 10) * 10, cm = v => Math.round(v / 10), m1 = c => (c / 100).toFixed(1);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const $ = s => root.querySelector(s);
  function starter(id, d = ROOMS[id]) {
    let n = 0;
    return { W: d.W, L: d.L, door: { ...d.door }, win: { ...d.win }, seq: d.set.length,
      items: d.set.map(([key, x, y, r, opt]) => ({ id: ++n, key, x, y, r, opt: opt || null })) };
  }
  function resize(s, W, L) {
    s.items.forEach(it => { if (it.r === 1) it.x += W - s.W; else if (it.r === 2) it.y += L - s.L; });
    s.W = W; s.L = L;
    [s.door, s.win].forEach(o => { const len = o.wall % 2 ? L : W; o.w = Math.min(o.w, len); o.at = clamp(o.at, 0, len - o.w); });
    return s;
  }
  const isSmall = (id, W, L) => SMALL[id].W === W && SMALL[id].L === L;
  const sample = (id, W, L) => isSmall(id, W, L) ? starter(id, SMALL[id]) : resize(starter(id), W, L);
  const look = s => JSON.stringify([s.door, s.win].map(o => [o.wall, o.at, o.w, o.flip]).concat(s.items.map(i => [i.key, i.x, i.y, i.r, i.opt])));
  const untouched = (id, s) => [sample(id, s.W, s.L), resize(starter(id), s.W, s.L)].some(x => look(x) === look(s));
  const okRoom = s => s && s.W > 0 && s.L > 0 && s.door && s.win && Array.isArray(s.items);
  let A = null; try { A = JSON.parse(localStorage.getItem(SK)); } catch (e) { A = null; }
  if (!A || !A.rooms) A = { room: 'living', finish: 'O1', rooms: {} };
  if (ROOMS[ctx.room]) A.room = ctx.room;
  if (!ROOMS[A.room]) A.room = 'living';
  Object.keys(ROOMS).forEach(id => { if (!okRoom(A.rooms[id])) A.rooms[id] = starter(id); A.rooms[id].items = A.rooms[id].items.filter(i => byKey(i.key)); });
  let S = A.rooms[A.room], sel = null, k = 0.2, drag = null, mode = '2d', R3 = null, last3 = '', dead = false;
  const save = () => { try { localStorage.setItem(SK, JSON.stringify(A)); } catch (e) {} };
  const box = it => { const p = byKey(it.key), s = p.size, q = it.r % 2; return { x: it.x, y: it.y, w: q ? s[1] : s[0], h: q ? s[0] : s[1], H: s[2], s, p }; };
  const EPS = 10;
  const hit = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
  const inside = b => b.x > -1 && b.y > -1 && b.x + b.w < S.W + 1 && b.y + b.h < S.L + 1;
  const strip = (b, [dx, dy], d) => dx ? { x: dx > 0 ? b.x + b.w : b.x - d, y: b.y, w: d, h: b.h } : { x: b.x, y: dy > 0 ? b.y + b.h : b.y - d, w: b.w, h: d };
  const wlen = w => w % 2 ? S.L : S.W;
  const wallPt = (w, t) => [[t, 0], [S.W, t], [t, S.L], [0, t]][w];
  const opRect = (o, d) => [{ x: o.at, y: 0, w: o.w, h: d }, { x: S.W - d, y: o.at, w: d, h: o.w }, { x: o.at, y: S.L - d, w: o.w, h: d }, { x: 0, y: o.at, w: d, h: o.w }][o.wall];
  const gapRect = o => [[o.at, -T, o.w, T], [S.W, o.at, T, o.w], [o.at, S.L, o.w, T], [-T, o.at, T, o.w]][o.wall];
  const solid = () => S.items.filter(i => !byKey(i.key).flat);
  const zones = it => {
    const b = box(it), f = DIR[it.r], u = b.p.use, z = (d, n, label) => ({ d, n, label, z: strip(b, d, n) });
    if (b.p.luna || u === 'washer') return [z(f, WALK, 'ด้านหน้า')];
    if (u === 'desk') return [z(f, SEAT, 'ฝั่งเก้าอี้')];
    if (u === 'dining') return [z(f, SEAT, 'ฝั่งเก้าอี้'), z([-f[0], -f[1]], SEAT, 'ฝั่งเก้าอี้')];
    return [];
  };
  function free(it, [dx, dy], z) {
    let g; const others = solid().filter(o => o !== it).map(box);
    if (dx) {
      const f = dx > 0 ? z.x : z.x + z.w; g = dx > 0 ? S.W - f : f;
      others.forEach(c => { if (c.y < z.y + z.h - EPS && z.y < c.y + c.h - EPS) { const v = dx > 0 ? c.x - f : f - (c.x + c.w); if (v > -EPS) g = Math.min(g, v); } });
    } else {
      const f = dy > 0 ? z.y : z.y + z.h; g = dy > 0 ? S.L - f : f;
      others.forEach(c => { if (c.x < z.x + z.w - EPS && z.x < c.x + c.w - EPS) { const v = dy > 0 ? c.y - f : f - (c.y + c.h); if (v > -EPS) g = Math.min(g, v); } });
    }
    return Math.max(0, g);
  }
  function check() {
    const st = new Map(), warn = [];
    S.items.forEach(it => st.set(it.id, { bad: false, z: [] }));
    S.items.forEach(it => { if (!inside(box(it))) { st.get(it.id).bad = true; warn.push(['r', it.id, `${byKey(it.key).name} เกินขอบห้อง`]); } });
    solid().forEach((it, n, list) => {
      const b = box(it), p = b.p, s = st.get(it.id);
      list.slice(n + 1).forEach(o => { if (hit(b, box(o))) { s.bad = st.get(o.id).bad = true; warn.push(['r', it.id, `${p.name} ชนกับ ${byKey(o.key).name}`]); } });
      if (hit(b, opRect(S.door, S.door.w))) { s.bad = true; warn.push(['r', it.id, `${p.name} ขวางบานประตู`]); }
      if (b.H > TALL && hit(b, opRect(S.win, 300))) warn.push(['a', it.id, `${p.name} สูง ${cm(b.H)} ซม. อาจบังหน้าต่าง`]);
      zones(it).forEach(({ d, z, n: need, label }) => {
        const g = free(it, d, z), ok = g >= need; s.z.push({ r: z, ok });
        if (!ok) warn.push(['a', it.id, `${label} ${p.name} เหลือ ${cm(g)} ซม. (ควรมี ${cm(need)})`]);
      });
    });
    return { st, warn };
  }
  function place(key, from) {
    const p = byKey(key); if (!p) return;
    const it = { id: S.seq = (S.seq || 0) + 1, key, x: 0, y: 0, r: from ? from.r : 0, opt: from ? from.opt : (p.options ? p.options[0][0] : null) };
    let good = false, found = false;
    if (!p.flat) {
      const bodies = solid().map(box), door = opRect(S.door, S.door.w), r0 = it.r, need = Math.max(WALK, ...zones(it).map(z => z.n));
      const strict = bodies.concat(solid().flatMap(o => zones(o).map(z => z.z)), [door], box(it).H > TALL ? [opRect(S.win, 300)] : []), loose = bodies.concat([door]);
      const steps = e => { const a = []; for (let v = 0; v <= e; v += 50) a.push(v); if (e > 0 && e % 50) a.push(e); return a; };
      const scan = (r, obs, tight) => {
        it.r = r; const b = box(it);
        for (const y of steps(S.L - b.h)) for (const x of steps(S.W - b.w)) {
          const c = { x, y, w: b.w, h: b.h };
          if (tight && ![c.y < 1, c.x + c.w > S.W - 1, c.y + c.h > S.L - 1, c.x < 1][r]) continue;
          if (obs.some(o => hit(c, o))) continue;
          if (tight) { const fz = strip(c, DIR[r], need); if (!inside(fz) || bodies.some(o => hit(fz, o))) continue; }
          it.x = x; it.y = y; return true;
        }
        return false;
      };
      good = [0, 1, 2, 3].some(n => scan((r0 + n) % 4, strict, true)); found = good || scan(r0, loose, false);
      if (!found) it.r = r0;
    }
    if (!found) { const b = box(it); it.x = r10(Math.max(0, (S.W - b.w) / 2)); it.y = r10(Math.max(0, (S.L - b.h) / 2)); }
    S.items.push(it); sel = it.id; save(); render();
    toast(p.flat || good ? `วาง ${p.name} แล้ว ลากเพื่อย้าย` : found ? 'ที่ว่างเหลือน้อย ดูจุดเตือนใต้แปลน' : `ที่ว่างไม่พอ วาง ${p.name} ไว้กลางห้อง`);
  }
  const row = p => `<div class="pl-p"><img src="${p.luna ? `img/${p.key}_O1_closed.jpg` : `img/plan_${p.use}.svg`}" alt="" loading="lazy"><div><b>${p.name}</b><small>${cm(p.size[0])} × ${cm(p.size[1])} ซม.${p.luna ? ` · ฿${fmt(p.price)}` : p.generic ? ' · ขนาดทั่วไป' : ` · <a href="https://www.homepro.co.th/p/${p.key}" target="_blank" rel="noopener">HomePro ↗</a>`}</small></div>
    <div class="pl-step"><button data-unplace="${p.key}" aria-label="ลด ${p.name} 1 ชิ้น" disabled>−</button><b class="pl-c" data-n="${p.key}">0</b><button data-place="${p.key}" aria-label="เพิ่ม ${p.name} 1 ชิ้น">+</button></div></div>`;
  root.innerHTML = `
    <div class="pl-h"><div><h1>จัดห้องตามขนาดจริง</h1><p>เลือกห้อง ใส่ขนาด แล้วลากตู้วางบนแปลน ระบบเช็กทางเดินให้</p></div>
      <div class="pl-acts noprint"><button class="cta line" id="plPrint">พิมพ์แปลน</button><button class="cta dark" id="plQuote">ส่งเข้าใบเสนอราคา</button></div></div>
    <div class="pl-rooms noprint" id="plRooms" role="group" aria-label="เลือกห้อง">${Object.entries(ROOMS).map(([id, r]) => `<button data-room="${id}" aria-pressed="false"><b>${r.name}</b><small data-rs="${id}"></small></button>`).join('')}</div>
    <h2 class="print-only pl-pt" id="plPt"></h2>
    <div class="pl">
      <div class="pl-a">
        <div class="pl-box"><p class="pl-l">ขนาดห้อง <em>ซม.</em></p>
          <div class="pl-in"><label>กว้าง<input id="plW" type="number" inputmode="numeric" min="150" max="900" step="10"></label><label>ยาว<input id="plL" type="number" inputmode="numeric" min="150" max="900" step="10"></label></div>
          <div class="pl-pre" id="plPre"></div></div>
        <div class="pl-box"><p class="pl-l">ประตูและหน้าต่าง <em>ลากบนแปลนเพื่อย้าย</em></p>
          <div class="pl-in"><label>ประตูกว้าง<select id="plDw">${[700, 800, 900].map(v => `<option value="${v}">${v / 10} ซม.</option>`).join('')}</select></label><label>หน้าต่างกว้าง<input id="plWw" type="number" inputmode="numeric" min="40" max="400" step="10"></label></div>
          <div class="pl-pre"><button id="plFlip">สลับข้างบานพับประตู</button></div></div>
      </div>
      <div class="pl-m">
        <div class="pl-vt noprint"><div class="pl-seg" id="plMode" role="group" aria-label="มุมมอง"><button data-mode="2d" aria-pressed="true">แปลน 2D</button><button data-mode="3d" aria-pressed="false">ดูแบบ 3D</button></div>
          <div class="pl-seg" id="pl3c" hidden><button data-v3="0">มุม 3/4</button><button data-v3="1">มองจากบน</button><button data-z3="-0.15" aria-label="ซูมเข้า">+</button><button data-z3="0.15" aria-label="ซูมออก">−</button></div></div>
        <div class="pl-tool noprint" id="plTool"></div>
        <div class="pl-cv" id="plCv"><svg id="plSvg" class="pl-svg" tabindex="0" role="application" aria-label="แปลนห้องมองจากด้านบน ลากสินค้าเพื่อย้าย ใช้ปุ่มลูกศรเลื่อนทีละ 1 ซม."></svg></div>
        <div class="pl-3d" id="pl3d" hidden><div class="v-load">กำลังโหลดโมเดล</div><button class="pl-3r noprint" data-act="rot" aria-label="หมุนสินค้าที่เลือก 90°" title="หมุน 90°" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.5 3.5v4h-4"/></svg></button><span class="pl-3n">ตู้ LUNA จากโมเดลจริง · ของใช้อื่นปั้นตามภาพสินค้า ขนาดภายนอกจริง · ความสูงผนัง ประตู หน้าต่างใช้เพื่อแสดงภาพ</span></div>
        <div class="pl-leg"><span><i class="lg-g"></i>ช่องเล็ก 10 ซม. ช่องใหญ่ 1 ม.</span><span><i class="lg-f"></i>ด้านหน้า</span><span><i class="lg-t"></i>ตู้สูง 180 ซม.</span><span><i class="lg-z"></i>พื้นที่ใช้งาน</span><span><i class="lg-w"></i>แคบเกินไป</span><span><i class="lg-r"></i>ชนหรือเกินห้อง</span></div>
        <ul class="pl-warn" id="plWarn" aria-live="polite"></ul>
        <div class="pl-sum" id="plSum"></div>
      </div>
      <div class="pl-b">
        <div class="pl-box"><p class="pl-l">สีตู้</p><div class="pl-seg" id="plFin"><button data-f="O1">ขาวล้วน</button><button data-f="O2">ขาว + ลายไม้</button></div></div>
        <div id="plLists"></div>
        <div class="pl-pre"><button id="plSample">วางชุดตัวอย่างใหม่</button><button id="plClear">ล้างห้อง</button></div>
        <p class="pl-note">พื้นที่ใช้งานหน้าตู้ 60 ซม. ฝั่งเก้าอี้ 90 ซม. และขนาดห้องที่ตั้งไว้ เป็นค่าตั้งต้นสำหรับวางแผน ไม่ใช่สเปกสินค้า ของใช้จาก HomePro ใช้ขนาดในหน้าสินค้า (22 ธ.ค. 2026) เครื่องซักผ้าเป็นขนาดทั่วไป ให้วัดเครื่องจริงและเผื่อท่อก่อนใช้งาน รูปเก้าอี้ในแปลนเป็นสัญลักษณ์</p>
      </div>
    </div>`;
  const svg = $('#plSvg');
  function fillRoom() {
    const d = ROOMS[A.room], rec = D.room[A.room], other = D.items.map(i => i.k).filter(x => !rec.includes(x));
    root.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === A.room));
    $('#plPre').innerHTML = d.pre.map(([w, l]) => `<button data-pre="${w},${l}">${m1(w)} × ${m1(l)} ม.</button>`).join('');
    $('#plLists').innerHTML = `<div class="pl-box"><p class="pl-l">ตู้ที่ใช้ใน${d.name}</p><div>${rec.map(x => row(byKey(x))).join('')}</div></div>
      <div class="pl-box"><p class="pl-l">ของใช้ในห้อง <em>${d.extras.every(x => byKey(x).generic) ? 'ไม่ใช่สินค้าในชุด' : 'ซื้อแยกที่ HomePro'}</em></p><div>${d.extras.map(x => row(byKey(x))).join('')}</div></div>
      <details class="pl-box"><summary>ตู้ LUNA รุ่นอื่น ${other.length} รุ่น</summary><div>${other.map(x => row(byKey(x))).join('')}</div></details>`;
    syncInputs();
  }
  function syncInputs() { $('#plW').value = cm(S.W); $('#plL').value = cm(S.L); $('#plDw').value = S.door.w; $('#plWw').value = cm(S.win.w); }
  function setType(id) {
    A.room = id; S = A.rooms[id]; sel = null; drag = null; save(); fillRoom(); render();
    history.replaceState(null, '', '#/plan/' + id);
  }
  function symbol(it, b) {
    const [w, d] = b.s, x = -w / 2, y = -d / 2, L = (a, c, e, f) => `<line class="pl-in2" x1="${a}" y1="${c}" x2="${e}" y2="${f}"/>`;
    const R = (a, c, e, f, r) => `<rect class="pl-in2" x="${a}" y="${c}" width="${e}" height="${f}" rx="${r || 0}"/>`;
    const u = b.p.use, body = `<rect class="pl-body" x="${x}" y="${y}" width="${w}" height="${d}"`;
    const chair = (cx, cy, s) => `<rect class="pl-ch" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="${s * 0.25}"/>`;
    if (b.p.luna) {
      const oak = A.finish === 'O2' && b.p.hasO2;
      return `${body}/>${oak ? `<rect class="pl-oak" x="${x}" y="${y}" width="${w}" height="70"/>` : ''}${b.H > TALL ? L(x, y, -x, -y) + L(-x, y, x, -y) : ''}<line class="pl-fe" x1="${x}" y1="${-y}" x2="${-x}" y2="${-y}"/>`;
    }
    if (u === 'sofa') { const s = it.opt === 'L' ? 1 : -1, cw = 950, sd = 950, cx = s > 0 ? x : -x - cw;
      const p = s > 0 ? `M${x} ${y}H${-x}V${y + sd}H${x + cw}V${-y}H${x}Z` : `M${x} ${y}H${-x}V${-y}H${-x - cw}V${y + sd}H${x}Z`;
      return `<path class="pl-body" d="${p}"/><rect class="pl-hold" x="${x}" y="${y}" width="${w}" height="${d}"/>${L(x, y + 250, -x, y + 250)}${L(s > 0 ? cx + cw : cx, y + 250, s > 0 ? cx + cw : cx, y + sd)}`; }
    if (u === 'coffee') return `<ellipse class="pl-body" rx="${w / 2}" ry="${d / 2}"/><rect class="pl-hold" x="${x}" y="${y}" width="${w}" height="${d}"/>`;
    if (u === 'rug') return `<rect class="pl-rug" x="${x}" y="${y}" width="${w}" height="${d}"/>${R(x + 60, y + 60, w - 120, d - 120)}`;
    if (u === 'desk') return `${chair(0, -y + 240, 640)}${body}/>`;
    if (u === 'washer') return `${body}/><circle class="pl-in2" r="${w * 0.3}"/><line class="pl-fe" x1="${x}" y1="${-y}" x2="${-x}" y2="${-y}"/>`;
    if (u === 'dining') return [-1, 1].flatMap(a => [-1, 1].map(c => chair(a * w * 0.24, c * (d / 2 + 130), 450))).join('') + `${body} rx="60"/>`;
    return `${body}/>`;
  }
  function scene(st) {
    const lw = 1 / k, fs = 12 / k, halo = `stroke-width="${3.2 / k}"`, dash = 'stroke-dasharray="5 4"';
    let h = `<defs><pattern id="plG1" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#eeeeea" stroke-width="${lw}"/></pattern>
      <pattern id="plG2" width="1000" height="1000" patternUnits="userSpaceOnUse"><path d="M1000 0H0V1000" fill="none" stroke="#d5d6d2" stroke-width="${lw}"/></pattern></defs>
      <rect class="pl-wall" x="${-T}" y="${-T}" width="${S.W + 2 * T}" height="${S.L + 2 * T}"/><rect width="${S.W}" height="${S.L}" fill="#fff"/><rect width="${S.W}" height="${S.L}" fill="url(#plG1)"/><rect width="${S.W}" height="${S.L}" fill="url(#plG2)"/>`;
    const ty = -T - fs * 1.9, tx = -T - fs * 1.9;
    h += `<text class="pl-rd" x="${S.W / 2}" y="${ty}" font-size="${fs}">กว้าง ${cm(S.W)} ซม.</text><text class="pl-rd" x="${tx}" y="${S.L / 2}" font-size="${fs}" transform="rotate(-90 ${tx} ${S.L / 2})">ยาว ${cm(S.L)} ซม.</text>`;
    [['door', S.door], ['win', S.win]].forEach(([kind, o]) => {
      const g = gapRect(o), n = DIR[o.wall], hr = opRect(o, kind === 'door' ? o.w : 320);
      const mid = wallPt(o.wall, o.at + o.w / 2), off = T + fs * (o.wall % 2 ? 0.9 : 0.8);
      const lab = [mid[0] - n[0] * off, mid[1] - n[1] * off + (o.wall % 2 ? 0 : fs * 0.35)];
      const lrot = o.wall % 2 ? ` transform="rotate(${o.wall === 1 ? 90 : -90} ${lab[0]} ${lab[1]})" dominant-baseline="middle"` : '';
      h += `<g data-op="${kind}"><rect class="pl-hit" x="${Math.min(g[0], hr.x)}" y="${Math.min(g[1], hr.y)}" width="${Math.max(g[0] + g[2], hr.x + hr.w) - Math.min(g[0], hr.x)}" height="${Math.max(g[1] + g[3], hr.y + hr.h) - Math.min(g[1], hr.y)}"/>`;
      if (kind === 'door') {
        const a = wallPt(o.wall, o.at), b = wallPt(o.wall, o.at + o.w), he = o.flip ? b : a, ot = o.flip ? a : b, le = [he[0] + n[0] * o.w, he[1] + n[1] * o.w];
        const cr = (le[0] - he[0]) * (ot[1] - he[1]) - (le[1] - he[1]) * (ot[0] - he[0]);
        h += `<rect x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[3]}" fill="#fff"/><path class="pl-sw" d="M${he} L${le} A${o.w} ${o.w} 0 0 ${cr > 0 ? 1 : 0} ${ot} Z"/><path class="pl-arc" d="M${le} A${o.w} ${o.w} 0 0 ${cr > 0 ? 1 : 0} ${ot}" ${dash}/><line class="pl-leaf" x1="${he[0]}" y1="${he[1]}" x2="${le[0]}" y2="${le[1]}"/>`;
      } else {
        const l1 = g[2] > g[3] ? `M${g[0]} ${g[1] + g[3] / 2}h${g[2]}` : `M${g[0] + g[2] / 2} ${g[1]}v${g[3]}`;
        h += `<rect class="pl-win" x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[3]}"/><path class="pl-winl" d="${l1}"/>`;
      }
      h += `<text class="pl-ol" x="${lab[0]}" y="${lab[1]}" font-size="${fs * 0.9}"${lrot}>${kind === 'door' ? 'ประตู' : 'หน้าต่าง'} ${cm(o.w)}</text></g>`;
    });
    const draw = it => {
      const b = box(it), s = st.get(it.id), nm = SHORT[it.key] || b.p.short, flat = b.p.flat, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const vert = b.h > b.w * 1.2 && nm.length * fs * 0.55 > b.w * 0.9, span = (vert ? b.h : b.w) * k, two = !flat && span > 76 && (vert ? b.w : b.h) * k > 34;
      const ly = flat ? b.y + b.h - fs * 0.6 : cy, lx = flat ? b.x + b.w - fs * 0.6 : cx;
      return `<g class="pl-it${it.id === sel ? ' on' : ''}${s.bad ? ' bad' : ''}${b.p.luna ? '' : ' ex'}" data-id="${it.id}"><g transform="translate(${cx} ${cy}) rotate(${it.r * 90})">${symbol(it, b)}</g>
        <g${vert && !flat ? ` transform="rotate(-90 ${cx} ${cy})"` : ''}>${span > 36 ? `<text class="pl-t"${flat ? ' style="text-anchor:end"' : ''} x="${lx}" y="${ly + (flat ? 0 : two ? -fs * 0.15 : fs * 0.35)}" font-size="${fs * (flat ? 0.86 : 1)}" ${halo}>${nm}</text>` : ''}${two ? `<text class="pl-t s" x="${cx}" y="${cy + fs}" font-size="${fs * 0.84}" ${halo}>${cm(b.s[0])} × ${cm(b.s[1])}</text>` : ''}</g></g>`;
    };
    S.items.filter(i => byKey(i.key).flat).forEach(i => h += draw(i));
    S.items.forEach(it => st.get(it.id).z.forEach(z => { h += `<rect class="pl-z${z.ok ? '' : ' bad'}" x="${z.r.x}" y="${z.r.y}" width="${z.r.w}" height="${z.r.h}" ${dash}/>`; }));
    solid().forEach(i => h += draw(i));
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
  const snap3 = st => ({ sel, W: S.W, L: S.L, door: { ...S.door }, win: { ...S.win }, finish: A.finish, items: S.items.map(i => { const b = box(i); return { id: i.id, bad: st.get(i.id).bad, key: i.key, use: b.p.use || null, s: b.s, x: b.x, y: b.y, w: b.w, h: b.h, r: i.r, opt: i.opt }; }) });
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
  function sync3(st) {
    if (mode !== '3d' || !window.LunaRoom3D) return;
    const s = snap3(st || check().st), sig = JSON.stringify(s);
    if (!R3) R3 = window.LunaRoom3D($('#pl3d'), s, api3); else if (sig !== last3) R3.update(s);
    last3 = sig;
  }
  function render() {
    if (dead) return;
    svg.setAttribute('viewBox', `${-M} ${-M} ${S.W + 2 * M} ${S.L + 2 * M}`);
    const rc = svg.getBoundingClientRect();
    if (rc.width) k = Math.min(rc.width / (S.W + 2 * M), rc.height / (S.L + 2 * M));
    const { st, warn } = check();
    svg.innerHTML = scene(st);
    const it = S.items.find(i => i.id === sel), tool = $('#plTool');
    if (!it && mode === '3d') tool.innerHTML = '<span class="pl-hint">ลากสินค้าเพื่อย้าย คลิกสินค้าเพื่อหมุน ทำซ้ำ หรือลบ ลากพื้นที่ว่างเพื่อหมุนมุมมอง</span>';
    else if (!it) tool.innerHTML = '<span class="pl-hint">คลิกของบนแปลนเพื่อหมุน ทำซ้ำ หรือลบ ลากเพื่อย้าย ประตูและหน้าต่างลากไปผนังอื่นได้</span>';
    else {
      const p = byKey(it.key);
      tool.innerHTML = `<b class="pl-sel">${p.name}<small>${cm(p.size[0])} × ${cm(p.size[1])}${p.flat ? '' : ` × ${cm(p.size[2])}`} ซม.</small></b><button class="small" data-act="rot">หมุน 90°</button><button class="small" data-act="dup">ทำซ้ำ</button><button class="small" data-act="del">ลบ</button>${p.options ? `<span class="pl-seg">${p.options.map(o => `<button data-opt="${o[0]}" aria-pressed="${it.opt === o[0]}">${o[1]}</button>`).join('')}</span>` : ''}`;
    }
    $('#plWarn').innerHTML = warn.length ? warn.map(([t, id, m]) => `<li class="${t}"><button data-sel="${id}">${m}</button></li>`).join('') : S.items.length ? '<li class="ok">ไม่มีชิ้นชนกัน และพื้นที่ใช้งานพอทุกชิ้น</li>' : '';
    const luna = S.items.filter(i => byKey(i.key).luna), area = solid().reduce((s, i) => { const b = box(i); return s + b.w * b.h; }, 0);
    $('#plSum').innerHTML = S.items.length ? `<div><span>ตู้ LUNA</span><b>${luna.length} ชิ้น</b></div><div><span>ของวางบนพื้นที่ห้อง</span><b>${Math.round(area / (S.W * S.L) * 100)}%</b></div><div><span>รวมราคาตู้ (ไม่รวมของซื้อแยก)</span><b>฿${fmt(luna.reduce((s, i) => s + byKey(i.key).price, 0))}</b></div>` : '<p class="pl-hint">ห้องยังว่าง กด + ที่รายการสินค้าเพื่อวางชิ้นแรก</p>';
    root.querySelectorAll('[data-n]').forEach(e => { const c = S.items.filter(i => i.key === e.dataset.n).length; e.textContent = c; e.classList.toggle('on', !!c); e.parentNode.querySelector('[data-unplace]').disabled = !c; });
    root.querySelectorAll('[data-rs]').forEach(e => { const r = A.rooms[e.dataset.rs]; e.textContent = `${m1(cm(r.W))} × ${m1(cm(r.L))} ม.`; });
    root.querySelectorAll('[data-pre]').forEach(e => e.setAttribute('aria-pressed', e.dataset.pre === `${cm(S.W)},${cm(S.L)}`));
    root.querySelectorAll('#plFin button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === A.finish));
    $('#plPt').textContent = `${ROOMS[A.room].name} ${m1(cm(S.W))} × ${m1(cm(S.L))} ม.`;
    sync3(st);
  }
  const pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  function snap(it, b, x, y) {
    const t = 10 / k, xs = [0, S.W - b.w], ys = [0, S.L - b.h];
    if (!b.p.flat) solid().forEach(o => { if (o === it) return; const c = box(o); xs.push(c.x + c.w, c.x - b.w, c.x, c.x + c.w - b.w); ys.push(c.y + c.h, c.y - b.h, c.y, c.y + c.h - b.h); });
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
      o.wall = ds.indexOf(Math.min(...ds)); const w = Math.min(o.w, wlen(o.wall)); o.w = w;
      o.at = clamp(r10((o.wall % 2 ? p.y : p.x) - w / 2), 0, wlen(o.wall) - w);
    } else { const b = box(drag.it); [drag.it.x, drag.it.y] = snap(drag.it, b, p.x - drag.dx, p.y - drag.dy); }
    render();
  });
  const end = () => { if (drag) { drag = null; save(); syncInputs(); } };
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
  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.room) { if (d.room !== A.room) setType(d.room); }
    else if (d.mode) setMode(d.mode);
    else if (d.v3) R3 && R3.view(+d.v3);
    else if (d.z3) R3 && R3.zoom(+d.z3);
    else if (d.place) place(d.place);
    else if (d.unplace) {
      const same = S.items.filter(i => i.key === d.unplace), it = same.find(i => i.id === sel) || same[same.length - 1];
      if (it) { S.items = S.items.filter(i => i !== it); if (sel === it.id) sel = null; save(); render(); }
    }
    else if (d.act) act(d.act);
    else if (d.opt) { const it = S.items.find(i => i.id === sel); if (it) { it.opt = d.opt; save(); render(); } }
    else if (d.sel) { sel = +d.sel; render(); }
    else if (d.pre) { const [w, l] = d.pre.split(',').map(Number); setRoom(w * 10, l * 10); }
    else if (d.f) { A.finish = d.f; save(); render(); }
    else if (t.id === 'plFlip') { S.door.flip = !S.door.flip; save(); render(); }
    else if (t.id === 'plSample') { S = A.rooms[A.room] = isSmall(A.room, S.W, S.L) ? sample(A.room, S.W, S.L) : starter(A.room); sel = null; save(); syncInputs(); render(); toast(`วางชุดตัวอย่าง${ROOMS[A.room].name} ${m1(cm(S.W))} × ${m1(cm(S.L))} ม. แล้ว`); }
    else if (t.id === 'plClear') { S.items = []; sel = null; save(); render(); }
    else if (t.id === 'plPrint') { if (mode === '3d') setMode('2d'); sel = null; render(); print(); }
    else if (t.id === 'plQuote') {
      const luna = S.items.filter(i => byKey(i.key).luna); if (!luna.length) return toast('ยังไม่มีตู้ LUNA ในแปลน');
      luna.forEach(i => addQ(i.key, byKey(i.key).hasO2 ? A.finish : 'O1', 0, 1));
      toast(`ส่งตู้ ${luna.length} ชิ้นเข้าใบเสนอราคาแล้ว`);
    }
  });
  function setMode(m) {
    mode = m;
    root.querySelectorAll('#plMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    $('#plCv').hidden = m === '3d'; $('#pl3d').hidden = m !== '3d'; $('#pl3c').hidden = m !== '3d';
    if (m === '2d' && R3) { R3.dispose(); R3 = null; last3 = ''; }
    if (m === '3d') {
      const l = $('#pl3d .v-load'); l.hidden = false; l.textContent = 'กำลังโหลดโมเดล';
      load3().then(() => { if (!dead) sync3(); }).catch(() => { l.textContent = 'โหลดโมเดลไม่สำเร็จ ต้องต่ออินเทอร์เน็ตเพื่อโหลดไลบรารี 3D'; });
    }
    render();
  }
  function setRoom(W, L) {
    W = clamp(r10(W), 1500, 9000); L = clamp(r10(L), 1500, 9000);
    if (untouched(A.room, S)) { S = A.rooms[A.room] = sample(A.room, W, L); sel = null; } else resize(S, W, L);
    syncInputs(); save(); render();
  }
  const num = (el, f) => el.addEventListener('change', () => { const v = +el.value; if (v > 0) f(v * 10); else syncInputs(); });
  num($('#plW'), v => setRoom(v, S.L)); num($('#plL'), v => setRoom(S.W, v));
  const setOp = (o, w) => { o.w = w; o.at = clamp(o.at, 0, Math.max(0, wlen(o.wall) - w)); syncInputs(); save(); render(); };
  num($('#plWw'), v => setOp(S.win, clamp(r10(v), 400, Math.min(4000, wlen(S.win.wall)))));
  $('#plDw').addEventListener('change', e => setOp(S.door, +e.target.value));
  const ro = new ResizeObserver(() => render()); ro.observe($('#plCv'));
  fillRoom(); save();
  if (byKey(ctx.add)) place(ctx.add); else render();
  return { dispose() { dead = true; ro.disconnect(); if (R3) { R3.dispose(); R3 = null; } } };
};
