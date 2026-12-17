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

  /* ---------- datasheet perangkat ---------- */
  const T = (k, v, todo) => [k, v, !!todo];
    const DS = {
    suhu: { name: 'Sensor suhu, heater, dan relay', pn: 'PT-100 · Heater 220 VAC · Relay K1', sub: 'Pilih perangkat untuk melihat datanya', role: 'Rangkaian pengukuran dan pemanasan susu: PT-100 mengukur suhu (%IW2), PLC memutuskan heater menyala atau mati, dan relay K1 menyaklar heater 220 VAC.', g: [],
      pick: [['pt100', 'Sensor suhu PT-100', 'RTD platina 100 Ω', 'Mengukur suhu susu'], ['heater', 'Heater dan relay K1', '220 VAC · relay 24 VDC', 'Memanaskan susu (%Q0.3)']], l: [] },
    plc: { name: 'PLC SIMATIC S7-1500', pn: 'CPU 1513-1 PN + 4 modul I/O', sub: 'Pilih modul untuk melihat datasheet-nya', role: 'Rak PLC AGI-MILK terdiri atas CPU 1513-1 PN dan empat modul I/O: masukan digital, keluaran digital, masukan analog RTD, dan keluaran analog arus.', g: [],
      pick: [['cpu', 'CPU 1513-1 PN', '6ES7513-1AL02-0AB0', 'Pengendali utama'], ['di', 'DI 16×24VDC HF', '6ES7 521-1BH00-0AB0', 'Masukan digital %I0.0–0.3'], ['dq', 'DQ 16×24VDC/0,5A HF', '6ES7 522-1BH01-0AB0', 'Keluaran digital %Q0.0–0.4'], ['ai', 'AI 8×U/I/RTD/TC ST', '6ES7 531-7KF00-0AB0', 'PT-100 pada %IW2'], ['aq', 'AQ 4×U/I ST', '6ES7 532-5HD00-0AB0', 'Arus 4–20 mA pada %QW2']], l: [] },
    cpu: { name: 'PLC SIMATIC S7-1500 CPU 1513-1 PN', pn: '6ES7513-1AL02-0AB0', sub: 'Pengendali utama sistem',
      role: 'Menjalankan program ladder OB1 (10 network), menyediakan data DB1 untuk HMI dan SCADA, dan memberi 24 VDC (L+/M) ke beban lewat catu dayanya.',
      g: [['Umum', [T('Memori kerja', '300 KB program, 1,5 MB data'), T('Waktu eksekusi instruksi bit', '40 ns'), T('Bahasa / perangkat lunak', 'LAD, FBD, STL, SCL / TIA Portal'), T('Catu daya', '24 VDC')]],
        ['Komunikasi', [T('Antarmuka', '1 × PROFINET IRT, switch 2 port (RJ45), dipakai sebagai X1'), T('Protokol yang dipakai proyek', 'S7 communication (ISO-on-TCP, port 102) untuk HMI dan SCADA'), T('Alamat IP proyek', '192.168.0.1 / 255.255.255.0')]]],
      src: 'Sumber: datasheet Siemens 6ES7513-1AL02-0AB0', l: [] },
    di: { name: 'Modul masukan digital DI 16×24VDC HF', pn: '6ES7 521-1BH00-0AB0', sub: 'SIMATIC S7-1500, 16 kanal dalam 1 grup',
      role: 'Membaca emergency stop (%I0.0), Stop (%I0.1), Start (%I0.2), dan photoelectric tutup (%I0.3). Input delay diatur 3,2 ms agar pantulan kontak tombol tersaring.',
      g: [['Masukan', [T('Jumlah masukan', '16 digital, 1 grup (2 dapat dipakai sebagai counter)'), T('Tegangan nominal', '24 VDC'), T('Sinyal "0" / sinyal "1"', '−30…+5 V / +11…+30 V'), T('Arus masukan sinyal "1"', 'tipikal 2,5 mA'), T('Input delay (diatur)', '0,05 / 0,1 / 0,4 / 1,6 / 3,2 / 12,8 / 20 ms'), T('Kurva masukan', 'tipe 3 (IEC 61131)'), T('Sensor 2 kawat', 'dapat; arus diam maks. 1,5 mA')]],
        ['Catu dan daya', [T('Tegangan catu L+', '24 VDC (19,2…28,8 V), proteksi polaritas terbalik'), T('Arus dari L+', 'maks. 20 mA'), T('Daya dari bus belakang', '1,1 W'), T('Rugi daya', 'tipikal 2,6 W')]],
        ['Diagnosa dan kabel', [T('Diagnosa', 'pemantauan catu, putus kabel (I < 350 µA); alarm diagnosa dan proses'), T('Panjang kabel', 'berpelindung maks. 1000 m; tanpa pelindung maks. 600 m')]],
        ['Fisik', [T('Dimensi (L × T × D)', '35 × 147 × 129 mm'), T('Berat', 'sekitar 240 g'), T('Suhu kerja', 'maks. 60 °C (datar), 40 °C (tegak)'), T('Status HW / firmware', 'FS04 atau lebih baru / V2.2.0')]]],
      src: 'Sumber: datasheet Siemens 6ES7521-1BH00-0AB0', l: [] },
    dq: { name: 'Modul keluaran digital DQ 16×24VDC/0,5A HF', pn: '6ES7 522-1BH01-0AB0', sub: 'SIMATIC S7-1500, 16 kanal dalam 2 grup @ 8',
      role: 'Menggerakkan lampu hijau/kuning/merah (%Q0.0–0.2), kumparan relay K1 untuk heater (%Q0.3), dan LI1 inverter (%Q0.4). Beban kumparan K1 dan lampu harus di bawah 0,5 A per kanal.',
      g: [['Keluaran', [T('Jumlah keluaran', '16 transistor, P-switching (sourcing), 2 grup @ 8'), T('Tegangan keluaran', '24 VDC; sinyal "1" minimal L+ (−0,8 V)'), T('Arus per kanal', 'nominal dan maks. 0,5 A'), T('Arus per grup / per modul', 'maks. 4 A / maks. 8 A'), T('Beban lampu', 'maks. 5 W'), T('Rentang resistansi beban', '48 Ω – 12 kΩ'), T('Arus sisa sinyal "0"', 'maks. 0,5 mA'), T('Tunda keluaran (ohmik)', '"0"→"1" maks. 100 µs; "1"→"0" maks. 500 µs'), T('Frekuensi switching', 'ohmik 100 Hz; induktif 0,5 Hz; lampu 10 Hz')]],
        ['Proteksi dan diagnosa', [T('Proteksi hubung singkat', 'ya, elektronik (ambang tipikal 1 A)'), T('Diagnosa', 'putus kabel, hubung singkat, pemantauan catu, kesalahan kolektif'), T('Nilai pengganti', 'dapat diatur (saat CPU STOP keluaran diatur Turn off)'), T('Panjang kabel', 'berpelindung maks. 1000 m; tanpa pelindung maks. 600 m')]],
        ['Catu dan fisik', [T('Tegangan catu L+', '24 VDC (19,2…28,8 V), proteksi polaritas terbalik'), T('Arus dari L+ (elektronik)', 'maks. 30 mA'), T('Daya dari bus belakang / rugi daya', '1,1 W / tipikal 2 W'), T('Dimensi (L × T × D)', '35 × 147 × 129 mm'), T('Status HW / firmware', 'FS02 atau lebih baru / V1.1.0')]]],
      src: 'Sumber: datasheet Siemens 6ES7522-1BH01-0AB0', l: [] },
    ai: { name: 'Modul masukan analog AI 8×U/I/RTD/TC ST', pn: '6ES7 531-7KF00-0AB0', sub: 'SIMATIC S7-1500, 16 bit, akurasi 0,3 %, 8 kanal (4 kanal untuk RTD)',
      role: 'Membaca sensor suhu PT-100 pada kanal 0 dan menyajikannya sebagai %IW2 (Pt100_Raw) dalam satuan 0,1 °C. Hanya 4 dari 8 kanal yang dapat mengukur RTD.',
      g: [['Umum', [T('Jumlah kanal', '8; saat pengukuran resistansi/RTD hanya 4 kanal'), T('Resolusi', 'maks. 16 bit termasuk tanda'), T('Kesalahan penggunaan (seluruh suhu)', '±0,3 % untuk tegangan, arus, dan resistansi'), T('Satuan suhu', '°C / °F / K')]],
        ['Pengukuran RTD', [T('Pt100', 'didukung, tipe Standard dan Climate'), T('Arus ukur Pt100', '1,25 mA'), T('Kesalahan RTD', 'Pt Standard ±1,5 K; Pt Climate ±0,5 K'), T('Sambungan RTD', '3 kawat dan 4 kawat (kompensasi tahanan kabel); 2 kawat hanya untuk PTC'), T('Pemantauan putus kabel', 'ya (waktu konversi tambahan 9 ms)'), T('Penghalusan', 'none / weak / medium / strong')]],
        ['Rentang lain', [T('Tegangan', '±10 V, ±5 V, ±2,5 V, ±1 V, 1–5 V, ±250/±50/±500/±80 mV'), T('Arus', '0–20 mA, ±20 mA, 4–20 mA (beban 25 Ω)'), T('Termokopel', 'tipe B, E, J, K, N, R, S, T'), T('Waktu integrasi / konversi', '2,5 / 16,67 / 20 / 100 ms → 9 / 23 / 27 / 107 ms')]],
        ['Catu dan fisik', [T('Tegangan catu L+', '24 VDC (19,2…28,8 V)'), T('Arus dari L+ / daya bus / rugi daya', 'maks. 240 mA / 0,7 W / tipikal 2,7 W'), T('Panjang kabel', 'berpelindung: 800 m (U/I), 200 m (RTD), 50 m (TC)'), T('Status HW / firmware', 'FS04 / V2.0.0')]]],
      src: 'Sumber: datasheet Siemens 6ES7531-7KF00-0AB0', l: [] },
    aq: { name: 'Modul keluaran analog AQ 4×U/I ST', pn: '6ES7 532-5HD00-0AB0', sub: 'SIMATIC S7-1500, 16 bit, akurasi 0,3 %, 4 kanal dalam 1 grup',
      role: 'Mengeluarkan arus 4–20 mA dari %QW2 (Altivar_Speed, 0–27648) ke AI1 inverter. Pakai terminal arus (QI0), beban masukan inverter jauh di bawah batas 750 Ω.',
      g: [['Keluaran', [T('Jumlah keluaran', '4 analog'), T('Rentang tegangan', '0–10 V, 1–5 V, ±10 V'), T('Rentang arus', '0–20 mA, ±20 mA, 4–20 mA'), T('Beban pada keluaran arus', 'maks. 750 Ω; induktif maks. 10 mH'), T('Tegangan terbuka (keluaran arus)', 'maks. 22 V'), T('Resolusi', 'maks. 16 bit termasuk tanda')]],
        ['Waktu dan akurasi', [T('Waktu konversi', '0,5 ms per kanal; siklus semua kanal min. 3,2 ms'), T('Waktu tunak (beban ohmik)', '1,5 ms'), T('Kesalahan penggunaan', '±0,3 % (seluruh suhu); ±0,2 % pada 25 °C'), T('Kesalahan linearitas', '±0,15 %')]],
        ['Diagnosa', [T('Diagnosa', 'putus kabel (hanya keluaran arus), hubung singkat (hanya tegangan), overflow/underflow, pemantauan catu'), T('Nilai pengganti', 'dapat diatur; pada proyek: saat CPU STOP keluar 4 mA (nilai 0)'), T('Panjang kabel', 'berpelindung maks. 800 m (arus), 200 m (tegangan)')]],
        ['Catu dan fisik', [T('Tegangan catu L+', '24 VDC (19,2…28,8 V)'), T('Arus dari L+ / daya bus / rugi daya', 'maks. 190 mA / 0,6 W / tipikal 4 W'), T('Dimensi (L × T × D) / berat', '35 × 147 × 129 mm / sekitar 310 g'), T('Status HW / firmware', 'FS04 / V2.2.0')]]],
      src: 'Sumber: datasheet Siemens 6ES7532-5HD00-0AB0', l: [] },
    atv: { name: 'Inverter Schneider Altivar 12', pn: 'ATV12HU15M2', sub: 'Variable speed drive 1,5 kW (2 HP), masukan 1 fasa 200–240 V',
      role: 'Mengatur frekuensi dan kecepatan motor pengaduk. LI1 menerima perintah RUN dari %Q0.4; AI1 (mode arus 4–20 mA) menerima referensi dari %QW2; COM ke M0.',
      g: [['Daya', [T('Daya motor nominal', '1,5 kW (2 HP)'), T('Tegangan masukan', '200–240 V AC, 1 fasa, 50/60 Hz'), T('Arus masukan', '± 14,9 A (240 V) sampai 17,8 A (200 V)'), T('Tegangan keluaran', '3 fasa (U–V–W), maks. sebesar tegangan masukan'), T('Arus keluaran nominal', '7,5 A'), T('Rentang frekuensi keluaran', '0,5–400 Hz')]],
        ['Kontrol', [T('Masukan logika', '4 buah (LI1–LI4), logika source/sink dengan saklar'), T('Masukan analog', '1 buah (AI1): tegangan 0–10 V atau arus 0–20 mA / 4–20 mA (diatur AI1t)'), T('Keluaran relay', '1 buah (R1A/R1B/R1C), tidak dipakai'), T('Komunikasi', 'Modbus (tidak dipakai; kendali lewat terminal)'), T('Antarmuka', 'display 7 segmen, tombol navigasi, potensiometer')]],
        ['Proteksi dan fisik', [T('Proteksi bawaan', 'termal motor, arus lebih, tegangan lebih/kurang, hubung singkat keluaran'), T('Kelas proteksi', 'IP20, versi dengan heat sink')]]],
      l: [['Datasheet ATV12HU15M2 (Mouser)', 'https://www.mouser.com/datasheet/2/357/Altivar_12_ATV12HU15M2-1782510.pdf'], ['FAQ AI1 mode 4–20 mA (Schneider)', 'https://www.se.com/id/en/faqs/FA228115/']] },
    motor: { name: 'Motor induksi 3 fasa (pengaduk)', pn: '0,75 kW · 8 kutub · 680 rpm', sub: 'Motor induksi 3 fasa rotor sangkar, 50 Hz',
      role: 'Memutar poros pengaduk dengan frekuensi dari inverter. Pada 50 Hz kecepatan sinkron motor 8 kutub adalah 750 rpm, dan kecepatan nominal pada label 680 rpm. Data label dipakai untuk mengisi parameter drC- inverter (nPr, UnS, nCr, nSP).',
      g: [['Data label (nameplate)', [T('Jenis', 'Motor induksi 3 fasa, rotor sangkar'), T('Daya nominal', '0,75 kW (pada tabel laporan tertulis "0.75 W"; dibaca sebagai kW)'), T('Tegangan / hubungan belitan', '220 V Δ / 380 V Y'), T('Arus nominal', '4,13 A (Δ 220 V) / 2,39 A (Y 380 V)'), T('Kecepatan nominal', '680 rpm'), T('Jumlah kutub', '8'), T('Frekuensi', '50 Hz'), T('Faktor daya (cos φ)', 'belum diisi: kosong pada tabel laporan, salin dari label', 1)]],
        ['Turunan (perhitungan)', [T('Kecepatan sinkron pada 50 Hz', 'n = 120 × 50 / 8 = 750 rpm'), T('Slip nominal', '(750 − 680) / 750 ≈ 9,3 %'), T('Torsi nominal', 'T = P / ω ≈ 750 / (2π × 680/60) ≈ 10,5 N·m'), T('Hubungan belitan di proyek', 'Δ (220 V): inverter 1 fasa 200–240 V menghasilkan 3 fasa 220 V')]],
        ['Pengaturan ATV12 untuk motor ini', [T('nPr', '0,75 kW'), T('UnS / FrS', '220 V / 50 Hz'), T('nCr dan ItH', '4,13 A (hubungan Δ)'), T('nSP', '680 rpm'), T('COS', 'belum diisi (cos φ pada label)', 1)]]],
      note: 'Dengan 8 kutub, 100 % referensi (50 Hz) setara 750 rpm sinkron, bukan 1500 rpm seperti pada motor 4 kutub.',
      l: [] },
    hmi: { name: 'HMI Omron NB10W-TW01B', pn: 'NB10W-TW01B', sub: 'Panel sentuh seri NB, 10,1 inci',
      role: 'Layar operator lokal: mengatur target suhu, kecepatan, dan lama proses, serta memantau status. Dirancang di NB-Designer dan membaca/menulis alamat DB1 di PLC lewat Ethernet.',
      g: [['Spesifikasi', [T('Layar', 'TFT LCD berwarna 10,1 inci, layar sentuh (800 × 480 piksel)'), T('Catu daya', '24 VDC (rentang 20,4–27,6 VDC)'), T('Komunikasi', '1 port Ethernet, 1 port serial (RS-232C, D-sub 9 pin), USB host'), T('Perangkat lunak', 'NB-Designer versi 1.20 atau lebih baru'), T('Alamat IP proyek', '192.168.0.6 / 255.255.255.0, gateway 192.168.0.3')]]],
      l: [['Datasheet seri NB (Omron)', 'https://assets.omron.com/m/49748108769ab09b/original/NB-Series-Data-Sheet.pdf']] },
    router: { name: 'TP-Link TL-WR840N (N300 Wireless Router)', pn: 'TL-WR840N', sub: 'Router Wi-Fi 300 Mbps; spesifikasi mengacu datasheet v6.20',
      role: 'Berfungsi sebagai switch Ethernet dan access point Wi-Fi: PLC dan HMI lewat kabel LAN, komputer SCADA lewat Wi-Fi. IP LAN proyek 192.168.0.3, DHCP dimatikan.',
      g: [['Perangkat keras', [T('Port Ethernet', '4 × LAN 10/100 Mbps + 1 × WAN 10/100 Mbps'), T('Antena', '2 antena omni tetap (5 dBi)'), T('Tombol', 'WPS/Reset'), T('Catu daya', 'adaptor eksternal 9 VDC / 0,6 A'), T('Dimensi (L × D × T)', '182 × 128 × 35 mm')]],
        ['Nirkabel', [T('Standar', 'IEEE 802.11b/g/n'), T('Frekuensi', '2,412–2,472 GHz'), T('Kecepatan sinyal', '11n hingga 300 Mbps; 11g 54 Mbps; 11b 11 Mbps'), T('Keamanan', 'WEP, WPA/WPA2, WPA-PSK/WPA2-PSK')]],
        ['Perangkat lunak dan lingkungan', [T('Mode kerja', 'Wireless Router, Range Extender, Access Point, WISP'), T('DHCP', 'server, daftar klien, address reservation'), T('Suhu kerja / kelembapan', '0–40 °C / 10–90 % tanpa kondensasi')]]],
      note: 'Spesifikasi dapat berbeda antarversi perangkat keras (v1–v6); cocokkan dengan label router.',
      l: [['Datasheet TL-WR840N v6.20 (TP-Link)', 'https://static.tp-link.com/2018/201809/20180926/TL-WR840N%206.20%20Datasheet.pdf']] },
    pt100: { name: 'Sensor suhu PT-100', pn: 'RTD platina 100 Ω', sub: 'Probe di dalam wadah susu',
      role: 'Mengukur suhu susu. Terhubung ke terminal M0+ dan M0− kanal 0 modul AI RTD; hasil %IW2 dalam 0,1 °C (720 = 72,0 °C).',
      g: [['Karakteristik', [T('Resistansi pada 0 °C (R0)', '100 Ω'), T('Koefisien (α)', '0,00385 /°C'), T('Pendekatan', 'R ≈ R0 (1 + α·T)'), T('30 °C (batas bawah setting)', '111,7 Ω'), T('63 °C (target LTLT)', '124,4 Ω'), T('72 °C', '127,8 Ω'), T('95 °C (batas atas setting)', '136,6 Ω')]],
        ['Sambungan ke modul', [T('Jumlah kabel probe', 'cek pada probe: modul AI RTD ini memerlukan sambungan 3 atau 4 kawat untuk Pt100', 1)]]],
      l: [] },
    photo: { name: 'Sensor photoelectric BJM DDT-P', pn: 'BJM DDT-P (Autonics BJ Series)', sub: 'Diffuse reflective, keluaran PNP', img: ['assets/images/foto-photoelectric.jpg', 'Foto referensi: Autonics BJ300-DDT (seri BJ). Bentuk dapat berbeda dari sensor pada panel.', 'https://www.autonics.com/model/BJ300-DDT-P'],
      role: 'Menghadap tutup wadah: bila tutup terpasang, cahaya terpantul dan keluaran BK mengirim +24 V ke %I0.3 (Sensor_tutup), sehingga interlock aman.',
      g: [['Spesifikasi', [T('Metode deteksi', 'Diffuse reflective (DDT)'), T('Jenis keluaran', 'PNP (sourcing): +24 V saat objek terdeteksi'), T('Tegangan kerja', '12–24 VDC'), T('Warna kabel', 'BN (+24 V), BU (0 V), BK (sinyal ke %I0.3)'), T('Jarak deteksi', 'belum diisi: lihat label tipe sensor (mm)', 1)]]],
      l: [['Katalog BJ Series (Autonics)', 'https://res.cloudinary.com/iwh/image/upload/q_auto,g_center/assets/1/26/Catalogue_Sheet_-_BJ_Series.pdf']] },
    heater: { name: 'Heater 220 VAC dan relay K1', pn: 'Pemanas · Relay 24 VDC', sub: 'Rangkaian pemanas susu',
      role: 'Kumparan K1 digerakkan %Q0.3 (24 VDC); kontak NO K1 menyambung fasa L ke heater. Keluaran PLC berarus kecil tidak boleh langsung ke heater. Beban kumparan harus di bawah 0,5 A per kanal DQ.',
      g: [['Data', [T('Heater', '220 VAC; daya belum diisi: lihat label (W); arus I = P / V', 1), T('Relay K1: kumparan', '24 VDC'), T('Relay K1: kontak', 'NO untuk beban 220 VAC; rating kontak belum diisi (A)', 1)]]],
      l: [] },
    panel: { name: 'Lampu indikator dan tombol panel', pn: '22 mm · 24 VDC', sub: 'Antarmuka operator di panel',
      role: 'Emergency stop (NC) ke %I0.0, Stop (NO) ke %I0.1, Start (NO) ke %I0.2; lampu hijau/kuning/merah ke %Q0.0–%Q0.2.',
      g: [['Data', [T('Emergency stop', 'push button jamur 22 mm, kontak NC, mengunci (latching)'), T('Tombol Start / Stop', 'push button 22 mm, kontak NO'), T('Lampu indikator', '3 buah 24 VDC: hijau, kuning, merah'), T('Catu', '24 VDC dari PLC (L+/M)')]]],
      l: [] }
  };
  const ds = $('#ds'), dsb = $('#ds-body');
  let dsFocus = null;
  function openDS(id) {
    const d = DS[id]; if (!d) return;
    dsFocus = document.activeElement;
    const parent = { cpu: ['plc', 'Modul PLC'], di: ['plc', 'Modul PLC'], dq: ['plc', 'Modul PLC'], ai: ['plc', 'Modul PLC'], aq: ['plc', 'Modul PLC'], pt100: ['suhu', 'Sensor suhu, heater, relay'], heater: ['suhu', 'Sensor suhu, heater, relay'] }[id];
    let html = '<div class="dshead"><span class="pn">' + d.pn + '</span><h3 id="ds-title">' + d.name + '</h3><p>' + d.sub + '</p></div><div class="dsbody">';
    if (parent) html += '<button class="btn dsback" data-ds="' + parent[0] + '">← ' + parent[1] + '</button>';
    if (d.img) html += '<figure style="margin:0 0 6px;text-align:center"><img src="' + d.img[0] + '" alt="' + d.name + '" style="max-width:240px;margin:auto;border:1px solid var(--line);border-radius:10px"><figcaption>' + d.img[1] + ' Sumber foto: <a href="' + d.img[2] + '" target="_blank" rel="noopener">autonics.com</a>.</figcaption></figure>';
    html += '<h4>Peran pada AGI-MILK</h4><div class="role">' + d.role + '</div>';
    if (d.pick) html += '<h4>Pilih modul</h4><div class="picker">' + d.pick.map(p => '<button class="pick" data-ds="' + p[0] + '"><span class="mono2">' + p[2] + '</span><b>' + p[1] + '</b><small>' + p[3] + '</small></button>').join('') + '</div>';
    d.g.forEach(g => { html += '<h4>' + g[0] + '</h4><table class="spec"><tbody>' + g[1].map(r => '<tr><td>' + r[0] + '</td><td' + (r[2] ? ' class="todo"' : '') + '>' + r[1] + '</td></tr>').join('') + '</tbody></table>'; });
    if (d.note) html += '<p class="dsfoot">' + d.note + '</p>';
    if (d.l && d.l.length) html += '<h4>Datasheet produsen</h4><div class="dslinks">' + d.l.map(l => '<a class="btn" href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + ' ↗</a>').join('') + '</div>';
    if (d.src) html += '<p class="dsfoot">' + d.src + '.</p>';
    if (!d.pick) html += '<p class="dsfoot">Ringkasan dari datasheet produsen dan laporan proyek. Nilai bertanda kuning belum diisi dan perlu disalin dari label perangkat.</p>';
    html += '</div>';
    dsb.innerHTML = html; ds.classList.add('open'); ds.scrollTop = 0; $('#ds-close').focus();
  }
  function closeDS() { ds.classList.remove('open'); if (dsFocus) dsFocus.focus(); }
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-ds]'); if (c) { openDS(c.dataset.ds); return; }
    if (ds.classList.contains('open') && (e.target === ds || e.target.id === 'ds-close')) closeDS();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ds.classList.contains('open')) closeDS(); });

  /* ---------- topik program SCADA ---------- */
  const pt = $('#ptabs');
  if (pt) pt.addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    $$('.tab', pt).forEach(t => t.setAttribute('aria-selected', t === b));
    $$('.proto').forEach(p => { p.hidden = p.dataset.p !== b.dataset.p; });
  });

  /* ---------- mode presentasi ---------- */
  const pres = $('#present'), cnt = $('#pcount');
  const slides = secs.slice(); let cur = 0;
  function showSlide(i) { cur = Math.max(0, Math.min(slides.length - 1, i)); slides.forEach((s, k) => s.classList.toggle('cur', k === cur)); cnt.textContent = (cur + 1) + ' / ' + slides.length; window.scrollTo(0, 0); }
  function enter() { document.body.classList.add('present'); showSlide(0); }
  function leave() { document.body.classList.remove('present'); slides.forEach(s => s.classList.remove('cur')); }
  pres.addEventListener('click', enter); $('#pexit').addEventListener('click', leave);
  $('#pprev').addEventListener('click', () => showSlide(cur - 1)); $('#pnext').addEventListener('click', () => showSlide(cur + 1));
  document.addEventListener('keydown', e => {
    if (!document.body.classList.contains('present') || lb.classList.contains('open') || ds.classList.contains('open')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); showSlide(cur + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); showSlide(cur - 1); }
    if (e.key === 'Escape') leave();
  });
})();
