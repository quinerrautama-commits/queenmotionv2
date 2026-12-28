/* Ternak Motion: mesin gambar. Semua adegan digambar di canvas, jadi hasil pratinjau = hasil video. */
(function () {
'use strict';
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const halus = (x) => 1 - Math.pow(1 - jepit(x), 3);
const antar = (x) => { x = jepit(x); return x * x * (3 - 2 * x); };
const pantul = (x) => { x = jepit(x); if (!x) return 0; const c = 1.55; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const acak = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const TATA = ['sorot', 'barisan', 'alur', 'banding', 'angka', 'grafik', 'waktu', 'suasana', 'siklus', 'penutup'];
const TEMPAT = ['siang', 'senja', 'malam', 'laut', 'ruangan'];

/* ---------- gaya ---------- */
const GAYA = {
  lab: { nama: 'Meja Lab', ket: 'Rapi dan teknis, cocok buat cara kerja', huruf: 'Gabarito', tebal: 800,
    latar: ['#E6F3EF', '#E9EEF8', '#F3F1E4'], tinta: '#12302E', aksen: '#0B8F7E', aksen2: '#F2643D', kartu: '#FFFFFF', teksAksen: '#FFFFFF', transisi: 'tirai' },
  guntingan: { nama: 'Guntingan', ket: 'Kertas warna berlapis, ceria', huruf: 'Gabarito', tebal: 900,
    latar: ['#FFC93C', '#7BD3C1', '#FF9F8A', '#9DB8FF'], tinta: '#2A1A3E', aksen: '#5B2A86', aksen2: '#E8384F', kartu: '#FFFDF6', teksAksen: '#FFFFFF', transisi: 'lingkaran' },
  dongeng: { nama: 'Dongeng', ket: 'Bukit dan langit berlapis, buat cerita', huruf: 'Alegreya', tebal: 800,
    latar: ['#FFD9B0', '#BFD9F2', '#E3CDEB'], tinta: '#33254A', aksen: '#8A3B6B', aksen2: '#E07A2F', kartu: '#FFF8EC', teksAksen: '#FFFFFF', transisi: 'lingkaran' },
  lapak: { nama: 'Lapak', ket: 'Tegas dan ramai, buat jualan', huruf: 'Gabarito', tebal: 900,
    latar: ['#F5333F', '#1746D1', '#00945E'], tinta: '#FFFFFF', aksen: '#FFE14D', aksen2: '#FFFFFF', kartu: '#FFFFFF', teksKartu: '#1B1B1B', teksAksen: '#1B1B1B', transisi: 'serong' },
  arsip: { nama: 'Arsip', ket: 'Kertas tua dan cap, buat sejarah', huruf: 'Alegreya', tebal: 800,
    latar: ['#E9D9B6', '#E2D3B5', '#EBDDC2'], tinta: '#3B2A1A', aksen: '#9C2F23', aksen2: '#2E5A5C', kartu: '#F8EFD9', teksAksen: '#FFF6E2', transisi: 'tirai', tua: true, tepi: true },
  malam: { nama: 'Malam', ket: 'Gelap dengan cahaya, dramatis', huruf: 'Gabarito', tebal: 800,
    latar: ['#131A3A', '#1F1440', '#0D2A36'], tinta: '#F2F4FF', aksen: '#FFD166', aksen2: '#6EE7F9', kartu: '#26306A', teksAksen: '#1A1630', transisi: 'serong', gelap: true },
};

/* ---------- gambar SVG jadi bitmap ---------- */
const simpanan = new Map();
function cariGambar(nama) {
  const G = window.GAMBAR || {};
  const n = String(nama || '').toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '');
  if (Object.prototype.hasOwnProperty.call(G, n)) return n;
  const k = n.split('-').filter((x) => x.length > 2);
  let pilih = null, nilai = 0;
  for (const g of Object.keys(G)) {
    const bag = g.split('-'); let s = 0;
    for (const x of k) if (bag.includes(x) || bag.includes(x.replace(/s$/, ''))) s += 2; else if (x.length > 4 && bag.some((b) => b.length > 4 && (b.startsWith(x) || x.startsWith(b)))) s += 1;
    if (s) { s -= bag.length * 0.12; if (s > nilai) { nilai = s; pilih = g; } }
  }
  return nilai >= 0.8 ? pilih : 'sparkles';
}
function muatGambar(nama, gayaId) {
  const n = cariGambar(nama), kunci = gayaId + '|' + n;
  if (simpanan.has(kunci)) return simpanan.get(kunci);
  const janji = GAYA[gayaId].bahan ? window.BAHAN[GAYA[gayaId].bahan](window.GAMBAR[n], GAYA[gayaId]).catch(() => ({ kanvas: null })).then((h) => { simpanan.set(kunci, h); return h; }) : new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(olah(im, GAYA[gayaId], gayaId));
    im.onerror = () => ok(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="440" height="440" viewBox="0 0 32 32">' + window.GAMBAR[n] + '</svg>');
  }).then((k) => { simpanan.set(kunci, { kanvas: k }); return simpanan.get(kunci); });
  simpanan.set(kunci, janji);
  return janji;
}
/* Setiap gaya memperlakukan gambar secara berbeda: stiker, sepia, atau bercahaya. Kanvas 520, gambar 440 di tengah. */
function olah(im, g, id) {
  const k = document.createElement('canvas'); k.width = k.height = 520;
  const c = k.getContext('2d');
  if (id === 'guntingan' || id === 'lapak') {
    const s = document.createElement('canvas'); s.width = s.height = 520; const d = s.getContext('2d');
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; d.drawImage(im, 40 + Math.cos(a) * 15, 40 + Math.sin(a) * 15); }
    d.globalCompositeOperation = 'source-in'; d.fillStyle = '#FFFFFF'; d.fillRect(0, 0, 520, 520);
    c.save(); c.shadowColor = 'rgba(30,10,40,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 9; c.drawImage(s, 0, 0); c.restore();
  } else if (g.gelap) {
    c.save(); c.shadowColor = 'rgba(255,209,102,.55)'; c.shadowBlur = 34; c.drawImage(im, 40, 40); c.restore();
  }
  if (g.tua) c.filter = 'sepia(.62) saturate(.8) contrast(1.04)';
  c.drawImage(im, 40, 40); c.filter = 'none';
  return k;
}

/* ---------- teks ---------- */
function pecahBaris(c, teks, lebar) {
  const kata = String(teks).split(/\s+/).filter(Boolean), baris = []; let kini = [];
  for (const w of kata) {
    if (kini.length && c.measureText(kini.concat(w).join(' ')).width > lebar) { baris.push(kini); kini = [w]; } else kini.push(w);
  }
  if (kini.length) baris.push(kini);
  return baris;
}
function muatTeks(c, teks, lebar, tinggi, besar, kecil, maksBaris, fam, tebal) {
  let uk = besar, b = [];
  for (; uk >= kecil; uk *= 0.94) {
    c.font = tebal + ' ' + uk + 'px ' + fam; b = pecahBaris(c, teks, lebar);
    if (b.length <= maksBaris && b.length * uk * 1.08 <= tinggi && b.every((x) => c.measureText(x.join(' ')).width <= lebar)) break;
  }
  if (b.length === 2) { // seimbangkan dua baris
    const semua = b[0].concat(b[1]); let baik = null;
    for (let i = 1; i < semua.length; i++) {
      const p = c.measureText(semua.slice(0, i).join(' ')).width, q = c.measureText(semua.slice(i).join(' ')).width;
      if (Math.max(p, q) <= lebar && (!baik || Math.abs(p - q) < baik.s)) baik = { i, s: Math.abs(p - q) };
    }
    if (baik) b = [semua.slice(0, baik.i), semua.slice(baik.i)];
  }
  return { uk, baris: b };
}
function kotak(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

class Mesin {
  constructor(kanvas, proyek, garis) {
    this.k = kanvas; this.c = kanvas.getContext('2d', { alpha: false, willReadFrequently: true });
    this.latarSimpan = new Map(); this.setel(proyek, garis);
  }
  setel(proyek, garis) {
    this.p = proyek; this.garis = garis; this.gid = GAYA[proyek.gaya] ? proyek.gaya : 'lab'; this.g = GAYA[this.gid];
    this.W = this.k.width; this.H = this.k.height; this.u = Math.min(this.W, this.H) / 720;
    const r = this.H / this.W;
    this.area = r > 1.2 ? { j: [.085, .235], p: [.265, .685], t: [.715, .815] } : r < .8 ? { j: [.075, .215], p: [.245, .76], t: [.80, .935] } : { j: [.055, .21], p: [.24, .75], t: [.79, .925] };
    if (this.g.area && r > 1.2) this.area = this.g.area;
    this.tokoh = window.TokohRupa ? window.TokohRupa.pilih(proyek, this.g) : null; if (this.tokoh) this.area = window.TokohRupa.area(r, proyek.sisiTokoh === 'kanan');
    this.latarSimpan.clear(); this.logo = null;
  }
  async siapkan() {
    await Promise.all([document.fonts.load('700 40px Gabarito'), document.fonts.load(this.g.tebal + ' 40px ' + this.g.huruf)]);
    if (simpanan.size > 50) for (const n of [...simpanan.keys()]) if (!n.startsWith(this.gid + '|')) simpanan.delete(n);
    if (this.tokoh) await window.TokohRupa.siapkan(this.tokoh);
    const s = new Set(); for (const a of this.p.adegan) for (const o of a.objek || []) s.add(o.gambar);
    await Promise.all([...s].map((n) => muatGambar(n, this.gid)));
  }
  warnaLatar(i) { return this.g.latar[i % this.g.latar.length]; }
  get teksKartu() { return this.g.teksKartu || this.g.tinta; }

  /* ---------- latar ---------- */
  latar(i, a) {
    const tempat = a.tata === 'suasana' ? (TEMPAT.includes(a.tempat) ? a.tempat : 'siang') : '';
    const kunci = i + tempat; if (this.latarSimpan.has(kunci)) return this.latarSimpan.get(kunci);
    if (this.latarSimpan.size > 3) this.latarSimpan.delete(this.latarSimpan.keys().next().value);
    const k = document.createElement('canvas'); k.width = this.W; k.height = this.H; const c = k.getContext('2d');
    this['latar_' + this.gid](c, i); if (tempat) { if (this.g.alam) this.alamGaya(c, tempat, i); else this.pemandangan(c, tempat, i); if (this.g.olahAlam) this.g.olahAlam(this, c, k); }
    this.latarSimpan.set(kunci, k); return k;
  }
  latar_lab(c, i) {
    const { W, H, u } = this; c.fillStyle = this.warnaLatar(i); c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(18,48,46,.13)'; const s = 36 * u;
    for (let y = s / 2; y < H; y += s) for (let x = s / 2; x < W; x += s) { c.beginPath(); c.arc(x, y, 1.7 * u, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(11,143,126,.28)'; c.lineWidth = 2.5 * u; const m = 26 * u, l = 46 * u;
    for (const [x, y, p, q] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { c.beginPath(); c.moveTo(x + l * p, y); c.lineTo(x, y); c.lineTo(x, y + l * q); c.stroke(); }
  }
  latar_guntingan(c, i) {
    const { W, H, u } = this; c.fillStyle = this.warnaLatar(i); c.fillRect(0, 0, W, H);
    const n = this.g.latar;
    for (let k = 0; k < 4; k++) {
      c.save(); c.shadowColor = 'rgba(40,15,50,.28)'; c.shadowBlur = 16 * u; c.shadowOffsetY = 6 * u;
      c.fillStyle = k === 3 ? '#FFFDF6' : n[(i + k + 1) % n.length]; c.beginPath();
      const px = [0, 1, 1, 0][k] * W, py = [0, .07, 1, 1.02][k] * H, r0 = [250, 170, 320, 200][k] * u;
      for (let a = 0; a <= 12; a++) { const s = a / 12 * Math.PI * 2, r = r0 * (.82 + acak(i * 13 + k * 31 + (a % 12)) * .34); c[a ? 'lineTo' : 'moveTo'](px + Math.cos(s) * r, py + Math.sin(s) * r); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  latar_dongeng(c, i) {
    const { W, H } = this, g = c.createLinearGradient(0, 0, 0, H), w = this.warnaLatar(i);
    g.addColorStop(0, w); g.addColorStop(.7, '#FFF4E2'); g.addColorStop(1, '#FBE3C8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    this.bukit(c, ['#E9C6C0', '#C99AB0', '#8E6A93'], .84, i);
  }
  latar_lapak(c, i) {
    const { W, H, u } = this; c.fillStyle = this.warnaLatar(i); c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H * .47); c.fillStyle = 'rgba(255,255,255,.085)';
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 2 * H, Math.sin(a) * 2 * H); c.lineTo(Math.cos(a + .22) * 2 * H, Math.sin(a + .22) * 2 * H); c.fill(); }
    c.restore(); c.fillStyle = 'rgba(0,0,0,.16)'; const s = 22 * u;
    for (let y = 0; y < 9; y++) for (let x = 0; x < W / s + 1; x++) { c.beginPath(); c.arc(x * s + (y % 2) * s / 2, H - y * s * .86, (9 - y) * .95 * u, 0, 7); c.fill(); }
  }
  latar_arsip(c, i) {
    const { W, H, u } = this; c.fillStyle = this.warnaLatar(i); c.fillRect(0, 0, W, H);
    for (let k = 0; k < 900; k++) { c.fillStyle = 'rgba(90,60,25,' + (.03 + acak(k + i) * .07) + ')'; c.fillRect(acak(k * 3 + i) * W, acak(k * 7 + i) * H, (1 + acak(k) * 3) * u, (1 + acak(k + 5) * 2) * u); }
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .68); g.addColorStop(0, 'rgba(110,70,25,0)'); g.addColorStop(1, 'rgba(110,70,25,.36)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(59,42,26,.6)'; c.lineWidth = 3 * u; c.strokeRect(24 * u, 24 * u, W - 48 * u, H - 48 * u); c.lineWidth = 1.2 * u; c.strokeRect(33 * u, 33 * u, W - 66 * u, H - 66 * u);
  }
  latar_malam(c, i) {
    const { W, H, u } = this; c.fillStyle = this.warnaLatar(i); c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W / 2, H * .47, 0, W / 2, H * .47, Math.max(W, H) * .55); g.addColorStop(0, 'rgba(120,130,255,.30)'); g.addColorStop(1, 'rgba(120,130,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) { c.fillStyle = 'rgba(255,255,255,' + (.15 + acak(k + i * 9) * .5) + ')'; c.beginPath(); c.arc(acak(k * 5 + i) * W, acak(k * 11 + i) * H, (.7 + acak(k) * 1.6) * u, 0, 7); c.fill(); }
  }
  bukit(c, warna, dasar, i) {
    const { W, H } = this;
    warna.forEach((w, k) => { c.fillStyle = w; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= 40; x++) c.lineTo(x / 40 * W, H * (dasar + k * .05) - H * .035 * (Math.sin(x / 40 * (4 + k * 2) + i * 1.7 + k * 2) + .5 * Math.sin(x / 40 * 11 + k))); c.lineTo(W, H); c.fill(); });
  }
  /* Tempat untuk adegan "suasana": langit, benda langit, dan tanah. */
  pemandangan(c, tempat, i) {
    const { W, H, u } = this, [, p1] = this.area.p, y = H * p1 - 30 * u;
    const P = { siang: ['#8FD0F5', '#DDF3FB', ['#A9D68A', '#7DBB6B']], senja: ['#F58A5B', '#FFD79A', ['#A85B78', '#6C3B68']], malam: ['#141B45', '#3B3A7C', ['#2B3A66', '#1B2549']], laut: ['#8ED3F0', '#E4F7FA', ['#3C9CC7', '#1F78AA']], ruangan: ['#F0DCC2', '#F7EAD7', ['#B98559', '#A06F46']] }[tempat];
    const g = c.createLinearGradient(0, 0, 0, y); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); c.save(); if (this.g.tua) c.filter = 'sepia(.7)'; c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (tempat === 'ruangan') {
      const s = Math.min(W * .24, H * .2), x = W * .72; c.fillStyle = '#FFFFFF'; c.fillRect(x - s * .6, H * .29, s * 1.2, s * 1.2); c.fillStyle = '#A8DCEF'; c.fillRect(x - s * .52, H * .29 + s * .08, s * 1.04, s * 1.04); c.fillStyle = '#FFFFFF'; c.fillRect(x - 4 * u, H * .29, 8 * u, s * 1.2); c.fillRect(x - s * .6, H * .29 + s * .58, s * 1.2, 8 * u);
    } else {
      const r = 58 * u; c.fillStyle = tempat === 'malam' ? '#F6EFC9' : tempat === 'senja' ? '#FFEBA8' : '#FFE27A'; c.beginPath(); c.arc(W * .8, tempat === 'senja' ? y - 40 * u : H * .3, r, 0, 7); c.fill();
      if (tempat === 'malam') { c.fillStyle = '#fff'; for (let k = 0; k < 60; k++) { c.globalAlpha = .3 + acak(k) * .6; c.beginPath(); c.arc(acak(k * 3 + i) * W, acak(k * 7) * y * .9, (.8 + acak(k + 2) * 1.7) * u, 0, 7); c.fill(); } c.globalAlpha = 1; }
      else { c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, yy, s] of [[.2, .29, 1], [.52, .34, .7]]) for (const [dx, dy, rr] of [[-34, 6, 22], [0, -6, 32], [34, 6, 24]]) { c.beginPath(); c.arc(W * x + dx * u * s, H * yy + dy * u * s, rr * u * s, 0, 7); c.fill(); } }
    }
    P[2].forEach((w, k) => { c.fillStyle = w; c.beginPath(); c.moveTo(0, H); const am = tempat === 'ruangan' ? 0 : (tempat === 'laut' ? 5 : 20) * u, f = tempat === 'laut' ? 26 : 5; for (let x = 0; x <= 60; x++) c.lineTo(x / 60 * W, y + k * 34 * u - am * Math.sin(x / 60 * f + k * 2 + i)); c.lineTo(W, H); c.fill(); });
    c.restore();
  }

  /* ---------- unsur ---------- */
  benda(nama, x, y, uk, p, t, n = 0) {
    if (p <= 0) return; const s = simpanan.get(this.gid + '|' + cariGambar(nama)); if (!s || !s.kanvas) return; if (this.g.bahan) return this.bendaGaya(s, x, y, uk, p, t, n);
    const c = this.c, sk = pantul(p), nafas = 1 + Math.sin(t * 2.1 + n * 1.3) * .012, b = uk * 520 / 440;
    c.save(); c.globalAlpha *= jepit(p * 3); c.translate(x, y + Math.sin(t * 1.6 + n) * uk * .014); c.rotate((1 - halus(p)) * (n % 2 ? .25 : -.25) + Math.sin(t * 1.2 + n * 2) * .018); c.scale(sk * nafas, sk * nafas);
    c.drawImage(s.kanvas, -b / 2, -b / 2, b, b); c.restore();
  }
  label(teks, x, y, lebar, p, opsi = {}) {
    if (!teks || p <= 0) return; const c = this.c, u = this.u, g = this.g, f = opsi.uk || 34 * u;
    const m = muatTeks(c, teks, lebar - 28 * u, f * 2.4, f, f * .55, 2, g.huruf, g.tebal); const w = Math.max(...m.baris.map((b) => c.measureText(b.join(' ')).width)) + 34 * u, h = m.baris.length * m.uk * 1.08 + 18 * u;
    c.save(); c.globalAlpha *= halus(p * 1.6); c.translate(x, y + (1 - halus(p)) * 22 * u);
    kotak(c, -w / 2, 0, w, h, (this.g.tepi ? 4 : 16) * u); c.fillStyle = opsi.isi || g.kartu; c.fill();
    if (g.tepi) { c.strokeStyle = g.garisKartu || g.tinta; c.lineWidth = 1.6 * u; c.stroke(); }
    c.fillStyle = opsi.teks || this.teksKartu; c.textAlign = 'center'; c.textBaseline = 'middle';
    m.baris.forEach((b, i) => c.fillText(b.join(' '), 0, 9 * u + (i + .54) * m.uk * 1.08)); c.restore(); return h;
  }
  panah(x1, y1, x2, y2, p, warna) {
    if (p <= 0) return; const c = this.c, u = this.u, q = antar(p), x = x1 + (x2 - x1) * q, y = y1 + (y2 - y1) * q, a = Math.atan2(y2 - y1, x2 - x1), s = 17 * u;
    c.save(); c.strokeStyle = c.fillStyle = warna || (this.g.gelap || this.gid === 'lapak' ? this.g.aksen : this.g.aksen2); c.lineWidth = 8 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y); c.stroke();
    c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .5, -s); c.lineTo(-s * .5, s); c.closePath(); c.fill(); c.restore();
  }
  judul(teks, t, i, terang) {
    if (!teks) return; const c = this.c, { W, H, u, g } = this, [a, b] = this.area.j, L = W * (W > H ? .84 : .87);
    const m = muatTeks(c, teks, L, H * (b - a), (W > H ? 78 : g.judulBesar || 78) * u, 34 * u, W > H ? 2 : 3, g.huruf, g.tebal), tb = m.uk * (g.baris || 1.08); let y = H * (a + b) / 2 - m.baris.length * tb / 2 + tb * .54, n = 0;
    c.textBaseline = 'middle'; c.textAlign = 'left'; const sp = c.measureText(' ').width;
    for (const br of m.baris) {
      let x = W / 2 - c.measureText(br.join(' ')).width / 2; if (g.hiasJudul) this.hiasBaris(g.hiasJudul, x, y, c.measureText(br.join(' ')).width, m.uk, halus((t - .05 - n * .06) / .4));
      for (const w of br) { const p = halus((t - .08 - n * .06) / .38), lw = c.measureText(w).width; c.save(); c.globalAlpha = p; c.translate(0, (1 - p) * 34 * u); c.fillStyle = terang || g.tinta; if (terang === '#FFFFFF') { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 10 * u; } if (g.tepiJudul) { c.lineJoin = 'round'; c.strokeStyle = g.tepiJudul; c.lineWidth = m.uk * .17; c.strokeText(w, x, y); } if (g.cahaya) { c.shadowColor = g.cahaya; c.shadowBlur = 22 * u; } c.fillText(w, x, y); c.restore(); x += lw + sp; n++; }
      y += tb;
    }
  }
  takarir(i, t) {
    const s = this.garis.adegan[i]; if (!this.p.takarir || !s.kata || !s.kata.length) return;
    let n = s.kata.findIndex((k) => t < k.selesai); if (n < 0) n = s.kata.length - 1;
    const q = s.potong.find((r) => n >= r[0] && n < r[1]); if (!q) return; const kata = s.kata.slice(q[0], q[1]);
    const c = this.c, { W, H, u, g } = this, [a, b] = this.area.t, teks = kata.map((k) => k.teks).join(' ');
    const [kx, lx] = this.area.tx || [.08, .92], tx = W * (kx + lx) / 2, m = muatTeks(c, teks, W * (lx - kx) - (this.tokoh ? 44 * u : 0), H * (b - a) - 24 * u, 44 * u, 24 * u, this.tokoh && H > W * 1.2 ? 3 : 2, 'Gabarito', 700), tb = m.uk * 1.2, sp = c.measureText(' ').width;
    const w = Math.max(...m.baris.map((x) => c.measureText(x.join(' ')).width)) + 48 * u, h = m.baris.length * tb + 24 * u, yc = H * (a + b) / 2;
    c.save(); const tk = g.tk || {}; if (this.tokoh && this.area.ekor) { const [ex, ey] = this.area.ekor, dx = ex < .5 ? -1 : 1; c.fillStyle = tk.isi || 'rgba(16,12,26,.86)'; c.beginPath(); c.moveTo(tx + dx * (w / 2 - 6 * u), yc - 20 * u); c.lineTo(W * ex, H * ey); c.lineTo(tx + dx * (w / 2 - 6 * u), yc + 18 * u); c.fill(); } kotak(c, tx - w / 2, yc - h / 2, w, h, (tk.r == null ? 18 : tk.r) * u); c.fillStyle = tk.isi || 'rgba(16,12,26,.86)'; c.fill(); if (tk.garis) { c.strokeStyle = tk.garis; c.lineWidth = 3 * u; c.stroke(); } c.textAlign = 'left'; c.textBaseline = 'middle'; let j = q[0];
    m.baris.forEach((br, r) => { let x = tx - c.measureText(br.join(' ')).width / 2; const y = yc - h / 2 + 12 * u + (r + .52) * tb; for (const k of br) { c.fillStyle = j === n && t >= s.kata[j].mulai ? tk.sorot || '#FFD84A' : tk.teks || '#FFFFFF'; c.fillText(k, x, y); x += c.measureText(k).width + sp; j++; } });
    c.restore();
  }

  /* ---------- tata adegan ---------- */
  kotakPanggung() { const { W, H } = this, [a, b] = this.area.p, [k, l] = this.area.x || [.06, .94]; return { x: W * k, y: H * a, w: W * (l - k), h: H * (b - a), cx: W * (k + l) / 2, cy: H * (a + b) / 2 }; }
  get tegak() { if (!this.tokoh) return this.H > this.W * 1.2; const q = this.kotakPanggung(); return q.h > q.w * 1.05; }
  muncul(i, n, t, d) { const jarak = Math.min(1.5, d * .6 / Math.max(1, n)); return (t - .22 - i * jarak) / .5; }

  tata_sorot(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek, uk = Math.min(q.w * .74, q.h * .74), c = this.c, g = this.g;
    if (!o.length) return; const sisa = o.slice(1, 3), lbl = o[0].label;
    c.save(); c.globalAlpha = .9 * halus(t / .4); c.strokeStyle = g.gelap || this.gid === 'lapak' ? g.aksen : g.aksen; c.lineWidth = 5 * this.u; c.setLineDash([2 * this.u, 22 * this.u]); c.lineCap = 'round'; c.translate(q.cx, q.cy - q.h * .05); c.rotate(t * .16); c.beginPath(); c.arc(0, 0, uk * .62, 0, 7); c.stroke(); c.restore();
    this.benda(o[0].gambar, q.cx, q.cy - q.h * .05, uk, this.muncul(0, 1, t, d), t);
    sisa.forEach((x, i) => { const s = i ? 1 : -1, X = q.cx + s * Math.min(q.w * .39, uk * .72); this.benda(x.gambar, X, q.cy + uk * .24, uk * .34, this.muncul(i + 1, 3, t, d), t, i + 1); });
    this.label(lbl, q.cx, q.y + q.h * .88, q.w, this.muncul(.6, 1, t, d));
  }
  tata_barisan(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek.slice(0, 4), n = o.length, tegak = this.tegak, kol = n <= 2 && !tegak ? n : n === 4 && !(this.W > this.H * 1.2) ? 2 : tegak && n <= 3 ? 1 : n;
    const brs = Math.ceil(n / kol), sw = q.w / kol, sh = q.h / brs, u = this.u, c = this.c, g = this.g;
    o.forEach((x, i) => {
      const p = this.muncul(i, n, t, d); if (p <= 0) return; const cx = q.x + (i % kol + .5) * sw, cy = q.y + (Math.floor(i / kol) + .5) * sh;
      if (kol === 1) { // kartu mendatar
        const h = sh - 18 * u, e = halus(p); c.save(); c.globalAlpha = jepit(p * 2.5); c.translate((1 - e) * (i % 2 ? 1 : -1) * 120 * u, 0); kotak(c, q.x, cy - h / 2, q.w, h, (g.tepi ? 5 : 28) * u); c.fillStyle = g.kartu; c.fill(); if (g.tepi) { c.strokeStyle = g.garisKartu || g.tinta; c.lineWidth = 2 * u; c.stroke(); }
        const s = h * .82; this.benda(x.gambar, q.x + h * .56, cy, s, p, t, i); const lw = q.w - h * 1.25 - 24 * u, m = muatTeks(c, x.label || '', lw, h * .8, 52 * u, 24 * u, 3, g.huruf, g.tebal); c.fillStyle = this.teksKartu; c.textAlign = 'left'; c.textBaseline = 'middle'; m.baris.forEach((b, k) => c.fillText(b.join(' '), q.x + h * 1.14, cy + (k - (m.baris.length - 1) / 2) * m.uk * 1.08)); c.restore();
      } else { const s = Math.min(sw * .72, sh * .66); this.benda(x.gambar, cx, cy - sh * .1, s, p, t, i); this.label(x.label, cx, cy - sh * .1 + s * .55, sw, p - .25); }
    });
  }
  tata_alur(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek.slice(0, 4), n = o.length, u = this.u, tegak = this.tegak;
    o.forEach((x, i) => {
      const p = this.muncul(i, n, t, d);
      if (tegak) { const sh = q.h / n, s = Math.min(sh * .86, 210 * u), kiri = i % 2 === 0, cx = q.x + q.w * (kiri ? .24 : .76), cy = q.y + (i + .5) * sh; this.benda(x.gambar, cx, cy, s, p, t, i); this.label(x.label, q.x + q.w * (kiri ? .66 : .34), cy - 34 * u, q.w * .56, p - .2, { uk: 40 * u });
        if (i < n - 1) { const X = q.x + q.w * (kiri ? .76 : .24), m = (X - cx) / Math.hypot(X - cx, sh); this.panah(cx + (X - cx) * .33, cy + sh * .42, cx + (X - cx) * .66, cy + sh * .60, this.muncul(i + .6, n, t, d)); } }
      else { const sw = q.w / n, s = Math.min(sw * .62, q.h * .6), cx = q.x + (i + .5) * sw, cy = q.cy - q.h * .12; this.benda(x.gambar, cx, cy, s, p, t, i); this.label(x.label, cx, cy + s * .58, sw * .96, p - .2); if (i < n - 1) this.panah(cx + s * .6, cy, cx + sw - s * .68, cy, this.muncul(i + .6, n, t, d)); }
    });
  }
  tata_siklus(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek.slice(0, 4), n = o.length, c = this.c, u = this.u; if (n < 3) return this.tata_alur(a, t, d);
    const s = Math.min(q.h * .34, q.w * .28), rx = q.w / 2 - s * .62, ry = q.h / 2 - s * .62 - 18 * u, cy = q.cy - 14 * u, tot = this.muncul(n - 1, n, t, d);
    c.save(); c.strokeStyle = this.g.aksen; c.globalAlpha = .8; c.lineWidth = 7 * u; c.setLineDash([16 * u, 18 * u]); c.lineDashOffset = -t * 46 * u; c.beginPath(); c.ellipse(q.cx, cy, rx * .86, ry * .86, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * jepit((t - .2) / (d * .6))); c.stroke(); c.restore();
    o.forEach((x, i) => { const w = -Math.PI / 2 + i / n * Math.PI * 2, X = q.cx + Math.cos(w) * rx * .9, Y = cy + Math.sin(w) * ry * .95, p = this.muncul(i, n, t, d); this.benda(x.gambar, X, Y - 8 * u, s, p, t, i); this.label(x.label, X, Y + s * .42, q.w * .42, p - .2, { uk: 30 * u }); });
  }
  tata_banding(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek.slice(0, 2), c = this.c, u = this.u, g = this.g, w = q.w / 2 - 12 * u;
    if (o.length < 2) return this.tata_sorot(a, t, d);
    o.forEach((x, i) => { const p = this.muncul(i, 2, t, d), e = halus(p); if (p <= 0) return; const X = q.x + i * (w + 24 * u); c.save(); c.globalAlpha = jepit(p * 2); c.translate((1 - e) * (i ? 90 : -90) * u, 0); kotak(c, X, q.y, w, q.h, (g.tepi ? 5 : 30) * u); c.fillStyle = i ? g.kartu : g.aksen; c.fill(); if (g.tepi) { c.strokeStyle = g.garisKartu || g.tinta; c.lineWidth = 2 * u; c.stroke(); }
      const s = Math.min(w * .78, q.h * .55); this.benda(x.gambar, X + w / 2, q.y + q.h * .38, s, p, t, i); const m = muatTeks(c, x.label || '', w * .86, q.h * .26, 46 * u, 22 * u, 3, g.huruf, g.tebal); c.fillStyle = i ? this.teksKartu : g.teksAksen; c.textAlign = 'center'; c.textBaseline = 'middle'; m.baris.forEach((b, k) => c.fillText(b.join(' '), X + w / 2, q.y + q.h * .82 + (k - (m.baris.length - 1) / 2) * m.uk * 1.08)); c.restore(); });
  }
  tata_angka(a, t, d) {
    const q = this.kotakPanggung(), c = this.c, u = this.u, g = this.g, v = Number(a.angka) || 0, p = antar((t - .2) / Math.min(1.5, d * .5)), des = Number.isInteger(v) ? 0 : 1;
    const tahun = des === 0 && v >= 1000 && v <= 2100 && !a.satuan, fmt = (n) => tahun ? String(Math.round(n)) : n.toLocaleString('id-ID', { minimumFractionDigits: des, maximumFractionDigits: des });
    const o = a.objek[0]; if (o) this.benda(o.gambar, q.cx, q.y + q.h * .25, q.h * .42, this.muncul(0, 1, t, d), t);
    const f = muatTeks(c, fmt(v), q.w * .92, q.h * .42, 330 * u, 60 * u, 1, g.huruf, g.tebal); c.save(); c.globalAlpha = halus(t / .3); c.fillStyle = g.aksen; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(fmt(v * p), q.cx, q.y + q.h * .66); c.restore();
    this.label(a.satuan || (o && o.label), q.cx, q.y + q.h * .84, q.w, this.muncul(.8, 1, t, d), { uk: 42 * u });
  }
  tata_grafik(a, t, d) {
    const q = this.kotakPanggung(), o = (a.data || []).slice(0, 5), c = this.c, u = this.u, g = this.g, n = o.length; if (n < 2) return this.tata_barisan(a, t, d);
    const maks = Math.max(...o.map((x) => Math.abs(x.nilai)), 1e-9), sh = q.h / n; kotak(c, q.x, q.y, q.w, q.h, (g.tepi ? 5 : 28) * u); c.fillStyle = g.kartu; c.fill();
    const puncak = o.findIndex((x) => Math.abs(x.nilai) === maks);
    o.forEach((x, i) => { const p = this.muncul(i, n, t, d); if (p <= 0) return; const e = halus(p * .6), X = q.x + 28 * u, L = q.w - 56 * u, y = q.y + i * sh, hb = Math.min(sh * .36, 52 * u), yb = y + sh * .5;
      const nl = x.nilai.toLocaleString('id-ID') + (a.satuan ? ' ' + a.satuan : ''); c.save(); c.globalAlpha = jepit(p * 2); const fs = Math.min(32 * u, sh * .28); c.textBaseline = 'middle'; c.font = g.tebal + ' ' + fs + 'px ' + g.huruf; const wn = c.measureText(nl).width; muatTeks(c, x.label, L - wn - 20 * u, sh, fs, fs * .55, 1, g.huruf, g.tebal); c.fillStyle = this.teksKartu; c.textAlign = 'left'; c.fillText(x.label, X, y + sh * .3); c.font = g.tebal + ' ' + fs + 'px ' + g.huruf; c.textAlign = 'right'; c.fillText(nl, X + L, y + sh * .3);
      kotak(c, X, yb, L, hb, hb / 2); c.globalAlpha *= .12; c.fill(); c.globalAlpha = jepit(p * 2); kotak(c, X, yb, Math.max(hb, L * Math.abs(x.nilai) / maks * e), hb, hb / 2); c.fillStyle = i === puncak ? (this.gid === 'lapak' ? '#F5333F' : g.aksen2) : (this.gid === 'lapak' ? '#1746D1' : g.aksen); c.fill(); c.restore(); });
  }
  tata_waktu(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek.slice(0, 4), n = o.length, c = this.c, u = this.u, g = this.g, tegak = this.tokoh ? this.tegak : this.H > this.W * .95, e = jepit((t - .15) / (d * .65)); if (!n) return;
    c.save(); c.strokeStyle = c.fillStyle = g.aksen; c.lineWidth = 8 * u; c.lineCap = 'round'; const X0 = q.x + 34 * u, Y0 = q.y + q.h * .56; c.beginPath(); if (tegak) { c.moveTo(X0, q.y); c.lineTo(X0, q.y + q.h * e); } else { c.moveTo(q.x, Y0); c.lineTo(q.x + q.w * e, Y0); } c.stroke(); c.restore();
    o.forEach((x, i) => { const p = this.muncul(i, n, t, d); if (p <= 0) return; const sh = q.h / n, sw = q.w / n, px = tegak ? X0 : q.x + (i + .5) * sw, py = tegak ? q.y + (i + .5) * sh : Y0; c.fillStyle = g.aksen2; c.beginPath(); c.arc(px, py, 17 * u * pantul(p), 0, 7); c.fill();
      if (tegak) { const s = Math.min(sh * .86, 190 * u); this.benda(x.gambar, X0 + 46 * u + s / 2, py, s, p, t, i); c.save(); c.globalAlpha = jepit(p * 2); c.textAlign = 'left'; c.textBaseline = 'middle'; const tx = X0 + 70 * u + s, L = q.x + q.w - tx; c.fillStyle = g.gelap || this.gid === 'lapak' ? g.aksen : g.aksen; if (x.waktu) { muatTeks(c, x.waktu, L, 60 * u, 48 * u, 24 * u, 1, g.huruf, g.tebal); c.fillText(x.waktu, tx, py - 32 * u); } const m = muatTeks(c, x.label || '', L, sh * .5, 34 * u, 20 * u, 2, g.huruf, g.tebal); c.fillStyle = g.tinta; m.baris.forEach((b, k) => c.fillText(b.join(' '), tx, py + (x.waktu ? 18 * u : -8 * u) + k * m.uk * 1.1)); c.restore(); }
      else { const s = Math.min(sw * .6, q.h * .46); this.benda(x.gambar, px, Y0 - s * .68, s, p, t, i); this.label([x.waktu, x.label].filter(Boolean).join(': '), px, Y0 + 34 * u, sw * .96, p - .2, { uk: 30 * u }); } });
  }
  tata_suasana(a, t, d) {
    const { W, H, u } = this, o = a.objek.slice(0, 4), q = this.kotakPanggung(), dasar = q.y + q.h + 4 * u, n = o.length, L = Math.min(q.h * .62, q.w * .5);
    const pos = [[.5, 1, 0], [.2, .66, -18], [.8, .66, -18], [.36, .42, 40]].slice(0, n); if (n === 2) { pos[0][0] = .34; pos[1] = [.74, .85, 0]; } if (n === 3) pos[0][0] = .5;
    [3, 2, 1, 0].forEach((i) => { if (!o[i]) return; const [x, s, dy] = pos[i], uk = L * s, p = this.muncul(i, n, t, d), X = q.x + q.w * x + (i ? 0 : Math.sin(t * .8) * 8 * u), Y = dasar - uk / 2 + dy * u; if (p > 0) { const c = this.c; c.save(); c.globalAlpha = .2 * jepit(p); c.fillStyle = '#000'; c.beginPath(); c.ellipse(X, Y + uk * .47, uk * .36, uk * .06, 0, 0, 7); c.fill(); c.restore(); } this.benda(o[i].gambar, X, Y, uk, p, t, i); });
  }
  tata_penutup(a, t, d) {
    const q = this.kotakPanggung(), o = a.objek, c = this.c, u = this.u, g = this.g; if (o[0]) this.benda(o[0].gambar, q.cx, q.y + q.h * .36, q.h * .56, this.muncul(0, 1, t, d), t);
    const teks = (this.p.merek && this.p.merek.ajakan) || (o[0] && o[0].label); if (!teks) return; const p = this.muncul(.6, 1, t, d); if (p <= 0) return; const den = 1 + Math.sin(t * 4) * .018; c.save(); c.translate(q.cx, q.y + q.h * .76); c.scale(den, den); this.label(teks, 0, 0, q.w, p, { uk: 50 * u, isi: g.aksen, teks: g.teksAksen }); c.restore();
  }

  /* ---------- transisi ---------- */
  transisi(t, i) {
    const s = this.garis.adegan[i], L = .26, c = this.c, { W, H } = this; let q = null, w = null;
    if (i < this.garis.adegan.length - 1 && t > s.selesai - L) { q = antar((t - s.selesai + L) / L); w = i + 1; } else if (i && t < s.mulai + L) { q = 1 + antar((t - s.mulai) / L); w = i; } if (q === null) return;
    c.save(); c.fillStyle = this.g.warnaTransisi ? this.g.warnaTransisi : this.g.gelap ? '#05071A' : this.gid === 'lapak' ? '#FFE14D' : this.g.aksen;
    if (this.g.transisi === 'lingkaran') { const R = Math.hypot(W, H) / 2 * 1.04; c.beginPath(); if (q <= 1) c.arc(W / 2, H, R * 2 * q, 0, 7); else { c.rect(0, 0, W, H); c.arc(W / 2, 0, R * 2 * (q - 1), 0, 7, true); } c.fill('evenodd'); }
    else if (this.g.transisi === 'serong') { const m = H * .28, x = -W - m + (W + m) * q; c.beginPath(); c.moveTo(x + m, 0); c.lineTo(x + W + m * 2, 0); c.lineTo(x + W + m, H); c.lineTo(x, H); c.fill(); }
    else { const n = 5; for (let k = 0; k < n; k++) { const e = jepit((q <= 1 ? q : q - 1) * 1.5 - k * .1), x = k * W / n; if (q <= 1) c.fillRect(x, 0, W / n + 1, H * e); else c.fillRect(x, H * e, W / n + 1, H * (1 - e)); } }
    c.restore();
  }
  tanda() {
    const m = this.p.merek; if (!m || !m.tanda) return; const c = this.c, { W, H, u } = this; c.save(); c.font = '700 ' + 25 * u + 'px Gabarito'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(m.tanda).width + 28 * u, y = H * (H > W * 1.2 ? .055 : .025) + 8 * u; kotak(c, W / 2 - w / 2, y - 19 * u, w, 38 * u, 19 * u); c.fillStyle = 'rgba(16,12,26,.45)'; c.fill(); c.fillStyle = '#FFFFFF'; c.fillText(m.tanda, W / 2, y + u); c.restore();
  }
  gambar(t) {
    const A = this.garis.adegan; t = jepit(t, 0, this.garis.total - 1e-3); let i = A.findIndex((s) => t < s.selesai); if (i < 0) i = A.length - 1;
    const s = A[i], a = this.p.adegan[i], lt = t - s.mulai, d = s.selesai - s.mulai, c = this.c, { W, H } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    const z = 1 + .035 * lt / d; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(this.latar(i, a), -W / 2, -H / 2); c.restore();
    if (this.g.latarGerak) { c.save(); this.g.latarGerak(this, c, t, i, a); c.restore(); }
    (this['tata_' + a.tata] || this.tata_sorot).call(this, { ...a, objek: a.objek || [] }, lt, d);
    if (this.g.lapis) { c.save(); this.g.lapis(this, c, t); c.restore(); }
    const tp = a.tata === 'suasana' && !this.g.alam ? (TEMPAT.includes(a.tempat) ? a.tempat : 'siang') : '';
    this.judul(a.judul, lt, i, !tp ? '' : tp === 'ruangan' ? '#3A2416' : this.g.tua && tp !== 'malam' ? '' : '#FFFFFF'); if (this.tokoh) window.TokohRupa.gambar(this, a, i, lt, d, t); this.takarir(i, t); this.transisi(t, i); this.tanda();
  }
}
window.MesinRupa = { Mesin, GAYA, TATA, TEMPAT, cariGambar, muatGambar, bantu: { jepit, halus, antar, pantul, acak, kotak } };
})();
