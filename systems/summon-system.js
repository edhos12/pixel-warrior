// Sistem summon berdasarkan bintang/rarity + pity karakter limited.
// 1 Common, 2 Uncommon, 3 Rare, 4 Epic, 5 Legend, 6 Mythic, 7 Divine.
export function performSummon({ heroes, banner, pity }) {
  const nextPity = pity + 1;
  const featuredIndex = banner.featuredHeroId
    ? heroes.findIndex(hero => hero.id === banner.featuredHeroId)
    : -1;

  if (featuredIndex >= 0 && nextPity >= banner.hardPity) {
    return { heroIndex: featuredIndex, pity: 0, guaranteed: true };
  }

  if (featuredIndex >= 0) {
    const softBonus = nextPity >= banner.softPityStart
      ? (nextPity - banner.softPityStart + 1) * .006
      : 0;
    if (Math.random() < banner.featuredRate + softBonus) {
      return { heroIndex: featuredIndex, pity: 0, guaranteed: false };
    }
  }

  let roll = Math.random();
  let chosenStars = 1;
  for (let stars = 1; stars <= 7; stars++) {
    roll -= banner.rates[stars] || 0;
    if (roll <= 0) { chosenStars = stars; break; }
    chosenStars = stars;
  }

  let pool = heroes.map((hero,index)=>({hero,index})).filter(x=>x.hero.stars===chosenStars);
  while (!pool.length && chosenStars > 1) {
    chosenStars--;
    pool = heroes.map((hero,index)=>({hero,index})).filter(x=>x.hero.stars===chosenStars);
  }
  if (!pool.length) pool = heroes.map((hero,index)=>({hero,index}));
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return { heroIndex: picked.index, pity: nextPity, guaranteed: false };
}
