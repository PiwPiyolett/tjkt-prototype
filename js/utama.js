// Prototype situs TJKT (versi 2): menu, header, slider, angka, animasi muncul, saring berita, galeri, portofolio, dan mitra, unggah karya, lightbox, tombol bagikan, mode tinjau.
(function () {
  var geraknyaDikurangi = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menu di layar sempit ---------- */
  var tombolMenu = document.querySelector('.menu-tombol');
  var nav = document.getElementById('nav-utama');
  if (tombolMenu && nav) {
    var ikonMenu = tombolMenu.querySelector('.material-symbols-rounded');
    var aturMenu = function (buka) {
      tombolMenu.setAttribute('aria-expanded', String(buka));
      tombolMenu.setAttribute('aria-label', buka ? 'Tutup menu' : 'Buka menu');
      ikonMenu.textContent = buka ? 'close' : 'menu';
      nav.toggleAttribute('data-buka', buka);
    };
    tombolMenu.addEventListener('click', function () {
      aturMenu(tombolMenu.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) aturMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && tombolMenu.getAttribute('aria-expanded') === 'true') {
        aturMenu(false);
        tombolMenu.focus();
      }
    });
  }

  /* ---------- Header mengecil saat di-scroll ---------- */
  var kepala = document.getElementById('kepala');
  var cekGulir = function () { kepala.classList.toggle('tergulir', window.scrollY > 40); };
  window.addEventListener('scroll', cekGulir, { passive: true });
  cekGulir();

  /* ---------- Hero slider ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll('.slide'));
    var titik = Array.prototype.slice.call(hero.querySelectorAll('.titik'));
    var JEDA_MS = 4000;   // jarak antar-pergantian slide otomatis
    var sekarang = 0;
    var timer = null;
    var sedangGeser = false;
    // Tanpa tombol jeda: slide tidak berganti sendiri kalau pengguna meminta gerak dikurangi,
    // dan berhenti selama pengguna keyboard berada di slider.
    var tanpaOtomatis = geraknyaDikurangi;

    var tandai = function () {
      slides.forEach(function (s, n) {
        var aktif = n === sekarang;
        s.toggleAttribute('inert', !aktif);
        s.setAttribute('aria-hidden', String(!aktif));
      });
      titik.forEach(function (t, n) {
        if (n === sekarang) t.setAttribute('aria-current', 'true');
        else t.removeAttribute('aria-current');
      });
    };

    // arah 1: slide baru masuk dari kanan dan slide lama keluar ke kiri. arah -1: sebaliknya.
    var geserKe = function (i, arah) {
      var ke = (i + slides.length) % slides.length;
      if (ke === sekarang || sedangGeser) return;
      var lama = slides[sekarang];
      var baru = slides[ke];
      sedangGeser = true;

      // Taruh slide baru di sisi masuk tanpa animasi, lalu geser keduanya bersamaan.
      baru.classList.add('tanpa-transisi');
      baru.style.transform = 'translateX(' + (arah * 100) + '%)';
      baru.classList.add('aktif');
      void baru.offsetWidth;
      baru.classList.remove('tanpa-transisi');
      baru.style.transform = 'translateX(0)';

      lama.classList.remove('aktif');
      lama.classList.add('keluar');
      lama.style.transform = 'translateX(' + (-arah * 100) + '%)';

      sekarang = ke;
      tandai();
      // Durasi dibaca dari CSS supaya cukup diubah di satu tempat (transition .slide).
      var durasi = parseFloat(getComputedStyle(lama).transitionDuration) * 1000 || 0;
      setTimeout(function () {
        lama.classList.remove('keluar');
        sedangGeser = false;
      }, durasi);
    };

    var maju = function () { geserKe(sekarang + 1, 1); };
    var berhenti = function () { clearInterval(timer); timer = null; };
    var jalan = function () {
      berhenti();
      if (!tanpaOtomatis) timer = setInterval(maju, JEDA_MS);
    };

    hero.querySelectorAll('[data-arah]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = Number(b.dataset.arah);
        geserKe(sekarang + d, d);
        jalan();
      });
    });
    titik.forEach(function (t, n) {
      t.addEventListener('click', function () { geserKe(n, n > sekarang ? 1 : -1); jalan(); });
    });

    // Berhenti saat pengguna keyboard masuk ke slider (bukan saat kursor lewat,
    // karena hero menutupi hampir seluruh layar pertama), dan saat tab tidak dilihat.
    hero.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) berhenti(); });
    hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) jalan(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) berhenti(); else jalan(); });

    // Geser dengan jari: usap ke kiri untuk slide berikutnya, ke kanan untuk sebelumnya.
    var awalX = null;
    hero.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') awalX = e.clientX; });
    hero.addEventListener('pointerup', function (e) {
      if (awalX === null) return;
      var selisih = e.clientX - awalX;
      awalX = null;
      if (Math.abs(selisih) > 50) {
        var d = selisih < 0 ? 1 : -1;
        geserKe(sekarang + d, d);
        jalan();
      }
    });

    tandai();
    jalan();
  }

  /* ---------- Angka statistik berhitung naik ---------- */
  var hitungNaik = function (el) {
    var target = Number(el.dataset.hitung);
    if (geraknyaDikurangi) { el.textContent = target; return; }
    var mulai = null;
    var durasi = 1400;
    var langkah = function (t) {
      if (mulai === null) mulai = t;
      var p = Math.min((t - mulai) / durasi, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(langkah);
    };
    requestAnimationFrame(langkah);
  };

  /* ---------- Elemen muncul saat di-scroll ---------- */
  var muncul = document.querySelectorAll('[data-muncul]');
  var angka = document.querySelectorAll('[data-hitung]');

  if ('IntersectionObserver' in window && !geraknyaDikurangi) {
    // Elemen bersaudara muncul bergantian sedikit demi sedikit.
    muncul.forEach(function (el) {
      var urutan = Array.prototype.indexOf.call(el.parentElement.children, el) % 4;
      el.style.setProperty('--tunda', (urutan * 0.09) + 's');
      el.addEventListener('transitionend', function hapusTunda(e) {
        if (e.propertyName === 'opacity') { el.style.removeProperty('--tunda'); el.removeEventListener('transitionend', hapusTunda); }
      });
    });

    var pengamat = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('terlihat');
        pengamat.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    muncul.forEach(function (el) { pengamat.observe(el); });

    var pengamatAngka = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        if (!e.isIntersecting) return;
        hitungNaik(e.target);
        pengamatAngka.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    // Angka asli tetap tampil sampai bagiannya terlihat; hitungan dari 0 baru dimulai saat itu.
    angka.forEach(function (el) { pengamatAngka.observe(el); });
  } else {
    muncul.forEach(function (el) { el.classList.add('terlihat'); });
  }

  /* ---------- Saring daftar: kategori dan pencarian (berita, galeri, portofolio, mitra) ----------
     Tanpa JavaScript, tombol kategori dan form cari tetap berupa tautan biasa (?kategori= dan ?q=)
     yang nanti disaring oleh Laravel. Dengan JavaScript, penyaringan langsung terjadi di halaman.
     data-kategori boleh berisi beberapa kata dipisah spasi: satu mitra bisa masuk PKL sekaligus rekrutmen. */
  document.querySelectorAll('[data-saring-daftar]').forEach(function (daftar) {
    var bagian = daftar.closest('section') || document;
    var butir = Array.prototype.slice.call(daftar.children).filter(function (el) { return el.hasAttribute('data-kategori'); });
    var tautanKategori = Array.prototype.slice.call(bagian.querySelectorAll('.saring a'));
    var formCari = bagian.querySelector('.cari');
    var kotakCari = formCari ? formCari.querySelector('input') : null;
    var pesanKosong = bagian.querySelector('[data-kosong]');
    var pengumumanJumlah = bagian.querySelector('[data-jumlah]');
    var satuan = daftar.dataset.saringDaftar || 'item';
    var awal = new URLSearchParams(location.search);
    var kategoriDari = function (a) { return new URL(a.href).searchParams.get('kategori') || ''; };
    var kategori = tautanKategori.map(kategoriDari).indexOf(awal.get('kategori')) !== -1 ? awal.get('kategori') : '';
    // Huruf besar-kecil dan tanda aksen diabaikan saat mencocokkan kata.
    var rapikan = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
    var kataCari = function () { return kotakCari ? rapikan(kotakCari.value) : ''; };

    var terapkan = function () {
      var kata = kataCari();
      var tampil = 0;
      daftar.dispatchEvent(new CustomEvent('saring:sebelum'));   // dipakai gerak.js untuk mencatat posisi lama
      butir.forEach(function (el) {
        var cocok = (!kategori || el.dataset.kategori.split(' ').indexOf(kategori) !== -1) && (!kata || rapikan(el.textContent).indexOf(kata) !== -1);
        el.hidden = !cocok;
        if (cocok) { tampil++; el.classList.add('terlihat'); }
      });
      tautanKategori.forEach(function (a) {
        if (kategoriDari(a) === kategori) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      daftar.toggleAttribute('data-tersaring', Boolean(kategori || kata));
      daftar.dispatchEvent(new CustomEvent('saring:sesudah'));
      if (pesanKosong) pesanKosong.hidden = tampil > 0;
      if (pengumumanJumlah) pengumumanJumlah.textContent = tampil ? tampil + ' ' + satuan + ' ditampilkan' : 'Belum ada ' + satuan + ' yang cocok';
    };

    // Alamat ikut berubah supaya hasil saringan bisa dibagikan atau dibuka ulang.
    var perbaruiAlamat = function () {
      var p = new URLSearchParams();
      if (kategori) p.set('kategori', kategori);
      if (kotakCari && kotakCari.value.trim()) p.set('q', kotakCari.value.trim());
      if (awal.has('tinjau')) p.set('tinjau', '');
      var q = p.toString().replace(/tinjau=(&|$)/, 'tinjau$1');
      history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
    };

    tautanKategori.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        kategori = kategoriDari(a);
        terapkan();
        perbaruiAlamat();
      });
    });
    if (kotakCari) {
      kotakCari.value = awal.get('q') || '';
      kotakCari.addEventListener('input', function () { terapkan(); perbaruiAlamat(); });
      formCari.addEventListener('submit', function (e) { e.preventDefault(); terapkan(); perbaruiAlamat(); });
    }
    if (kategori || kataCari()) terapkan();
  });

  /* ---------- Lightbox galeri ----------
     Setiap foto berupa tautan ke file gambarnya, jadi tanpa JavaScript foto tetap bisa dibuka.
     Dengan JavaScript, foto dibuka di <dialog> dan bisa digeser ke foto yang sedang tampil (ikut saringan kategori). */
  var lightbox = document.querySelector('[data-lightbox]');
  var galeriPenuh = document.querySelector('[data-galeri]');
  if (lightbox && galeriPenuh && typeof lightbox.showModal === 'function') {
    var fotoBesar = lightbox.querySelector('.lightbox__foto');
    var judulBesar = lightbox.querySelector('[data-lb-judul]');
    var katBesar = lightbox.querySelector('[data-lb-kat]');
    var urutanBesar = lightbox.querySelector('[data-lb-urutan]');
    var daftarFoto = [];
    var posisi = 0;
    var pemicu = null;

    var tampilkanFoto = function (i) {
      posisi = (i + daftarFoto.length) % daftarFoto.length;
      var a = daftarFoto[posisi];
      var judul = a.querySelector('.foto__ket').textContent.trim();
      fotoBesar.src = a.href;
      fotoBesar.alt = judul;
      judulBesar.textContent = judul;
      var kat = a.querySelector('.foto__kat');   // foto dokumentasi karya tidak punya label kategori
      katBesar.textContent = kat ? kat.textContent.trim() : '';
      urutanBesar.textContent = 'Foto ' + (posisi + 1) + ' dari ' + daftarFoto.length;
      // Muat foto sebelum dan sesudahnya lebih dulu supaya pergantian terasa instan.
      [posisi - 1, posisi + 1].forEach(function (n) {
        var tetangga = daftarFoto[(n + daftarFoto.length) % daftarFoto.length];
        if (tetangga) new Image().src = tetangga.href;
      });
    };

    galeriPenuh.addEventListener('click', function (e) {
      var a = e.target.closest('a.foto');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;   // Ctrl/Shift+klik tetap membuka tab baru
      e.preventDefault();
      daftarFoto = Array.prototype.slice.call(galeriPenuh.querySelectorAll('li:not([hidden]) a.foto'));
      pemicu = a;
      tampilkanFoto(daftarFoto.indexOf(a));
      lightbox.showModal();
    });
    lightbox.querySelectorAll('[data-lb-arah]').forEach(function (b) {
      b.addEventListener('click', function () { tampilkanFoto(posisi + Number(b.dataset.lbArah)); });
    });
    lightbox.querySelector('[data-lb-tutup]').addEventListener('click', function () { lightbox.close(); });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') tampilkanFoto(posisi + 1);
      if (e.key === 'ArrowLeft') tampilkanFoto(posisi - 1);
    });
    // Klik di area gelap (bukan di foto atau tombol) menutup lightbox.
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__bingkai')) lightbox.close();
    });
    lightbox.addEventListener('close', function () {
      fotoBesar.removeAttribute('src');
      if (pemicu) pemicu.focus();
    });

    // Usap ke kiri atau kanan untuk berganti foto di layar sentuh.
    var awalUsap = null;
    lightbox.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') awalUsap = e.clientX; });
    lightbox.addEventListener('pointerup', function (e) {
      if (awalUsap === null) return;
      var selisih = e.clientX - awalUsap;
      awalUsap = null;
      if (Math.abs(selisih) > 50) tampilkanFoto(posisi + (selisih < 0 ? 1 : -1));
    });
  }

  /* ---------- Tombol bagikan di halaman isi berita ---------- */
  var bagikan = document.querySelector('.bagikan');
  if (bagikan) {
    var alamatBerita = location.origin + location.pathname;
    var judulBerita = document.querySelector('h1').textContent.trim();
    bagikan.querySelectorAll('[data-bagikan]').forEach(function (a) {
      if (a.dataset.bagikan === 'wa') a.href = 'https://wa.me/?text=' + encodeURIComponent(judulBerita + ' ' + alamatBerita);
      if (a.dataset.bagikan === 'fb') a.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(alamatBerita);
    });
    var tombolSalin = bagikan.querySelector('[data-salin]');
    var teksSalin = tombolSalin.querySelector('[data-salin-teks]');
    var jedaSalin = null;
    var kabari = function (pesan) {
      teksSalin.textContent = pesan;
      clearTimeout(jedaSalin);
      jedaSalin = setTimeout(function () { teksSalin.textContent = 'Salin tautan'; }, 2500);
    };
    tombolSalin.addEventListener('click', function () {
      if (!navigator.clipboard) { kabari('Salin dari bilah alamat'); return; }
      navigator.clipboard.writeText(alamatBerita).then(
        function () { kabari('Tautan disalin'); },
        function () { kabari('Salin dari bilah alamat'); }
      );
    });
  }

  /* ---------- Unggah karya ----------
     Prototype: isian diperiksa di browser, pratinjau kartu ikut berubah, lalu muncul pesan berhasil tanpa mengirim apa pun.
     Di Laravel, form dikirim biasa (POST multipart) dan semua aturan di sini wajib diperiksa ulang di server. */
  var formUnggah = document.querySelector('[data-unggah]');
  if (formUnggah) {
    var isianForm = formUnggah.elements;
    var MB = 1024 * 1024;
    var tipeFoto = ['image/jpeg', 'image/png', 'image/webp'];
    var ukuranBerkas = function (b) {
      if (b < MB) return Math.max(1, Math.round(b / 1024)) + ' KB';
      return (b / MB).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB';
    };

    // Pratinjau kartu karya.
    var prJudul = document.querySelector('[data-pratinjau-judul]');
    var prKat = document.querySelector('[data-pratinjau-kategori]');
    var prKons = document.querySelector('[data-pratinjau-kons]');
    var prFoto = document.querySelector('[data-pratinjau-foto]');
    var prKosong = document.querySelector('[data-pratinjau-kosong]');
    var isiPratinjau = function (el, nilai, cadangan) {
      el.textContent = nilai || cadangan;
      el.classList.toggle('pratinjau-kosong', !nilai);
    };
    var perbaruiPratinjau = function () {
      var kons = formUnggah.querySelector('[name="konsentrasi"]:checked');
      isiPratinjau(prJudul, isianForm.judul.value.trim(), 'Judul karya');
      isiPratinjau(prKons, kons ? kons.value.toUpperCase() : '', 'Konsentrasi');
      isiPratinjau(prKat, isianForm.kategori.value, 'Kategori');
    };

    // Foto: jenis, ukuran, dan jumlah diperiksa begitu dipilih.
    var cekFoto = function (input) {
      var berkas = Array.prototype.slice.call(input.files);
      var maksMb = Number(input.dataset.maksMb);
      var maksJumlah = Number(input.dataset.maksBerkas || 1);
      if (berkas.length > maksJumlah) return 'Pilih paling banyak ' + maksJumlah + ' foto.';
      for (var i = 0; i < berkas.length; i++) {
        if (tipeFoto.indexOf(berkas[i].type) === -1) return berkas[i].name + ' bukan foto JPG, PNG, atau WebP.';
        if (berkas[i].size > maksMb * MB) return berkas[i].name + ' berukuran ' + ukuranBerkas(berkas[i].size) + '. Maksimal ' + maksMb + ' MB per foto.';
      }
      return '';
    };
    var alamatFoto = [];
    var lepasAlamat = function () { alamatFoto.forEach(URL.revokeObjectURL); alamatFoto = []; };
    var buatAlamat = function (f) { var u = URL.createObjectURL(f); alamatFoto.push(u); return u; };
    var tampilkanFotoTerpilih = function () {
      lepasAlamat();
      var sampul = isianForm.sampul;
      var labelSampul = sampul.closest('.unggah-foto').querySelector('[data-nama-berkas]');
      var sampulSah = sampul.files.length && !cekFoto(sampul);
      if (sampulSah) {
        prFoto.src = buatAlamat(sampul.files[0]);
        labelSampul.textContent = sampul.files[0].name + ', ' + ukuranBerkas(sampul.files[0].size);
      } else {
        prFoto.removeAttribute('src');
        labelSampul.textContent = labelSampul.dataset.awal;
      }
      prFoto.hidden = !sampulSah;
      prKosong.hidden = Boolean(sampulSah);

      var dok = isianForm['dokumentasi[]'];
      var labelDok = dok.closest('.unggah-foto').querySelector('[data-nama-berkas]');
      var daftarDok = document.querySelector('[data-foto-terpilih]');
      daftarDok.textContent = '';
      if (dok.files.length && !cekFoto(dok)) {
        labelDok.textContent = dok.files.length + ' foto dipilih';
        Array.prototype.forEach.call(dok.files, function (f) {
          var li = document.createElement('li');
          var img = document.createElement('img');
          img.src = buatAlamat(f);
          img.alt = f.name;
          li.appendChild(img);
          daftarDok.appendChild(li);
        });
      } else {
        labelDok.textContent = labelDok.dataset.awal;
      }
    };
    formUnggah.querySelectorAll('[data-nama-berkas]').forEach(function (el) { el.dataset.awal = el.textContent; });

    // Kotak foto berubah warna saat berkas diseret ke atasnya.
    formUnggah.querySelectorAll('.unggah-foto').forEach(function (kotak) {
      ['dragenter', 'dragover'].forEach(function (n) { kotak.addEventListener(n, function () { kotak.classList.add('diseret'); }); });
      ['dragleave', 'drop'].forEach(function (n) { kotak.addEventListener(n, function () { kotak.classList.remove('diseret'); }); });
    });

    // Pesan galat di bawah tiap isian. Satu grup radio dihitung satu isian.
    var daftarIsian = function () {
      var sudah = {};
      return Array.prototype.filter.call(formUnggah.querySelectorAll('input, select, textarea'), function (el) {
        if (!el.required && el.type !== 'url' && el.type !== 'file') return false;
        if (el.type === 'radio') { if (sudah[el.name]) return false; sudah[el.name] = true; }
        return true;
      });
    };
    var anggota = function (el) { return el.type === 'radio' ? Array.prototype.slice.call(formUnggah.querySelectorAll('[name="' + el.name + '"]')) : [el]; };
    var pesanGalat = function (el) {
      if (el.type === 'file') { var g = cekFoto(el); if (g) return g; }
      if (el.type === 'radio') return formUnggah.querySelector('[name="' + el.name + '"]:checked') ? '' : el.dataset.galat;
      if (el.validity.valueMissing) return el.dataset.galat;
      if (el.validity.typeMismatch) return 'Tulis alamat lengkap yang diawali https://';
      return '';
    };
    var tandaiGalat = function (el, pesan) {
      var wadah = el.closest('.isian');
      var p = wadah.querySelector('.isian__galat');
      if (!p) {
        p = document.createElement('p');
        p.className = 'isian__galat';
        p.id = el.id + '-galat';
        wadah.appendChild(p);
      }
      p.textContent = '';
      if (pesan) {
        var ikon = document.createElement('span');
        ikon.className = 'material-symbols-rounded';
        ikon.setAttribute('aria-hidden', 'true');
        ikon.textContent = 'error';
        p.append(ikon, pesan);
      }
      p.hidden = !pesan;
      anggota(el).forEach(function (a) {
        var terkait = (a.getAttribute('aria-describedby') || '').split(' ').filter(function (id) { return id && id !== p.id; });
        if (pesan) { a.setAttribute('aria-invalid', 'true'); terkait.push(p.id); } else a.removeAttribute('aria-invalid');
        if (terkait.length) a.setAttribute('aria-describedby', terkait.join(' ')); else a.removeAttribute('aria-describedby');
      });
    };

    // Isian yang sudah ditandai salah diperiksa ulang setiap kali diubah, jadi pesannya hilang begitu diperbaiki.
    var saatBerubah = function (e) {
      var el = e.target;
      perbaruiPratinjau();
      if (el.type === 'file') {
        tampilkanFotoTerpilih();
        tandaiGalat(el, cekFoto(el));
      } else if (el.getAttribute('aria-invalid') === 'true') {
        tandaiGalat(el, pesanGalat(el));
      }
    };
    formUnggah.addEventListener('input', saatBerubah);
    formUnggah.addEventListener('change', saatBerubah);

    var ringkasan = formUnggah.querySelector('[data-ringkasan-galat]');
    var berhasil = document.querySelector('[data-berhasil]');
    formUnggah.addEventListener('submit', function (e) {
      e.preventDefault();
      var galat = [];
      daftarIsian().forEach(function (el) {
        var pesan = pesanGalat(el);
        tandaiGalat(el, pesan);
        if (pesan) galat.push({ el: el, pesan: pesan });
      });
      if (galat.length) {
        var ul = ringkasan.querySelector('ul');
        ul.textContent = '';
        galat.forEach(function (g) {
          var li = document.createElement('li');
          var a = document.createElement('a');
          a.href = '#' + g.el.id;
          a.textContent = g.pesan;
          a.addEventListener('click', function (ev) {
            ev.preventDefault();
            g.el.focus({ preventScroll: true });
            g.el.closest('.isian').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          });
          li.appendChild(a);
          ul.appendChild(li);
        });
        ringkasan.hidden = false;
        ringkasan.focus();
        return;
      }
      ringkasan.hidden = true;
      berhasil.querySelector('[data-berhasil-judul]').textContent = isianForm.judul.value.trim();
      formUnggah.hidden = true;
      berhasil.hidden = false;
      berhasil.focus();
      berhasil.scrollIntoView({ block: 'center' });
    });

    perbaruiPratinjau();
  }

  /* ---------- Mode tinjau: ?tinjau di alamat ---------- */
  if (new URLSearchParams(location.search).has('tinjau')) {
    document.documentElement.classList.add('tinjau');
    var ditandai = document.querySelectorAll('[data-cek]');
    ditandai.forEach(function (el) {
      var label = document.createElement('span');
      label.className = 'cek-label';
      label.textContent = 'Cek: ' + el.dataset.cek;
      if (el.tagName === 'UL') el.insertAdjacentElement('afterend', label);
      else el.appendChild(label);
    });
    var banner = document.createElement('div');
    banner.className = 'tinjau-banner';
    banner.setAttribute('role', 'status');
    banner.textContent = 'Mode tinjau: ' + ditandai.length + ' bagian bergaris kuning perlu dicek, diisi, atau diganti fotonya sebelum tayang. Hapus ?tinjau dari alamat untuk tampilan normal.';
    document.body.prepend(banner);
  }
})();
