---
name: Mokultur
description: Identitas editorial Mokultur untuk berita budaya pop dan bacaan personal.
colors:
  primary: "var(--site-primary)"
  primary-contrast: "var(--site-primary-contrast)"
  dark: "var(--site-dark)"
  accent-glow: "var(--site-accent-glow)"
  badge-text: "var(--site-badge-text)"
  navbar-bg: "var(--navbar-bg)"
  navbar-text: "var(--navbar-text)"
  white: "#ffffff"
  surface: "#fafafa"
  text: "#1a1a1a"
  text-secondary: "#6b7280"
  reader-secondary: "#555555"
  border: "#e5e5e5"
typography:
  headline:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3rem)"
    fontWeight: 800
    letterSpacing: "-0.03em"
  page-title:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.25rem)"
    fontWeight: 800
    letterSpacing: "-0.025em"
  section-title:
    fontSize: "1.1rem"
    fontWeight: 800
    letterSpacing: "-0.02em"
  reader-title:
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  article-body:
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontSize: "0.75rem"
    fontWeight: 700
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  panel: "18px"
  hero: "28px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1rem"
  button-surface:
    backgroundColor: "{colors.white}"
    textColor: "{colors.dark}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1rem"
  button-dark:
    backgroundColor: "{colors.dark}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1rem"
  button-ghost:
    backgroundColor: "rgba(255, 255, 255, 0.08)"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1rem"
  badge-category:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.badge-text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.3rem 0.6rem"
  interest-option:
    textColor: "#111111"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  article-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.lg}"
  page-header:
    textColor: "{colors.text}"
    typography: "{typography.page-title}"
  chip:
    backgroundColor: "{colors.white}"
    textColor: "#374151"
    rounded: "{rounded.pill}"
    padding: "0 0.9rem"
  chip-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    rounded: "{rounded.pill}"
    padding: "0 0.9rem"
  dark-hero:
    backgroundColor: "{colors.dark}"
    textColor: "{colors.white}"
    typography: "{typography.headline}"
    rounded: "{rounded.hero}"
    padding: "2rem"
---

# Design System: Mokultur

## Overview

**Creative North Star: "Editorial Mokultur"**

Dokumen ini mencatat identitas situs yang sudah dibangun: halaman putih, judul tebal, foto artikel, dan aksen dari dashboard. Nama di atas merupakan deskripsi incumbent, bukan arah merek baru. Bahasa antarmuka pembaca adalah Indonesia; konten dan judul menjadi pusat perhatian.

Sistem menggunakan SvelteKit, Bootstrap 5.3, Inter yang di-host sendiri, dan ikon Bootstrap. Semua halaman memakai kerangka yang sama: breadcrumb, judul, isi, lalu sidebar bila ada. Varian navbar, kartu artikel, dan detail artikel tetap mengikuti pengaturan situs; satu varian bukan aturan untuk seluruh situs.

**Key Characteristics:**

- Judul tebal dan foto konten sebagai penanda hierarki.
- Latar baca putih dengan judul halaman terang; hero gelap hanya untuk halaman yang hero-nya memang isinya.
- Tombol pill, badge kategori bersudut kecil, dan garis aksen pada judul bagian.
- Komposisi responsif dengan aksi yang dapat membungkus di ponsel.

Sumber: `src/styles/_variables.scss`, `src/styles/custom.scss`, `src/styles/_page.scss`, `src/styles/_reader.scss`, `src/routes/+layout.svelte`, `src/components/ui/` (PageHeader, Breadcrumbs, SectionHead), `src/components/sidebar/SideCard.svelte`, dan `src/components/articles/ArticleCard.svelte`. Cakupan spesifikasi ini adalah fondasi publik serta komponen pembaca; tema Seputar Otaku (`docs/DESIGN-SEPUTAROTAKU.md`) punya aturannya sendiri. Halaman kampanye boleh punya tampilan sendiri selama acaranya berjalan; setelah selesai, halamannya menjadi arsip dengan kerangka biasa (contoh: `/comifuro23`).

## Colors

Warna merek adalah pengaturan hidup; warna netral memberi struktur dan menjaga keterbacaan.

### Primary

- **Aksen situs** (`primary`): tombol utama, badge kategori, garis judul bagian, dan pilihan minat aktif.
- **Kontras aksen** (`primary-contrast`): teks aksi dan minat di atas aksen. Badge incumbent memakai `badge-text`; badge daftar pembaca memakai `primary-contrast`.
- **Cahaya aksen** (`accent-glow`): lapisan radial pada hero gelap.

### Neutral

- **Jangkar gelap** (`dark`): teks aksi, tautan pembaca, dan dasar hero gelap.
- **Putih dan permukaan lembut** (`white`, `surface`): halaman baca dan bidang penampung konten.
- **Teks dan teks pendukung** (`text`, `text-secondary`, `reader-secondary`): isi, metadata, dan penjelasan.
- **Garis pemisah** (`border`): bidang dan struktur kartu; baris pembaca memiliki pemisah lokal yang lebih tegas.
- **Warna navbar** (`navbar-bg`, `navbar-text`): mengikuti pengaturan navbar secara terpisah.

**The Readable Accent Rule.** Aksen situs bisa sangat terang (kuning), jadi jangan dipakai sebagai warna teks, ikon, atau garis fokus di atas putih. Di atas aksen pakai `--site-primary-contrast`; di atas putih pakai `--site-dark` dan biarkan aksen menjadi latar atau garis bawah. Teks minimal 4.5:1, teks besar dan tanda antarmuka 3:1.

**The Live Palette Rule.** Ambil warna merek dari custom property yang diisi `src/routes/+layout.svelte`; jangan menjadikan warna dashboard saat ini sebagai konstanta baru. `--site-secondary` saat ini adalah alias primary, bukan aksen kedua.

Frontmatter sengaja menyimpan referensi CSS `var(...)`. Nilainya membutuhkan root situs; fallback historis SCSS dan layout berbeda, sehingga keduanya tidak ditafsirkan sebagai satu palet merek tetap. Ramp di sidecar hanya bahan preview, bukan token produksi.

## Typography

**Display Font:** Inter untuk judul halaman dan judul bagian.
**Body Font:** Inter dengan fallback sistem pada frontmatter.

**Character:** Sans serif rapat dan tebal untuk judul, dengan isi yang lebih longgar. Font Nunito dan Space Grotesk tersedia tetapi tidak menjadi fondasi pembaca; varian detail editorial incumbent menggunakan Georgia secara lokal.

### Hierarchy

- **Page title:** `h1` di `PageHeader`, untuk halaman daftar, direktori, dan utilitas.
- **Headline:** `h1` di dalam hero gelap.
- **Section title:** judul bagian beranda dengan garis aksen di sisi kiri.
- **Reader title:** judul daftar; turun ke (1.0625rem) pada ponsel. Kartu vertikal memakai judul (1rem), bobot (700). Judul kartu di dalam daftar adalah `h3`.
- **Body:** antarmuka umum; uraian dan aksi pembaca umumnya (0.875rem).
- **Article body:** isi artikel dengan lebar maksimum (70ch), bobot dan leading dari frontmatter.
- **Label:** kategori; metadata pembaca menggunakan (0.75rem), sedangkan alasan rekomendasi menggunakan (0.8125rem). Tidak ada teks di bawah (0.75rem), termasuk di ponsel.

**The Three Weights Rule.** Teks tebal memakai 600, 700, atau 800. Bobot di antaranya (650, 750, 850) dan 900 tidak dipakai, dan `letter-spacing` tidak lebih rapat dari (-0.04em).

**The Title First Rule.** Judul membawa hierarki konten. Metadata dan alasan rekomendasi tetap lebih kecil serta memakai warna pendukung.

Sumber: `_variables.scss`, `.bodyArticle` di `custom.scss`, `PageHeader.svelte`, `SectionHead.svelte`, serta `_reader.scss`.

## Layout

Kerangka halaman ada di `src/styles/_page.scss`:

| Bagian | Dipakai untuk |
|---|---|
| `.page-shell` bersama `container-xl` | jarak atas dan bawah halaman, garis fokus tautan dan tombol |
| `PageHeader` | breadcrumb, `h1`, uraian; slot `meta` (jumlah), `tools` (cari, urut), isi (chip) |
| `.page-grid`, `.page-aside`, `.page-aside--sticky` | kolom isi + sidebar (280 sampai 340px), satu kolom di bawah (992px) |
| `.chip-row`, `.chip-row--wrap` | filter; satu baris yang bisa digeser, atau membungkus |
| `.seg` | dua atau tiga urutan dari daftar yang sama |
| `.find-box` | kolom cari dengan tombol di dalamnya |
| `.empty-state` | daftar kosong, atau gagal dimuat (tambahkan `role="alert"`) |
| `.page-pager` | pagination di tengah |

Tinggi navbar yang menempel tersedia sebagai `--site-header-h` (diukur oleh `Navbar.svelte`). Semua yang ikut menempel memakai `calc(var(--site-header-h) + 1rem)`; tautan lompat dan fokus keyboard sudah berhenti di bawah navbar lewat `scroll-padding-top`.

**The Light Header Rule.** Halaman daftar, direktori, dan utilitas memakai `PageHeader` terang: index artikel, kategori, tag, cari, penulis, event, anime, talent, kontak, halaman statis, newsletter. Hero gelap hanya untuk halaman yang hero-nya adalah isinya: beranda, artikel, detail anime, detail talent, curhatan, media partner, ratecard, dan Moku-san, dengan `Breadcrumbs` di atasnya.

Halaman publik pembaca memakai container Bootstrap `container-xl`, bukan ukuran `.container` kustom. Bootstrap memberi batas (1140px) dari breakpoint (1200px) dan (1320px) dari (1400px). Gutter situs (1.5rem) turun ke (1.25rem) pada lebar maksimum (768px). Ritme berulang memakai langkah spacing pada frontmatter; section umum mempunyai padding vertikal (1.5rem).

Judul halaman dan aksi memakai flex yang membungkus. Daftar pembaca satu kolom memakai thumbnail (160px), rasio (4:3), gap (24px), serta pemisah bawah. Pada lebar maksimum (575px), thumbnail menjadi (88px), gap (14px), padding baris (20px), dan deskripsi disembunyikan; judul tetap dapat membungkus.

Preview beranda menggunakan tiga kolom dengan gap (24px), lalu dua kolom dengan gap (16px) pada lebar maksimum (767px). Varian daftar memakai dua kolom dan menjadi satu pada lebar maksimum (575px). Kartu mengikuti `card_style`; jumlah kolom bukan kewajiban universal untuk bagian lain.

**The Wrap Before Squeeze Rule.** Aksi dan pilihan membungkus ke baris berikutnya; isi flex memakai lebar minimum nol agar judul tidak mendorong halaman keluar layar.

## Elevation & Depth

Situs menggabungkan latar putih, pemisah tipis, dan bayangan lembut. Hero gelap mendapat kedalaman dari gradien gelap, cahaya aksen, dan bayangan lebar. Kartu artikel dapat terangkat saat hover; daftar pembaca tetap datar. Tombol beranda dan bookmark meniadakan bayangan tombol umum. Nilai bayangan dan transisi yang dibangun tercatat di `.impeccable/design.json`.

Gerak aksi umum singkat (160ms), dengan perpindahan hover (−1px) dan penekanan skala (0.97); kartu umum memakai transisi (200ms). Reduced motion diatur per komponen, bukan global: setiap animasi yang berulang atau bergerak jauh harus punya aturan `prefers-reduced-motion` sendiri, dan yang berjalan sendiri (carousel) harus bisa dijeda.

## Shapes

Sudut mengikuti fungsi, dan hanya ada enam ukuran:

| Ukuran | Dipakai untuk |
|---|---|
| (6px) | badge |
| (8px) | thumbnail dan foto kecil |
| (12px) | kartu, kolom isian, foto di dalam artikel |
| (18px) | panel, dialog, sidebar, lembar bawah di ponsel |
| (28px) | hero gelap; (20px) pada lebar maksimum (575px) |
| (999px) | tombol, chip, urutan, pilihan minat |

Garis aksen SectionHead (4px) memberi identitas tanpa menambah blok dekorasi baru. Foto memakai `object-fit: cover`; daftar pembaca mempertahankan rasio (4:3).

## Components

### Buttons

Aksi pill memakai `theme-btn` dengan varian primary, surface, dark, dan ghost; warna serta padding dasar ada pada frontmatter. Hover mengangkat sedikit, active menekan. Fokus keyboard memakai garis dua warna: outline gelap (3px) dan cincin putih (2px), supaya terlihat di atas putih, aksen, maupun hitam. Tinggi tombol umum (42px) dan varian kecil (36px); di ponsel (maksimum 767px) semuanya (44px). `--icon` adalah tombol bulat untuk satu ikon, `--see-all` untuk "Lihat semua".

Bookmark memakai ikon bookmark Bootstrap dan `aria-pressed`; keadaan tersimpan memakai warna primary beserta primary-contrast. Kontrol sibuk dinonaktifkan dan mengganti label. Kesalahan tampil di dekat kontrolnya dan diumumkan (`role="alert"`), dalam bahasa Indonesia, dengan cara untuk mencoba lagi.

### Chips

Badge kategori memakai sudut kecil dan teks tebal. Pilihan minat memakai checkbox asli dalam label pill berukuran minimal (44px), border netral, serta primary dan primary-contrast saat dipilih. Pilihan belum tercentang tetap terang.

### Cards / Containers

Kartu artikel beranda menggunakan komponen ArticleCard incumbent dan varian dashboard. Bentuk vertikal mempunyai permukaan putih, foto, badge, judul, dan metadata. Daftar pembaca memakai baris terbuka dengan pemisah, bukan kartu tambahan. Panel minat memakai latar lokal (#f8f9fa), border netral, padding (24px) yang turun ke (16px) pada ponsel.

### Inputs / Fields

Checkbox minat (16px) memakai aksen gelap dan label yang besar. Situs juga memiliki bidang pencarian incumbent; teks input, textarea, dan select pada lebar maksimum (768px) minimal (16px) untuk menghindari zoom fokus iOS. Saat aktif, kolom isian memakai border `--site-dark` dan cincin aksen (3px, 60%); kontrol di atas hero gelap memakai outline putih. Setiap kolom punya label; pesan salah terhubung lewat `aria-describedby`.

### Dialogs

Dialog dan lembar bawah memakai `use:modal={tutup}` dari `src/lib/modal.ts`: fokus masuk ke dialog, Tab tidak keluar, Escape menutup, halaman di belakang tidak ikut bergulir, dan fokus kembali ke tombol pembukanya.

### Navigation

Navbar menggunakan logo, warna, item, dan varian dari dashboard. Tautan kategori incumbent memakai uppercase, bobot (700), ukuran (0.75rem), tracking (0.06em), dan garis bawah aksen untuk hover/active. Dashboard pembaca memakai satu baris tab terang di bawah sapaan; di ponsel ada bar bawah. Halaman aktif ditandai `aria-current="page"`. Navbar tersedia dalam varian times, compact, masthead, split, dan minimal; mobile memakai perilaku varian yang sudah ada.

### Section Heading

SectionHead mengikat bagian baru ke situs: garis kiri primary, judul tebal, subjudul netral, dan slot aksi yang membungkus. Preview pembaca menggunakannya bersama ArticleCard, tanpa identitas komponen baru.

### SEO

`src/components/common/Seo.svelte` menulis judul, uraian, canonical, robots, Open Graph, kartu X, `prev`/`next`, dan JSON-LD (termasuk breadcrumb dari `trail`). Setiap halaman publik memakainya, dan tidak menulis tag itu sendiri di `<svelte:head>`; halaman dashboard cukup menulis `<title>` karena layout-nya sudah noindex. Judul memakai pola `Nama halaman · Halaman 2 - Mokultur`. JSON-LD hanya lewat `jsonLdScript`, yang mengamankan isi dari pengguna.

## Do's and Don'ts

### Do:

- **Do** gunakan token dashboard dan logo situs sebagai sumber identitas.
- **Do** pertahankan bahasa Indonesia dan hierarki judul, foto, lalu metadata.
- **Do** mulai halaman baru dari Seo, PageHeader, dan `.page-shell`, lalu isi dengan SectionHead, SideCard, ArticleCard, dan theme-btn.
- **Do** pertahankan target sentuh minimal 44px di ponsel, fokus terlihat, dan aksi yang membungkus.
- **Do** bedakan "kosong" dari "gagal dimuat"; keduanya butuh kalimat dan jalan keluar yang berbeda.
- **Do** uji teks serta keadaan aktif di atas aksen dashboard dan latar hero gelap.

### Don't:

- **Don't** membekukan warna atau varian dashboard sebagai aturan universal.
- **Don't** menyamakan semua sudut; pakai skala sudut di atas sesuai fungsinya.
- **Don't** mengganti identitas incumbent ketika menambah fitur pembaca.
- **Don't** menulis ulang breadcrumb, chip, tab urutan, atau judul halaman di dalam satu halaman; tema Seputar Otaku mengenali nama kelasnya.
- **Don't** memperluas kicker dekoratif lama atau bayangan pencarian ber-offset keras menjadi pola baru; keduanya bukan bagian kanonis sistem ini.
