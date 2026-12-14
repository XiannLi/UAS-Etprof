// Pemeriksa kasus.json. Jalankan: node cek-kasus.js
// Memastikan format benar dan mengingatkan Aturan Pembuatan Kasus di proposal.
const fs = require("fs");
const JAWABAN = ["Asli", "Hoaks", "Phishing", "Belum Bisa Dipastikan"];
const LANJUT = ["bagikan", "data", "uang"];
let galat = 0, saran = 0;
const err = (m) => { galat++; console.log("GALAT  " + m); };
const wrn = (m) => { saran++; console.log("CEK    " + m); };

let d;
try { d = JSON.parse(fs.readFileSync(__dirname + "/kasus.json", "utf8")); }
catch (e) { console.log("kasus.json tidak bisa dibaca. Biasanya ada koma atau tanda kutip yang kurang.\n" + e.message); process.exit(1); }

if (!Array.isArray(d.urutan) || !d.level) { console.log("Harus ada 'urutan' (daftar) dan 'level' (objek)."); process.exit(1); }
const adegan = (a, p) => { if (!a || !a.set || !Array.isArray(a.tokoh) || !Array.isArray(a.dialog) || !a.dialog.length) err(p + ": adegan harus punya set, tokoh, dialog"); };
const ids = new Set();

for (const lv of d.urutan) {
  const L = d.level[lv];
  if (!L) { err(`level '${lv}' ada di urutan tapi tidak ada di level`); continue; }
  for (const f of ["judul", "pangkat"]) if (!L[f]) err(`${lv}: '${f}' kosong`);
  adegan(L.pembuka, lv + ".pembuka"); adegan(L.endingBaik, lv + ".endingBaik"); adegan(L.endingBuruk, lv + ".endingBuruk");
  if (!L.kesimpulan || !Array.isArray(L.kesimpulan.opsi) || !L.kesimpulan.opsi.some(o => o[1])) err(`${lv}: kesimpulan butuh minimal satu opsi benar (true)`);
  if (!Array.isArray(L.lapor) || L.lapor[2] >= L.lapor[1].length) err(`${lv}: 'lapor' = [pertanyaan, [opsi], indeksBenar]`);
  L.kasus.forEach((k, i) => {
    const p = `${lv}#${i + 1}`;
    if (!k.id) err(p + ": 'id' kosong"); else if (ids.has(k.id)) err(p + ": id ganda " + k.id); else ids.add(k.id);
    if (!JAWABAN.includes(k.jawaban)) err(`${p}: jawaban harus salah satu dari ${JAWABAN.join(", ")}`);
    if (!LANJUT.includes(k.lanjut)) err(`${p}: lanjut harus salah satu dari ${LANJUT.join(", ")}`);
    for (const f of ["jenis", "alasan", "verifikasi", "jejak"]) if (!k[f]) err(`${p}: '${f}' kosong`);
    if (!Array.isArray(k.bagian) || !k.bagian.length) err(p + ": 'bagian' kosong");
    adegan(k.adegan, p + ".adegan");
    // Aturan Pembuatan Kasus
    const teks = JSON.stringify(k);
    if (/https?:\/\//i.test(teks)) wrn(`${p}: ada tautan http(s). Tautan sebaiknya dinonaktifkan atau ditulis tanpa skema.`);
    (teks.match(/[\w.-]+@[\w-]+(\.[\w-]+)+/g) || []).forEach(m => { if (!/\.(example|test|invalid)$/.test(m)) wrn(`${p}: email '${m}' sebaiknya memakai domain rekaan (.example)`); });
    (teks.match(/\b(?:\+62|0)8\d[\d -]{7,}\d/g) || []).forEach(m => wrn(`${p}: nomor '${m}' tampak seperti nomor asli. Samarkan (mis. 8XX-XXXX).`));
  });
}
console.log(`\nSelesai: ${ids.size} kasus diperiksa, ${galat} galat, ${saran} saran.`);
process.exit(galat ? 1 : 0);
