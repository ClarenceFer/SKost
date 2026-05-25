import React, { useState, useEffect } from 'react';
import { DollarSign, X, Plus, Eye, Trash2, CheckSquare, Square } from 'lucide-react';
import { formatCurrency, parseCurrency } from '../../../../utils/helpers';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalTagihan = ({
  show,
  kamarList,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [selectedTagihan, setSelectedTagihan] = useState([]); // Array of tagihan items
  const [currentFormData, setCurrentFormData] = useState({
    jenis_tagihan: '',
    id_unit_sewa: '',
    id_pengguna: '',
    total_tagihan: '',
    tanggal_terbit: new Date().toISOString().split('T')[0],
    tanggal_jatuh_tempo: '',
    status_tagihan: 'belum_dibayar',
    meteran_awal: '',
    meteran_akhir: '',
    harga_per_unit: '',
    metode_pembayaran_denda: ''
  });
  const [searchMeteranAwal, setSearchMeteranAwal] = useState('');
  const [searchMeteranAkhir, setSearchMeteranAkhir] = useState('');
  const [meteranData, setMeteranData] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailTagihanIndex, setDetailTagihanIndex] = useState(null);
  const [mergeWithExisting, setMergeWithExisting] = useState(false);
  const [existingMergedGroupId, setExistingMergedGroupId] = useState('');
  const [availableMergeGroups, setAvailableMergeGroups] = useState([]);
  const [hargaPerUnitInput, setHargaPerUnitInput] = useState('');
  const [jumlahHari, setJumlahHari] = useState('');
  const [hargaSewaUnit, setHargaSewaUnit] = useState(null);
  const [hargaSewaHarian, setHargaSewaHarian] = useState(null);
  const [hariTambahan, setHariTambahan] = useState('');
  const [hargaPerHari, setHargaPerHari] = useState('');

  const fetchMeteranData = async (idUnitSewa, jenisTagihan) => {
    if (!idUnitSewa || (jenisTagihan !== 'air' && jenisTagihan !== 'listrik')) {
      setMeteranData([]);
      return;
    }

    try {
      const endpoint = jenisTagihan === 'air' 
        ? `${API_URL}/air/unit-sewa/${idUnitSewa}`
        : `${API_URL}/listrik/unit-sewa/${idUnitSewa}`;
      
      console.log(`[ModalTagihan] Fetching ${jenisTagihan} meteran for unit ${idUnitSewa} from: ${endpoint}`);
      
      const response = await fetch(endpoint);
      if (response.ok) {
        const data = await response.json();
        console.log(`[ModalTagihan] Received ${jenisTagihan} meteran data:`, data);
        console.log(`[ModalTagihan] Data type:`, Array.isArray(data) ? 'array' : typeof data);
        console.log(`[ModalTagihan] Data length:`, Array.isArray(data) ? data.length : 'N/A');
        
        // Normalize data to ensure consistent structure
        const normalizedData = Array.isArray(data) ? data.map((item, index) => {
          console.log(`[ModalTagihan] Processing item ${index}:`, item);
          
          // Pastikan nilai_meteran bukan ID
          // Prioritas: nilai_meteran > nilai_meteran_listrik/nilai_meteran_air
          let nilaiMeteran = item.nilai_meteran;
          
          // Jika nilai_meteran tidak ada atau NULL, coba ambil dari field lain
          if (!nilaiMeteran || nilaiMeteran === null || nilaiMeteran === undefined || nilaiMeteran === 'NULL' || nilaiMeteran === 'null') {
            nilaiMeteran = item.nilai_meteran_listrik || item.nilai_meteran_air || null;
            console.log(`[ModalTagihan] Item ${index}: nilai_meteran was null, using fallback:`, nilaiMeteran);
          }
          
          // Konversi ke number untuk perbandingan yang lebih akurat
          const nilaiMeteranNum = nilaiMeteran ? parseFloat(nilaiMeteran) : null;
          const idAirNum = item.id_air ? parseFloat(item.id_air) : null;
          const idListrikNum = item.id_listrik ? parseFloat(item.id_listrik) : null;
          const idNum = item.id ? parseFloat(item.id) : null;
          
          // Jika nilai_meteran sama dengan ID (dalam bentuk number), berarti itu ID bukan nilai meteran
          if (nilaiMeteranNum !== null && !isNaN(nilaiMeteranNum) && (
            (idAirNum !== null && !isNaN(idAirNum) && nilaiMeteranNum === idAirNum) ||
            (idListrikNum !== null && !isNaN(idListrikNum) && nilaiMeteranNum === idListrikNum) ||
            (idNum !== null && !isNaN(idNum) && nilaiMeteranNum === idNum)
          )) {
            // Coba ambil dari field lain
            console.log(`[ModalTagihan] Item ${index}: nilai_meteran matches ID, using fallback`);
            nilaiMeteran = item.nilai_meteran_listrik || item.nilai_meteran_air || null;
          }
          
          const normalized = {
            ...item,
            nilai_meteran: nilaiMeteran,
            tanggal: item.tanggal || item.tanggal_meteran || null,
            judul: item.judul || 'Meteran'
          };
          
          console.log(`[ModalTagihan] Item ${index} normalized:`, normalized);
          return normalized;
        }) : [];
        
        console.log(`[ModalTagihan] Normalized ${jenisTagihan} meteran data:`, normalizedData);
        console.log(`[ModalTagihan] Normalized data length:`, normalizedData.length);
        
        // Filter data yang valid
        const validData = normalizedData.filter(m => {
          const nilaiMeteran = m.nilai_meteran;
          // Pastikan nilai_meteran ada dan bukan ID
          if (!nilaiMeteran || nilaiMeteran === null || nilaiMeteran === undefined || nilaiMeteran === 'NULL' || nilaiMeteran === 'null') {
            console.log(`[ModalTagihan] Filtered out item (no nilai_meteran):`, m);
            return false;
          }
          
          // Konversi ke number untuk perbandingan yang lebih akurat
          const nilaiMeteranNum = parseFloat(nilaiMeteran);
          if (isNaN(nilaiMeteranNum)) {
            console.log(`[ModalTagihan] Filtered out item (NaN):`, m);
            return false;
          }
          
          const idAirNum = m.id_air ? parseFloat(m.id_air) : null;
          const idListrikNum = m.id_listrik ? parseFloat(m.id_listrik) : null;
          const idNum = m.id ? parseFloat(m.id) : null;
          
          // Pastikan nilai_meteran bukan ID
          if (
            (idAirNum !== null && !isNaN(idAirNum) && nilaiMeteranNum === idAirNum) ||
            (idListrikNum !== null && !isNaN(idListrikNum) && nilaiMeteranNum === idListrikNum) ||
            (idNum !== null && !isNaN(idNum) && nilaiMeteranNum === idNum)
          ) {
            console.log(`[ModalTagihan] Filtered out item (matches ID):`, m);
            return false;
          }
          
          console.log(`[ModalTagihan] Valid item:`, m);
          return true;
        });
        
        console.log(`[ModalTagihan] Valid data length:`, validData.length);
        console.log(`[ModalTagihan] Setting meteranData to:`, validData);
        setMeteranData(validData);
      } else {
        const errorText = await response.text();
        console.error(`[ModalTagihan] Error response for ${jenisTagihan}:`, response.status, errorText);
        setMeteranData([]);
      }
    } catch (error) {
      console.error(`[ModalTagihan] Error fetching ${jenisTagihan} meteran data:`, error);
      setMeteranData([]);
    }
  };

  useEffect(() => {
    if (show) {
      setSelectedTagihan([]);
      setCurrentFormData({
        jenis_tagihan: '',
        id_unit_sewa: '',
        id_pengguna: '',
        total_tagihan: '',
        tanggal_terbit: new Date().toISOString().split('T')[0],
        tanggal_jatuh_tempo: '',
        status_tagihan: 'belum_dibayar',
        meteran_awal: '',
        meteran_akhir: '',
        harga_per_unit: '',
        metode_pembayaran_denda: ''
      });
      setSearchMeteranAwal('');
      setSearchMeteranAkhir('');
      setFormError('');
      setMergeWithExisting(false);
      setExistingMergedGroupId('');
      setAvailableMergeGroups([]);
      setHargaPerUnitInput('');
      setJumlahHari('');
      setHargaSewaUnit(null);
      setHargaSewaHarian(null);
      setHariTambahan('');
      setHargaPerHari('');
    }
  }, [show]);

  const handleFormChange = (field, value) => {
    setCurrentFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const fetchAvailableMergeGroups = async (idPengguna, idUnitSewa) => {
    if (!idPengguna || !idUnitSewa || !selectedKos?.id_pendaftaran) {
      setAvailableMergeGroups([]);
      return;
    }

    try {
      const session = await getSupabaseSession();
      if (!session) return;

      // Fetch existing tagihan untuk kos ini
      const response = await fetch(`${API_URL}/otp/tagihan/kos/${selectedKos.id_pendaftaran}?supabase_user_id=${session.user.id}`);
      if (response.ok) {
        const data = await response.json();
        // Filter tagihan untuk user dan unit yang sama, dan yang punya merged_group_id
        const filtered = data.filter(t => 
          t.id_pengguna === parseInt(idPengguna) && 
          t.id_unit_sewa === parseInt(idUnitSewa) &&
          t.merged_group_id
        );
        
        // Group by merged_group_id
        const groups = {};
        filtered.forEach(t => {
          if (!groups[t.merged_group_id]) {
            groups[t.merged_group_id] = {
              merged_group_id: t.merged_group_id,
              count: 0,
              jenis_tagihan: [],
              tanggal_jatuh_tempo: t.tanggal_jatuh_tempo
            };
          }
          groups[t.merged_group_id].count++;
          if (t.jenis_tagihan && !groups[t.merged_group_id].jenis_tagihan.includes(t.jenis_tagihan)) {
            groups[t.merged_group_id].jenis_tagihan.push(t.jenis_tagihan);
          }
        });

        // Convert to array with labels
        const groupsArray = Object.values(groups).map(g => ({
          ...g,
          label: `${g.jenis_tagihan.map(j => j.replace(/_/g, ' ')).join(', ')} - ${new Date(g.tanggal_jatuh_tempo).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`
        }));

        setAvailableMergeGroups(groupsArray);
      }
    } catch (error) {
      console.error('Error fetching merge groups:', error);
      setAvailableMergeGroups([]);
    }
  };

  const handleUnitChange = async (e) => {
    const selectedUnit = kamarList.find(k => k.id_unit_sewa === parseInt(e.target.value));
    const newIdUnitSewa = e.target.value;
    handleFormChange('id_unit_sewa', newIdUnitSewa);
    handleFormChange('id_pengguna', selectedUnit ? selectedUnit.id_pengguna : '');
    handleFormChange('meteran_awal', '');
    handleFormChange('meteran_akhir', '');
    setSearchMeteranAwal('');
    setSearchMeteranAkhir('');
    
    // Fetch harga_sewa from unit_properti berdasarkan jenis tagihan
    if (selectedUnit) {
      const jenisTagihan = currentFormData.jenis_tagihan;
      let hargaSewa = null;
      
      // Ambil harga sewa sesuai jenis tagihan
      if (jenisTagihan === 'sewa_harian' && selectedUnit.harga_sewa_harian) {
        hargaSewa = selectedUnit.harga_sewa_harian;
      } else if (jenisTagihan === 'sewa_mingguan' && selectedUnit.harga_sewa_mingguan) {
        hargaSewa = selectedUnit.harga_sewa_mingguan;
      } else if (jenisTagihan === 'sewa_kamar' && selectedUnit.harga_sewa_bulanan) {
        hargaSewa = selectedUnit.harga_sewa_bulanan;
      } else if (jenisTagihan === 'sewa_tahunan' && selectedUnit.harga_sewa_tahunan) {
        hargaSewa = selectedUnit.harga_sewa_tahunan;
      } else if (selectedUnit.harga_sewa) {
        // Fallback ke harga_sewa lama untuk backward compatibility
        hargaSewa = selectedUnit.harga_sewa;
      }
      
      setHargaSewaUnit(hargaSewa ? parseFloat(hargaSewa) : null);
      
      // Simpan harga_sewa_harian untuk digunakan pada hari tambahan
      if (selectedUnit.harga_sewa_harian) {
        setHargaSewaHarian(parseFloat(selectedUnit.harga_sewa_harian));
      } else {
        setHargaSewaHarian(null);
      }
    } else {
      setHargaSewaUnit(null);
      setHargaSewaHarian(null);
    }
    
    // Fetch available merge groups
    if (selectedUnit && selectedUnit.id_pengguna) {
      await fetchAvailableMergeGroups(selectedUnit.id_pengguna, newIdUnitSewa);
    }
    
    if (newIdUnitSewa && (currentFormData.jenis_tagihan === 'air' || currentFormData.jenis_tagihan === 'listrik')) {
      await fetchMeteranData(parseInt(newIdUnitSewa), currentFormData.jenis_tagihan);
    }
  };

  const handleJenisChange = async (e) => {
    const newJenis = e.target.value;
    handleFormChange('jenis_tagihan', newJenis);
    handleFormChange('meteran_awal', (newJenis === 'listrik' || newJenis === 'air') ? currentFormData.meteran_awal : '');
    handleFormChange('meteran_akhir', (newJenis === 'listrik' || newJenis === 'air') ? currentFormData.meteran_akhir : '');
    handleFormChange('harga_per_unit', (newJenis === 'listrik' || newJenis === 'air') ? currentFormData.harga_per_unit : '');
    handleFormChange('total_tagihan', (newJenis === 'listrik' || newJenis === 'air') ? '' : currentFormData.total_tagihan);

    // Reset sewa fields saat ganti jenis
    setJumlahHari('');
    setHariTambahan('');
    setHargaPerHari('');

    // Update harga sewa berdasarkan jenis tagihan yang dipilih
    const isSewa = newJenis === 'sewa_harian' || newJenis === 'sewa_mingguan' ||
                   newJenis === 'sewa_kamar' || newJenis === 'sewa_tahunan';
    if (isSewa && currentFormData.id_unit_sewa) {
      const selectedUnit = kamarList.find(k => k.id_unit_sewa === parseInt(currentFormData.id_unit_sewa));
      if (selectedUnit) {
        let hargaSewa = null;
        if (newJenis === 'sewa_harian' && selectedUnit.harga_sewa_harian) {
          hargaSewa = selectedUnit.harga_sewa_harian;
        } else if (newJenis === 'sewa_mingguan' && selectedUnit.harga_sewa_mingguan) {
          hargaSewa = selectedUnit.harga_sewa_mingguan;
        } else if (newJenis === 'sewa_kamar' && selectedUnit.harga_sewa_bulanan) {
          hargaSewa = selectedUnit.harga_sewa_bulanan;
        } else if (newJenis === 'sewa_tahunan' && selectedUnit.harga_sewa_tahunan) {
          hargaSewa = selectedUnit.harga_sewa_tahunan;
        } else if (selectedUnit.harga_sewa) {
          // Fallback ke harga_sewa lama untuk backward compatibility
          hargaSewa = selectedUnit.harga_sewa;
        }
        setHargaSewaUnit(hargaSewa ? parseFloat(hargaSewa) : null);
        
        // Simpan harga_sewa_harian untuk digunakan pada hari tambahan
        if (selectedUnit.harga_sewa_harian) {
          setHargaSewaHarian(parseFloat(selectedUnit.harga_sewa_harian));
        } else {
          setHargaSewaHarian(null);
        }
      }
    }
    
    if (newJenis !== 'listrik' && newJenis !== 'air') {
      setHargaPerUnitInput('');
      setMeteranData([]);
    } else if (currentFormData.harga_per_unit) {
      setHargaPerUnitInput(currentFormData.harga_per_unit);
    }
    
    // Fetch meteran data jika jenis tagihan adalah air/listrik dan unit sewa sudah dipilih
    if (currentFormData.id_unit_sewa && (newJenis === 'air' || newJenis === 'listrik')) {
      console.log(`[handleJenisChange] Fetching meteran data for unit ${currentFormData.id_unit_sewa}, jenis: ${newJenis}`);
      await fetchMeteranData(parseInt(currentFormData.id_unit_sewa), newJenis);
    } else if (newJenis === 'air' || newJenis === 'listrik') {
      // Reset meteran data jika jenis tagihan adalah air/listrik tapi unit sewa belum dipilih
      setMeteranData([]);
      console.log(`[handleJenisChange] Unit sewa belum dipilih, resetting meteran data`);
    }
  };

  const handleMeteranAwalSelect = (m) => {
    const nilaiMeteran = m.nilai_meteran?.toString() || '';
    handleFormChange('meteran_awal', nilaiMeteran);
    setSearchMeteranAwal(`${m.judul || 'Meteran'} - ${m.nilai_meteran} (${m.tanggal ? new Date(m.tanggal).toLocaleDateString('id-ID') : ''})`);
    // Auto-calculate total if all fields are filled
    if (nilaiMeteran && currentFormData.meteran_akhir && currentFormData.harga_per_unit) {
      const calculated = calculateTotal({
        ...currentFormData,
        meteran_awal: nilaiMeteran
      });
    }
  };

  const handleMeteranAkhirSelect = (m) => {
    const nilaiMeteran = m.nilai_meteran?.toString() || '';
    handleFormChange('meteran_akhir', nilaiMeteran);
    setSearchMeteranAkhir(`${m.judul || 'Meteran'} - ${m.nilai_meteran} (${m.tanggal ? new Date(m.tanggal).toLocaleDateString('id-ID') : ''})`);
    // Auto-calculate total if all fields are filled
    if (nilaiMeteran && currentFormData.meteran_awal && currentFormData.harga_per_unit) {
      const calculated = calculateTotal({
        ...currentFormData,
        meteran_akhir: nilaiMeteran
      });
    }
  };

  // Determine jenis tagihan based on jumlah hari
  const determineJenisTagihan = (hari) => {
    const days = parseInt(hari) || 0;
    if (days < 7) return 'sewa_harian';
    if (days < 30) return 'sewa_mingguan';
    if (days < 365) return 'sewa_kamar'; // sewa bulanan
    return 'sewa_tahunan';
  };

  // Calculate sewa total with detailed breakdown
  const calculateSewaTotal = (hari, hargaSewa, jenisTagihan, hariTambahan, hargaPerHari, hargaSewaHarianFromUnit = null) => {
    const days = parseInt(hari) || 0;
    const harga = parseFloat(hargaSewa) || 0;
    const hariTambahanNum = parseInt(hariTambahan) || 0;
    const hargaPerHariNum = parseFloat(hargaPerHari) || 0;
    const hargaHarian = hargaSewaHarianFromUnit ? parseFloat(hargaSewaHarianFromUnit) : null;
    
    if (days === 0 || harga === 0) return { total: 0, breakdown: null };
    
    let breakdown = {
      jenisTagihan,
      periode: '',
      jumlahPeriode: 0,
      hargaPeriode: 0,
      subtotal: 0,
      hariTambahan: hariTambahanNum,
      hargaPerHari: hargaPerHariNum,
      totalHariTambahan: 0,
      total: 0
    };
    
    if (jenisTagihan === 'sewa_harian') {
      breakdown.periode = 'hari';
      breakdown.jumlahPeriode = days;
      breakdown.hargaPeriode = harga;
      breakdown.subtotal = days * harga;
    } else if (jenisTagihan === 'sewa_mingguan') {
      const minggu = Math.floor(days / 7);
      const sisaHari = days % 7;
      breakdown.periode = 'minggu';
      breakdown.jumlahPeriode = minggu;
      breakdown.hargaPeriode = harga;
      breakdown.subtotal = minggu * harga;
      if (sisaHari > 0) {
        breakdown.hariTambahan = sisaHari;
        // Gunakan harga_sewa_harian dari daftar kamar jika tersedia, jika tidak gunakan yang diinput, jika tidak gunakan default
        breakdown.hargaPerHari = hargaPerHariNum || (hargaHarian || (harga / 7));
        breakdown.totalHariTambahan = sisaHari * breakdown.hargaPerHari;
      }
    } else if (jenisTagihan === 'sewa_kamar') {
      const bulan = Math.floor(days / 30);
      const sisaHari = days % 30;
      breakdown.periode = 'bulan';
      breakdown.jumlahPeriode = bulan;
      breakdown.hargaPeriode = harga;
      breakdown.subtotal = bulan * harga;
      if (sisaHari > 0) {
        breakdown.hariTambahan = sisaHari;
        // Gunakan harga_sewa_harian dari daftar kamar jika tersedia, jika tidak gunakan yang diinput, jika tidak gunakan default
        breakdown.hargaPerHari = hargaPerHariNum || (hargaHarian || (harga / 30));
        breakdown.totalHariTambahan = sisaHari * breakdown.hargaPerHari;
      }
    } else if (jenisTagihan === 'sewa_tahunan') {
      const tahun = Math.floor(days / 365);
      const sisaHari = days % 365;
      breakdown.periode = 'tahun';
      breakdown.jumlahPeriode = tahun;
      breakdown.hargaPeriode = harga;
      breakdown.subtotal = tahun * harga;
      if (sisaHari > 0) {
        breakdown.hariTambahan = sisaHari;
        // Gunakan harga_sewa_harian dari daftar kamar jika tersedia, jika tidak gunakan yang diinput, jika tidak gunakan default
        breakdown.hargaPerHari = hargaPerHariNum || (hargaHarian || (harga / 365));
        breakdown.totalHariTambahan = sisaHari * breakdown.hargaPerHari;
      }
    }
    
    breakdown.total = breakdown.subtotal + breakdown.totalHariTambahan;
    return { total: breakdown.total, breakdown };
  };

  const calculateTotal = (formData) => {
    const isListrikAir = formData.jenis_tagihan === 'listrik' || formData.jenis_tagihan === 'air';
    const isSewa = formData.jenis_tagihan === 'sewa_harian' || 
                   formData.jenis_tagihan === 'sewa_mingguan' || 
                   formData.jenis_tagihan === 'sewa_kamar' || 
                   formData.jenis_tagihan === 'sewa_tahunan';
    
    if (isListrikAir) {
      if (formData.meteran_awal && formData.meteran_akhir && formData.harga_per_unit) {
        return ((parseFloat(formData.meteran_akhir) || 0) - (parseFloat(formData.meteran_awal) || 0)) * (parseFloat(formData.harga_per_unit) || 0);
      }
    } else if (isSewa) {
      // Use jumlahHari and hargaSewaUnit from state
      const hari = jumlahHari || formData.jumlah_hari || '';
      const hargaSewa = hargaSewaUnit || formData.harga_sewa || '';
      const jenisTagihan = formData.jenis_tagihan;
      const hariTambahanValue = hariTambahan || formData.hari_tambahan || '';
      const hargaPerHariValue = hargaPerHari || formData.harga_per_hari || '';
      
      const result = calculateSewaTotal(hari, hargaSewa, jenisTagihan, hariTambahanValue, hargaPerHariValue, hargaSewaHarian);
      return result.total;
    } else {
      return parseFloat(formData.total_tagihan) || 0;
    }
    return 0;
  };

  const addTagihanToList = () => {
    if (!selectedKos) {
      setFormError('Silakan pilih kos terlebih dahulu');
      return;
    }

    const isListrikAir = currentFormData.jenis_tagihan === 'listrik' || currentFormData.jenis_tagihan === 'air';
    const isSewa = currentFormData.jenis_tagihan === 'sewa_harian' || 
                   currentFormData.jenis_tagihan === 'sewa_mingguan' || 
                   currentFormData.jenis_tagihan === 'sewa_kamar' || 
                   currentFormData.jenis_tagihan === 'sewa_tahunan';
    
    if (!currentFormData.id_unit_sewa || !currentFormData.id_pengguna) {
      setFormError('Silakan lengkapi semua field yang wajib diisi');
      return;
    }

    if (isListrikAir) {
      if (!currentFormData.meteran_awal || !currentFormData.meteran_akhir || !currentFormData.harga_per_unit) {
        setFormError('Untuk tagihan listrik/air, meteran awal, meteran akhir, dan harga per unit wajib diisi');
        return;
      }
    } else if (isSewa) {
      if (!jumlahHari || !hargaSewaUnit) {
        setFormError('Untuk tagihan sewa, jumlah hari dan harga sewa wajib diisi');
        return;
      }
      // Sistem akan menggunakan harga_sewa_harian atau default calculation saat perhitungan
      // Tidak perlu auto-fill ke input field
    } else {
      if (!currentFormData.total_tagihan) {
        setFormError('Silakan lengkapi semua field yang wajib diisi');
        return;
      }
    }

    const selectedUnit = kamarList.find(k => k.id_unit_sewa === parseInt(currentFormData.id_unit_sewa));
    const total = calculateTotal(currentFormData);

    const newTagihan = {
      id: Date.now(), // Temporary ID
      jenis_tagihan: currentFormData.jenis_tagihan || 'sewa_kamar',
      id_unit_sewa: parseInt(currentFormData.id_unit_sewa, 10),
      id_pengguna: parseInt(currentFormData.id_pengguna, 10),
      total_tagihan: total,
      tanggal_terbit: currentFormData.tanggal_terbit || new Date().toISOString().split('T')[0],
      tanggal_jatuh_tempo: currentFormData.tanggal_jatuh_tempo || null,
      status_tagihan: currentFormData.status_tagihan || 'belum_dibayar',
      // Display info
      nama_penyewa: selectedUnit?.nama_penyewa || selectedUnit?.nama_pengguna || 'Penyewa',
      nomor_kamar: selectedUnit?.nomor_kamar || selectedUnit?.nama_unit || `Unit ${currentFormData.id_unit_sewa}`,
      // For listrik/air
      meteran_awal: isListrikAir ? parseFloat(currentFormData.meteran_awal) : null,
      meteran_akhir: isListrikAir ? parseFloat(currentFormData.meteran_akhir) : null,
      harga_per_unit: isListrikAir ? parseFloat(currentFormData.harga_per_unit) : null,
      metode_pembayaran_denda: currentFormData.jenis_tagihan === 'denda' ? currentFormData.metode_pembayaran_denda : null,
      // For sewa
      jumlah_hari: isSewa ? parseInt(jumlahHari) : null,
      harga_sewa: isSewa ? hargaSewaUnit : null,
      hari_tambahan: isSewa ? (parseInt(hariTambahan) || null) : null,
      harga_per_hari: isSewa ? (parseFloat(hargaPerHari) || null) : null
    };

    setSelectedTagihan(prev => [...prev, newTagihan]);
    
    // Reset form
    setCurrentFormData({
      jenis_tagihan: '',
      id_unit_sewa: '',
      id_pengguna: '',
      total_tagihan: '',
      tanggal_terbit: new Date().toISOString().split('T')[0],
      tanggal_jatuh_tempo: currentFormData.tanggal_jatuh_tempo, // Keep jatuh tempo
      status_tagihan: 'belum_dibayar',
      meteran_awal: '',
      meteran_akhir: '',
      harga_per_unit: '',
      metode_pembayaran_denda: ''
    });
    setSearchMeteranAwal('');
    setSearchMeteranAkhir('');
    setMeteranData([]);
    setFormError('');
    setHargaPerUnitInput('');
    setJumlahHari('');
    setHariTambahan('');
    setHargaPerHari('');
  };

  const removeTagihanFromList = (id) => {
    setSelectedTagihan(prev => prev.filter(t => t.id !== id));
  };

  const toggleTagihanSelection = (id) => {
    setSelectedTagihan(prev => prev.map(t => 
      t.id === id ? { ...t, selected: !t.selected } : t
    ));
  };

  const selectAllTagihan = () => {
    setSelectedTagihan(prev => prev.map(t => ({ ...t, selected: true })));
  };

  const deselectAllTagihan = () => {
    setSelectedTagihan(prev => prev.map(t => ({ ...t, selected: false })));
  };

  const getTotalSelected = () => {
    return selectedTagihan
      .filter(t => t.selected)
      .reduce((sum, t) => sum + (t.total_tagihan || 0), 0);
  };

  const getSelectedCount = () => {
    return selectedTagihan.filter(t => t.selected).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedTagihan.length === 0) {
      setFormError('Silakan tambahkan minimal satu tagihan terlebih dahulu');
      return;
    }

    const tagihanToSubmit = selectedTagihan.filter(t => t.selected);
    
    if (tagihanToSubmit.length === 0) {
      setFormError('Silakan pilih minimal satu tagihan untuk disubmit');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;
      let successCount = 0;
      let errorCount = 0;
      const errors = [];

      // Generate merged_group_id: jika merge dengan existing, gunakan yang dipilih, jika tidak buat baru
      let mergedGroupId = null;
      if (mergeWithExisting && existingMergedGroupId) {
        mergedGroupId = existingMergedGroupId;
      } else if (tagihanToSubmit.length > 1) {
        // Generate new merged_group_id untuk tagihan yang akan di-merge
        const firstTagihan = tagihanToSubmit[0];
        mergedGroupId = `merge_${firstTagihan.id_pengguna}_${firstTagihan.id_unit_sewa}_${Date.now()}`;
      }

      // Submit each selected tagihan
      for (const tagihan of tagihanToSubmit) {
        try {
          const payload = {
            jenis_tagihan: tagihan.jenis_tagihan,
            id_unit_sewa: tagihan.id_unit_sewa,
            id_pengguna: tagihan.id_pengguna,
            tanggal_terbit: tagihan.tanggal_terbit,
            tanggal_jatuh_tempo: tagihan.tanggal_jatuh_tempo,
            status_tagihan: tagihan.status_tagihan
          };

          // Add merged_group_id if available
          if (mergedGroupId) {
            payload.merged_group_id = mergedGroupId;
          }

          const isListrikAir = tagihan.jenis_tagihan === 'listrik' || tagihan.jenis_tagihan === 'air';
          const isSewa = tagihan.jenis_tagihan === 'sewa_harian' || 
                         tagihan.jenis_tagihan === 'sewa_mingguan' || 
                         tagihan.jenis_tagihan === 'sewa_kamar' || 
                         tagihan.jenis_tagihan === 'sewa_tahunan';
          
          if (isListrikAir) {
            payload.meteran_awal = tagihan.meteran_awal;
            payload.meteran_akhir = tagihan.meteran_akhir;
            payload.harga_per_unit = tagihan.harga_per_unit;
          } else if (isSewa) {
            payload.total_tagihan = tagihan.total_tagihan;
            payload.jumlah_hari = tagihan.jumlah_hari;
            payload.harga_sewa = tagihan.harga_sewa;
            payload.hari_tambahan = tagihan.hari_tambahan;
            payload.harga_per_hari = tagihan.harga_per_hari;
          } else {
            payload.total_tagihan = tagihan.total_tagihan;
          }

          if (tagihan.jenis_tagihan === 'denda' && tagihan.metode_pembayaran_denda) {
            payload.metode_pembayaran_denda = tagihan.metode_pembayaran_denda;
          }

          const response = await fetch(`${API_URL}/otp/tagihan?supabase_user_id=${supabaseUserId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || data.message || 'Gagal menambahkan tagihan');
          }
          successCount++;
        } catch (error) {
          errorCount++;
          errors.push(`${tagihan.nomor_kamar} (${tagihan.jenis_tagihan}): ${error.message}`);
        }
      }

      if (successCount > 0) {
        alert(`Berhasil membuat ${successCount} tagihan${errorCount > 0 ? `, ${errorCount} gagal` : ''}`);
        if (errorCount > 0) {
          console.error('Errors:', errors);
        }
        handleClose();
        if (onSuccess) {
          await onSuccess();
        }
      } else {
        throw new Error('Semua tagihan gagal dibuat: ' + errors.join('; '));
      }
    } catch (error) {
      console.error('Error menambah tagihan:', error);
      setFormError(error.message || 'Gagal menambahkan tagihan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedTagihan([]);
    setCurrentFormData({
      jenis_tagihan: '',
      id_unit_sewa: '',
      id_pengguna: '',
      total_tagihan: '',
      tanggal_terbit: '',
      tanggal_jatuh_tempo: '',
      status_tagihan: 'belum_dibayar',
      meteran_awal: '',
      meteran_akhir: '',
      harga_per_unit: '',
      metode_pembayaran_denda: ''
    });
    setSearchMeteranAwal('');
    setSearchMeteranAkhir('');
    setFormError('');
    onClose();
  };

  if (!show) return null;

  const filteredMeteranAwal = meteranData.filter(m => 
    !searchMeteranAwal || (
      m.judul?.toLowerCase().includes(searchMeteranAwal.toLowerCase()) ||
      m.nilai_meteran?.toString().includes(searchMeteranAwal) ||
      (m.tanggal ? (typeof m.tanggal === 'string' ? m.tanggal : new Date(m.tanggal).toISOString().split('T')[0]) : '').includes(searchMeteranAwal)
    )
  );

  const filteredMeteranAkhir = meteranData.filter(m => 
    !searchMeteranAkhir || (
      m.judul?.toLowerCase().includes(searchMeteranAkhir.toLowerCase()) ||
      m.nilai_meteran?.toString().includes(searchMeteranAkhir) ||
      (m.tanggal ? (typeof m.tanggal === 'string' ? m.tanggal : new Date(m.tanggal).toISOString().split('T')[0]) : '').includes(searchMeteranAkhir)
    )
  );

  const calculatedTotal = calculateTotal(currentFormData);

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
            <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <DollarSign size={20} className="text-green-600" />
              Buat Tagihan (Multi-Select)
            </h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-6">
            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{formError}</p>
              </div>
            )}

            {/* Form untuk menambah tagihan */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-800 mb-4">Tambah Tagihan Baru</h4>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Penyewa *</label>
                    <select
                      value={currentFormData.id_unit_sewa}
                      onChange={handleUnitChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Pilih Penyewa</option>
                      {kamarList
                        .filter(k => k.id_pengguna && (k.status_sewa === 'aktif' || !k.status_sewa))
                        .map(k => {
                          const namaPenyewa = k.nama_penyewa || k.nama_pengguna || 'Penyewa';
                          const namaKamar = k.nama_unit || k.nomor_kamar ? `Kamar ${k.nomor_kamar}` : `Unit ${k.id_unit_sewa}`;
                          return (
                            <option key={k.id_unit_sewa} value={k.id_unit_sewa}>
                              {namaPenyewa} - {namaKamar}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Tagihan *</label>
                    <select
                      value={currentFormData.jenis_tagihan}
                      onChange={handleJenisChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Pilih Jenis Tagihan</option>
                      <option value="sewa_harian">Sewa Harian</option>
                      <option value="sewa_mingguan">Sewa Mingguan</option>
                      <option value="sewa_kamar">Sewa Bulanan</option>
                      <option value="sewa_tahunan">Sewa Tahunan</option>
                      <option value="listrik">Listrik</option>
                      <option value="air">Air</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="denda">Denda</option>
                    </select>
                  </div>
                </div>

                {currentFormData.jenis_tagihan === 'denda' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Metode Pembayaran Denda *</label>
                    <select
                      value={currentFormData.metode_pembayaran_denda}
                      onChange={(e) => {
                        const newMetode = e.target.value;
                        handleFormChange('metode_pembayaran_denda', newMetode);
                        handleFormChange('status_tagihan', newMetode === 'deposit' ? 'sudah_dibayar' : 'belum_dibayar');
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Pilih Metode Pembayaran</option>
                      <option value="deposit">Deposit</option>
                      <option value="ganti_rugi">Ganti Rugi</option>
                    </select>
                  </div>
                )}

                {(currentFormData.jenis_tagihan === 'listrik' || currentFormData.jenis_tagihan === 'air') ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Meteran Awal *</label>
                        <select
                          value={currentFormData.meteran_awal}
                          onChange={(e) => {
                            const nilaiMeteran = e.target.value;
                            handleFormChange('meteran_awal', nilaiMeteran);
                            const selected = meteranData.find(m => m.nilai_meteran?.toString() === nilaiMeteran);
                            if (selected) {
                              setSearchMeteranAwal(`${selected.judul || 'Meteran'} - ${selected.nilai_meteran} (${selected.tanggal ? new Date(selected.tanggal).toLocaleDateString('id-ID') : ''})`);
                            }
                            // Auto-calculate if all fields are filled
                            if (nilaiMeteran && currentFormData.meteran_akhir && currentFormData.harga_per_unit) {
                              const calculated = calculateTotal({
                                ...currentFormData,
                                meteran_awal: nilaiMeteran
                              });
                            }
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          required
                        >
                          <option value="">Pilih Meteran Awal</option>
                          {meteranData.length === 0 ? (
                            <option value="" disabled>Belum ada data meteran {currentFormData.jenis_tagihan}</option>
                          ) : (
                            meteranData.map((m, idx) => {
                              // Pastikan kita menggunakan nilai_meteran, bukan ID
                              const nilaiMeteran = m.nilai_meteran?.toString() || '';
                              const tanggalStr = m.tanggal ? (typeof m.tanggal === 'string' ? m.tanggal : new Date(m.tanggal).toISOString().split('T')[0]) : '';
                              const tanggalDisplay = tanggalStr ? new Date(tanggalStr).toLocaleDateString('id-ID') : 'Tanpa tanggal';
                              return (
                                <option key={idx} value={nilaiMeteran}>
                                  {m.judul || 'Meteran'} - {nilaiMeteran} ({tanggalDisplay})
                                </option>
                              );
                            })
                          )}
                        </select>
                        {meteranData.length === 0 && currentFormData.id_unit_sewa && (
                          <p className="text-xs text-gray-500 mt-1">
                            Belum ada data meteran {currentFormData.jenis_tagihan} untuk unit ini. Silakan tambahkan data meteran terlebih dahulu.
                          </p>
                        )}
                      </div>
                      <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Meteran Akhir *</label>
                        <select
                          value={currentFormData.meteran_akhir}
                          onChange={(e) => {
                            const nilaiMeteran = e.target.value;
                            handleFormChange('meteran_akhir', nilaiMeteran);
                            const selected = meteranData.find(m => m.nilai_meteran?.toString() === nilaiMeteran);
                            if (selected) {
                              setSearchMeteranAkhir(`${selected.judul || 'Meteran'} - ${selected.nilai_meteran} (${selected.tanggal ? new Date(selected.tanggal).toLocaleDateString('id-ID') : ''})`);
                            }
                            // Auto-calculate if all fields are filled
                            if (nilaiMeteran && currentFormData.meteran_awal && currentFormData.harga_per_unit) {
                              const calculated = calculateTotal({
                                ...currentFormData,
                                meteran_akhir: nilaiMeteran
                              });
                            }
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          required
                        >
                          <option value="">Pilih Meteran Akhir</option>
                          {meteranData.length === 0 ? (
                            <option value="" disabled>Belum ada data meteran {currentFormData.jenis_tagihan}</option>
                          ) : (
                            meteranData.map((m, idx) => {
                              // Pastikan kita menggunakan nilai_meteran, bukan ID
                              const nilaiMeteran = m.nilai_meteran?.toString() || '';
                              const tanggalStr = m.tanggal ? (typeof m.tanggal === 'string' ? m.tanggal : new Date(m.tanggal).toISOString().split('T')[0]) : '';
                              const tanggalDisplay = tanggalStr ? new Date(tanggalStr).toLocaleDateString('id-ID') : 'Tanpa tanggal';
                              return (
                                <option key={idx} value={nilaiMeteran}>
                                  {m.judul || 'Meteran'} - {nilaiMeteran} ({tanggalDisplay})
                                </option>
                              );
                            })
                          )}
                        </select>
                        {meteranData.length === 0 && currentFormData.id_unit_sewa && (
                          <p className="text-xs text-gray-500 mt-1">
                            Belum ada data meteran {currentFormData.jenis_tagihan} untuk unit ini. Silakan tambahkan data meteran terlebih dahulu.
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Harga Per Unit (Rp) *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={hargaPerUnitInput !== '' ? hargaPerUnitInput : (currentFormData.harga_per_unit || '')}
                        onChange={(e) => {
                          const rawValue = e.target.value;
                          // Hapus semua karakter non-digit
                          const cleaned = rawValue.replace(/[^\d]/g, '');
                          // Update input state untuk tampilan (tanpa format)
                          setHargaPerUnitInput(cleaned);
                          // Update form data dengan nilai yang sudah dibersihkan
                          handleFormChange('harga_per_unit', cleaned);
                          // Auto-calculate if all fields are filled
                          if (cleaned && currentFormData.meteran_awal && currentFormData.meteran_akhir) {
                            const calculated = calculateTotal({
                              ...currentFormData,
                              harga_per_unit: cleaned
                            });
                          }
                        }}
                        onFocus={(e) => {
                          // Saat focus, tampilkan nilai tanpa format untuk memudahkan editing
                          if (currentFormData.harga_per_unit) {
                            setHargaPerUnitInput(currentFormData.harga_per_unit);
                          } else {
                            setHargaPerUnitInput('');
                          }
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Contoh: 1000 atau 1000000 (tidak ada batasan maksimal)"
                        required
                      />
                      {currentFormData.harga_per_unit && (
                        <p className="text-xs text-gray-500 mt-1">
                          Nilai: {formatCurrency(currentFormData.harga_per_unit)} (tidak ada batasan maksimal)
                        </p>
                      )}
                      {!currentFormData.harga_per_unit && (
                        <p className="text-xs text-gray-500 mt-1">Tidak ada batasan maksimal harga per unit. Input angka tanpa titik atau koma.</p>
                      )}
                    </div>
                    {/* Tampilan Perhitungan Detail */}
                    {currentFormData.meteran_awal && currentFormData.meteran_akhir && currentFormData.harga_per_unit && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                        <h5 className="font-semibold text-gray-800 mb-3">Detail Perhitungan {currentFormData.jenis_tagihan === 'air' ? 'Air' : 'Listrik'}:</h5>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-gray-600">Meteran Awal:</span>
                            <p className="font-semibold text-gray-800">{currentFormData.meteran_awal}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">Meteran Akhir:</span>
                            <p className="font-semibold text-gray-800">{currentFormData.meteran_akhir}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">Pemakaian:</span>
                            <p className="font-semibold text-gray-800">
                              {(parseFloat(currentFormData.meteran_akhir) || 0) - (parseFloat(currentFormData.meteran_awal) || 0)} {currentFormData.jenis_tagihan === 'air' ? 'm³' : 'kWh'}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-600">Harga Per Unit:</span>
                            <p className="font-semibold text-gray-800">
                              Rp {formatCurrency(currentFormData.harga_per_unit.toString())}
                            </p>
                          </div>
                        </div>
                        <div className="pt-3 border-t border-blue-300">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-700 font-medium">Total Tagihan:</span>
                            <span className="text-lg font-bold text-blue-700">
                              Rp {formatCurrency(calculatedTotal.toString())}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            = {((parseFloat(currentFormData.meteran_akhir) || 0) - (parseFloat(currentFormData.meteran_awal) || 0))} × Rp {formatCurrency(currentFormData.harga_per_unit.toString())}
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {(currentFormData.jenis_tagihan === 'sewa_harian' || 
                      currentFormData.jenis_tagihan === 'sewa_mingguan' || 
                      currentFormData.jenis_tagihan === 'sewa_kamar' || 
                      currentFormData.jenis_tagihan === 'sewa_tahunan') ? (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Hari *</label>
                          <input
                            type="number"
                            min="1"
                            value={jumlahHari}
                            onChange={(e) => {
                              const hari = e.target.value;
                              setJumlahHari(hari);
                            }}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Masukkan jumlah hari"
                            required
                          />
                        </div>
                        
                        {hargaSewaUnit && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                            <h5 className="font-semibold text-gray-800 mb-3">Harga Sewa dari Unit:</h5>
                            <p className="text-lg font-bold text-blue-700">
                              Rp {formatCurrency(hargaSewaUnit.toString())}
                            </p>
                            <p className="text-xs text-gray-500">
                              Harga sewa ini diambil dari harga sewa saat menambahkan penyewa ke kamar
                            </p>
                          </div>
                        )}
                        
                        {jumlahHari && hargaSewaUnit && (
                          <>
                            {(() => {
                              const days = parseInt(jumlahHari) || 0;
                              const jenisTagihan = currentFormData.jenis_tagihan;
                              const result = calculateSewaTotal(jumlahHari, hargaSewaUnit, jenisTagihan, hariTambahan, hargaPerHari, hargaSewaHarian);
                              const breakdown = result.breakdown;
                              
                              if (!breakdown) return null;
                              
                              return (
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-2">
                                  <h5 className="font-semibold text-gray-800 mb-3">Detail Perhitungan Sewa:</h5>
                                  <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                      <span className="text-gray-600">Jenis Tagihan:</span>
                                      <p className="font-semibold text-gray-800 capitalize">
                                        {jenisTagihan.replace(/_/g, ' ')}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-gray-600">Jumlah Hari:</span>
                                      <p className="font-semibold text-gray-800">{days} hari</p>
                                    </div>
                                    <div>
                                      <span className="text-gray-600">Jumlah {breakdown.periode === 'minggu' ? 'Minggu' : breakdown.periode === 'bulan' ? 'Bulan' : breakdown.periode === 'tahun' ? 'Tahun' : 'Hari'}:</span>
                                      <p className="font-semibold text-gray-800">{breakdown.jumlahPeriode} {breakdown.periode}</p>
                                    </div>
                                    <div>
                                      <span className="text-gray-600">Harga per {breakdown.periode === 'minggu' ? 'Minggu' : breakdown.periode === 'bulan' ? 'Bulan' : breakdown.periode === 'tahun' ? 'Tahun' : 'Hari'}:</span>
                                      <p className="font-semibold text-gray-800">
                                        Rp {formatCurrency(breakdown.hargaPeriode.toString())}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-gray-600">Subtotal:</span>
                                      <p className="font-semibold text-gray-800">
                                        Rp {formatCurrency(breakdown.subtotal.toString())}
                                      </p>
                                    </div>
                                    {breakdown.hariTambahan > 0 && (
                                      <>
                                        <div>
                                          <span className="text-gray-600">Hari Tambahan:</span>
                                          <p className="font-semibold text-gray-800">{breakdown.hariTambahan} hari</p>
                                        </div>
                                        <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-1">Harga per Hari (Rp)</label>
                                          {!hargaPerHari && hargaSewaHarian && (
                                            <div className="mb-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                                              <p className="font-medium">ℹ️ Informasi:</p>
                                              <p>Sistem akan menggunakan harga sewa harian dari daftar kamar: <span className="font-semibold">Rp {formatCurrency(hargaSewaHarian.toString())}</span></p>
                                              <p className="mt-1 text-blue-600">Anda dapat mengisi manual jika ingin menggunakan harga berbeda.</p>
                                            </div>
                                          )}
                                          {!hargaPerHari && !hargaSewaHarian && (
                                            <div className="mb-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                                              <p className="font-medium">⚠️ Perhatian:</p>
                                              <p>Sistem akan menggunakan harga default: <span className="font-semibold">Rp {formatCurrency(breakdown.hargaPerHari.toString())}</span></p>
                                              <p className="mt-1 text-yellow-600">Disarankan untuk mengisi harga per hari manual atau pastikan kamar memiliki harga sewa harian.</p>
                                            </div>
                                          )}
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            value={hargaPerHari}
                                            onChange={(e) => {
                                              const cleaned = e.target.value.replace(/[^\d]/g, '');
                                              setHargaPerHari(cleaned);
                                            }}
                                            className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-sm"
                                            placeholder={breakdown.hargaPerHari ? formatCurrency(breakdown.hargaPerHari.toString()) : 'Kosongkan untuk menggunakan harga otomatis'}
                                          />
                                          {hargaPerHari && (
                                            <p className="text-xs text-gray-500 mt-1">
                                              Harga yang akan digunakan: <span className="font-semibold">Rp {formatCurrency(hargaPerHari)}</span>
                                            </p>
                                          )}
                                        </div>
                                        <div>
                                          <span className="text-gray-600">Total Hari Tambahan:</span>
                                          <p className="font-semibold text-gray-800">
                                            Rp {formatCurrency((breakdown.hariTambahan * (parseFloat(hargaPerHari) || breakdown.hargaPerHari)).toString())}
                                          </p>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                  <div className="pt-3 border-t border-green-300">
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-700 font-medium">Harga Sewa:</span>
                                      <span className="text-lg font-bold text-green-700">
                                        Rp {formatCurrency(result.total.toString())}
                                      </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                      = Rp {formatCurrency(breakdown.subtotal.toString())}
                                      {breakdown.hariTambahan > 0 && (
                                        <> + ({breakdown.hariTambahan} hari × Rp {formatCurrency((parseFloat(hargaPerHari) || breakdown.hargaPerHari).toString())})</>
                                      )}
                                    </p>
                                  </div>
                                </div>
                              );
                            })()}
                          </>
                        )}
                      </>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Total Tagihan (Rp) *</label>
                        <input
                          type="text"
                          value={formatCurrency(currentFormData.total_tagihan)}
                          onChange={(e) => {
                            const parsed = parseCurrency(e.target.value);
                            handleFormChange('total_tagihan', parsed);
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Contoh: 1.500.000"
                          required
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Terbit</label>
                    <input
                      type="date"
                      value={currentFormData.tanggal_terbit || new Date().toISOString().split('T')[0]}
                      onChange={(e) => handleFormChange('tanggal_terbit', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Jatuh Tempo</label>
                    <input
                      type="date"
                      value={currentFormData.tanggal_jatuh_tempo}
                      onChange={(e) => handleFormChange('tanggal_jatuh_tempo', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addTagihanToList}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  Tambah ke Daftar
                </button>
              </div>
            </div>

            {/* Daftar Tagihan yang Dipilih */}
            {selectedTagihan.length > 0 && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-semibold text-gray-800">
                    Daftar Tagihan ({selectedTagihan.length})
                  </h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={selectAllTagihan}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={deselectAllTagihan}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      Batal Pilih
                    </button>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase w-12"></th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Penyewa</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jenis</th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedTagihan.map((tagihan, index) => (
                          <tr key={tagihan.id} className={tagihan.selected ? 'bg-blue-50' : 'hover:bg-gray-50'}>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleTagihanSelection(tagihan.id)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                {tagihan.selected ? (
                                  <CheckSquare size={20} className="text-blue-600" />
                                ) : (
                                  <Square size={20} className="text-gray-400" />
                                )}
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <div>
                                <div className="font-medium text-gray-900">{tagihan.nama_penyewa}</div>
                                <div className="text-sm text-gray-500">{tagihan.nomor_kamar}</div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm text-gray-700 capitalize">
                                {tagihan.jenis_tagihan.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="font-semibold text-gray-900">
                                Rp {formatCurrency(tagihan.total_tagihan.toString())}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex gap-2 justify-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDetailTagihanIndex(index);
                                    setShowDetailModal(true);
                                  }}
                                  className="px-2 py-1 text-blue-600 hover:text-blue-700"
                                  title="Lihat Detail"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeTagihanFromList(tagihan.id)}
                                  className="px-2 py-1 text-red-600 hover:text-red-700"
                                  title="Hapus"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gray-50">
                        <tr>
                          <td colSpan="3" className="px-4 py-3 text-right font-semibold text-gray-700">
                            Total Semua Tagihan ({selectedTagihan.length}):
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-lg font-bold text-blue-600">
                              Rp {formatCurrency(selectedTagihan.reduce((sum, t) => sum + (t.total_tagihan || 0), 0).toString())}
                            </span>
                          </td>
                          <td></td>
                        </tr>
                        <tr>
                          <td colSpan="3" className="px-4 py-3 text-right font-semibold text-gray-700">
                            Total Tagihan Terpilih ({getSelectedCount()}):
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-lg font-bold text-green-600">
                              Rp {formatCurrency(getTotalSelected().toString())}
                            </span>
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Merge Options - hanya tampil jika ada tagihan terpilih lebih dari 1 */}
            {getSelectedCount() > 1 && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-gray-800 mb-3">Opsi Penggabungan Tagihan</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mergeOption"
                      checked={!mergeWithExisting}
                      onChange={() => {
                        setMergeWithExisting(false);
                        setExistingMergedGroupId('');
                      }}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">
                      Buat grup merge baru (tagihan akan digabung menjadi satu di tampilan penyewa)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mergeOption"
                      checked={mergeWithExisting}
                      onChange={() => setMergeWithExisting(true)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">
                      Gabungkan dengan grup tagihan yang sudah ada
                    </span>
                  </label>
                  
                  {mergeWithExisting && (
                    <div className="ml-6 mt-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Pilih Grup Tagihan yang Sudah Ada:
                      </label>
                      <select
                        value={existingMergedGroupId}
                        onChange={(e) => setExistingMergedGroupId(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Pilih grup tagihan...</option>
                        {availableMergeGroups.map(group => (
                          <option key={group.merged_group_id} value={group.merged_group_id}>
                            {group.label} ({group.count} tagihan)
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-gray-500 mt-1">
                        Tagihan yang dipilih akan digabung dengan grup ini di tampilan penyewa
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || selectedTagihan.length === 0 || getSelectedCount() === 0 || (mergeWithExisting && !existingMergedGroupId)}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Menyimpan...' : `Buat ${getSelectedCount()} Tagihan`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Detail Tagihan */}
      {showDetailModal && detailTagihanIndex !== null && selectedTagihan[detailTagihanIndex] && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <Eye size={20} className="text-blue-600" />
                Detail Tagihan
              </h3>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setDetailTagihanIndex(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {(() => {
                const tagihan = selectedTagihan[detailTagihanIndex];
                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Penyewa</p>
                        <p className="font-semibold text-gray-800">{tagihan.nama_penyewa}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Kamar</p>
                        <p className="font-semibold text-gray-800">{tagihan.nomor_kamar}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Jenis Tagihan</p>
                        <p className="font-semibold text-gray-800 capitalize">
                          {tagihan.jenis_tagihan.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Status</p>
                        <p className="font-semibold text-gray-800 capitalize">
                          {tagihan.status_tagihan.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Tanggal Terbit</p>
                        <p className="font-semibold text-gray-800">
                          {new Date(tagihan.tanggal_terbit).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Jatuh Tempo</p>
                        <p className="font-semibold text-gray-800">
                          {tagihan.tanggal_jatuh_tempo ? new Date(tagihan.tanggal_jatuh_tempo).toLocaleDateString('id-ID') : '-'}
                        </p>
                      </div>
                      {(tagihan.jenis_tagihan === 'listrik' || tagihan.jenis_tagihan === 'air') && (
                        <>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Meteran Awal</p>
                            <p className="font-semibold text-gray-800">{tagihan.meteran_awal}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Meteran Akhir</p>
                            <p className="font-semibold text-gray-800">{tagihan.meteran_akhir}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Pemakaian</p>
                            <p className="font-semibold text-gray-800">
                              {(tagihan.meteran_akhir || 0) - (tagihan.meteran_awal || 0)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Harga Per Unit</p>
                            <p className="font-semibold text-gray-800">
                              Rp {formatCurrency(tagihan.harga_per_unit?.toString() || '0')}
                            </p>
                          </div>
                        </>
                      )}
                      {(tagihan.jenis_tagihan === 'sewa_harian' || 
                        tagihan.jenis_tagihan === 'sewa_mingguan' || 
                        tagihan.jenis_tagihan === 'sewa_kamar' || 
                        tagihan.jenis_tagihan === 'sewa_tahunan') && tagihan.jumlah_hari && (
                        <>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Jumlah Hari</p>
                            <p className="font-semibold text-gray-800">{tagihan.jumlah_hari} hari</p>
                          </div>
                          {tagihan.hari_tambahan > 0 && (
                            <>
                              <div>
                                <p className="text-sm text-gray-500 mb-1">Hari Tambahan</p>
                                <p className="font-semibold text-gray-800">{tagihan.hari_tambahan} hari</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-500 mb-1">Harga per Hari</p>
                                <p className="font-semibold text-gray-800">
                                  Rp {formatCurrency((tagihan.harga_per_hari || 0).toString())}
                                </p>
                              </div>
                            </>
                          )}
                        </>
                      )}
                      <div className="col-span-2">
                        <p className="text-sm text-gray-500 mb-1">
                          {(tagihan.jenis_tagihan === 'sewa_harian' || 
                            tagihan.jenis_tagihan === 'sewa_mingguan' || 
                            tagihan.jenis_tagihan === 'sewa_kamar' || 
                            tagihan.jenis_tagihan === 'sewa_tahunan') ? 'Harga Sewa' : 'Total Tagihan'}
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          Rp {formatCurrency(tagihan.total_tagihan.toString())}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setDetailTagihanIndex(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ModalTagihan;