(function () {
  const D = window.LUNA, $ = (s, r = document) => r.querySelector(s), app = $('#app'), hd = $('#hd');
  const fmt = n => n == null ? 'รอราคา' : n.toLocaleString('en-US');
  const get = k => D.items.find(i => i.k === k);
  const ARROW = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="10" cy="10" r="8.6"/><path d="M6.5 10h7M10.8 7.2 13.6 10l-2.8 2.8"/></svg>';
  const img = (k, o, v) => `img/${k}_${o}_${v}.jpg`;
  const cm = n => n / 10;
  const size = s => `W ${cm(s[0])} × D ${cm(s[1])} × H ${cm(s[2])} cm`;
  const bi = (en, th) => `<span class="bi"><span class="en">${en}</span><span class="th" lang="th">${th}</span></span>`;
  $('#find').innerHTML = `<input id="q" type="search" placeholder="ค้นหาสินค้า" aria-label="ค้นหาสินค้า" autocomplete="off"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/></svg><ul id="qr" hidden></ul>`;
  const q = $('#q'), qr = $('#qr');
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase(); if (!v) { qr.hidden = true; return; }
    const hit = D.items.filter(i => (i.k + ' ' + i.name + ' ' + i.en + ' ' + i.sheet).toLowerCase().includes(v));
    qr.innerHTML = hit.length ? hit.map(i => `<li><a href="#/p/${i.k}">${i.name}</a></li>`).join('') : '<li class="none">ไม่พบสินค้าที่ตรงกับคำค้น</li>';
    qr.hidden = false;
  });
  q.addEventListener('keydown', e => { if (e.key === 'Escape') { q.value = ''; qr.hidden = true; $('#find').classList.remove('open'); } else if (e.key === 'Enter' && !qr.hidden) { const a = $('a', qr); if (a) { a.click(); q.blur(); } } });
  document.addEventListener('click', e => { if (!$('#find').contains(e.target)) { qr.hidden = true; $('#find').classList.remove('open'); } else if (!e.target.closest('#qr')) { if (matchMedia('(max-width:760px)').matches) { $('#find').classList.add('open'); q.focus(); } } });
  qr.addEventListener('click', e => { if (!e.target.closest('a')) return; qr.hidden = true; q.value = ''; $('#find').classList.remove('open'); });
  const dr = $('#drawer');
  $('#menu').onclick = () => { dr.classList.add('on'); $('.x', dr).focus(); };
  const closeDr = () => { dr.classList.remove('on'); $('#menu').focus(); };
  $('.x', dr).onclick = closeDr; $('.shade', dr).onclick = closeDr;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dr.classList.contains('on')) closeDr(); });
  dr.addEventListener('click', e => { if (e.target.closest('a')) dr.classList.remove('on'); });
  const li = k => { const i = get(k); return `<a href="#/p/${k}">${bi(i.en, i.name)}</a>`; };
  $('#dnav').innerHTML = `<h2>${bi('Living Room', 'ห้องนั่งเล่น')}</h2>${D.room.living.map(li).join('')}<h2>${bi('Laundry & Storage', 'ซักล้างและจัดเก็บ')}</h2>${D.room.laundry.map(li).join('')}<h2>${bi('Documents', 'เอกสาร')}</h2><a href="#/">หน้าแรก</a><a href="#/collection">สินค้าทั้งหมด</a><a href="#/room">ห้องจริง</a><a href="#/plan">จัดห้อง</a><a href="#/quote">ใบเสนอราคา</a><a href="#/spec">สเปกและราคา</a>`;
  const QK = 'luna-quote-v1';
  let Q = { items: [], to: '' };
  try { Q = Object.assign(Q, JSON.parse(localStorage.getItem(QK) || '{}')); } catch (e) {}
  Q.items = (Array.isArray(Q.items) ? Q.items : []).filter(i => i && get(i.k) && i.qty > 0 && (!get(i.k).variants || get(i.k).variants[i.v || 0]));
  const unit = i => { const it = get(i.k); return it.variants ? it.variants[i.v || 0][1] : it.price; };
  const save = () => { try { localStorage.setItem(QK, JSON.stringify(Q)); } catch (e) {} $('#qcount').textContent = Q.items.length; $('#qcount').hidden = !Q.items.length; };
  function addQ(k, o, v, qty) {
    const f = Q.items.find(i => i.k === k && i.o === o && (i.v || 0) === (v || 0));
    if (f) f.qty += qty || D.moq; else Q.items.push({ k, o, v: v || 0, qty: qty || D.moq });
    save();
  }
  function toast(t) { let e = $('#toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }
  save();
  function gallery(i, badge) {
    const set = [['O1', 'closed', ''], ['O1', 'props', 'จัดใช้งานในบ้าน'], ['O1', 'open', 'เปิดดูด้านใน']]; if (i.hasO2) set.push(['O2', 'closed', 'ขาว + ลายไม้']);
    const chev = d => `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    return `<div class="ph gal" data-i="0"><a class="go" href="#/p/${i.k}" tabindex="-1" aria-hidden="true">${set.map(([o, v, l], n) => `<img ${n > 1 ? 'data-src' : 'src'}="${img(i.k, o, v)}" alt="" data-l="${l}" loading="lazy"${n ? '' : ' class="on"'}>`).join('')}</a>${badge || ''}<span class="gl" hidden></span>
      <button class="gb" data-g="-1" aria-label="รูปก่อนหน้า ${i.name}">${chev('M12.5 4 6.5 10l6 6')}</button><button class="gb n" data-g="1" aria-label="รูปถัดไป ${i.name}">${chev('m7.5 4 6 6-6 6')}</button><i class="gp" style="width:${100 / set.length}%"></i></div>`;
  }
  function slide(g, n) {
    const im = [...g.querySelectorAll('img')]; n = (n + im.length) % im.length; g.dataset.i = n;
    im.forEach((x, j) => { if (x.dataset.src && (j === n || n)) { x.src = x.dataset.src; delete x.dataset.src; } x.classList.toggle('on', j === n); });
    $('.gp', g).style.transform = `translateX(${n * 100}%)`; const l = $('.gl', g); l.textContent = im[n].dataset.l; l.hidden = !im[n].dataset.l;
  }
  const tileOf = t => { const p = t && t.closest && t.closest('.pc, .card'); return p && $('.gal', p); };
  app.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const g = tileOf(e.target); if (g && g !== tileOf(e.relatedTarget)) slide(g, 1); });
  app.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const g = tileOf(e.target); if (g && g !== tileOf(e.relatedTarget)) slide(g, 0); });
  app.addEventListener('click', e => { const b = e.target.closest('.gb'); if (b) { const g = b.closest('.gal'); slide(g, +g.dataset.i + +b.dataset.g); } });
  let sw = null;
  app.addEventListener('touchstart', e => { const g = e.target.closest('.gal'); sw = g && { g, x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  app.addEventListener('touchend', e => { if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(t.clientY - sw.y)) { if (e.cancelable) e.preventDefault(); slide(sw.g, +sw.g.dataset.i + (dx < 0 ? 1 : -1)); } sw = null; });
  function collection() {
    hd.classList.add('solid'); delete hd.dataset.film;
    const keys = D.room.living.concat(D.room.laundry);
    const tile = k => { const i = get(k); return `<div class="pc">${gallery(i, '<span class="b360">360°</span>')}<a class="tx" href="#/p/${k}">
      <h3>${i.en}</h3><p class="th" lang="th">${i.name}</p><p class="dots"><i title="ขาวล้วน"></i>${i.hasO2 ? '<i class="oak" title="ขาว + ลายไม้"></i>' : ''}</p>
      <p class="row"><span>${size(i.size)}</span><b>฿${i.price2 ? fmt(i.price) + '–' + fmt(i.price2) : fmt(i.price)}</b></p></a></div>`; };
    const block = (id, en, th, alt) => `<section class="rblock" aria-label="${th}"><div class="rhead"><div class="rtext"><h2>${bi(en, th)}</h2><div class="story"><h3>${STORY[id][0]}</h3><p>${STORY[id][1]}</p><b>${STORY[id][2]}</b></div></div>
      <a class="rphoto ${id}" href="#/room/${id}"><img src="img/home_${id}.jpg${{ dining: '?v=12', work: '?v=3' }[id] || ''}" alt="${alt}" ${id === 'living' ? '' : 'loading="lazy"'}><span>ดูในห้องจริง</span></a></div>
      <div class="pgrid">${D.room[id].map(tile).join('')}</div></section>`;
    app.innerHTML = `<div class="pg coll wrap"><p class="kick">EASY LOCK by HomePro</p><h1>LUNA collection</h1><p class="lead">ตู้เก็บของ ${keys.length} ชิ้น · หมุนดูได้ 360° ทุกชิ้น</p>
      <div class="cbar"><span>${keys.length} ชิ้น · ขาวล้วน หรือ ขาว + ลายไม้</span><nav aria-label="ลิงก์คอลเลกชัน"><a href="#/room">ดูห้องจริง</a><a href="#/plan">จัดห้องตามขนาดจริง</a><a href="#/spec">ตารางสเปกและราคา</a></nav></div>
      ${block('living', 'Living Room', 'ห้องนั่งเล่น', 'ห้องนั่งเล่นจัดชุด LUNA')}${block('laundry', 'Laundry & Storage', 'ซักล้างและจัดเก็บ', 'ห้องซักล้างจัดชุด LUNA')}${block('dining', 'Dining Room', 'ห้องรับประทานอาหาร', 'ห้องรับประทานอาหารจัดชุด LUNA')}${block('work', 'Work Room', 'ห้องทำงาน', 'ห้องทำงานจัดชุด LUNA')}</div>`;
  }
  const STORY = {
    living: ['ห้องนั่งเล่นที่มีเวลาให้เพลงโปรด', 'แผ่นเสียง หนังสือ และของสะสมอยู่หลังบานกระจก หยิบง่ายและยังมองเห็น ส่วนของจุกจิกเก็บเข้าลิ้นชัก ห้องจึงดูโปร่ง เหลือพื้นที่ให้คุณได้นั่งฟังเพลงอย่างสบายใจ', '#Quietathome'],
    laundry: ['วันซักผ้าที่บ้านยังดูเรียบร้อย', 'ผ้ารอซักลงถังกระดก ผ้าพับแล้วขึ้นชั้น น้ำยาซักผ้าอยู่หลังบาน ทุกอย่างมีที่ของมัน ปิดบานแล้วมุมซักล้างก็สะอาดตาเหมือนส่วนอื่นของบ้าน', '#Aplaceforeverything'],
    dining: ['มื้อที่บ้าน หยิบอะไรก็ใกล้มือ', 'เครื่องปรุงเรียงบนถาดหลังบาน ของแห้งอยู่บนชั้นด้านใน เครื่องชงกาแฟมีมุมประจำในช่องโล่ง ส่วนจานชามและผ้าเช็ดปากเก็บเข้าลิ้นชัก โต๊ะอาหารจึงว่างไว้สำหรับมื้อที่ได้นั่งกินด้วยกัน', '#Gatherathome'],
    work: ['โต๊ะโล่ง งานก็เดินง่าย', 'หนังสือและกล่องเอกสารอยู่หลังบานกระจก มองหาได้ทันที กรรไกร เทป และปากกาแขวนบนเพ็กบอร์ด เครื่องพิมพ์มีที่ประจำในช่องโล่ง ส่วนของชิ้นเล็กเก็บเข้าลิ้นชัก บนโต๊ะจึงเหลือแค่งานที่กำลังทำ', '#Focusathome']
  };
  function card(i) {
    return `<div class="card">${gallery(i)}<a class="tx" href="#/p/${i.k}">
      <div class="t"><h3>${bi(i.en, i.name)}</h3><span class="pr">${i.price2 ? fmt(i.price) + '–' + fmt(i.price2) : fmt(i.price)}</span></div>
      <p class="sz">${size(i.size)}</p></a></div>`;
  }
  function film(cls, vid, poster, title, text, href, label, h) {
    return `<section class="film ${cls}" aria-label="${title}"><img class="poster" src="${poster}" alt=""><video src="${vid}" poster="${poster}" muted loop playsinline preload="${h ? 'auto' : 'metadata'}" ${h ? 'autoplay' : ''}></video>
      <div class="cap">${h ? '<h1>' : '<h2>'}${title}${h ? '</h1>' : '</h2>'}<p>${text}</p><a class="cta" href="${href}">${label}${ARROW}</a></div>
      <button class="pause" aria-label="หยุดวิดีโอ"><svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="3.5" height="12"/><rect x="8.5" y="1" width="3.5" height="12"/></svg></button></section>`;
  }
  function home() {
    hd.classList.remove('solid'); hd.dataset.film = '1';
    app.innerHTML = film('', 'video/living.mp4?v=4', 'img/home_living.jpg', 'Quiet at home',
      'ตู้ 9 แบบที่เก็บความวุ่นวายไว้ข้างใน เหลือไว้แต่เวลาของคุณ ตั้งแต่แผ่นเสียงบนตู้เพ็กบอร์ด ไปจนถึงตะกร้าผ้าที่ซ่อนอยู่ในตู้', '#/spec', 'ดูสเปกและราคา', true) +
      `<section class="wrap sec" id="living"><div class="sec-h"><h2>${bi('Living Room', 'ห้องนั่งเล่น')}</h2><p>ตู้โชว์ ตู้ลิ้นชัก และตู้เพ็กบอร์ด จัดเรียงต่อกันเป็นผนังเดียว</p></div><div class="grid">${D.room.living.map(k => card(get(k))).join('')}</div></section>` +
      film('right', 'video/laundry.mp4', 'img/home_laundry.jpg', 'A place for everything',
      'ผ้าลงตะกร้า ของใช้ขึ้นชั้น น้ำยาซักผ้าอยู่หลังบานตู้ ปิดบานแล้วห้องซักล้างก็เรียบร้อย', '#/p/C7', 'ดูตู้ตะกร้าผ้า', false) +
      `<section class="wrap sec" id="laundry"><div class="sec-h"><h2>${bi('Laundry & Storage', 'ซักล้างและจัดเก็บ')}</h2><p>ตู้ถังผ้ากระดกและตู้สูงที่ใช้ตะกร้า PLIM SIMPLE ไซส์ L จาก HomePro</p></div><div class="grid">${D.room.laundry.map(k => card(get(k))).join('')}</div></section>` +
      `<section class="wrap lock" aria-label="ระบบ EASY LOCK"><div><h2>${bi('Assembled with EASY LOCK', 'ประกอบด้วยระบบ EASY LOCK')}</h2><p>คอลเลกชัน LUNA ใช้ระบบ EASY LOCK ประกอบโครงตู้โดยไม่ต้องใช้เครื่องมือ</p></div>
        <video id="lockv" src="video/easylock_lock.mp4" muted loop playsinline controls preload="metadata" aria-label="วิดีโอสาธิตการประกอบด้วยตัวล็อก"></video></section>`;
    wireFilms();
    const lv = $('#lockv');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) lv.play().catch(() => {}); else lv.pause(); }), { threshold: .5 }).observe(lv);
  }
  let io = null;
  function wireFilms() {
    if (io) io.disconnect();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    io = new IntersectionObserver(es => es.forEach(e => { const v = $('video', e.target); if (!v || e.target.dataset.paused) return; if (e.isIntersecting && !calm) v.play().catch(() => {}); else v.pause(); }), { threshold: .35 });
    document.querySelectorAll('.film').forEach(f => {
      const v = $('video', f), p = $('.pause', f); io.observe(f);
      if (calm) { f.dataset.paused = '1'; p.innerHTML = '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1v12l9-6z"/></svg>'; p.setAttribute('aria-label', 'เล่นวิดีโอ'); }
      p.onclick = () => {
        if (v.paused) { v.play().catch(() => {}); delete f.dataset.paused; p.setAttribute('aria-label', 'หยุดวิดีโอ'); p.innerHTML = '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="3.5" height="12"/><rect x="8.5" y="1" width="3.5" height="12"/></svg>'; }
        else { v.pause(); f.dataset.paused = '1'; p.setAttribute('aria-label', 'เล่นวิดีโอ'); p.innerHTML = '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1v12l9-6z"/></svg>'; }
      };
    });
  }
  let V = null, three = null;
  const addScript = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  function loadThree() {
    if (three) return three;
    const add = addScript;
    return (three = add('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
      .then(() => Promise.all([add('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/ColladaLoader.js'), add('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/environments/RoomEnvironment.js')]))
      .then(() => add('js/viewer.js?v=20261221e'))
      .catch(e => { three = null; throw e; }));
  }
  function product(k) {
    const it = get(k); if (!it) { location.hash = '#/'; return; }
    hd.classList.add('solid'); delete hd.dataset.film;
    const idx = D.items.indexOf(it), prev = D.items[(idx + 8) % 9], next = D.items[(idx + 1) % 9];
    const st = { o: 'O1', v: 'closed', mode: 'photo', peg: true, dims: true };
    const views = [['closed', 'ปิดบาน'], ['open', 'เปิดบาน']].concat(it.hasO2 ? [] : []);
    app.innerHTML = `<div class="pg wrap"><p class="crumb"><a href="#/">หน้าแรก</a> / <a href="#/collection">สินค้า</a> / ${it.name}</p>
      <div class="pd"><div><div class="view" id="view"><img id="ph" alt=""><div class="mode" role="group" aria-label="รูปแบบการดู"><button data-m="photo" aria-pressed="true">ภาพถ่าย</button><button data-m="3d" aria-pressed="false">3D หมุน 360°</button></div></div>
        <div class="thumbs" id="th"></div><div class="tools" id="tools" hidden></div></div>
      <div class="info"><h1>${bi(it.en, it.name)}</h1><p class="code">${size(it.size)}</p>
        <p class="price">${it.price2 ? fmt(it.price) + '–' + fmt(it.price2) : fmt(it.price)}<small>บาท / ชิ้น</small></p><p class="moq">ราคาขายหน้าร้าน (Price Instore)${it.variants ? ' · ราคานี้เป็นแผงหลัง MDF แผงเหล็กยังไม่มีราคา' : ''}</p>
        <div class="opt"><h2>สี</h2><div class="sw" id="fin"><button data-o="O1" aria-pressed="true"><i class="chip"></i><span>OPTION 1<span class="s2">ขาวล้วน</span></span></button><button data-o="O2" aria-pressed="false" ${it.hasO2 ? '' : 'disabled'}><i class="chip oak"></i><span>OPTION 2<span class="s2">${it.hasO2 ? 'ขาว + ลายไม้' : 'ไม่มีลายไม้'}</span></span></button></div>${it.hasO2 ? '' : '<p class="note">รุ่นนี้ไม่มีชิ้นลายไม้ จึงเป็นสีขาวทั้ง 2 OPTION</p>'}</div>
        ${it.peg ? `<div class="opt" id="pegbox" hidden><h2>แผ่นหลังช่องกลาง</h2><div class="sw" id="peg"><button data-p="1" aria-pressed="true"><span>เพ็กบอร์ด</span></button><button data-p="0" aria-pressed="false"><span>แผ่นหลังเรียบ</span></button></div><p class="note" id="pegn"></p></div>` : ''}
        <dl class="spec"><dt>ขนาด</dt><dd>กว้าง ${cm(it.size[0])} × ลึก ${cm(it.size[1])} × สูง ${cm(it.size[2])} cm</dd><dt>วัสดุ</dt><dd>${D.spec}</dd><dt>รายการในใบเสนอ</dt><dd>${it.sheet}</dd>${it.variants ? it.variants.map(v => `<dt>${v[0]}</dt><dd>${fmt(v[1])}${v[1] == null ? '' : ' บาท'}</dd>`).join('') : ''}</dl>
        <ul class="feat">${it.feat.map(f => `<li>${f}</li>`).join('')}</ul>
        ${it.basket ? `<a class="buy" href="https://www.homepro.co.th/p/1235080" target="_blank" rel="noopener"><span>ตะกร้า PLIM SIMPLE ไซส์ L<small>35 × 30 × 40 cm · ซื้อที่ HomePro</small></span>${ARROW}</a>` : ''}
        ${it.variants ? `<div class="opt"><h2>แผงหลังที่ใช้ในใบเสนอราคา</h2><div class="sw" id="var">${it.variants.map((v, n) => `<button data-v="${n}" aria-pressed="${n === 0}" ${v[1] == null ? 'disabled' : ''}><span>${v[0]}<span class="s2">${fmt(v[1])}${v[1] == null ? '' : ' บาท'}</span></span></button>`).join('')}</div></div>` : ''}
        <div class="acts"><button class="cta dark" id="addq">เพิ่มในใบเสนอราคา (${D.moq} ชิ้น)</button><a class="cta line" href="#/plan/-/${k}">วางในแปลนห้อง</a><a class="cta line" href="#/spec">ดูสเปกและราคาทั้งคอลเลกชัน${ARROW}</a></div></div></div>
      <nav class="next" aria-label="สินค้าอื่น"><a href="#/p/${prev.k}">← ${prev.name}</a><a href="#/p/${next.k}">${next.name} →</a></nav></div>`;
    const ph = $('#ph'), th = $('#th'), tools = $('#tools');
    function thumbs() {
      const set = [['closed', 'ปิดบาน'], ['open', 'เปิดบาน']]; if (st.o === 'O1') set.push(['props', 'จัดในบ้าน']);
      if (st.v === 'props' && st.o === 'O2') st.v = 'closed';
      th.innerHTML = set.map(([v, l]) => `<div><button data-v="${v}" aria-pressed="${st.v === v}" aria-label="${l}"><img src="${img(k, st.o, v)}" alt=""></button><span class="tl">${l}</span></div>`).join('');
    }
    function photo() { ph.src = img(k, st.o, st.v); ph.alt = `${it.name} ${st.o === 'O1' ? 'ขาวล้วน' : 'ลายไม้'}`; thumbs(); }
    th.onclick = e => { const b = e.target.closest('button'); if (!b) return; st.v = b.dataset.v; if (st.mode === '3d') setMode('photo'); photo(); };
    $('#fin').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; st.o = b.dataset.o; document.querySelectorAll('#fin button').forEach(x => x.setAttribute('aria-pressed', x === b)); photo(); if (V) { V.setFinish(st.o.toLowerCase()); pegNote(); } };
    function pegNote() { const n = $('#pegn'); if (n) n.textContent = st.peg ? 'แผ่นหลังด้านในเพ็กบอร์ดเป็นสีขาว' : (st.o === 'O2' ? 'แผ่นหลังเรียบ ลายไม้ตาม OPTION 2' : 'แผ่นหลังเรียบ สีขาวตาม OPTION 1'); }
    if (it.peg) $('#peg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.peg = b.dataset.p === '1'; document.querySelectorAll('#peg button').forEach(x => x.setAttribute('aria-pressed', x === b)); V && V.setPeg(st.peg); pegNote(); };
    const press = (sel, on) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', on(b)));
    let turn = 0;
    function setMode(m) {
      const my = ++turn; st.mode = m; press('.mode button', b => b.dataset.m === m); const view = $('#view');
      if (m === 'photo') { if (V) { V.dispose(); V = null; } view.querySelectorAll('.v-load,.hint,.v-dim').forEach(x => x.remove()); ph.hidden = false; tools.hidden = true; const pb = $('#pegbox'); if (pb) pb.hidden = true; return; }
      ph.hidden = true; tools.hidden = false;
      view.insertAdjacentHTML('beforeend', '<div class="v-load">กำลังโหลดโมเดล</div><div class="hint">ลากเพื่อหมุน · เลื่อนเพื่อซูม · คลิกบานหรือลิ้นชักเพื่อเปิด</div>');
      loadThree().then(() => {
        if (my !== turn || !view.isConnected) return;
        V = LunaViewer(view, { key: k, dims: it.size, onReady: r => {
          V.setFinish(st.o.toLowerCase()); V.setDims(st.dims); V.setPeg(st.peg);
          const pb = $('#pegbox'); if (pb) pb.hidden = !r.hasPeg; pegNote();
          tools.innerHTML = `<button id="op" aria-pressed="false">เปิดทั้งหมด</button>${r.baskets ? '<button id="bk" aria-pressed="false">ถอดตะกร้าออก</button>' : ''}<button id="dm" aria-pressed="${st.dims}">เส้นขนาด</button><button data-view="0">3/4</button><button data-view="1">หน้า</button><button data-view="2">ข้าง</button><button data-view="4">บน</button>`;
          $('#op').onclick = () => { const on = !V.isOpen(); V.setOpen(on); $('#op').setAttribute('aria-pressed', on); if (!on && $('#bk')) { $('#bk').setAttribute('aria-pressed', false); $('#bk').textContent = 'ถอดตะกร้าออก'; } };
          if ($('#bk')) $('#bk').onclick = () => { const out = !V.basketsOut(); V.setBaskets(out); $('#bk').setAttribute('aria-pressed', out); $('#bk').textContent = out ? 'ใส่ตะกร้ากลับ' : 'ถอดตะกร้าออก'; if (out) $('#op').setAttribute('aria-pressed', true); };
          $('#dm').onclick = () => { st.dims = !st.dims; V.setDims(st.dims); $('#dm').setAttribute('aria-pressed', st.dims); };
          tools.querySelectorAll('[data-view]').forEach(b => b.onclick = () => V.setView(+b.dataset.view));
        }, onChange: c => { if ('open' in c && $('#op')) $('#op').setAttribute('aria-pressed', c.open); if ('basketsOut' in c && $('#bk')) { $('#bk').setAttribute('aria-pressed', c.basketsOut); $('#bk').textContent = c.basketsOut ? 'ใส่ตะกร้ากลับ' : 'ถอดตะกร้าออก'; } } });
      }).catch(() => { const l = $('.v-load', view); if (l) l.textContent = 'โหลดโมเดลไม่สำเร็จ ต้องต่ออินเทอร์เน็ตเพื่อโหลดไลบรารี 3D'; });
    }
    $('.mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== st.mode) setMode(b.dataset.m); };
    let vi = 0;
    if (it.variants) $('#var').onclick = e => { const b = e.target.closest('button'); if (!b) return; vi = +b.dataset.v; document.querySelectorAll('#var button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
    $('#addq').onclick = () => { addQ(k, st.o, vi, D.moq); toast(`เพิ่ม ${it.name} ${st.o === 'O1' ? 'ขาวล้วน' : 'ลายไม้'} ${D.moq} ชิ้น ในใบเสนอราคาแล้ว`); };
    photo();
  }
  const ROOMS = [
    { id: 'living', name: 'ห้องนั่งเล่น', sub: 'ตู้โชว์ ตู้เพ็กบอร์ด และตู้ลิ้นชัก', src: 'img/home_living.jpg', alt: 'ห้องนั่งเล่นจัดชุด LUNA ผู้หญิงเปิดเครื่องเล่นแผ่นเสียงบนตู้เพ็กบอร์ด',
      pins: [['C2', 27, 36], ['C9', 35, 58], ['C3', 54, 50], ['C6', 71.8, 44], ['C5', 77.6, 67], ['C4', 89, 79]],
      ext: [['1308515', 'โซฟา FURDINI VELORA', 12, 69, 'r'], ['1169608', 'โต๊ะกลาง FURDINI CONIC', 28.6, 86.5, 'l'], ['1308158', 'พรม HLS MILO 150 × 210 cm', 53, 84, 'r']] },
    { id: 'laundry', name: 'ซักล้างและจัดเก็บ', sub: 'ตู้ถังผ้ากระดกและตู้สูง', src: 'img/home_laundry.jpg', alt: 'ห้องซักล้างจัดชุด LUNA ผู้หญิงหยิบผ้าจากตู้ถังผ้ากระดก',
      pins: [['C7', 36.5, 80], ['C8', 49.3, 31], ['C1', 73.8, 34.5]],
      ext: [['1235080', 'ตะกร้า PLIM SIMPLE ไซส์ L', 37, 66.8, 'l']] },
    { id: 'dining', name: 'ห้องรับประทานอาหาร', sub: 'ตู้สูงเก็บของแห้งและตู้ลิ้นชัก', src: 'img/home_dining.jpg?v=12', alt: 'ห้องรับประทานอาหารจัดชุด LUNA ตู้สูงสองตู้วางชิดกันริมผนังซ้าย ตู้ลิ้นชักสองตู้วางชิดกันข้างหน้าต่าง',
      pins: [['C6', 10, 32], ['C1', 29, 74, 'l'], ['C5', 72, 57.3], ['C4', 84, 73, 'r']],
      ext: [['1283107', 'ไฟช่อ LED CARINI 4305L', 48.3, 4.4, 'l'], ['1327462', 'ชุดโต๊ะอาหาร FURDINI MAYKALAS', 64.3, 86, 'r']] },
    { id: 'work', name: 'ห้องทำงาน', sub: 'ตู้กระจก ตู้เพ็กบอร์ด และตู้ลิ้นชัก', src: 'img/home_work.jpg?v=3', alt: 'ห้องทำงานจัดชุด LUNA ตู้สูงสามตู้วางชิดกันที่ผนังหลัง ตู้ลิ้นชักสองตู้วางชิดกันริมผนังซ้าย โต๊ะทำงานอยู่ข้างหน้าต่าง',
      pins: [['C3', 31, 47, 'l'], ['C2', 45, 47, 'l'], ['C9', 61, 77, 'l'], ['C5', 18.8, 67], ['C4', 14, 81]],
      ext: [['1197564', 'ไฟ LED ELECKTA 60 cm', 61.5, 43.6, 'r'], ['1309705', 'เก้าอี้ FURDINI WITT NET', 71, 85, 'r'], ['1277912', 'โต๊ะ FURDINI LUSTER', 80, 73, 'r']] }
  ];
  let roomKey = null;
  function room(which) {
    hd.classList.add('solid'); delete hd.dataset.film; app.onclick = null;
    let cur = Math.max(0, ROOMS.findIndex(r => r.id === which));
    const price = i => i.price2 ? fmt(i.price) + '–' + fmt(i.price2) : fmt(i.price);
    const arrow = d => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="${d ? 'M7.5 4l6 6-6 6' : 'M12.5 4l-6 6 6 6'}"/></svg>`;
    app.innerHTML = `<div class="room"><div class="rstage" id="rst" role="group" aria-roledescription="carousel" aria-label="ห้องจริง">
      ${ROOMS.map((r, n) => `<div class="rslide${n === cur ? ' on' : ''}" data-n="${n}" role="group" aria-roledescription="slide" aria-label="${r.name}" ${n === cur ? '' : 'aria-hidden="true"'}><img src="${r.src}" alt="${r.alt}" ${n === cur ? '' : 'loading="lazy"'}>
        ${r.pins.map(([k, x, y, side]) => { const i = get(k); return `<a class="hs${(side ? side === 'l' : x > 74) ? ' l' : ''}" href="#/p/${k}" style="left:${x}%;top:${y}%" aria-label="${i.name} ${price(i)} บาท" ${n === cur ? '' : 'tabindex="-1"'}><b></b><span class="lb"><em>${i.name}</em><small>${price(i)}</small></span></a>`; }).join('')}${(r.ext || []).map(([id, name, x, y, side]) => `<a class="hs ext${side === 'l' ? ' l' : ''}" href="https://www.homepro.co.th/p/${id}" target="_blank" rel="noopener" style="left:${x}%;top:${y}%" aria-label="${name} ซื้อแยกที่ HomePro (เปิดแท็บใหม่)" ${n === cur ? '' : 'tabindex="-1"'}><b></b><span class="lb"><em>${name}</em><small>ซื้อแยกที่ HomePro ↗</small></span></a>`).join('')}</div>`).join('')}
      <div class="rcap"><span class="eyebrow">The Full Room</span><h1 id="rtitle"></h1><p id="rsub"></p><a class="rplan" id="rplan" href="#/plan">ลองจัดในห้องของคุณ</a></div>
      <button class="rarr p" id="rprev" aria-label="ห้องก่อนหน้า">${arrow(0)}</button><button class="rarr n" id="rnext" aria-label="ห้องถัดไป">${arrow(1)}</button>
      <div class="rtabs" role="tablist" aria-label="เลือกห้อง">${ROOMS.map((r, n) => `<button role="tab" data-n="${n}" aria-selected="${n === cur}">${r.name}</button>`).join('')}</div></div><a class="rplan m" href="#/plan">ลองจัดในห้องของคุณ</a></div>`;
    const slides = [...app.querySelectorAll('.rslide')], tabs = [...app.querySelectorAll('.rtabs button')];
    const go = n => {
      cur = (n + ROOMS.length) % ROOMS.length;
      slides.forEach((s, i) => { s.classList.toggle('on', i === cur); s.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); s.querySelectorAll('.hs').forEach(a => i === cur ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')); });
      tabs.forEach((t, i) => t.setAttribute('aria-selected', i === cur));
      $('#rst').dataset.room = ROOMS[cur].id;
      $('#rtitle').textContent = 'กดจุดเพื่อดูแต่ละชิ้น'; $('#rsub').textContent = ROOMS[cur].name + ' · ' + ROOMS[cur].sub;
      app.querySelectorAll('.rplan').forEach(a => { a.href = '#/plan/' + ROOMS[cur].id; });
      history.replaceState(null, '', '#/room/' + ROOMS[cur].id);
    };
    go(cur);
    $('#rprev').onclick = () => go(cur - 1); $('#rnext').onclick = () => go(cur + 1);
    tabs.forEach(t => t.onclick = () => go(+t.dataset.n));
    roomKey = e => { if (e.target.closest('input,textarea')) return; if (e.key === 'ArrowLeft') go(cur - 1); else if (e.key === 'ArrowRight') go(cur + 1); };
    document.addEventListener('keydown', roomKey);
    let x0 = null; const st = $('#rst');
    st.addEventListener('pointerdown', e => { x0 = e.clientX; });
    st.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 60 && !e.target.closest('.hs')) go(cur + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  }
  function spec() {
    hd.classList.add('solid'); delete hd.dataset.film;
    app.innerHTML = `<div class="pg wrap"><p class="crumb"><a href="#/">หน้าแรก</a> / สเปกและราคา</p>
      <div class="sec-h"><h2>${bi('Specs & Prices', 'สเปกและราคา')}</h2><p>ราคาขายหน้าร้าน (Price Instore) · MOQ ${D.moq} ชิ้นต่อรายการ · ${D.spec} · ลึก 40 cm ทุกรุ่น</p><button class="cta dark" id="addall">เพิ่มทั้งคอลเลกชันในใบเสนอราคา</button></div>
      <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>สินค้า</th><th class="n">กว้าง</th><th class="n">ลึก</th><th class="n">สูง</th><th class="n">ราคา/ชิ้น (บาท)</th><th class="n">มูลค่าขายที่ MOQ (บาท)</th><th></th></tr></thead><tbody>
      ${D.items.map(i => {
        const rows = i.variants || [[null, i.price]];
        return rows.map((v, n) => `<tr>${n ? '' : `<td rowspan="${rows.length}"><a href="#/p/${i.k}"><img src="${img(i.k, 'O1', 'closed')}" alt="${i.name}" loading="lazy"></a></td><td rowspan="${rows.length}"><a href="#/p/${i.k}">${bi(i.en, i.name)}</a><div class="sub">${i.sheet}</div></td><td class="n" rowspan="${rows.length}">${cm(i.size[0])}</td><td class="n" rowspan="${rows.length}">${cm(i.size[1])}</td><td class="n" rowspan="${rows.length}">${cm(i.size[2])}</td>`}<td class="n">${v[0] ? '<span class="sub">' + v[0] + '</span><br>' : ''}${fmt(v[1])}</td><td class="n">${fmt(v[1] == null ? null : v[1] * D.moq)}</td><td>${v[1] == null ? '' : `<button class="small" data-add="${i.k}" data-v="${n}">+ ใบเสนอราคา</button>`}</td></tr>`).join('');
      }).join('')}</tbody></table></div>
      <ul class="notes"><li>ขนาดเป็นเซนติเมตร ลึก 40 cm ทุกรุ่น</li><li>ตู้เพ็กบอร์ดมี 2 ตัวเลือกแผงหลัง แผงแผ่นเหล็กยังไม่มีราคาขายหน้าร้าน</li><li>ตะกร้า PLIM SIMPLE ไซส์ L ของตู้ตะกร้าผ้าและตู้ซักรีดสูง ซื้อแยกที่ HomePro ไม่รวมในราคาตู้</li></ul></div>`;
    $('#addall').onclick = () => { D.items.forEach(i => addQ(i.k, 'O1', 0, D.moq)); toast(`เพิ่มทั้ง 9 รุ่น รุ่นละ ${D.moq} ชิ้นแล้ว (ตู้เพ็กบอร์ดเป็นแผงหลังแบบแรก)`); };
    app.onclick = e => { const b = e.target.closest('[data-add]'); if (!b) return; addQ(b.dataset.add, 'O1', +b.dataset.v || 0, D.moq); toast(`เพิ่ม ${get(b.dataset.add).name} ${D.moq} ชิ้น ในใบเสนอราคาแล้ว`); };
  }
  function quote() {
    hd.classList.add('solid'); delete hd.dataset.film; app.onclick = null;
    if (!Q.items.length) { app.innerHTML = `<div class="pg wrap"><div class="sec-h"><h2>ใบเสนอราคา</h2></div><div class="empty"><p>ยังไม่มีรายการ เลือกสินค้าจากหน้าสินค้า หรือเพิ่มทั้งคอลเลกชันจากหน้าสเปกและราคา</p><a class="cta dark" href="#/spec">ไปหน้าสเปกและราคา</a></div></div>`; return; }
    const total = Q.items.reduce((s, i) => s + unit(i) * i.qty, 0), under = Q.items.some(i => i.qty < D.moq);
    const today = new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
    app.innerHTML = `<div class="pg wrap quote"><div class="sec-h"><h2>${bi('Quotation', 'ใบเสนอราคา')}</h2><div class="noprint row"><button class="cta line" id="qclr">ล้างรายการ</button><button class="cta dark" id="qprint">พิมพ์ / บันทึก PDF</button></div></div>
      <p class="qhead">คอลเลกชัน LUNA EASY LOCK · ${D.spec} · วันที่ ${today}<br><label>ถึง <input id="qto" value="${(Q.to || '').replace(/"/g, '&quot;')}" placeholder="ชื่อผู้รับ / บริษัท" aria-label="ชื่อผู้รับ"></label></p>
      <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>สินค้า</th><th>สี</th><th class="n">จำนวน (ชิ้น)</th><th class="n">ราคา/ชิ้น (บาท)</th><th class="n">รวม (บาท)</th><th class="noprint"></th></tr></thead><tbody>
      ${Q.items.map((i, n) => { const it = get(i.k); return `<tr><td><img src="${img(i.k, i.o, 'closed')}" alt=""></td><td>${bi(it.en, it.name)}<div class="sub">${size(it.size)}${it.variants ? ' · ' + it.variants[i.v || 0][0] : ''}</div></td>
        <td>${i.o === 'O1' ? 'ขาวล้วน' : 'ขาว + ลายไม้'}</td><td class="n"><input class="qty" type="number" min="1" step="1" value="${i.qty}" data-n="${n}" aria-label="จำนวน ${it.name}"><span class="print-only">${fmt(i.qty)}</span>${i.qty < D.moq ? `<div class="sub warn">ต่ำกว่า MOQ ${D.moq}</div>` : ''}</td>
        <td class="n">${fmt(unit(i))}</td><td class="n">${fmt(unit(i) == null ? null : unit(i) * i.qty)}</td><td class="noprint"><button class="small" data-del="${n}" aria-label="ลบ ${it.name}">ลบ</button></td></tr>`; }).join('')}
      <tr class="total"><td colspan="5" class="n">รวมตามราคาขายหน้าร้าน</td><td class="n">${fmt(total)}</td><td class="noprint"></td></tr></tbody></table></div>
      <ul class="notes"><li>ราคาขายหน้าร้าน (Price Instore) ไม่ใช่ราคาส่ง · MOQ ${D.moq} ชิ้นต่อรายการ${under ? ' · มีรายการที่จำนวนต่ำกว่า MOQ ราคาอาจเปลี่ยน ต้องยืนยันกับผู้ขาย' : ''}</li><li>ตะกร้า PLIM SIMPLE ไซส์ L ของตู้ตะกร้าผ้าและตู้ซักรีดสูง ซื้อแยกที่ HomePro ไม่รวมในใบเสนอราคานี้</li><li class="noprint">ใบเสนอราคานี้เก็บในเบราว์เซอร์เครื่องนี้เท่านั้น</li></ul></div>`;
    $('#qprint').onclick = () => print();
    $('#qclr').onclick = () => { if (confirm('ล้างรายการในใบเสนอราคาทั้งหมด?')) { Q.items = []; save(); quote(); } };
    $('#qto').oninput = e => { Q.to = e.target.value; save(); };
    app.onchange = e => { const t = e.target; if (t.classList.contains('qty')) { const v = Math.max(1, Math.round(+t.value) || 1); Q.items[+t.dataset.n].qty = v; save(); quote(); } };
    app.onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; Q.items.splice(+b.dataset.del, 1); save(); quote(); };
  }
  let PL = null, r3 = null;
  const load3 = () => loadThree().then(() => r3 || (r3 = addScript('js/props3d.js?v=3').then(() => addScript('js/room3d.js?v=12')).catch(e => { r3 = null; throw e; })));
  function plan(which, key) {
    hd.classList.add('solid'); delete hd.dataset.film;
    app.innerHTML = '<div class="pg wrap" id="planner"></div>';
    PL = window.LunaPlanner($('#planner'), { D, fmt, addQ, toast, load3, room: which, add: key });
    if (key) history.replaceState(null, '', '#/plan');
  }
  function route() {
    if (V) { V.dispose(); V = null; }
    if (PL) { PL.dispose(); PL = null; }
    if (io) io.disconnect();
    if (roomKey) { document.removeEventListener('keydown', roomKey); roomKey = null; }
    const h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    document.querySelectorAll('.hd-l a[data-r]').forEach(a => a.removeAttribute('aria-current'));
    app.onclick = null; app.onchange = null;
    if (p[0] === 'p') product(p[1]); else if (p[0] === 'room') room(p[1]); else if (p[0] === 'plan') plan(p[1], p[2]); else if (p[0] === 'spec') spec(); else if (p[0] === 'quote') quote(); else if (p[0] === 'collection') collection(); else home();
    const cur = document.querySelector(`.hd-l a[data-r="${p[0] === 'spec' ? 'spec' : p[0] === 'quote' ? 'quote' : p[0] === 'room' ? 'room' : p[0] === 'plan' ? 'plan' : p[0] === 'p' || p[0] === 'collection' ? 'collection' : 'home'}"]`); if (cur) cur.setAttribute('aria-current', 'page');
    window.scrollTo(0, 0); document.title = (p[0] === 'p' && get(p[1]) ? get(p[1]).name + ' — ' : p[0] === 'room' ? 'ห้องจริง — ' : p[0] === 'plan' ? 'จัดห้อง — ' : p[0] === 'spec' ? 'สเปกและราคา — ' : p[0] === 'quote' ? 'ใบเสนอราคา — ' : p[0] === 'collection' ? 'สินค้าทั้งหมด — ' : '') + 'LUNA by HomePro';
  }
  $('.skip').onclick = e => { e.preventDefault(); app.focus(); };
  addEventListener('hashchange', route); route();
  addEventListener('scroll', () => { if (hd.dataset.film) hd.classList.toggle('solid', scrollY > innerHeight * .88); }, { passive: true });
})();
