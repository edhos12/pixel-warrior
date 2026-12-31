# Pixel Warrior

Game hero pixel untuk browser dan HP. Tampilan vertikal maupun horizontal memenuhi layar.

## Struktur file

- `index.html` — kerangka halaman saja.
- `css/style.css` — tampilan, UI, dan responsif HP vertikal/horizontal.
- `js/main.js` — mesin battle, animasi, dan penghubung antarmuka.
- `js/save.js` — penyimpanan progres dan pity di browser.
- `data/characters.js` — hero, musuh, boss, rarity, status limited, role, serta asset normal/awaken.
- `data/roles.js` — daftar role: Healer, Tank, Archer, Mage, Warrior, Assassin.
- `data/skills.js` — nama, efek, damage, target, dan heal skill.
- `data/items.js` — item, armor, senjata, dan material.
- `data/events.js` — event dan hadiah event.
- `data/story.js` — chapter dan ringkasan story.
- `data/raids.js` — raid, boss raid, dan hadiah raid.
- `data/summon.js` — banner, biaya, rate, soft pity, dan hard pity.
- `systems/summon-system.js` — logika summon dan jaminan pity karakter limited.
- `assets/characters/` — gambar hero tampilan normal.
- `assets/characters/awaken/` — gambar hero tampilan awaken.
- `assets/enemies/` — gambar musuh.
- `assets/boss/` — gambar boss.
- `assets/items/` — gambar item berikutnya.

## Cara update

Ubah file sesuai bagiannya. Misalnya karakter limited baru ditambah di
`data/characters.js`, gambarnya dimasukkan ke `assets/characters/`, lalu
`featuredHeroId` di `data/summon.js` diisi id karakter tersebut.

Setiap hero mempunyai dua tampilan dari karakter yang sama: normal dan awaken. Tombol lihat normal/awaken ada di menu Heroes.
