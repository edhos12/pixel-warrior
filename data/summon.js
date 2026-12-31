// Konfigurasi banner summon dan pity karakter limited.
// Saat karakter limited dibuat, isi featuredHeroId dengan id dari data/characters.js.
export const SUMMON_BANNER = {
  id:'banner-awal',
  name:'Banner Awal Pixel Warrior',
  cost:100,
  featuredHeroId:null,
  hardPity:80,
  softPityStart:65,
  featuredRate:.006,
  rates:{ SSR:.03, SR:.17, R:.80 }
};
