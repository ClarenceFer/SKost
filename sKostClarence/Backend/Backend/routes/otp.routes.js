// routes/otp.routes.js
const express = require('express');
const router = express.Router();
const otpController = require('../controllers/otp.controller');
const pengeluaranManualController = require('../controllers/pengeluaranManual.controller');
const dokumentasiKosController = require('../controllers/dokumentasiKos.controller');

// 1. CEK EMAIL
router.post('/auth/check-email', otpController.checkEmail);

// 2. SIGNUP
router.post('/otp/signup', otpController.signup);

// 3. GET USER BY SUPABASE ID
router.get('/otp/auth/me', otpController.getMe);

// 4. GET TENAGA KOS STATUS
router.get('/otp/tenaga-kos/my-status', otpController.getTenagaKosStatus);

// 5. CHECK USER
router.post('/otp/auth/check-user', otpController.checkUser);

// 6. GET OWNER STATUS
router.get('/otp/pendaftaran-kos/my-status', otpController.getOwnerStatus);
router.get('/otp/pendaftaran-kos/my-all-status', otpController.getOwnerAllStatus);
// UPDATE PENDAFTARAN KOS (edit data)
router.put('/otp/pendaftaran-kos/:id_pendaftaran', otpController.updatePendaftaranKos);
// RESUBMIT PENDAFTARAN KOS (ubah status ke pending)
router.put('/otp/pendaftaran-kos/:id_pendaftaran/resubmit', otpController.resubmitPendaftaranKos);

// 7. GET MY ROOMS
router.get('/otp/my-rooms', otpController.getMyRooms);

// 8. GET PELANGGARAN BY USER
router.get('/otp/pelanggaran', otpController.getPelanggaran);

// 9. CREATE PELANGGARAN
router.post('/otp/pelanggaran', otpController.createPelanggaran);

// 10. UPDATE PELANGGARAN
router.patch('/otp/pelanggaran/:id', otpController.updatePelanggaran);

// 11. UPDATE STATUS PELANGGARAN
router.patch('/otp/pelanggaran/:id/status', otpController.updateStatusPelanggaran);

// 12. DELETE PELANGGARAN
router.delete('/otp/pelanggaran/:id', otpController.deletePelanggaran);

// 13. GET PENGAJUAN BY USER
router.get('/otp/pengaduan', otpController.getPengaduan);

// 14. GET UNIT SEWA BY USER (untuk pengaduan)
router.get('/otp/pengaduan/unit-sewa', otpController.getUnitSewaForPengaduan);

// 15. CREATE PENGAJUAN
router.post('/otp/pengaduan', otpController.createPengaduan);

// 16. GET PROPERTI BY PEMILIK
router.get('/otp/properti/milik', otpController.getPropertiMilik);

// 17. GET UNIT PROPERTI BY PEMILIK
router.get('/otp/unit-properti/milik', otpController.getUnitPropertiMilik);

// 18. CREATE UNIT PROPERTI
router.post('/otp/unit-properti', otpController.createUnitProperti);

// 19. GET PENGAJUAN BY KOS
router.get('/otp/pengaduan/kos/:id_pendaftaran', otpController.getPengaduanByKos);

// 19.1. UPDATE RESpon Pengaduan
router.patch('/otp/pengaduan/:id_pengaduan/respon', otpController.updateResponPengaduan);

// 20. GET PELANGGARAN BY KOS
router.get('/otp/pelanggaran/kos/:id_pendaftaran', otpController.getPelanggaranByKos);

// 21. GET TENAGA KOS BY KOS
router.get('/otp/tenaga-kos/kos/:id_pendaftaran', otpController.getTenagaKosByKos);

// 22. GET STOK BARANG BY KOS
router.get('/otp/stok-barang/kos/:id_pendaftaran', otpController.getStokBarangByKos);

// 30. CREATE STOK BARANG
router.post('/otp/stok-barang', otpController.createStokBarang);

// 31. UPDATE STOK BARANG
router.put('/otp/stok-barang/:id', otpController.updateStokBarang);

// 32. DELETE STOK BARANG
router.delete('/otp/stok-barang/:id', otpController.deleteStokBarang);

// 33. UPDATE QUANTITY STOK BARANG (tambah/kurang dengan tracking)
router.patch('/otp/stok-barang/:id/quantity', otpController.updateQuantityStok);

// 37. GET TRANSAKSI STOK BY KOS (untuk laporan keuangan)
router.get('/otp/transaksi-stok/kos/:id_pendaftaran', otpController.getTransaksiStokByKos);

// 38. UPDATE INFORMASI KOS
router.put('/otp/pendaftaran-kos/:id_pendaftaran/informasi', otpController.updateInformasiKos);

// 23. CREATE KAMAR KOS
router.post('/otp/unit-sewa/kamar-kos', otpController.createKamarKos);

// 23.1 UPDATE KAMAR KOS
router.put('/otp/unit-sewa/:id_unit_sewa', otpController.updateKamarKos);

// 24. GET PAKET
router.get('/otp/paket', otpController.getPaket);

// 24.1. GET PAKET BY KOS (untuk pemilik/pengelola)
router.get('/otp/paket/kos/:id_pendaftaran', otpController.getPaketByKos);

// 25. CREATE PAKET (hanya pengelola)
router.post('/otp/paket', otpController.createPaket);

// 26. UPDATE PAKET (hanya pengelola)
router.put('/otp/paket/:id', otpController.updatePaket);

// 27. DELETE PAKET (hanya pengelola)
router.delete('/otp/paket/:id', otpController.deletePaket);

// 28. ADD TENAGA KOS (hanya pemilik)
router.post('/otp/tenaga-kos', otpController.addTenagaKos);

// 29. DELETE TENAGA KOS (hanya pemilik)
router.delete('/otp/tenaga-kos/:id', otpController.deleteTenagaKos);

// 33. CREATE TAGIHAN (hanya pemilik)
router.post('/otp/tagihan', otpController.createTagihan);

// 34. GET TAGIHAN BY USER (untuk penyewa)
router.get('/otp/tagihan', otpController.getTagihanByUser);

// 35. GET TAGIHAN BY KOS (untuk pemilik/pengelola)
router.get('/otp/tagihan/kos/:id_pendaftaran', otpController.getTagihanByKos);

// 35.1. GET LAPORAN KEUANGAN PENYEWA (untuk pemilik/pengelola)
router.get('/otp/laporan-keuangan-penyewa/kos/:id_pendaftaran', otpController.getLaporanKeuanganPenyewa);

// 36. APPROVE TAGIHAN (untuk pemilik/pengelola)
router.patch('/otp/tagihan/:id/approve', otpController.approveTagihan);

// 37. UPDATE TAGIHAN (untuk upload bukti pembayaran)
router.patch('/otp/tagihan/:id', otpController.updateTagihan);

// 38. CREATE JADWAL PEKERJA
router.post('/otp/jadwal-pekerja', otpController.createJadwalPekerja);

// 39. GET JADWAL PEKERJA BY KOS
router.get('/otp/jadwal-pekerja/kos/:id_pendaftaran', otpController.getJadwalPekerjaByKos);

// 40. GET JADWAL PEKERJA BY PEKERJA
router.get('/otp/jadwal-pekerja/my-jadwal', otpController.getJadwalPekerjaByPekerja);

// 41. UPDATE JADWAL PEKERJA
router.put('/otp/jadwal-pekerja/:id', otpController.updateJadwalPekerja);

// 42. DELETE JADWAL PEKERJA
router.delete('/otp/jadwal-pekerja/:id', otpController.deleteJadwalPekerja);

// 43. CREATE LOG PEKERJAAN
router.post('/otp/log-pekerjaan', otpController.createLogPekerjaan);

// 44. GET LOG PEKERJAAN BY JADWAL
router.get('/otp/log-pekerjaan/jadwal/:id_jadwal', otpController.getLogPekerjaanByJadwal);

// 45. METERAN AIR - CREATE
router.post('/otp/meteran-air', otpController.createMeteranAir);

// 46. METERAN AIR - GET BY KOS
router.get('/otp/meteran-air/kos/:id_pendaftaran', otpController.getMeteranAirByKos);

// 47. METERAN AIR - DELETE
router.delete('/otp/meteran-air/:id', otpController.deleteMeteranAir);

// 48. METERAN LISTRIK - CREATE
router.post('/otp/meteran-listrik', otpController.createMeteranListrik);

// 49. METERAN LISTRIK - GET BY KOS
router.get('/otp/meteran-listrik/kos/:id_pendaftaran', otpController.getMeteranListrikByKos);

// 50. METERAN LISTRIK - DELETE
router.delete('/otp/meteran-listrik/:id', otpController.deleteMeteranListrik);

// 51. PENGELUARAN MANUAL - GET BY KOS
router.get('/otp/pengeluaran-manual/kos/:id_pendaftaran', pengeluaranManualController.getPengeluaranManualByKos);

// 52. PENGELUARAN MANUAL - CREATE
router.post('/otp/pengeluaran-manual', pengeluaranManualController.createPengeluaranManual);

// 53. PENGELUARAN MANUAL - UPDATE
router.put('/otp/pengeluaran-manual/:id', pengeluaranManualController.updatePengeluaranManual);

// 54. PENGELUARAN MANUAL - DELETE
router.delete('/otp/pengeluaran-manual/:id', pengeluaranManualController.deletePengeluaranManual);

// 55. DOKUMENTASI KOS - GET BY KOS
router.get('/otp/dokumentasi-kos/kos/:id_pendaftaran', dokumentasiKosController.getDokumentasiByKos);

// 56. DOKUMENTASI KOS - CREATE
router.post('/otp/dokumentasi-kos', dokumentasiKosController.createDokumentasi);

// 57. DOKUMENTASI KOS - UPDATE
router.put('/otp/dokumentasi-kos/:id', dokumentasiKosController.updateDokumentasi);

// 58. DOKUMENTASI KOS - DELETE
router.delete('/otp/dokumentasi-kos/:id', dokumentasiKosController.deleteDokumentasi);

module.exports = router;
