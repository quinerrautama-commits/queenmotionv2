/* Queen Motion: layar aplikasi (versi laptop). Bagian laptop (window.Rupa) menangani kunci, internet, berkas, dan perekaman video. */
(async function () {
'use strict';
const R = window.Rupa; if (R.siap) await R.siap;
const { Mesin, GAYA, TATA, TEMPAT, muatGambar } = window.MesinRupa, S = window.SuaraRupa, T = window.PenulisRupa, JENIS = T.JENIS;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], layar = $('#layar');
const aman = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ikon = (n) => `<svg viewBox="0 0 256 256" aria-hidden="true">${window.IKON[n]}</svg>`;
const tbl = (n, ket, atr = '') => `<button class="ikon" aria-label="${ket}" ${atr}>${ikon(n)}</button>`;
const NAMA_TATA = { sorot: 'Sorot satu benda', barisan: 'Barisan', alur: 'Alur langkah', banding: 'Bandingkan', angka: 'Angka besar', grafik: 'Grafik', waktu: 'Garis waktu', suasana: 'Suasana', siklus: 'Siklus', penutup: 'Penutup' };
const NAMA_EKSPRESI = { netral: 'Biasa', senang: 'Senang', kaget: 'Kaget', bingung: 'Bingung', sedih: 'Sedih', semangat: 'Semangat' };
const NAMA_TEMPAT = { siang: 'Siang', senja: 'Senja', malam: 'Malam', laut: 'Laut', ruangan: 'Ruangan' };
const SUARA = { Kore: 'Kore (tegas)', Puck: 'Puck (ceria)', Charon: 'Charon (informatif)', Aoede: 'Aoede (santai)', Leda: 'Leda (muda)', Fenrir: 'Fenrir (semangat)', Sulafat: 'Sulafat (hangat)', Orus: 'Orus (mantap)' };
const UKURAN = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] };

/* ---------- data ---------- */
const bacaJson = (n, d) => { try { const s = R.bacaBerkas(n); return s ? JSON.parse(s) : d; } catch { return d; } };
let atur = Object.assign({ tanda: '', ajakan: '', hd: false, modelNaskah: '', modelSuara: '' }, bacaJson('atur.json', {})), P = null;
const simpanAtur = () => R.simpanBerkas('atur.json', JSON.stringify(atur));
const simpanProyek = () => { if (!P) return; P.diubah = Date.now(); const g = R.simpanBerkas('p-' + P.id + '.json', JSON.stringify(P)); if (g) kabar(g); };
const daftar = () => { let d = []; try { d = JSON.parse(R.daftarBerkas('p-')); } catch { /* kosong */ } return d.map((n) => bacaJson(n, null)).filter((x) => x && x.id).sort((a, b) => b.diubah - a.diubah); };
const baru = (o) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dibuat: Date.now(), ide: '', jenis: 'cara', detik: 30, bahasa: 'id', rasio: '9:16', gaya: 'lab', musik: 'penasaran', suara: 'Kore', pakaiSuara: true, volMusik: 50, efek: true, takarir: true, adegan: [], ...o });
const berMerek = () => ({ ...P, merek: { tanda: atur.tanda, ajakan: atur.ajakan } });

let waktuKabar; function kabar(s) { $('#kabar').innerHTML = `<span>${aman(s)}</span>`; clearTimeout(waktuKabar); waktuKabar = setTimeout(() => { $('#kabar').innerHTML = ''; }, 4600); }
const hapusKabar = () => { clearTimeout(waktuKabar); $('#kabar').innerHTML = ''; };
let batal = null;
function sibuk(judul, ket, persen) { const e = $('#sibuk'); if (!judul) { e.hidden = true; e.innerHTML = ''; batal = null; R.layarNyala(false); return; } if (e.hidden) { hapusKabar(); e.hidden = false; R.layarNyala(true); e.innerHTML = '<h1></h1><div class="bar"><i></i></div><p></p><button class="kedua">Batalkan</button>'; $('button', e).onclick = () => batal && batal(); } $('h1', e).textContent = judul; $('p', e).textContent = ket; $('.bar', e).classList.toggle('tunggu', persen == null); $('.bar i', e).style.width = persen == null ? '' : persen + '%'; }

/* ---------- Gemini ---------- */
const menunggu = new Map(); let nomor = 0;
window.__balas = (id, kode) => { const f = menunggu.get(id); menunggu.delete(id); const isi = R.ambilBalasan(id); if (f) f({ kode, isi }); };
function panggil(model, badan, batasDetik, ket) {
  const id = ++nomor, t0 = Date.now(); let tolak; const janji = new Promise((ok, no) => { tolak = no; menunggu.set(id, ok); R.gemini(id, model, JSON.stringify(badan)); });
  const putus = () => { menunggu.delete(id); R.gagalkan(id); }; batal = () => { putus(); tolak(new Error('BATAL')); };
  const jam = setInterval(() => { const d = Math.round((Date.now() - t0) / 1000), e = $('#sibuk p'); if (e) e.textContent = `${ket} Sudah ${d} detik.`; if (d >= batasDetik) { const f = menunggu.get(id); putus(); if (f) f({ kode: 504, isi: '' }); } }, 1000);
  return janji.finally(() => clearInterval(jam));
}
const jeda = (ms) => new Promise((ok, no) => { const t = setTimeout(ok, ms); batal = () => { clearTimeout(t); no(new Error('BATAL')); }; });
async function gemini(jenis, badan, baca, judul, ket) {
  const sendiri = jenis === 'naskah' ? atur.modelNaskah : atur.modelSuara, model = [...new Set([sendiri, ...T.MODEL_AWAL[jenis]].filter(Boolean))]; let akhir = 'Gemini belum bisa dipakai. Coba lagi nanti.';
  for (const m of model) for (let n = 0; n < 2; n++) {
    sibuk(judul, ket); const { kode, isi } = await panggil(m, badan, jenis === 'naskah' ? 75 : 120, ket); let j = null; try { j = JSON.parse(isi); } catch { /* bukan JSON */ }
    if (kode === 200) { try { return baca(j); } catch (e) { akhir = e.message; if (/menolak/.test(akhir)) throw e; continue; } }
    const pesan = (j && j.error && j.error.message) || '';
    if (kode === 504 && !isi) { akhir = 'Gemini terlalu lama menjawab. Coba lagi sebentar lagi.'; break; } // langsung pindah model
    if (kode === 400 && /thinking/i.test(pesan) && badan.generationConfig.thinkingConfig) { delete badan.generationConfig.thinkingConfig; n = -1; continue; }
    if (kode === 0) throw new Error('Tidak ada internet, atau sambungannya putus. Cek lalu coba lagi.');
    if (kode === 401 || kode === 403 || /api key/i.test(pesan)) throw new Error('Kunci Gemini ditolak. Periksa kuncinya di Pengaturan.');
    if (kode === 429) { akhir = 'Kuota Gemini habis atau terlalu cepat. Tunggu sebentar, atau coba lagi besok.'; break; }
    if (kode >= 500) { akhir = 'Server Gemini sedang ramai. Coba lagi beberapa menit lagi.'; if (!n) { sibuk(judul, 'Server Gemini ramai, dicoba lagi sebentar.'); await jeda(4000); } continue; }
    akhir = `Gemini menolak permintaan (${kode}). ${pesan.slice(0, 140)}`; break;
  }
  throw new Error(akhir);
}
async function jalankan(f) { try { await f(); } catch (e) { sibuk(); if (e.message !== 'BATAL') kabar(e.message); } }
function butuhKunci(lanjut) {
  if (R.adaKunci()) return false;
  const l = lembar(`<div class="atas"><h3>Sambungkan Gemini dulu</h3>${tbl('tutup', 'Tutup', 'data-tutup')}</div><p>Naskah dan VO dibuat oleh Gemini, jadi butuh kunci dari Google. Cukup diisi sekali.</p><ol class="langkah"><li>Klik <b>Ambil kunci</b>, lalu masuk dengan akun Google.</li><li>Buat kunci baru dan salin.</li><li>Tempel di sini.</li></ol><button class="kedua" id="lk1">Ambil kunci</button><label class="lb" for="lk2">Kunci Gemini</label><input class="isian" id="lk2" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="utama" id="lk3" style="margin-top:16px">Simpan dan lanjut</button>`);
  $('#lk1', l).onclick = () => R.bukaTautan('https://aistudio.google.com/apikey');
  $('#lk3', l).onclick = () => { const g = pasangKunci($('#lk2', l).value); if (g) return kabar(g); tutupLembar(); lanjut(); }; return true;
}
function pasangKunci(x) { const k = x.trim(); if (k.length < 20 || /\s/.test(k)) return 'Kuncinya belum lengkap. Salin ulang dari Google AI Studio.'; return R.simpanKunci(k); }

/* ---------- navigasi ---------- */
let kini = 'beranda', pemutar = null; const jejak = [];
function ke(n, balik) { hentikan(); hapusKabar(); if (!balik && kini !== n) jejak.push(kini); kini = n; document.body.dataset.layar = n; tutupLembar(); LAYAR[n](); window.scrollTo(0, 0); }
window.__kembali = () => { if (!$('#sibuk').hidden) { if (batal) batal(); return true; } if (!$('#lembar').hidden) { tutupLembar(); return true; } if (kini === 'beranda') return false; const n = jejak.pop() || 'beranda'; ke(n === 'buat' && P && P.adegan.length ? 'beranda' : n, true); return true; };
function tutupLembar() { const l = $('#lembar'); if (l.hidden) return; l.hidden = true; l.innerHTML = ''; }
function lembar(html) { hapusKabar(); const l = $('#lembar'); l.hidden = false; l.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; l.onclick = (e) => { if (e.target === l) tutupLembar(); }; $$('[data-tutup]', l).forEach((b) => { b.onclick = tutupLembar; }); return l.firstChild; }
const atas = (judul, kanan = '') => `<div class="atas">${tbl('kembali', 'Kembali', 'data-kembali')}<h3>${aman(judul)}</h3>${kanan}</div>`;
document.addEventListener('click', (e) => { if (e.target.closest('[data-kembali]')) window.__kembali(); });
const pilihan = (nama, isi, kini) => `<div class="pilih" data-pilih="${nama}">${Object.entries(isi).map(([k, v]) => `<button data-n="${aman(k)}" aria-pressed="${String(k) === String(kini)}">${aman(v)}</button>`).join('')}</div>`;
function pasangPilihan(akar, f) { $$('[data-pilih]', akar).forEach((g) => { g.onclick = (e) => { const b = e.target.closest('[data-n]'); if (!b) return; $$('[data-n]', g).forEach((x) => x.setAttribute('aria-pressed', x === b)); f(g.dataset.pilih, b.dataset.n); }; }); }
const tumbuh = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

async function lukis(k, proyek, i, lebar) { const [w, h] = UKURAN[proyek.rasio] || UKURAN['9:16']; k.width = lebar; k.height = Math.round(lebar * h / w); const pr = { ...proyek, takarir: false }, g = S.garisWaktu(pr), m = new Mesin(k, pr, g); await m.siapkan(); const s = g.adegan[i]; if (s) m.gambar(s.mulai + (s.selesai - s.mulai) * .85); return k; }
/* ---------- tokoh ---------- */
const { TOKOH } = window.TokohRupa;
window.ambilTokoh = (id) => bacaJson(id + '.json', null);
const tokohUnggahan = () => { let d = []; try { d = JSON.parse(R.daftarBerkas('t-')); } catch { /* kosong */ } return d.map((n) => { const x = bacaJson(n, null); return x && x.gambar ? { id: n.replace('.json', ''), nama: x.nama, mini: x.mini } : null; }).filter(Boolean); };
function bagianTokoh() { return `<h2>Tokoh</h2><p class="redup">Opsional. Mulutnya bergerak mengikuti VO.</p><div id="tk"></div>`; }
function pasangTokoh(berubah) {
  const w = $('#tk'); const tampil = () => {
    const kini = P.tokoh || 'auto', kartu = (id, isi, nama, ket) => `<button class="tkh" data-t="${aman(id)}" aria-pressed="${id === kini}"><span class="gbr">${isi}</span><b>${aman(nama)}</b>${ket ? `<i>${ket}</i>` : ''}</button>`;
    w.innerHTML = `<div class="tokoh">${kartu('auto', ikon('ulang'), 'Otomatis', 'Cuma di gaya stickman')}${kartu('tanpa', ikon('tutup'), 'Tanpa tokoh', '')}<button class="tkh" id="ut"><span class="gbr">${ikon('tambah')}</span><b>Upload</b><i>Karakter sendiri</i></button>${tokohUnggahan().map((x) => kartu(x.id, /^data:image\/(png|webp);base64,[\w+/=]+$/.test(x.mini || '') ? `<img alt="" src="${x.mini}">` : '', x.nama, 'Punya kamu')).join('')}${Object.entries(TOKOH).map(([k, o]) => kartu(k, `<img alt="" loading="lazy" src="contoh/tokoh-${k}.webp">`, o.nama, o.ket)).join('')}</div>
      ${kini !== 'tanpa' ? `<label class="lb">Posisi tokoh</label>${pilihan('sisi', { kiri: 'Kiri', kanan: 'Kanan' }, P.sisiTokoh || 'kiri')}` : ''}${kini.startsWith('t-') ? `<div class="pilih" style="margin-top:12px"><button class="kedua" id="et">${ikon('pena')}Atur mulut</button><button class="kedua bahaya" id="ht">${ikon('hapus')}Hapus karakter</button></div>` : ''}`;
    $('.tokoh', w).onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; P.tokoh = b.dataset.t; tampil(); berubah(); }; pasangPilihan(w, (n, v) => { P.sisiTokoh = v; berubah(); });
    $('#ut').onclick = () => unggahTokoh(null, (id) => { P.tokoh = id; tampil(); berubah(); }); const e = $('#et'); if (e) e.onclick = () => unggahTokoh(kini, () => { tampil(); berubah(); });
    const h = $('#ht'); if (h) h.onclick = () => { const l = lembar(`<div class="atas"><h3>Hapus karakter ini?</h3></div><p>Video yang sudah disimpan tetap ada. Proyek yang memakai karakter ini akan tampil tanpa tokoh.</p><div class="pilih" style="margin-top:20px"><button class="kedua" data-tutup>Jangan hapus</button><button class="kedua bahaya" id="yh">Hapus</button></div>`); $('#yh', l).onclick = () => { R.hapusBerkas(kini + '.json'); P.tokoh = 'auto'; tutupLembar(); tampil(); berubah(); }; };
  }; tampil();
}
/* Baca gambar pilihan pengguna, kecilkan, dan buang tepi kosong. Hasilnya selalu PNG buatan sendiri. */
async function bacaGambar(f) { if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type)) throw new Error('Pakai gambar PNG, JPG, atau WebP.'); if (f.size > 25e6) throw new Error('Gambarnya terlalu besar. Maksimal 25 MB.'); let b; try { b = await createImageBitmap(f); } catch { throw new Error('Gambarnya tidak bisa dibuka.'); } const s = Math.min(1, 900 / Math.max(b.width, b.height)), k = document.createElement('canvas'); k.width = Math.max(1, Math.round(b.width * s)); k.height = Math.max(1, Math.round(b.height * s)); const c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, k.width, k.height); return k; }
function hapusLatar(k) { // hapus warna polos yang menyambung dari tepi gambar
  const w = k.width, h = k.height, c = k.getContext('2d'), im = c.getImageData(0, 0, w, h), d = im.data, sudut = [0, w - 1, (h - 1) * w, h * w - 1].map((i) => i * 4); if (sudut.some((i) => d[i + 3] < 20)) return false;
  const r = [0, 1, 2].map((q) => sudut.map((i) => d[i + q]).sort((a, b) => a - b)[1]), jauh = (i) => Math.abs(d[i * 4] - r[0]) + Math.abs(d[i * 4 + 1] - r[1]) + Math.abs(d[i * 4 + 2] - r[2]); if (sudut.filter((i) => jauh(i / 4) < 60).length < 3) return false;
  const lihat = new Uint8Array(w * h), antre = []; const coba = (i) => { if (!lihat[i] && jauh(i) < 66) { lihat[i] = 1; antre.push(i); } }; for (let x = 0; x < w; x++) { coba(x); coba((h - 1) * w + x); } for (let y = 0; y < h; y++) { coba(y * w); coba(y * w + w - 1); }
  while (antre.length) { const i = antre.pop(), x = i % w; if (x) coba(i - 1); if (x < w - 1) coba(i + 1); if (i >= w) coba(i - w); if (i < w * (h - 1)) coba(i + w); }
  for (let i = 0; i < w * h; i++) if (lihat[i]) d[i * 4 + 3] = 0; else { const x = i % w, dekat = (x && lihat[i - 1]) || (x < w - 1 && lihat[i + 1]) || (i >= w && lihat[i - w]) || (i < w * (h - 1) && lihat[i + w]); if (dekat) d[i * 4 + 3] = Math.min(d[i * 4 + 3], Math.max(70, Math.min(255, jauh(i) * 1.6))); } c.putImageData(im, 0, 0); return true;
}
function kotakIsi(k) { const w = k.width, h = k.height, d = k.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, x = -1, y = -1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 24) { if (i < a) a = i; if (i > x) x = i; if (j < b) b = j; if (j > y) y = j; } return x < 0 ? [0, 0, w, h] : [a, b, x - a + 1, y - b + 1]; }
function potong(k, [x, y, w, h]) { const q = document.createElement('canvas'), s = Math.min(1, 700 / Math.max(w, h)); q.width = Math.max(1, Math.round(w * s)); q.height = Math.max(1, Math.round(h * s)); q.getContext('2d').drawImage(k, x, y, w, h, 0, 0, q.width, q.height); return q; }
function unggahTokoh(id, selesai) {
  const lama = id ? bacaJson(id + '.json', null) : null, D = { nama: lama ? lama.nama : '', mulut: lama ? { ...lama.mulut } : { x: .5, y: .34, w: .16, tutup: '' }, pakaiTutup: lama ? !!lama.mulut.tutup : true, im: null, im2: null, mentah: null, mentah2: null, buang: true }; let jalan = true;
  const l = lembar(`<div class="atas"><h3>${id ? 'Atur karakter' : 'Upload karakter'}</h3>${tbl('tutup', 'Tutup', 'data-tutup')}</div><p class="redup">Paling bagus: gambar kartun atau maskot yang menghadap depan, badan utuh, latar polos. Kalau gambarnya orang sungguhan, pastikan orangnya mengizinkan.</p>
    <div class="pilih" style="margin:14px 0"><label class="kedua berkas">${ikon('gambar')}${id ? 'Ganti gambar' : 'Pilih gambar'}<input type="file" id="f1" accept="image/png,image/jpeg,image/webp"></label></div>
    <div id="atm" hidden><div class="panggung"><canvas id="km" width="640" height="640"></canvas></div><p class="redup" style="text-align:center;margin-top:8px" id="pt2">Geser lingkaran ke mulut karakternya.</p>
      <div id="am"><label class="lb" for="um">Ukuran mulut</label><input type="range" id="um" min="4" max="60"><label class="saklar">Tutupi mulut asli di gambar<input type="checkbox" id="tm"></label></div><div id="lbl"><label class="saklar">Hapus latar polos<input type="checkbox" id="bl" checked></label><p class="redup" style="margin-top:8px">Matikan kalau ada bagian karakter yang ikut hilang.</p></div>
      <h2>Gambar mulut terbuka</h2><p class="redup">Opsional, hasilnya paling rapi. Upload gambar yang sama persis tapi mulutnya terbuka, nanti dua gambar itu bergantian mengikuti VO.</p><div class="pilih" style="margin-top:12px"><label class="kedua berkas">${ikon('gambar')}<span id="t2">Pilih gambar kedua</span><input type="file" id="f2" accept="image/png,image/jpeg,image/webp"></label><button class="kedua" id="x2" hidden>Lepas gambar kedua</button></div>
      <label class="lb" for="nt">Nama karakter</label><input class="isian" id="nt" maxlength="24" value="${aman(D.nama)}"><button class="utama" id="st2" style="margin-top:18px">Simpan karakter</button></div>`);
  const k = $('#km', l), c = k.getContext('2d'); let geser = false;
  const warnaKulit = () => { if (!D.im) return ''; const g = D.im.getContext('2d'), w = D.im.width, h = D.im.height, m = D.mulut, t = []; for (const [dx, dy] of [[-.95, 0], [.95, 0], [-.7, -.5], [.7, -.5], [-.7, .55], [.7, .55], [0, .75]]) { const x = Math.round((m.x + dx * m.w) * w), y = Math.round(m.y * h + dy * m.w * w); if (x < 0 || y < 0 || x >= w || y >= h) continue; const p = g.getImageData(x, y, 1, 1).data; if (p[3] > 200) t.push([...p]); } if (!t.length) return ''; t.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); const q = t[t.length >> 1]; return `rgb(${q[0]},${q[1]},${q[2]})`; };
  const segar = () => { D.mulut.tutup = D.pakaiTutup && !D.im2 ? warnaKulit() : ''; $('#am', l).hidden = !!D.im2; $('#x2', l).hidden = !D.im2; $('#t2', l).textContent = D.im2 ? 'Ganti gambar kedua' : 'Pilih gambar kedua'; $('#pt2', l).textContent = D.im2 ? 'Dua gambar bergantian mengikuti suara.' : 'Geser lingkaran ke mulut karakternya.'; };
  const olahUlang = () => { if (!D.mentah) return; const salin = (x) => { const q = document.createElement('canvas'); q.width = x.width; q.height = x.height; q.getContext('2d', { willReadFrequently: true }).drawImage(x, 0, 0); return q; }, a = salin(D.mentah), b = D.mentah2 && salin(D.mentah2); if (D.buang) { hapusLatar(a); if (b) hapusLatar(b); } const q = kotakIsi(a); D.im = potong(a, q); D.asal = { rasio: a.width / a.height, q: [q[0] / a.width, q[1] / a.height, q[2] / a.width, q[3] / a.height], buang: D.buang }; if (b) { const s = b.width / a.width, s2 = b.height / a.height; D.im2 = potong(b, [q[0] * s, q[1] * s2, q[2] * s, q[3] * s2]); } else D.im2 = null; segar(); };
  const tampil = () => { $('#atm', l).hidden = false; $('#um', l).value = D.mulut.w * 100; $('#tm', l).checked = D.pakaiTutup; segar(); };
  const ukuran = () => { const t = Math.min(600, 560 * D.im.height / D.im.width); return { t, w: t * D.im.width / D.im.height, y: 620 }; };
  const lukisan = (w) => { if (!jalan || !k.isConnected) { jalan = false; return; } if (D.im) { const t = w / 1000, S = { ...window.TokohRupa.bentukMulut({ bicara: true }, t), t, eks: 'netral', nafas: 0 }, u = ukuran(); if (geser) S.buka = .5; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 640); c.translate(320, u.y); window.TokohRupa.gambarUnggahan(c, { im: D.im, im2: D.im2, mulut: D.mulut }, S, u.t); if (!D.im2) { c.strokeStyle = '#0D4A31'; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.arc((D.mulut.x - .5) * u.w, (D.mulut.y - 1) * u.t, Math.max(26, D.mulut.w * u.w * .72), 0, 7); c.stroke(); c.setLineDash([]); } } requestAnimationFrame(lukisan); };
  const pindah = (e) => { if (!D.im || D.im2) return; const b = k.getBoundingClientRect(), u = ukuran(); D.mulut.x = Math.min(1, Math.max(0, ((e.clientX - b.left) / b.width * 640 - 320) / u.w + .5)); D.mulut.y = Math.min(1, Math.max(0, ((e.clientY - b.top) / b.height * 640 - u.y) / u.t + 1)); };
  k.onpointerdown = (e) => { geser = true; k.setPointerCapture(e.pointerId); D.mulut.tutup = ''; pindah(e); }; k.onpointermove = (e) => { if (geser) pindah(e); }; k.onpointerup = k.onpointercancel = () => { geser = false; segar(); };
  const ambil = (kunci) => async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const g = await bacaGambar(f); if (kunci === 'mentah2' && !D.mentah && D.asal) { if (Math.abs(g.width / g.height - D.asal.rasio) > .06) throw new Error('Ukuran gambar kedua harus sama dengan yang pertama.'); if (D.asal.buang) hapusLatar(g); const q = D.asal.q; D.im2 = potong(g, [q[0] * g.width, q[1] * g.height, q[2] * g.width, q[3] * g.height]); tampil(); return; } if (kunci === 'mentah2' && D.mentah && Math.abs(g.width / g.height - D.mentah.width / D.mentah.height) > .06) throw new Error('Ukuran gambar kedua harus sama dengan yang pertama.'); D[kunci] = g; if (kunci === 'mentah') { D.mentah2 = null; D.buang = $('#bl', l).checked; } $('#lbl', l).hidden = false; olahUlang(); tampil(); } catch (x) { kabar(x.message); } };
  $('#f1', l).onchange = ambil('mentah'); $('#f2', l).onchange = ambil('mentah2'); $('#x2', l).onclick = () => { D.mentah2 = null; D.im2 = null; segar(); }; $('#um', l).oninput = (e) => { D.mulut.w = e.target.value / 100; segar(); }; $('#tm', l).onchange = (e) => { D.pakaiTutup = e.target.checked; segar(); }; $('#bl', l).onchange = (e) => { D.buang = e.target.checked; olahUlang(); };
  $('#st2', l).onclick = () => { if (!D.im) return; segar(); const m = document.createElement('canvas'), s = Math.min(150 / D.im.width, 180 / D.im.height); m.width = 160; m.height = 190; m.getContext('2d').drawImage(D.im, 80 - D.im.width * s / 2, 185 - D.im.height * s, D.im.width * s, D.im.height * s); const n = id || 't-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), g = R.simpanBerkas(n + '.json', JSON.stringify({ nama: $('#nt', l).value.trim() || 'Karakterku', gambar: D.im.toDataURL('image/png'), terbuka: D.im2 ? D.im2.toDataURL('image/png') : '', mulut: D.mulut, asal: D.asal || null, mini: m.toDataURL('image/png'), diubah: Date.now() })); if (g) return kabar(g); jalan = false; tutupLembar(); selesai(n); kabar('Karakter tersimpan.'); };
  if (lama) { const muat = (src) => new Promise((ok) => { if (!src) return ok(null); const im = new Image(); im.onload = () => { const q = document.createElement('canvas'); q.width = im.width; q.height = im.height; q.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); ok(q); }; im.onerror = () => ok(null); im.src = src; }); (async () => { D.im = await muat(lama.gambar); D.im2 = await muat(lama.terbuka); D.asal = lama.asal || { rasio: D.im.width / D.im.height, q: [0, 0, 1, 1], buang: true }; $('#lbl', l).hidden = true; if (D.im && l.isConnected) tampil(); })(); }
  requestAnimationFrame(lukisan);
}
const COCOK = { cara: ['lab', 'stikpapan', 'isometrik3d', 'spidol', 'denah', 'minimalis', 'pulpen', 'kaca', 'holo', 'kapur'], fakta: ['guntingan', 'stik', 'kartun', 'dunia2d', 'komik', 'stikanime', 'antariksa', 'mozaik', 'hurufbesar', 'plastisin', 'koran'], cerita: ['dongeng', 'stikkartun', 'dunia2d', 'stikchibi', 'lipat', 'stiksiluet', 'catair', 'krayon', 'bayang', 'plastisin', 'bordir'], promosi: ['lapak', 'komikvektor', 'stik3d', 'stikneon', 'isometrik', 'hurufbesar', 'neon', 'kaca', 'komik', 'balok', 'duawarna'], sejarah: ['arsip', 'peta', 'batik', 'stikklasik', 'koran', 'cukil', 'bisu', 'bayang', 'mozaik'] };
const urutGaya = (kini, jenis) => [...new Set([kini, ...(COCOK[jenis] || []), ...Object.keys(GAYA)])].filter((k) => GAYA[k]);
function kisiGaya(kini, jenis) { return `<div class="kel" role="group" aria-label="Kelompok gaya">${Object.entries(window.KELOMPOK).map(([k, n]) => `<button data-kel="${k}" aria-pressed="${k === 'semua'}">${n}</button>`).join('')}</div><div class="kisigaya ringkas" data-pilih="gaya">${urutGaya(kini, jenis).map((k) => `<button class="gy" data-n="${k}" aria-pressed="${k === kini}"><img src="contoh/${k}.webp" alt="" loading="lazy" width="198" height="352"><b>${GAYA[k].nama}</b><span>${GAYA[k].ket}</span></button>`).join('')}</div><button class="kedua" id="sg">Lihat semua ${Object.keys(GAYA).length} gaya</button>`; }
function pasangKisi() {
  const w = $('.kisigaya'), sg = $('#sg'); sg.onclick = () => { w.classList.remove('ringkas'); sg.hidden = true; };
  $('.kel').onclick = (e) => { const b = e.target.closest('[data-kel]'); if (!b) return; const k = b.dataset.kel; $$('[data-kel]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('.gy').forEach((x) => { x.hidden = k !== 'semua' && GAYA[x.dataset.n].kel !== k; }); w.classList.toggle('ringkas', k === 'semua'); sg.hidden = k !== 'semua'; };
}
function aturUlangGaya(kini, jenis) { const w = $('.kisigaya'); for (const k of urutGaya(kini, jenis)) { const b = $(`.gy[data-n="${k}"]`, w); b.setAttribute('aria-pressed', k === kini); w.append(b); } }

/* ---------- layar ---------- */
const LAYAR = {
  beranda() {
    P = null; jejak.length = 0; const d = daftar();
    layar.innerHTML = `<div class="atas"><div class="merek">QUEEN <i>MOTION</i></div>${tbl('atur', 'Pengaturan', 'id="ba"')}</div>
      <section class="mulai"><h1>Mau bikin video soal apa?</h1><textarea id="ide" maxlength="1500" aria-label="Ide video" placeholder="Contoh: kenapa kulkas bisa dingin?"></textarea><button class="utama lecut" id="lanjut">Lanjut</button></section>
      <h2>Video kamu</h2>${d.length ? d.map((p) => `<button class="proyek" data-id="${aman(p.id)}">${/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.mini || '') ? `<img alt="" src="${p.mini}">` : '<span class="kosong"></span>'}<div><b>${aman(p.judul || p.ide)}</b><span class="redup">${p.video ? 'Sudah disimpan' : 'Belum disimpan'}, ${new Date(p.diubah).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</span></div></button>`).join('') : '<p class="redup" style="margin-bottom:14px">Belum ada video. Mau lihat hasilnya dulu? Buka contoh, tanpa kunci Gemini.</p>'}
      <button class="kedua" id="contoh" style="margin-top:16px">Buka video contoh</button>`;
    $('#ba').onclick = () => ke('atur'); $('#lanjut').onclick = () => { const i = $('#ide').value.trim(); if (i.length < 4) { kabar('Tulis idenya dulu.'); $('#ide').focus(); return; } P = baru({ ide: i, judul: '' }); ke('buat'); };
    $('#contoh').onclick = () => { const c = T.rapikan(T.CONTOH); P = baru({ ...c, jenis: 'cara', gaya: 'guntingan', pakaiSuara: false, contoh: true }); simpanProyek(); miniatur(); ke('video'); };
    $$('.proyek').forEach((b) => { b.onclick = () => { P = { ...baru({}), ...bacaJson('p-' + b.dataset.id + '.json', {}) }; ke(P.adegan.length ? (P.video || P.contoh ? 'video' : 'naskah') : 'buat'); }; });
  },
  buat() {
    layar.innerHTML = `${atas('Atur video')}<p>${aman(P.ide)}</p><h2>Jenis video</h2>${pilihan('jenis', Object.fromEntries(Object.entries(JENIS).map(([k, v]) => [k, v.nama])), P.jenis)}
      <h2>Gaya gambar</h2>${kisiGaya(P.gaya, P.jenis)}<h2>Panjang</h2>${pilihan('detik', { 20: '20 detik', 30: '30 detik', 45: '45 detik', 60: '1 menit', 90: '1,5 menit' }, P.detik)}
      <h2>Bentuk layar</h2>${pilihan('rasio', { '9:16': 'Tegak', '16:9': 'Lebar', '1:1': 'Persegi' }, P.rasio)}<h2>Bahasa</h2>${pilihan('bahasa', { id: 'Indonesia', en: 'Inggris' }, P.bahasa)}
      ${bagianTokoh()}<h2>Narator (VO)</h2>${pilihan('suara', { ...SUARA, '': 'Tanpa VO' }, P.pakaiSuara ? P.suara : '')}
      <div class="bawah"><div><button class="kedua" id="tulis">Tulis naskah dulu</button><button class="utama lecut" id="auto">${ikon('putar')}Generate video</button></div></div>`;
    pasangPilihan(layar, (n, v) => { if (n === 'suara') { P.pakaiSuara = !!v; if (v) P.suara = v; return; } P[n] = n === 'detik' ? +v : v; if (n === 'jenis') { P.gaya = JENIS[v].gaya; P.musik = JENIS[v].musik; aturUlangGaya(P.gaya, v); } }); pasangKisi(); pasangTokoh(() => {});
    $('#tulis').onclick = () => tulisNaskah(P, () => {}); $('#auto').onclick = () => tulisNaskah(P, () => hasilkan(P));
  },
  naskah() {
    const kata = P.adegan.reduce((s, a) => s + a.narasi.split(/\s+/).length, 0);
    layar.innerHTML = `${atas(P.judul, tbl('hapus', 'Hapus video', 'id="hp"'))}<p class="redup" id="info">${P.adegan.length} adegan, kira-kira ${Math.round(kata / 2.45)} detik. Klik teks untuk mengubah.</p>
      ${P.cek && P.cek.length ? `<div class="cek"><h3>Cek dulu sebelum lanjut</h3><p class="redup">AI bisa salah. Pastikan hal ini benar:</p><ul>${P.cek.map((c) => `<li>${aman(c)}</li>`).join('')}</ul></div>` : '<div style="height:14px"></div>'}
      <div id="ad"></div><button class="kedua" id="tmb">${ikon('tambah')}Tambah adegan</button>
      <h2>Narator (VO)</h2>${pilihan('suara', { ...SUARA, '': 'Tanpa VO' }, P.pakaiSuara ? P.suara : '')}
      <div class="bawah"><div><button class="kedua" id="lj"></button><button class="utama lecut" id="gv">${ikon('putar')}Generate video</button></div></div>`;
    const tombol = () => { $('#lj').innerHTML = !P.pakaiSuara || suaraCocok() ? 'Pratinjau' : ikon('suara') + 'Generate VO'; };
    const gambarDaftar = async () => {
      const w = $('#ad'); w.innerHTML = P.adegan.map((a, i) => `<article class="adegan" data-i="${i}"><canvas></canvas><div class="kanan"><textarea class="jdl" rows="1" maxlength="70" aria-label="Judul adegan ${i + 1}">${aman(a.judul)}</textarea><textarea rows="2" maxlength="600" aria-label="Narasi adegan ${i + 1}">${aman(a.narasi)}</textarea></div><div class="alat"><button class="kedua" data-a="ubah">${ikon('gambar')}Ubah gambar</button>${tbl('naik', 'Pindah ke atas', `data-a="naik" ${i ? '' : 'disabled style="opacity:.25"'}`)}${tbl('turun', 'Pindah ke bawah', `data-a="turun" ${i < P.adegan.length - 1 ? '' : 'disabled style="opacity:.25"'}`)}${tbl('hapus', 'Hapus adegan', 'data-a="hapus"')}</div></article>`).join('');
      $$('textarea', w).forEach(tumbuh); tombol(); const ks = $$('canvas', w); for (let i = 0; i < ks.length; i++) { if (!ks[i].isConnected) return; await lukis(ks[i], P, i, 184); }
    };
    let tunda; $('#ad').oninput = (e) => { const i = +e.target.closest('.adegan').dataset.i, a = P.adegan[i]; if (e.target.classList.contains('jdl')) { a.judul = e.target.value.replace(/\s+/g, ' '); tumbuh(e.target); clearTimeout(tunda); tunda = setTimeout(() => { const k = $$('#ad canvas')[i]; if (k) lukis(k, P, i, 184); }, 350); } else { a.narasi = e.target.value; tumbuh(e.target); } P.video = null; simpanProyek(); tombol(); };
    $('#ad').onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const i = +b.closest('.adegan').dataset.i, A = P.adegan; if (b.dataset.a === 'ubah') return ubahAdegan(i, gambarDaftar); if (b.dataset.a === 'hapus') { if (A.length <= 2) return kabar('Minimal dua adegan.'); A.splice(i, 1); } if (b.dataset.a === 'naik' && i) [A[i - 1], A[i]] = [A[i], A[i - 1]]; if (b.dataset.a === 'turun' && i < A.length - 1) [A[i + 1], A[i]] = [A[i], A[i + 1]]; P.video = null; simpanProyek(); gambarDaftar(); };
    $('#tmb').onclick = () => { if (P.adegan.length >= 14) return kabar('Maksimal 14 adegan.'); P.adegan.splice(P.adegan.length - 1, 0, T.rapikanAdegan({ tata: 'sorot', judul: 'Judul baru', narasi: 'Tulis narasinya di sini.', objek: [{ gambar: 'sparkles', label: '' }] })); simpanProyek(); gambarDaftar(); };
    pasangPilihan(layar, (n, v) => { P.pakaiSuara = !!v; if (v) P.suara = v; P.video = null; simpanProyek(); tombol(); });
    $('#hp').onclick = () => hapusProyek(); const kosong = () => P.adegan.some((a) => !a.narasi.trim()) && (kabar('Ada narasi yang kosong. Isi atau hapus adegannya.'), true); $('#gv').onclick = () => { if (!kosong()) hasilkan(P); }; $('#lj').onclick = () => { if (kosong()) return; if (!P.pakaiSuara || suaraCocok()) return ke('video'); buatSuara(() => ke('video')); }; gambarDaftar();
  },
  async video() {
    const [w, h] = UKURAN[P.rasio] || UKURAN['9:16'], pr = P;
    layar.innerHTML = `${atas(P.judul, tbl('pena', 'Ubah naskah', 'id="nk"'))}<div class="kiri"><div class="putar"><canvas id="kv" width="${w}" height="${h}"></canvas><button id="pt" aria-label="Putar atau jeda"><span>${ikon('putar')}</span></button></div><input type="range" id="gs" min="0" max="1000" value="0" aria-label="Posisi video"></div><div class="kanan2">
      <div id="jd"></div><h2>Narator (VO)</h2>${pilihan('suara', { ...SUARA, '': 'Tanpa VO' }, P.pakaiSuara ? P.suara : '')}<div id="vo"></div>${bagianTokoh()}<h2>Gaya gambar</h2>${kisiGaya(P.gaya, P.jenis)}<h2>Musik</h2>${pilihan('musik', Object.fromEntries(Object.entries(S.MUSIK).map(([k, m]) => [k, m.nama])), P.musik)}
      <label class="lb" for="vm">Volume musik</label><input type="range" id="vm" min="0" max="100" value="${P.volMusik}">
      <label class="saklar">Teks narasi di layar<input type="checkbox" data-s="takarir" ${P.takarir ? 'checked' : ''}></label><label class="saklar">Efek suara<input type="checkbox" data-s="efek" ${P.efek ? 'checked' : ''}></label></div>
      <div class="bawah"><div><button class="utama lecut" id="sv">${ikon('putar')}Generate video</button></div></div>`;
    const statusVo = () => { const ada = suaraCocok(); $('#vo').innerHTML = !P.pakaiSuara ? '<p class="redup" style="margin-top:10px">Videonya cuma pakai musik dan teks.</p>' : ada ? '<p class="redup" style="margin-top:10px">VO sudah jadi. Putar videonya untuk mendengar.</p>' : `<button class="kedua" id="gvo" style="margin-top:12px">${ikon('suara')}Generate VO</button><p class="redup" style="margin-top:8px">VO belum dibuat. Generate video juga akan membuatnya.</p>`; const b = $('#gvo'); if (b) b.onclick = () => buatSuara(() => ke('video', true)); }; statusVo();
    kartuJadi(); pasangKisi(); pasangTokoh(() => { berubah(); miniatur(); }); $('#nk').onclick = () => { jejak.length = 0; jejak.push('beranda'); ke('naskah', true); };
    const berubah = (ulang) => { P.video = null; simpanProyek(); kartuJadi(); siapPutar(ulang); };
    pasangPilihan(layar, (n, v) => { if (n === 'suara') { P.pakaiSuara = !!v; if (v) P.suara = v; berubah(); statusVo(); return; } P[n] = v; berubah(); if (n === 'gaya') miniatur(); }); $('#vm').onchange = (e) => { P.volMusik = +e.target.value; berubah(); }; $$('[data-s]').forEach((x) => { x.onchange = () => { P[x.dataset.s] = x.checked; berubah(); }; });
    $('#pt').onclick = () => (pemutar && pemutar.jalan ? jedaPutar() : putar()); $('#gs').oninput = (e) => { if (!pemutar) return; jedaPutar(); pemutar.pos = e.target.value / 1000 * pemutar.garis.total; pemutar.mesin.gambar(pemutar.pos); }; $('#sv').onclick = () => simpanVideo(pr); siapPutar();
  },
  atur() {
    const ada = R.adaKunci();
    layar.innerHTML = `${atas('Pengaturan')}<h2 style="margin-top:8px">Kunci Gemini</h2><p class="redup">${ada ? 'Kunci sudah tersimpan terenkripsi di laptop ini.' : 'Dipakai untuk menulis naskah dan membuat suara. Kuncinya gratis dari Google dan hanya disimpan di laptop ini.'} Di paket gratis, Google boleh memakai isi permintaanmu untuk mengembangkan produknya. Jangan tulis data rahasia.</p>
      <label class="lb" for="kc">${ada ? 'Ganti kunci' : 'Tempel kunci'}</label><input class="isian" id="kc" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="pilih" style="margin-top:12px"><button class="kedua" id="sk">Simpan kunci</button><button class="kedua" id="ak">Ambil kunci di Google</button>${ada ? '<button class="kedua bahaya" id="hk">Hapus kunci</button>' : ''}</div>
      <h2>Merek kamu</h2><label class="lb" for="td" style="margin-top:0">Nama akun di video</label><input class="isian" id="td" maxlength="28" placeholder="@akunkamu" value="${aman(atur.tanda)}"><label class="lb" for="aj">Ajakan di adegan terakhir</label><input class="isian" id="aj" maxlength="40" placeholder="Kosongkan untuk ditulis AI" value="${aman(atur.ajakan)}">
      <h2>Kualitas</h2>${pilihan('hd', { 0: '720p, lebih cepat', 1: '1080p, lebih tajam' }, atur.hd ? 1 : 0)}
      <details><summary>Lanjutan: nama model Gemini</summary><p class="redup">Isi bila Google mengganti nama modelnya. Kosong berarti pakai bawaan.</p><label class="lb" for="mn">Model naskah</label><input class="isian" id="mn" placeholder="${T.MODEL_AWAL.naskah[0]}" value="${aman(atur.modelNaskah)}"><label class="lb" for="ms">Model suara</label><input class="isian" id="ms" placeholder="${T.MODEL_AWAL.suara[0]}" value="${aman(atur.modelSuara)}"></details>
      <details><summary>Lisensi sumber terbuka</summary><p class="redup">Gambar: Fluent Emoji (Microsoft, MIT). Ikon: Phosphor Icons (MIT). Huruf: Gabarito, Alegreya, Patrick Hand, Pixelify Sans, Bangers, Playfair Display, Anton, Chakra Petch, dan Fredoka (SIL Open Font License 1.1). Musik dan efek suara dibuat oleh aplikasi ini.</p><button class="kedua" id="ls" style="margin-top:10px">Baca teks lisensi</button></details><p class="redup" style="margin-top:24px">Versi ${aman(R.versi())}</p>`;
    $('#sk').onclick = () => { const g = pasangKunci($('#kc').value); kabar(g || 'Kunci tersimpan.'); if (!g) LAYAR.atur(); };
    $('#ak').onclick = () => R.bukaTautan('https://aistudio.google.com/apikey'); if (ada) $('#hk').onclick = () => { R.hapusKunci(); LAYAR.atur(); kabar('Kunci dihapus.'); };
    for (const [id, n] of [['td', 'tanda'], ['aj', 'ajakan'], ['mn', 'modelNaskah'], ['ms', 'modelSuara']]) $('#' + id).oninput = (e) => { atur[n] = n.startsWith('model') ? e.target.value.replace(/[^\w.-]/g, '') : e.target.value.trim(); simpanAtur(); }; pasangPilihan(layar, (n, v) => { atur.hd = v === '1'; simpanAtur(); });
    $('#ls').onclick = () => { lembar(`<div class="atas"><h3>Lisensi</h3>${tbl('tutup', 'Tutup', 'data-tutup')}</div><pre>${aman(R.lisensi())}</pre>`); };
  },
};

/* ---------- mengubah gambar adegan ---------- */
const svgGambar = (n) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + (window.GAMBAR[n] || '') + '</svg>');
function ubahAdegan(i, selesai) {
  const a = P.adegan[i], tampil = () => {
    const graf = a.tata === 'grafik'; const l = lembar(`<div class="atas"><h3>Gambar adegan ${i + 1}</h3>${tbl('tutup', 'Tutup', 'data-tutup')}</div>${pilihan('tata', NAMA_TATA, a.tata)}${a.tata === 'suasana' ? `<label class="lb">Tempat</label>${pilihan('tempat', NAMA_TEMPAT, a.tempat)}` : ''}
      ${a.tata === 'angka' ? `<label class="lb" for="an">Angka</label><input class="isian" id="an" inputmode="decimal" value="${a.angka || ''}">` : ''}${a.tata === 'angka' || graf ? `<label class="lb" for="st">Satuan</label><input class="isian" id="st" maxlength="30" value="${aman(a.satuan)}">` : ''}
      ${P.tokoh !== 'tanpa' ? `<label class="lb">Ekspresi tokoh</label>${pilihan('ekspresi', NAMA_EKSPRESI, a.ekspresi || 'netral')}` : ''}<label class="lb">${graf ? 'Data' : 'Isi gambar'}</label>${graf ? a.data.map((d, n) => `<div class="obj" data-o="${n}"><input class="isian" data-k="label" maxlength="32" aria-label="Nama data" value="${aman(d.label)}"><input class="isian" data-k="nilai" inputmode="decimal" aria-label="Nilai" style="max-width:110px" value="${d.nilai}">${tbl('hapus', 'Hapus', 'data-h')}</div>`).join('') : a.objek.map((o, n) => `<div class="obj" data-o="${n}"><button data-g aria-label="Ganti gambar"><img alt="" src="${svgGambar(o.gambar)}"></button>${a.tata === 'waktu' ? `<input class="isian" data-k="waktu" maxlength="16" aria-label="Waktu" placeholder="Tahun" style="max-width:92px" value="${aman(o.waktu)}">` : ''}<input class="isian" data-k="label" maxlength="40" aria-label="Label" placeholder="Label" value="${aman(o.label)}">${tbl('hapus', 'Hapus', 'data-h')}</div>`).join('')}
      <div class="pilih"><button class="kedua" id="to">${ikon('tambah')}Tambah</button></div><button class="utama" data-tutup style="margin-top:20px">Selesai</button>`);
    const L = graf ? a.data : a.objek, simpan = () => { P.video = null; simpanProyek(); selesai(); }; pasangPilihan(l, (n, v) => { a[n] = v; if (n === 'tata' && v === 'grafik' && a.data.length < 2) a.data = [{ label: 'Satu', nilai: 10 }, { label: 'Dua', nilai: 20 }]; simpan(); tampil(); });
    const num = (s) => { const x = parseFloat(String(s).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
    $$('.obj', l).forEach((e) => { const n = +e.dataset.o; $$('[data-k]', e).forEach((x) => { x.onchange = () => { L[n][x.dataset.k] = x.dataset.k === 'nilai' ? num(x.value) : x.value.trim(); simpan(); }; }); $('[data-h]', e).onclick = () => { if (L.length <= (graf ? 2 : 1)) return kabar(graf ? 'Grafik butuh minimal dua data.' : 'Minimal satu gambar.'); L.splice(n, 1); simpan(); tampil(); }; const g = $('[data-g]', e); if (g) g.onclick = () => pilihGambar((v) => { if (v) { L[n].gambar = v; simpan(); } tampil(); }); });
    if ($('#an', l)) $('#an', l).onchange = (e) => { a.angka = num(e.target.value); simpan(); }; if ($('#st', l)) $('#st', l).onchange = (e) => { a.satuan = e.target.value.trim(); simpan(); };
    $('#to', l).onclick = () => { if (L.length >= (graf ? 5 : 4)) return kabar(`Maksimal ${graf ? 5 : 4}.`); if (graf) { L.push({ label: 'Baru', nilai: 10 }); simpan(); tampil(); } else pilihGambar((v) => { if (v) { L.push({ gambar: v, label: '', waktu: '' }); simpan(); } tampil(); }); };
  }; tampil();
}
function pilihGambar(f) {
  const semua = Object.keys(window.GAMBAR), l = lembar(`<div class="atas">${tbl('kembali', 'Batal', 'id="bt"')}<input class="isian" id="cr" type="search" placeholder="Cari: kucing, gunung, kopi" aria-label="Cari gambar"></div><div class="kisi"></div>`);
  const isi = () => { const kata = $('#cr', l).value.toLowerCase().trim().split(/\s+/).filter(Boolean), kun = kata.flatMap((k) => [k, ...((window.KAMUS[k] || '').split(' ').filter(Boolean))]), h = kun.length ? semua.map((n) => [n, kun.reduce((s, k) => s + (n === k ? 9 : n.split('-').includes(k) ? 4 : k.length > 2 && n.includes(k) ? 1 : 0), 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : semua.filter((_, i) => i % 11 === 0); $('.kisi', l).innerHTML = h.slice(0, 90).map((n) => `<button data-v="${n}" aria-label="${n.replace(/-/g, ' ')}"><img alt="" loading="lazy" src="${svgGambar(n)}"></button>`).join('') || '<p class="redup" style="grid-column:1/-1">Tidak ketemu. Coba kata lain atau kata bahasa Inggris.</p>'; };
  $('#cr', l).oninput = isi; $('#bt', l).onclick = () => f(null); $('.kisi', l).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) f(b.dataset.v); }; isi();
}
async function miniatur() { const p = P; try { const k = await lukis(document.createElement('canvas'), p, 0, 108); p.mini = k.toDataURL('image/jpeg', .7); R.simpanBerkas('p-' + p.id + '.json', JSON.stringify(p)); } catch { /* miniatur tidak wajib */ } }
function hapusProyek() { const l = lembar(`<div class="atas"><h3>Hapus video ini?</h3></div><p>Naskah dan suaranya hilang dari aplikasi. Video yang sudah disimpan tetap ada.</p><div class="pilih" style="margin-top:20px"><button class="kedua" data-tutup>Jangan hapus</button><button class="kedua bahaya" id="ya">Hapus</button></div>`); $('#ya', l).onclick = () => { R.hapusBerkas('p-' + P.id + '.json'); R.hapusBerkas('s-' + P.id + '.json'); ke('beranda', true); }; }

/* ---------- naskah, VO, lalu video ---------- */
const lama = {}; const detikSejak = (t) => Math.max(1, Math.round((Date.now() - t) / 1000)); const bacaDetik = (d) => (d < 60 ? `${d} detik` : `${Math.floor(d / 60)} menit ${d % 60} detik`);
function tulisNaskah(p, lalu) {
  if (butuhKunci(() => tulisNaskah(p, lalu))) return;
  jalankan(async () => { for (const n in lama) delete lama[n]; const t0 = Date.now(); const h = await gemini('naskah', T.permintaanNaskah(p), T.bacaNaskah, 'Menulis naskah', 'Gemini sedang menyusun cerita dan memilih gambarnya.'); lama.naskah = detikSejak(t0); sibuk(); Object.assign(p, h); P = p; simpanProyek(); miniatur(); jejak.length = 0; jejak.push('beranda'); ke('naskah', true); lalu(); });
}
function hasilkan(p) { const rekam = () => { ke('video', true); simpanVideo(P); }; if (p.pakaiSuara && !suaraCocok()) buatSuara(rekam); else rekam(); }

/* ---------- suara ---------- */
const sidik = () => { let h = 5381; for (const c of P.suara + '|' + P.jenis + '|' + P.adegan.map((a) => a.narasi.trim()).join('|')) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const suaraCocok = () => P.sidikSuara === sidik();
function buatSuara(lalu) { if (butuhKunci(() => buatSuara(lalu))) return; const p = P; jalankan(async () => { const t0 = Date.now(); const h = await gemini('suara', T.permintaanSuara(p), (j) => { const x = T.bacaSuara(j); S.bacaAudio(S.keBita(x.b64), x.mime); return x; }, 'Membuat VO', 'Narator sedang membacakan naskahmu.'); lama.VO = detikSejak(t0); const g = R.simpanBerkas('s-' + p.id + '.json', JSON.stringify(h)); if (g) throw new Error(g); P = p; P.sidikSuara = sidik(); P.video = null; simpanProyek(); sibuk(); lalu(); }); }
function muatSuara(p) { if (!p.pakaiSuara || p.sidikSuara !== sidik()) return null; const h = bacaJson('s-' + p.id + '.json', null); return h ? S.bacaAudio(S.keBita(h.b64), h.mime) : null; }

/* ---------- pemutar ---------- */
let ac = null, giliran = 0, campurTerakhir = null;
function campurSekali(p, garis, s) { const kunci = JSON.stringify([p.id, s ? p.sidikSuara : '', p.musik, p.volMusik, p.efek, garis.total, p.adegan.map((a) => [a.tata, a.objek.length, a.data.length])]); if (!campurTerakhir || campurTerakhir.kunci !== kunci) { const janji = S.campur(p, garis, s); campurTerakhir = { kunci, janji }; janji.catch(() => { campurTerakhir = null; }); } return campurTerakhir.janji; }
async function siapPutar() {
  hentikan(); const g0 = ++giliran, k = $('#kv'), p = berMerek(); if (!k) return; let s = null; try { s = muatSuara(P); } catch (e) { kabar(e.message); } const garis = S.garisWaktu(p, s), mesin = new Mesin(k, p, garis); await mesin.siapkan(); if (g0 !== giliran || !k.isConnected) return; const pm = { mesin, garis, pos: garis.adegan[0].selesai * .6, jalan: false, suara: s, p }; pemutar = pm; mesin.gambar(pm.pos); pm.pos = 0;
  pm.campuran = campurSekali(p, garis, s); pm.campuran.then(() => { pm.siap = true; }, () => {});
}
async function putar() {
  const pm = pemutar; if (!pm || pm.jalan) return; pm.jalan = true; $('.putar').classList.add('jalan'); if (!pm.siap) kabar('Menyiapkan suara.'); ac = ac || new AudioContext(); await ac.resume(); let buf; try { buf = await pm.campuran; } catch { pm.jalan = false; return kabar('Suara gagal disiapkan.'); } if (pm !== pemutar || !pm.jalan) return; if (pm.pos >= pm.garis.total - .05) pm.pos = 0;
  pm.sumber = ac.createBufferSource(); pm.sumber.buffer = buf; pm.sumber.connect(ac.destination); pm.sumber.start(0, pm.pos); const t0 = ac.currentTime - pm.pos; const langkah = () => { if (pm !== pemutar || !pm.jalan) return; pm.pos = ac.currentTime - t0; if (pm.pos >= pm.garis.total) { jedaPutar(); pm.pos = 0; return; } pm.mesin.gambar(pm.pos); const g = $('#gs'); if (g) g.value = pm.pos / pm.garis.total * 1000; requestAnimationFrame(langkah); }; langkah();
}
function jedaPutar() { const pm = pemutar; if (!pm) return; pm.jalan = false; if (pm.sumber) { try { pm.sumber.stop(); } catch { /* sudah berhenti */ } pm.sumber = null; } const e = $('.putar'); if (e) e.classList.remove('jalan'); }
function hentikan() { jedaPutar(); pemutar = null; giliran++; }
window.__jeda = jedaPutar;

/* ---------- simpan video ---------- */
const saluran = new MessageChannel(); let lanjutkan = null; saluran.port1.onmessage = () => { const f = lanjutkan; lanjutkan = null; if (f) f(); }; const napas = () => new Promise((ok) => { lanjutkan = ok; saluran.port2.postMessage(0); });
const cekN = (g) => { if (g) throw new Error(g); };
/* Cara merekam, dari yang tercepat. Kalau satu cara gagal di perangkat ini, cara berikutnya dicoba otomatis. */
const webRekam = (nama, chip) => ({ nama, mulai: (w, h, f, b, k, suara) => PerekamWeb.mulai(w, h, f, b, k, suara, chip), gambar: (n) => PerekamWeb.gambar(n), selesai: async (nama) => simpanHasil(nama, await PerekamWeb.selesai()), batal: () => PerekamWeb.batal() });
async function simpanHasil(nama, isi) { return R.simpanVideo(nama, isi); }
const CARA = [webRekam('chip video', 'prefer-hardware'), webRekam('prosesor', 'prefer-software'),
];
function simpanVideo(p) {
  if (p.pakaiSuara && !suaraCocok()) return hasilkan(p); jedaPutar();
  jalankan(async () => {
    const t1 = Date.now(); let stop = false; const tahan = () => { stop = true; }, cekBatal = () => { if (stop) throw new Error('BATAL'); }; sibuk('Menyiapkan suara', 'Sebentar ya.'); batal = tahan;
    const pr = berMerek(), s = muatSuara(p), garis = S.garisWaktu(pr, s), kali = atur.hd ? (p.rasio === '1:1' ? 1.125 : 1.5) : 1, [w0, h0] = UKURAN[p.rasio] || UKURAN['9:16'], w = Math.round(w0 * kali / 2) * 2, h = Math.round(h0 * kali / 2) * 2, FPS = 30, total = Math.ceil(garis.total * FPS);
    const suara = await campurSekali(pr, garis, s), k = document.createElement('canvas'); k.width = w; k.height = h; const m = new Mesin(k, pr, garis); await m.siapkan(); cekBatal();
    const nama = (p.judul || 'video').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 50) || 'video'; let hasil = null, galat = 'Perangkat ini belum bisa merekam video.', pakai = '';
    for (const c of CARA) {
      try {
        if (!(await c.mulai(w, h, FPS, atur.hd ? 9000000 : 5000000, k, suara))) continue; const t0 = performance.now(); let layarT = 0;
        for (let f = 0; f < total; f++) {
          m.gambar(f / FPS); await c.gambar(f, k); cekBatal(); const kiniT = performance.now();
          if (kiniT - layarT > 250) { layarT = kiniT; const sisa = f > 20 ? Math.round((kiniT - t0) / f * (total - f) / 1000) : null; sibuk('Membuat video', (sisa == null ? 'Menghitung waktu. ' : `Sisa kira-kira ${bacaDetik(Math.max(1, sisa))}. `) + 'Jangan tutup aplikasinya.', Math.round(f / total * 100)); batal = tahan; R.kemajuan(f / total); await napas(); }
        }
        sibuk('Menyimpan video', 'Hampir selesai.', 100); batal = tahan; hasil = await c.selesai(nama); if (hasil.galat) throw new Error(hasil.galat); pakai = c.nama; break;
      } catch (e) { hasil = null; try { await c.batal(); } catch { /* sudah berhenti */ } if (e.message === 'BATAL') throw e; galat = e.message; }
    }
    if (!hasil) throw new Error(galat); lama.video = detikSejak(t1); p.video = { uri: hasil.uri, kapan: Date.now(), lama: { ...lama }, cara: pakai }; for (const n in lama) delete lama[n]; P = p; simpanProyek(); sibuk(); if (kini === 'video') { kartuJadi(); window.scrollTo(0, 0); } kabar(R.laptop ? 'Video tersimpan di folder Video, Queen Motion.' : 'Video selesai! Klik Download MP4 jika belum terunduh.');
  });
}
function kartuJadi() {
  const e = $('#jd'); if (!e) return; if (!P.video) { e.innerHTML = ''; return; } const teks = [P.keterangan, (P.tagar || []).join(' ')].filter(Boolean).join('\n\n');
  e.innerHTML = `<div class="jadi"><h3>${R.laptop ? 'Video sudah ada di folder Video, Queen Motion' : 'Video siap diunduh (' + aman(P.video.uri) + ')'}</h3><p style="margin-top:6px;white-space:pre-line;overflow-wrap:anywhere">${aman(teks)}</p>${P.video.lama ? `<p class="redup" style="margin-top:8px;color:inherit">Selesai dalam ${bacaDetik(Object.values(P.video.lama).reduce((x, y) => x + y, 0))} (${Object.entries(P.video.lama).map(([n, d]) => `${n} ${bacaDetik(d)}`).join(', ')}, perekam: ${aman(P.video.cara)})</p>` : ''}<div class="pilih"><button class="kedua" id="bk">${ikon('buka')}Putar</button><button class="kedua" id="bg">${ikon('folder')}${R.laptop ? 'Buka folder' : 'Download MP4'}</button><button class="kedua" id="sl">${ikon('salin')}Salin teks</button></div></div>${P.cek && P.cek.length ? `<div class="cek"><h3>Cek dulu sebelum diunggah</h3><p class="redup">AI bisa salah. Pastikan hal ini benar:</p><ul>${P.cek.map((c) => `<li>${aman(c)}</li>`).join('')}</ul></div>` : ''}`;
  $('#bk').onclick = () => { const g = R.buka(P.video.uri); if (g) kabar(g); }; $('#bg').onclick = () => { const g = R.bagikan(P.video.uri, teks); if (g) kabar(g); }; $('#sl').onclick = () => { R.salin(teks); kabar('Teks disalin.'); };
}
ke('beranda', true);
})();
