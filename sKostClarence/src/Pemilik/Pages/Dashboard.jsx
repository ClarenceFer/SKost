import React, { useState, useEffect } from 'react';
import { Eye, Home, FileText, DollarSign, AlertTriangle, Users, Plus, X, Trash2, ArrowLeft, User as UserIcon, MapPin, Building2, CheckCircle, BedDouble, Package, Edit, Save, ArrowRight, MessageSquare, Calendar, Clock, ClipboardCheck, Download, Printer, Image as ImageIcon, Upload } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { getUserData } from '../../utils/authUtils';
import {
  OverviewTab,
  InformasiKosTab,
  KamarTab,
  PenyewaTab,
  PekerjaTab,
  PengelolaTab,
  JadwalPekerjaTab,
  StokTab,
  PengaduanTab,
  TagihanTab,
  LaporanKeuanganPenyewaTab,
  LaporanPaketTab
} from '../Components/Dashboard/Tabs';
import {
  ModalPenyewa,
  ModalKamar,
  ModalAssign,
  ModalTenaga,
  ModalStok,
  ModalQuantity,
  ModalRespon,
  ModalTagihan,
  ModalJadwal,
  ModalBukti,
  ModalPreviewImage,
  ModalConfirmation,
  ToastNotification
} from '../Components/Dashboard/Modals';

const DashboardHome = () => {
  const [laporanTagihan, setLaporanTagihan] = useState([]);
  const [pelanggaran, setPelanggaran] = useState([]);
  const [penyewa, setPenyewa] = useState([]);
  const [penyewaTerdaftar, setPenyewaTerdaftar] = useState([]);
  const [pekerjaKos, setPekerjaKos] = useState([]);
  const [pengelolaKos, setPengelolaKos] = useState([]);
  const [kamarList, setKamarList] = useState([]);
  const [stokBarang, setStokBarang] = useState([]);
  const [jadwalPekerja, setJadwalPekerja] = useState([]);
  const [showModalJadwal, setShowModalJadwal] = useState(false);
  const [editingJadwal, setEditingJadwal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModalPenyewa, setShowModalPenyewa] = useState(false);
  const [showModalKamar, setShowModalKamar] = useState(false);
  const [showModalAssign, setShowModalAssign] = useState(false);
  const [showModalStok, setShowModalStok] = useState(false);
  const [showModalQuantity, setShowModalQuantity] = useState(false);
  const [selectedStokItem, setSelectedStokItem] = useState(null);
  const [quantityJenisTransaksi, setQuantityJenisTransaksi] = useState('masuk');
  const [userData, setUserData] = useState(null);
  const [myKosList, setMyKosList] = useState([]);
  const [selectedKos, setSelectedKos] = useState(null);
  const [showKosSelection, setShowKosSelection] = useState(true);
  const [availableUnits, setAvailableUnits] = useState([]);
  const [selectedKamar, setSelectedKamar] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [allPenyewaDatabase, setAllPenyewaDatabase] = useState([]);
  const [allPekerjaDatabase, setAllPekerjaDatabase] = useState([]);
  const [allPengelolaDatabase, setAllPengelolaDatabase] = useState([]);
  const [informasiKos, setInformasiKos] = useState(null);
  const [formDataInformasiKos, setFormDataInformasiKos] = useState({
    alamat_lengkap: '',
    kota: '',
    provinsi: '',
    fasilitas_umum: '',
    peraturan: ''
  });
  const [fotoKos, setFotoKos] = useState(null);
  const [fotoKosPreview, setFotoKosPreview] = useState(null);
  const [uploadingFotoKos, setUploadingFotoKos] = useState(false);
  const [dokumentasiList, setDokumentasiList] = useState([]);
  const [uploadingDokumentasi, setUploadingDokumentasi] = useState(false);
  const [newDokumentasiFiles, setNewDokumentasiFiles] = useState([]);
  const [newDokumentasiPreviews, setNewDokumentasiPreviews] = useState([]);
  const [previewImage, setPreviewImage] = useState(null);
  const [isEditingInformasiKos, setIsEditingInformasiKos] = useState(false);
  const [laporanKeuanganPenyewa, setLaporanKeuanganPenyewa] = useState([]);
  const [selectedPenyewaLaporan, setSelectedPenyewaLaporan] = useState(null);
  const [filterBulanLaporan, setFilterBulanLaporan] = useState('');
  const [filterTahunLaporan, setFilterTahunLaporan] = useState(new Date().getFullYear().toString());
  const [paketList, setPaketList] = useState([]);
  const [searchPenyewa, setSearchPenyewa] = useState('');
  const [foundPenyewa, setFoundPenyewa] = useState(null);
  const [foundPekerja, setFoundPekerja] = useState(null);
  const [foundPengelola, setFoundPengelola] = useState(null);

  // State untuk pengaduan
  const [pengaduanList, setPengaduanList] = useState([]);
  const [selectedPengaduan, setSelectedPengaduan] = useState(null);
  const [showModalRespon, setShowModalRespon] = useState(false);
  const [isSubmittingRespon, setIsSubmittingRespon] = useState(false);

  const [formDataPenyewa, setFormDataPenyewa] = useState({
    nama_pengguna: '',
    email: '',
    nomor_telepon: ''
  });

  const [formDataPekerja, setFormDataPekerja] = useState({
    nama_pengguna: '',
    email: '',
    nomor_telepon: ''
  });

  const [formDataPengelola, setFormDataPengelola] = useState({
    nama_pengguna: '',
    email: '',
    nomor_telepon: ''
  });

  // State untuk edit mode
  const [isEditingKamar, setIsEditingKamar] = useState(false);
  const [editingKamarId, setEditingKamarId] = useState(null);

  const [showModalTagihan, setShowModalTagihan] = useState(false);
  const [meteranData, setMeteranData] = useState([]);
  const [showBuktiModal, setShowBuktiModal] = useState(false);
  const [selectedTagihanBukti, setSelectedTagihanBukti] = useState(null);
  const [approvingTagihan, setApprovingTagihan] = useState(false);

  const [showModalTenaga, setShowModalTenaga] = useState({ open: false, type: null });
  const [formDataTenaga, setFormDataTenaga] = useState({
    id_pengguna: '',
    nama_pengguna: '',
    email: '',
    nomor_telepon: '',
    catatan: ''
  });

  const [formError, setFormError] = useState('');
  const [formErrorKamar, setFormErrorKamar] = useState('');
  const [formErrorAssign, setFormErrorAssign] = useState('');
  const [formErrorTenaga, setFormErrorTenaga] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingTenaga, setIsSubmittingTenaga] = useState(false);

  // State untuk overlay konfirmasi dan toast
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastData, setToastData] = useState({ message: '', type: 'success' });

  const API_URL = 'https://clarenceapi.smartkos.com/api';


  // Helper functions untuk format currency
  const formatCurrency = (value) => {
    if (!value) return '';
    // Remove all non-digit characters
    const numericValue = value.toString().replace(/[^\d]/g, '');
    // Format with dots as thousand separators
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const parseCurrency = (value) => {
    if (!value) return '';
    // Remove all non-digit characters
    return value.toString().replace(/[^\d]/g, '');
  };

  // Fungsi untuk handle edit kamar
  const handleEditKamar = (kamar) => {
    // Set edit mode
    setIsEditingKamar(true);
    setEditingKamarId(kamar.id_unit_sewa);
    // Open modal - form state akan di-handle oleh modal
    setShowModalKamar(true);
    setFormErrorKamar('');
  };

  // Helper function untuk mendapatkan Supabase session
  const getSupabaseSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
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

  const fetchUserData = async () => {
    try {
      // Check Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('No active session');
        window.location.href = '/login';
        return;
      }

      // Get user data dari Supabase dan backend
      const user = await getUserData();
      
      if (!user || !user.id_pengguna) {
        console.error('Failed to get user data');
        window.location.href = '/login';
        return;
      }

      setUserData(user);
      await fetchMyKosList(session.user.id);
    } catch (err) {
      console.error('Error fetching user data:', err);
      setLoading(false);
      window.location.href = '/login';
    }
  };

  const fetchMyKosList = async (supabaseUserId) => {
    try {
      const response = await fetch(`${API_URL}/otp/pendaftaran-kos/my-status?supabase_user_id=${supabaseUserId}`);
      if (response.ok) {
        const myApprovedKos = await response.json();
        setMyKosList(Array.isArray(myApprovedKos) ? myApprovedKos : []);

        if (myApprovedKos.length === 1) {
          setSelectedKos(myApprovedKos[0]);
          setShowKosSelection(false);
          await fetchAllData(myApprovedKos[0].id_pendaftaran);
        } else {
          setLoading(false);
        }
      } else {
        setMyKosList([]);
        setLoading(false);
      }
    } catch (err) {
      console.error('Error fetching kos list:', err);
      setMyKosList([]);
      setLoading(false);
    }
  };

  const fetchInformasiKos = async (idPendaftaran) => {
    try {
      const session = await getSupabaseSession();
      if (!session) return;

      const response = await fetch(
        `${API_URL}/pendaftaran-kos/${idPendaftaran}`
      );
      if (response.ok) {
        const data = await response.json();
      setInformasiKos(data);
      setFormDataInformasiKos({
        nama_kos: data.nama_kos || '',
        alamat_lengkap: data.alamat_lengkap || '',
        kota: data.kota || '',
        provinsi: data.provinsi || '',
        fasilitas_umum: data.fasilitas_umum || '',
        peraturan: data.peraturan || ''
      });
      if (data.foto_kos) {
        setFotoKosPreview(data.foto_kos);
      }
        
        // Fetch dokumentasi images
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

      const response = await fetch(
        `${API_URL}/otp/dokumentasi-kos/kos/${idPendaftaran}`
      );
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

  const handleFotoKosChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoKos(file);
      setFotoKosPreview(URL.createObjectURL(file));
    }
  };

  const handleUploadFotoKos = async () => {
    if (!fotoKos || !selectedKos) {
      alert('Silakan pilih foto terlebih dahulu');
      return;
    }

    try {
      setUploadingFotoKos(true);
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const compressedBase64 = await compressImage(fotoKos, 1200, 500);

      const response = await fetch(
        `${API_URL}/otp/pendaftaran-kos/${selectedKos.id_pendaftaran}/informasi?supabase_user_id=${session.user.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...formDataInformasiKos,
            foto_kos: compressedBase64
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengupload foto kos');
      }

      // Clear foto state
      setFotoKos(null);
      if (fotoKosPreview) {
        URL.revokeObjectURL(fotoKosPreview);
        setFotoKosPreview(null);
      }
      
      // Refresh informasi kos
      await fetchInformasiKos(selectedKos.id_pendaftaran);
      alert('Foto kos berhasil diupload!');
    } catch (error) {
      console.error('Error uploading foto kos:', error);
      alert(error.message || 'Gagal mengupload foto kos');
    } finally {
      setUploadingFotoKos(false);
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
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              id_pendaftaran: selectedKos.id_pendaftaran,
              foto_dokumentasi: compressedBase64,
              deskripsi: null,
              urutan: dokumentasiList.length + i + 1
            })
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Gagal mengupload dokumentasi');
        }
      }

      // Clear uploaded files
      newDokumentasiPreviews.forEach(preview => URL.revokeObjectURL(preview));
      setNewDokumentasiFiles([]);
      setNewDokumentasiPreviews([]);
      
      // Refresh dokumentasi list
      await fetchDokumentasiKos(selectedKos.id_pendaftaran);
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
        {
          method: 'DELETE'
        }
      );

      if (response.ok) {
        await fetchDokumentasiKos(selectedKos.id_pendaftaran);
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

  const fetchLaporanKeuanganPenyewa = async (idPendaftaran) => {
    try {
      const session = await getSupabaseSession();
      if (!session) return;

      let url = `${API_URL}/otp/laporan-keuangan-penyewa/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`;
      if (filterBulanLaporan) {
        url += `&bulan=${filterBulanLaporan}`;
      }
      if (filterTahunLaporan) {
        url += `&tahun=${filterTahunLaporan}`;
      }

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

  const handleExportLaporanPenyewa = (penyewa) => {
    // Create CSV content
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

    // Download CSV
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
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formDataInformasiKos)
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengupdate informasi kos');
      }

      // Upload dokumentasi if any
      if (newDokumentasiFiles.length > 0) {
        await handleUploadDokumentasi();
      }

      alert('Informasi kos berhasil diupdate!');
      setIsEditingInformasiKos(false);
      await fetchInformasiKos(selectedKos.id_pendaftaran);
    } catch (error) {
      console.error('Error updating informasi kos:', error);
      alert(error.message || 'Gagal mengupdate informasi kos');
    }
  };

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

  const removeLocalRegisteredTenant = (idKos, idPengguna) => {
    const existing = getLocalRegisteredTenants(idKos);
    const updated = existing.filter(t => String(t.id_pengguna) !== String(idPengguna));
    saveLocalRegisteredTenants(idKos, updated);
  };

  // Helper untuk menampilkan toast
  const showToastNotification = (message, type = 'success') => {
    setToastData({ message, type });
    setShowToast(true);
  };

  // Handler untuk konfirmasi hapus penyewa
  const handleRemovePenyewaClick = (penyewaItem, kamarList) => {
    setConfirmationData({
      penyewaItem,
      kamarList
    });
    setShowConfirmation(true);
  };

  // Handler untuk eksekusi hapus penyewa setelah konfirmasi
  const handleRemovePenyewaFromList = async () => {
    if (!confirmationData) return;

    const { penyewaItem, kamarList } = confirmationData;
    setShowConfirmation(false);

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
      if (selectedKos) {
        await fetchAllData(selectedKos.id_pendaftaran);
      }
    } catch (err) {
      showToastNotification(err.message || 'Gagal menghapus penyewa', 'error');
      console.error('Error removing penyewa:', err);
    } finally {
      setConfirmationData(null);
    }
  };

  const fetchAllData = async (idPendaftaran) => {
    try {
      setLoading(true);
      
      // Get Supabase session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Session expired. Silakan login kembali.');
        setLoading(false);
        return;
      }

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
          
          // Set semua database dengan data yang sama (multi entitas)
          // Semua user bisa menjadi penyewa, pengelola, atau pekerja
          penyewaMaster = allUsers; // Semua user bisa jadi penyewa
          setAllPenyewaDatabase(allUsers);
          setAllPekerjaDatabase(allUsers);
          setAllPengelolaDatabase(allUsers);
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

      // Fetch Pengaduan
      try {
        const pengaduanResponse = await fetch(`${API_URL}/otp/pengaduan/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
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

      // Fetch semua pengguna untuk pencarian pekerja/pengelola (tidak terbatas role)
      try {
        const allUsersResponse = await fetch(`${API_URL}/pengguna`);
        if (allUsersResponse.ok) {
          const allUsersData = await allUsersResponse.json();
          setAllPekerjaDatabase(Array.isArray(allUsersData) ? allUsersData : []);
          setAllPengelolaDatabase(Array.isArray(allUsersData) ? allUsersData : []);
        } else {
          setAllPekerjaDatabase([]);
          setAllPengelolaDatabase([]);
        }
      } catch (err) {
        console.error('Error fetching all users:', err);
        setAllPekerjaDatabase([]);
        setAllPengelolaDatabase([]);
      }

      // Fetch Tagihan by Kos
      let tagihanData = [];
      try {
        const tagihanResponse = await fetch(`${API_URL}/otp/tagihan/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
        if (tagihanResponse.ok) {
          const data = await tagihanResponse.json();
          tagihanData = Array.isArray(data) ? data : [];
        }
      } catch (err) {
        console.error('Error fetching tagihan:', err);
      }

      // Fetch Pelanggaran
      let pelanggaranData = [];
      try {
        const pelanggaranResponse = await fetch(`${API_URL}/otp/pelanggaran/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
        if (pelanggaranResponse.ok) {
          const data = await pelanggaranResponse.json();
          pelanggaranData = Array.isArray(data) ? data : [];
        }
      } catch (err) {
        console.error('Error fetching pelanggaran:', err);
      }

      // Fetch Unit Sewa & Penyewa
      let unitSewaData = [];
      try {
        const unitResponse = await fetch(`${API_URL}/unit-sewa/kos/${idPendaftaran}`);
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
          [...(penyewaFiltered.length > 0 ? penyewaFiltered : fallbackPenyewa), ...localRegistered].forEach(p => {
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

      // Fetch tenaga kos
      try {
        const tenagaResponse = await fetch(`${API_URL}/otp/tenaga-kos/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
        if (tenagaResponse.ok) {
          const tenagaData = await tenagaResponse.json();
          setPekerjaKos(tenagaData.filter(t => t.peran === 'pekerja'));
          setPengelolaKos(tenagaData.filter(t => t.peran === 'pengelola'));
        } else {
          setPekerjaKos([]);
          setPengelolaKos([]);
        }
      } catch (err) {
        console.error('Error fetching tenaga kos:', err);
        setPekerjaKos([]);
        setPengelolaKos([]);
      }

      // Fetch Stok Barang
      try {
        const stokResponse = await fetch(`${API_URL}/otp/stok-barang/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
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

      // Fetch Jadwal Pekerja
      try {
        const jadwalResponse = await fetch(`${API_URL}/otp/jadwal-pekerja/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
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
        const paketResponse = await fetch(`${API_URL}/otp/paket/kos/${idPendaftaran}?supabase_user_id=${session.user.id}`);
        if (paketResponse.ok) {
          const paketData = await paketResponse.json();
          setPaketList(Array.isArray(paketData) ? paketData : []);
        } else {
          setPaketList([]);
        }
      } catch (err) {
        console.error('Error fetching paket:', err);
        setPaketList([]);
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

  // Handle Pencarian Penyewa
  // Handler functions sudah dipindahkan ke modal components
  const handleOpenModalPenyewa = () => {
    setShowModalPenyewa(true);
  };

  const handleOpenModalTenaga = (type) => {
    setFormDataTenaga({ id_pengguna: '', nama_pengguna: '', email: '', nomor_telepon: '', catatan: '' });
    if (type === 'pekerja') {
      setFormDataPekerja({ nama_pengguna: '', email: '', nomor_telepon: '' });
      setFoundPekerja(null);
    } else {
      setFormDataPengelola({ nama_pengguna: '', email: '', nomor_telepon: '' });
      setFoundPengelola(null);
    }
    setFormErrorTenaga('');
    setShowModalTenaga({ open: true, type });
  };

  // Handler functions sudah dipindahkan ke modal/tab components

  // Fetch meteran data berdasarkan unit sewa dan jenis tagihan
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

  // Handle Approve Tagihan
  const handleApproveTagihan = async (idTagihan) => {
    if (!selectedKos) {
      alert('Silakan pilih kos terlebih dahulu');
      return;
    }

    if (!confirm('Apakah Anda yakin ingin menyetujui pembayaran tagihan ini?')) {
      return;
    }

    try {
      setApprovingTagihan(true);
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/tagihan/${idTagihan}/approve?supabase_user_id=${supabaseUserId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        }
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
    } finally {
      setApprovingTagihan(false);
    }
  };

  const handleOpenTenagaModal = (type) => {
    setFormDataTenaga({ id_pengguna: '', nama_pengguna: '', email: '', nomor_telepon: '', catatan: '' });
    setFormErrorTenaga('');
    setShowModalTenaga({ open: true, type });
  };

  const handleSubmitTenaga = async (e) => {
    e.preventDefault();
    if (!selectedKos || !showModalTenaga.type) return;
    if (!formDataTenaga.nama_pengguna || !formDataTenaga.email) {
      setFormErrorTenaga('Nama dan email wajib diisi');
      return;
    }

    setIsSubmittingTenaga(true);
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const response = await fetch(`${API_URL}/tenaga-kos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id_pendaftaran: selectedKos.id_pendaftaran,
          nama_pengguna: formDataTenaga.nama_pengguna,
          email: formDataTenaga.email,
          nomor_telepon: formDataTenaga.nomor_telepon,
          peran: showModalTenaga.type,
          catatan: formDataTenaga.catatan || null
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal menambahkan tenaga');
      }

      if (showModalTenaga.type === 'pekerja') {
        setPekerjaKos(prev => [data.data, ...prev.filter(t => t.id_pengguna !== data.data.id_pengguna)]);
      } else {
        setPengelolaKos(prev => [data.data, ...prev.filter(t => t.id_pengguna !== data.data.id_pengguna)]);
      }

      setShowModalTenaga({ open: false, type: null });
      setFormDataTenaga({ id_pengguna: '', nama_pengguna: '', email: '', nomor_telepon: '', catatan: '' });
      setFormDataTenaga({ id_pengguna: '', nama_pengguna: '', email: '', nomor_telepon: '', catatan: '' });
      setFormErrorTenaga('');
    } catch (error) {
      console.error('Error menambahkan tenaga kos:', error);
      setFormErrorTenaga(error.message || 'Gagal menambahkan tenaga kos');
    } finally {
      setIsSubmittingTenaga(false);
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
        throw new Error(data.error || 'Gagal menghapus tenaga');
      }

      if (type === 'pekerja') {
        setPekerjaKos(prev => prev.filter(t => t.id_tenaga !== id));
      } else {
        setPengelolaKos(prev => prev.filter(t => t.id_tenaga !== id));
      }
    } catch (error) {
      console.error('Error menghapus tenaga kos:', error);
      alert(error.message || 'Gagal menghapus tenaga kos');
    }
  };

  const handleOpenAssignModal = (kamar) => {
    setSelectedKamar(kamar);
    setFormErrorAssign('');

    // Form state akan di-handle oleh modal
    setShowModalAssign(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  if (showKosSelection) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="mb-8">
            <div className="flex-shrink-0 mb-6">
              <button
                onClick={() => window.location.href = '/user'}
                className="bg-white border border-gray-300 text-gray-900 px-6 py-3 rounded-lg font-medium flex items-center gap-2 hover:bg-gray-50 transition-colors"
              >
                <Home size={18} />
                Dashboard Penyewa
              </button>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900 mb-1">
              {userData?.nama_pengguna || 'Selamat Datang'}
            </h1>
            <p className="text-sm text-gray-500">
              Pilih kos yang ingin Anda kelola
            </p>
          </div>

          {myKosList.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Home size={48} className="mx-auto mb-4 text-gray-300" />
              <p>Belum ada kos yang terdaftar</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myKosList.map((kos) => (
                <button
                  key={kos.id_pendaftaran}
                  onClick={() => handleSelectKos(kos)}
                  className="text-left p-5 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
                      <Home size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-medium text-gray-900">
                          {kos.nama_kos}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                          <CheckCircle size={12} />
                          Aktif
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 flex items-start gap-1.5">
                        <MapPin size={14} className="flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{kos.alamat_lengkap}</span>
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={handleBackToKosSelection}
              className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} className="text-gray-600" />
            </button>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 mb-1">
                {selectedKos?.nama_kos}
              </h1>
              <p className="text-sm text-gray-500 flex items-center gap-1.5">
                <MapPin size={14} />
                {selectedKos?.alamat_lengkap}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0" style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#cbd5e1 #f1f5f9'
          }}>
            <style>{`
              .tabs-scroll::-webkit-scrollbar {
                height: 8px;
              }
              .tabs-scroll::-webkit-scrollbar-track {
                background: #f1f5f9;
                border-radius: 4px;
              }
              .tabs-scroll::-webkit-scrollbar-thumb {
                background: #cbd5e1;
                border-radius: 4px;
              }
              .tabs-scroll::-webkit-scrollbar-thumb:hover {
                background: #94a3b8;
              }
            `}</style>
            <div className="flex gap-2 sm:gap-4 min-w-max sm:min-w-0 tabs-scroll">
              {[
                { id: 'overview', label: 'Overview', icon: Home },
                { id: 'informasi-kos', label: 'Informasi Kos', icon: MapPin },
                { id: 'kamar', label: 'Daftar Kamar', icon: BedDouble },
                { id: 'penyewa', label: 'Penyewa', icon: Users },
                { id: 'pekerja', label: 'Pekerja', icon: UserIcon },
                { id: 'pengelola', label: 'Pengelola', icon: Building2 },
                { id: 'jadwal-pekerja', label: 'Jadwal Pekerja', icon: Calendar },
                { id: 'stok', label: 'Stok Barang', icon: Package },
                { id: 'pengaduan', label: 'Pengaduan', icon: MessageSquare },
                { id: 'tagihan', label: 'Tagihan', icon: DollarSign },
                { id: 'laporan-keuangan-penyewa', label: 'Laporan Keuangan Penyewa', icon: FileText },
                { id: 'laporan-paket', label: 'Laporan Paket', icon: Package },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
                    activeTab === tab.id
                      ? 'border-gray-900 text-gray-900 font-medium'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <tab.icon size={16} className="sm:w-[18px] sm:h-[18px]" />
                  <span className="text-sm sm:text-base">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Informasi Kos Tab */}
        {activeTab === 'informasi-kos' && (
          <InformasiKosTab
            informasiKos={informasiKos}
            isEditingInformasiKos={isEditingInformasiKos}
            formDataInformasiKos={formDataInformasiKos}
            dokumentasiList={dokumentasiList}
            newDokumentasiPreviews={newDokumentasiPreviews}
            uploadingDokumentasi={uploadingDokumentasi}
            onEdit={() => setIsEditingInformasiKos(true)}
            onCancel={() => {
              setIsEditingInformasiKos(false);
              setFormDataInformasiKos({
                alamat_lengkap: informasiKos?.alamat_lengkap || '',
                kota: informasiKos?.kota || '',
                provinsi: informasiKos?.provinsi || '',
                fasilitas_umum: informasiKos?.fasilitas_umum || '',
                peraturan: informasiKos?.peraturan || ''
              });
            }}
            onFormChange={(field, value) => setFormDataInformasiKos({ ...formDataInformasiKos, [field]: value })}
            onDokumentasiFileChange={handleDokumentasiFileChange}
            onRemoveNewDokumentasi={handleRemoveNewDokumentasi}
            onUploadDokumentasi={handleUploadDokumentasi}
            onDeleteDokumentasi={handleDeleteDokumentasi}
            onPreviewImage={(image) => setPreviewImage(image)}
            onSubmit={handleUpdateInformasiKos}
            fotoKos={fotoKosPreview}
            fotoKosFile={fotoKos}
            onFotoKosChange={handleFotoKosChange}
            onUploadFotoKos={handleUploadFotoKos}
            uploadingFotoKos={uploadingFotoKos}
          />
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <OverviewTab
            kamarList={kamarList}
            penyewa={penyewa}
            pekerjaKos={pekerjaKos}
            pengelolaKos={pengelolaKos}
            stokBarang={stokBarang}
          />
        )}

        {/* Daftar Kamar Tab */}
        {activeTab === 'kamar' && (
          <KamarTab
            kamarList={kamarList}
            penyewa={penyewa}
            onAddKamar={() => {
              setIsEditingKamar(false);
              setEditingKamarId(null);
              setShowModalKamar(true);
              setFormErrorKamar('');
            }}
            onEditKamar={handleEditKamar}
            onDeleteKamar={() => {}} // Handler sudah dipindah ke KamarTab
            onOpenAssignModal={handleOpenAssignModal}
            onRemovePenyewa={() => {}} // Handler sudah dipindah ke KamarTab
            selectedKos={selectedKos}
            API_URL={API_URL}
            onSuccess={async () => {
              if (selectedKos) {
                await fetchAllData(selectedKos.id_pendaftaran);
              }
            }}
          />
        )}

        {/* Penyewa Tab */}
        {activeTab === 'penyewa' && (
          <PenyewaTab
            penyewa={penyewa}
            kamarList={kamarList}
            handleOpenModalPenyewa={handleOpenModalPenyewa}
            onRemovePenyewa={handleRemovePenyewaClick}
          />
        )}

        {/* Pekerja Tab */}
        {activeTab === 'pekerja' && (
          <PekerjaTab
            pekerjaKos={pekerjaKos}
            onOpenModal={handleOpenModalTenaga}
            onDelete={handleDeleteTenaga}
          />
        )}

        {/* Jadwal Pekerja Tab */}
        {activeTab === 'jadwal-pekerja' && (
          <JadwalPekerjaTab
            jadwalPekerja={jadwalPekerja}
            API_URL={API_URL}
            onAddJadwal={() => {
              setEditingJadwal(null);
              setShowModalJadwal(true);
            }}
            onEditJadwal={(item) => {
              setEditingJadwal(item);
              setShowModalJadwal(true);
            }}
            onDeleteJadwal={async (item) => {
              if (!window.confirm('Hapus jadwal ini?')) return;
              try {
                const session = await supabase.auth.getSession();
                if (!session.data.session) return;
                const response = await fetch(`${API_URL}/otp/jadwal-pekerja/${item.id_jadwal}?supabase_user_id=${session.data.session.user.id}`, {
                  method: 'DELETE'
                });
                if (response.ok) {
                  setJadwalPekerja(prev => prev.filter(j => j.id_jadwal !== item.id_jadwal));
                  alert('Jadwal berhasil dihapus');
                } else {
                  alert('Gagal menghapus jadwal');
                }
              } catch (error) {
                console.error('Error:', error);
                alert('Gagal menghapus jadwal');
              }
            }}
          />
        )}

        {/* Pengelola Tab */}
        {activeTab === 'pengelola' && (
          <PengelolaTab
            pengelolaKos={pengelolaKos}
            onOpenModal={handleOpenModalTenaga}
            onDelete={handleDeleteTenaga}
          />
        )}

        {/* Stok Barang Tab */}
        {activeTab === 'stok' && (
          <StokTab
            stokBarang={stokBarang}
            setShowModalStok={setShowModalStok}
            selectedKos={selectedKos}
            API_URL={API_URL}
            onUpdateQuantity={(item, jenis) => {
              setSelectedStokItem(item);
              setQuantityJenisTransaksi(jenis);
              setShowModalQuantity(true);
            }}
            onSuccess={async () => {
              if (selectedKos) {
                await fetchAllData(selectedKos.id_pendaftaran);
              }
            }}
          />
        )}

        {/* Tagihan Tab */}
        {activeTab === 'tagihan' && (
          <TagihanTab
            laporanTagihan={laporanTagihan}
            approvingTagihan={approvingTagihan}
            onAddTagihan={() => {
              setShowModalTagihan(true);
            }}
            onApproveTagihan={handleApproveTagihan}
            onViewBukti={(tagihan) => {
              setSelectedTagihanBukti(tagihan);
              setShowBuktiModal(true);
            }}
          />
        )}
      </div>

      {/* Pengaduan Tab */}
      {activeTab === 'pengaduan' && (
        <PengaduanTab
          pengaduanList={pengaduanList}
          onRespond={(pengaduan) => {
            setSelectedPengaduan(pengaduan);
            setShowModalRespon(true);
          }}
        />
      )}

      {/* Laporan Keuangan Penyewa Tab */}
      {activeTab === 'laporan-keuangan-penyewa' && (
        <LaporanKeuanganPenyewaTab
          laporanKeuanganPenyewa={laporanKeuanganPenyewa}
          filterBulanLaporan={filterBulanLaporan}
          filterTahunLaporan={filterTahunLaporan}
          selectedPenyewaLaporan={selectedPenyewaLaporan}
          onFilterBulanChange={(e) => setFilterBulanLaporan(e.target.value)}
          onFilterTahunChange={(e) => setFilterTahunLaporan(e.target.value)}
          onToggleDetail={(idPengguna) => setSelectedPenyewaLaporan(selectedPenyewaLaporan === idPengguna ? null : idPengguna)}
          onExport={handleExportLaporanPenyewa}
        />
      )}

      {/* Laporan Paket Tab */}
      {activeTab === 'laporan-paket' && (
        <LaporanPaketTab
          paketList={paketList}
          onViewImage={(imageUrl) => {
            setPreviewImage(imageUrl);
          }}
        />
      )}

      {/* Modal Daftarkan Penyewa */}
      <ModalPenyewa
        show={showModalPenyewa}
        allPenyewaDatabase={allPenyewaDatabase}
        penyewa={penyewa}
        selectedKos={selectedKos}
        onClose={() => {
          setShowModalPenyewa(false);
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
        onTambahUnit={() => {
          setShowModalPenyewa(false);
          setIsEditingKamar(false);
          setEditingKamarId(null);
          setShowModalKamar(true);
          setFormError('');
          setFormErrorKamar('');
        }}
      />

      {/* Modal Tambah/Edit Kamar */}
      <ModalKamar
        show={showModalKamar}
        isEditing={isEditingKamar}
        initialData={isEditingKamar && editingKamarId ? kamarList.find(k => k.id_unit_sewa === editingKamarId) : null}
        editingKamarId={editingKamarId}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalKamar(false);
          setIsEditingKamar(false);
          setEditingKamarId(null);
          setFormErrorKamar('');
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Assign Penyewa */}
      <ModalAssign
        show={showModalAssign}
        kamar={selectedKamar}
        penyewaTerdaftar={penyewaTerdaftar}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalAssign(false);
          setSelectedKamar(null);
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
        onRemoveLocalTenant={removeLocalRegisteredTenant}
      />

      {/* Modal Tenaga Kos */}
      <ModalTenaga
        show={showModalTenaga.open}
        type={showModalTenaga.type}
        allPekerjaDatabase={allPekerjaDatabase}
        allPengelolaDatabase={allPengelolaDatabase}
        pekerjaKos={pekerjaKos}
        pengelolaKos={pengelolaKos}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalTenaga({ open: false, type: null });
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Tambah Stok */}
      <ModalStok
        show={showModalStok}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => setShowModalStok(false)}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Update Quantity */}
      <ModalQuantity
        show={showModalQuantity}
        stokItem={selectedStokItem}
        jenisTransaksi={quantityJenisTransaksi}
        API_URL={API_URL}
        onClose={() => {
          setShowModalQuantity(false);
          setSelectedStokItem(null);
          setQuantityJenisTransaksi('masuk');
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Respon Pengaduan */}
      <ModalRespon
        show={showModalRespon}
        pengaduan={selectedPengaduan}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalRespon(false);
          setSelectedPengaduan(null);
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Tambah Tagihan */}
      <ModalTagihan
        show={showModalTagihan}
        kamarList={kamarList}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalTagihan(false);
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Modal Lihat Bukti Pembayaran */}
      <ModalBukti
        show={showBuktiModal}
        tagihan={selectedTagihanBukti}
        approvingTagihan={approvingTagihan}
        onClose={() => {
          setShowBuktiModal(false);
          setSelectedTagihanBukti(null);
        }}
        onApprove={(idTagihan) => {
          setShowBuktiModal(false);
          handleApproveTagihan(idTagihan);
          setSelectedTagihanBukti(null);
        }}
      />

      {/* Modal Jadwal Pekerja */}
      <ModalJadwal
        show={showModalJadwal}
        isEditing={!!editingJadwal}
        pekerjaKos={pekerjaKos}
        initialData={editingJadwal}
        editingJadwal={editingJadwal}
        selectedKos={selectedKos}
        API_URL={API_URL}
        onClose={() => {
          setShowModalJadwal(false);
          setEditingJadwal(null);
        }}
        onSuccess={async () => {
          if (selectedKos) {
            await fetchAllData(selectedKos.id_pendaftaran);
          }
        }}
      />

      {/* Image Preview Modal */}
      <ModalPreviewImage
        show={!!previewImage}
        imageUrl={previewImage}
        onClose={() => setPreviewImage(null)}
      />

      {/* Confirmation Modal */}
      <ModalConfirmation
        show={showConfirmation}
        title="Konfirmasi Hapus Penyewa"
        message={confirmationData ? `Apakah Anda yakin ingin menghapus ${confirmationData.penyewaItem?.nama_pengguna} dari daftar penyewa kos ini?` : ''}
        confirmText="Ya, Hapus"
        cancelText="Batal"
        type="danger"
        onConfirm={handleRemovePenyewaFromList}
        onCancel={() => {
          setShowConfirmation(false);
          setConfirmationData(null);
        }}
      />

      {/* Toast Notification */}
      <ToastNotification
        show={showToast}
        message={toastData.message}
        type={toastData.type}
        onClose={() => setShowToast(false)}
      />
    </div>
  );
};

export default DashboardHome;