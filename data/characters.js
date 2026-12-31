// Data karakter. Setiap hero punya role serta dua tampilan: normal dan awaken.
// Gambar normal: assets/characters/<id>.png
// Gambar awaken: assets/characters/awaken/<id>-awaken.png
export const HEROES = [
  { id:'raka-api', name:'RAKA API', role:'warrior', element:'🔥', rarity:'SSR', limited:false, stars:4, lv:41, maxHp:2155, atk:235, rate:.95, range:150, color:'#f97316', hair:'#facc15', skin:'#f2c49b', cloth:'#7c2d12', weapon:'sword', skillId:'ledakan-bara', assetNormal:'./assets/characters/raka-api.png', assetAwaken:'./assets/characters/awaken/raka-api-awaken.png', asset:'./assets/characters/raka-api.png' },
  { id:'mira-pasang', name:'MIRA PASANG', role:'mage', element:'💧', rarity:'SR', limited:false, stars:3, lv:41, maxHp:1532, atk:205, rate:1.15, range:330, color:'#38bdf8', hair:'#2563eb', skin:'#f6cfae', cloth:'#1e3a8a', weapon:'staff', skillId:'gelombang-beku', assetNormal:'./assets/characters/mira-pasang.png', assetAwaken:'./assets/characters/awaken/mira-pasang-awaken.png', asset:'./assets/characters/mira-pasang.png' },
  { id:'seno-bayang', name:'SENO BAYANG', role:'assassin', element:'🌑', rarity:'SSR', limited:false, stars:3, lv:41, maxHp:2777, atk:190, rate:.8, range:130, color:'#a78bfa', hair:'#111827', skin:'#e8b48c', cloth:'#334155', weapon:'dagger', skillId:'tebasan-bayang', assetNormal:'./assets/characters/seno-bayang.png', assetAwaken:'./assets/characters/awaken/seno-bayang-awaken.png', asset:'./assets/characters/seno-bayang.png' },
  { id:'bimo-rimba', name:'BIMO RIMBA', role:'tank', subRole:'healer', element:'🌿', rarity:'SR', limited:false, stars:3, lv:41, maxHp:2100, atk:220, rate:1.0, range:145, color:'#4ade80', hair:'#166534', skin:'#c98d64', cloth:'#14532d', weapon:'fist', skillId:'pukulan-rimba', assetNormal:'./assets/characters/bimo-rimba.png', assetAwaken:'./assets/characters/awaken/bimo-rimba-awaken.png', asset:'./assets/characters/bimo-rimba.png' }
];

export const ENEMIES = [
  { id:'roh-merah', name:'Roh Merah', hp:950, atk:72, color:'#ef4444', hair:'#f8fafc', cloth:'#450a0a', scale:1, sprite:4, asset:'./assets/enemies/roh-merah.png' },
  { id:'pemburu-sakura', name:'Pemburu Sakura', hp:820, atk:88, color:'#f472b6', hair:'#f9a8d4', cloth:'#500724', scale:.95, sprite:5, asset:'./assets/enemies/pemburu-sakura.png' },
  { id:'penjaga-ungu', name:'Penjaga Ungu', hp:1250, atk:64, color:'#a855f7', hair:'#581c87', cloth:'#2e1065', scale:1.05, sprite:6, asset:'./assets/enemies/penjaga-ungu.png' },
  { id:'kucing-bayang', name:'Kucing Bayang', hp:700, atk:58, color:'#38bdf8', hair:'#e0f2fe', cloth:'#0c4a6e', scale:.72, cat:true, sprite:7, asset:'./assets/enemies/kucing-bayang.png' }
];

export const BOSS = {
  id:'raja-bayang', name:'RAJA BAYANG', atk:150, rate:1.25,
  color:'#dc2626', hair:'#f8fafc', cloth:'#111827', skin:'#d6c2b2',
  scale:1.55, asset:'./assets/boss/raja-bayang.png'
};
