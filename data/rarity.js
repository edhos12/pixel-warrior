// Sistem bintang dan rarity Pixel Warrior.
export const RARITY_TIERS = {
  1: { stars:1, id:'common',   name:'Common',   color:'#cbd5e1' },
  2: { stars:2, id:'uncommon', name:'Uncommon', color:'#4ade80' },
  3: { stars:3, id:'rare',     name:'Rare',     color:'#38bdf8' },
  4: { stars:4, id:'epic',     name:'Epic',     color:'#c084fc' },
  5: { stars:5, id:'legend',   name:'Legend',   color:'#fbbf24' },
  6: { stars:6, id:'mythic',   name:'Mythic',   color:'#f43f5e' },
  7: { stars:7, id:'divine',   name:'Divine',   color:'#fef08a' }
};

export function rarityOf(stars) {
  return RARITY_TIERS[Math.max(1, Math.min(7, stars || 1))];
}
