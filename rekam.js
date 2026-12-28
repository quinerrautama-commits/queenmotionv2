/* Ternak Motion: perekam cepat. Gambar langsung masuk ke perekam H.264 perangkat, tanpa lewat JPEG. Dipakai di HP dan laptop. */
(function () {
'use strict';
const M = window.Mediabunny; let k = null, siap = false;
const batasi = (janji, ms, pesan) => { let t; return Promise.race([janji, new Promise((_, no) => { t = setTimeout(() => no(new Error(pesan)), ms); })]).finally(() => clearTimeout(t)); };
async function batal() { const x = k; k = null; if (x && x.out.state !== 'finalized' && x.out.state !== 'canceled') { try { await batasi(x.out.cancel(), 3000, 'macet'); } catch { /* sudah berhenti */ } } }
window.PerekamWeb = {
  /* chip: 'prefer-hardware' (chip video) atau 'prefer-software' (prosesor). Hasil false = tidak didukung. */
  async mulai(w, h, fps, bitrate, kanvas, suara, chip) {
    await batal(); if (!window.VideoEncoder || !M) return false;
    if (!siap) { globalThis[Symbol.for('@mediabunny/aac-encoder:workerUrl')] = './pustaka/aac-pekerja.js'; window.MediabunnyAacEncoder.registerAacEncoder(); siap = true; }
    if (!(await batasi(M.canEncodeVideo('avc', { width: w, height: h, bitrate, hardwareAcceleration: chip }), 5000, 'Perekam tidak menjawab'))) return false;
    const target = new M.BufferTarget(), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const v = new M.CanvasSource(kanvas, { codec: 'avc', bitrate, keyFrameInterval: 1, latencyMode: 'quality', hardwareAcceleration: chip }), s = new M.AudioBufferSource({ codec: 'aac', bitrate: 160000 });
    out.addVideoTrack(v, { frameRate: fps }); out.addAudioTrack(s); const x = k = { out, target, v, s, fps, gagal: null }; await out.start();
    x.tugas = s.add(suara).then(() => s.close()).catch((e) => { x.gagal = e; }); return true;
  },
  async gambar(n) { if (k.gagal) throw k.gagal; await batasi(k.v.add(n / k.fps, 1 / k.fps), 15000, 'Perekam berhenti menjawab'); },
  async selesai() { const x = k; x.v.close(); await batasi(x.tugas, 120000, 'Perekam suara berhenti menjawab'); if (x.gagal) throw x.gagal; await batasi(x.out.finalize(), 60000, 'Perekam berhenti menjawab'); k = null; return x.target.buffer; },
  batal,
};
})();
