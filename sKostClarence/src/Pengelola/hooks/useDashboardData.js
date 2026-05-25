import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseConfig';
import { getSupabaseSession, getUserData } from '../../utils/authUtils';

const API_URL = 'https://clarenceapi.smartkos.com/api';

export const useDashboardData = () => {
  const [laporanTagihan, setLaporanTagihan] = useState([]);
  const [pelanggaran, setPelanggaran] = useState([]);
  const [penyewa, setPenyewa] = useState([]);
  const [penyewaTerdaftar, setPenyewaTerdaftar] = useState([]);
  const [pekerjaKos, setPekerjaKos] = useState([]);
  const [pengelolaKos, setPengelolaKos] = useState([]);
  const [kamarList, setKamarList] = useState([]);
  const [stokBarang, setStokBarang] = useState([]);
  const [jadwalPekerja, setJadwalPekerja] = useState([]);
  const [pengaduanList, setPengaduanList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState(null);
  const [myKosList, setMyKosList] = useState([]);
  const [selectedKos, setSelectedKos] = useState(null);
  const [showKosSelection, setShowKosSelection] = useState(true);
  const [allPenyewaDatabase, setAllPenyewaDatabase] = useState([]);
  const [allPekerjaDatabase, setAllPekerjaDatabase] = useState([]);
  const [allPengelolaDatabase, setAllPengelolaDatabase] = useState([]);
  const [informasiKos, setInformasiKos] = useState(null);
  const [dokumentasiList, setDokumentasiList] = useState([]);
  const [laporanKeuanganPenyewa, setLaporanKeuanganPenyewa] = useState([]);
  const [filterBulanLaporan, setFilterBulanLaporan] = useState('');
  const [filterTahunLaporan, setFilterTahunLaporan] = useState(new Date().getFullYear().toString());
  const [activeTab, setActiveTab] = useState('overview');
  const [paketList, setPaketList] = useState([]);

  const getLocalRegisteredTenants = (idKos) => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(`registeredTenants:${idKos}`);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.error('Error reading local registered tenants:', err);
      return [];
    }
  };

  const saveLocalRegisteredTenants = (idKos, tenants) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`registeredTenants:${idKos}`, JSON.stringify(tenants));
    } catch (err) {
      console.error('Error saving local registered tenants:', err);
    }
  };

  const removeLocalRegisteredTenant = (idKos, idPengguna) => {
    const existing = getLocalRegisteredTenants(idKos);
    const updated = existing.filter(t => String(t.id_pengguna) !== String(idPengguna));
    saveLocalRegisteredTenants(idKos, updated);
  };

  const addLocalRegisteredTenant = (idKos, tenant) => {
    const existing = getLocalRegisteredTenants(idKos);
    const normalized = {
      ...tenant,
      id_pengguna: String(tenant.id_pengguna),
      status_penempatan: tenant.status_penempatan || 'menunggu_kamar'
    };
    const updated = [
      ...existing.filter(t => String(t.id_pengguna) !== String(normalized.id_pengguna)),
      normalized
    ];
    saveLocalRegisteredTenants(idKos, updated);
  };

  const fetchUserData = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        setLoading(false);
        setError('Session tidak ditemukan. Silakan login kembali.');
        window.location.href = '/login';
        return;
      }

      const user = await getUserData();
      if (!user || !user.id_pengguna) {
        setLoading(false);
        setError('Gagal memuat data pengguna. Pastikan Anda sudah login.');
        window.location.href = '/login';
        return;
      }

      setUserData(user);
      await fetchMyKosList(session.user.id);
    } catch (err) {
      console.error('Error fetching user data:', err);
      setLoading(false);
      setError('Gagal memuat data. Pastikan backend sudah berjalan.');
    }
  };

  const fetchMyKosList = async (supabaseUserId) => {
    try {
      const response = await fetch(`${API_URL}/otp/tenaga-kos/my-status?supabase_user_id=${supabaseUserId}`);
      if (response.ok) {
        const tenagaKosList = await response.json();
        if (!Array.isArray(tenagaKosList)) {
          setError('Format data tidak valid dari server.');
          setLoading(false);
          return;
        }

        const myKosList = tenagaKosList.map((item) => ({
          id_pendaftaran: item.id_pendaftaran,
          nama_kos: item.nama_kos,
          alamat_lengkap: item.alamat_lengkap,
          kota: item.kota,
          provinsi: item.provinsi,
          status_verifikasi: item.status_verifikasi || 'approved'
        }));

        setMyKosList(myKosList);

        if (myKosList.length === 1) {
          setSelectedKos(myKosList[0]);
          setShowKosSelection(false);
          await fetchAllData(myKosList[0].id_pendaftaran);
        } else if (myKosList.length === 0) {
          setLoading(false);
        } else {
          setLoading(false);
        }
      } else {
        if (response.status === 401 || response.status === 403) {
          setError('Akses ditolak. Pastikan Anda sudah login dan memiliki akses sebagai pengelola.');
        } else {
          setError('Gagal memuat daftar kos. Pastikan backend sudah berjalan.');
        }
        setLoading(false);
      }
    } catch (err) {
      console.error('Error fetching kos list:', err);
      setLoading(false);
    }
  };

  const fetchInformasiKos = async (idPendaftaran) => {
    try {
      const session = await getSupabaseSession();
      if (!session) return;

      const response = await fetch(`${API_URL}/pendaftaran-kos/${idPendaftaran}`);
      if (response.ok) {
        const data = await response.json();
        setInformasiKos(data);
        await fetchDokumentasiKos(idPendaftaran);
      }
    } catch (error) {
      console.error('Error fetching informasi kos:', error);
    }
  };

  const fetchDokumentasiKos = async (idPendaftaran) => {
    try {
      const session = await getSupabaseSession();
      if (!session) return;

      const response = await fetch(`${API_URL}/otp/dokumentasi-kos/kos/${idPendaftaran}`);
      if (response.ok) {
        const data = await response.json();
        setDokumentasiList(Array.isArray(data) ? data : []);
      } else {
        setDokumentasiList([]);
      }
    } catch (error) {
      console.error('Error fetching dokumentasi:', error);
      setDokumentasiList([]);
    }
  };

  const fetchLaporanKeuanganPenyewa = async (idPendaftaran) => {
    try {
      const session = await getSupabaseSession();
      if (!session) return;

      let url = `${API_URL}/otp/laporan-keuangan-penyewa/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`;
      if (filterBulanLaporan) url += `&bulan=${filterBulanLaporan}`;
      if (filterTahunLaporan) url += `&tahun=${filterTahunLaporan}`;

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setLaporanKeuanganPenyewa(Array.isArray(data) ? data : []);
      } else {
        setLaporanKeuanganPenyewa([]);
      }
    } catch (error) {
      console.error('Error fetching laporan keuangan penyewa:', error);
      setLaporanKeuanganPenyewa([]);
    }
  };

  const fetchAllData = async (idPendaftaran) => {
    try {
      setLoading(true);
      const session = await getSupabaseSession();
      if (!session) {
        setLoading(false);
        setError('Session tidak ditemukan. Silakan login kembali.');
        return;
      }
      const supabaseUserId = session.user.id;

      // Variabel lokal untuk menyimpan data penyewa master
      let penyewaMaster = [];

      // Fetch semua users dari database (multi entitas - semua role bisa jadi penyewa)
      // Menggunakan /users endpoint untuk mendapatkan semua user tanpa filter role
      try {
        const allUsersResponse = await fetch(`${API_URL}/users`);
        if (allUsersResponse.ok) {
          const allUsersData = await allUsersResponse.json();
          // Endpoint mengembalikan { message: "...", users: [...] }
          const allUsers = Array.isArray(allUsersData) 
            ? allUsersData 
            : (allUsersData.users || allUsersData.data || []);
          
          // Set variabel lokal dan state
          penyewaMaster = allUsers; // Simpan di variabel lokal untuk digunakan nanti
          
          // Set semua database dengan data yang sama (multi entitas)
          // Semua user bisa menjadi penyewa, pengelola, atau pekerja
          setAllPenyewaDatabase(allUsers); // Semua user bisa jadi penyewa
          setAllPekerjaDatabase(allUsers); // Semua user bisa jadi pekerja
          setAllPengelolaDatabase(allUsers); // Semua user bisa jadi pengelola
        } else {
          penyewaMaster = [];
          setAllPenyewaDatabase([]);
          setAllPekerjaDatabase([]);
          setAllPengelolaDatabase([]);
        }
      } catch (err) {
        console.error('Error fetching all users:', err);
        penyewaMaster = [];
        setAllPenyewaDatabase([]);
        setAllPekerjaDatabase([]);
        setAllPengelolaDatabase([]);
      }

      let tagihanData = [];
      try {
        const tagihanResponse = await fetch(`${API_URL}/otp/tagihan/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (tagihanResponse.ok) {
          const data = await tagihanResponse.json();
          tagihanData = Array.isArray(data) ? data : [];
        }
      } catch (err) {
        console.error('Error fetching tagihan:', err);
      }

      let pelanggaranData = [];
      try {
        const pelanggaranResponse = await fetch(`${API_URL}/otp/pelanggaran/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (pelanggaranResponse.ok) {
          const data = await pelanggaranResponse.json();
          pelanggaranData = Array.isArray(data) ? data : [];
        }
      } catch (err) {
        console.error('Error fetching pelanggaran:', err);
      }

      let unitSewaData = [];
      try {
        // Tambahkan cache-busting untuk memastikan data terbaru
        const unitResponse = await fetch(`${API_URL}/unit-sewa/kos/${idPendaftaran}?t=${Date.now()}`);
        if (unitResponse.ok) {
          unitSewaData = await unitResponse.json();
          setKamarList(unitSewaData);

          const penyewaIds = new Set(
            unitSewaData
              .filter(unit => unit.id_pengguna)
              .map(unit => String(unit.id_pengguna))
          );

          // Gunakan penyewaMaster yang sudah didefinisikan di awal fungsi
          // Pastikan penyewaMaster selalu array (bukan undefined)
          const penyewaSource = Array.isArray(penyewaMaster) ? penyewaMaster : [];
          const penyewaFiltered = penyewaSource
            .filter(p => p && penyewaIds.has(String(p.id_pengguna)))
            .map(p => ({
              ...p,
              id_pengguna: String(p.id_pengguna),
              status_penempatan: 'aktif'
            }));

          const fallbackPenyewa = unitSewaData
            .filter(unit => unit.id_pengguna)
            .map(unit => ({
              id_pengguna: String(unit.id_pengguna),
              nama_pengguna: unit.nama_penyewa || 'Penyewa',
              email: unit.email_penyewa || '-',
              nomor_telepon: unit.telepon_penyewa || '-',
              foto_profile: unit.foto_profile || null,
              status_penempatan: 'aktif'
            }));

          let localRegistered = getLocalRegisteredTenants(idPendaftaran);
          
          const activeIds = new Set(penyewaFiltered.map(p => String(p.id_pengguna)));
          if (activeIds.size > 0) {
            const filteredLocal = localRegistered.filter(t => !activeIds.has(String(t.id_pengguna)));
            if (filteredLocal.length !== localRegistered.length) {
              saveLocalRegisteredTenants(idPendaftaran, filteredLocal);
            }
            localRegistered = filteredLocal;
          }

          const uniqueMap = new Map();
          // Gabungkan penyewa yang aktif dengan penyewa yang menunggu kamar
          const allPenyewa = [...(penyewaFiltered.length > 0 ? penyewaFiltered : fallbackPenyewa), ...localRegistered];
          
          allPenyewa.forEach(p => {
            if (!p || !p.id_pengguna) return; // Skip invalid entries
            const key = String(p.id_pengguna);
            if (!uniqueMap.has(key)) {
              uniqueMap.set(key, {
                ...p,
                id_pengguna: key
              });
            }
          });

          const penyewaList = Array.from(uniqueMap.values());
          setPenyewa(penyewaList);
          setPenyewaTerdaftar(penyewaList);
        }
      } catch (err) {
        console.error('Error fetching penyewa:', err);
      }

      try {
        const tenagaResponse = await fetch(`${API_URL}/otp/tenaga-kos/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (tenagaResponse.ok) {
          const tenagaData = await tenagaResponse.json();
          const pekerjaData = tenagaData.filter(t => t.peran === 'pekerja');
          const pengelolaData = tenagaData.filter(t => t.peran === 'pengelola');
          setPekerjaKos(pekerjaData);
          setPengelolaKos(pengelolaData);
        } else {
          setPekerjaKos([]);
          setPengelolaKos([]);
        }
      } catch (err) {
        console.error('Error fetching tenaga kos:', err);
        setPekerjaKos([]);
        setPengelolaKos([]);
      }

      try {
        const stokResponse = await fetch(`${API_URL}/otp/stok-barang/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (stokResponse.ok) {
          const stokData = await stokResponse.json();
          setStokBarang(Array.isArray(stokData) ? stokData : []);
        } else {
          setStokBarang([]);
        }
      } catch (err) {
        console.error('Error fetching stok barang:', err);
        setStokBarang([]);
      }

      try {
        const jadwalResponse = await fetch(`${API_URL}/otp/jadwal-pekerja/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (jadwalResponse.ok) {
          const jadwalData = await jadwalResponse.json();
          setJadwalPekerja(Array.isArray(jadwalData) ? jadwalData : []);
        } else {
          setJadwalPekerja([]);
        }
      } catch (err) {
        console.error('Error fetching jadwal pekerja:', err);
        setJadwalPekerja([]);
      }

      // Fetch Paket
      try {
        const paketResponse = await fetch(`${API_URL}/otp/paket/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (paketResponse.ok) {
          const paketData = await paketResponse.json();
          const paketArray = Array.isArray(paketData) ? paketData : [];
          console.log('Fetched paket data:', {
            count: paketArray.length,
            sample: paketArray[0],
            allData: paketArray
          });
          setPaketList(paketArray);
        } else {
          console.error('Failed to fetch paket:', paketResponse.status, paketResponse.statusText);
          setPaketList([]);
        }
      } catch (err) {
        console.error('Error fetching paket:', err);
        setPaketList([]);
      }

      try {
        const pengaduanResponse = await fetch(`${API_URL}/otp/pengaduan/kos/${idPendaftaran}?supabase_user_id=${supabaseUserId}`);
        if (pengaduanResponse.ok) {
          const pengaduanData = await pengaduanResponse.json();
          setPengaduanList(Array.isArray(pengaduanData) ? pengaduanData : []);
        } else {
          setPengaduanList([]);
        }
      } catch (err) {
        console.error('Error fetching pengaduan:', err);
        setPengaduanList([]);
      }

      const formattedTagihan = tagihanData.map(item => ({
        id: item.id_tagihan,
        pengajuan: `${item.jenis_tagihan} - ${item.nomor_kamar ? 'Kamar ' + item.nomor_kamar : 'Unit ' + item.id_unit_sewa}`,
        tanggal: new Date(item.tanggal_terbit).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: '2-digit'
        }),
        status: item.status_tagihan === 'sudah_dibayar' ? 'Lunas' :
          item.status_tagihan === 'menunggu_konfirmasi' ? 'Menunggu Konfirmasi' : 'Belum Lunas',
        statusColor: item.status_tagihan === 'sudah_dibayar' ? 'bg-emerald-500' :
          item.status_tagihan === 'menunggu_konfirmasi' ? 'bg-yellow-500' : 'bg-rose-400',
        rawData: item
      }));

      setLaporanTagihan(formattedTagihan);
      setPelanggaran(Array.isArray(pelanggaranData) ? pelanggaranData : []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Gagal memuat data. Pastikan backend sudah berjalan.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (selectedKos && activeTab === 'informasi-kos') {
      if (!informasiKos) {
        fetchInformasiKos(selectedKos.id_pendaftaran);
      }
      fetchDokumentasiKos(selectedKos.id_pendaftaran);
    }
    if (selectedKos && activeTab === 'laporan-keuangan-penyewa') {
      fetchLaporanKeuanganPenyewa(selectedKos.id_pendaftaran);
    }
  }, [selectedKos, activeTab, filterBulanLaporan, filterTahunLaporan]);

  const handleSelectKos = async (kos) => {
    setSelectedKos(kos);
    setShowKosSelection(false);
    setLoading(true);
    await fetchAllData(kos.id_pendaftaran);
    await fetchInformasiKos(kos.id_pendaftaran);
  };

  const handleBackToKosSelection = () => {
    setShowKosSelection(true);
    setSelectedKos(null);
    setActiveTab('overview');
  };

  return {
    // Data states
    laporanTagihan,
    pelanggaran,
    penyewa,
    penyewaTerdaftar,
    pekerjaKos,
    pengelolaKos,
    kamarList,
    stokBarang,
    jadwalPekerja,
    pengaduanList,
    paketList,
    loading,
    error,
    userData,
    myKosList,
    selectedKos,
    showKosSelection,
    allPenyewaDatabase,
    allPekerjaDatabase,
    allPengelolaDatabase,
    informasiKos,
    dokumentasiList,
    laporanKeuanganPenyewa,
    filterBulanLaporan,
    filterTahunLaporan,
    activeTab,
    // Setters
    setPenyewa,
    setPenyewaTerdaftar,
    setFilterBulanLaporan,
    setFilterTahunLaporan,
    setActiveTab,
    setInformasiKos,
    setDokumentasiList,
    setLaporanKeuanganPenyewa,
    setJadwalPekerja,
    // Functions
    fetchAllData,
    fetchInformasiKos,
    fetchDokumentasiKos,
    fetchLaporanKeuanganPenyewa,
    handleSelectKos,
    handleBackToKosSelection,
    getLocalRegisteredTenants,
    saveLocalRegisteredTenants,
    removeLocalRegisteredTenant,
    addLocalRegisteredTenant
  };
};

