const express = require('express');
const cors = require('cors');
const cookieParser = require("cookie-parser");
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4030;

// Middleware
app.use(cors({
  origin: "https://clarencefe.smartkos.com",
  credentials: true
}));
// Increase body parser limit untuk support base64 images (max 10MB)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());


// Import semua routes
const authRoutes = require('./routes/auth.routes');
const penggunaRoutes = require('./routes/pengguna.routes');
const usersRoutes = require('./routes/users.routes');
const roomRoutes = require('./routes/room.routes');
const adminRoutes = require('./routes/admin.routes');
const pendaftaranKosRoutes = require('./routes/pendaftaranKos.routes');
const unitSewaRoutes = require('./routes/unitSewa.routes');
const tagihanRoutes = require('./routes/tagihan.routes');
const airRoutes = require('./routes/air.routes');
const listrikRoutes = require('./routes/listrik.routes');
const pelanggaranRoutes = require('./routes/pelanggaran.routes');
const unitPropertiRoutes = require('./routes/unitProperti.routes');
const propertiRoutes = require('./routes/properti.routes');
const tenagaKosRoutes = require('./routes/tenagaKos.routes');
const paketRoutes = require("./routes/paket.routes");
const pengaduanRoutes = require("./routes/pengaduan.routes");
const otpRoutes = require("./routes/otp.routes");
const surveyRoutes = require('./routes/survey.routes');



app.use("/api", otpRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/pengguna', penggunaRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/my-rooms', roomRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pendaftaran-kos', pendaftaranKosRoutes);
app.use('/api/unit-sewa', unitSewaRoutes);
app.use('/api/unit-properti', unitPropertiRoutes);
app.use('/api/properti', propertiRoutes);
app.use('/api/tagihan', tagihanRoutes);
app.use('/api/air', airRoutes);
app.use('/api/listrik', listrikRoutes);
app.use('/api/pelanggaran', pelanggaranRoutes);
app.use('/api/tenaga-kos', tenagaKosRoutes);
app.use('/api/pelanggaran-user', pelanggaranRoutes);
app.use("/api/paket", paketRoutes);
app.use("/api/pengaduan", pengaduanRoutes);
app.use('/api/otp/survey', surveyRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});

module.exports = app;
