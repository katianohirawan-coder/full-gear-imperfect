# Rencana Pemurnian Kalkulator 3.1-no-gear & Pemilih Karakter Bebas

Menjaga rumus asli **3.1-no-gear** agar terkunci dalam modul perhitungan terpisah yang tidak tersentuh oleh sistem Gear, memperbaiki penyebab perbedaan hasil saat karakter dilepas seluruh gear-nya dibanding kondisi in-game, serta menghapus seluruh tombol dan preset test case agar pengguna dapat langsung memilih karakter secara bebas dengan Arcana dan Gear kosong sejak awal.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Seluruh keputusan utama berikut telah dikonfirmasi melalui klarifikasi pengguna dan menjadi acuan langsung implementasi:

- **Acuan Ketepatan Tanpa Gear**: Ketika seluruh 6 slot Gear dinonaktifkan, hasil Combat Power dan stat harus cocok dengan kondisi **in-game** untuk karakter apa pun yang dipilih pengguna.
- **Kondisi Awal Bebas Test Case**: Seluruh tombol dan preset test case (seperti tombol *Test Case Florence* dan *5 Arcana Test*) dihapus; halaman awal langsung memberi keleluasaan memilih karakter secara bebas dengan **Arcana kosong** dan **6 slot Gear kosong**.
- **Isolasi Rumus 3.1-no-gear**: Logika perhitungan karakter dasar (Base Potential, Rarity, Player Rank, dan Arcana) dikunci dalam modul perhitungan terpisah milik **3.1-no-gear** yang berdiri sendiri, sehingga sistem Gear hanya menerima baseline bersih tersebut dan menambahkan kontribusi Gear di atasnya.

---

## 1. Overview & Core Concept

- **Masalah yang Ditemukan**:
  1. **Pencocokan Arcana Berbasis Awalan Nama**: Pencocokan grup Arcana sebelumnya masih memakai pencocokan awalan nama (*prefix matching*) selain daftar ID karakter. Akibatnya, karakter varian (seperti varian musiman atau varian elemen lain, serta nama mirip seperti *Eirene* terhadap *Eir*) ikut menerima bonus Arcana dari karakter dasarnya saat tanpa gear—sehingga Combat Power melenceng dari game.
  2. **State Awal Masih Membawa Konfigurasi Test Case**: Aplikasi sebelumnya langsung memuat preset Florence Lv 333 dengan 5 Arcana aktif dan 6 slot Gear terpasang, serta menyediakan tombol *Test Case* di header sandbox. Saat pengguna mengganti karakter atau melepas gear, sisa Arcana/Rank dari preset test masih menempel.
  3. **Penggabungan Pipeline No-Gear & Gear**: Kalkulasi tanpa gear dan dengan gear sebelumnya dijalankan di satu fungsi terpadu yang sama, sehingga rentan menimbulkan keraguan apakah perubahan rumus Gear ikut menggeser hasil baseline 3.1-no-gear.
- **Nilai Utama**:
  - **Jaminan Kemurnian 3.1-no-gear**: Baseline tanpa gear dihitung oleh modul terpisah yang identik dan terkunci terhadap rumus 3.1-no-gear. Ketika semua slot Gear nonaktif (dan Party Bonus `none`), output akhir dijamin 100% identik byte-per-byte dengan baseline no-gear.
  - **Kontrol Penuh Sejak Detik Pertama**: Pengguna memilih sendiri karakter, rarity, level, rank, dan Arcana akunnya secara bersih tanpa preset tersembunyi yang menimpa input.

---

## 2. User Experience & Visual Design

- **Alur Pengguna (Clean Zero-State → Full Build)**:
  1. Saat membuka tab Sandbox, baris paling atas menampilkan **Pemilih Karakter & Status Dasar** yang langsung siap dipilih dari seluruh daftar karakter (pencarian nama/job + filter elemen), dengan **Arcana aktif = 0** dan **6 slot Gear dalam keadaan nonaktif/kosong**.
  2. Pengguna mengatur Karakter, Rarity, Level (`.0`–`.9`), Player Rank, dan mencentang Arcana sesuai akun aslinya. Angka pada panel **Baseline 3.1-no-gear (Tanpa Gear)** langsung mencerminkan stat dan Combat Power murni in-game tanpa pengaruh Gear maupun Party Bonus.
  3. Setelah baseline cocok dengan layar stat karakter di game, pengguna dapat mengaktifkan slot Gear satu per satu (atau menerapkan preset Gear opsional tanpa mengubah karakter/Arcana/Rank) dan melihat selisih **+Delta Gear** secara real-time.
- **Identitas Visual & Struktur Halaman**:
  - **Aesthetic & Color Discipline (60-30-10)**: Kanvas netral `bg-slate-50` (60%), panel kerja datar `bg-white` dengan hairline border `border-slate-200` (30%), dan aksen `sky-600`/`amber-700` hanya pada tab aktif, aksi primer, dan sorotan kontribusi Gear (10%).
  - **Top Bar Contract (3 Zona)**: Header satu baris tetap rapi berisi wordmark di kiri, tautan navigasi satu baris di tengah, dan tombol aksi primer di kanan—tanpa tombol test case tambahan atau status pill dekoratif.
  - **Typographic & Tabular Discipline**: Seluruh metrik stat, basis points, kontribusi CP, dan biaya enhancement menggunakan `font-mono tabular-nums` agar sejajar secara vertikal, tanpa pil statis atau garis aksen kiri tebal (`border-l-4`).
  - **Single-Line Controls**: Seluruh tombol aksi (*Reset Gear Kosong*, *Aktifkan Semua LR*, *Reset Arcana*, *Samakan Gear Lv*) memakai label satu baris (`whitespace-nowrap shrink-0`).

---

## 3. Key Product Decisions & Trade-Offs

- **Keputusan 1: Memisahkan & Mengunci Modul Perhitungan `3.1-no-gear`**
  - *Pendekatan Terpilih*: Mengekstrak logika Base Parameter, Player Rank, Arcana, dan konversi stat/CP tanpa gear ke modul terpisah yang murni (read-only contract terhadap rumus 3.1-no-gear). Layer Gear hanya membaca hasil agregat Gear dan memproses lapisan akhir secara terpisah, serta memiliki jalur pintas (*identity bypass*) saat semua slot Gear nonaktif.
  - *Alasan*: Memastikan perbaikan atau eksperimen pada sistem Gear (Holy/Dark Augment, Refinement, Set Bonus, Exclusive Weapon, Party Bonus) tidak pernah dapat mengubah rumus 3.1-no-gear yang sudah valid.
  - *Alternatif yang Ditolak*: Tetap menyatukan keduanya dalam satu pass fungsi dengan flag boolean `includeGear`, karena rentan regresi tak disengaja pada pembulatan atau default nilai karakter.

- **Keputusan 2: Pencocokan Arcana Ketat Berbasis ID Karakter**
  - *Pendekatan Terpilih*: Menghapus pencocokan awalan nama (*prefix fallback*) dan hanya menggunakan kecocokan `characterIds` (serta kecocokan nama persis hanya jika memang identik 100%).
  - *Alasan*: Menghilangkan bug tersembunyi pada puluhan karakter varian dan karakter dengan awalan nama sama (*Eir* vs *Eirene*, *Florence* vs *Florence Twilight's Vow*, *Cordie* vs varian musiman) agar bonus Arcana tanpa gear sama persis dengan di game.
  - *Alternatif yang Ditolak*: Mempertahankan pencocokan longgar berbasis awalan nama.

- **Keputusan 3: Kondisi Awal Bersih Tanpa Test Case**
  - *Pendekatan Terpilih*: Menghapus tombol *Test Case Florence* di header Sandbox maupun tombol *5 Arcana Test Florence* di tab Arcana; mengatur kondisi awal aplikasi ke karakter standar dengan **Level 1**, **Player Rank 1**, **Arcana kosong (`{}`)**, **Party Bonus nonaktif (`none`)**, dan **6 slot Gear nonaktif**.
  - *Alasan*: Menghindari bias angka dari preset tersembunyi saat pengguna menguji karakternya sendiri dari kondisi telanjang (*no gear*).
  - *Alternatif yang Ditolak*: Menyembunyikan preset test di menu dropdown, yang tetap tidak dibutuhkan oleh pengguna.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Diagram Arsitektur & Aliran Perhitungan Terpisah**:

```
┌──────────────────────────────────────────────────────────────────────┐
│                       Konfigurasi Pengguna                           │
│   Karakter Bebas · Rarity · Lv · Rank · Arcana (0 awal) · Manual     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
            ┌───────────────────┴───────────────────┐
            ▼                                       ▼
┌───────────────────────────┐         ┌────────────────────────────────┐
│   Modul Terkunci          │         │   Layer Kalkulator Gear        │
│   3.1-no-gear Engine      │         │   (6 Slot, Augment, Rune,      │
│   (Pure Base + Rank +     │         │    Refinement, Set, Exclusive) │
│    Arcana Exact-ID)       │         └───────────────┬────────────────┘
└─────────────┬─────────────┘                         │
              │  (Jika 0 Gear aktif: bypass langsung) │
              └───────────────────┬───────────────────┘
                                  ▼
              ┌───────────────────────────────────────┐
              │   Agregasi Akhir & Audit 20 Baris CP  │
              │   Tanpa Gear (Locked) vs +Gear Delta  │
              └───────────────────────────────────────┘
```

- **Model Data & State**:
  - **State Awal Bersih**: `arcanaSelections = {}`, `partyElementBonus = 'none'`, `baseOverride.enabled = false`, `manualModifiers = empty`, dan seluruh 6 `gearSlots` berstatus `enabled: false`.
  - **Kunci Modul No-Gear**: Modul murni 3.1-no-gear menyediakan fungsi terisolasi untuk menghitung `rawLevelBase`, `scaledTotal`, alokasi `STR/DEX/MAG/STA`, bonus `PlayerRank`, bonus `Arcana` (hanya `characterIds`), dan `Combat Power` 4 mode pembulatan + 2 rasio DEF (`7/3` atau `2.33`).
  - **Sinkronisasi Karakter**: Saat pengguna mengganti karakter di pemilih karakter, `rarity` otomatis disinkronkan ke daftar rarity valid karakter tersebut (`N`/`R`/`SR` base rarity), dan `baseOverride.baseSpeed` ikut diperbarui ke `baseSpeed` karakter baru bila override tidak sedang aktif.
- **Pemetaan Komponen Interaktif**:
  - **Pemilih Karakter Bebas (Bagian Paling Atas Sandbox)**: Pencarian instan, filter elemen, dropdown seluruh karakter, pemilih Rarity, input Level + Sub-Level, dan input Player Rank.
  - **Manajer Arcana**: Hanya menyediakan tombol *Aktifkan Semua LR* dan *Reset Arcana* tanpa tombol preset test karakter mana pun, dengan indikator *All Allies* vs *Match Grup* yang kini dihitung ketat per ID karakter.
  - **Toolbar Gear**: Tetap menyediakan opsi menerapkan preset Gear contoh (hanya mengganti `gearSlots`, tanpa menyentuh karakter, rank, atau Arcana) serta tombol *Reset Kosong (Tanpa Gear)* untuk langsung menonaktifkan semua 6 slot dan mengembalikan hasil persis ke modul 3.1-no-gear.
