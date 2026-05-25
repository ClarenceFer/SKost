// controllers/air.controller.js
const pool = require('../config/database');

// Helper function to get the primary key column name for air table
const getAirPrimaryKey = async () => {
  try {
    // First, try to get the database name
    const [dbInfo] = await pool.query(`SELECT DATABASE() as db_name`);
    const dbName = dbInfo && dbInfo[0] && dbInfo[0].db_name;
    
    // Try query with explicit database name
    if (dbName) {
      const [pkInfo] = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'air' 
        AND table_schema = ?
        AND column_key = 'PRI'
        LIMIT 1
      `, [dbName]);
      if (pkInfo && pkInfo.length > 0 && pkInfo[0] && pkInfo[0].column_name) {
        return pkInfo[0].column_name;
      }
    }
    
    // Try without database name (using current database)
    const [pkInfo2] = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'air' 
      AND table_schema = DATABASE()
      AND column_key = 'PRI'
      LIMIT 1
    `);
    if (pkInfo2 && pkInfo2.length > 0 && pkInfo2[0] && pkInfo2[0].column_name) {
      return pkInfo2[0].column_name;
    }
    
    // Try checking if id_air exists
    const [idAirCheck] = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'air' 
      AND column_name = 'id_air'
      LIMIT 1
    `);
    if (idAirCheck && idAirCheck.length > 0) {
      return 'id_air';
    }
    
    // Try checking if id exists
    const [idCheck] = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'air' 
      AND column_name = 'id'
      LIMIT 1
    `);
    if (idCheck && idCheck.length > 0) {
      return 'id';
    }
    
    // Final fallback - default to id_air
    console.warn('Could not determine air table primary key, defaulting to id_air');
    return 'id_air';
  } catch (error) {
    console.error('Error getting air primary key:', error);
    // Fallback to id_air if query fails
    return 'id_air';
  }
};

// Get all air records
const getAllAir = async (req, res) => {
  try {
    // Get primary key column name
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      throw new Error('Unable to determine primary key for air table');
    }
    
    // Check which columns exist first
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'air' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_air')
    `);
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranAir = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_air');
    
    const dateColumn = hasTanggalMeteran ? 'tanggal_meteran' : (hasTanggal ? 'tanggal' : primaryKey);
    const meteranColumn = hasNilaiMeteranAir ? 'nilai_meteran_air' : (hasNilaiMeteran ? 'nilai_meteran' : primaryKey);
    
    const [rows] = await pool.query(`
      SELECT *, 
             ${dateColumn} as tanggal,
             ${meteranColumn} as nilai_meteran
      FROM air
      ORDER BY ${dateColumn} DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching air:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get air records by properti
const getAirByProperti = async (req, res) => {
  try {
    const { id_properti } = req.params;
    
    // Get primary key column name
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      console.error('Failed to get primary key for air table');
      return res.status(500).json({ error: 'Database configuration error' });
    }
    
    // Check which columns exist first
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'air' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_air')
    `);
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranAir = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_air');
    
    console.log(`[getAirByProperti] Column check:`, {
      hasTanggal,
      hasTanggalMeteran,
      hasNilaiMeteran,
      hasNilaiMeteranAir,
      availableColumns: columnCheck.map(r => r.column_name || r.COLUMN_NAME),
      columnCheckResult: columnCheck
    });
    
    // Debug: Query langsung untuk melihat nilai sebenarnya di database
    // Query semua kolom untuk melihat struktur data yang sebenarnya
    const [debugRows] = await pool.query(`
      SELECT *
      FROM air
      WHERE id_air = 16
      LIMIT 1
    `);
    
    if (debugRows.length > 0) {
      console.log(`[getAirByProperti] DEBUG - Direct query for id_air=16 (all columns):`, debugRows[0]);
      console.log(`[getAirByProperti] DEBUG - nilai_meteran:`, debugRows[0].nilai_meteran, 'type:', typeof debugRows[0].nilai_meteran);
      console.log(`[getAirByProperti] DEBUG - nilai_meteran_air:`, debugRows[0].nilai_meteran_air, 'type:', typeof debugRows[0].nilai_meteran_air);
      
      // Try COALESCE in debug query too
      const [coalesceDebug] = await pool.query(`
        SELECT id_air,
               COALESCE(nilai_meteran, nilai_meteran_air) as nilai_meteran_coalesce,
               nilai_meteran,
               nilai_meteran_air
        FROM air
        WHERE id_air = 16
        LIMIT 1
      `);
      if (coalesceDebug.length > 0) {
        console.log(`[getAirByProperti] DEBUG - COALESCE result:`, coalesceDebug[0]);
      }
    }
    
    const dateColumn = hasTanggalMeteran ? 'a.tanggal_meteran' : (hasTanggal ? 'a.tanggal' : `a.${primaryKey}`);
    
    // Build SELECT columns dynamically based on what exists
    let selectColumns = [
      'a.id_air',
      'a.id_unit_sewa',
      'a.judul',
      'a.foto_meteran',
      'a.created_at',
      'up.nomor_kamar', 
      'up.nama_unit as nama_kamar', 
      'p.nama_properti', 
      'penyewa.nama_pengguna as nama_penyewa'
    ];
    
    // Add date columns only if they exist
    if (hasTanggal) {
      selectColumns.push('a.tanggal');
    }
    if (hasTanggalMeteran) {
      selectColumns.push('a.tanggal_meteran');
    }
    
    // Add meteran columns with COALESCE to ensure we get a value
    if (hasNilaiMeteran && hasNilaiMeteranAir) {
      // Both columns exist, use COALESCE to prioritize nilai_meteran
      selectColumns.push('COALESCE(a.nilai_meteran, a.nilai_meteran_air) as nilai_meteran');
      selectColumns.push('a.nilai_meteran_air');
    } else if (hasNilaiMeteran) {
      selectColumns.push('a.nilai_meteran');
    } else if (hasNilaiMeteranAir) {
      selectColumns.push('a.nilai_meteran_air as nilai_meteran');
    }
    
    // Add formatted date column (only use dateColumn if it's valid, otherwise use tanggal or primary key)
    if (hasTanggal) {
      selectColumns.push('a.tanggal as tanggal_formatted');
    } else if (hasTanggalMeteran) {
      selectColumns.push('a.tanggal_meteran as tanggal_formatted');
    } else {
      selectColumns.push(`a.${primaryKey} as tanggal_formatted`);
    }
    
    console.log(`[getAirByProperti] SELECT columns:`, selectColumns);
    console.log(`[getAirByProperti] SELECT query:`, `SELECT ${selectColumns.join(', ')} FROM air a ...`);
    
    // Query dengan SELECT eksplisit, ambil semua kolom yang mungkin ada
    const [rows] = await pool.query(`
      SELECT ${selectColumns.join(', ')}
      FROM air a
      LEFT JOIN unit_sewa us ON a.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN properti p ON up.id_properti = p.id_properti
      LEFT JOIN pengguna penyewa ON us.id_pengguna = penyewa.id_pengguna
      WHERE up.id_properti = ?
      ORDER BY ${dateColumn} DESC
    `, [id_properti]);
    
    console.log(`[getAirByProperti] Raw query result (first record):`, rows.length > 0 ? rows[0] : 'No records');
    console.log(`[getAirByProperti] Raw query result - nilai_meteran value:`, rows.length > 0 ? rows[0].nilai_meteran : 'No records');
    console.log(`[getAirByProperti] Raw query result - nilai_meteran_air value:`, rows.length > 0 ? rows[0].nilai_meteran_air : 'No records');
    
    // Post-process untuk memastikan nilai_meteran tidak NULL
    const processedRows = rows.map(row => {
      // nilai_meteran sudah di-COALESCE di query, tapi kita tetap perlu memastikan
      let nilaiMeteran = null;
      
      // Cek nilai_meteran langsung dari row (sudah di-COALESCE di query)
      if (row.nilai_meteran !== null && row.nilai_meteran !== undefined && row.nilai_meteran !== 'NULL' && row.nilai_meteran !== '') {
        nilaiMeteran = parseFloat(row.nilai_meteran);
        if (!isNaN(nilaiMeteran)) {
          console.log(`[getAirByProperti] Using nilai_meteran:`, nilaiMeteran, 'for id_air:', row.id_air);
        } else {
          console.log(`[getAirByProperti] nilai_meteran is NaN for id_air:`, row.id_air, 'value:', row.nilai_meteran);
        }
      } else if (row.nilai_meteran_air !== null && row.nilai_meteran_air !== undefined && row.nilai_meteran_air !== 'NULL' && row.nilai_meteran_air !== '') {
        nilaiMeteran = parseFloat(row.nilai_meteran_air);
        if (!isNaN(nilaiMeteran)) {
          console.log(`[getAirByProperti] Using nilai_meteran_air:`, nilaiMeteran, 'for id_air:', row.id_air);
        } else {
          console.log(`[getAirByProperti] nilai_meteran_air is NaN for id_air:`, row.id_air, 'value:', row.nilai_meteran_air);
        }
      } else {
        console.log(`[getAirByProperti] Both nilai_meteran and nilai_meteran_air are NULL/empty for id_air:`, row.id_air);
        console.log(`[getAirByProperti] Raw row values:`, {
          nilai_meteran: row.nilai_meteran,
          nilai_meteran_air: row.nilai_meteran_air,
          id_air: row.id_air
        });
      }
      
      // Set nilai_meteran di response dan gunakan tanggal_formatted sebagai tanggal
      row.nilai_meteran = nilaiMeteran;
      row.tanggal = row.tanggal_formatted || row.tanggal || row.tanggal_meteran;
      delete row.tanggal_formatted;
      
      return row;
    });
    
    console.log(`[getAirByProperti] Query result for properti ${id_properti}:`, processedRows.length, 'records');
    if (processedRows.length > 0) {
      console.log(`[getAirByProperti] Sample record (processed):`, {
        id_air: processedRows[0].id_air,
        id_unit_sewa: processedRows[0].id_unit_sewa,
        nilai_meteran: processedRows[0].nilai_meteran,
        nilai_meteran_air: processedRows[0].nilai_meteran_air,
        judul: processedRows[0].judul
      });
    }
    
    res.json(processedRows);
  } catch (error) {
    console.error('Error fetching air by properti:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get air records by unit sewa
const getAirByUnitSewa = async (req, res) => {
  try {
    const { id_unit_sewa } = req.params;
    
    // Get primary key column name
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      console.error('Failed to get primary key for air table');
      return res.status(500).json({ error: 'Database configuration error' });
    }
    
    // Check which columns exist first
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'air' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_air')
    `);
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranAir = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_air');
    
    console.log(`[getAirByUnitSewa] Column check:`, {
      hasTanggal,
      hasTanggalMeteran,
      hasNilaiMeteran,
      hasNilaiMeteranAir,
      availableColumns: columnCheck.map(r => r.column_name || r.COLUMN_NAME)
    });
    
    const dateColumn = hasTanggalMeteran ? 'a.tanggal_meteran' : (hasTanggal ? 'a.tanggal' : `a.${primaryKey}`);
    // For queries without alias, use column name without alias
    const dateColumnNoAlias = hasTanggalMeteran ? 'tanggal_meteran' : (hasTanggal ? 'tanggal' : primaryKey);
    
    // Build SELECT columns dynamically based on what exists
    let selectColumns = [
      'a.id_air',
      'a.id_unit_sewa',
      'a.judul',
      'a.foto_meteran',
      'a.created_at'
    ];
    
    // Add date columns only if they exist
    if (hasTanggal) {
      selectColumns.push('a.tanggal');
    }
    if (hasTanggalMeteran) {
      selectColumns.push('a.tanggal_meteran');
    }
    
    // Add meteran columns with COALESCE to ensure we get a value
    if (hasNilaiMeteran && hasNilaiMeteranAir) {
      // Both columns exist, use COALESCE to prioritize nilai_meteran
      selectColumns.push('COALESCE(a.nilai_meteran, a.nilai_meteran_air) as nilai_meteran');
      selectColumns.push('a.nilai_meteran_air');
    } else if (hasNilaiMeteran) {
      selectColumns.push('a.nilai_meteran');
    } else if (hasNilaiMeteranAir) {
      selectColumns.push('a.nilai_meteran_air as nilai_meteran');
    }
    
    // Add formatted date column (only use dateColumn if it's valid, otherwise use tanggal or primary key)
    if (hasTanggal) {
      selectColumns.push('a.tanggal as tanggal_formatted');
    } else if (hasTanggalMeteran) {
      selectColumns.push('a.tanggal_meteran as tanggal_formatted');
    } else {
      selectColumns.push(`a.${primaryKey} as tanggal_formatted`);
    }
    
    // Debug: Query langsung untuk melihat semua kolom dari database
    const [debugRows] = await pool.query(`
      SELECT * FROM air WHERE id_unit_sewa = ? ORDER BY ${dateColumnNoAlias} DESC LIMIT 1
    `, [id_unit_sewa]);
    if (debugRows.length > 0) {
      console.log(`[getAirByUnitSewa] DEBUG - Direct query result for id_air ${debugRows[0].id_air}:`, {
        id_air: debugRows[0].id_air,
        nilai_meteran: debugRows[0].nilai_meteran,
        nilai_meteran_air: debugRows[0].nilai_meteran_air,
        allColumns: Object.keys(debugRows[0])
      });
    }
    
    // Query dengan SELECT eksplisit, ambil semua kolom yang mungkin ada
    const [rows] = await pool.query(`
      SELECT ${selectColumns.join(', ')}
      FROM air a
      WHERE a.id_unit_sewa = ?
      ORDER BY ${dateColumn} DESC
    `, [id_unit_sewa]);
    
    console.log(`[getAirByUnitSewa] Raw query result (first record):`, rows.length > 0 ? rows[0] : 'No records');
    console.log(`[getAirByUnitSewa] Raw query result - nilai_meteran value:`, rows.length > 0 ? rows[0].nilai_meteran : 'No records');
    console.log(`[getAirByUnitSewa] Raw query result - nilai_meteran_air value:`, rows.length > 0 ? rows[0].nilai_meteran_air : 'No records');
    console.log(`[getAirByUnitSewa] SELECT query used:`, `SELECT ${selectColumns.join(', ')} FROM air a WHERE a.id_unit_sewa = ?`);
    
    // Post-process untuk memastikan nilai_meteran tidak NULL
    const processedRows = rows.map(row => {
      // nilai_meteran sudah di-COALESCE di query, tapi kita tetap perlu memastikan
      let nilaiMeteran = null;
      
      // Cek nilai_meteran langsung dari row (sudah di-COALESCE di query)
      if (row.nilai_meteran !== null && row.nilai_meteran !== undefined && row.nilai_meteran !== 'NULL' && row.nilai_meteran !== '') {
        nilaiMeteran = parseFloat(row.nilai_meteran);
        if (!isNaN(nilaiMeteran)) {
          console.log(`[getAirByUnitSewa] Using nilai_meteran:`, nilaiMeteran, 'for id_air:', row.id_air);
        } else {
          console.log(`[getAirByUnitSewa] nilai_meteran is NaN for id_air:`, row.id_air, 'value:', row.nilai_meteran);
        }
      } else if (row.nilai_meteran_air !== null && row.nilai_meteran_air !== undefined && row.nilai_meteran_air !== 'NULL' && row.nilai_meteran_air !== '') {
        nilaiMeteran = parseFloat(row.nilai_meteran_air);
        if (!isNaN(nilaiMeteran)) {
          console.log(`[getAirByUnitSewa] Using nilai_meteran_air:`, nilaiMeteran, 'for id_air:', row.id_air);
        } else {
          console.log(`[getAirByUnitSewa] nilai_meteran_air is NaN for id_air:`, row.id_air, 'value:', row.nilai_meteran_air);
        }
      } else {
        console.log(`[getAirByUnitSewa] Both nilai_meteran and nilai_meteran_air are NULL/empty for id_air:`, row.id_air);
        console.log(`[getAirByUnitSewa] Raw row values:`, {
          nilai_meteran: row.nilai_meteran,
          nilai_meteran_air: row.nilai_meteran_air,
          id_air: row.id_air
        });
      }
      
      // Set nilai_meteran di response dan gunakan tanggal_formatted sebagai tanggal
      row.nilai_meteran = nilaiMeteran;
      row.tanggal = row.tanggal_formatted || row.tanggal || row.tanggal_meteran;
      delete row.tanggal_formatted;
      
      return row;
    });
    
    console.log(`[getAirByUnitSewa] Query result for unit ${id_unit_sewa}:`, processedRows.length, 'records');
    if (processedRows.length > 0) {
      console.log(`[getAirByUnitSewa] Sample record (raw from DB):`, {
        id_air: rows[0].id_air,
        id_unit_sewa: rows[0].id_unit_sewa,
        nilai_meteran: rows[0].nilai_meteran,
        nilai_meteran_air: rows[0].nilai_meteran_air,
        judul: rows[0].judul
      });
      console.log(`[getAirByUnitSewa] Sample record (processed):`, {
        id_air: processedRows[0].id_air,
        id_unit_sewa: processedRows[0].id_unit_sewa,
        nilai_meteran: processedRows[0].nilai_meteran,
        nilai_meteran_air: processedRows[0].nilai_meteran_air,
        judul: processedRows[0].judul
      });
    } else {
      console.log(`[getAirByUnitSewa] No records found for unit ${id_unit_sewa}`);
    }
    
    res.json(processedRows);
  } catch (error) {
    console.error('Error fetching air by unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create air record with foto and judul
const createAir = async (req, res) => {
  try {
    const { 
      id_unit_sewa, 
      judul,
      nilai_meteran,
      meteran_awal, 
      tanggal_meteran, 
      foto_meteran 
    } = req.body;
    
    // Get primary key column name
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      console.error('Failed to get primary key for air table');
      return res.status(500).json({ error: 'Database configuration error' });
    }
    
    // Based on the database schema, we know these columns exist:
    // - nilai_meteran (DECIMAL)
    // - nilai_meteran_air (may exist)
    // - tanggal (DATE)
    // - tanggal_meteran (may exist)
    
    // Try to detect columns, but default to known columns if detection fails
    // Based on database image, we know these columns exist:
    // - nilai_meteran (has values: 100.00, 200.00)
    // - nilai_meteran_air (NULL)
    // - tanggal (has values: 2025-12-10)
    let actualColumns = [];
    let hasNilaiMeteran = false;
    let hasNilaiMeteranAir = false;
    let hasTanggal = false;
    let hasTanggalMeteran = false;
    let hasDeskripsiPeriode = false;
    let hasBulanPeriode = false;
    
    try {
      // Try to get columns from information_schema first
      const [schemaRows] = await pool.query(`
        SELECT COLUMN_NAME as column_name
        FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = 'air'
        AND column_name IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_air', 'deskripsi_periode', 'bulan_periode')
      `);
      actualColumns = schemaRows.map(r => r.column_name);
      hasNilaiMeteran = actualColumns.includes('nilai_meteran');
      hasNilaiMeteranAir = actualColumns.includes('nilai_meteran_air');
      hasTanggal = actualColumns.includes('tanggal');
      hasTanggalMeteran = actualColumns.includes('tanggal_meteran');
      hasDeskripsiPeriode = actualColumns.includes('deskripsi_periode');
      hasBulanPeriode = actualColumns.includes('bulan_periode');
      console.log('[createAir] Columns from information_schema:', actualColumns);
    } catch (schemaError) {
      console.warn('[createAir] Error checking information_schema, using defaults:', schemaError.message);
      // Default to known columns - based on database image, these columns exist
      hasNilaiMeteran = true; // We know this exists from the database image
      hasTanggal = true; // We know this exists from the database image
      actualColumns = ['nilai_meteran', 'tanggal']; // Default columns
    }
    
    // If detection failed or returned empty, try direct query as fallback
    if (actualColumns.length === 0 || (!hasNilaiMeteran && !hasTanggal)) {
      try {
        const [testRows] = await pool.query(`SELECT * FROM air LIMIT 1`);
        if (testRows.length > 0) {
          actualColumns = Object.keys(testRows[0]);
          hasNilaiMeteran = actualColumns.includes('nilai_meteran');
          hasNilaiMeteranAir = actualColumns.includes('nilai_meteran_air');
          hasTanggal = actualColumns.includes('tanggal');
          hasTanggalMeteran = actualColumns.includes('tanggal_meteran');
          hasDeskripsiPeriode = actualColumns.includes('deskripsi_periode');
          hasBulanPeriode = actualColumns.includes('bulan_periode');
          console.log('[createAir] Columns from direct query:', actualColumns);
        } else {
          // Table is empty, use defaults based on known schema
          console.log('[createAir] Table is empty, using defaults based on known schema');
          hasNilaiMeteran = true;
          hasTanggal = true;
        }
      } catch (queryError) {
        console.warn('[createAir] Error in direct query, using defaults:', queryError.message);
        // Use defaults based on known schema from database image
        hasNilaiMeteran = true;
        hasTanggal = true;
      }
    }
    
    // Use the column that exists, prefer the more specific ones
    const dateColumn = hasTanggalMeteran ? 'tanggal_meteran' : (hasTanggal ? 'tanggal' : 'tanggal');
    // Prioritas: gunakan nilai_meteran jika ada, jika tidak ada baru nilai_meteran_air
    // Based on database image, nilai_meteran exists and has values
    let meteranColumn = hasNilaiMeteran ? 'nilai_meteran' : (hasNilaiMeteranAir ? 'nilai_meteran_air' : 'nilai_meteran');
    
    // Final fallback: if still not determined, use nilai_meteran as default (we know it exists)
    if (!meteranColumn || (!hasNilaiMeteran && !hasNilaiMeteranAir)) {
      console.log('[createAir] Using default nilai_meteran column');
      meteranColumn = 'nilai_meteran';
    }
    
    console.log('[createAir] Using meteranColumn:', meteranColumn, 'dateColumn:', dateColumn);
    
    // dateColumn should always be set (default to 'tanggal' if detection failed)
    if (!dateColumn || dateColumn === 'tanggal') {
      // Use 'tanggal' as default - we know it exists from the database image
      const finalDateColumn = dateColumn || 'tanggal';
      console.log('[createAir] Using dateColumn:', finalDateColumn);
    }
    
    // Use nilai_meteran from body, or fallback to meteran_awal
    const meteranValue = nilai_meteran || meteran_awal;
    
    console.log('[createAir] Saving meteran data:', {
      meteranColumn,
      meteranValue,
      hasNilaiMeteran,
      hasNilaiMeteranAir
    });
    
    // Use current date if tanggal_meteran is not provided
    const finalTanggalMeteran = tanggal_meteran || new Date().toISOString().split('T')[0];
    
    // Extract month from tanggal_meteran (format: YYYY-MM-DD)
    const dateObj = new Date(finalTanggalMeteran);
    const bulanPeriode = dateObj.getMonth() + 1; // getMonth() returns 0-11, so add 1
    
    // Build INSERT query dynamically based on available columns
    let insertColumns = ['id_unit_sewa', 'judul', meteranColumn, dateColumn, 'foto_meteran'];
    let insertValues = [id_unit_sewa, judul, meteranValue, finalTanggalMeteran, foto_meteran];
    let paramIndex = 6;
    
    // Add deskripsi_periode if column exists
    if (hasDeskripsiPeriode) {
      insertColumns.push('deskripsi_periode');
      // Constraint only allows 'awal_bulan' or 'akhir_bulan'
      // Determine based on date - if day <= 15, use 'awal_bulan', else 'akhir_bulan'
      const day = dateObj.getDate();
      const finalDeskripsi = day >= 16 ? 'akhir_bulan' : 'awal_bulan';
      
      insertValues.push(finalDeskripsi);
      paramIndex++;
    }
    
    // Add bulan_periode if column exists
    if (hasBulanPeriode) {
      insertColumns.push('bulan_periode');
      insertValues.push(bulanPeriode);
      paramIndex++;
    }
    
    const columnsStr = insertColumns.join(', ');
    const valuesStr = insertColumns.map(() => '?').join(', ');
    
    try {
      const [result] = await pool.query(`
        INSERT INTO air (
          ${columnsStr}
        )
        VALUES (${valuesStr})
      `, insertValues);
      
      // Fetch the inserted record
      const [insertedRows] = await pool.query(`
        SELECT * FROM air WHERE ${primaryKey} = ?
      `, [result.insertId]);
      
      res.status(201).json(insertedRows[0]);
    } catch (insertError) {
      // Handle ER_DATA_TOO_LONG error for foto_meteran
      // Check multiple error indicators: code, sqlState, or sqlMessage
      const isDataTooLongError = (
        (insertError.code === 'ER_DATA_TOO_LONG' || insertError.sqlState === '22001') &&
        insertError.sqlMessage && 
        insertError.sqlMessage.includes('foto_meteran')
      );
      
      if (isDataTooLongError) {
        console.log('Foto meteran terlalu panjang, mencoba mengubah kolom ke LONGTEXT...');
        console.log('Error details:', {
          code: insertError.code,
          sqlState: insertError.sqlState,
          sqlMessage: insertError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE air MODIFY COLUMN foto_meteran LONGTEXT`);
          console.log('Kolom foto_meteran berhasil diubah ke LONGTEXT, mencoba insert lagi...');
          
          // Retry insert
          const [result] = await pool.query(`
            INSERT INTO air (
              ${columnsStr}
            )
            VALUES (${valuesStr})
          `, insertValues);
          
          // Ensure primaryKey is available (it should be from outer scope)
          const retryPrimaryKey = primaryKey || await getAirPrimaryKey() || 'id_air';
          
          // Fetch the inserted record
          const [insertedRows] = await pool.query(`
            SELECT * FROM air WHERE ${retryPrimaryKey} = ?
          `, [result.insertId]);
          
          res.status(201).json(insertedRows[0]);
        } catch (retryError) {
          console.error('Error retrying insert after column modification:', retryError);
          throw retryError;
        }
      } else {
        throw insertError;
      }
    }
  } catch (error) {
    console.error('Error creating air:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message || 'Failed to create air record',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Update air record
const updateAir = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      judul,
      meteran_awal, 
      tanggal_meteran, 
      foto_meteran 
    } = req.body;
    
    // Get primary key column name
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      throw new Error('Unable to determine primary key for air table');
    }
    
    // Check which columns exist in the table
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'air' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_air', 'deskripsi_periode')
    `);
    
    console.log('[updateAir] Column check result:', columnCheck.map(r => r.column_name || r.COLUMN_NAME));
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranAir = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_air');
    const hasDeskripsiPeriode = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'deskripsi_periode');
    
    // Use the column that exists, prefer the more specific ones
    const dateColumn = hasTanggalMeteran ? 'tanggal_meteran' : 'tanggal';
    // Prioritas: gunakan nilai_meteran jika ada, jika tidak ada baru nilai_meteran_air
    // Ini konsisten dengan logika di getAirByProperti dan getAirByUnitSewa
    const meteranColumn = hasNilaiMeteran ? 'nilai_meteran' : (hasNilaiMeteranAir ? 'nilai_meteran_air' : null);
    
    if (!meteranColumn) {
      console.error('[updateAir] No meteran column found in database');
      return res.status(500).json({ error: 'Database configuration error: No meteran column found' });
    }
    
    // Use nilai_meteran from body, or fallback to meteran_awal
    const meteranValue = req.body.nilai_meteran || meteran_awal;
    
    console.log('[updateAir] Updating meteran data:', {
      meteranColumn,
      meteranValue,
      hasNilaiMeteran,
      hasNilaiMeteranAir
    });
    
    // Build UPDATE query dynamically
    let updateFields = [
      `judul = COALESCE(?, judul)`,
      `${meteranColumn} = COALESCE(?, ${meteranColumn})`,
      `${dateColumn} = COALESCE(?, ${dateColumn})`,
      `foto_meteran = COALESCE(?, foto_meteran)`
    ];
    let updateValues = [judul, meteranValue, tanggal_meteran, foto_meteran];
    let paramIndex = 5;
    
    // Add deskripsi_periode if column exists
    if (hasDeskripsiPeriode && tanggal_meteran) {
      const dateObj = new Date(tanggal_meteran);
      const day = dateObj.getDate();
      const deskripsiPeriode = day >= 16 ? 'akhir_bulan' : 'awal_bulan';
      updateFields.push(`deskripsi_periode = ?`);
      updateValues.push(deskripsiPeriode);
      paramIndex++;
    }
    
    updateValues.push(id); // For WHERE clause
    
    try {
      const [updateResult] = await pool.query(`
        UPDATE air 
        SET ${updateFields.join(', ')}
        WHERE ${primaryKey} = ?
      `, updateValues);
      
      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ error: 'Air record not found' });
      }
      
      // Fetch the updated record
      const [updatedRows] = await pool.query(`
        SELECT * FROM air WHERE ${primaryKey} = ?
      `, [id]);
      
      res.json(updatedRows[0]);
    } catch (updateError) {
      // Handle ER_DATA_TOO_LONG error for foto_meteran
      // Check multiple error indicators: code, sqlState, or sqlMessage
      const isDataTooLongError = (
        (updateError.code === 'ER_DATA_TOO_LONG' || updateError.sqlState === '22001') &&
        updateError.sqlMessage && 
        updateError.sqlMessage.includes('foto_meteran')
      );
      
      if (isDataTooLongError) {
        console.log('Foto meteran terlalu panjang, mencoba mengubah kolom menjadi LONGTEXT...');
        console.log('Error details:', {
          code: updateError.code,
          sqlState: updateError.sqlState,
          sqlMessage: updateError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE air MODIFY COLUMN foto_meteran LONGTEXT`);
          console.log('Kolom foto_meteran berhasil diubah menjadi LONGTEXT, mencoba update lagi...');
          
          // Ensure primaryKey is available (it should be from outer scope)
          const retryPrimaryKey = primaryKey || await getAirPrimaryKey() || 'id_air';
          
          // Retry update
          const [updateResult] = await pool.query(`
            UPDATE air 
            SET ${updateFields.join(', ')}
            WHERE ${retryPrimaryKey} = ?
          `, updateValues);
          
          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Air record not found' });
          }
          
          // Fetch the updated record
          const [updatedRows] = await pool.query(`
            SELECT * FROM air WHERE ${retryPrimaryKey} = ?
          `, [id]);
          
          res.json(updatedRows[0]);
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ error: 'Failed to update air record after column modification' });
        }
      } else {
        throw updateError;
      }
    }
  } catch (error) {
    console.error('Error updating air:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete air record
const deleteAir = async (req, res) => {
  try {
    const { id } = req.params;
    const primaryKey = await getAirPrimaryKey();
    if (!primaryKey) {
      console.error('Failed to get primary key for air table');
      return res.status(500).json({ error: 'Database configuration error' });
    }
    const [result] = await pool.query(`
      DELETE FROM air WHERE ${primaryKey} = ?
    `, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Air record not found' });
    }
    
    res.json({ message: 'Air record deleted successfully' });
  } catch (error) {
    console.error('Error deleting air:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllAir,
  getAirByProperti,
  getAirByUnitSewa,
  createAir,
  updateAir,
  deleteAir
};

