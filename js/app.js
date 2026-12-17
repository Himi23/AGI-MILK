(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fmt = (n, d) => Number(n).toFixed(d == null ? 1 : d).replace('.', ',');

  /* ---------- menu + active nav ---------- */
  const nav = $('#nav'), menu = $('#menu');
  menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  $$('#nav a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
  const secs = $$('main > section[id]');
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => io.observe(s));

  /* ---------- lightbox ---------- */
  const lb = $('#lb'), lbi = $('img', lb), lbp = $('p', lb);
  document.addEventListener('click', e => {
    const z = e.target.closest('.zoom');
    if (z && !lb.classList.contains('open')) { lbi.src = z.currentSrc || z.src; lbi.alt = z.alt; lbp.textContent = z.dataset.cap || z.alt; lb.classList.add('open'); }
    else if (lb.classList.contains('open') && (e.target === lb || e.target === lbi)) lb.classList.remove('open');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('open'); });

  /* ---------- wiring per komponen ---------- */
  const W = [
    { id: 'psu', t: 'Catu daya', img: 'w-psu', cap: 'Catu daya 220 VAC dan 24 VDC dari PLC',
      p: [['Sumber L, N, PE', 'Catu daya PLC (L, N, PE)', '220 VAC masuk, PE dibumikan'], ['PLC L+ dan M', 'Rel +24 VDC / 0 V', 'Dibagi ke HMI, sensor, tombol, lampu, relay K1'], ['Router, inverter', 'Langsung dari sumber 220 VAC', 'Tidak lewat keluaran 24 VDC']],
      n: 'Tidak ada MCB atau PSU terpisah. Rel 24 VDC/0 V dipisahkan dari rangkaian 220 VAC agar bagian kendali aman disentuh dan tidak terganggu beban induktif.' },
    { id: 'estop', t: 'Emergency stop', img: 'w-estop', cap: 'Emergency stop NC ke %I0.0',
      p: [['+24 V', 'Terminal 11 (NC)', 'Kontak NC tertutup saat normal'], ['Terminal 12 (NC)', 'DI 0 (%I0.0)', 'Tag Emg_Btn'], ['0 V', 'M modul DI', 'Acuan']],
      n: 'Normal: kontak tertutup sehingga %I0.0 = 1 (aman). Ditekan atau kabel putus: 0, sehingga kegagalan kabel pun terbaca tidak aman.' },
    { id: 'stop', t: 'Tombol Stop', img: 'w-stop', cap: 'Tombol Stop NO ke %I0.1',
      p: [['+24 V', 'Terminal 13 (NO)', ''], ['Terminal 14 (NO)', 'DI 1 (%I0.1)', 'Tag Btn_stop']],
      n: 'Ditekan = 1. Di ladder (Network 3) Btn_stop dipakai sebagai kontak NC sehingga penekanan menghentikan proses.' },
    { id: 'start', t: 'Tombol Start', img: 'w-start', cap: 'Tombol Start NO ke %I0.2',
      p: [['+24 V', 'Terminal 13 (NO)', ''], ['Terminal 14 (NO)', 'DI 2 (%I0.2)', 'Tag Btn_Start']],
      n: 'Cukup ditekan sesaat; program menahan status jalan (Sistem_run) sampai ada kondisi berhenti.' },
    { id: 'photo', t: 'Sensor tutup', img: 'w-photo', cap: 'Photoelectric BJM DDT-P (PNP) ke %I0.3',
      p: [['BN', '+24 V', 'Catu sensor'], ['BU', '0 V', 'Catu sensor'], ['BK', 'DI 3 (%I0.3)', 'Tag Sensor_tutup']],
      n: 'Keluaran PNP: BK mengeluarkan +24 V saat tutup terdeteksi, sehingga %I0.3 = 1.' },
    { id: 'pt100', t: 'PT-100', img: 'w-pt100', cap: 'PT-100 ke modul AI RTD (%IW2)',
      p: [['Kabel 1', 'M0+ (kanal 0)', ''], ['Kabel 2', 'M0− (kanal 0)', 'Hasil %IW2 = Pt100_Raw']],
      n: 'Modul mengukur resistansi dan menyajikan suhu dalam 0,1 °C: %IW2 = 720 berarti 72,0 °C. Program membagi 10 pada Network 2.' },
    { id: 'lampu', t: 'Lampu', img: 'w-lampu', cap: 'Lampu hijau/kuning/merah ke %Q0.0–%Q0.2',
      p: [['X1 (+) hijau', 'DQ 0 (%Q0.0)', 'Lamp_Hijau'], ['X1 (+) kuning', 'DQ 1 (%Q0.1)', 'Lamp_Kuning'], ['X1 (+) merah', 'DQ 2 (%Q0.2)', 'Lamp_Merah'], ['X2 (−) semua lampu', '0 V', '']],
      n: 'Keluaran DQ mengeluarkan +24 V saat aktif, sehingga lampu menyala saat kanal bernilai 1.' },
    { id: 'relay', t: 'Relay dan heater', img: 'w-relay', cap: 'Relay K1 dan heater 220 VAC (%Q0.3)',
      p: [['DQ 3 (%Q0.3)', 'A1 (+) kumparan K1', 'Tag Heater'], ['A2 (−)', '0 V', ''], ['L 220 VAC', 'Kontak 13 (NO)', ''], ['Kontak 14 (NO)', 'Heater terminal 1', ''], ['N', 'Heater terminal 2', 'Netral langsung']],
      n: 'Kontak NO K1 memisahkan 24 VDC (kendali) dari 220 VAC (daya). Keluaran PLC berarus kecil tidak boleh langsung ke heater.' },
    { id: 'inv', t: 'Inverter dan motor', img: 'w-inverter', cap: 'PLC, inverter ATV12, dan motor (referensi arus)',
      p: [['DQ 4 (%Q0.4)', 'LI1', '24 V = RUN (Enable_Altivar)'], ['AQ QI0 (%QW2)', 'AI1', 'Arus 4–20 mA (Altivar_Speed)'], ['AQ M0', 'COM', 'Acuan 0 V analog'], ['U, V, W', 'Motor U, V, W', 'PE ke rangka'], ['Sumber L, N', 'L1, N inverter', 'Langsung dari 220 VAC']],
      n: 'Pakai terminal arus QI0 modul AQ, bukan QV0. Saklar logika ATV12 pada SRC karena keluaran PLC mengeluarkan +24 V.' }
  ];
  const wt = $('#wtabs'), wv = $('#wview');
  function showW(i) {
    const c = W[i];
    $$('.tab', wt).forEach((b, k) => b.setAttribute('aria-selected', k === i));
    wv.innerHTML = '<figure><img class="zoom" src="assets/images/' + c.img + '.webp" alt="' + c.cap + '" data-cap="' + c.cap + '"><figcaption>' + c.cap + '. Klik untuk memperbesar.</figcaption></figure>' +
      '<div class="panel"><h3>Konfigurasi pin: ' + c.t + '</h3><div class="table-scroll"><table class="pins"><thead><tr><th>Dari</th><th>Ke</th><th>Keterangan</th></tr></thead><tbody>' +
      c.p.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('') + '</tbody></table></div><p style="margin-top:12px">' + c.n + '</p></div>';
  }
  W.forEach((c, i) => { const b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = c.t; b.onclick = () => showW(i); wt.appendChild(b); });
  showW(0);

  /* ---------- network explorer ---------- */
  const N = [
    { t: 'N1 Safety', h: 'Network 1: interlock keselamatan', s: ['Safety = Emg_Btn ∧ Sensor_tutup', 'Fault_active = ¬Safety', 'Aman hanya bila emergency stop tidak ditekan dan tutup terpasang', 'Dipakai Network 3, 8, 9, 10; Fault_active menyalakan lampu merah'], f: 'Safety = Emg_Btn ∧ Sensor_tutup' },
    { t: 'N2 Suhu', h: 'Network 2: pembacaan suhu PT-100', s: ['CONV: Pt100_Raw (Int) → Real', 'DIV: dibagi 10,0 → DB1.Suhu_Aktual (DBD6)', 'Contoh: 720 → 72,0 °C', 'Tanpa syarat: diperbarui tiap siklus program'], f: 'Suhu_Aktual = Pt100_Raw / 10,0' },
    { t: 'N3 Sistem_run', h: 'Network 3: start, stop, dan penguncian Sistem_run', s: ['Rung 1: Btn_Start atau HMI_START mereset Proses_Selesai', 'Rung 2: Sistem_run menyala saat Start dan tetap menyala walau tombol dilepas (penguncian)', 'Berhenti bila Stop/HMI_STOP ditekan, Safety = 0, atau Proses_Selesai = 1', 'Kontak Stop dibuat NC karena tombol fisiknya NO', 'Setelah Safety pulih, proses harus di-start ulang'], f: 'Sistem_run = (Btn_Start ∨ HMI_START ∨ Sistem_run) ∧ ¬Btn_stop ∧ ¬HMI_STOP ∧ Safety ∧ ¬Proses_Selesai' },
    { t: 'N4 Fase', h: 'Network 4: penentuan fase heating dan holding', s: ['Status_Holding di-set bila Sistem_run aktif dan Suhu_Aktual ≥ Suhu_Setpoint', 'Status_Holding di-reset saat Sistem_run mati', 'Status_Heating = Sistem_run aktif dan Status_Holding belum aktif', 'Set bersifat menahan: holding tidak batal bila suhu turun sedikit, dan waktu tidak diulang'], f: 'Holding: set saat T ≥ SP · Heating = Sistem_run ∧ ¬Holding' },
    { t: 'N5 Waktu', h: 'Network 5: konversi waktu setting', s: ['Waktu_Set_Menit (DInt) × 60000 → milidetik', 'MOVE ke Waktu_Set_Time bertipe Time', 'Contoh: 30 menit = 1.800.000 ms', 'Perlu karena PT timer TON bertipe Time'], f: 'Waktu_Set_ms = Waktu_Set_Menit × 60000' },
    { t: 'N6 Timer', h: 'Network 6: timer penahanan', s: ['TON Timer_Proses (DB2) dijalankan oleh Status_Holding; PT = Waktu_Set_Time', 'ET disimpan ke Waktu_Jalan_Time', 'Bila ET ≥ PT, Q men-set Proses_Selesai; Network 3 melepas Sistem_run', 'Pemanasan awal tidak ikut terhitung'], f: 'Proses_Selesai = TON(IN: Status_Holding, PT: Waktu_Set_Time).Q' },
    { t: 'N7 Sisa', h: 'Network 7: sisa waktu', s: ['ET timer disalin ke Waktu_Jalan_ms_Dint', 'Sisa_ms = Waktu_Set_ms − Waktu_Jalan_ms', 'Dibagi 1000 → DB1.Sisa_waktu_Detik (DBD18)', 'Saat pemanasan ET = 0 sehingga sisa = seluruh waktu setting'], f: 'Sisa_waktu_Detik = (Waktu_Set_ms − Waktu_Jalan_ms) / 1000' },
    { t: 'N8 Heater', h: 'Network 8: kontrol on-off heater berhisteresis', s: ['Batas_Bawah = Suhu_Setpoint − 1,5', 'Heater_Cmd di-set bila Sistem_run aktif dan (T ≤ Batas_Bawah, atau belum holding dan T < Suhu_Setpoint)', 'Heater_Cmd di-reset bila Sistem_run mati atau T ≥ Suhu_Setpoint; reset ditaruh setelah set sehingga dominan', 'Selisih 1,5 °C mencegah relay menyala-mati terlalu cepat'], f: 'Heater (%Q0.3) = Heater_Cmd ∧ Safety → relay K1 → heater 220 VAC' },
    { t: 'N9 Kecepatan', h: 'Network 9: kecepatan pengaduk dan enable inverter', s: ['Sistem_run aktif: Speed_Setpoint dibatasi 0–100 (LIMIT)', 'NORM_X → 0–1, SCALE_X → 0–27648, ditulis ke %QW2', 'Sistem_run mati: %QW2 = 0', 'Enable_Altivar (%Q0.4) = Sistem_run ∧ Safety → LI1 (RUN)', 'Modul AQ: I = 4 + 16 × %QW2 / 27648 mA'], f: 'Altivar_Speed = Speed_Setpoint / 100 × 27648' },
    { t: 'N10 Lampu', h: 'Network 10: lampu indikator', s: ['Hijau: Sistem_run ∧ Safety (proses berjalan)', 'Kuning: Safety ∧ ¬Sistem_run ∧ ¬Proses_Selesai (siap); berkedip 1 Hz (Clock_1Hz) saat Proses_Selesai', 'Merah: Fault_active (emergency stop ditekan atau tutup terbuka)'], f: 'Lamp_Hijau = Sistem_run ∧ Safety · Lamp_Merah = Fault_active' }
  ];
  const nt = $('#ntabs'), nv = $('#nview');
  function showN(i) {
    const c = N[i];
    $$('.tab', nt).forEach((b, k) => b.setAttribute('aria-selected', k === i));
    nv.innerHTML = '<figure><img class="zoom" src="assets/images/nw' + (i + 1) + '.webp" alt="' + c.h + '" data-cap="' + c.h + '"><figcaption>' + c.h + ' (TIA Portal). Klik untuk memperbesar.</figcaption></figure>' +
      '<div class="panel"><h3>Algoritma</h3><ol>' + c.s.map(x => '<li>' + x + '</li>').join('') + '</ol><div class="formula">' + c.f + '</div></div>';
  }
  N.forEach((c, i) => { const b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = c.t; b.onclick = () => showN(i); nt.appendChild(b); });
  showN(0);

  /* ---------- simulasi inverter ---------- */
  const sp = $('#sp'), poles = $('#poles'), hsp = $('#hsp'), runb = $('#run');
  let runOn = true;
  function invUpdate() {
    const v = +sp.value, p = +poles.value, h = +hsp.value;
    const qw = Math.round(v / 100 * 27648), ma = 4 + 16 * qw / 27648, hz = runOn ? (ma - 4) / 16 * h : 0, rpm = 120 * hz / p;
    $('#spv').textContent = v + ' %'; $('#hspv').textContent = h + ' Hz';
    $('#o-qw').textContent = runOn ? qw : 0; $('#o-ma').textContent = fmt(ma, 1) + ' mA'; $('#o-hz').textContent = fmt(hz, 1) + ' Hz'; $('#o-rpm').textContent = Math.round(rpm) + ' rpm';
    $('#o-bar').style.width = (runOn ? v : 0) + '%';
    const m = $('#motor'); m.classList.toggle('spin', hz > 0.2); if (hz > 0.2) m.style.setProperty('--d', Math.max(0.25, 60 / Math.max(rpm, 1) * 4) + 's');
    runb.textContent = 'RUN: ' + (runOn ? 'ON' : 'OFF'); runb.setAttribute('aria-pressed', runOn);
  }
  [sp, poles, hsp].forEach(e => e.addEventListener('input', invUpdate));
  runb.addEventListener('click', () => { runOn = !runOn; invUpdate(); });
  invUpdate();

  /* ---------- PT-100 ---------- */
  const pt = $('#p-t');
  function ptUpdate() { const T = +pt.value, R = 100 * (1 + 0.00385 * T), iw = Math.round(T * 10); $('#p-tv').textContent = T + ' °C'; $('#p-r').textContent = fmt(R, 1) + ' Ω'; $('#p-iw').textContent = iw; $('#p-ta').textContent = fmt(iw / 10, 1) + ' °C'; }
  pt.addEventListener('input', ptUpdate); ptUpdate();

  /* ---------- simulasi proses (logika OB1) ---------- */
  const q = id => document.getElementById(id);
  const S = { T: 28, run: false, holding: false, done: false, heaterCmd: false, et: 0, t: 0, hist: [], startFlag: false, stopFlag: false, hOn: false };
  const AMB = 28, DT = 0.1, MINSEC = 3; // 1 menit proses = 3 detik simulasi
  ['s-sp', 's-t', 's-sd'].forEach(id => q(id).addEventListener('input', syncLabels));
  function syncLabels() { q('s-spv').textContent = q('s-sp').value + ' °C'; q('s-tv').textContent = q('s-t').value + ' menit'; q('s-sdv').textContent = q('s-sd').value + ' %'; }
  syncLabels();
  q('b-start').onclick = () => { S.startFlag = true; };
  q('b-stop').onclick = () => { S.stopFlag = true; };
  q('b-reset').onclick = () => { S.T = AMB; S.hist = []; S.t = 0; };
  function scan() {
    const SP = +q('s-sp').value, PTs = +q('s-t').value * MINSEC, spd = +q('s-sd').value;
    const emg = q('s-emg').checked, lid = q('s-lid').checked;
    const safety = emg && lid, fault = !safety;
    if (S.startFlag) S.done = false;                                              // N3 rung 1
    S.run = (S.startFlag || S.run) && !S.stopFlag && safety && !S.done;           // N3 rung 2
    S.startFlag = false; S.stopFlag = false;
    if (S.run && S.T >= SP) S.holding = true;                                     // N4
    if (!S.run) S.holding = false;
    const heating = S.run && !S.holding;
    if (S.holding) { S.et += DT; if (S.et >= PTs) S.done = true; } else S.et = 0;  // N6 (TON)
    const low = SP - 1.5;                                                         // N8
    if (S.run && (S.T <= low || (!S.holding && S.T < SP))) S.heaterCmd = true;
    if (!S.run || S.T >= SP) S.heaterCmd = false;
    const heater = S.heaterCmd && safety;
    const enable = S.run && safety, qw = S.run ? Math.round(Math.min(100, Math.max(0, spd)) / 100 * 27648) : 0; // N9
    const blink = Math.floor(S.t * 1) % 2 === 0;                                  // Clock_1Hz
    const g = S.run && safety, y = (safety && !S.run && !S.done) || (safety && S.done && blink), r = fault; // N10
    // proses termal sederhana (dipercepat)
    S.T += ((heater ? 1.6 : 0) - 0.012 * (S.T - AMB) - (S.run ? 0.002 * spd * 0.1 : 0)) * DT * 1;
    S.hOn = heater; S.t += DT;
    if (Math.round(S.t * 10) % 5 === 0) { S.hist.push([S.T, heater ? 1 : 0, SP]); if (S.hist.length > 300) S.hist.shift(); }
    // tampilan
    const phase = fault ? 'FAULT' : S.done && !S.run ? 'SELESAI' : S.holding ? 'HOLDING' : heating ? 'HEATING' : 'STANDBY';
    q('p-phase').textContent = phase; q('p-phase').classList.toggle('on', phase === 'FAULT');
    q('p-heater').textContent = heater ? 'HEATER ON' : 'HEATER OFF'; q('p-heater').classList.toggle('on', heater);
    q('p-safe').textContent = safety ? 'SAFETY OK' : 'SAFETY = 0'; q('p-safe').classList.toggle('on', !safety);
    q('l-g').classList.toggle('on', g); q('l-y').classList.toggle('on', y); q('l-r').classList.toggle('on', r);
    q('r-t').textContent = fmt(S.T, 1) + ' °C';
    const remSimSec = S.holding || S.run ? Math.max(0, PTs - S.et) : (S.done ? 0 : PTs); const remSec = Math.round(remSimSec / MINSEC * 60);
    q('r-rem').textContent = String(Math.floor(remSec / 60)).padStart(2, '0') + ':' + String(remSec % 60).padStart(2, '0');
    q('r-qw').textContent = qw + (enable ? ' (RUN)' : ' (STOP)');
    q('r-st').textContent = fault ? 'Emergency stop / tutup terbuka' : S.run ? (S.holding ? 'Menahan suhu' : 'Memanaskan') : S.done ? 'Proses selesai' : 'Siap';
    draw(SP);
  }
  const cv = q('chart'), cx = cv.getContext('2d');
  function draw(SP) {
    const W = cv.width, H = cv.height, pad = 34; cx.clearRect(0, 0, W, H);
    const lo = 20, hi = 100, Y = t => H - pad - (t - lo) / (hi - lo) * (H - pad * 1.4);
    cx.font = '12px system-ui'; cx.fillStyle = '#5d6f82'; cx.strokeStyle = '#e3eaf1'; cx.lineWidth = 1;
    [20, 40, 60, 80, 100].forEach(v => { cx.beginPath(); cx.moveTo(pad, Y(v)); cx.lineTo(W - 8, Y(v)); cx.stroke(); cx.fillText(v + '°', 4, Y(v) + 4); });
    const n = S.hist.length; if (n < 2) return; const X = i => pad + i / 299 * (W - pad - 8);
    cx.fillStyle = '#ffe3c2'; S.hist.forEach((h, i) => { if (h[1]) cx.fillRect(X(i), 6, Math.max(2, (W - pad) / 299), H - pad - 6); });
    cx.fillStyle = '#f3c9031f'; cx.fillRect(pad, Y(SP), W - pad - 8, Y(SP - 1.5) - Y(SP));
    cx.strokeStyle = '#d9a800'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(pad, Y(SP)); cx.lineTo(W - 8, Y(SP)); cx.stroke();
    cx.strokeStyle = '#14487a'; cx.lineWidth = 2.4; cx.beginPath(); S.hist.forEach((h, i) => { const y = Y(h[0]); i ? cx.lineTo(X(i), y) : cx.moveTo(X(i), y); }); cx.stroke();
  }
  setInterval(scan, 100);

  /* ---------- mode presentasi ---------- */
  const pres = $('#present'), cnt = $('#pcount');
  const slides = secs.slice(); let cur = 0;
  function showSlide(i) { cur = Math.max(0, Math.min(slides.length - 1, i)); slides.forEach((s, k) => s.classList.toggle('cur', k === cur)); cnt.textContent = (cur + 1) + ' / ' + slides.length; window.scrollTo(0, 0); }
  function enter() { document.body.classList.add('present'); showSlide(0); }
  function leave() { document.body.classList.remove('present'); slides.forEach(s => s.classList.remove('cur')); }
  pres.addEventListener('click', enter); $('#pexit').addEventListener('click', leave);
  $('#pprev').addEventListener('click', () => showSlide(cur - 1)); $('#pnext').addEventListener('click', () => showSlide(cur + 1));
  document.addEventListener('keydown', e => {
    if (!document.body.classList.contains('present') || lb.classList.contains('open')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); showSlide(cur + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); showSlide(cur - 1); }
    if (e.key === 'Escape') leave();
  });
})();
