/* Ternak Motion: suara. Musik dan efek disintesis sendiri, narasi diselaraskan ke adegan, lalu semuanya dicampur. */
(function () {
'use strict';
const SR = 44100;
const MUSIK = {
  ceria: { nama: 'Ceria', bpm: 112, akor: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], dasar: 60, petik: [0, 1, 2, 1, 2, 0, 1, 2], ketuk: 1 },
  tenang: { nama: 'Tenang', bpm: 76, akor: [[0, 4, 7, 11], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], dasar: 57, petik: [0, 2, 3, 1], ketuk: 0 },
  penasaran: { nama: 'Penasaran', bpm: 96, akor: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], dasar: 57, petik: [0, 2, 1, 2, 0, 2, 1, 2], ketuk: .6 },
  semangat: { nama: 'Semangat', bpm: 126, akor: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], dasar: 55, petik: [0, 0, 2, 1, 0, 2, 1, 2], ketuk: 1.3 },
  kenangan: { nama: 'Kenangan', bpm: 68, akor: [[0, 3, 7, 10], [5, 8, 12, 15], [10, 14, 17], [3, 7, 10, 14]], dasar: 60, petik: [0, 1, 2, 1, 3, 2], ketuk: 0 },
  tanpa: { nama: 'Tanpa musik' },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
let derauSimpan = null;
function derau(ctx) { if (derauSimpan) return derauSimpan; const b = ctx.createBuffer(1, SR, SR), d = b.getChannelData(0); let x = 12345; for (let i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = x / 0x3fffffff - 1; } return (derauSimpan = b); }
function nada(ctx, ke, f, t, pj, kuat, jenis) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = jenis; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kuat, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + pj); o.connect(g).connect(ke); o.start(t); o.stop(t + pj + .02); }
function desis(ctx, ke, t, pj, kuat, f, jenis = 'highpass') { const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = derau(ctx); q.type = jenis; q.frequency.value = f; g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(.0001, t + pj); s.connect(q).connect(g).connect(ke); s.start(t, (t * 7) % .5); s.stop(t + pj + .02); return q; }
function musik(ctx, ke, id, total) {
  const m = MUSIK[id]; if (!m || !m.bpm) return; const b = 60 / m.bpm, bar = b * 4; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.connect(ke);
  for (let n = 0, t = 0; t < total; n++, t += bar) {
    const ak = m.akor[n % 4], D = m.dasar;
    ak.forEach((x) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(D + x - 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + bar * .3); g.gain.linearRampToValueAtTime(.0001, t + bar * 1.05); o.connect(g).connect(lp); o.start(t); o.stop(t + bar * 1.06); });
    nada(ctx, lp, hz(D + ak[0] - 24), t, b * 1.8, .2, 'sine'); nada(ctx, lp, hz(D + ak[0] - 24), t + b * 2, b * 1.6, .16, 'sine');
    const st = bar / m.petik.length; m.petik.forEach((p, i) => { const f = hz(D + 12 + ak[p % ak.length]); nada(ctx, lp, f, t + i * st, .55, .085, 'triangle'); nada(ctx, lp, f * 2, t + i * st, .22, .022, 'sine'); });
    if (m.ketuk) for (let i = 0; i < 8; i++) { desis(ctx, ke, t + i * b / 2, .045, .035 * m.ketuk * (i % 2 ? 1 : .6), 7000); if (i === 0 || i === 4) { const o = ctx.createOscillator(), g = ctx.createGain(), w = t + i * b / 2; o.frequency.setValueAtTime(130, w); o.frequency.exponentialRampToValueAtTime(45, w + .12); g.gain.setValueAtTime(.26 * m.ketuk, w); g.gain.exponentialRampToValueAtTime(.0001, w + .2); o.connect(g).connect(ke); o.start(w); o.stop(w + .22); } if (i === 2 || i === 6) desis(ctx, ke, t + i * b / 2, .11, .07 * m.ketuk, 1800, 'bandpass'); }
  }
}
/* Musik dirender sekali sebagai putaran 4 birama lalu diulang, supaya cepat di HP. Ekor nada ditumpuk ke awal agar sambungannya mulus. */
const simpanMusik = new Map();
function putaranMusik(id) {
  const m = MUSIK[id]; if (!m || !m.bpm) return Promise.resolve(null); if (simpanMusik.has(id)) return simpanMusik.get(id);
  const janji = (async () => {
    const pj = 60 / m.bpm * 16, n = Math.round(pj * SR), ekor = Math.round(1.2 * SR), c = new OfflineAudioContext(1, n + ekor, SR); derauSimpan = null; musik(c, c.destination, id, pj - .01);
    const d = (await c.startRendering()).getChannelData(0), o = d.slice(0, n); for (let i = 0; i < ekor; i++) o[i] += d[n + i]; return o;
  })(); simpanMusik.set(id, janji); janji.catch(() => simpanMusik.delete(id)); return janji;
}
function efek(ctx, ke, garis, proyek) {
  garis.adegan.forEach((s, i) => {
    if (i) { const q = desis(ctx, ke, s.mulai - .2, .42, .22, 500, 'bandpass'); q.frequency.setValueAtTime(400, s.mulai - .2); q.frequency.exponentialRampToValueAtTime(3200, s.mulai + .12); }
    const a = proyek.adegan[i], n = a.tata === 'grafik' ? (a.data || []).length : (a.objek || []).length, d = s.selesai - s.mulai, j = Math.min(1.5, d * .6 / Math.max(1, n));
    for (let k = 0; k < Math.min(n, 5); k++) nada(ctx, ke, 520 + k * 95, s.mulai + .26 + k * j, .13, .12, 'sine');
  });
}

/* ---------- WAV / PCM dari Gemini ---------- */
function keBita(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
function keB64(a) { let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
function bacaAudio(bita, mime) {
  const v = new DataView(bita.buffer, bita.byteOffset, bita.byteLength), tag = (o) => String.fromCharCode(bita[o], bita[o + 1], bita[o + 2], bita[o + 3]); let sr = 24000, mulai = 0, pj = bita.length, kanal = 1;
  if (bita.length > 44 && tag(0) === 'RIFF' && tag(8) === 'WAVE') { let o = 12, ada = false; while (o + 8 <= bita.length) { const n = v.getUint32(o + 4, true); if (tag(o) === 'fmt ') { kanal = v.getUint16(o + 10, true) || 1; sr = v.getUint32(o + 12, true); if (v.getUint16(o + 22, true) !== 16) throw new Error('Format audio tidak didukung.'); } if (tag(o) === 'data') { mulai = o + 8; pj = Math.min(n, bita.length - mulai); ada = true; break; } o += 8 + n + (n & 1); } if (!ada) throw new Error('Audio dari Gemini tidak lengkap.'); }
  else { const r = /rate=(\d+)/.exec(mime || ''); if (r) sr = +r[1]; }
  const n = Math.floor(pj / 2 / kanal), f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = v.getInt16(mulai + i * 2 * kanal, true) / 32768;
  if (n < sr * .3) throw new Error('Audio dari Gemini terlalu pendek.'); return { sr, data: f };
}

/* ---------- penyelarasan narasi ---------- */
const bobot = (w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + (/\d/.test(w) ? w.replace(/\D/g, '').length * 3 : 0) + 1.2;
const kataDari = (s) => String(s || '').split(/\s+/).filter(Boolean);
function potongan(kata) { // kelompok takarir: 3-6 kata, berhenti di tanda baca
  const p = []; let m = 0; kata.forEach((w, i) => { const n = i - m + 1; if (n >= 6 || (n >= 3 && /[.,!?;:…]$/.test(w)) || (n >= 2 && /[.!?…]$/.test(w)) || i === kata.length - 1) { p.push([m, i + 1]); m = i + 1; } });
  if (p.length > 1 && p[p.length - 1][1] - p[p.length - 1][0] === 1) { const z = p.pop(); p[p.length - 1][1] = z[1]; } return p;
}
/* Cari batas tiap adegan di satu rekaman panjang: cocokkan perkiraan (jumlah huruf) dengan jeda yang benar-benar terdengar. */
function selaraskan(suara, adegan) {
  const { sr, data } = suara, L = Math.round(sr * .02), N = Math.floor(data.length / L), e = new Float32Array(N); let mx = 0;
  for (let i = 0; i < N; i++) { let s = 0; for (let k = i * L; k < (i + 1) * L; k++) s += data[k] * data[k]; e[i] = Math.sqrt(s / L); if (e[i] > mx) mx = e[i]; }
  const batas = Math.max(mx * .035, .0015), aktif = new Uint8Array(N); for (let i = 0; i < N; i++) aktif[i] = e[i] > batas ? 1 : 0;
  let a = 0, z = N; while (a < N && !aktif[a]) a++; while (z > a && !aktif[z - 1]) z--;
  const diam = []; for (let i = a; i < z;) { if (aktif[i]) { i++; continue; } let j = i; while (j < z && !aktif[j]) j++; if (j - i >= 7) diam.push({ t: (i + j) / 2 * .02, p: (j - i) * .02 }); i = j; }
  const kum = new Float32Array(N + 1); for (let i = 0; i < N; i++) kum[i + 1] = kum[i] + aktif[i] * .02; const tot = kum[N];
  const bb = adegan.map((x) => kataDari(x.narasi).reduce((s, w) => s + bobot(w), 0)), jb = bb.reduce((x, y) => x + y, 0) || 1; let ak = 0; const harap = bb.slice(0, -1).map((b) => (ak += b) / jb);
  const n = harap.length, M = diam.length, HAPUS = 2.5, biaya = Array.from({ length: n + 1 }, () => new Float64Array(M + 1).fill(Infinity)), asal = Array.from({ length: n + 1 }, () => new Int32Array(M + 1));
  biaya[0].fill(0); const skor = (i, j) => { const f = kum[Math.round(diam[j].t / .02)] / tot; return Math.abs(f - harap[i]) * tot * 1.1 - Math.min(1.2, diam[j].p) * 1.4 + 1; };
  for (let i = 1; i <= n; i++) for (let j = 0; j <= M; j++) { let b = biaya[i - 1][j] + HAPUS, o = 0; if (j) { if (biaya[i][j - 1] < b) { b = biaya[i][j - 1]; o = 1; } const c = biaya[i - 1][j - 1] + skor(i - 1, j - 1); if (c < b) { b = c; o = 2; } } biaya[i][j] = b; asal[i][j] = o; }
  const titik = new Array(n).fill(null); for (let i = n, j = M; i > 0;) { const o = asal[i][j]; if (o === 1) j--; else if (o === 2) { titik[i - 1] = diam[j - 1].t; i--; j--; } else i--; }
  const waktuAktif = (f) => { const c = f * tot; let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (kum[m] < c) lo = m + 1; else hi = m; } return lo * .02; };
  let lalu = a * .02; for (let i = 0; i < n; i++) { if (titik[i] === null) titik[i] = waktuAktif(harap[i]); titik[i] = Math.max(titik[i], lalu + .3); lalu = titik[i]; }
  const ujung = [a * .02, ...titik, z * .02];
  return adegan.map((x, i) => { const p = ujung[i], q = Math.max(ujung[i + 1], p + .3), kp = kum[Math.min(N, Math.round(p / .02))], kq = kum[Math.min(N, Math.round(q / .02))], w = kataDari(x.narasi), B = w.reduce((s, y) => s + bobot(y), 0) || 1; let c = 0; const di = (f) => Math.min(q, Math.max(p, waktuAktif((kp + (kq - kp) * f) / tot))); return { mulai: p, selesai: q, kata: w.map((y) => { const m = di(c / B); c += bobot(y); return { teks: y, mulai: m, selesai: di(c / B) }; }) }; });
}
/* Seberapa lebar mulut terbuka, 50 kali per detik, dari kerasnya suara narator. 0 = tertutup. */
function bibir(suara) {
  const { sr, data } = suara, L = Math.round(sr / 50), n = Math.ceil(data.length / L), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let k = i * L; k < Math.min(data.length, (i + 1) * L); k++) { s += data[k] * data[k]; m++; } e[i] = Math.sqrt(s / Math.max(1, m)); }
  const u = [...e].sort((a, b) => a - b), keras = u[Math.floor(n * .93)] || 1e-6, diam = Math.max(keras * .07, .0012), h = new Float32Array(n); let v = 0;
  for (let i = 0; i < n; i++) { const x = e[i] <= diam ? 0 : Math.min(1, Math.pow((e[i] - diam) / Math.max(1e-6, keras - diam), .65)); v += (x - v) * (x > v ? .62 : .42); h[i] = v < .05 ? 0 : v; } return h;
}
const AWAL = .4, AKHIR = 1.3;
function garisWaktu(proyek, suara) {
  if (suara) {
    const s = selaraskan(suara, proyek.adegan), geser = AWAL - s[0].mulai, ad = s.map((x, i) => ({ mulai: i ? x.mulai + geser : 0, selesai: (i === s.length - 1 ? x.selesai + AKHIR : s[i + 1].mulai) + geser, kata: x.kata.map((k) => ({ teks: k.teks, mulai: k.mulai + geser, selesai: k.selesai + geser })), potong: potongan(x.kata.map((k) => k.teks)) }));
    return { adegan: ad, total: ad[ad.length - 1].selesai, geser, bibir: bibir(suara) };
  }
  let t = 0; const ad = proyek.adegan.map((a) => { const w = kataDari(a.narasi), B = w.reduce((s, y) => s + bobot(y), 0) || 1, d = Math.max(2.8, w.length / 2.5 + .9); let c = 0; const r = { mulai: t, selesai: t + d, kata: w.map((y) => { const m = t + .25 + (d - .7) * c / B; c += bobot(y); return { teks: y, mulai: m, selesai: t + .25 + (d - .7) * c / B }; }), potong: potongan(w) }; t += d; return r; });
  return { adegan: ad, total: t, geser: 0 };
}

/* ---------- campur jadi satu ---------- */
async function campur(proyek, garis, suara) {
  const lagu = await putaranMusik(proyek.musik);
  const ctx = new OfflineAudioContext(2, Math.ceil(garis.total * SR), SR); derauSimpan = null;
  const akhir = ctx.createDynamicsCompressor(); akhir.threshold.value = -9; akhir.ratio.value = 8; akhir.attack.value = .003; akhir.release.value = .15; const utama = ctx.createGain(); utama.gain.value = .86; akhir.connect(utama).connect(ctx.destination);
  const gm = ctx.createGain(), v = (proyek.volMusik == null ? 50 : proyek.volMusik) / 50, kuat = (suara ? .24 : .7) * v; gm.gain.setValueAtTime(.0001, 0); gm.gain.linearRampToValueAtTime(kuat, .5); gm.gain.setValueAtTime(kuat, Math.max(.6, garis.total - 1.4)); gm.gain.linearRampToValueAtTime(.0001, garis.total); gm.connect(akhir); if (lagu) { const b = ctx.createBuffer(1, lagu.length, SR), s = ctx.createBufferSource(); b.copyToChannel(lagu, 0); s.buffer = b; s.loop = true; s.connect(gm); s.start(0); }
  if (proyek.efek !== false) { const ge = ctx.createGain(); ge.gain.value = suara ? .42 : .7; ge.connect(akhir); efek(ctx, ge, garis, proyek); }
  if (suara) { const b = ctx.createBuffer(1, suara.data.length, suara.sr); b.copyToChannel(suara.data, 0); let mx = 0; for (const x of suara.data) if (Math.abs(x) > mx) mx = Math.abs(x); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = mx > .02 ? Math.min(4, .82 / mx) : 1; s.connect(g).connect(akhir); if (garis.geser >= 0) s.start(garis.geser); else s.start(0, -garis.geser); }
  return ratakan(await ctx.startRendering());
}
/* Samakan kerasnya semua video: rata-rata bagian berbunyi sekitar -17 dB, puncak di bawah -1 dB. */
function ratakan(buf) {
  const a = buf.getChannelData(0), b = buf.getChannelData(1), L = 4410; let mx = 0; const e = [];
  for (let i = 0; i + L <= a.length; i += L) { let s = 0; for (let k = i; k < i + L; k++) { s += a[k] * a[k]; const x = Math.max(Math.abs(a[k]), Math.abs(b[k])); if (x > mx) mx = x; } e.push(s / L); }
  if (!mx) return buf; const top = Math.max(...e), p = e.filter((x) => x > top * .02), rms = Math.sqrt(p.reduce((x, y) => x + y, 0) / p.length), g = Math.min(.141 / rms, .89 / mx);
  for (const d of [a, b]) for (let i = 0; i < d.length; i++) d[i] *= g; return buf;
}
function kePcm16(buf) { const l = buf.getChannelData(0), r = buf.getChannelData(1), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } return new Uint8Array(o.buffer); }
window.SuaraRupa = { bibir, SR, MUSIK, keBita, keB64, bacaAudio, selaraskan, garisWaktu, campur, kePcm16 };
})();
