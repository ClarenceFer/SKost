// controllers/listrik.controller.js
const pool = require('../config/database');

// Get all listrik records
const getAllListrik = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM listrik
      ORDER BY tanggal_meteran DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching listrik:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get listrik records by properti
const getListrikByProperti = async (req, res) => {
  try {
    const { id_properti } = req.params;
    
    // Check which columns exist in the table
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'listrik' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_listrik')
    `);
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranListrik = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_listrik');
    
    // Build meteran select based on available columns
    let meteranSelect;
    if (hasNilaiMeteranListrik && hasNilaiMeteran) {
      meteranSelect = 'COALESCE(l.nilai_meteran_listrik, l.nilai_meteran) as nilai_meteran';
    } else if (hasNilaiMeteranListrik) {
      meteranSelect = 'l.nilai_meteran_listrik as nilai_meteran';
    } else if (hasNilaiMeteran) {
      meteranSelect = 'l.nilai_meteran as nilai_meteran';
    } else {
      meteranSelect = 'NULL as nilai_meteran';
    }
    
    // Use tanggal_meteran (which exists) instead of tanggal (which doesn't exist in listrik table)
    const dateSelect = hasTanggalMeteran ? 'l.tanggal_meteran as tanggal' : (hasTanggal ? 'l.tanggal as tanggal' : 'NULL as tanggal');
    const orderBy = hasTanggalMeteran ? 'l.tanggal_meteran' : (hasTanggal ? 'l.tanggal' : 'l.id_listrik');
    
    const [rows] = await pool.query(`
      SELECT l.*, 
             up.nomor_kamar, 
             up.nama_unit as nama_kamar, 
             p.nama_properti, 
             penyewa.nama_pengguna as nama_penyewa,
             ${dateSelect},
             ${meteranSelect}
      FROM listrik l
      LEFT JOIN unit_sewa us ON l.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN properti p ON up.id_properti = p.id_properti
      LEFT JOIN pengguna penyewa ON us.id_pengguna = penyewa.id_pengguna
      WHERE up.id_properti = ?
      ORDER BY ${orderBy} DESC
    `, [id_properti]);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching listrik by properti:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get listrik records by unit sewa
const getListrikByUnitSewa = async (req, res) => {
  try {
    const { id_unit_sewa } = req.params;
    
    // First, try to get from meteran_listrik table (newer table structure)
    try {
      // Check if meteran_listrik table exists
      const [tableExists] = await pool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE() 
          AND table_name = 'meteran_listrik'
      `);
      
      if (tableExists.length > 0) {
        // Check if meteran_listrik has id_unit_sewa column
        const [columnCheck] = await pool.query(`
          SELECT COLUMN_NAME as column_name 
          FROM information_schema.columns 
          WHERE table_schema = DATABASE() 
            AND table_name = 'meteran_listrik' 
            AND COLUMN_NAME = 'id_unit_sewa'
        `);
        
        if (columnCheck.length > 0) {
          // meteran_listrik has id_unit_sewa column
          const [meteranListrikRows] = await pool.query(`
            SELECT 
              ml.id,
              ml.id_pendaftaran,
              ml.judul,
              ml.tanggal,
              ml.nilai_meteran,
              ml.foto_meteran,
              ml.created_at,
              ml.created_by
            FROM meteran_listrik ml
            WHERE ml.id_unit_sewa = ?
            ORDER BY ml.tanggal DESC, ml.created_at DESC
          `, [id_unit_sewa]);
          
          if (meteranListrikRows.length > 0) {
            console.log(`[getListrikByUnitSewa] Found ${meteranListrikRows.length} records from meteran_listrik for unit ${id_unit_sewa}`);
            return res.json(meteranListrikRows);
          }
        } else {
          // meteran_listrik doesn't have id_unit_sewa, join through pendaftaran_kos
          const [meteranListrikRows] = await pool.query(`
            SELECT 
              ml.id,
              ml.id_pendaftaran,
              ml.judul,
              ml.tanggal,
              ml.nilai_meteran,
              ml.foto_meteran,
              ml.created_at,
              ml.created_by
            FROM meteran_listrik ml
            INNER JOIN unit_sewa us ON ml.id_pendaftaran = us.id_pendaftaran
            WHERE us.id_unit_sewa = ?
            ORDER BY ml.tanggal DESC, ml.created_at DESC
          `, [id_unit_sewa]);
          
          if (meteranListrikRows.length > 0) {
            console.log(`[getListrikByUnitSewa] Found ${meteranListrikRows.length} records from meteran_listrik (via pendaftaran) for unit ${id_unit_sewa}`);
            return res.json(meteranListrikRows);
          }
        }
      }
    } catch (meteranListrikError) {
      console.log(`[getListrikByUnitSewa] meteran_listrik table not available or error:`, meteranListrikError.message);
      // Continue to fallback to listrik table
    }
    
    // Fallback to old listrik table if meteran_listrik is empty
    // Check which columns exist in the listrik table
    const [columnCheck] = await pool.query(`
      SELECT COLUMN_NAME as column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'listrik' AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_listrik')
    `);
    
    const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
    const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
    const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
    const hasNilaiMeteranListrik = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_listrik');
    
    // Build query based on available columns
    let meteranSelect;
    
    if (hasNilaiMeteranListrik && hasNilaiMeteran) {
      meteranSelect = 'COALESCE(l.nilai_meteran_listrik, l.nilai_meteran) as nilai_meteran';
    } else if (hasNilaiMeteranListrik) {
      meteranSelect = 'l.nilai_meteran_listrik as nilai_meteran';
    } else if (hasNilaiMeteran) {
      meteranSelect = 'l.nilai_meteran as nilai_meteran';
    } else {
      meteranSelect = 'NULL as nilai_meteran';
    }
    
    // Use the correct date column based on what exists
    const dateSelect = hasTanggalMeteran ? 'l.tanggal_meteran as tanggal' : (hasTanggal ? 'l.tanggal as tanggal' : 'NULL as tanggal');
    const orderBy = hasTanggalMeteran ? 'l.tanggal_meteran' : (hasTanggal ? 'l.tanggal' : 'l.id_listrik');
    
    const [rows] = await pool.query(`
      SELECT l.*, 
             ${dateSelect},
             ${meteranSelect},
             COALESCE(l.judul, 'Meteran Listrik') as judul
      FROM listrik l
      WHERE l.id_unit_sewa = ?
      ORDER BY ${orderBy} DESC
    `, [id_unit_sewa]);
    
    // Log untuk debugging
    console.log(`[getListrikByUnitSewa] Found ${rows.length} records from listrik table for unit ${id_unit_sewa}`);
    if (rows.length > 0) {
      console.log(`[getListrikByUnitSewa] Sample record:`, {
        id: rows[0].id || rows[0].id_listrik,
        id_unit_sewa: rows[0].id_unit_sewa,
        nilai_meteran: rows[0].nilai_meteran,
        nilai_meteran_listrik: rows[0].nilai_meteran_listrik,
        tanggal: rows[0].tanggal,
        judul: rows[0].judul
      });
    } else {
      console.log(`[getListrikByUnitSewa] No records found for unit ${id_unit_sewa}`);
    }
    
    res.json(rows);
  } catch (error) {
    console.error('Error fetching listrik by unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create listrik record with foto and judul
const createListrik = async (req, res) => {
  try {
    const { 
      id_unit_sewa, 
      judul,
      nilai_meteran,
      meteran_awal, 
      meteran_akhir, 
      tanggal_meteran, 
      total_pemakaian, 
      biaya_per_unit, 
      total_biaya,
      foto_meteran 
    } = req.body;
    
    // Check which columns exist in the table - use direct query as fallback
    let actualColumns = [];
    let hasNilaiMeteran = false;
    let hasNilaiMeteranListrik = false;
    let hasTanggal = false;
    let hasTanggalMeteran = false;
    let hasDeskripsiPeriode = false;
    let hasBulanPeriode = false;
    
    try {
      // Try to get columns from information_schema first
      const [schemaRows] = await pool.query(`
        SELECT COLUMN_NAME as column_name
        FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = 'listrik'
        AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_listrik', 'deskripsi_periode', 'bulan_periode')
      `);
      actualColumns = schemaRows.map(r => r.column_name || r.COLUMN_NAME);
      hasNilaiMeteran = actualColumns.includes('nilai_meteran');
      hasNilaiMeteranListrik = actualColumns.includes('nilai_meteran_listrik');
      hasTanggal = actualColumns.includes('tanggal');
      hasTanggalMeteran = actualColumns.includes('tanggal_meteran');
      hasDeskripsiPeriode = actualColumns.includes('deskripsi_periode');
      hasBulanPeriode = actualColumns.includes('bulan_periode');
      console.log('[createListrik] Columns from information_schema:', actualColumns);
    } catch (schemaError) {
      console.warn('[createListrik] Error checking information_schema, using defaults:', schemaError.message);
      // Default to known columns - based on database schema, these columns typically exist
      hasNilaiMeteran = true;
      hasTanggalMeteran = true; // listrik table typically has tanggal_meteran
      actualColumns = ['nilai_meteran', 'tanggal_meteran']; // Default columns
    }
    
    // If detection failed or returned empty, try direct query as fallback
    if (actualColumns.length === 0 || (!hasNilaiMeteran && !hasNilaiMeteranListrik && !hasTanggal && !hasTanggalMeteran)) {
      try {
        const [testRows] = await pool.query(`SELECT * FROM listrik LIMIT 1`);
        if (testRows.length > 0) {
          actualColumns = Object.keys(testRows[0]);
          hasNilaiMeteran = actualColumns.includes('nilai_meteran');
          hasNilaiMeteranListrik = actualColumns.includes('nilai_meteran_listrik');
          hasTanggal = actualColumns.includes('tanggal');
          hasTanggalMeteran = actualColumns.includes('tanggal_meteran');
          hasDeskripsiPeriode = actualColumns.includes('deskripsi_periode');
          hasBulanPeriode = actualColumns.includes('bulan_periode');
          console.log('[createListrik] Columns from direct query:', actualColumns);
        } else {
          // Table is empty, use defaults based on known schema
          console.log('[createListrik] Table is empty, using defaults based on known schema');
          hasNilaiMeteran = true;
          hasTanggalMeteran = true;
        }
      } catch (queryError) {
        console.warn('[createListrik] Error in direct query, using defaults:', queryError.message);
        // Use defaults based on known schema
        hasNilaiMeteran = true;
        hasTanggalMeteran = true;
      }
    }
    
    // Use the column that exists, prefer the more specific ones
    const dateColumn = hasTanggalMeteran ? 'tanggal_meteran' : (hasTanggal ? 'tanggal' : 'tanggal_meteran');
    // Prioritas: gunakan nilai_meteran_listrik jika ada, jika tidak ada baru nilai_meteran
    // Based on database schema, nilai_meteran_listrik typically exists
    let meteranColumn = hasNilaiMeteranListrik ? 'nilai_meteran_listrik' : (hasNilaiMeteran ? 'nilai_meteran' : 'nilai_meteran_listrik');
    
    // Final fallback: if still not determined, use defaults (we know these typically exist)
    if (!meteranColumn || (!hasNilaiMeteran && !hasNilaiMeteranListrik)) {
      console.log('[createListrik] Using default nilai_meteran_listrik column');
      meteranColumn = 'nilai_meteran_listrik';
    }
    
    console.log('[createListrik] Using meteranColumn:', meteranColumn, 'dateColumn:', dateColumn);
    
    // Use nilai_meteran from body, or fallback to meteran_awal
    const meteranValue = nilai_meteran || meteran_awal;
    
    // Use current date if tanggal_meteran is not provided
    const finalTanggalMeteran = tanggal_meteran || new Date().toISOString().split('T')[0];
    
    // Extract month from tanggal_meteran
    const dateObj = new Date(finalTanggalMeteran);
    const bulanPeriode = dateObj.getMonth() + 1;
    
    // Build INSERT query dynamically based on available columns
    let insertColumns = ['id_unit_sewa', 'judul', meteranColumn, dateColumn, 'foto_meteran'];
    let insertValues = [id_unit_sewa, judul, meteranValue, finalTanggalMeteran, foto_meteran];
    let paramIndex = 6;
    
    // Add deskripsi_periode if column exists
    if (hasDeskripsiPeriode) {
      insertColumns.push('deskripsi_periode');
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
        INSERT INTO listrik (
          ${columnsStr}
        )
        VALUES (${valuesStr})
      `, insertValues);
      
      // Fetch the inserted record
      const [insertedRows] = await pool.query(`
        SELECT * FROM listrik WHERE id_listrik = ?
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
        console.log('Foto meteran terlalu panjang, mencoba mengubah kolom menjadi LONGTEXT...');
        console.log('Error details:', {
          code: insertError.code,
          sqlState: insertError.sqlState,
          sqlMessage: insertError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE listrik MODIFY COLUMN foto_meteran LONGTEXT`);
          console.log('Kolom foto_meteran berhasil diubah menjadi LONGTEXT, mencoba insert lagi...');
          
          // Retry insert
          const [result] = await pool.query(`
            INSERT INTO listrik (
              ${columnsStr}
            )
            VALUES (${valuesStr})
          `, insertValues);
          
          // Fetch the inserted record
          const [insertedRows] = await pool.query(`
            SELECT * FROM listrik WHERE id_listrik = ?
          `, [result.insertId]);
          
          res.status(201).json(insertedRows[0]);
        } catch (retryError) {
          console.error('Error retrying insert after column modification:', retryError);
          res.status(500).json({ error: 'Failed to insert listrik record after column modification' });
        }
      } else {
        throw insertError;
      }
    }
  } catch (error) {
    console.error('Error creating listrik:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update listrik record
const updateListrik = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      judul,
      nilai_meteran,
      nilai_meteran_listrik,
      tanggal_meteran, 
      tanggal,
      total_pemakaian, 
      biaya_per_unit, 
      total_biaya,
      foto_meteran 
    } = req.body;
    
    try {
      // Check which columns exist in the table
      const [columnCheck] = await pool.query(`
        SELECT COLUMN_NAME as column_name 
        FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = 'listrik' 
        AND COLUMN_NAME IN ('tanggal', 'tanggal_meteran', 'nilai_meteran', 'nilai_meteran_listrik')
      `);
      
      const hasTanggal = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal');
      const hasTanggalMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'tanggal_meteran');
      const hasNilaiMeteran = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran');
      const hasNilaiMeteranListrik = columnCheck.some(r => (r.column_name || r.COLUMN_NAME) === 'nilai_meteran_listrik');
      
      // Build SET clause dynamically based on available columns
      const setClauses = [];
      const values = [];
      
      if (judul !== undefined) {
        setClauses.push('judul = COALESCE(?, judul)');
        values.push(judul);
      }
      
      // Use nilai_meteran_listrik if available, otherwise nilai_meteran
      if (hasNilaiMeteranListrik && (nilai_meteran_listrik !== undefined || nilai_meteran !== undefined)) {
        setClauses.push('nilai_meteran_listrik = COALESCE(?, nilai_meteran_listrik)');
        values.push(nilai_meteran_listrik !== undefined ? nilai_meteran_listrik : nilai_meteran);
      } else if (hasNilaiMeteran && nilai_meteran !== undefined) {
        setClauses.push('nilai_meteran = COALESCE(?, nilai_meteran)');
        values.push(nilai_meteran);
      }
      
      // Use tanggal_meteran if available, otherwise tanggal
      if (hasTanggalMeteran && tanggal_meteran !== undefined) {
        setClauses.push('tanggal_meteran = COALESCE(?, tanggal_meteran)');
        values.push(tanggal_meteran);
      } else if (hasTanggal && tanggal !== undefined) {
        setClauses.push('tanggal = COALESCE(?, tanggal)');
        values.push(tanggal);
      }
      
      if (total_pemakaian !== undefined) {
        setClauses.push('total_pemakaian = COALESCE(?, total_pemakaian)');
        values.push(total_pemakaian);
      }
      
      if (biaya_per_unit !== undefined) {
        setClauses.push('biaya_per_unit = COALESCE(?, biaya_per_unit)');
        values.push(biaya_per_unit);
      }
      
      if (total_biaya !== undefined) {
        setClauses.push('total_biaya = COALESCE(?, total_biaya)');
        values.push(total_biaya);
      }
      
      if (foto_meteran !== undefined) {
        setClauses.push('foto_meteran = COALESCE(?, foto_meteran)');
        values.push(foto_meteran);
      }
      
      if (setClauses.length === 0) {
        return res.status(400).json({ error: 'No valid fields to update' });
      }
      
      values.push(id);
      
      const [updateResult] = await pool.query(`
        UPDATE listrik 
        SET ${setClauses.join(', ')}
        WHERE id_listrik = ?
      `, values);
      
      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ error: 'Listrik record not found' });
      }
      
      // Fetch the updated record
      const [updatedRows] = await pool.query(`
        SELECT * FROM listrik WHERE id_listrik = ?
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
          await pool.query(`ALTER TABLE listrik MODIFY COLUMN foto_meteran LONGTEXT`);
          console.log('Kolom foto_meteran berhasil diubah menjadi LONGTEXT, mencoba update lagi...');
          
          // Retry update - rebuild the query with the same logic as before
          const retrySetClauses = [];
          const retryValues = [];
          
          if (judul !== undefined) {
            retrySetClauses.push('judul = COALESCE(?, judul)');
            retryValues.push(judul);
          }
          
          if (hasNilaiMeteranListrik && (nilai_meteran_listrik !== undefined || nilai_meteran !== undefined)) {
            retrySetClauses.push('nilai_meteran_listrik = COALESCE(?, nilai_meteran_listrik)');
            retryValues.push(nilai_meteran_listrik !== undefined ? nilai_meteran_listrik : nilai_meteran);
          } else if (hasNilaiMeteran && nilai_meteran !== undefined) {
            retrySetClauses.push('nilai_meteran = COALESCE(?, nilai_meteran)');
            retryValues.push(nilai_meteran);
          }
          
          if (hasTanggalMeteran && tanggal_meteran !== undefined) {
            retrySetClauses.push('tanggal_meteran = COALESCE(?, tanggal_meteran)');
            retryValues.push(tanggal_meteran);
          } else if (hasTanggal && tanggal !== undefined) {
            retrySetClauses.push('tanggal = COALESCE(?, tanggal)');
            retryValues.push(tanggal);
          }
          
          if (total_pemakaian !== undefined) {
            retrySetClauses.push('total_pemakaian = COALESCE(?, total_pemakaian)');
            retryValues.push(total_pemakaian);
          }
          
          if (biaya_per_unit !== undefined) {
            retrySetClauses.push('biaya_per_unit = COALESCE(?, biaya_per_unit)');
            retryValues.push(biaya_per_unit);
          }
          
          if (total_biaya !== undefined) {
            retrySetClauses.push('total_biaya = COALESCE(?, total_biaya)');
            retryValues.push(total_biaya);
          }
          
          if (foto_meteran !== undefined) {
            retrySetClauses.push('foto_meteran = COALESCE(?, foto_meteran)');
            retryValues.push(foto_meteran);
          }
          
          retryValues.push(id);
          
          const [updateResult] = await pool.query(`
            UPDATE listrik 
            SET ${retrySetClauses.join(', ')}
            WHERE id_listrik = ?
          `, retryValues);
          
          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Listrik record not found' });
          }
          
          // Fetch the updated record
          const [updatedRows] = await pool.query(`
            SELECT * FROM listrik WHERE id_listrik = ?
          `, [id]);
          
          res.json(updatedRows[0]);
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ error: 'Failed to update listrik record after column modification' });
        }
      } else {
        throw updateError;
      }
    }
  } catch (error) {
    console.error('Error updating listrik:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete listrik record
const deleteListrik = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query(`
      DELETE FROM listrik WHERE id_listrik = ?
    `, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Listrik record not found' });
    }
    
    res.json({ message: 'Listrik record deleted successfully' });
  } catch (error) {
    console.error('Error deleting listrik:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllListrik,
  getListrikByProperti,
  getListrikByUnitSewa,
  createListrik,
  updateListrik,
  deleteListrik
};

