# Tugas Teknis Frontend Allo Bank

Dalam tugas ini, Anda ditugaskan untuk membuat sebuah situs web yang menampilkan data roket. Situs web ini hanya memiliki dua halaman (layar): layar daftar roket (*rocket list screen*) dan layar detail roket (*rocket detail screen*). Berikut adalah persyaratannya:

### Persyaratan Fungsional
- Sebagai pengguna, saya ingin melihat daftar roket pada layar daftar roket (menampilkan gambar roket, nama roket, dan deskripsi roket)
- Sebagai pengguna, saya ingin dapat memfilter roket pada layar daftar roket
- Sebagai pengguna, saya ingin dapat menambahkan roket baru pada layar daftar roket (API bersifat *read-only*, sehingga roket baru cukup muncul di aplikasi yang sedang berjalan)
- Sebagai pengguna, saya ingin dapat melihat detail roket dengan mengklik sebuah roket di layar daftar roket (menampilkan gambar roket, nama roket, deskripsi roket, biaya per peluncuran, negara, dan penerbangan perdana)
- Sebagai pengguna, saya ingin kedua layar tetap tampil dengan benar meskipun sebagian data roket ada yang kosong/tidak tersedia

### API

Gunakan Launch Library 2 API dari The Space Devs untuk mengambil data roket.
Dokumentasi: https://thespacedevs.com/llapi

Daftar roket (mengembalikan seluruh 13 roket SpaceX dalam satu kali request):

    GET https://lldev.thespacedevs.com/2.2.0/config/launcher/?manufacturer__name=SpaceX&mode=detailed&limit=20

Detail satu roket:

    GET https://lldev.thespacedevs.com/2.2.0/config/launcher/:id/

Parameter `mode=detailed` wajib digunakan — tanpanya, respons API tidak akan menyertakan `description` maupun field detail lainnya. Parameter `limit=20` juga wajib digunakan — ukuran halaman (*page size*) bawaan adalah 10, sehingga tanpanya Anda hanya akan mendapat 10 roket beserta link halaman `next` alih-alih seluruh 13 roket.

**Versi API:** Gunakan versi `2.2.0` sebagaimana ditunjukkan di atas. Situs dokumentasi resmi kini menampilkan versi `2.3.0`, tetapi `2.2.0` masih aktif tanpa jadwal penghentian (*end-of-life*), dan nama-nama field pada tabel di bawah ini mengikuti skema `2.2.0`. Jangan lakukan migrasi ke `2.3.0`: versi `2.3.0` mengganti nama endpoint menjadi `/2.3.0/launcher_configurations/` dan memindahkan beberapa field tersebut (`image_url` menjadi `image.image_url`, `manufacturer.country_code` menjadi array `manufacturer.country`). Kedua versi mengembalikan 13 roket yang sama.

| Kebutuhan Data        | Nama Field API                |
| --------------------- | ----------------------------- |
| Gambar roket          | `image_url`                   |
| Nama roket            | `full_name`                   |
| Deskripsi             | `description`                 |
| Biaya per peluncuran  | `launch_cost`                 |
| Negara                | `manufacturer.country_code`   |
| Penerbangan perdana   | `maiden_flight`               |

**Batas request (*Rate limit*):** API hanya mengizinkan 15 request/jam untuk pengguna anonim. Gunakan host `lldev.thespacedevs.com` seperti contoh di atas selama masa pengembangan (*development*) — host ini menyediakan data yang sama dengan batas limit yang jauh lebih longgar. Host produksi (`ll.thespacedevs.com`) akan membatasi/men-throttle request Anda dengan cepat.

Perhatikan bahwa beberapa roket memiliki nilai kosong (*missing/null*) untuk field `launch_cost`, `maiden_flight`, dan `image_url`.

### Persyaratan Non-Fungsional
- Gunakan Launch Library 2 API (lihat bagian API di atas) untuk mengambil data roket
- Terapkan *routing* (router)
- Terapkan manajemen *state* (*state management*)
- Terapkan siklus hidup komponen (*lifecycles*)
- Membangun aplikasi berbasis komponen (*component-based*) akan menjadi nilai tambah
- Status UI (*Loading*, *Fail/Retry*, dan *Success*)
  - Tampilkan indikator *loading* saat menunggu respons dari API
  - Jika terjadi error, pengguna dapat mencoba ulang dengan menekan tombol *retry*
  - Tampilkan hasil data saat respons berhasil diterima dari API

### Karakteristik Nilai Tambah (*Nice to Have*)
- Desain responsif (*responsive design*)
- Anda tidak perlu mengkhawatirkan desain visual yang terlalu detail; kami tidak menilai kemampuan artistik Anda (untuk saat ini) — fokuskan usaha Anda pada pembuatan kode sumber yang mudah dibaca (*readable*), bersih (*clean*), dan mudah dirawat (*maintainable*).

### Pengumpulan (*Submission*)

1. **Fork** repository ini.
2. Implementasikan solusi Anda pada *feature branch* khusus (misalnya `feat/allo-spacex`).
3. Setelah selesai, kirimkan solusi Anda melalui **Pull Request (PR)** kembali ke repository utama.
4. Lengkapi formulir berikut untuk mengumpulkan tes teknis Anda: [Klik di Sini](https://forms.gle/YAbAQxPuJAdDYmRW7)

Semoga sukses dengan tugas Anda! Jangan ragu untuk menghubungi kami apabila Anda memiliki pertanyaan mengenai proses pengerjaan tugas ini.

