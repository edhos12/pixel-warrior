// Daftar role karakter. Role baru cukup ditambah di file ini.
export const ROLES = {
  healer:   { id:'healer',   name:'Healer',   icon:'✚', description:'Memulihkan HP dan memberi buff ke tim.' },
  tank:     { id:'tank',     name:'Tank',     icon:'🛡', description:'HP dan pertahanan tinggi, menahan serangan musuh.' },
  archer:   { id:'archer',   name:'Archer',   icon:'🏹', description:'Serangan jarak jauh yang cepat dan kritis.' },
  mage:     { id:'mage',     name:'Mage',     icon:'🔮', description:'Skill area dan efek elemen jarak jauh.' },
  warrior:  { id:'warrior',  name:'Warrior',  icon:'⚔', description:'Petarung seimbang dengan damage besar.' },
  assassin: { id:'assassin', name:'Assassin', icon:'🗡', description:'Damage besar ke target penting.' }
};
