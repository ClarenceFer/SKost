import { useState } from 'react';
import { getSupabaseSession } from '../../utils/authUtils';

const API_URL = 'https://clarenceapi.smartkos.com/api';

export const useDashboardHandlers = ({
  selectedKos,
  fetchAllData,
  penyewa,
  setPenyewa,
  setPenyewaTerdaftar,
  pekerjaKos,
  setPekerjaKos,
  pengelolaKos,
  setPengelolaKos,
  stokBarang,
  setStokBarang,
  jadwalPekerja,
  setJadwalPekerja,
  allPenyewaDatabase,
  allPekerjaDatabase,
  allPengelolaDatabase,
  getLocalRegisteredTenants,
  saveLocalRegisteredTenants,
  removeLocalRegisteredTenant,
  addLocalRegisteredTenant,
  modals
}) => {
  const [formDataPenyewa, setFormDataPenyewa] = useState({ nama_pengguna: '', email: '', nomor_telepon: '' });
  const [formDataPekerja, setFormDataPekerja] = useState({ nama_pengguna: '', email: '', nomor_telepon: '' });
  const [formDataPengelola, setFormDataPengelola] = useState({ nama_pengguna: '', email: '', nomor_telepon: '' });
  const [formDataKamar, setFormDataKamar] = useState({
    nomor_kamar: '', nama_kamar: '', lantai: '', harga_sewa: '', kapasitas_orang: '', status_sewa: 'belum_disewa', keterangan: ''
  });
  const [fasilitasKamarList, setFasilitasKamarList] = useState([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
  const [formDataAssign, setFormDataAssign] = useState({
    id_pengguna: '', tanggal_mulai_sewa: '', tanggal_selesai_sewa: '', harga_sewa: '', deposit: ''
  });
  const [formDataStok, setFormDataStok] = useState({
    nama_barang: '', posisi_barang: '', jumlah_stok: '', satuan: '', harga_satuan: '', minimal_stok: '', keterangan: ''
  });
  const [formDataJadwal, setFormDataJadwal] = useState({
    id_pekerja: '', judul_pekerjaan: '', deskripsi: '', jenis_pekerjaan: 'cleaning', hari_jadwal: '', waktu_jadwal: '', tanggal_deadline: ''
  });
  const [formDataTagihan, setFormDataTagihan] = useState({
    jenis_tagihan: '', id_unit_sewa: '', id_pengguna: '', total_tagihan: '', tanggal_terbit: '', tanggal_jatuh_tempo: '',
    status_tagihan: 'belum_dibayar', meteran_awal: '', meteran_akhir: '', harga_per_unit: '', metode_pembayaran_denda: ''
  });
  const [formDataPelanggaran, setFormDataPelanggaran] = useState({
    id_unit_sewa: '', jenis_pelanggaran: '', deskripsi: '', tanggal_pelanggaran: '', status_penanganan: 'Belum Ditangani', bukti_pelanggaran: ''
  });
  const [formDataInformasiKos, setFormDataInformasiKos] = useState({
    alamat_lengkap: '', kota: '', provinsi: '', fasilitas_umum: '', dokumentasi: '', peraturan: ''
  });
  const [formDataTenaga, setFormDataTenaga] = useState({ id_pengguna: '', nama_pengguna: '', email: '', nomor_telepon: '', catatan: '' });
  const [responForm, setResponForm] = useState({ respon_admin: '', status_keluhan: '' });
  const [quantityForm, setQuantityForm] = useState({ stokItem: null, jumlah: '', jenis_transaksi: 'masuk', keterangan: '' });
  const [meteranData, setMeteranData] = useState([]);
  const [searchMeteranAwal, setSearchMeteranAwal] = useState('');
  const [searchMeteranAkhir, setSearchMeteranAkhir] = useState('');
  const [foundPenyewa, setFoundPenyewa] = useState(null);
  const [foundPekerja, setFoundPekerja] = useState(null);
  const [foundPengelola, setFoundPengelola] = useState(null);
  const [imageFilePelanggaran, setImageFilePelanggaran] = useState(null);
  const [imagePreviewPelanggaran, setImagePreviewPelanggaran] = useState(null);
  const [uploadingPelanggaran, setUploadingPelanggaran] = useState(false);
  const [newDokumentasiFiles, setNewDokumentasiFiles] = useState([]);
  const [newDokumentasiPreviews, setNewDokumentasiPreviews] = useState([]);
  const [uploadingDokumentasi, setUploadingDokumentasi] = useState(false);
  const [isEditingInformasiKos, setIsEditingInformasiKos] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrorKamar, setFormErrorKamar] = useState('');
  const [formErrorAssign, setFormErrorAssign] = useState('');
  const [formErrorTenaga, setFormErrorTenaga] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingTenaga, setIsSubmittingTenaga] = useState(false);
  const [isSubmittingRespon, setIsSubmittingRespon] = useState(false);

  const handleSearchPenyewa = () => {
    setFormError('');
    setFoundPenyewa(null);
    const { nama_pengguna, email, nomor_telepon } = formDataPenyewa;
    if (!nama_pengguna && !email && !nomor_telepon) {
      setFormError('Masukkan minimal satu kriteria pencarian');
      return;
    }
    const found = allPenyewaDatabase.find(p => {
      const matchNama = nama_pengguna ? p.nama_pengguna.toLowerCase().includes(nama_pengguna.toLowerCase()) : true;
      const matchEmail = email ? p.email.toLowerCase() === email.toLowerCase() : true;
      const matchTelepon = nomor_telepon ? p.nomor_telepon === nomor_telepon : true;
      return matchNama && matchEmail && matchTelepon;
    });
    if (found) {
      const alreadyRegistered = penyewa.some(p => p.id_pengguna === found.id_pengguna);
      if (alreadyRegistered) {
        setFormError('Penyewa ini sudah menyewa unit di kos ini');
        return;
      }
      setFoundPenyewa(found);
      setFormError('');
    } else {
      setFormError('Penyewa tidak ditemukan di database. Pastikan data yang diinput benar.');
    }
  };

  const handleDaftarkanPenyewa = async () => {
    if (!foundPenyewa) {
      setFormError('Tidak ada penyewa yang ditemukan');
      return;
    }
    const tenantPayload = {
      id_pengguna: String(foundPenyewa.id_pengguna),
      nama_pengguna: foundPenyewa.nama_pengguna,
      email: foundPenyewa.email,
      nomor_telepon: foundPenyewa.nomor_telepon || '-',
      status_penempatan: 'menunggu_kamar'
    };
    setPenyewa(prev => {
      const exists = prev.some(p => String(p.id_pengguna) === String(foundPenyewa.id_pengguna));
      if (exists) return prev;
      return [...prev, tenantPayload];
    });
    setPenyewaTerdaftar(prev => {
      const exists = prev.some(p => String(p.id_pengguna) === String(foundPenyewa.id_pengguna));
      if (exists) return prev;
      return [...prev, tenantPayload];
    });
    if (selectedKos) {
      addLocalRegisteredTenant(selectedKos.id_pendaftaran, tenantPayload);
    }
    alert('Penyewa siap diatur. Silakan buka daftar kamar dan pilih "Atur Penyewa" pada kamar yang diinginkan.');
  };

  const handleOpenModalPenyewa = () => {
    setFormDataPenyewa({ nama_pengguna: '', email: '', nomor_telepon: '' });
    setFoundPenyewa(null);
    setFormError('');
  };

  const handleSearchPekerja = () => {
    setFormErrorTenaga('');
    setFoundPekerja(null);
    const { nama_pengguna, email, nomor_telepon } = formDataPekerja;
    if (!nama_pengguna && !email && !nomor_telepon) {
      setFormErrorTenaga('Masukkan minimal satu kriteria pencarian');
      return;
    }
    const found = allPekerjaDatabase.find(p => {
      const matchNama = nama_pengguna ? p.nama_pengguna.toLowerCase().includes(nama_pengguna.toLowerCase()) : true;
      const matchEmail = email ? p.email.toLowerCase() === email.toLowerCase() : true;
      const matchTelepon = nomor_telepon ? p.nomor_telepon === nomor_telepon : true;
      return matchNama && matchEmail && matchTelepon;
    });
    if (found) {
      const alreadyRegistered = pekerjaKos.some(p => p.id_pengguna === found.id_pengguna);
      if (alreadyRegistered) {
        setFormErrorTenaga('Pekerja ini sudah terdaftar di kos ini');
        return;
      }
      setFoundPekerja(found);
      setFormErrorTenaga('');
    } else {
      setFoundPekerja(null);
      setFormErrorTenaga('Pekerja tidak ditemukan. Anda dapat mendaftarkan sebagai pekerja baru.');
    }
  };

  const handleDaftarkanPekerja = async () => {
    if (!foundPekerja) {
      if (!formDataPekerja.nama_pengguna || !formDataPekerja.email) {
        setFormErrorTenaga('Nama dan email wajib diisi untuk mendaftarkan pekerja baru');
        return;
      }
    }
    setIsSubmittingTenaga(true);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        peran: 'pekerja',
        catatan: formDataTenaga.catatan || ''
      };
      if (foundPekerja) {
        payload.id_pengguna = foundPekerja.id_pengguna;
      } else {
        payload.nama_pengguna = formDataPekerja.nama_pengguna;
        payload.email = formDataPekerja.email;
        payload.nomor_telepon = formDataPekerja.nomor_telepon || null;
      }
      const response = await fetch(`${API_URL}/tenaga-kos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal mendaftarkan pekerja');
      }
      alert('Pekerja berhasil didaftarkan!');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (err) {
      setFormErrorTenaga(err.message);
    } finally {
      setIsSubmittingTenaga(false);
    }
  };

  const handleSearchPengelola = () => {
    setFormErrorTenaga('');
    setFoundPengelola(null);
    const { nama_pengguna, email, nomor_telepon } = formDataPengelola;
    if (!nama_pengguna && !email && !nomor_telepon) {
      setFormErrorTenaga('Masukkan minimal satu kriteria pencarian');
      return;
    }
    const found = allPengelolaDatabase.find(p => {
      const matchNama = nama_pengguna ? p.nama_pengguna.toLowerCase().includes(nama_pengguna.toLowerCase()) : true;
      const matchEmail = email ? p.email.toLowerCase() === email.toLowerCase() : true;
      const matchTelepon = nomor_telepon ? p.nomor_telepon === nomor_telepon : true;
      return matchNama && matchEmail && matchTelepon;
    });
    if (found) {
      const alreadyRegistered = pengelolaKos.some(p => p.id_pengguna === found.id_pengguna);
      if (alreadyRegistered) {
        setFormErrorTenaga('Pengelola ini sudah terdaftar di kos ini');
        return;
      }
      setFoundPengelola(found);
      setFormErrorTenaga('');
    } else {
      setFoundPengelola(null);
      setFormErrorTenaga('Pengelola tidak ditemukan. Anda dapat mendaftarkan sebagai pengelola baru.');
    }
  };

  const handleDaftarkanPengelola = async () => {
    if (!foundPengelola) {
      if (!formDataPengelola.nama_pengguna || !formDataPengelola.email) {
        setFormErrorTenaga('Nama dan email wajib diisi untuk mendaftarkan pengelola baru');
        return;
      }
    }
    setIsSubmittingTenaga(true);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        peran: 'pengelola',
        catatan: formDataTenaga.catatan || ''
      };
      if (foundPengelola) {
        payload.id_pengguna = foundPengelola.id_pengguna;
      } else {
        payload.nama_pengguna = formDataPengelola.nama_pengguna;
        payload.email = formDataPengelola.email;
        payload.nomor_telepon = formDataPengelola.nomor_telepon || null;
      }
      const response = await fetch(`${API_URL}/tenaga-kos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal mendaftarkan pengelola');
      }
      alert('Pengelola berhasil didaftarkan!');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (err) {
      setFormErrorTenaga(err.message);
    } finally {
      setIsSubmittingTenaga(false);
    }
  };

  const handleRemovePenyewa = async (kamar) => {
    if (!kamar || !kamar.id_pengguna) {
      alert('Kamar ini tidak memiliki penyewa');
      return;
    }
    if (!selectedKos || !selectedKos.id_pendaftaran) {
      alert('Kos tidak dipilih');
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus penyewa dari ${kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`}?`)) {
      return;
    }
    try {
      const response = await fetch(`${API_URL}/unit-sewa/${kamar.id_unit_sewa}/remove-penyewa`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal menghapus penyewa');
      }
      const result = await response.json();
      alert(result.message || 'Penyewa berhasil dihapus dari kamar!');
      if (fetchAllData && selectedKos) {
        await fetchAllData(selectedKos.id_pendaftaran);
      }
    } catch (err) {
      alert(err.message || 'Gagal menghapus penyewa');
      console.error('Error removing penyewa:', err);
    }
  };

  // Helper untuk menampilkan toast
  const showToastNotification = (message, type = 'success') => {
    if (modals) {
      modals.setToastData({ message, type });
      modals.setShowToast(true);
    }
  };

  // Handler untuk hapus penyewa - sama seperti handleDeleteTenaga (langsung hapus dengan konfirmasi)
  const handleRemovePenyewaClick = async (penyewaItem, kamarList) => {
    if (!penyewaItem) {
      console.error('penyewaItem is not defined');
      return;
    }
    
    if (!window.confirm(`Apakah Anda yakin ingin menghapus ${penyewaItem?.nama_pengguna || 'penyewa'} dari kos ini?`)) {
      return;
    }
    
    try {
      // Cek apakah penyewa sudah di-assign ke kamar
      const kamarWithPenyewa = kamarList?.find(k => String(k.id_pengguna) === String(penyewaItem.id_pengguna));
      
      if (kamarWithPenyewa) {
        // Jika sudah di-assign, unassign dari kamar
        const response = await fetch(`${API_URL}/unit-sewa/${kamarWithPenyewa.id_unit_sewa}/remove-penyewa`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Gagal menghapus penyewa dari kamar');
        }
      }

      // Hapus dari localStorage jika masih menunggu kamar (harus dilakukan SEBELUM fetchAllData)
      if (selectedKos && removeLocalRegisteredTenant) {
        removeLocalRegisteredTenant(selectedKos.id_pendaftaran, penyewaItem.id_pengguna);
      }

      // Refresh data setelah berhasil menghapus (sama seperti handleDeleteTenaga)
      // fetchAllData akan mengambil data terbaru dari server
      if (selectedKos && fetchAllData) {
        await fetchAllData(selectedKos.id_pendaftaran);
      }

      alert('Penyewa berhasil dihapus dari kos!');
    } catch (err) {
      alert(err.message || 'Gagal menghapus penyewa');
      console.error('Error removing penyewa:', err);
    }
  };

  // Handler untuk eksekusi hapus penyewa setelah konfirmasi
  const handleRemovePenyewaFromList = async () => {
    if (!modals || !modals.confirmationData) return;

    const { penyewaItem, kamarList } = modals.confirmationData;
    modals.setShowConfirmation(false);

    try {
      // Cek apakah penyewa sudah di-assign ke kamar
      const kamarWithPenyewa = kamarList.find(k => String(k.id_pengguna) === String(penyewaItem.id_pengguna));
      
      if (kamarWithPenyewa) {
        // Jika sudah di-assign, unassign dari kamar
        const response = await fetch(`${API_URL}/unit-sewa/${kamarWithPenyewa.id_unit_sewa}/remove-penyewa`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Gagal menghapus penyewa dari kamar');
        }
      }

      // Hapus dari localStorage jika masih menunggu kamar
      if (selectedKos) {
        removeLocalRegisteredTenant(selectedKos.id_pendaftaran, penyewaItem.id_pengguna);
      }

      // Update state penyewa
      setPenyewa(prev => prev.filter(p => String(p.id_pengguna) !== String(penyewaItem.id_pengguna)));
      setPenyewaTerdaftar(prev => prev.filter(p => String(p.id_pengguna) !== String(penyewaItem.id_pengguna)));

      showToastNotification('Penyewa berhasil dihapus dari kos!', 'success');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (err) {
      showToastNotification(err.message || 'Gagal menghapus penyewa', 'error');
      console.error('Error removing penyewa:', err);
    } finally {
      if (modals) {
        modals.setConfirmationData(null);
      }
    }
  };

  const handleDeleteKamar = async (kamar) => {
    if (kamar.id_pengguna) {
      alert('Tidak dapat menghapus kamar yang masih memiliki penyewa. Silakan hapus penyewa terlebih dahulu.');
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus ${kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      const response = await fetch(`${API_URL}/unit-sewa/${kamar.id_unit_sewa}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal menghapus kamar');
      }
      const result = await response.json();
      alert(result.message || 'Kamar berhasil dihapus!');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (err) {
      alert(err.message || 'Gagal menghapus kamar');
      console.error('Error deleting kamar:', err);
    }
  };

  const handleEditStok = (item) => {
    // Set editing stok di modal state
    if (modals && modals.setEditingStok) {
      modals.setEditingStok(item);
    }
    // Set form data (untuk backward compatibility)
    setFormDataStok({
      nama_barang: item.nama_barang || '',
      posisi_barang: item.posisi_barang || '',
      jumlah_stok: item.jumlah_stok || '',
      satuan: item.satuan || 'unit',
      harga_satuan: item.harga_satuan || '',
      minimal_stok: item.minimal_stok || '',
      keterangan: item.keterangan || item.catatan || ''
    });
    // Buka modal
    if (modals && modals.setShowModalStok) {
      modals.setShowModalStok(true);
    }
  };

  const handleDeleteStok = async (id) => {
    if (!window.confirm('Hapus stok barang ini?')) return;
    try {
      const session = await getSupabaseSession();
      if (!session) {
        alert('Session tidak ditemukan. Silakan login kembali.');
        return;
      }
      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/stok-barang/${id}?supabase_user_id=${supabaseUserId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menghapus stok barang');
      }
      
      // Refresh data setelah berhasil menghapus (sama seperti handleDeleteTenaga)
      if (selectedKos && fetchAllData) {
        await fetchAllData(selectedKos.id_pendaftaran);
      }
      
      alert(data.message || 'Stok barang berhasil dihapus!');
    } catch (error) {
      console.error('Error menghapus stok:', error);
      alert(error.message || 'Gagal menghapus stok barang');
    }
  };

  const handleEditPelanggaran = (item) => {
    setFormDataPelanggaran({
      id_unit_sewa: item.id_unit_sewa || '',
      jenis_pelanggaran: item.jenis_pelanggaran || '',
      deskripsi: item.deskripsi || '',
      tanggal_pelanggaran: item.tanggal_pelanggaran ? new Date(item.tanggal_pelanggaran).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      status_penanganan: item.status_penanganan || 'Belum Ditangani',
      bukti_pelanggaran: item.bukti_pelanggaran || ''
    });
    setImageFilePelanggaran(null);
    setImagePreviewPelanggaran(item.bukti_pelanggaran || null);
  };

  const handleDeletePelanggaran = async (id) => {
    if (!window.confirm('Yakin menghapus pelanggaran ini?')) return;
    try {
      const session = await getSupabaseSession();
      if (!session) {
        alert('Session tidak ditemukan. Silakan login kembali.');
        return;
      }
      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/pelanggaran/${id}?supabase_user_id=${supabaseUserId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menghapus pelanggaran');
      }
      alert('Pelanggaran berhasil dihapus!');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (error) {
      console.error('Error menghapus pelanggaran:', error);
      alert(error.message || 'Gagal menghapus pelanggaran');
    }
  };

  const handleDeleteTenaga = async (id, type) => {
    if (!window.confirm('Hapus tenaga ini dari kos?')) return;
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const response = await fetch(`${API_URL}/otp/tenaga-kos/${id}?supabase_user_id=${session.user.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menghapus tenaga');
      }

      alert('Tenaga kos berhasil dihapus!');
      
      // Refresh data setelah berhasil menghapus
      if (selectedKos) {
        await fetchAllData(selectedKos.id_pendaftaran);
      }
    } catch (error) {
      console.error('Error menghapus tenaga kos:', error);
      alert(error.message || 'Gagal menghapus tenaga kos');
    }
  };

  const handleOpenAssignModal = (kamar) => {
    if (kamar.id_pengguna) {
      const currentPenyewa = penyewa.find(p => String(p.id_pengguna) === String(kamar.id_pengguna));
      setFormDataAssign({
        id_pengguna: kamar.id_pengguna,
        tanggal_mulai_sewa: kamar.tanggal_mulai_sewa?.split('T')[0] || '',
        tanggal_selesai_sewa: kamar.tanggal_selesai_sewa?.split('T')[0] || '',
        harga_sewa: kamar.harga_sewa || '',
        deposit: kamar.deposit || ''
      });
    } else {
      setFormDataAssign({
        id_pengguna: '',
        tanggal_mulai_sewa: '',
        tanggal_selesai_sewa: '',
        harga_sewa: kamar.harga_sewa || '',
        deposit: ''
      });
    }
  };

  const handleApproveTagihan = async (idTagihan) => {
    if (!selectedKos) {
      alert('Silakan pilih kos terlebih dahulu');
      return;
    }
    if (!confirm('Apakah Anda yakin ingin menyetujui pembayaran tagihan ini?')) {
      return;
    }
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }
      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/tagihan/${idTagihan}/approve?supabase_user_id=${supabaseUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal approve tagihan');
      }
      alert('Tagihan berhasil diapprove!');
      await fetchAllData(selectedKos.id_pendaftaran);
    } catch (error) {
      console.error('Error approve tagihan:', error);
      alert(error.message || 'Gagal approve tagihan');
    }
  };

  const handleExportLaporanPenyewa = (penyewa) => {
    let csvContent = 'Laporan Keuangan Penyewa\n\n';
    csvContent += `Nama: ${penyewa.nama_pengguna}\n`;
    csvContent += `Email: ${penyewa.email}\n`;
    csvContent += `Kamar: ${penyewa.nomor_kamar || penyewa.nomor_kamar || '-'}\n`;
    csvContent += `Tanggal Mulai Sewa: ${penyewa.tanggal_mulai_sewa ? new Date(penyewa.tanggal_mulai_sewa).toLocaleDateString('id-ID') : '-'}\n`;
    csvContent += `Deposit: Rp ${parseFloat(penyewa.deposit || 0).toLocaleString('id-ID')}\n\n`;
    csvContent += 'Ringkasan Tagihan\n';
    csvContent += `Sewa Bulanan: Rp ${parseFloat(penyewa.total_sewa || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Air: Rp ${parseFloat(penyewa.total_air || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Listrik: Rp ${parseFloat(penyewa.total_listrik || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Denda: Rp ${parseFloat(penyewa.total_denda || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Maintenance: Rp ${parseFloat(penyewa.total_maintenance || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Denda Keterlambatan: Rp ${parseFloat(penyewa.total_denda_keterlambatan || 0).toLocaleString('id-ID')}\n`;
    csvContent += `Total Semua Tagihan: Rp ${parseFloat(penyewa.total_semua_tagihan || 0).toLocaleString('id-ID')}\n\n`;
    csvContent += 'Detail Tagihan\n';
    csvContent += 'Tanggal,Jenis Tagihan,Jumlah Tagihan,Denda,Total,Status\n';
    if (penyewa.tagihan_detail && penyewa.tagihan_detail.length > 0) {
      penyewa.tagihan_detail.forEach(t => {
        csvContent += `${new Date(t.tanggal_terbit).toLocaleDateString('id-ID')},${t.jenis_tagihan},${parseFloat(t.jumlah_tagihan || 0).toLocaleString('id-ID')},${parseFloat(t.denda || 0).toLocaleString('id-ID')},${parseFloat(t.total_akhir || 0).toLocaleString('id-ID')},${t.status_pembayaran}\n`;
      });
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `laporan_keuangan_${penyewa.nama_pengguna.replace(/\s/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateInformasiKos = async (e) => {
    e.preventDefault();
    if (!selectedKos) {
      alert('Silakan pilih kos terlebih dahulu');
      return;
    }
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }
      const response = await fetch(
        `${API_URL}/otp/pendaftaran-kos/${selectedKos.id_pendaftaran}/informasi?supabase_user_id=${session.user.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formDataInformasiKos)
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengupdate informasi kos');
      }
      if (newDokumentasiFiles.length > 0) {
        // Upload dokumentasi will be handled by InformasiKosTab
      }
      alert('Informasi kos berhasil diupdate!');
      setIsEditingInformasiKos(false);
    } catch (error) {
      console.error('Error updating informasi kos:', error);
      alert(error.message || 'Gagal mengupdate informasi kos');
    }
  };

  const compressImage = (file, maxWidth = 1200, maxSizeKB = 500) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          let quality = 0.8;
          let base64 = canvas.toDataURL('image/jpeg', quality);
          const maxSizeBytes = maxSizeKB * 1024;
          const maxBase64Length = Math.floor(maxSizeBytes * 1.33);
          let attempts = 0;
          const maxAttempts = 10;
          while (base64.length > maxBase64Length && attempts < maxAttempts) {
            attempts++;
            if (quality > 0.3) {
              quality = Math.max(0.3, quality - 0.1);
              base64 = canvas.toDataURL('image/jpeg', quality);
            } else {
              const newWidth = Math.max(600, width * 0.8);
              const newHeight = (height * newWidth) / width;
              canvas.width = newWidth;
              canvas.height = newHeight;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, newWidth, newHeight);
              width = newWidth;
              height = newHeight;
              quality = 0.6;
              base64 = canvas.toDataURL('image/jpeg', quality);
            }
          }
          if (base64.length > maxBase64Length) {
            const finalWidth = 800;
            const finalHeight = (img.height * finalWidth) / img.width;
            canvas.width = finalWidth;
            canvas.height = finalHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
            base64 = canvas.toDataURL('image/jpeg', 0.5);
          }
          resolve(base64);
        };
        img.onerror = () => reject(new Error('Gagal memuat gambar'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(file);
    });
  };

  const handleDokumentasiFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} terlalu besar. Maksimal 5MB`);
        return false;
      }
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} harus berupa gambar`);
        return false;
      }
      return true;
    });
    const newPreviews = validFiles.map(file => URL.createObjectURL(file));
    setNewDokumentasiFiles([...newDokumentasiFiles, ...validFiles]);
    setNewDokumentasiPreviews([...newDokumentasiPreviews, ...newPreviews]);
  };

  const handleRemoveNewDokumentasi = (index) => {
    const newFiles = [...newDokumentasiFiles];
    const newPreviews = [...newDokumentasiPreviews];
    URL.revokeObjectURL(newPreviews[index]);
    newFiles.splice(index, 1);
    newPreviews.splice(index, 1);
    setNewDokumentasiFiles(newFiles);
    setNewDokumentasiPreviews(newPreviews);
  };

  const handleUploadDokumentasi = async () => {
    if (newDokumentasiFiles.length === 0) return;
    try {
      setUploadingDokumentasi(true);
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }
      for (let i = 0; i < newDokumentasiFiles.length; i++) {
        const file = newDokumentasiFiles[i];
        const compressedBase64 = await compressImage(file, 1200, 500);
        const response = await fetch(
          `${API_URL}/otp/dokumentasi-kos?supabase_user_id=${session.user.id}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id_pendaftaran: selectedKos.id_pendaftaran,
              foto_dokumentasi: compressedBase64,
              deskripsi: null,
              urutan: 0
            })
          }
        );
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Gagal mengupload dokumentasi');
        }
      }
      newDokumentasiPreviews.forEach(preview => URL.revokeObjectURL(preview));
      setNewDokumentasiFiles([]);
      setNewDokumentasiPreviews([]);
      alert('Dokumentasi berhasil diupload!');
    } catch (error) {
      console.error('Error uploading dokumentasi:', error);
      alert(error.message || 'Gagal mengupload dokumentasi');
    } finally {
      setUploadingDokumentasi(false);
    }
  };

  const handleDeleteDokumentasi = async (idDokumentasi) => {
    if (!confirm('Apakah Anda yakin ingin menghapus dokumentasi ini?')) {
      return;
    }
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }
      const response = await fetch(
        `${API_URL}/otp/dokumentasi-kos/${idDokumentasi}?supabase_user_id=${session.user.id}`,
        { method: 'DELETE' }
      );
      if (response.ok) {
        alert('Dokumentasi berhasil dihapus!');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Gagal menghapus dokumentasi');
      }
    } catch (error) {
      console.error('Error deleting dokumentasi:', error);
      alert(error.message || 'Gagal menghapus dokumentasi');
    }
  };

  const fetchMeteranData = async (idUnitSewa, jenisTagihan) => {
    if (!idUnitSewa || (jenisTagihan !== 'air' && jenisTagihan !== 'listrik')) {
      setMeteranData([]);
      return;
    }
    try {
      const endpoint = jenisTagihan === 'air' 
        ? `${API_URL}/air/unit-sewa/${idUnitSewa}`
        : `${API_URL}/listrik/unit-sewa/${idUnitSewa}`;
      const response = await fetch(endpoint);
      if (response.ok) {
        const data = await response.json();
        setMeteranData(Array.isArray(data) ? data : []);
      } else {
        setMeteranData([]);
      }
    } catch (error) {
      console.error('Error fetching meteran data:', error);
      setMeteranData([]);
    }
  };

  return {
    // Form states
    formDataPenyewa,
    setFormDataPenyewa,
    formDataPekerja,
    setFormDataPekerja,
    formDataPengelola,
    setFormDataPengelola,
    formDataKamar,
    setFormDataKamar,
    fasilitasKamarList,
    setFasilitasKamarList,
    formDataAssign,
    setFormDataAssign,
    formDataStok,
    setFormDataStok,
    formDataJadwal,
    setFormDataJadwal,
    formDataTagihan,
    setFormDataTagihan,
    formDataPelanggaran,
    setFormDataPelanggaran,
    formDataInformasiKos,
    setFormDataInformasiKos,
    formDataTenaga,
    setFormDataTenaga,
    responForm,
    setResponForm,
    quantityForm,
    setQuantityForm,
    meteranData,
    setMeteranData,
    searchMeteranAwal,
    setSearchMeteranAwal,
    searchMeteranAkhir,
    setSearchMeteranAkhir,
    foundPenyewa,
    setFoundPenyewa,
    foundPekerja,
    setFoundPekerja,
    foundPengelola,
    setFoundPengelola,
    imageFilePelanggaran,
    setImageFilePelanggaran,
    imagePreviewPelanggaran,
    setImagePreviewPelanggaran,
    uploadingPelanggaran,
    setUploadingPelanggaran,
    newDokumentasiFiles,
    setNewDokumentasiFiles,
    newDokumentasiPreviews,
    setNewDokumentasiPreviews,
    uploadingDokumentasi,
    setUploadingDokumentasi,
    isEditingInformasiKos,
    setIsEditingInformasiKos,
    formError,
    setFormError,
    formErrorKamar,
    setFormErrorKamar,
    formErrorAssign,
    setFormErrorAssign,
    formErrorTenaga,
    setFormErrorTenaga,
    isSubmitting,
    setIsSubmitting,
    isSubmittingTenaga,
    setIsSubmittingTenaga,
    isSubmittingRespon,
    setIsSubmittingRespon,
    // Handlers
    handleSearchPenyewa,
    handleDaftarkanPenyewa,
    handleOpenModalPenyewa,
    handleSearchPekerja,
    handleDaftarkanPekerja,
    handleSearchPengelola,
    handleDaftarkanPengelola,
    handleRemovePenyewa,
    handleRemovePenyewaClick,
    handleRemovePenyewaFromList,
    handleDeleteKamar,
    handleEditStok,
    handleDeleteStok,
    handleEditPelanggaran,
    handleDeletePelanggaran,
    handleDeleteTenaga,
    handleOpenAssignModal,
    handleApproveTagihan,
    handleExportLaporanPenyewa,
    handleUpdateInformasiKos,
    handleDokumentasiFileChange,
    handleRemoveNewDokumentasi,
    handleUploadDokumentasi,
    handleDeleteDokumentasi,
    fetchMeteranData,
    compressImage
  };
};

