/* Queen Motion versi laptop & web: menyambungkan layar aplikasi ke Electron atau browser lokal (IndexedDB). */
(function () {
'use strict';
const I = window.RupaInti, balasan = new Map();
if (I) {
  window.Rupa = { ...I, laptop: true,
    gemini(id, m, b) { I.gemini(id, m, b).then((r) => { balasan.set(id, r.isi); window.__balas(id, r.kode); }); },
    ambilBalasan(id) { const s = balasan.get(id) || ''; balasan.delete(id); return s; },
  };
} else {
  const PREFIX = 'qm_file_';
  const KEY_NAME = 'qm_gemini_key';
  const pengendali = new Map();
  const videoUrls = new Map();
  const memStore = new Map();
  let db = null;

  function idbPut(k, v) {
    if (!db) return;
    try { db.transaction('files', 'readwrite').objectStore('files').put(v, k); } catch {}
  }
  function idbGet(k) {
    return new Promise((ok) => {
      if (!db) return ok(null);
      try {
        const req = db.transaction('files', 'readonly').objectStore('files').get(k);
        req.onsuccess = () => ok(req.result || null);
        req.onerror = () => ok(null);
      } catch { ok(null); }
    });
  }
  function idbDel(k) {
    if (!db) return;
    try { db.transaction('files', 'readwrite').objectStore('files').delete(k); } catch {}
  }

  const siap = new Promise((resolve) => {
    const migrateLocal = () => {
      const moved = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX)) moved.push(k);
      }
      for (const k of moved) {
        const name = k.slice(PREFIX.length);
        const val = localStorage.getItem(k);
        if (val != null) { memStore.set(name, val); idbPut(name, val); }
        localStorage.removeItem(k);
      }
    };
    if (!window.indexedDB) { migrateLocal(); return resolve(); }
    try {
      const req = indexedDB.open('queenmotion_db', 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      };
      req.onsuccess = () => {
        db = req.result;
        const tx = db.transaction('files', 'readonly');
        const store = tx.objectStore('files');
        const keysReq = store.getAllKeys();
        const valsReq = store.getAll();
        tx.oncomplete = () => {
          const ks = keysReq.result || [], vs = valsReq.result || [];
          for (let i = 0; i < ks.length; i++) memStore.set(ks[i], vs[i]);
          migrateLocal();
          resolve();
        };
        tx.onerror = () => { migrateLocal(); resolve(); };
      };
      req.onerror = () => { migrateLocal(); resolve(); };
    } catch { migrateLocal(); resolve(); }
  });

  window.Rupa = {
    laptop: false,
    siap,
    adaKunci: () => !!localStorage.getItem(KEY_NAME),
    simpanKunci: (k) => { localStorage.setItem(KEY_NAME, String(k).trim()); return ''; },
    hapusKunci: () => { localStorage.removeItem(KEY_NAME); },
    simpanBerkas: (n, isi) => { const s = String(isi); memStore.set(n, s); idbPut(n, s); return ''; },
    bacaBerkas: (n) => memStore.get(n) || '',
    hapusBerkas: (n) => { memStore.delete(n); idbDel(n); },
    daftarBerkas: (a) => {
      const out = [];
      for (const k of memStore.keys()) {
        if (k.startsWith(a) && k.endsWith('.json')) out.push(k);
      }
      return JSON.stringify(out);
    },
    gemini(id, m, b) {
      const kunci = localStorage.getItem(KEY_NAME);
      if (!kunci) { balasan.set(id, ''); window.__balas(id, 401); return; }
      const ac = new AbortController();
      pengendali.set(id, ac);
      const lokal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
      const url = lokal ? '/api/gemini/' + encodeURIComponent(m) : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
      fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': kunci },
        body: b,
        signal: ac.signal,
      }).then(async (r) => {
        const isi = await r.text();
        balasan.set(id, isi);
        window.__balas(id, r.status);
      }).catch(() => {
        balasan.set(id, '');
        window.__balas(id, 0);
      }).finally(() => pengendali.delete(id));
    },
    gagalkan(id) { const ac = pengendali.get(id); if (ac) ac.abort(); },
    ambilBalasan(id) { const s = balasan.get(id) || ''; balasan.delete(id); return s; },
    async simpanVideo(nama, isi) {
      const blob = new Blob([isi], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      let fname = (String(nama).replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim().slice(0, 60) || 'video') + '.mp4';
      const lokal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
      if (lokal) {
        try {
          const r = await fetch('/api/save-video?name=' + encodeURIComponent(nama || 'video'), {
            method: 'POST',
            headers: { 'content-type': 'video/mp4' },
            body: blob,
          });
          if (r.ok) {
            const j = await r.json();
            if (j && j.uri) fname = j.uri;
          }
        } catch {}
      }
      videoUrls.set(fname, url);
      idbPut('v-' + fname, blob);
      const a = document.createElement('a');
      a.href = url; a.download = fname; a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
      return { uri: fname };
    },
    bagikan: (n) => {
      const dl = (u) => { const a = document.createElement('a'); a.href = u; a.download = n; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000); };
      const u = videoUrls.get(n);
      if (u) { dl(u); return ''; }
      idbGet('v-' + n).then((b) => { if (b) { const nu = URL.createObjectURL(b); videoUrls.set(n, nu); dl(nu); } });
      return '';
    },
    buka: (n) => {
      const u = videoUrls.get(n);
      if (u) { window.open(u, '_blank'); return ''; }
      idbGet('v-' + n).then((b) => { if (b) { const nu = URL.createObjectURL(b); videoUrls.set(n, nu); window.open(nu, '_blank'); } });
      return '';
    },
    salin: (t) => { if (navigator.clipboard) navigator.clipboard.writeText(String(t)); },
    bukaTautan: (u) => { if (u === 'https://aistudio.google.com/apikey') window.open(u, '_blank', 'noopener'); },
    layarNyala: () => {},
    kemajuan: () => {},
    versi: () => '1.0.0-web',
    lisensi: () => 'Lihat folder lisensi/LISENSI-PIHAK-KETIGA.txt',
  };
}
if (!I && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { window.__kembali(); return; }
  if (e.code === 'Space' && !/^(INPUT|TEXTAREA|BUTTON|SUMMARY)$/.test(e.target.tagName)) { const b = document.getElementById('pt'); if (b && document.getElementById('sibuk').hidden) { e.preventDefault(); b.click(); } }
});
})();
