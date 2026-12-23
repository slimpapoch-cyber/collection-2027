const IMG = 'img/present/';
window.BEGIN = {
  name: 'BEGIN',
  products: [
    {
      key: 'BED_6FT', en: 'Storage Bed', th: 'เตียง 6 ฟุต + ลิ้นชัก',
      d: [1860, 2030, 900], dl: ['กว้าง', 'ยาว', 'สูง'],
      prices: { E1: 5990, E2: 5590 }, e2size: '1866 × 2090 × 1103', run: 'ราง 16"',
      blurb: 'หัวเตียงโค้งมน ลิ้นชักใหญ่ด้านข้าง',
      f: [['Big Drawers', 'ลิ้นชักลึกด้านข้าง'], ['Left or Right', 'ติดได้ทั้งซ้าย/ขวา'], ['Two Options', 'มี/ไม่มีชุดลิ้นชัก']],
      options: { label: 'ใต้เตียง', items: [['R', 'ลิ้นชักขวา', { E1: 5990, E2: 5590 }], ['L', 'ลิ้นชักซ้าย', { E1: 5990, E2: 5590 }], ['N', 'ไม่มีลิ้นชัก', { E1: 4990, E2: 4990 }], ['H', 'ช่องกล่อง HO', { E1: null, E2: null }, 'BED_6FT_HO']] },
      inside: 'ลิ้นชัก', note: 'สูง 900 อ่านจากโมเดล (เด็คไม่ระบุ)'
    },
    {
      key: 'BEDSIDE', en: 'Bedside Table', th: 'ตู้ข้างเตียง',
      d: [450, 400, 550], prices: { E1: 790, E2: 790 }, e2size: '430 × 400 × 550', run: 'ราง 14"',
      blurb: 'ท็อปปิดเรียบ ลิ้นชักลื่น 1 ใบ',
      f: [['Smooth Drawer', 'ลิ้นชักราง 14"'], ['Closed Top', 'ท็อปเรียบ เช็ดง่าย'], ['Small Footprint', '45 × 40 ซม.']],
      inside: 'ลิ้นชัก'
    },
    {
      key: 'WARDROBE_3DOOR', en: '3-Door Wardrobe', th: 'ตู้เสื้อผ้า 3 บาน',
      d: [1600, 600, 1800], prices: { E1: 6990, E2: 6990 }, e2size: '1600 × 550 × 1792', run: 'ราง 22" · บานพับถ้วย',
      blurb: 'ราวแขวนยาว ชั้น และลิ้นชัก 3 ใบ',
      f: [['Hang', 'ราวแขวน 2 ช่วง'], ['Fold & Store', 'ชั้นล่างที่ 40 ซม.'], ['Three Drawers', 'ลิ้นชักในตัว 3 ใบ']],
      inside: 'บาน'
    },
    {
      key: 'WARDROBE_SLIDING', en: 'Sliding Wardrobe', th: 'ตู้บานเลื่อน',
      d: [1200, 600, 1800], prices: { E1: 5990, E2: 5990 }, run: 'ราง 22" · ชุดบานเลื่อน',
      blurb: 'บานเลื่อน ไม่ต้องเผื่อที่เปิด',
      f: [['No Swing', 'ไม่ต้องเผื่อที่เปิดบาน'], ['Long Hanging', 'ราวแขวนเต็มกว้าง'], ['Two Drawers', 'ลิ้นชักกว้าง 2 ใบ']],
      inside: 'บาน', note: 'ชุดบานเลื่อนรอเลือกรุ่น'
    },
    {
      key: 'DRESSING_TABLE', en: 'Dressing Table', th: 'โต๊ะเครื่องแป้ง',
      d: [800, 400, 1650], prices: { E1: 3990, E2: 3990 }, e2size: '800 × 400 × 1360', run: 'ราง 14" · บานพับถ้วย',
      blurb: 'มุมแต่งตัวครบใน 80 ซม.',
      f: [['LED Mirror', 'กระจกไร้กรอบมีไฟ'], ['Open Shelves', 'ชั้นเปิดด้านข้าง'], ['Store More', 'ลิ้นชัก + ตู้บาน']],
      inside: 'ลิ้นชัก'
    },
    {
      key: 'CHEST_6_DRAWER', en: '6-Drawer Chest', th: 'ตู้ 6 ลิ้นชัก',
      d: [1583, 480, 780], prices: { E1: 5990, E2: 5990 }, run: 'Häfele 16"',
      blurb: 'กว้าง เตี้ย ท็อปยาว 1.58 ม.',
      f: [['Six Drawers', 'ลิ้นชักลึก 6 ใบ'], ['Smooth Glide', 'ราง Häfele 16"'], ['Wide Top', 'ท็อปยาว 1.58 ม.']],
      inside: 'ลิ้นชัก'
    },
    {
      key: 'CHEST_3_DRAWER', en: '3-Drawer Chest', th: 'ตู้ 3 ลิ้นชัก',
      d: [800, 480, 780], prices: { E1: 2990, E2: 2990 }, run: 'ราง 16"',
      blurb: 'ตัวเล็กของครอบครัว กว้าง 80 ซม.',
      f: [['Finger Pull', 'ร่องดึง 45°'], ['Deep Drawers', 'ลิ้นชักเต็มกว้าง 3 ใบ'], ['Mix & Match', 'เข้าชุดกับ 6 ลิ้นชัก']],
      inside: 'ลิ้นชัก'
    }
  ],
  offers: [['E1', 'E-1'], ['E2', 'E-2']],
  finishes: [
    { key: 'oak', en: 'Natural Oak', th: 'ลายไม้ล้วน' },
    { key: 'two', en: 'Two-Tone', th: 'ตัวโอ๊ค · หน้าบานขาว' }
  ],
  pair: { name: 'กล่องเก็บผ้ามีฝา PLIM SIMPLE', size: '59 × 39 × 18 ซม.', sku: '1214654', price: 179, was: 219, qty: 3,
          url: 'https://www.homepro.co.th/p/1214654', checked: '15/12/2026' },
  photos: Object.fromEntries(['BED_6FT', 'BEDSIDE', 'WARDROBE_3DOOR', 'WARDROBE_SLIDING', 'DRESSING_TABLE', 'CHEST_6_DRAWER', 'CHEST_3_DRAWER'].map(k => [k, `img/photo/${k}_studio.jpg`])),
  img: {
    hero: 'img/photo/HERO_room_v2.jpg',
    heroVideo: 'video/HERO_v1_1080p_full.mp4',
    room: 'img/photo/HERO_room_v2.jpg',
    pack: k => `${IMG}${k}_packshot_34.png`,
    life: k => `${IMG}${k}_lifestyle_v1.jpg`,
    lifeWeb: k => `img/photo/${k}_life.jpg`,
    photo: k => (window.BEGIN.photos || {})[k] || null,
    feature: k => `img/photo/${k}_feature.jpg`,
    oak: 'img/oak.jpg'
  }
};
