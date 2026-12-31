// Data skill. Nama, ikon, warna, jenis efek, damage, target, dan heal diatur di sini.
export const SKILLS = {
  'ledakan-bara': { name:'Ledakan Bara', icon:'🔥', kind:'fire', color:'#f97316', multiplier:3.2, targets:'all', description:'Hujan meteor dan ledakan api ke semua musuh.' },
  'gelombang-beku': { name:'Gelombang Beku', icon:'❄', kind:'ice', color:'#38bdf8', multiplier:1.8, targets:'all', effect:'slow', description:'Sinar dan duri es yang memperlambat musuh.' },
  'tebasan-bayang': { name:'Tebasan Bayang', icon:'🌑', kind:'dagger', color:'#a78bfa', multiplier:2.7, targets:3, description:'Bayangan ganda menebas tiga musuh terkuat.' },
  'pukulan-rimba': { name:'Pukulan Rimba', icon:'🌿', kind:'leaf', color:'#4ade80', multiplier:2.2, targets:1, healRatio:.22, description:'Tornado daun dan pemulihan untuk seluruh tim.' }
};
