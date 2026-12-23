(function () {
  const B = window.BEGIN, P = B.products, app = document.getElementById('app');
  const $ = s => app.querySelector(s);
  const fmt = n => n == null ? 'รอราคา' : '฿' + n.toLocaleString('en-US');
  const dim = p => p.d.map(v => v ?? '—').join(' × ');
  const byKey = k => P.find(p => p.key === k);
  const finName = k => B.finishes.find(f => f.key === k).th;
  let viewer = null;
  const QK = 'begin-quote-v1';
  const Q = { items: [] };
  try { const a = JSON.parse(localStorage.getItem(QK)); if (Array.isArray(a)) Q.items = a.filter(i => i && byKey(i.key) && i.qty > 0); } catch (e) {  }
  const mergeQ = () => { Q.items = Q.items.reduce((a, i) => { const f = a.find(x => x.key === i.key && x.finish === i.finish && x.opt === i.opt && x.offer === i.offer); f ? f.qty += i.qty : a.push(i); return a; }, []); };
  const save = () => { localStorage.setItem(QK, JSON.stringify(Q.items)); document.getElementById('qcount').textContent = Q.items.reduce((s, i) => s + i.qty, 0); };
  const OK = 'begin-offer';
  let offer = localStorage.getItem(OK) || 'E1';
  const offName = e => B.offers.find(o => o[0] === e)[1];
  const priceOf = (p, e, opt) => { const o = p.options && opt && p.options.items.find(x => x[0] === opt); return (o ? o[2] : p.prices)[e]; };
  const unit = i => priceOf(byKey(i.key), i.offer, i.opt);
  Q.items.forEach(i => { i.offer = i.offer || 'E1'; });
  function addQ(key, finish = 'oak', opt = null, e = offer) {
    const p = byKey(key); opt = opt || (p.options ? p.options.items[0][0] : null);
    const f = Q.items.find(i => i.key === key && i.finish === finish && i.opt === opt && i.offer === e);
    f ? f.qty++ : Q.items.push({ key, finish, opt, offer: e, qty: 1 }); save();
    toast(`เพิ่ม ${p.en} (${finName(finish)} · ${offName(e)}) แล้ว`);
  }
  const offerSeg = (id, cur, p, opt) => `<div class="seg offer" ${id ? `id="${id}"` : ''} role="group" aria-label="ข้อเสนอราคา">${B.offers.map(([k, n]) =>
    `<button data-e="${k}" aria-pressed="${k === cur}">${n}${p ? ` <b>${fmt(priceOf(p, k, opt))}</b>` : ''}</button>`).join('')}</div>`;
  function syncHeader() { document.querySelectorAll('#offerNav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === offer)); }
  function toast(t) {
    let e = document.querySelector('.toast'); if (!e) { e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
    e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 1800);
  }
  save();
  const pic = k => B.img.photo(k) ? `<img class="photo" src="${B.img.photo(k)}" alt="" loading="lazy">` : `<img src="${B.img.pack(k)}" alt="" loading="lazy">`;
  function gallery(p) {
    const set = [[B.img.photo(p.key) || B.img.pack(p.key), ''], [B.img.lifeWeb(p.key), 'จัดใช้งานในห้อง'], [B.img.feature(p.key), 'เปิดดูด้านใน']];
    const chev = d => `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    return `<div class="ph cg" data-i="0"><a class="go" href="#/p/${p.key}" tabindex="-1" aria-hidden="true">${set.map(([s, l], n) => `<img ${n ? 'data-src' : 'src'}="${s}" alt="" data-l="${l}" loading="lazy" class="photo${n ? '' : ' on'}">`).join('')}</a><span class="chip">360°</span><span class="gl" hidden></span>
      <button class="gb" data-g="-1" aria-label="รูปก่อนหน้า ${p.en}">${chev('M12.5 4 6.5 10l6 6')}</button><button class="gb n" data-g="1" aria-label="รูปถัดไป ${p.en}">${chev('m7.5 4 6 6-6 6')}</button><i class="gp" style="width:${100 / set.length}%"></i></div>`;
  }
  function slide(g, n) {
    const im = [...g.querySelectorAll('img')]; n = (n + im.length) % im.length; g.dataset.i = n;
    im.forEach((x, j) => { if (x.dataset.src && (j === n || n)) { x.src = x.dataset.src; delete x.dataset.src; } x.classList.toggle('on', j === n); });
    g.querySelector('.gp').style.transform = `translateX(${n * 100}%)`; const l = g.querySelector('.gl'); l.textContent = im[n].dataset.l; l.hidden = !im[n].dataset.l;
  }
  const tileOf = t => { const c = t && t.closest && t.closest('.card'); return c && c.querySelector('.cg'); };
  app.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const g = tileOf(e.target); if (g && g !== tileOf(e.relatedTarget)) slide(g, 1); });
  app.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const g = tileOf(e.target); if (g && g !== tileOf(e.relatedTarget)) slide(g, 0); });
  app.addEventListener('click', e => { const b = e.target.closest('.gb'); if (b) { const g = b.closest('.cg'); slide(g, +g.dataset.i + +b.dataset.g); } });
  let sw = null;
  app.addEventListener('touchstart', e => { const g = e.target.closest('.cg'); sw = g && { g, x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  app.addEventListener('touchend', e => { if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(t.clientY - sw.y)) { if (e.cancelable) e.preventDefault(); slide(sw.g, +sw.g.dataset.i + (dx < 0 ? 1 : -1)); } sw = null; });
  const card = p => `<div class="card">${gallery(p)}
    <a class="tx" href="#/p/${p.key}"><h3 class="en">${p.en}</h3><div class="th">${p.th}</div><div class="dots" aria-label="มี 2 ผิว"><i class="sw-oak"></i><i class="sw-two"></i></div>
    <div class="row"><span class="dim">${dim(p)} mm</span><span class="pr">${fmt(p.prices[offer])}<small>${offName(offer)}</small></span></div></a></div>`;
  const groove = `<svg viewBox="0 0 240 130" width="100%" height="100%" role="img" aria-label="ภาพตัดร่องดึง 45 องศา">
    <rect x="30" y="18" width="180" height="42" fill="#d8b98f"/><rect x="30" y="74" width="180" height="40" fill="#d8b98f"/>
    <polygon points="30,74 42,60 210,60 210,74" fill="#b8915f"/><rect x="30" y="60" width="180" height="0" fill="#f1ebe2"/>
    <text x="120" y="128" text-anchor="middle" font-size="11" fill="#7c6858" font-family="Inter Tight, Kanit">ปาด 45° · 10×10 mm · ไม่มีมือจับโลหะ</text></svg>`;
  const kd = `<svg viewBox="0 0 240 130" width="100%" height="100%" role="img" aria-label="กล่องแพ็กแบน KD"><g fill="none" stroke="#5a3b26" stroke-width="2"><path d="M70 50 L120 30 L170 50 L170 100 L120 120 L70 100 Z"/><path d="M70 50 L120 70 L170 50 M120 70 L120 120"/></g><g stroke="#c9a679" stroke-width="5"><line x1="30" y1="40" x2="30" y2="110"/><line x1="42" y1="40" x2="42" y2="110"/><line x1="198" y1="40" x2="198" y2="110"/><line x1="210" y1="40" x2="210" y2="110"/></g></svg>`;
  const pages = {
    home() {
      const vid = B.img.heroVideo ? `<video id="heroVid" src="${B.img.heroVideo}" poster="${B.img.hero}" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>
        <button class="vtoggle" id="vtog" aria-label="หยุดวิดีโอ">❚❚</button>` : '';
      return `<header class="hero"><img src="${B.img.hero}" alt="ห้องนอนจัดชุด BEGIN โทนโอ๊คอ่อน">${vid}
        <div class="panel"><span class="eyebrow">FURDINI Bedroom Collection 2027</span><h1>BEGIN</h1>
        <p>ห้องนอน 7 ชิ้น · เส้นเดียวกัน · โอ๊คอ่อนโทนอุ่น</p>
        <div class="acts"><a class="btn" href="#/collection">ดูทั้ง 7 ชิ้น</a><a class="ghost" href="#/room">ดูห้องจริง</a></div></div></header>
      <section><div class="wrap"><div class="sec-h"><div><h2>Seven pieces. One line.</h2><p class="lead">กดเพื่อหมุนดู 360° เปิดดูภายใน และเลือกผิว</p></div><a class="link" href="#/collection">ดูทั้งหมด</a></div>
        <div class="rail">${P.map(card).join('')}</div></div></section>
      <section style="padding-top:0"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Design signatures</span><h2>One line. Two finishes.</h2></div></div>
        <div class="sig">
          <article><div class="vis ph"><img src="img/photo/PULL_chamfer.jpg" alt="ขอบล่างหน้าลิ้นชักปาด 45° เกี่ยวนิ้วดึง รางลิ้นชักสีขาว" loading="lazy"><span class="cap">ปาด 45° · 10×10 mm · ไม่มีมือจับโลหะ</span></div><span class="num">01</span><h3 class="en">One-line pull</h3><p>สอดนิ้วเข้าร่อง 45° แล้วดึง</p></article>
          <article><div class="vis" style="grid-template-columns:1fr 1fr;place-items:stretch"><img src="${B.img.oak}" alt="ลายโอ๊ค"><div style="background:#f7f6f2"></div></div><span class="num">02</span><h3 class="en">Oak or two-tone</h3><p>ลายไม้ล้วน หรือ ตัวโอ๊ค + หน้าบานขาว</p></article>
          <article><div class="vis">${kd}</div><span class="num">03</span><h3 class="en">Easy to build</h3><p>KD แพ็กแบน ขนขึ้นบ้านง่าย</p></article>
        </div></div></section>
      <section style="padding-top:0"><div class="wrap"><div class="band"><img src="img/photo/BAND_room_cat.jpg?v=2" alt="ห้องนอนจัดชุด BEGIN ผู้หญิงนั่งเล่นกับแมวบนเตียง" loading="lazy">
        <div class="tx"><span class="eyebrow">The full room</span><h2>ดูทั้งห้อง<br>กดเลือกทีละชิ้น</h2><p>ทุกชิ้นใช้เส้นร่องดึงเดียวกัน วางรวมกันแล้วเป็นชุดเดียว</p><a class="btn" href="#/room">ดูห้องจริง</a></div></div></div></section>`;
    },
    collection() {
      const big = `<a class="tile-big" href="#/room"><img src="${B.img.life('BED_6FT')}" alt="" loading="lazy"><div class="tx"><h3>The full room</h3><span>ดูห้องจริง →</span></div></a>`;
      const txt = `<a class="tile-txt" href="#/spec"><span class="eyebrow">For buyers</span><h3>สเปกและราคา<br>ทั้งชุด</h3><span class="link">เปิดตาราง</span></a>`;
      const items = P.map(card); items.splice(4, 0, big); items.push(txt);
      return `<section style="padding-top:56px"><div class="wrap"><div class="sec-h"><div><span class="eyebrow">FURDINI · Bedroom 2027</span><h1>BEGIN collection</h1><p class="lead">ห้องนอน 7 ชิ้น · หมุนดูได้ 360° ทุกชิ้น</p></div></div>
        <div class="toolbar"><span>${P.length} ชิ้น · ผิวโอ๊ค หรือ ทูโทน</span><span style="display:flex;gap:20px"><a class="link" href="#/plan">จัดห้องตามขนาดจริง</a><a class="link" href="#/spec">ตารางสเปกและราคา</a></span></div>
        <div class="grid">${items.join('')}</div></div></section>`;
    },
    room() {
      const hs = [['BEDSIDE', 13, 80], ['BED_6FT', 33, 84], ['DRESSING_TABLE', 41, 44], ['WARDROBE_3DOOR', 61, 48], ['CHEST_6_DRAWER', 89, 68]];
      return `<div class="room"><div class="room-img"><img src="${B.img.room}" alt="ห้องจัดจริง กดจุดเพื่อดูสินค้า">
        ${hs.map(([k, x, y]) => { const p = byKey(k); return `<a class="hs${x > 80 ? ' l' : ''}" href="#/p/${k}" style="left:${x}%;top:${y}%" aria-label="${p.en}"><b></b><span>${p.en}<small>${fmt(p.prices[offer])} · ${offName(offer)}</small></span></a>`; }).join('')}</div>
        <div class="cap"><span class="eyebrow">The Full Room</span><h1>กดจุดเพื่อดูแต่ละชิ้น</h1><a class="rplan" href="#/plan?room=std">ลองจัดในห้องของคุณ</a></div></div>`;
    },
    spec(q) {
      return `<section><div class="wrap"><div class="sec-h"><div><span class="eyebrow">For Buyers</span><h2>สเปก &amp; ราคา</h2></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap" class="noprint"><button class="ghost" onclick="print()">พิมพ์ / PDF</button><button class="btn" id="addAll">+ ใบเสนอราคาทั้งชุด</button></div></div>
        <div class="tbl"><table class="cmp"><thead><tr><th></th><th>สินค้า</th><th>W × D × H (mm)</th><th class="hide-m">ฮาร์ดแวร์</th>
          ${B.offers.map(([k, n]) => `<th class="r off ${k === offer ? 'on' : ''}" data-col="${k}"><button class="colbtn" data-e="${k}">${n}</button></th>`).join('')}<th class="noprint"></th></tr></thead><tbody>
        ${P.map(p => {
          const cell = k => p.options ? p.options.items.filter((o, n) => n !== 1).map(o => `<span class="ol">${o[0] === 'R' ? 'มีลิ้นชัก' : o[1]}</span> ${fmt(o[2][k])}`).join('<br>') : fmt(p.prices[k]);
          const diff = p.prices.E1 !== p.prices.E2;
          return `<tr class="${q === p.key ? 'hl' : ''}" id="row-${p.key}"><td><img class="thumb" src="${B.img.pack(p.key)}" alt=""></td>
          <td><a href="#/p/${p.key}" class="en" style="font-weight:500;text-decoration:none">${p.en}</a><br><span class="hint" style="padding:0;background:none">${p.th}</span>${p.note ? `<br><span class="flag">● ${p.note}</span>` : ''}</td>
          <td class="n">${dim(p)}${p.e2size ? `<br><span class="flag">E-2 ระบุ ${p.e2size}</span>` : ''}</td><td class="hide-m">${p.run}</td>
          ${B.offers.map(([k]) => `<td class="r n off ${k === offer ? 'on' : ''}">${cell(k)}${diff && k === 'E2' ? `<br><span class="save">ถูกกว่า ${fmt(p.prices.E1 - p.prices.E2)}</span>` : ''}</td>`).join('')}
          <td class="noprint"><button class="small" data-add="${p.key}">+ ใบเสนอราคา</button></td></tr>`; }).join('')}
        </tbody></table></div>
        <p class="hint" style="background:none;padding:0;margin-top:14px">ราคาขายหน้าร้าน (Price Instore) · กดหัวคอลัมน์ E-1 / E-2 เพื่อเลือกข้อเสนอ · ทูโทนยังไม่มีราคาแยก · "E-2 ระบุ" = ขนาดของข้อเสนอ E-2</p></div></section>`;
    },
    quote() {
      if (!Q.items.length) return `<section><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Quotation</span><h2>ใบเสนอราคา</h2></div></div>
        <div class="empty">ยังไม่มีรายการ<br><br><a class="btn" href="#/collection">เลือกสินค้า</a></div></div></section>`;
      const total = Q.items.reduce((s, i) => s + (unit(i) || 0) * i.qty, 0);
      const pending = Q.items.some(i => unit(i) == null);
      const today = new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
      return `<section><div class="wrap"><div class="sec-h"><div><span class="eyebrow">Quotation · BEGIN 2027</span><h2>ใบเสนอราคา</h2><p class="hint" style="background:none;padding:0;margin:6px 0 0">FURDINI Bedroom Collection 2027 · วันที่ ${today}</p></div>
        <div class="noprint" style="display:flex;gap:10px"><button class="ghost" id="qclear">ล้างรายการ</button><button class="btn" onclick="print()">พิมพ์ / บันทึก PDF</button></div></div>
        <div class="tbl"><table><thead><tr><th></th><th>สินค้า</th><th>ผิว</th><th>ตัวเลือก</th><th>ข้อเสนอ</th><th>จำนวน</th><th class="r">ราคา/ชิ้น</th><th class="r">รวม</th></tr></thead><tbody>
        ${Q.items.map((i, n) => { const p = byKey(i.key); const o = p.options && p.options.items.find(x => x[0] === i.opt);
          return `<tr><td><img class="thumb" src="${B.img.pack(p.key)}" alt=""></td><td><b class="en" style="font-weight:500">${p.en}</b><br><span class="dim">${dim(p)} mm</span></td>
          <td>${finName(i.finish)}</td><td>${o ? p.options.label + ' ' + o[1] : '—'}</td>
          <td><div class="seg offer sm">${B.offers.map(([k, nm]) => `<button data-qo="${n}" data-e="${k}" aria-pressed="${k === i.offer}">${nm}</button>`).join('')}</div><span class="print-only">${offName(i.offer)}</span></td>
          <td><span class="qty"><button data-q="${n}" data-d="-1" aria-label="ลด">−</button><span>${i.qty}</span><button data-q="${n}" data-d="1" aria-label="เพิ่ม">+</button></span></td>
          <td class="r n">${fmt(unit(i))}</td><td class="r n">${fmt(unit(i) == null ? null : unit(i) * i.qty)}</td></tr>`; }).join('')}
        <tr class="total"><td colspan="7" class="r">รวม${pending ? ' <span class="flag">(ไม่รวมรายการรอราคา)</span>' : ''}</td><td class="r n">${fmt(total)}</td></tr></tbody></table></div>
        <div class="cmpbar">${B.offers.map(([k, nm]) => { const t = Q.items.reduce((s, i) => s + (priceOf(byKey(i.key), k, i.opt) || 0) * i.qty, 0);
          return `<div><span>ถ้าทั้งใบเป็น ${nm}</span><b>${fmt(t)}</b></div>`; }).join('')}</div>
        <p class="hint" style="background:none;padding:0;margin-top:14px">ราคาขายหน้าร้าน (Price Instore) · สลับ E-1 / E-2 ได้ทีละแถว หรือกดที่แถบด้านบนเพื่อเปลี่ยนทั้งใบ · ทูโทนใช้ราคาเดียวกับลายไม้ (ยังไม่มีราคาแยก)</p></div></section>`;
    },
    plan() { return `<div class="planner" id="planner"></div>`; },
    product(key) {
      const p = byKey(key); if (!p) return pages.collection();
      const i = P.indexOf(p), prev = P[(i + P.length - 1) % P.length], next = P[(i + 1) % P.length];
      const L = p.dl || ['กว้าง', 'ลึก', 'สูง'];
      const ph = B.img.photo(p.key);
      return `<div class="pdp">
        <div class="gal">
        <section class="stage" data-mode="3d" aria-label="ภาพสินค้า">
          <div class="vphoto${ph ? ' full' : ''}" id="vph"><img src="${ph || B.img.pack(p.key)}" alt="${p.en}"><span class="note" id="vnote">${ph ? 'ภาพจำลองเสมือนจริง · ขนาดจากโมเดลจริง' : 'ภาพเรนเดอร์จากโมเดล'}</span></div>
          <div class="v3d"></div>
          <div class="v-top ctl3d"><span class="tag">360°</span><span class="hint hide-m">ลากเพื่อหมุน · คลิกลิ้นชัก/บานเพื่อเปิด</span></div>
          <div class="v-zoom ctl3d"><button id="zin" aria-label="ซูมเข้า">+</button><button id="zout" aria-label="ซูมออก">−</button></div>
          <div class="v-bar ctl3d">
            <div class="seg" id="views">${['3/4', 'หน้า', 'ข้าง', 'หลัง', 'บน'].map((v, n) => `<button aria-pressed="${n === 0}" data-v="${n}">${v}</button>`).join('')}</div>
            <div class="seg"><button id="tOpen" aria-pressed="false">เปิดดูภายใน</button><button id="tX" aria-pressed="false">โปร่งเห็นฮาร์ดแวร์</button><button id="tDim" aria-pressed="true">ขนาด</button></div>
          </div>
        </section>
        <div class="thumbs" id="thumbs" role="group" aria-label="เลือกภาพ">
          <button data-m="3d" class="t3" aria-pressed="true">360°<small>หมุน 3D</small></button>
          <button data-m="photo" aria-pressed="false" aria-label="ภาพสินค้า"><img src="${ph || B.img.pack(p.key)}" alt=""></button>
          <button data-m="life" class="lf" aria-pressed="false" aria-label="ภาพในห้อง"><img src="${B.img.life(p.key)}" alt=""></button>
          <button data-m="feat" class="lf" aria-pressed="false" aria-label="ฟังก์ชันด้านใน"><img src="${B.img.feature(p.key)}" alt=""></button>
        </div></div>
        <aside class="info">
          <div class="head"><div><a class="crumb" href="#/collection">← สินค้าทั้งหมด</a><h1>${p.en}</h1><p class="sub">${p.th}</p></div>
            <div class="specs">${p.d.map((v, n) => `<div><b>${v ?? '—'}</b><span>${L[n]} mm</span></div>`).join('')}</div></div>
          <div><p class="lbl">ผิว <em id="finName">Natural Oak</em></p><div class="fin" id="fin">
            <button data-f="oak" aria-pressed="true"><i class="sw-oak"></i><span><b>Natural Oak</b><small>ลายไม้ล้วน</small></span></button>
            <button data-f="two" aria-pressed="false"><i class="sw-two"></i><span><b>Two-Tone</b><small>ตัวโอ๊ค · หน้าบานขาว</small></span></button></div></div>
          ${p.options ? `<div><p class="lbl">${p.options.label}</p><div class="seg" id="opt">${p.options.items.map((o, n) => `<button data-o="${o[0]}" aria-pressed="${n === 0}">${o[1]}</button>`).join('')}</div>
            <div class="flag" id="optnote" style="margin-top:8px"></div></div>` : ''}
          <div id="pair"></div>
          <div class="buy">
            <div class="price" id="price">${fmt(priceOf(p, offer, p.options && p.options.items[0][0]))}<small>Price Instore · ${offName(offer)}</small></div>
            <div><p class="lbl">ข้อเสนอราคา</p><div id="offWrap">${offerSeg('offP', offer, p, p.options && p.options.items[0][0])}</div>${p.e2size ? `<div class="flag" style="margin-top:8px">ขนาดของข้อเสนอ E-2: ${p.e2size} mm</div>` : ''}</div>
            <div class="ctas"><button class="btn" id="add">+ ใบเสนอราคา</button><a class="ghost" href="#/plan?${p.key}">วางในแปลนห้องของคุณ</a><a class="ghost" href="#/spec?${p.key}">ดูสเปกเทียบทั้งชุด</a></div>
          </div>
          <ul class="feat">${p.f.map((f, n) => `<li><span class="n">0${n + 1}</span><div><b>${f[0]}</b><span>${f[1]}</span></div></li>`).join('')}</ul>
          <details><summary>สเปกและฮาร์ดแวร์</summary><dl><dt>ขนาด</dt><dd>${dim(p)} mm</dd><dt>ฮาร์ดแวร์</dt><dd>${p.run}</dd><dt>มือจับ</dt><dd>ปาด 45° 10×10 mm</dd><dt>ระบบ</dt><dd>KD แพ็กแบน</dd>${p.note ? `<dt class="flag">หมายเหตุ</dt><dd class="flag">${p.note}</dd>` : ''}</dl></details>
        </aside></div>
        <section><div class="wrap"><div class="more"><img src="${B.img.life(p.key)}" alt="${p.en} ในห้องจริง" loading="lazy">
          <div class="tx"><span class="eyebrow">In the room</span><h2>${p.en}</h2><p>${p.blurb}</p></div></div>
          <div class="pn"><a class="ghost" href="#/p/${prev.key}">← ${prev.en}</a><a class="ghost" href="#/p/${next.key}">${next.en} →</a></div></div></section>`;
    }
  };
  function mountProduct(key) {
    const p = byKey(key); if (!p) return;
    const st = { finish: 'oak', opt: p.options ? p.options.items[0][0] : null, mode: '3d' };
    const optModel = () => { const o = p.options && p.options.items.find(x => x[0] === st.opt); return (o && o[3]) || key; };
    let model = null;
    const press = (sel, el) => app.querySelectorAll(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b === el));
    const setPressed = (b, v) => b.setAttribute('aria-pressed', v);
    const loadModel = () => {
      const mk = optModel(); if (mk === model && viewer) return; model = mk;
      if (viewer) viewer.dispose();
      const box = $('.v3d'), poster = B.img.photo(key);
      box.innerHTML = `${poster ? `<img class="v-poster" src="${poster}" alt="">` : ''}<div class="v-load">กำลังโหลดโมเดล…</div>`;
      viewer = BeginViewer(box, { key: mk, dims: p.d, dimLabels: (p.dl || ['กว้าง', 'ลึก', 'สูง']).map(s => s[0] === 'ก' ? 'W' : s[0] === 'ล' ? 'D' : s[0] === 'ย' ? 'L' : 'H'),
        onReady: () => { if ($('#tOpen').getAttribute('aria-pressed') === 'true') viewer.setOpen(true);
          const im = box.querySelector('.v-poster'); if (im) { im.classList.add('gone'); setTimeout(() => im.remove(), 700); } },
        onChange: e => { if (e.view === -1) press('#views', null); if ('open' in e) setPressed($('#tOpen'), e.open); } });
      window.__viewer = viewer;
      if (st.finish !== 'oak') viewer.setFinish(st.finish);
      viewer.setMirror(st.opt === 'L');
      ['#tOpen', '#tX'].forEach(s => setPressed($(s), false)); setPressed($('#tDim'), true); press('#views', $('#views button'));
    };
    const ph = B.img.photo(key);
    const setMode = m => {
      st.mode = m; $('.stage').dataset.mode = m; press('#thumbs', $(`#thumbs [data-m="${m}"]`));
      if (m === '3d') { loadModel(); return; }
      const v = $('#vph'), life = m === 'life', feat = m === 'feat';
      v.classList.toggle('full', life || feat || !!ph);
      v.querySelector('img').src = feat ? B.img.feature(key) : life ? B.img.life(key) : (ph || B.img.pack(key));
      $('#vnote').textContent = feat ? 'ฟังก์ชันด้านใน · ภาพจำลอง · ดูขนาดจริงใน 360°' : life ? 'ภาพในห้อง · ผิวโอ๊ค' : st.finish === 'two' || (st.opt && st.opt !== (p.options && p.options.items[0][0]))
        ? 'ภาพนี้เป็นแบบมาตรฐาน · ดูผิว/ตัวเลือกที่เลือกได้ใน 360°' : ph ? 'ภาพจำลองเสมือนจริง · ขนาดจากโมเดลจริง' : 'ภาพเรนเดอร์จากโมเดล';
    };
    $('#thumbs').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
    $('#views').onclick = e => { const b = e.target.closest('button'); if (!b || !viewer) return; viewer.setView(+b.dataset.v); press('#views', b); };
    $('#zin').onclick = () => viewer && viewer.zoom(-0.15); $('#zout').onclick = () => viewer && viewer.zoom(0.15);
    $('#tOpen').onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; viewer.setOpen(v); setPressed(e.currentTarget, v); };
    $('#tX').onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; viewer.setXray(v); setPressed(e.currentTarget, v); if (v) { viewer.setOpen(true); setPressed($('#tOpen'), true); } };
    $('#tDim').onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; viewer.setDims(v); setPressed(e.currentTarget, v); };
    $('#fin').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; st.finish = b.dataset.f; press('#fin', b);
      $('#finName').textContent = st.finish === 'two' ? 'Two-Tone' : 'Natural Oak';
      if (st.finish === 'two' && st.mode !== '3d') setMode('3d');
      if (viewer) viewer.setFinish(st.finish);
    };
    const showPrice = () => {
      $('#price').innerHTML = `${fmt(priceOf(p, offer, st.opt))}<small>Price Instore · ${offName(offer)}</small>`;
      $('#offWrap').innerHTML = offerSeg('offP', offer, p, st.opt);
    };
    mountProduct.refresh = showPrice;
    $('#offWrap').onclick = e => { const b = e.target.closest('button'); if (b) setOffer(b.dataset.e); };
    if (p.options) $('#opt').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; st.opt = b.dataset.o; press('#opt', b);
      showPrice();
      if (st.opt === 'L' || st.opt === 'H') setMode('3d');
      if (st.mode === '3d') { loadModel(); viewer.setMirror(st.opt === 'L'); } else setMode(st.mode);
      $('#optnote').textContent = st.opt === 'N' ? 'ยังไม่มีโมเดลแบบไม่มีลิ้นชัก — ภาพยังแสดงชุดลิ้นชัก'
        : st.opt === 'H' ? 'ราคาเตียงรุ่นช่องกล่องยังไม่มี · กล่องเป็นสินค้า HomePro ซื้อแยก' : '';
      const P2 = B.pair;
      $('#pair').innerHTML = st.opt !== 'H' ? '' : `<div class="pair"><span class="eyebrow">ซื้อคู่ที่ HomePro</span>
        <div class="pair-row"><i class="pair-box" aria-hidden="true"></i><div><b>${P2.name}</b><small>${P2.size} · SKU ${P2.sku} · ใส่ได้ ${P2.qty} ใบ</small></div>
        <div class="pair-pr"><b>${fmt(P2.price)}</b><small>ต่อใบ · ×${P2.qty} = ${fmt(P2.price * P2.qty)}</small></div></div>
        <div class="pair-ft"><span>ราคาจากหน้าเว็บ HomePro ${P2.checked} · เปลี่ยนแปลงได้</span><a href="${P2.url}" target="_blank" rel="noopener">ดูสินค้า ↗</a></div></div>`;
    };
    $('#add').onclick = () => addQ(key, st.finish, st.opt);
    loadModel();
  }
  function setOffer(e) {
    if (e === offer) return;
    offer = e; localStorage.setItem(OK, e); syncHeader();
    if (/^#\/p\//.test(location.hash) && mountProduct.refresh) mountProduct.refresh();
    else { if (/^#\/quote/.test(location.hash)) { Q.items.forEach(i => { i.offer = e; }); mergeQ(); save(); } route(true); }
    toast(`แสดงราคา ${offName(e)}`);
  }
  document.getElementById('offerNav').onclick = e => { const b = e.target.closest('button'); if (b) setOffer(b.dataset.e); };
  syncHeader();
  const navEl = document.querySelector('.nav');
  function syncNav() {
    const hero = app.querySelector('.hero');
    document.body.classList.toggle('home', !!hero);
    navEl.classList.toggle('over', !!hero && hero.getBoundingClientRect().bottom > navEl.offsetHeight);
  }
  addEventListener('scroll', syncNav, { passive: true });
  addEventListener('resize', syncNav);
  function route(keep) {
    const y = scrollY;
    if (viewer) { viewer.dispose(); viewer = null; }
    if (window.__room3d) { window.__room3d.dispose(); window.__room3d = null; }
    const h = location.hash.replace(/^#\/?/, ''), [path, q] = h.split('?'), parts = path.split('/');
    let name = parts[0] || 'home';
    if (name === 'p' && !byKey(parts[1])) name = 'collection';
    const hero0 = keep === true && app.querySelector('.hero'), play0 = hero0 && hero0.querySelector('video') && !hero0.querySelector('video').paused, rail0 = keep === true && app.querySelector('.rail')?.scrollLeft;
    if (name === 'p') app.innerHTML = pages.product(parts[1]);
    else app.innerHTML = (pages[name] || pages.home)(q);
    if (hero0 && app.querySelector('.hero')) { app.querySelector('.hero').replaceWith(hero0); if (play0) hero0.querySelector('video').play().catch(() => {}); }
    if (rail0) { const rl = app.querySelector('.rail'); if (rl) { rl.style.scrollSnapType = 'none'; rl.scrollLeft = rail0; rl.style.scrollSnapType = ''; } }
    document.querySelectorAll('.links a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === (name === 'p' ? 'collection' : name)));
    document.querySelectorAll('.links a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
    document.title = (name === 'p' ? byKey(parts[1])?.en + ' — ' : name === 'plan' ? 'จัดห้อง — ' : '') + 'BEGIN — FURDINI Bedroom Collection 2027';
    if (name === 'plan') {
      window.BeginPlanner(document.getElementById('planner'), { B, offer, fmt, priceOf, byKey, addQ, offName, toast, add: byKey(q) ? q : null, room: /^room=/.test(q || '') ? q.slice(5) : null });
      if (q) history.replaceState(null, '', '#/plan');
    }
    syncNav();
    if (keep === true) { scrollTo(0, y); return; }
    app.style.animation = 'none'; app.offsetHeight; app.style.animation = '';
    scrollTo(0, 0);
    if (name === 'p') mountProduct(parts[1]);
    const hv = document.getElementById('heroVid'), tg = document.getElementById('vtog');
    if (hv && tg) tg.onclick = () => { if (hv.paused) { hv.play(); tg.textContent = '❚❚'; tg.setAttribute('aria-label', 'หยุดวิดีโอ'); } else { hv.pause(); tg.textContent = '▶'; tg.setAttribute('aria-label', 'เล่นวิดีโอ'); } };
    if (name === 'spec' && q) document.getElementById('row-' + q)?.scrollIntoView({ block: 'center' });
  }
  app.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'); if (a) addQ(a.dataset.add);
    if (e.target.id === 'addAll') { P.forEach(p => addQ(p.key)); toast(`เพิ่มครบ ${P.length} ชิ้น (${offName(offer)}) แล้ว`); }
    if (e.target.id === 'qclear') { Q.items = []; save(); route(); }
    const qb = e.target.closest('[data-q]');
    if (qb) { const it = Q.items[+qb.dataset.q]; it.qty += +qb.dataset.d; if (it.qty < 1) Q.items.splice(+qb.dataset.q, 1); save(); route(true); }
    const qo = e.target.closest('[data-qo]');
    if (qo) { Q.items[+qo.dataset.qo].offer = qo.dataset.e; mergeQ(); save(); route(true); }
    const col = e.target.closest('.colbtn');
    if (col) setOffer(col.dataset.e);
  });
  addEventListener('hashchange', route);
  route();
})();
