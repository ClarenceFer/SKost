const express = require("express");
const router = express.Router();
const pengaduanController = require("../controllers/pengaduan.controller");
const { authenticateToken } = require("../middleware/auth.middleware");

// GET daftar unit sewa milik user (untuk dropdown)
router.get("/unit-sewa", authenticateToken, pengaduanController.getUnitSewaByUser);

// GET daftar pengaduan berdasarkan pengguna (tenant)
router.get("/", authenticateToken, pengaduanController.getPengaduanByUser);

// POST tambah pengaduan
router.post("/", authenticateToken, pengaduanController.tambahPengaduan);

// 🆕 GET pengaduan berdasarkan kos (untuk pemilik/pengelola)
router.get("/kos/:id_pendaftaran", authenticateToken, pengaduanController.getPengaduanByKos);

// 🆕 PATCH update respon pengaduan
router.patch("/:id_pengaduan/respon", authenticateToken, pengaduanController.updateResponPengaduan);

module.exports = router;