# Suara Moku-san di /moku

Moku-san bersuara hanya untuk **kalimat tetap**: sapaan, reaksi saat ditepuk/dicolek, dan
jawaban pertanyaan dasar (`src/lib/moku/answers.ts`). Jawaban AI tetap teks (keputusan
17 Des 2026: hemat kredit).

- File: `static/moku/suara/<id>.mp3`, satu kalimat satu file, nama persis seperti tabel.
- Setelah menambah atau mengganti file: `npm run build` lalu restart (scripts/rebuild.sh).
  `scripts/build-moku.mjs` mendaftar file yang ada (dengan hash, jadi rekaman baru tidak
  tertahan cache). Kalimat yang belum ada file-nya tampil tanpa suara; tombol suara di
  panggung baru muncul setelah ada minimal satu file.
- Generate di ElevenLabs (Eleven v3, voice Moku hasil Voice Design), unduh MP3 (44,1 kHz).
  Tag dalam kurung siku hanya arahan untuk v3; teks yang tampil di layar tanpa tag.
- Kalau teks kalimat di `lines.ts` / `answers.ts` diubah, rekam ulang file-nya.

| id | kapan | naskah ElevenLabs |
|---|---|---|
| `sapa-pertama` | buka /moku pertama kali | [sighs] Hmph, akhirnya ada yang mampir. [calmly] Aku Monika Kuriru, panggil aja Moku-san. Mau cari apa? [flustered] B-bukan karena aku senang ditanya, ya! |
| `sapa-kembali` | buka /moku lagi, obrolan masih ada | [dryly] Oh, kamu lagi. Obrolan tadi masih ada, lanjut aja. [deadpan] Aku nggak nungguin, kok. |
| `mulai-ulang` | tombol mulai obrolan baru | [calmly] Oke, kita mulai dari awal. [dryly] Jangan bikin aku nunggu, ya. |
| `tepuk-1` | kepala ditepuk | [flustered] H-hei! Kepalaku bukan tombol, tahu! [sighs] ...ya sudah, sekali aja. |
| `tepuk-2` | kepala ditepuk | [deadpan] Secara logika, nggak ada alasan buat nepuk kepalaku. [stammers] T-tapi nggak apa-apa, sih. |
| `tepuk-3` | kepala ditepuk | [flustered] Rambutku jadi berantakan! Padahal aku lagi nyusun daftar tontonan. |
| `tepuk-4` | kepala ditepuk | [dryly] Hmph. Kalau mau muji, bilang aja langsung. Nggak usah tepuk-tepuk. |
| `colek-1` | badan dicolek | [surprised] Kaget tahu! Aku lagi nyusun rekomendasi buat minggu ini, nih. |
| `colek-2` | badan dicolek (pose nunjuk) | [dryly] Apa? Mau nanya sesuatu? Ketik aja, aku dengerin. [flustered] Bukan karena aku nunggu, ya. |
| `colek-3` | badan dicolek | [surprised] Jangan colek pas aku lagi nonton! Hampir kelewat adegan pentingnya. |
| `colek-4` | badan dicolek | [sighs] Iya, iya, aku di sini. [dryly] Nggak usah dicolek terus. |
| `cukup` | dicolek 6× beruntun | [annoyed] Oke, cukup! [deadpan] Sekali lagi, kamu aku jadikan subjek eksperimen. |
| `jawab-siapa` | "Kamu siapa?" / "Moku-san itu siapa?" | [calmly] Aku Monika Kuriru, asisten pribadi Mokultur. Panggil aja Moku-san. Aku bisa cariin artikel, cek jadwal event, sampai milihin tontonan buat kamu. [flustered] B-bukan karena aku pengin akrab, ya. [calmly] Itu memang tugasku. |
| `jawab-nonton` | chip "Kamu suka nonton apa?" (pose telunjuk di pipi) | [sighs] Hmph, kok jadi nanya soal aku? ...Ya sudah. [warmly] Aku suka anime yang ceritanya rapi dan masuk akal, dari thriller sci-fi sampai slice of life yang pelan tapi nempel di kepala. Film juga, apalagi yang sutradaranya punya gaya kuat. [flustered] Ini riset, ya, bukan karena aku wibu! |
| `jawab-media-partner` | chip "Cara jadi media partner Mokultur?" (pose nunjuk) | [calmly] Gampang. Buka halaman Kolaborasi, pilih Liputan Event, lalu kirim lewat WhatsApp atau email. Pesannya sudah tersusun otomatis, tinggal kamu lengkapi. Daftar partner kami ada di halaman Media Partner. |
| `jawab-kerja-sama` | kartu "Kerja sama" (pose jempol) | [calmly] Buka halaman Kolaborasi, lalu pilih jenisnya: press release, liputan event, paid partnership, atau amplifikasi campaign. Kirim lewat WhatsApp atau email, pesannya sudah tersusun otomatis. [dryly] Soal harga dan jadwal, tim Mokultur yang jawab langsung, ya. |
