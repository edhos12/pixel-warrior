// Sistem summon + pity. Pity naik setiap summon dan reset bila karakter limited didapat.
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

  return {
    heroIndex: Math.floor(Math.random() * heroes.length),
    pity: nextPity,
    guaranteed: false
  };
}
