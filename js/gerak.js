/* Animasi semua halaman. Lihat juga css/gerak.css. Tiap bagian hanya jalan kalau elemennya ada di halaman.
   Berkas ini boleh dilepas kapan saja: tanpa file ini semua halaman tampil lengkap dan diam. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('gerak');

  var satu = function (s) { return document.querySelector(s); };
  var semua = function (s, induk) { return Array.prototype.slice.call((induk || document).querySelectorAll(s)); };
  var batas = function (n, a, b) { return Math.min(b, Math.max(a, n)); };

  // Tiap animasi hanya dihitung selama bagiannya terlihat di layar.
  var tugas = [];
  var daftarkan = function (el, fungsi) {
    var t = { terlihat: false, fungsi: fungsi };
    new IntersectionObserver(function (e) { t.terlihat = e[e.length - 1].isIntersecting; }, { rootMargin: '80px' }).observe(el);
    tugas.push(t);
  };

  /* ---------- Pindah halaman: arah sapuan mengikuti urutan menu ---------- */
  // Halaman rinci (berita-..., portofolio-...) dihitung sedikit di kanan daftarnya, jadi tombol kembali menyapu balik.
  // Alamat model Laravel (/berita/judul) juga cocok.
  var URUTAN_MENU = ['', 'profil', 'berita', 'galeri', 'portofolio', 'mitra'];
  var letakHalaman = function (alamat) {
    var jalur = decodeURIComponent(new URL(alamat).pathname).replace(/\.html$/, '').split('/').filter(Boolean);
    var nama = jalur.filter(function (j) { return URUTAN_MENU.indexOf(j.split('-')[0]) > 0; })[0] || '';
    var urut = URUTAN_MENU.indexOf(nama.split('-')[0]);
    var rinci = urut > 0 && nama.split('-')[0] !== 'mitra' && (nama.indexOf('-') !== -1 || jalur.indexOf(nama) < jalur.length - 1);
    return urut + (rinci ? .5 : 0);
  };
  // Transisi yang dibatalkan browser (misalnya halaman terlalu lama dimuat) bukan galat: halaman tetap berpindah biasa.
  var abaikan = function () {};
  window.addEventListener('pageswap', function (e) { if (e.viewTransition) e.viewTransition.ready.catch(abaikan); });
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    e.viewTransition.ready.catch(abaikan);
    var akar = document.documentElement;
    var dari = window.navigation && navigation.activation && navigation.activation.from;
    akar.classList.add('pindah');
    akar.classList.toggle('mundur', Boolean(dari && dari.url && letakHalaman(dari.url) > letakHalaman(location.href)));
    e.viewTransition.finished.finally(function () { akar.classList.remove('mundur'); });
  });

  /* ---------- Menu atas: penanda meluncur ke menu yang disorot ---------- */
  var navUtama = satu('#nav-utama');
  if (navUtama) {
    semua('li, .nav__daftar-tombol', navUtama).forEach(function (el, i) { el.style.setProperty('--urut', i); });
    var pil = document.createElement('span');
    pil.className = 'menu-pil langsung';
    pil.setAttribute('aria-hidden', 'true');
    navUtama.prepend(pil);
    var daftarMenu = navUtama.querySelector('.nav__daftar');
    var menuAktif = daftarMenu.querySelector('a[aria-current]');
    var luncurkanPil = function (a, langsung) {
      if (!a) { pil.classList.remove('tampil'); return; }
      var n = navUtama.getBoundingClientRect(), k = a.getBoundingClientRect();
      if (!k.width) return;   // menu HP sedang tertutup
      pil.classList.toggle('langsung', Boolean(langsung) || !pil.classList.contains('tampil'));
      pil.style.width = k.width + 'px';
      pil.style.height = k.height + 'px';
      pil.style.translate = (k.left - n.left) + 'px ' + (k.top - n.top) + 'px';
      pil.classList.add('tampil');
    };
    var pulangkanPil = function () { luncurkanPil(menuAktif); };
    luncurkanPil(menuAktif, true);
    var aturUlangPil = function () { luncurkanPil(menuAktif, true); };
    if (document.fonts) document.fonts.ready.then(aturUlangPil);
    window.addEventListener('resize', aturUlangPil);
    // Kembali lewat tombol Back: halaman bisa muncul utuh dari simpanan dengan penanda di menu terakhir yang disorot.
    window.addEventListener('pageshow', function (e) { if (e.persisted) aturUlangPil(); });
    daftarMenu.addEventListener('pointerover', function (e) {
      var a = e.target.closest('a');
      if (a && e.pointerType === 'mouse') luncurkanPil(a);
    });
    daftarMenu.addEventListener('pointerleave', pulangkanPil);
    daftarMenu.addEventListener('focusin', function (e) { if (e.target.matches('a:focus-visible')) luncurkanPil(e.target); });
    daftarMenu.addEventListener('focusout', pulangkanPil);
  }

  /* ---------- Tulisan berjalan ---------- */
  var pita = satu('.berjalan__isi');
  var lajuGulir = 0;
  if (pita) {
    var kelompok = pita.firstElementChild;
    var lebar = 0, geser = 0, arah = -1;
    var LAJU = 70;   // piksel per detik saat halaman diam
    var siapkanPita = function () {
      while (pita.children.length > 1) pita.lastElementChild.remove();
      lebar = kelompok.offsetWidth;
      if (!lebar) return;
      for (var i = Math.ceil(window.innerWidth / lebar); i > 0; i--) pita.appendChild(kelompok.cloneNode(true));
    };
    siapkanPita();
    if (document.fonts) document.fonts.ready.then(siapkanPita);
    window.addEventListener('resize', siapkanPita);
    daftarkan(pita.parentElement, function (dt) {
      if (Math.abs(lajuGulir) > 40) arah = lajuGulir > 0 ? -1 : 1;   // gulir ke atas: arahnya berbalik
      geser += (arah * LAJU - batas(lajuGulir * .35, -900, 900)) * dt;
      if (lebar) geser = ((geser % lebar) - lebar) % lebar;
      pita.style.transform = 'translate3d(' + geser + 'px,0,0)';
    });
  }

  /* ---------- Garis jaringan di atas angka ---------- */
  var jaringan = satu('.jaringan');
  if (jaringan) {
    var sinyal = jaringan.querySelector('.jaringan__sinyal');
    var butir = semua('.angka-besar li');
    var simpul = butir.map(function (li, i) {
      var s = document.createElement('span');
      s.className = 'jaringan__simpul';
      s.style.setProperty('--urut', i);
      jaringan.appendChild(s);
      return s;
    });
    var letakkanSimpul = function () {
      butir.forEach(function (li, i) { simpul[i].style.left = (li.offsetLeft - jaringan.offsetLeft) + 'px'; });
    };
    letakkanSimpul();
    if (document.fonts) document.fonts.ready.then(letakkanSimpul);
    window.addEventListener('resize', letakkanSimpul);
    new IntersectionObserver(function (e, o) {
      if (e[0].isIntersecting) { jaringan.classList.add('menyala'); o.disconnect(); }
    }, { rootMargin: '0px 0px -12% 0px' }).observe(jaringan);
    var waktuGaris = -1.6;   // sinyal pertama menunggu garis selesai tergambar
    daftarkan(jaringan, function (dt) {
      if (!jaringan.classList.contains('menyala')) return;
      waktuGaris += dt;
      if (waktuGaris < 0) return;
      var t = (waktuGaris % 3.6) / 2.4;   // 2,4 detik berjalan, 1,2 detik jeda
      sinyal.style.opacity = t < 1 ? Math.min(1, t * 8, (1 - t) * 8) : 0;
      sinyal.style.transform = 'translateX(' + (t * (jaringan.offsetWidth - 72)) + 'px)';
    });
  }

  /* ---------- Sinyal di kabel ---------- */
  var bagian = satu('#keunggulan');
  var poin = bagian ? semua('.alasan__daftar li', bagian) : [];
  if (poin.length) {
    var NS = 'http://www.w3.org/2000/svg';
    var buat = function (nama, kelas, atribut) {
      var el = document.createElementNS(NS, nama);
      el.setAttribute('class', kelas);
      for (var k in atribut || {}) el.setAttribute(k, atribut[k]);
      return el;
    };
    var svg = buat('svg', 'kabel', { 'aria-hidden': 'true' });
    var jalur = svg.appendChild(buat('path', 'kabel__jalur'));
    var terisi = svg.appendChild(buat('path', 'kabel__terisi'));
    var paket = [0, 1, 2].map(function () { return svg.appendChild(buat('circle', 'kabel__paket', { r: 5 })); });
    var sinar = svg.appendChild(buat('circle', 'kabel__sinar', { r: 15 }));
    var cahaya = svg.appendChild(buat('circle', 'kabel__cahaya', { r: 7 }));
    bagian.insertBefore(svg, bagian.firstChild);

    var panjang = 0, contoh = [], hentian = [], isi = 0, waktuPaket = 0;
    // offsetTop/Left dipakai karena tidak terpengaruh efek muncul (translate) pada daftar.
    var posisi = function (el) {
      var x = 0, y = 0, e = el;
      while (e && e !== bagian) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, l: el.offsetWidth, t: el.offsetHeight };
    };
    var gambarJalur = function () {
      var ikon = poin.map(function (li) { return posisi(li.querySelector('.ubin')); });
      var a = ikon[0], z = ikon[ikon.length - 1];
      var L = bagian.offsetWidth, T = bagian.offsetHeight;
      var berdampingan = a.x > 200;   // foto di samping daftar: kabel lewat celah di antara keduanya
      var tepi = berdampingan ? a.x - 40 : a.x / 2;
      var tengah = a.x + a.l / 2, r = berdampingan ? 26 : Math.min(9, tepi);
      var ya = a.y + a.t / 2, yz = z.y + z.t / 2;
      // Masuk dari batas panel TKJ/TJAT, turun, belok ke ikon pertama, melewati semua ikon, lalu keluar lagi.
      var d = berdampingan
        ? 'M' + L / 2 + ' 0 C' + L / 2 + ' 62 ' + tepi + ' 34 ' + tepi + ' 96'
        : 'M' + tepi + ' 0';
      d += ' V' + (ya - r) + ' Q' + tepi + ' ' + ya + ' ' + (tepi + r) + ' ' + ya + ' H' + tengah +
        ' V' + yz + ' H' + (tepi + r) + ' Q' + tepi + ' ' + yz + ' ' + tepi + ' ' + (yz + r) + ' V' + T;
      jalur.setAttribute('d', d);
      terisi.setAttribute('d', d);
      panjang = terisi.getTotalLength();
      terisi.style.strokeDasharray = panjang + ' ' + panjang;
      contoh = [];
      for (var i = 0; i <= 240; i++) contoh.push(terisi.getPointAtLength(panjang * i / 240).y);
      hentian = ikon.map(function (k) { return panjangDi(k.y + k.t / 2); });
      isi = Math.min(isi, panjang);
    };
    // Panjang kabel sampai ketinggian y (kabel selalu turun, jadi cukup cari titik contoh pertama yang melewatinya).
    var panjangDi = function (y) {
      for (var i = 0; i < contoh.length; i++) if (contoh[i] >= y - .5) return panjang * i / 240;
      return panjang;
    };
    var taruh = function (el, p) { el.setAttribute('cx', p.x); el.setAttribute('cy', p.y); };
    gambarJalur();
    if ('ResizeObserver' in window) new ResizeObserver(gambarJalur).observe(bagian);
    if (document.fonts) document.fonts.ready.then(gambarJalur);

    var perbaruiKabel = function (dt) {
      // Ujung sinyal mengikuti garis 68% tinggi layar. Sinyal hanya maju: ikon yang sudah menyala tetap menyala.
      var tujuan = panjangDi(window.innerHeight * .68 - bagian.getBoundingClientRect().top);
      if (tujuan > isi) isi = Math.min(tujuan, isi + Math.max(140, (tujuan - isi) * 4) * dt);
      terisi.style.strokeDashoffset = panjang - isi;
      var ujung = terisi.getPointAtLength(isi);
      taruh(cahaya, ujung); taruh(sinar, ujung);
      var selesai = isi >= panjang - 1;
      cahaya.style.opacity = selesai || isi < 1 ? 0 : 1;
      waktuPaket += dt;
      sinar.style.opacity = selesai || isi < 1 ? 0 : .12 + .1 * Math.sin(waktuPaket * 6);
      poin.forEach(function (li, i) { if (isi >= hentian[i]) li.classList.add('menyala'); });
      // Titik data kecil terus berjalan di bagian kabel yang sudah tersambung.
      paket.forEach(function (c, i) {
        var s = (waktuPaket * 150 + i * panjang / 3) % panjang;
        var tampak = s < isi - 14;
        c.style.opacity = tampak ? 1 : 0;
        if (tampak) taruh(c, terisi.getPointAtLength(s));
      });
    };
    daftarkan(bagian, perbaruiKabel);
  }

  /* ---------- Foto: tirai ---------- */
  var tirai = semua('[data-tirai]');
  var fotoDari = function (el) { return el.tagName === 'IMG' ? el : el.querySelector('img'); };
  // Browser menunda foto loading="lazy" yang tertutup tirai, padahal tirai menunggu fotonya. Karena itu foto
  // satu bagian mulai dimuat begitu bagiannya tinggal 700 px lagi dari layar.
  var muatAwal = new IntersectionObserver(function (entri) {
    entri.forEach(function (e) {
      if (!e.isIntersecting) return;
      muatAwal.unobserve(e.target);
      semua('[data-tirai]', e.target).forEach(function (el) { var f = fotoDari(el); if (f) f.loading = 'eager'; });
    });
  }, { rootMargin: '700px 0px' });
  tirai.forEach(function (el) { muatAwal.observe(el.closest('section') || el.parentElement); });
  var bukaTirai = new IntersectionObserver(function (entri) {
    entri.forEach(function (e) {
      if (!e.isIntersecting) return;
      bukaTirai.unobserve(e.target);
      var foto = fotoDari(e.target);
      var buka = function () { e.target.classList.add('terbuka'); };
      // Tunggu fotonya selesai dimuat supaya tirai tidak terbuka ke bidang kosong; paling lama 2,5 detik.
      if (!foto || foto.complete) buka();
      else { foto.addEventListener('load', buka); foto.addEventListener('error', buka); setTimeout(buka, 2500); }
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  tirai.forEach(function (el) { bukaTirai.observe(el); });

  /* ---------- Foto: kedalaman ---------- */
  // data-dalam = jarak geser terjauh dalam persen tinggi elemen.
  semua('[data-dalam]').forEach(function (el) {
    var jauh = Number(el.dataset.dalam);
    var bingkai = el.parentElement;
    daftarkan(bingkai, function () {
      var k = bingkai.getBoundingClientRect();
      var maju = batas((k.top + k.height / 2 - window.innerHeight / 2) / (window.innerHeight / 2 + k.height / 2), -1, 1);
      el.style.translate = '0 ' + (-maju * jauh).toFixed(2) + '%';
    });
  });

  /* ---------- Kepala halaman ---------- */
  // Membungkus tiap kata dengan elemen buatan pembungkus(kata, urutan). Spasi dan tag di dalamnya tetap.
  var pisahKata = function (el, pembungkus) {
    var hasil = [];
    var telusuri = function (induk) {
      Array.prototype.slice.call(induk.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { telusuri(n); return; }
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        var isi = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (k) {
          if (!k.trim()) { isi.append(k); return; }
          var b = pembungkus(k, hasil.length);
          hasil.push(b);
          isi.append(b);
        });
        n.replaceWith(isi);
      });
    };
    telusuri(el);
    return hasil;
  };
  var kepalaHalaman = satu('.kepala-halaman');
  if (kepalaHalaman) {
    // Kalau halaman terlanjur tergambar sebelum skrip ini jalan, judul dibiarkan supaya tidak berkedip.
    var sudahTergambar = performance.getEntriesByName('first-contentful-paint').length > 0;
    if (!sudahTergambar) {
      pisahKata(kepalaHalaman.querySelector('h1'), function (kata, i) {
        var luar = document.createElement('span'), dalam = document.createElement('span');
        luar.className = 'kata';
        dalam.style.setProperty('--urut', Math.min(i, 9));
        dalam.textContent = kata;
        luar.append(dalam);
        return luar;
      });
    }
    var fotoKepala = kepalaHalaman.querySelector('.kepala-halaman__foto');
    // Foto turun lebih lambat dari halaman. Tidak perlu diperbesar: celahnya selalu di atas layar.
    if (fotoKepala) daftarkan(kepalaHalaman, function () { fotoKepala.style.translate = '0 ' + (window.scrollY * .28).toFixed(1) + 'px'; });
  }

  /* ---------- Penutup: potongan siluet logo menyatu ---------- */
  var gabung = satu('.gabung');
  if (gabung) {
    var SILUET = 'gambar/siluet-telkom-schools.svg';
    var NSVG = 'http://www.w3.org/2000/svg';
    var siluet = document.createElementNS(NSVG, 'svg');
    siluet.setAttribute('class', 'siluet');
    siluet.setAttribute('viewBox', '278 213 628 616');
    siluet.setAttribute('aria-hidden', 'true');
    ['buku-kiri', 'buku-kanan', 'huruf-t', 'huruf-s-atas', 'huruf-s-bawah'].forEach(function (id) {
      var u = document.createElementNS(NSVG, 'use');
      u.setAttribute('href', SILUET + '#' + id);
      siluet.appendChild(u);
    });
    gabung.prepend(siluet);
    gabung.classList.add('gabung--siluet');
    new IntersectionObserver(function (e, o) {
      if (e[e.length - 1].isIntersecting) { siluet.classList.add('menyatu'); o.disconnect(); }
    }, { threshold: .35 }).observe(gabung);
  }

  /* ---------- Profil: kalimat visi ---------- */
  var visi = satu('.visi__teks');
  if (visi) {
    var kataVisi = pisahKata(visi, function (kata) {
      var b = document.createElement('span');
      b.className = 'visi__kata';
      b.textContent = kata;
      return b;
    });
    daftarkan(visi, function () {
      var k = visi.getBoundingClientRect(), T = window.innerHeight;
      // Kata pertama menyala saat kalimat masuk 82% tinggi layar, kata terakhir saat ujung bawahnya di 58%.
      var maju = (T * .82 - k.top) / (T * .24 + k.height);
      kataVisi.forEach(function (b, i) { if (maju > i / kataVisi.length) b.classList.add('menyala'); });
    });
  }

  /* ---------- Daftar yang disaring: kartu meluncur ke posisi baru ----------
     Teknik FLIP: catat posisi lama, biarkan CSS menyusun ulang, lalu animasikan selisihnya. */
  semua('[data-saring-daftar]').forEach(function (daftar) {
    var lama = null;
    var LUWES = 'cubic-bezier(.2, .8, .2, 1)';
    var butir = function () { return semua(':scope > [data-kategori]:not(.sisa-saring)', daftar); };
    var diLayar = function (k) { return k.bottom > 0 && k.top < window.innerHeight; };
    daftar.addEventListener('saring:sebelum', function () {
      semua('.sisa-saring', daftar).forEach(function (s) { s.remove(); });
      lama = new Map();
      butir().forEach(function (el) { if (!el.hidden) lama.set(el, el.getBoundingClientRect()); });
      butir().forEach(function (el) { if (el.luncur) { el.luncur.cancel(); el.luncur = null; } });
    });
    daftar.addEventListener('saring:sesudah', function () {
      if (!lama) return;
      var baru = 0;
      var kini = butir().map(function (el) { return [el, el.hidden ? null : el.getBoundingClientRect()]; });
      kini.forEach(function (p) {
        var el = p[0], b = p[1], a = lama.get(el);
        if (a && b) {
          var x = a.left - b.left, y = a.top - b.top;
          if (Math.abs(x) + Math.abs(y) < 1 || !(diLayar(a) || diLayar(b))) return;
          el.luncur = el.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'none' }], { duration: 550, easing: LUWES });
        } else if (b && diLayar(b)) {
          el.luncur = el.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 90 + Math.min(baru++, 6) * 45, easing: LUWES, fill: 'backwards' });
        } else if (a && diLayar(a)) {
          var sisa = el.cloneNode(true);
          sisa.hidden = false;
          sisa.inert = true;
          sisa.removeAttribute('id');
          sisa.setAttribute('aria-hidden', 'true');
          sisa.classList.add('sisa-saring');
          sisa.style.cssText += ';left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
          daftar.appendChild(sisa);
          sisa.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { sisa.remove(); };
        }
      });
      lama = null;
    });
  });

  /* ---------- Portofolio: lingkaran "Lihat karya" mengikuti kursor ---------- */
  var daftarKarya = satu('.daftar-karya');
  if (daftarKarya && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var kursor = document.createElement('div');
    kursor.className = 'kursor-karya';
    kursor.setAttribute('aria-hidden', 'true');
    kursor.innerHTML = 'Lihat<br>karya';
    document.body.append(kursor);
    var kx = 0, ky = 0, tx = 0, ty = 0, kartuKini = null;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      kartuKini = e.target.closest ? e.target.closest('.daftar-karya .kartu-berita') : null;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { kartuKini = null; });
    daftarkan(daftarKarya, function (dt) {
      var k = kartuKini && kartuKini.querySelector('.kartu-berita__media').getBoundingClientRect();
      var diFoto = Boolean(k) && tx > k.left && tx < k.right && ty > k.top && ty < k.bottom;
      if (diFoto && !kursor.classList.contains('tampil')) { kx = tx; ky = ty; }
      kursor.classList.toggle('tampil', diFoto);
      var halus = 1 - Math.pow(.0001, dt);   // sama halusnya di layar 60 Hz maupun 144 Hz
      kx += (tx - kx) * halus; ky += (ty - ky) * halus;
      kursor.style.translate = kx.toFixed(1) + 'px ' + ky.toFixed(1) + 'px';
    });
  }

  /* ---------- Berita dan detail karya: garis sinyal kemajuan membaca ---------- */
  var artikel = satu('.isi-artikel');
  var kepala = satu('.kepala');
  if (artikel && kepala) {
    var baca = document.createElement('div');
    baca.className = 'baca';
    baca.setAttribute('aria-hidden', 'true');
    baca.innerHTML = '<span class="baca__garis"></span><span class="baca__titik"></span>';
    kepala.append(baca);
    var garisBaca = baca.firstChild, titikBaca = baca.lastChild, bacaLalu = -1;
    daftarkan(document.body, function () {
      var k = artikel.getBoundingClientRect(), atas = kepala.offsetHeight;
      // 0 saat awal artikel menyentuh header, 1 saat akhir artikel masuk layar.
      var maju = batas((atas + 40 - k.top) / Math.max(1, k.height - (window.innerHeight - atas - 40)), 0, 1);
      if (k.bottom <= window.innerHeight) maju = k.top < atas + 40 || window.scrollY > 0 ? 1 : 0;
      if (Math.abs(maju - bacaLalu) < .0005) return;
      bacaLalu = maju;
      garisBaca.style.transform = 'scaleX(' + maju + ')';
      titikBaca.style.transform = 'translateX(' + maju * baca.offsetWidth + 'px)';
      titikBaca.classList.toggle('tampil', maju > 0 && maju < 1);
    });
  }

  /* ---------- Detail karya: langkah tersambung kabel ---------- */
  semua('.langkah').forEach(function (daftar) {
    var langkah = semua('li', daftar), berikut = 0, tunggu = 0;
    daftarkan(daftar, function (dt) {
      tunggu -= dt;
      if (berikut >= langkah.length || tunggu > 0) return;
      if (langkah[berikut].getBoundingClientRect().top > window.innerHeight * .74) return;
      langkah[berikut++].classList.add('menyala');
      tunggu = .5;   // beri waktu kabel mengalir sebelum langkah berikutnya menyala
    });
  });

  /* ---------- Satu putaran untuk semua animasi ---------- */
  var waktuLalu = performance.now(), gulirLalu = window.scrollY;
  var putar = function (kini) {
    var dt = batas((kini - waktuLalu) / 1000, .001, .05);
    var gulir = window.scrollY;
    lajuGulir += ((gulir - gulirLalu) / dt - lajuGulir) * .15;   // dihaluskan supaya tidak tersentak
    waktuLalu = kini; gulirLalu = gulir;
    tugas.forEach(function (t) { if (t.terlihat) t.fungsi(dt); });
    requestAnimationFrame(putar);
  };
  requestAnimationFrame(putar);
})();
