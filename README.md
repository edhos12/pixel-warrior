# Pixel Warrior

Game hero pixel untuk browser dan HP dengan 30 karakter, masing-masing mempunyai tampilan normal dan awaken. Tampilan vertikal maupun horizontal memenuhi layar.

## Struktur file

- `index.html` — kerangka halaman saja.
- `css/style.css` — tampilan, UI, dan responsif HP vertikal/horizontal.
- `js/main.js` — mesin battle, animasi, dan penghubung antarmuka.
- `js/save.js` — penyimpanan progres dan pity di browser.
- `data/characters.js` — hero, musuh, boss, rarity, status limited, role, serta asset normal/awaken.
- `data/roles.js` — daftar role: Healer, Tank, Archer, Mage, Warrior, Assassin.
- `data/rarity.js` — rarity bintang: 1 Common, 2 Uncommon, 3 Rare, 4 Epic, 5 Legend, 6 Mythic, 7 Divine.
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

Menu Heroes menampilkan 30 karakter. Pilih Slot 1–4, lalu tekan Masuk Slot pada karakter untuk mengganti tim battle.

Duplikat dari summon menambah level dan progres bintang; bintang maksimum 7 Divine.

Tampilan memakai background kota penginapan fantasi original di `assets/backgrounds/japanese-town-night.webp` dan UI steampunk-fantasy Pixel Warrior.

Layar mendukung putaran vertikal dan horizontal; canvas dan UI menyesuaikan ukuran viewport saat orientasi berubah.
