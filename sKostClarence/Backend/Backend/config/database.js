// config/database.js
const mysql = require('mysql2/promise');

// Database connection pool untuk MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql.srusun.id',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'clarence',  
  password: process.env.DB_PASSWORD || 'ClarenceSRusunDB!2025',  
  database: process.env.DB_NAME || 'clarence',  
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00'
});

// Test database connection dan inisialisasi
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Connected to MySQL database');
    connection.release(); // Melepaskan koneksi kembali ke pool
    // Otomatis jalankan inisialisasi tambahan (kolom dan constraint)
    await initializeDatabase();
  } catch (err) {
    console.error('Error connecting to database:', err);
    // Exit process jika koneksi gagal total pada startup
    process.exit(1);
  }
})();

// Fungsi bantuan untuk mengeksekusi query
async function executeQuery(sql, values = []) {
    try {
        const [rows] = await pool.execute(sql, values);
        return rows;
    } catch (error) {
        // Abaikan error jika tabel/kolom sudah ada/tidak ada, kecuali untuk error fatal
        if (error.code !== 'ER_DUP_FIELDNAME' && error.code !== 'ER_TABLE_EXISTS_ERROR' && error.code !== 'ER_CANT_DROP_FIELD_OR_KEY') {
            throw error; 
        }
    }
}

// Fungsi untuk inisialisasi database (tambahkan kolom jika belum ada)
async function initializeDatabase() {
  console.log('\n--- Memulai Inisialisasi Database MySQL ---');
  try {
    await initTerdaftarOlehPemilikColumn();
    await setupUnitSewaIdPenggunaNullable();
    await setupUnitSewaTanggalNullable();
    await setupUnitSewaStatusValues();
    await addUnitSewaDepositColumn();
    await createStokBarangTable();
    await createTenagaKosTable();
    await createTransaksiStokTable();
    await createJadwalPekerjaTable();
    await createLogPekerjaanTable();
    await addTagihanColumns();
    await setupTagihanStatusValues();
    await addPaketIdPropertiColumn();
    await addPaketIdUnitSewaColumn();
    await addPaketFotoPaketColumn();
    await setupPaketColumnsNullable();
    await addPelanggaranBuktiColumn();
    await setupPelanggaranStatusColumn();
    await addFasilitasColumns();
    await addAirListrikColumns();
    await createPengeluaranManualTable();
    await addDokumentasiPeraturanColumns();
    await createDokumentasiKosTable();
    await setupFotoProfileTextColumn();
    await addFotoKosColumn();
    await addPaketIdPenggunaColumn();
    await setupPendaftaranKosStatusVerifikasi();
    await setupFotoDokumentasiColumn();
    await setupUnitPropertiStatusColumns();
    await setupUnitSewaDurasiColumn();
    await createSurveyBukuTamuTable();
    await setupJadwalPekerjaStatusColumn();
    await setupPengaduanStatusKeluhan();
    await setupJadwalPekerjaForeignKey();
    await setupTransaksiStokForeignKey();
    await addNamaBarangToTransaksiStok();
    await setupLogPekerjaanFotoUrlColumn();
    await setupLogPekerjaanForeignKey();
    await addCatatanPenolakanColumn();
    await addHargaSewaColumns();
    console.log('--- Inisialisasi Database MySQL Selesai ---');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

// --- Fungsi Inisialisasi MySQL (Diadaptasi dari PostgreSQL) ---


async function checkColumnExists(tableName, columnName) {
    const sql = `
        SELECT 1 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = ? 
        AND COLUMN_NAME = ?
    `;
    const [rows] = await pool.execute(sql, [tableName, columnName]);
    // Karena pool.execute mengembalikan [rows, fields], kita hanya perlu memeriksa panjang rows
    return rows.length > 0;
}

async function getColumnInfo(tableName, columnName) {
    const sql = `SELECT DATA_TYPE, COLUMN_TYPE, IS_NULLABLE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`;
    const [rows] = await pool.execute(sql, [tableName, columnName]);
    return rows.length > 0 ? rows[0] : null;
}

// ... (Semua fungsi inisialisasi lainnya tetap sama)

async function initTerdaftarOlehPemilikColumn() {
    const exists = await checkColumnExists('pengguna', 'terdaftar_oleh_pemilik');

    if (!exists) {
        console.log('Menambahkan kolom terdaftar_oleh_pemilik...');
        await executeQuery(`
            ALTER TABLE pengguna 
            ADD COLUMN terdaftar_oleh_pemilik TINYINT(1) DEFAULT 0
        `);
        console.log('Kolom terdaftar_oleh_pemilik berhasil ditambahkan.');
    }
}

async function setupUnitSewaIdPenggunaNullable() {
    const info = await getColumnInfo('unit_sewa', 'id_pengguna');

    if (info && info.IS_NULLABLE === 'NO') {
        console.log('Mengizinkan nilai NULL pada unit_sewa.id_pengguna...');
        // MySQL ALTER COLUMN untuk mengubah nullable
        await executeQuery(`ALTER TABLE unit_sewa MODIFY id_pengguna INT NULL`);
        console.log('Constraint NOT NULL pada unit_sewa.id_pengguna berhasil dihapus.');
    }
}

async function setupUnitSewaTanggalNullable() {
    const columns = ['tanggal_mulai_sewa', 'tanggal_selesai_sewa'];

    for (const column of columns) {
        const info = await getColumnInfo('unit_sewa', column);
        if (info && info.IS_NULLABLE === 'NO') {
            console.log(`Mengizinkan nilai NULL pada unit_sewa.${column}...`);
            await executeQuery(`ALTER TABLE unit_sewa MODIFY ${column} DATE NULL`);
            console.log(`Constraint NOT NULL pada unit_sewa.${column} berhasil dihapus.`);
        }
    }
}

async function setupUnitSewaStatusValues() {
    const allowedStatuses = ['belum_disewa', 'aktif', 'selesai', 'dibatalkan'];
    const statusString = allowedStatuses.map(s => `'${s}'`).join(',');
    
    // Di MySQL, umumnya menggunakan tipe ENUM untuk ini, atau membiarkan validasi di level aplikasi.
    // Untuk inisialisasi skema, kita akan memastikan kolom ada.
    const exists = await checkColumnExists('unit_sewa', 'status_sewa');

    if (exists) {
        console.log('Mengubah kolom status_sewa menjadi ENUM yang sesuai (jika perlu)...');
        await executeQuery(`
            ALTER TABLE unit_sewa 
            MODIFY COLUMN status_sewa ENUM(${statusString}) NOT NULL DEFAULT 'belum_disewa'
        `);
        console.log('Kolom status_sewa unit_sewa berhasil diubah.');
    } 
    // Jika tidak ada (kasus yang tidak mungkin terjadi jika tabel sudah dibuat), 
    // kode ini akan diabaikan.
}

async function addUnitSewaDepositColumn() {
    const exists = await checkColumnExists('unit_sewa', 'deposit');

    if (!exists) {
        console.log('Menambahkan kolom deposit ke unit_sewa...');
        await executeQuery(`
            ALTER TABLE unit_sewa 
            ADD COLUMN deposit DECIMAL(15, 2) DEFAULT 0
        `);
        console.log('Kolom deposit berhasil ditambahkan ke unit_sewa.');
    }
}

async function addTagihanColumns() {
    try {
        // foto_bukti_pembayaran
        let fotoCheck = await getColumnInfo('tagihan', 'foto_bukti_pembayaran');
        
        if (!fotoCheck) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN foto_bukti_pembayaran LONGTEXT
            `);
            console.log('Added foto_bukti_pembayaran column to tagihan table (LONGTEXT)');
        } else if (fotoCheck.DATA_TYPE !== 'longtext') {
            // Ubah ke LONGTEXT untuk menampung gambar base64 yang besar
            await executeQuery(`
                ALTER TABLE tagihan 
                MODIFY COLUMN foto_bukti_pembayaran LONGTEXT
            `);
            console.log(`Altered foto_bukti_pembayaran column from ${fotoCheck.DATA_TYPE} to LONGTEXT`);
        }
        
        // tanggal_pembayaran
        if (!await checkColumnExists('tagihan', 'tanggal_pembayaran')) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN tanggal_pembayaran DATE
            `);
            console.log('Added tanggal_pembayaran column to tagihan table');
        }

        // metode_pembayaran_denda
        if (!await checkColumnExists('tagihan', 'metode_pembayaran_denda')) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN metode_pembayaran_denda VARCHAR(20)
            `);
            console.log('Added metode_pembayaran_denda column to tagihan table');
        }

        // biaya_tambahan
        if (!await checkColumnExists('tagihan', 'biaya_tambahan')) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN biaya_tambahan DECIMAL(15, 2) DEFAULT 0
            `);
            console.log('Added biaya_tambahan column to tagihan table');
        }

        // meteran columns
        const needsMeteranAwal = !await checkColumnExists('tagihan', 'meteran_awal');
        const needsMeteranAkhir = !await checkColumnExists('tagihan', 'meteran_akhir');
        const needsHargaPerUnit = !await checkColumnExists('tagihan', 'harga_per_unit');

        if (needsMeteranAwal) {
            await executeQuery(`ALTER TABLE tagihan ADD COLUMN meteran_awal DECIMAL(15, 2)`);
        } else {
            // Update existing column if it exists but is too small
            const [colInfo] = await pool.query(`
                SELECT COLUMN_TYPE FROM information_schema.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tagihan' AND COLUMN_NAME = 'meteran_awal'
            `);
            if (colInfo.length > 0 && colInfo[0].COLUMN_TYPE.includes('DECIMAL(10')) {
                await executeQuery(`ALTER TABLE tagihan MODIFY COLUMN meteran_awal DECIMAL(15, 2)`);
                console.log('Updated meteran_awal column to DECIMAL(15, 2)');
            }
        }
        if (needsMeteranAkhir) {
            await executeQuery(`ALTER TABLE tagihan ADD COLUMN meteran_akhir DECIMAL(15, 2)`);
        } else {
            const [colInfo] = await pool.query(`
                SELECT COLUMN_TYPE FROM information_schema.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tagihan' AND COLUMN_NAME = 'meteran_akhir'
            `);
            if (colInfo.length > 0 && colInfo[0].COLUMN_TYPE.includes('DECIMAL(10')) {
                await executeQuery(`ALTER TABLE tagihan MODIFY COLUMN meteran_akhir DECIMAL(15, 2)`);
                console.log('Updated meteran_akhir column to DECIMAL(15, 2)');
            }
        }
        if (needsHargaPerUnit) {
            await executeQuery(`ALTER TABLE tagihan ADD COLUMN harga_per_unit DECIMAL(15, 2)`);
        } else {
            const [colInfo] = await pool.query(`
                SELECT COLUMN_TYPE FROM information_schema.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tagihan' AND COLUMN_NAME = 'harga_per_unit'
            `);
            if (colInfo.length > 0 && colInfo[0].COLUMN_TYPE.includes('DECIMAL(10')) {
                await executeQuery(`ALTER TABLE tagihan MODIFY COLUMN harga_per_unit DECIMAL(15, 2)`);
                console.log('Updated harga_per_unit column to DECIMAL(15, 2)');
            }
        }
        
        if (needsMeteranAwal || needsMeteranAkhir || needsHargaPerUnit) {
             console.log('Added meteran columns to tagihan table.');
        }

        // merged_group_id untuk tracking tagihan yang di-merge
        if (!await checkColumnExists('tagihan', 'merged_group_id')) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN merged_group_id VARCHAR(100) NULL
            `);
            console.log('Added merged_group_id column to tagihan table');
        }

        // updated_at column
        if (!await checkColumnExists('tagihan', 'updated_at')) {
            await executeQuery(`
                ALTER TABLE tagihan 
                ADD COLUMN updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
            `);
            console.log('Added updated_at column to tagihan table');
        }

    } catch (error) {
        console.error('Error adding tagihan columns:', error.message);
    }
}

async function setupTagihanStatusValues() {
    const allowedStatuses = ['belum_dibayar', 'sudah_dibayar', 'terlambat', 'menunggu_konfirmasi'];
    const statusString = allowedStatuses.map(s => `'${s}'`).join(',');

    // Di MySQL, kita akan menggunakan ENUM
    const exists = await checkColumnExists('tagihan', 'status_tagihan');
    
    if (exists) {
        console.log('Mengubah kolom status_tagihan menjadi ENUM yang sesuai...');
        try {
             await executeQuery(`
                ALTER TABLE tagihan 
                MODIFY COLUMN status_tagihan ENUM(${statusString}) NOT NULL DEFAULT 'belum_dibayar'
            `);
            console.log('Updated tagihan_status_tagihan_check constraint to include menunggu_konfirmasi');
        } catch (error) {
            console.error('Error modifying tagihan status column:', error.message);
        }
    } else {
        console.log('Kolom status_tagihan tidak ditemukan. Pastikan tabel tagihan sudah dibuat dengan kolom status_tagihan.');
    }
}

async function createStokBarangTable() {
    await executeQuery(`
        CREATE TABLE IF NOT EXISTS stok_barang (
            id_stok INT AUTO_INCREMENT PRIMARY KEY,
            id_pendaftaran INT REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
            nama_barang VARCHAR(150) NOT NULL,
            posisi_barang VARCHAR(150) NOT NULL,
            jumlah INT NOT NULL DEFAULT 0,
            satuan VARCHAR(50) DEFAULT 'unit',
            harga_satuan DECIMAL(12,2) DEFAULT 0,
            catatan TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    // Add minimal_stok column if it doesn't exist
    await addMinimalStokColumn();
    // Add foto_barang column if it doesn't exist
    await addFotoBarangColumn();
}

async function addMinimalStokColumn() {
    try {
        const exists = await checkColumnExists('stok_barang', 'minimal_stok');

        if (!exists) {
            console.log('Menambahkan kolom minimal_stok ke tabel stok_barang...');
            
            await executeQuery(`
                ALTER TABLE stok_barang 
                ADD COLUMN minimal_stok INT DEFAULT 0
            `);

            console.log('Kolom minimal_stok berhasil ditambahkan ke tabel stok_barang.');
        }
    } catch (error) {
        console.error('Error adding minimal_stok column:', error.message);
    }
}

async function addFotoBarangColumn() {
    try {
        const exists = await checkColumnExists('stok_barang', 'foto_barang');

        if (!exists) {
            console.log('Menambahkan kolom foto_barang ke tabel stok_barang...');
            
            await executeQuery(`
                ALTER TABLE stok_barang 
                ADD COLUMN foto_barang TEXT
            `);
            
            console.log('Kolom foto_barang berhasil ditambahkan ke tabel stok_barang.');
        } else {
            console.log('Kolom foto_barang sudah ada di tabel stok_barang.');
        }
    } catch (error) {
        console.error('Error adding foto_barang column:', error.message);
    }
}

async function createTenagaKosTable() {
    await executeQuery(`
        CREATE TABLE IF NOT EXISTS tenaga_kos (
            id_tenaga INT AUTO_INCREMENT PRIMARY KEY,
            id_pendaftaran INT REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
            id_pengguna INT REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
            peran ENUM('pekerja','pengelola') NOT NULL,
            catatan TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

async function createTransaksiStokTable() {
    await executeQuery(`
        CREATE TABLE IF NOT EXISTS transaksi_stok (
            id_transaksi INT AUTO_INCREMENT PRIMARY KEY,
            id_stok INT REFERENCES stok_barang(id_stok) ON DELETE SET NULL,
            id_pendaftaran INT REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
            jenis_transaksi ENUM('masuk','keluar') NOT NULL,
            jumlah INT NOT NULL,
            harga_total DECIMAL(12,2) DEFAULT 0,
            keterangan TEXT,
            id_pengguna INT REFERENCES pengguna(id_pengguna),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

async function createJadwalPekerjaTable() {
    await executeQuery(`
        CREATE TABLE IF NOT EXISTS jadwal_pekerja (
            id_jadwal INT AUTO_INCREMENT PRIMARY KEY,
            id_pendaftaran INT REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
            id_pekerja INT REFERENCES tenaga_kos(id_tenaga) ON DELETE CASCADE,
            judul_pekerjaan VARCHAR(255) NOT NULL,
            deskripsi TEXT,
            jenis_pekerjaan ENUM('cleaning','maintenance','lainnya') NOT NULL,
            hari_jadwal VARCHAR(100) NOT NULL,
            waktu_jadwal TIME,
            tanggal_deadline DATE,
            status ENUM('aktif','terjadwal','selesai','dibatalkan') DEFAULT 'aktif',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);
}

async function createLogPekerjaanTable() {
    await executeQuery(`
        CREATE TABLE IF NOT EXISTS log_pekerjaan (
            id_log INT AUTO_INCREMENT PRIMARY KEY,
            id_jadwal INT REFERENCES jadwal_pekerja(id_jadwal) ON DELETE CASCADE,
            id_pekerja INT REFERENCES tenaga_kos(id_tenaga) ON DELETE CASCADE,
            id_pendaftaran INT REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
            keterangan TEXT NOT NULL,
            foto_url LONGTEXT,
            status ENUM('selesai','ditolak') DEFAULT 'selesai',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

async function addPaketIdPropertiColumn() {
    const checkIdProperti = await checkColumnExists('paket', 'id_properti');
    const checkJenisPaket = await checkColumnExists('paket', 'jenis_paket');
    const checkDeskripsi = await checkColumnExists('paket', 'deskripsi');

    if (!checkIdProperti) {
        console.log('Menambahkan kolom id_properti ke tabel paket...');
        
        await executeQuery(`
            ALTER TABLE paket 
            ADD COLUMN id_properti INT REFERENCES properti(id_properti) ON DELETE CASCADE
        `);

        console.log('Kolom id_properti berhasil ditambahkan.');
    }
    
    if (!checkJenisPaket) {
        await executeQuery(`
            ALTER TABLE paket 
            ADD COLUMN jenis_paket VARCHAR(255)
        `);
    }

    if (!checkDeskripsi) {
        await executeQuery(`
            ALTER TABLE paket 
            ADD COLUMN deskripsi TEXT
        `);
    }

    if (!checkIdProperti || !checkJenisPaket || !checkDeskripsi) {
        console.log('Kolom id_properti, jenis_paket, dan/atau deskripsi berhasil ditambahkan ke tabel paket.');
    }
}

async function addPaketIdUnitSewaColumn() {
    try {
        const exists = await checkColumnExists('paket', 'id_unit_sewa');

        if (!exists) {
            console.log('Menambahkan kolom id_unit_sewa ke tabel paket...');
            
            await executeQuery(`
                ALTER TABLE paket 
                ADD COLUMN id_unit_sewa INT REFERENCES unit_sewa(id_unit_sewa) ON DELETE CASCADE
            `);

            console.log('Kolom id_unit_sewa berhasil ditambahkan ke tabel paket.');
        }
    } catch (error) {
        console.error('Error adding id_unit_sewa column:', error.message);
    }
}

async function addPaketFotoPaketColumn() {
    try {
        let fotoCheck = await getColumnInfo('paket', 'foto_paket');

        if (!fotoCheck) {
            await executeQuery(`
                ALTER TABLE paket 
                ADD COLUMN foto_paket LONGTEXT
            `);
            console.log('Added foto_paket column to paket table (LONGTEXT)');
        } else if (fotoCheck.DATA_TYPE !== 'longtext') {
            await executeQuery(`
                ALTER TABLE paket 
                MODIFY COLUMN foto_paket LONGTEXT
            `);
            console.log(`Altered foto_paket column from ${fotoCheck.DATA_TYPE} to LONGTEXT`);
        }
    } catch (error) {
        console.error('Error adding foto_paket column:', error.message);
    }
}

async function setupPaketColumnsNullable() {
    try {
        // nomor_resi
        const nomorResiCheck = await getColumnInfo('paket', 'nomor_resi');
        if (nomorResiCheck && nomorResiCheck.IS_NULLABLE === 'NO') {
            console.log('Mengubah kolom nomor_resi menjadi nullable...');
            await executeQuery(`ALTER TABLE paket MODIFY nomor_resi VARCHAR(255) NULL`); // Ubah sesuai tipe data aslinya jika tidak diketahui
            console.log('Kolom nomor_resi berhasil diubah menjadi nullable.');
        }

        // tanggal_tiba
        const tanggalTibaCheck = await getColumnInfo('paket', 'tanggal_tiba');
        if (tanggalTibaCheck && tanggalTibaCheck.IS_NULLABLE === 'NO') {
            console.log('Mengubah kolom tanggal_tiba menjadi nullable...');
            await executeQuery(`ALTER TABLE paket MODIFY tanggal_tiba DATE NULL`);
            console.log('Kolom tanggal_tiba berhasil diubah menjadi nullable.');
        }

        // id_unit (Diasumsikan tipe INT)
        const idUnitCheck = await getColumnInfo('paket', 'id_unit');
        if (idUnitCheck && idUnitCheck.IS_NULLABLE === 'NO') {
            console.log('Mengubah kolom id_unit menjadi nullable...');
            await executeQuery(`ALTER TABLE paket MODIFY id_unit INT NULL`);
            console.log('Kolom id_unit berhasil diubah menjadi nullable.');
        }
    } catch (error) {
        console.error('Error setting up paket columns nullable:', error.message);
    }
}

async function addPelanggaranBuktiColumn() {
    try {
        let buktiCheck = await getColumnInfo('pelanggaran', 'bukti_pelanggaran');

        if (!buktiCheck) {
            await executeQuery(`
                ALTER TABLE pelanggaran 
                ADD COLUMN bukti_pelanggaran LONGTEXT
            `);
            console.log('Added bukti_pelanggaran column to pelanggaran table (LONGTEXT)');
        } else if (buktiCheck.DATA_TYPE !== 'longtext') {
            await executeQuery(`
                ALTER TABLE pelanggaran 
                MODIFY COLUMN bukti_pelanggaran LONGTEXT
            `);
            console.log(`Altered bukti_pelanggaran column from ${buktiCheck.DATA_TYPE} to LONGTEXT`);
        }
    } catch (error) {
        console.error('Error adding pelanggaran bukti column:', error.message);
    }
}

async function setupPelanggaranStatusColumn() {
    try {
        let statusCheck = await getColumnInfo('pelanggaran', 'status_penanganan');

        if (!statusCheck) {
            await executeQuery(`
                ALTER TABLE pelanggaran 
                ADD COLUMN status_penanganan VARCHAR(50) DEFAULT 'Belum Ditangani'
            `);
            console.log('Added status_penanganan column to pelanggaran table (VARCHAR(50))');
        } else {
            // Check if column size is too small (less than 50)
            const currentSize = statusCheck.CHARACTER_MAXIMUM_LENGTH || 0;
            if (currentSize < 50) {
                await executeQuery(`
                    ALTER TABLE pelanggaran 
                    MODIFY COLUMN status_penanganan VARCHAR(50) DEFAULT 'Belum Ditangani'
                `);
                console.log(`Altered status_penanganan column from VARCHAR(${currentSize}) to VARCHAR(50)`);
            }
        }
    } catch (error) {
        console.error('Error setting up pelanggaran status column:', error.message);
    }
}

async function addFasilitasColumns() {
    try {
        // fasilitas_umum to pendaftaran_kos
        if (!await checkColumnExists('pendaftaran_kos', 'fasilitas_umum')) {
            console.log('Menambahkan kolom fasilitas_umum ke tabel pendaftaran_kos...');
            await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                ADD COLUMN fasilitas_umum TEXT
            `);
            console.log('Kolom fasilitas_umum berhasil ditambahkan ke tabel pendaftaran_kos.');
        }

        // fasilitas_khusus to unit_properti
        if (!await checkColumnExists('unit_properti', 'fasilitas_khusus')) {
            console.log('Menambahkan kolom fasilitas_khusus ke tabel unit_properti...');
            await executeQuery(`
                ALTER TABLE unit_properti 
                ADD COLUMN fasilitas_khusus TEXT
            `);
            console.log('Kolom fasilitas_khusus berhasil ditambahkan ke tabel unit_properti.');
        }
    } catch (error) {
        console.error('Error adding fasilitas columns:', error.message);
    }
}

async function addAirListrikColumns() {
    try {
        // Cek dan buat tabel air
        const [tableCheck] = await pool.execute(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() AND table_name = 'air'
        `);

        if (tableCheck.length === 0) {
            console.log('Membuat tabel air...');
            await executeQuery(`
                CREATE TABLE air (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    id_unit_sewa INT REFERENCES unit_sewa(id_unit_sewa) ON DELETE CASCADE,
                    judul TEXT,
                    nilai_meteran DECIMAL(10,2),
                    tanggal DATE,
                    foto_meteran LONGTEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            console.log('Tabel air berhasil dibuat.');
        }

        // Add columns to air table
        let infoJudulAir = await getColumnInfo('air', 'judul');
        if (!infoJudulAir) {
            console.log('Menambahkan kolom judul ke tabel air...');
            await executeQuery(`ALTER TABLE air ADD COLUMN judul TEXT`);
            console.log('Kolom judul berhasil ditambahkan ke tabel air.');
        } else if (infoJudulAir.DATA_TYPE !== 'longtext' && infoJudulAir.DATA_TYPE !== 'mediumtext' && infoJudulAir.DATA_TYPE !== 'text') {
            await executeQuery(`ALTER TABLE air MODIFY COLUMN judul TEXT`);
            console.log(`Altered judul column from ${infoJudulAir.DATA_TYPE} to TEXT`);
        }
        
        if (!await checkColumnExists('air', 'nilai_meteran')) {
            await executeQuery(`ALTER TABLE air ADD COLUMN nilai_meteran DECIMAL(15,2)`);
        } else {
            // Update existing column if it's too small
            const [colInfo] = await pool.query(`
                SELECT COLUMN_TYPE FROM information_schema.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'air' AND COLUMN_NAME = 'nilai_meteran'
            `);
            if (colInfo.length > 0 && colInfo[0].COLUMN_TYPE.includes('DECIMAL(10')) {
                await executeQuery(`ALTER TABLE air MODIFY COLUMN nilai_meteran DECIMAL(15,2)`);
                console.log('Updated air.nilai_meteran column to DECIMAL(15, 2)');
            }
        }
        
        if (!await checkColumnExists('air', 'tanggal')) {
            await executeQuery(`ALTER TABLE air ADD COLUMN tanggal DATE`);
        }
        
        if (!await checkColumnExists('air', 'id_unit_sewa')) {
            await executeQuery(`ALTER TABLE air ADD COLUMN id_unit_sewa INT REFERENCES unit_sewa(id_unit_sewa) ON DELETE CASCADE`);
        }

        let infoFotoAir = await getColumnInfo('air', 'foto_meteran');
        if (!infoFotoAir) {
            await executeQuery(`ALTER TABLE air ADD COLUMN foto_meteran LONGTEXT`);
            console.log('Kolom foto_meteran berhasil ditambahkan ke tabel air.');
        } else if (infoFotoAir.DATA_TYPE !== 'longtext') {
            await executeQuery(`ALTER TABLE air MODIFY COLUMN foto_meteran LONGTEXT`);
            console.log(`Altered foto_meteran column from ${infoFotoAir.DATA_TYPE} to LONGTEXT`);
        }


        // Add columns to listrik table (asumsi tabel listrik sudah ada)
        let infoJudulListrik = await getColumnInfo('listrik', 'judul');
        if (!infoJudulListrik) {
            console.log('Menambahkan kolom judul ke tabel listrik...');
            await executeQuery(`ALTER TABLE listrik ADD COLUMN judul TEXT`);
            console.log('Kolom judul berhasil ditambahkan ke tabel listrik.');
        } else if (infoJudulListrik.DATA_TYPE !== 'longtext' && infoJudulListrik.DATA_TYPE !== 'mediumtext' && infoJudulListrik.DATA_TYPE !== 'text') {
            await executeQuery(`ALTER TABLE listrik MODIFY COLUMN judul TEXT`);
            console.log(`Altered judul column from ${infoJudulListrik.DATA_TYPE} to TEXT`);
        }

        let infoFotoListrik = await getColumnInfo('listrik', 'foto_meteran');
        if (!infoFotoListrik) {
            console.log('Menambahkan kolom foto_meteran ke tabel listrik...');
            await executeQuery(`ALTER TABLE listrik ADD COLUMN foto_meteran LONGTEXT`);
            console.log('Kolom foto_meteran berhasil ditambahkan ke tabel listrik.');
        } else if (infoFotoListrik.DATA_TYPE !== 'longtext') {
            await executeQuery(`ALTER TABLE listrik MODIFY COLUMN foto_meteran LONGTEXT`);
            console.log(`Altered foto_meteran column from ${infoFotoListrik.DATA_TYPE} to LONGTEXT`);
        }

    } catch (error) {
        console.error('Error adding air/listrik columns:', error.message);
    }
}

async function createPengeluaranManualTable() {
    try {
        const [checkTable] = await pool.execute(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() AND table_name = 'pengeluaran_manual'
        `);

        if (checkTable.length === 0) {
            console.log('Membuat tabel pengeluaran_manual...');
            await executeQuery(`
                CREATE TABLE pengeluaran_manual (
                    id_pengeluaran INT AUTO_INCREMENT PRIMARY KEY,
                    id_pendaftaran INT NOT NULL REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
                    kategori VARCHAR(100) NOT NULL,
                    deskripsi TEXT,
                    jumlah DECIMAL(15, 2) NOT NULL,
                    tanggal DATE NOT NULL DEFAULT (CURRENT_DATE()),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Tabel pengeluaran_manual berhasil dibuat.');
        } else {
            console.log('Tabel pengeluaran_manual sudah ada.');
        }
    } catch (error) {
        console.error('Error creating pengeluaran_manual table:', error.message);
    }
}

async function addDokumentasiPeraturanColumns() {
    try {
        // dokumentasi column
        if (!await checkColumnExists('pendaftaran_kos', 'dokumentasi')) {
            console.log('Menambahkan kolom dokumentasi ke pendaftaran_kos...');
            await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                ADD COLUMN dokumentasi TEXT
            `);
            console.log('Kolom dokumentasi berhasil ditambahkan.');
        }

        // peraturan column
        if (!await checkColumnExists('pendaftaran_kos', 'peraturan')) {
            console.log('Menambahkan kolom peraturan ke pendaftaran_kos...');
            await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                ADD COLUMN peraturan TEXT
            `);
            console.log('Kolom peraturan berhasil ditambahkan.');
        }
    } catch (error) {
        console.error('Error adding dokumentasi/peraturan columns:', error.message);
    }
}

async function createDokumentasiKosTable() {
    try {
        const [checkTable] = await pool.execute(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() AND table_name = 'dokumentasi_kos'
        `);

        if (checkTable.length === 0) {
            console.log('Membuat tabel dokumentasi_kos...');
            await executeQuery(`
                CREATE TABLE dokumentasi_kos (
                    id_dokumentasi INT AUTO_INCREMENT PRIMARY KEY,
                    id_pendaftaran INT NOT NULL REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE,
                    foto_dokumentasi TEXT NOT NULL,
                    deskripsi TEXT,
                    urutan INT DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Tabel dokumentasi_kos berhasil dibuat.');
        } else {
            console.log('Tabel dokumentasi_kos sudah ada.');
        }
    } catch (error) {
        console.error('Error creating dokumentasi_kos table:', error.message);
    }
}

async function setupFotoProfileTextColumn() {
    try {
        const columnInfo = await getColumnInfo('pengguna', 'foto_profile');

        if (columnInfo) {
            const currentType = columnInfo.DATA_TYPE;

            if (currentType !== 'longtext' && currentType !== 'mediumtext' && currentType !== 'text') {
                await executeQuery(`
                    ALTER TABLE pengguna 
                    MODIFY COLUMN foto_profile TEXT
                `);
                console.log(`Kolom foto_profile berhasil diubah dari ${currentType} ke TEXT.`);
            } else {
                console.log('Kolom foto_profile sudah bertipe TEXT.');
            }
        } else {
            // If column doesn't exist, create it as TEXT
            await executeQuery(`
                ALTER TABLE pengguna 
                ADD COLUMN foto_profile TEXT
            `);
            console.log('Kolom foto_profile berhasil ditambahkan sebagai TEXT.');
        }
    } catch (error) {
        console.error('Error setting up foto_profile TEXT column:', error.message);
    }
}

async function addFotoKosColumn() {
    try {
        const columnInfo = await getColumnInfo('pendaftaran_kos', 'foto_kos');

        if (!columnInfo) {
            // If column doesn't exist, create it as LONGTEXT for base64 images
            await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                ADD COLUMN foto_kos LONGTEXT
            `);
            console.log('✓ Kolom foto_kos berhasil ditambahkan ke pendaftaran_kos sebagai LONGTEXT.');
        } else {
            const dataType = columnInfo.DATA_TYPE;
            const columnType = columnInfo.COLUMN_TYPE;
            
            console.log(`Current foto_kos column type: ${columnType} (${dataType})`);
            
            // If it's not LONGTEXT, convert it to LONGTEXT for base64 images
            if (dataType !== 'longtext') {
                console.log(`Mengubah kolom foto_kos dari ${columnType} ke LONGTEXT...`);
                try {
                    await executeQuery(`
                        ALTER TABLE pendaftaran_kos 
                        MODIFY COLUMN foto_kos LONGTEXT
                    `);
                    console.log(`✓ Kolom foto_kos berhasil diubah dari ${columnType} ke LONGTEXT.`);
                } catch (modifyError) {
                    console.error(`✗ Error modifying foto_kos column:`, modifyError.message);
                    // Try MEDIUMTEXT as fallback
                    try {
                        await executeQuery(`
                            ALTER TABLE pendaftaran_kos 
                            MODIFY COLUMN foto_kos MEDIUMTEXT
                        `);
                        console.log(`✓ Kolom foto_kos diubah ke MEDIUMTEXT sebagai fallback.`);
                    } catch (fallbackError) {
                        console.error(`✗ Error with MEDIUMTEXT fallback:`, fallbackError.message);
                    }
                }
            } else {
                console.log('✓ Kolom foto_kos sudah bertipe LONGTEXT.');
            }
        }
    } catch (error) {
        console.error('✗ Error adding/modifying foto_kos column:', error.message);
    }
}

// Setup foto_dokumentasi column for dokumentasi_kos
async function setupFotoDokumentasiColumn() {
    try {
        console.log('\n--- Setting up foto_dokumentasi column ---');
        const columnInfo = await getColumnInfo('dokumentasi_kos', 'foto_dokumentasi');

        if (!columnInfo) {
            // If column doesn't exist, create it as LONGTEXT for base64 images
            await executeQuery(`
                ALTER TABLE dokumentasi_kos 
                ADD COLUMN foto_dokumentasi LONGTEXT
            `);
            console.log('✓ Kolom foto_dokumentasi berhasil ditambahkan ke dokumentasi_kos sebagai LONGTEXT.');
        } else {
            const dataType = columnInfo.DATA_TYPE;
            const columnType = columnInfo.COLUMN_TYPE;
            
            console.log(`Current foto_dokumentasi column type: ${columnType} (${dataType})`);
            
            // If it's not LONGTEXT, convert it to LONGTEXT for base64 images
            if (dataType !== 'longtext') {
                console.log(`Mengubah kolom foto_dokumentasi dari ${columnType} ke LONGTEXT...`);
                try {
                    await executeQuery(`
                        ALTER TABLE dokumentasi_kos 
                        MODIFY COLUMN foto_dokumentasi LONGTEXT
                    `);
                    console.log(`✓ Kolom foto_dokumentasi berhasil diubah dari ${columnType} ke LONGTEXT.`);
                } catch (modifyError) {
                    console.error(`✗ Error modifying foto_dokumentasi column:`, modifyError.message);
                    // Try MEDIUMTEXT as fallback
                    try {
                        await executeQuery(`
                            ALTER TABLE dokumentasi_kos 
                            MODIFY COLUMN foto_dokumentasi MEDIUMTEXT
                        `);
                        console.log(`✓ Kolom foto_dokumentasi diubah ke MEDIUMTEXT sebagai fallback.`);
                    } catch (fallbackError) {
                        console.error(`✗ Error with MEDIUMTEXT fallback:`, fallbackError.message);
                    }
                }
            } else {
                console.log('✓ Kolom foto_dokumentasi sudah bertipe LONGTEXT.');
            }
        }
        console.log('--- Setup foto_dokumentasi column selesai ---\n');
    } catch (error) {
        console.error('✗ Error adding/modifying foto_dokumentasi column:', error.message);
    }
}

// Setup status_isi and status_buka columns for unit_properti
async function setupUnitPropertiStatusColumns() {
    try {
        console.log('\n--- Setting up unit_properti status columns ---');
        
        // Check and fix status_isi
        const statusIsiInfo = await getColumnInfo('unit_properti', 'status_isi');
        if (statusIsiInfo) {
            const dataType = statusIsiInfo.DATA_TYPE;
            const columnType = statusIsiInfo.COLUMN_TYPE;
            
            console.log(`Current status_isi column type: ${columnType} (${dataType})`);
            
            if (dataType !== 'tinyint' && dataType !== 'bit') {
                console.log(`Mengubah kolom status_isi dari ${columnType} ke TINYINT(1)...`);
                try {
                    await executeQuery(`
                        ALTER TABLE unit_properti 
                        MODIFY COLUMN status_isi TINYINT(1) DEFAULT 0
                    `);
                    console.log(`✓ Kolom status_isi berhasil diubah menjadi TINYINT(1).`);
                } catch (modifyError) {
                    console.error(`✗ Error modifying status_isi column:`, modifyError.message);
                }
            } else {
                console.log('✓ Kolom status_isi sudah bertipe TINYINT/BOOLEAN.');
            }
        }
        
        // Check and fix status_buka
        const statusBukaInfo = await getColumnInfo('unit_properti', 'status_buka');
        if (statusBukaInfo) {
            const dataType = statusBukaInfo.DATA_TYPE;
            const columnType = statusBukaInfo.COLUMN_TYPE;
            
            console.log(`Current status_buka column type: ${columnType} (${dataType})`);
            
            if (dataType !== 'tinyint' && dataType !== 'bit') {
                console.log(`Mengubah kolom status_buka dari ${columnType} ke TINYINT(1)...`);
                try {
                    await executeQuery(`
                        ALTER TABLE unit_properti 
                        MODIFY COLUMN status_buka TINYINT(1) DEFAULT 1
                    `);
                    console.log(`✓ Kolom status_buka berhasil diubah menjadi TINYINT(1).`);
                } catch (modifyError) {
                    console.error(`✗ Error modifying status_buka column:`, modifyError.message);
                }
            } else {
                console.log('✓ Kolom status_buka sudah bertipe TINYINT/BOOLEAN.');
            }
        }
        
        console.log('--- Setup unit_properti status columns selesai ---\n');
    } catch (error) {
        console.error('✗ Error setting up unit_properti status columns:', error.message);
    }
}

// Setup durasi column for unit_sewa
async function setupUnitSewaDurasiColumn() {
    try {
        console.log('\n--- Setting up unit_sewa durasi column ---');
        const columnInfo = await getColumnInfo('unit_sewa', 'durasi');
        
        if (columnInfo) {
            const dataType = columnInfo.DATA_TYPE;
            const columnType = columnInfo.COLUMN_TYPE;
            
            console.log(`Current durasi column type: ${columnType} (${dataType})`);
            
            // If it's not VARCHAR or ENUM, convert it to VARCHAR(20)
            if (dataType !== 'varchar' && dataType !== 'enum') {
                console.log(`Mengubah kolom durasi dari ${columnType} ke VARCHAR(20)...`);
                try {
                    await executeQuery(`
                        ALTER TABLE unit_sewa 
                        MODIFY COLUMN durasi VARCHAR(20)
                    `);
                    console.log(`✓ Kolom durasi berhasil diubah menjadi VARCHAR(20).`);
                } catch (modifyError) {
                    console.error(`✗ Error modifying durasi column:`, modifyError.message);
                    // Try ENUM as fallback
                    try {
                        await executeQuery(`
                            ALTER TABLE unit_sewa 
                            MODIFY COLUMN durasi ENUM('harian', 'bulanan', 'tahunan')
                        `);
                        console.log(`✓ Kolom durasi diubah ke ENUM sebagai fallback.`);
                    } catch (enumError) {
                        console.error(`✗ Error with ENUM fallback:`, enumError.message);
                    }
                }
            } else {
                console.log('✓ Kolom durasi sudah bertipe VARCHAR/ENUM.');
            }
        } else {
            // If column doesn't exist, create it
            console.log('Kolom durasi tidak ditemukan, akan dibuat...');
            try {
                await executeQuery(`
                    ALTER TABLE unit_sewa 
                    ADD COLUMN durasi VARCHAR(20)
                `);
                console.log('✓ Kolom durasi berhasil ditambahkan sebagai VARCHAR(20).');
            } catch (addError) {
                console.error('✗ Error adding durasi column:', addError.message);
            }
        }
        
        console.log('--- Setup unit_sewa durasi column selesai ---\n');
    } catch (error) {
        console.error('✗ Error setting up unit_sewa durasi column:', error.message);
    }
}

async function addPaketIdPenggunaColumn() {
    try {
        const exists = await checkColumnExists('paket', 'id_pengguna');

        if (!exists) {
            console.log('Menambahkan kolom id_pengguna ke tabel paket...');
            
            // REFERENCES pengguna(id_pengguna) ON DELETE SET NULL
            await executeQuery(`
                ALTER TABLE paket 
                ADD COLUMN id_pengguna INT REFERENCES pengguna(id_pengguna) ON DELETE SET NULL
            `);

            console.log('Kolom id_pengguna berhasil ditambahkan ke tabel paket.');
        } else {
            console.log('Kolom id_pengguna sudah ada di tabel paket.');
        }
    } catch (error) {
        console.error('Error adding id_pengguna column to paket:', error.message);
    }
}

// Setup status_verifikasi column for pendaftaran_kos
async function setupPendaftaranKosStatusVerifikasi() {
  try {
    console.log('\n--- Setting up status_verifikasi column ---');
    const exists = await checkColumnExists('pendaftaran_kos', 'status_verifikasi');
    
    if (exists) {
      console.log('Kolom status_verifikasi sudah ada, memeriksa tipe...');
      
      // Check current column type
      const columnInfo = await getColumnInfo('pendaftaran_kos', 'status_verifikasi');
      
      if (columnInfo) {
        const currentType = columnInfo.COLUMN_TYPE;
        console.log(`Current column type: ${currentType}`);
        
        // Check if column type is already correct
        if (currentType.includes('VARCHAR(20)') || currentType.includes("ENUM('pending','approved','rejected')")) {
          console.log('Kolom status_verifikasi sudah memiliki tipe yang benar');
          return;
        }
        
        // Modify column to VARCHAR(20) to accept 'pending', 'approved', 'rejected'
        console.log('Memperbaiki kolom status_verifikasi menjadi VARCHAR(20)...');
        try {
          await executeQuery(`
            ALTER TABLE pendaftaran_kos 
            MODIFY COLUMN status_verifikasi VARCHAR(20) DEFAULT 'pending'
          `);
        } catch (error) {
          console.error('Error modifying to VARCHAR(20):', error.message);
          // If modification fails, try to change to ENUM
          if (error.code !== 'ER_DUP_FIELDNAME') {
            console.log('Mencoba mengubah ke ENUM...');
            try {
              await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                MODIFY COLUMN status_verifikasi ENUM('pending', 'approved', 'rejected') DEFAULT 'pending'
              `);
            } catch (enumError) {
              console.error('✗ Error modifying status_verifikasi column to ENUM:', enumError.message);
            }
          }
        }
      } else {
        console.log('Tidak dapat membaca informasi kolom');
      }
    } else {
      console.log('Kolom status_verifikasi tidak ditemukan, akan dibuat...');
      await executeQuery(`
        ALTER TABLE pendaftaran_kos 
        ADD COLUMN status_verifikasi VARCHAR(20) DEFAULT 'pending'
      `);
      console.log('✓ Kolom status_verifikasi berhasil ditambahkan');
    }
    console.log('--- Setup status_verifikasi column selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up status_verifikasi column:', error.message);
    console.error('Error details:', error);
  }
}

// Fungsi untuk membuat atau memastikan tabel survey_buku_tamu ada dengan kolom yang benar
async function createSurveyBukuTamuTable() {
  try {
    console.log('--- Memulai setup survey_buku_tamu table ---');
    
    // Cek apakah tabel sudah ada
    const [tables] = await executeQuery(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'survey_buku_tamu'
    `);
    
    if (tables.length === 0) {
      // Buat tabel jika belum ada
      await executeQuery(`
        CREATE TABLE survey_buku_tamu (
          id_survey INT AUTO_INCREMENT PRIMARY KEY,
          id_pendaftaran INT NOT NULL,
          nama_tamu VARCHAR(255) NOT NULL,
          waktu_kunjungan DATETIME NOT NULL,
          keterangan TEXT,
          follow_up TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran_kos(id_pendaftaran) ON DELETE CASCADE
        )
      `);
      console.log('✓ Tabel survey_buku_tamu berhasil dibuat');
    } else {
      console.log('✓ Tabel survey_buku_tamu sudah ada');
      
      // Pastikan kolom yang diperlukan ada
      const requiredColumns = [
        { name: 'id_pendaftaran', type: 'INT NOT NULL' },
        { name: 'nama_tamu', type: 'VARCHAR(255) NOT NULL' },
        { name: 'waktu_kunjungan', type: 'DATETIME NOT NULL' },
        { name: 'keterangan', type: 'TEXT' },
        { name: 'follow_up', type: 'TEXT' },
        { name: 'created_at', type: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
        { name: 'updated_at', type: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' }
      ];
      
      for (const col of requiredColumns) {
        const colInfo = await getColumnInfo('survey_buku_tamu', col.name);
        if (!colInfo) {
          // Tambahkan kolom jika belum ada
          try {
            await executeQuery(`
              ALTER TABLE survey_buku_tamu 
              ADD COLUMN ${col.name} ${col.type}
            `);
            console.log(`✓ Kolom ${col.name} berhasil ditambahkan`);
          } catch (addError) {
            // Jika error karena kolom sudah ada (race condition), skip
            if (addError.code === 'ER_DUP_FIELDNAME') {
              console.log(`✓ Kolom ${col.name} sudah ada (ditemukan setelah pengecekan)`);
            } else {
              console.error(`✗ Error adding column ${col.name}:`, addError.message);
              throw addError;
            }
          }
        } else {
          // Jika kolom sudah ada, pastikan tipe datanya benar
          if (col.name === 'nama_tamu' && colInfo.DATA_TYPE !== 'varchar') {
            try {
              await executeQuery(`
                ALTER TABLE survey_buku_tamu 
                MODIFY COLUMN ${col.name} ${col.type}
              `);
              console.log(`✓ Kolom ${col.name} berhasil diupdate ke ${col.type}`);
            } catch (modifyError) {
              console.error(`✗ Error modifying column ${col.name}:`, modifyError.message);
            }
          } else {
            console.log(`✓ Kolom ${col.name} sudah ada`);
          }
        }
      }
    }
    
    console.log('--- Setup survey_buku_tamu table selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up survey_buku_tamu table:', error.message);
    console.error('Error details:', error);
  }
}

// Fungsi untuk memastikan kolom status di jadwal_pekerja mendukung nilai 'terjadwal'
async function setupJadwalPekerjaStatusColumn() {
  try {
    console.log('--- Memulai setup jadwal_pekerja status column ---');
    
    // Cek apakah tabel ada
    const [tables] = await executeQuery(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'jadwal_pekerja'
    `);
    
    if (tables.length === 0) {
      console.log('✓ Tabel jadwal_pekerja belum ada, akan dibuat dengan schema lengkap');
      return;
    }
    
    // Cek kolom status
    const [columns] = await executeQuery(`
      SELECT COLUMN_TYPE 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'jadwal_pekerja' 
      AND COLUMN_NAME = 'status'
    `);
    
    if (columns.length > 0) {
      const columnType = columns[0].COLUMN_TYPE;
      console.log('Current status column type:', columnType);
      
      // Cek apakah 'terjadwal' sudah ada di ENUM dan DEFAULT value sudah benar
      const needsUpdate = !columnType.includes('terjadwal');
      
      // Cek DEFAULT value
      const [defaultCheck] = await executeQuery(`
        SELECT COLUMN_DEFAULT 
        FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'jadwal_pekerja' 
        AND COLUMN_NAME = 'status'
      `);
      
      const currentDefault = defaultCheck.length > 0 ? defaultCheck[0].COLUMN_DEFAULT : null;
      const needsDefaultUpdate = currentDefault !== 'aktif';
      
      if (needsUpdate || needsDefaultUpdate) {
        // Update ENUM untuk menambahkan 'terjadwal' dan pastikan DEFAULT adalah 'aktif'
        // Pastikan 'aktif' ada di ENUM, jika tidak ada maka tambahkan
        try {
          await executeQuery(`
            ALTER TABLE jadwal_pekerja 
            MODIFY COLUMN status ENUM('aktif','terjadwal','selesai','dibatalkan') DEFAULT 'aktif'
          `);
          if (needsUpdate) {
            console.log('✓ Kolom status berhasil diupdate untuk mendukung nilai "terjadwal"');
          }
          if (needsDefaultUpdate) {
            console.log('✓ Kolom status DEFAULT value berhasil diupdate ke "aktif"');
          }
        } catch (alterError) {
          // Jika error karena ada data yang tidak sesuai, coba update data dulu
          if (alterError.code === 'WARN_DATA_TRUNCATED' || alterError.errno === 1265) {
            console.log('⚠ Data truncation detected, updating existing data first...');
            // Update data yang tidak valid ke 'aktif'
            await executeQuery(`
              UPDATE jadwal_pekerja 
              SET status = 'aktif' 
              WHERE status NOT IN ('aktif','terjadwal','selesai','dibatalkan') 
                 OR status IS NULL
            `);
            // Coba lagi update ENUM
            await executeQuery(`
              ALTER TABLE jadwal_pekerja 
              MODIFY COLUMN status ENUM('aktif','terjadwal','selesai','dibatalkan') DEFAULT 'aktif'
            `);
            console.log('✓ Kolom status berhasil diupdate setelah memperbaiki data');
          } else {
            throw alterError;
          }
        }
      } else {
        console.log('✓ Kolom status sudah mendukung nilai "terjadwal" dan DEFAULT value sudah benar');
      }
    } else {
      console.log('✓ Kolom status tidak ditemukan, akan dibuat saat tabel dibuat');
    }
    
    console.log('--- Setup jadwal_pekerja status column selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up jadwal_pekerja status column:', error.message);
    console.error('Error details:', error);
  }
}

// Setup status_keluhan column for pengaduan table
async function setupPengaduanStatusKeluhan() {
  try {
    console.log('\n--- Setting up status_keluhan column for pengaduan ---');
    let statusCheck = await getColumnInfo('pengaduan', 'status_keluhan');

    if (!statusCheck) {
      await executeQuery(`
        ALTER TABLE pengaduan 
        ADD COLUMN status_keluhan VARCHAR(20) DEFAULT 'pending'
      `);
      console.log('✓ Added status_keluhan column to pengaduan table (VARCHAR(20))');
    } else {
      // Check if column size is too small (less than 20)
      const currentSize = statusCheck.CHARACTER_MAXIMUM_LENGTH || 0;
      const currentType = statusCheck.COLUMN_TYPE || '';
      
      console.log(`Current status_keluhan column type: ${currentType} (size: ${currentSize})`);
      
      // If it's ENUM, check if 'dalam_proses' is included
      if (currentType.includes('ENUM')) {
        if (!currentType.includes('dalam_proses')) {
          console.log('Updating ENUM to include dalam_proses...');
          try {
            await executeQuery(`
              ALTER TABLE pengaduan 
              MODIFY COLUMN status_keluhan ENUM('pending', 'dalam_proses', 'selesai', 'ditolak') DEFAULT 'pending'
            `);
            console.log('✓ Updated status_keluhan ENUM to include dalam_proses');
          } catch (enumError) {
            console.error('Error updating ENUM, trying VARCHAR instead:', enumError.message);
            // If ENUM update fails, change to VARCHAR
            await executeQuery(`
              ALTER TABLE pengaduan 
              MODIFY COLUMN status_keluhan VARCHAR(20) DEFAULT 'pending'
            `);
            console.log('✓ Changed status_keluhan from ENUM to VARCHAR(20)');
          }
        } else {
          console.log('✓ status_keluhan ENUM already includes dalam_proses');
        }
      } else if (currentSize < 20) {
        // If it's VARCHAR but too small, increase size
        console.log(`Updating status_keluhan column from VARCHAR(${currentSize}) to VARCHAR(20)...`);
        await executeQuery(`
          ALTER TABLE pengaduan 
          MODIFY COLUMN status_keluhan VARCHAR(20) DEFAULT 'pending'
        `);
        console.log(`✓ Altered status_keluhan column from VARCHAR(${currentSize}) to VARCHAR(20)`);
      } else {
        console.log('✓ status_keluhan column already has sufficient size');
      }
    }
    console.log('--- Setup status_keluhan column selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up pengaduan status_keluhan column:', error.message);
  }
}

async function setupJadwalPekerjaForeignKey() {
  try {
    console.log('\n--- Setup jadwal_pekerja foreign key dimulai ---');
    
    // Cek apakah tabel jadwal_pekerja ada
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'jadwal_pekerja'
    `);
    
    if (tables.length === 0) {
      console.log('✗ Tabel jadwal_pekerja tidak ditemukan');
      return;
    }
    
    // Cek constraint yang ada
    const [constraints] = await pool.query(`
      SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'jadwal_pekerja'
      AND COLUMN_NAME = 'id_pekerja'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    `);
    
    console.log(`Found ${constraints.length} foreign key constraint(s) on id_pekerja`);
    
    // Hapus constraint yang salah (yang merujuk ke pengguna)
    for (const constraint of constraints) {
      if (constraint.REFERENCED_TABLE_NAME === 'pengguna') {
        console.log(`✗ Menghapus constraint yang salah: ${constraint.CONSTRAINT_NAME} (merujuk ke pengguna.id_pengguna)`);
        try {
          await executeQuery(`
            ALTER TABLE jadwal_pekerja 
            DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}
          `);
          console.log(`✓ Constraint ${constraint.CONSTRAINT_NAME} berhasil dihapus`);
        } catch (error) {
          console.error(`✗ Error menghapus constraint ${constraint.CONSTRAINT_NAME}:`, error.message);
        }
      } else if (constraint.REFERENCED_TABLE_NAME === 'tenaga_kos' && constraint.REFERENCED_COLUMN_NAME === 'id_tenaga') {
        console.log(`✓ Constraint yang benar sudah ada: ${constraint.CONSTRAINT_NAME} (merujuk ke tenaga_kos.id_tenaga)`);
        return; // Constraint sudah benar, tidak perlu membuat lagi
      }
    }
    
    // Buat constraint yang benar jika belum ada
    const [existingCorrectConstraint] = await pool.query(`
      SELECT CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'jadwal_pekerja'
      AND COLUMN_NAME = 'id_pekerja'
      AND REFERENCED_TABLE_NAME = 'tenaga_kos'
      AND REFERENCED_COLUMN_NAME = 'id_tenaga'
    `);
    
    if (existingCorrectConstraint.length === 0) {
      console.log('✗ Constraint yang benar belum ada, membuat constraint baru...');
      try {
        await executeQuery(`
          ALTER TABLE jadwal_pekerja 
          ADD CONSTRAINT fk_jadwal_pekerja_tenaga_kos 
          FOREIGN KEY (id_pekerja) 
          REFERENCES tenaga_kos(id_tenaga) 
          ON DELETE CASCADE 
          ON UPDATE CASCADE
        `);
        console.log('✓ Constraint fk_jadwal_pekerja_tenaga_kos berhasil dibuat');
      } catch (error) {
        // Jika error karena constraint sudah ada dengan nama berbeda, coba cari constraint yang benar
        if (error.code === 'ER_DUP_KEYNAME' || error.message.includes('Duplicate key name')) {
          console.log('⚠ Constraint dengan nama fk_jadwal_pekerja_tenaga_kos sudah ada, memeriksa constraint yang ada...');
          // Cek lagi apakah constraint yang benar sudah ada
          const [recheck] = await pool.query(`
            SELECT CONSTRAINT_NAME
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'jadwal_pekerja'
            AND COLUMN_NAME = 'id_pekerja'
            AND REFERENCED_TABLE_NAME = 'tenaga_kos'
            AND REFERENCED_COLUMN_NAME = 'id_tenaga'
          `);
          if (recheck.length > 0) {
            console.log(`✓ Constraint yang benar sudah ada dengan nama: ${recheck[0].CONSTRAINT_NAME}`);
          } else {
            console.error('✗ Error: Constraint dengan nama yang sama sudah ada tapi tidak merujuk ke tenaga_kos');
          }
        } else {
          console.error('✗ Error membuat constraint:', error.message);
        }
      }
    } else {
      console.log(`✓ Constraint yang benar sudah ada: ${existingCorrectConstraint[0].CONSTRAINT_NAME}`);
    }
    
    console.log('--- Setup jadwal_pekerja foreign key selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up jadwal_pekerja foreign key:', error.message);
  }
}

async function setupTransaksiStokForeignKey() {
  try {
    console.log('\n--- Setup transaksi_stok foreign key dimulai ---');
    
    // Cek apakah tabel transaksi_stok ada
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'transaksi_stok'
    `);
    
    if (tables.length === 0) {
      console.log('✗ Tabel transaksi_stok tidak ditemukan');
      return;
    }
    
    // Cek apakah kolom id_stok bisa NULL
    const [columns] = await pool.query(`
      SELECT IS_NULLABLE, COLUMN_TYPE
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'transaksi_stok'
      AND COLUMN_NAME = 'id_stok'
    `);
    
    if (columns.length > 0 && columns[0].IS_NULLABLE === 'NO') {
      console.log('✗ Kolom id_stok tidak bisa NULL, mengubah ke nullable...');
      try {
        await executeQuery(`
          ALTER TABLE transaksi_stok 
          MODIFY COLUMN id_stok INT NULL
        `);
        console.log('✓ Kolom id_stok berhasil diubah menjadi nullable');
      } catch (error) {
        console.error('✗ Error mengubah kolom id_stok:', error.message);
      }
    } else {
      console.log('✓ Kolom id_stok sudah nullable');
    }
    
    // Cek constraint yang ada
    const [constraints] = await pool.query(`
      SELECT kcu.CONSTRAINT_NAME, kcu.REFERENCED_TABLE_NAME, rc.DELETE_RULE
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
      JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
        ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
        AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
      WHERE kcu.TABLE_SCHEMA = DATABASE()
      AND kcu.TABLE_NAME = 'transaksi_stok'
      AND kcu.COLUMN_NAME = 'id_stok'
      AND kcu.REFERENCED_TABLE_NAME = 'stok_barang'
    `);
    
    console.log(`Found ${constraints.length} foreign key constraint(s) on id_stok`);
    
    // Hapus constraint yang salah (yang menggunakan CASCADE)
    for (const constraint of constraints) {
      if (constraint.DELETE_RULE === 'CASCADE') {
        console.log(`✗ Menghapus constraint yang salah: ${constraint.CONSTRAINT_NAME} (menggunakan CASCADE)`);
        try {
          await executeQuery(`
            ALTER TABLE transaksi_stok 
            DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}
          `);
          console.log(`✓ Constraint ${constraint.CONSTRAINT_NAME} berhasil dihapus`);
        } catch (error) {
          console.error(`✗ Error menghapus constraint ${constraint.CONSTRAINT_NAME}:`, error.message);
        }
      } else if (constraint.DELETE_RULE === 'SET NULL') {
        console.log(`✓ Constraint yang benar sudah ada: ${constraint.CONSTRAINT_NAME} (menggunakan SET NULL)`);
        return; // Constraint sudah benar, tidak perlu membuat lagi
      }
    }
    
    // Buat constraint yang benar jika belum ada
    const [existingCorrectConstraint] = await pool.query(`
      SELECT kcu.CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
      JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
        ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
        AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
      WHERE kcu.TABLE_SCHEMA = DATABASE()
      AND kcu.TABLE_NAME = 'transaksi_stok'
      AND kcu.COLUMN_NAME = 'id_stok'
      AND kcu.REFERENCED_TABLE_NAME = 'stok_barang'
      AND rc.DELETE_RULE = 'SET NULL'
    `);
    
    if (existingCorrectConstraint.length === 0) {
      console.log('✗ Constraint yang benar belum ada, membuat constraint baru...');
      try {
        await executeQuery(`
          ALTER TABLE transaksi_stok 
          ADD CONSTRAINT fk_transaksi_stok_stok_barang 
          FOREIGN KEY (id_stok) 
          REFERENCES stok_barang(id_stok) 
          ON DELETE SET NULL 
          ON UPDATE CASCADE
        `);
        console.log('✓ Constraint fk_transaksi_stok_stok_barang berhasil dibuat');
      } catch (error) {
        // Jika error karena constraint sudah ada dengan nama berbeda
        if (error.code === 'ER_DUP_KEYNAME' || error.message.includes('Duplicate key name')) {
          console.log('⚠ Constraint dengan nama fk_transaksi_stok_stok_barang sudah ada, memeriksa constraint yang ada...');
          // Cek lagi apakah constraint yang benar sudah ada
          const [recheck] = await pool.query(`
            SELECT kcu.CONSTRAINT_NAME
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
            JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
              ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
              AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
            WHERE kcu.TABLE_SCHEMA = DATABASE()
            AND kcu.TABLE_NAME = 'transaksi_stok'
            AND kcu.COLUMN_NAME = 'id_stok'
            AND kcu.REFERENCED_TABLE_NAME = 'stok_barang'
            AND rc.DELETE_RULE = 'SET NULL'
          `);
          if (recheck.length > 0) {
            console.log(`✓ Constraint yang benar sudah ada dengan nama: ${recheck[0].CONSTRAINT_NAME}`);
          } else {
            console.error('✗ Error: Constraint dengan nama yang sama sudah ada tapi tidak menggunakan SET NULL');
          }
        } else {
          console.error('✗ Error membuat constraint:', error.message);
        }
      }
    } else {
      console.log(`✓ Constraint yang benar sudah ada: ${existingCorrectConstraint[0].CONSTRAINT_NAME}`);
    }
    
    console.log('--- Setup transaksi_stok foreign key selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up transaksi_stok foreign key:', error.message);
  }
}

async function addNamaBarangToTransaksiStok() {
  try {
    console.log('\n--- Setup nama_barang column di transaksi_stok dimulai ---');
    
    // Cek apakah tabel transaksi_stok ada
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'transaksi_stok'
    `);
    
    if (tables.length === 0) {
      console.log('✗ Tabel transaksi_stok tidak ditemukan');
      return;
    }
    
    // Cek apakah kolom nama_barang sudah ada
    const exists = await checkColumnExists('transaksi_stok', 'nama_barang');
    
    if (!exists) {
      console.log('✗ Menambahkan kolom nama_barang ke tabel transaksi_stok...');
      
      await executeQuery(`
        ALTER TABLE transaksi_stok 
        ADD COLUMN nama_barang VARCHAR(150)
      `);
      
      console.log('✓ Kolom nama_barang berhasil ditambahkan ke tabel transaksi_stok.');
      
      // Update nama_barang untuk transaksi yang sudah ada
      console.log('✗ Mengupdate nama_barang untuk transaksi yang sudah ada...');
      await executeQuery(`
        UPDATE transaksi_stok ts
        LEFT JOIN stok_barang sb ON ts.id_stok = sb.id_stok
        SET ts.nama_barang = sb.nama_barang
        WHERE ts.nama_barang IS NULL AND sb.nama_barang IS NOT NULL
      `);
      console.log('✓ Nama barang berhasil diupdate untuk transaksi yang sudah ada.');
    } else {
      console.log('✓ Kolom nama_barang sudah ada di tabel transaksi_stok.');
    }
    
    console.log('--- Setup nama_barang column di transaksi_stok selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up nama_barang column:', error.message);
  }
}

async function setupLogPekerjaanFotoUrlColumn() {
  try {
    console.log('\n--- Setup foto_url column di log_pekerjaan dimulai ---');
    
    // Cek apakah tabel log_pekerjaan ada
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'log_pekerjaan'
    `);
    
    if (tables.length === 0) {
      console.log('✗ Tabel log_pekerjaan tidak ditemukan');
      return;
    }
    
    // Cek apakah kolom foto_url ada
    const exists = await checkColumnExists('log_pekerjaan', 'foto_url');
    
    if (exists) {
      // Cek tipe data saat ini
      const columnInfo = await getColumnInfo('log_pekerjaan', 'foto_url');
      
      if (columnInfo) {
        const currentType = columnInfo.DATA_TYPE;
        const columnType = columnInfo.COLUMN_TYPE;
        
        // Jika bukan LONGTEXT, ubah ke LONGTEXT
        if (currentType !== 'longtext') {
          console.log(`✗ Mengubah kolom foto_url dari ${columnType} ke LONGTEXT...`);
          await executeQuery(`
            ALTER TABLE log_pekerjaan 
            MODIFY COLUMN foto_url LONGTEXT
          `);
          console.log('✓ Kolom foto_url berhasil diubah ke LONGTEXT.');
        } else {
          console.log('✓ Kolom foto_url sudah bertipe LONGTEXT.');
        }
      }
    } else {
      // Jika kolom tidak ada, tambahkan sebagai LONGTEXT
      console.log('✗ Menambahkan kolom foto_url ke tabel log_pekerjaan...');
      await executeQuery(`
        ALTER TABLE log_pekerjaan 
        ADD COLUMN foto_url LONGTEXT
      `);
      console.log('✓ Kolom foto_url berhasil ditambahkan sebagai LONGTEXT.');
    }
    
    console.log('--- Setup foto_url column di log_pekerjaan selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up foto_url column:', error.message);
  }
}

async function setupLogPekerjaanForeignKey() {
  try {
    console.log('\n--- Setup log_pekerjaan foreign key dimulai ---');
    
    // Cek apakah tabel log_pekerjaan ada
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'log_pekerjaan'
    `);
    
    if (tables.length === 0) {
      console.log('✗ Tabel log_pekerjaan tidak ditemukan');
      return;
    }
    
    // Cek constraint yang ada untuk id_pekerja
    const [constraints] = await pool.query(`
      SELECT kcu.CONSTRAINT_NAME, kcu.REFERENCED_TABLE_NAME, rc.DELETE_RULE
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
      JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
        ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
        AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
      WHERE kcu.TABLE_SCHEMA = DATABASE()
      AND kcu.TABLE_NAME = 'log_pekerjaan'
      AND kcu.COLUMN_NAME = 'id_pekerja'
    `);
    
    console.log(`Found ${constraints.length} foreign key constraint(s) on id_pekerja`);
    
    // Hapus constraint yang salah (yang mereferensikan pengguna.id_pengguna)
    for (const constraint of constraints) {
      if (constraint.REFERENCED_TABLE_NAME === 'pengguna') {
        console.log(`✗ Menghapus constraint yang salah: ${constraint.CONSTRAINT_NAME} (mereferensikan pengguna.id_pengguna)`);
        try {
          await executeQuery(`
            ALTER TABLE log_pekerjaan 
            DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}
          `);
          console.log(`✓ Constraint ${constraint.CONSTRAINT_NAME} berhasil dihapus`);
        } catch (error) {
          console.error(`✗ Error menghapus constraint ${constraint.CONSTRAINT_NAME}:`, error.message);
        }
      } else if (constraint.REFERENCED_TABLE_NAME === 'tenaga_kos') {
        console.log(`✓ Constraint yang benar sudah ada: ${constraint.CONSTRAINT_NAME} (mereferensikan tenaga_kos.id_tenaga)`);
        return; // Constraint sudah benar, tidak perlu membuat lagi
      }
    }
    
    // Buat constraint yang benar jika belum ada
    const [existingCorrectConstraint] = await pool.query(`
      SELECT kcu.CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
      JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
        ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
        AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
      WHERE kcu.TABLE_SCHEMA = DATABASE()
      AND kcu.TABLE_NAME = 'log_pekerjaan'
      AND kcu.COLUMN_NAME = 'id_pekerja'
      AND kcu.REFERENCED_TABLE_NAME = 'tenaga_kos'
      AND kcu.REFERENCED_COLUMN_NAME = 'id_tenaga'
    `);
    
    if (existingCorrectConstraint.length === 0) {
      console.log('✗ Constraint yang benar belum ada, membuat constraint baru...');
      try {
        await executeQuery(`
          ALTER TABLE log_pekerjaan 
          ADD CONSTRAINT fk_log_pekerjaan_pekerja 
          FOREIGN KEY (id_pekerja) 
          REFERENCES tenaga_kos(id_tenaga) 
          ON DELETE CASCADE 
          ON UPDATE CASCADE
        `);
        console.log('✓ Constraint fk_log_pekerjaan_pekerja berhasil dibuat');
      } catch (error) {
        // Jika error karena constraint sudah ada dengan nama berbeda
        if (error.code === 'ER_DUP_KEYNAME' || error.message.includes('Duplicate key name')) {
          console.log('⚠ Constraint dengan nama fk_log_pekerjaan_pekerja sudah ada, memeriksa constraint yang ada...');
          // Cek lagi apakah constraint yang benar sudah ada
          const [recheck] = await pool.query(`
            SELECT kcu.CONSTRAINT_NAME
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
            JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc 
              ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME
              AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
            WHERE kcu.TABLE_SCHEMA = DATABASE()
            AND kcu.TABLE_NAME = 'log_pekerjaan'
            AND kcu.COLUMN_NAME = 'id_pekerja'
            AND kcu.REFERENCED_TABLE_NAME = 'tenaga_kos'
            AND kcu.REFERENCED_COLUMN_NAME = 'id_tenaga'
          `);
          if (recheck.length > 0) {
            console.log(`✓ Constraint yang benar sudah ada dengan nama: ${recheck[0].CONSTRAINT_NAME}`);
          } else {
            console.error('✗ Error: Constraint dengan nama yang sama sudah ada tapi tidak menggunakan tenaga_kos.id_tenaga');
          }
        } else {
          console.error('✗ Error membuat constraint:', error.message);
        }
      }
    } else {
      console.log(`✓ Constraint yang benar sudah ada: ${existingCorrectConstraint[0].CONSTRAINT_NAME}`);
    }
    
    console.log('--- Setup log_pekerjaan foreign key selesai ---\n');
  } catch (error) {
    console.error('✗ Error setting up log_pekerjaan foreign key:', error.message);
  }
}

async function addCatatanPenolakanColumn() {
    try {
        if (!await checkColumnExists('pendaftaran_kos', 'catatan_penolakan')) {
            console.log('Menambahkan kolom catatan_penolakan ke tabel pendaftaran_kos...');
            await executeQuery(`
                ALTER TABLE pendaftaran_kos 
                ADD COLUMN catatan_penolakan TEXT
            `);
            console.log('Kolom catatan_penolakan berhasil ditambahkan ke tabel pendaftaran_kos.');
        } else {
            console.log('Kolom catatan_penolakan sudah ada di tabel pendaftaran_kos.');
        }
    } catch (error) {
        console.error('Error adding catatan_penolakan column:', error.message);
    }
}

async function addHargaSewaColumns() {
    try {
        console.log('\n--- Setting up harga sewa columns for unit_properti ---');
        
        const columns = [
            { name: 'harga_sewa_harian', type: 'INT DEFAULT NULL' },
            { name: 'harga_sewa_mingguan', type: 'INT DEFAULT NULL' },
            { name: 'harga_sewa_bulanan', type: 'INT DEFAULT NULL' },
            { name: 'harga_sewa_tahunan', type: 'INT DEFAULT NULL' }
        ];

        for (const col of columns) {
            if (!await checkColumnExists('unit_properti', col.name)) {
                console.log(`Menambahkan kolom ${col.name} ke tabel unit_properti...`);
                await executeQuery(`
                    ALTER TABLE unit_properti 
                    ADD COLUMN ${col.name} ${col.type}
                `);
                console.log(`✓ Kolom ${col.name} berhasil ditambahkan.`);
            } else {
                console.log(`✓ Kolom ${col.name} sudah ada.`);
            }
        }
        
        console.log('--- Setup harga sewa columns selesai ---\n');
    } catch (error) {
        console.error('✗ Error adding harga sewa columns:', error.message);
    }
}

module.exports = pool;