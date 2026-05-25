const express = require("express");
const router = express.Router();
const paketController = require("../controllers/paket.controller");
const { authenticateToken } = require("../middleware/auth.middleware");

// ambil daftar paket
router.get("/", authenticateToken, paketController.getAllPaket);

// tambah paket
router.post("/", authenticateToken, paketController.tambahPaket);

module.exports = router;
