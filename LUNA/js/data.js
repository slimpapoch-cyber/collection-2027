window.LUNA = {
  moq: 120,
  spec: 'E1 Foil · Easy lock',
  room: { living: ['C2', 'C3', 'C9', 'C6', 'C5', 'C4'], laundry: ['C1', 'C7', 'C8'], dining: ['C1', 'C6', 'C5', 'C4'], work: ['C3', 'C2', 'C9', 'C5', 'C4'] },
  items: [
    { k: 'C1', en: 'Tall Cabinet with Door Trays', name: 'ตู้สูง ถาดหลังบาน', sheet: 'WARDROBE SHELF', size: [800, 400, 1800], price: 4590, hasO2: true,
      feat: ['บานคู่ปิดทับขอบตู้', 'ถาดเก็บของหลังบาน มีลวดสีขาวกันตก', 'ชั้นในเป็นลายไม้เมื่อเลือก OPTION 2'] },
    { k: 'C2', en: 'Tall Glass Cabinet', name: 'ตู้สูง บานกระจก', sheet: 'WARDROBE SHELF 1', size: [800, 400, 1800], price: 4990, hasO2: true,
      feat: ['บานกระจกคู่ โชว์ของด้านใน', 'ชั้นและแผ่นหลังเป็นลายไม้เมื่อเลือก OPTION 2'] },
    { k: 'C3', en: 'Tall Half-Glass Cabinet', name: 'ตู้สูง กระจกบน บานทึบล่าง', sheet: 'WARDROBE SHELF 2', size: [800, 400, 1800], price: 4790, hasO2: true,
      feat: ['ช่องบนบานกระจก ช่องล่างบานทึบ', 'ชั้นและแผ่นหลังเป็นลายไม้เมื่อเลือก OPTION 2'] },
    { k: 'C4', en: '3-Drawer Chest', name: 'ตู้ 3 ลิ้นชัก', sheet: '3 DRAWER', size: [800, 400, 686], price: 2990, hasO2: false,
      feat: ['ลิ้นชัก 3 ชั้น รางลูกล้อสีขาว', 'หน้าลิ้นชักสูงเท่ากับตู้ 4 ลิ้นชัก วางเรียงข้างกันแล้วแนวเท่ากัน'] },
    { k: 'C5', en: '4-Drawer Chest', name: 'ตู้ 4 ลิ้นชัก', sheet: '4 DRAWER', size: [800, 400, 890], price: 3590, hasO2: false,
      feat: ['ลิ้นชัก 4 ชั้น รางลูกล้อสีขาว'] },
    { k: 'C6', en: 'Tall Open-Niche Cabinet', name: 'ตู้สูง ช่องโล่งกลาง', sheet: 'CABINET SHELF', size: [800, 400, 1800], price: 4590, hasO2: true,
      feat: ['บานทึบด้านบน ช่องโล่งตรงกลางสำหรับวางของใช้ ลิ้นชักและบานทึบด้านล่าง', 'แผ่นชั้นกลางใต้ช่องโล่งเป็นลายไม้เมื่อเลือก OPTION 2'] },
    { k: 'C7', en: 'Tilt-Out Hamper Cabinet', name: 'ตู้ตะกร้าผ้า แบบกระดก', sheet: 'CABINET', size: [1000, 400, 1000], price: 3990, hasO2: true,
      feat: ['ถังผ้ากระดก 2 ช่อง และลิ้นชักด้านบน 2 ตัว', 'ใช้ตะกร้า PLIM SIMPLE ไซส์ L ถอดซักได้'], basket: true },
    { k: 'C8', en: 'Tall Laundry Cabinet', name: 'ตู้ซักรีดสูง', sheet: 'CABINET 1', size: [1000, 400, 1800], price: 5990, hasO2: true,
      feat: ['บานคู่ด้านบน ถังผ้ากระดกด้านล่าง', 'ใช้ตะกร้า PLIM SIMPLE ไซส์ L ถอดซักได้'], basket: true },
    { k: 'C9', en: 'Pegboard Cabinet', name: 'ตู้เพ็กบอร์ด', sheet: 'PEGBOARD SHELF', size: [900, 400, 1800], price: 5590, hasO2: true,
      feat: ['บานกระจกเลื่อนด้านบน 2 บาน', 'เพ็กบอร์ดหรือแผ่นหลังเรียบ เลือกได้ที่ช่องกลาง', 'มีให้เลือก 2 แบบแผงหลัง'], peg: true,
      variants: [['แผงไม้ MDF เจาะรู', 5590], ['แผงแผ่นเหล็กเจาะรู', null]] }
  ],
  extras: [
    { id: '1308515', use: 'sofa', name: 'โซฟา FURDINI VELORA', short: 'โซฟา', size: [2530, 1480, 870], options: [['R', 'มุมขวา'], ['L', 'มุมซ้าย']] },
    { id: '1169608', use: 'coffee', name: 'โต๊ะกลาง FURDINI CONIC', short: 'โต๊ะกลาง', size: [900, 600, 400] },
    { id: '1308158', use: 'rug', name: 'พรม HLS MILO', short: 'พรม', size: [2100, 1500, 0], flat: true },
    { id: '1277912', use: 'desk', name: 'โต๊ะ FURDINI LUSTER + เก้าอี้', short: 'โต๊ะทำงาน', size: [1200, 600, 750] },
    { id: '1327462', use: 'dining', name: 'ชุดโต๊ะอาหาร FURDINI MAYKALAS', short: 'โต๊ะอาหาร', size: [1350, 800, 750] },
    { id: 'washer', use: 'washer', name: 'เครื่องซักผ้าฝาหน้า', short: 'ซักผ้า', size: [600, 600, 850], generic: true }
  ]
};
