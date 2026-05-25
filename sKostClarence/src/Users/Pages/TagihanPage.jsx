import React, { useState, useEffect } from 'react';
import { CreditCard, AlertCircle, CheckCircle, Clock, Calendar, Home, DollarSign, FileText, Filter, Search, Download, Eye, Upload, X, Image as ImageIcon } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { getUserData } from '../../utils/authUtils';

const TagihanPage = () => {
  const [tagihan, setTagihan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('semua'); // semua, lunas, belum_lunas, terlambat
  const [searchTerm, setSearchTerm] = useState('');
  const [userData, setUserData] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedTagihan, setSelectedTagihan] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailTagihan, setDetailTagihan] = useState(null);

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  useEffect(() => {
    fetchTagihan();
  }, []);

  const fetchTagihan = async () => {
    try {
      setLoading(true);
      
      // Check Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('No active session');
        setLoading(false);
        return;
      }

      // Get user data dari Supabase dan backend
      const user = await getUserData();
      
      if (!user || !user.id_pengguna) {
        console.error('Failed to get user data');
        setLoading(false);
        return;
      }

      setUserData(user);
      console.log('User data:', user);

      // Fetch tagihan menggunakan endpoint OTP
      const tagihanResponse = await fetch(`${API_URL}/otp/tagihan?supabase_user_id=${session.user.id}`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('Tagihan response status:', tagihanResponse.status);

      if (tagihanResponse.ok) {
        const data = await tagihanResponse.json();
        console.log('Raw tagihan data:', data);
        
        // Map data to match frontend format
        const mappedData = data.map(item => ({
          ...item,
          // Ensure status_pembayaran exists
          status_pembayaran: item.status_pembayaran || 
            (item.status_tagihan === 'sudah_dibayar' ? 'lunas' : 
             item.status_tagihan === 'menunggu_konfirmasi' ? 'menunggu_konfirmasi' :
             item.status_tagihan === 'terlambat' ? 'terlambat' : 'belum_lunas'),
          // Ensure bulan and tahun exist (keep as number for grouping)
          bulan: item.bulan || new Date(item.tanggal_terbit).getMonth() + 1,
          tahun: item.tahun || new Date(item.tanggal_terbit).getFullYear(),
          // Ensure denda exists
          denda: item.denda || item.biaya_tambahan || 0,
          // Ensure jumlah_tagihan exists
          jumlah_tagihan: item.jumlah_tagihan || item.total_tagihan || 0,
          // Ensure metode_pembayaran_denda exists
          metode_pembayaran_denda: item.metode_pembayaran_denda || null
        }));
        console.log('Mapped tagihan data:', mappedData);
        
        // Merge tagihan berdasarkan periode (bulan/tahun) dan unit_sewa yang sama
        const mergedTagihan = mergeTagihanByPeriod(mappedData);
        console.log('Merged tagihan data:', mergedTagihan);
        setTagihan(mergedTagihan);
      } else {
        const errorData = await tagihanResponse.json().catch(() => ({}));
        console.error('Error fetching tagihan:', errorData);
      }
    } catch (error) {
      console.error('Error fetching tagihan:', error);
    } finally {
      setLoading(false);
    }
  };

  // Dummy data untuk development
  const dummyTagihan = [
    {
      id_tagihan: 1,
      nama_kos: "Kos Melati Residence",
      nomor_kamar: "A-101",
      bulan: "November",
      tahun: 2024,
      tanggal_jatuh_tempo: "2024-11-10",
      jumlah_tagihan: 1500000,
      denda: 0,
      total_tagihan: 1500000,
      status_pembayaran: "lunas",
      tanggal_pembayaran: "2024-11-08",
      metode_pembayaran: "Transfer Bank"
    },
    {
      id_tagihan: 2,
      nama_kos: "Kos Melati Residence",
      nomor_kamar: "A-101",
      bulan: "Desember",
      tahun: 2024,
      tanggal_jatuh_tempo: "2024-12-10",
      jumlah_tagihan: 1500000,
      denda: 0,
      total_tagihan: 1500000,
      status_pembayaran: "belum_lunas",
      tanggal_pembayaran: null,
      metode_pembayaran: null
    },
    {
      id_tagihan: 3,
      nama_kos: "Kos Melati Residence",
      nomor_kamar: "A-101",
      bulan: "Oktober",
      tahun: 2024,
      tanggal_jatuh_tempo: "2024-10-10",
      jumlah_tagihan: 1500000,
      denda: 150000,
      total_tagihan: 1650000,
      status_pembayaran: "terlambat",
      tanggal_pembayaran: null,
      metode_pembayaran: null
    }
  ];

  // Function to merge tagihan by merged_group_id (prioritas) atau period (fallback)
  const mergeTagihanByPeriod = (tagihanList) => {
    const grouped = {};
    
    tagihanList.forEach(item => {
      // Priority 1: Use merged_group_id if available (tagihan yang dipilih untuk di-merge)
      // Priority 2: Fallback to period-based grouping (bulan/tahun + unit_sewa)
      // EXCEPTION: Denda yang dibayar dengan deposit tidak di-merge dengan tagihan lain
      // (kecuali jika punya merged_group_id yang sama)
      const isDendaDeposit = item.jenis_tagihan === 'denda' && item.metode_pembayaran_denda === 'deposit';
      let key;
      if (item.merged_group_id) {
        key = `merged_${item.merged_group_id}`;
      } else if (isDendaDeposit) {
        // Denda yang dibayar dengan deposit muncul sebagai item terpisah
        key = `denda_deposit_${item.id_tagihan}`;
      } else {
        // Fallback: group by period for tagihan tanpa merged_group_id
        key = `single_${item.id_tagihan}`;
      }
      
      if (!grouped[key]) {
        // Initialize merged tagihan with first item's base data
        // Ensure numeric values are properly initialized
        const firstJumlah = parseFloat(item.jumlah_tagihan || item.total_tagihan || 0) || 0;
        const firstDenda = parseFloat(item.denda || item.biaya_tambahan || 0) || 0;
        
        // Check if first item is denda paid with deposit - exclude from total
        // (isDendaDeposit already declared at line 154)
        const firstJumlahToAdd = isDendaDeposit ? 0 : firstJumlah;
        const firstDendaToAdd = isDendaDeposit ? 0 : firstDenda;
        
        // Ensure denda yang dibayar dengan deposit selalu memiliki status 'lunas'
        const finalStatusPembayaran = isDendaDeposit ? 'lunas' : item.status_pembayaran;
        
        grouped[key] = {
          id_tagihan: item.id_tagihan, // Use first tagihan's ID as primary
          id_unit_sewa: item.id_unit_sewa,
          nama_kos: item.nama_kos || item.nama_properti,
          nomor_kamar: item.nomor_kamar,
          bulan: item.bulan,
          tahun: item.tahun,
          tanggal_terbit: item.tanggal_terbit,
          tanggal_jatuh_tempo: item.tanggal_jatuh_tempo,
          status_pembayaran: finalStatusPembayaran,
          tanggal_pembayaran: item.tanggal_pembayaran,
          metode_pembayaran: item.metode_pembayaran,
          foto_bukti_pembayaran: item.foto_bukti_pembayaran,
          merged_group_id: item.merged_group_id, // Store merged_group_id
          // Initialize totals with first item's values (exclude denda with deposit)
          jumlah_tagihan: firstJumlahToAdd,
          denda: firstDendaToAdd,
          total_tagihan: firstJumlahToAdd + firstDendaToAdd,
          // Store detail tagihan for reference
          detail_tagihan: [],
          jenis_tagihan_list: []
        };
        
        // Add first item to detail (always include in detail, even if paid with deposit)
        // Ensure denda yang dibayar dengan deposit selalu memiliki status 'lunas' di detail
        const detailStatusPembayaran = isDendaDeposit ? 'lunas' : item.status_pembayaran;
        grouped[key].detail_tagihan.push({
          id_tagihan: item.id_tagihan,
          jenis_tagihan: item.jenis_tagihan,
          jumlah_tagihan: firstJumlah,
          denda: firstDenda,
          metode_pembayaran_denda: item.metode_pembayaran_denda,
          status_pembayaran: detailStatusPembayaran
        });
        
        // Track jenis tagihan
        if (item.jenis_tagihan && !grouped[key].jenis_tagihan_list.includes(item.jenis_tagihan)) {
          grouped[key].jenis_tagihan_list.push(item.jenis_tagihan);
        }
        
        // Skip accumulation for first item since we already initialized
        return;
      }
      
      // Accumulate amounts - ensure numeric values
      const jumlah = parseFloat(item.jumlah_tagihan || item.total_tagihan || 0) || 0;
      const denda = parseFloat(item.denda || item.biaya_tambahan || 0) || 0;
      
      // Check if this item is denda paid with deposit - exclude from total
      // (isDendaDeposit already declared at line 154)
      const jumlahToAdd = isDendaDeposit ? 0 : jumlah;
      const dendaToAdd = isDendaDeposit ? 0 : denda;
      
      grouped[key].jumlah_tagihan = (parseFloat(grouped[key].jumlah_tagihan) || 0) + jumlahToAdd;
      grouped[key].denda = (parseFloat(grouped[key].denda) || 0) + dendaToAdd;
      grouped[key].total_tagihan = grouped[key].jumlah_tagihan + grouped[key].denda;
      
      // Store detail (always include in detail, even if paid with deposit)
      // Ensure denda yang dibayar dengan deposit selalu memiliki status 'lunas' di detail
      const detailStatusPembayaran = isDendaDeposit ? 'lunas' : item.status_pembayaran;
      grouped[key].detail_tagihan.push({
        id_tagihan: item.id_tagihan,
        jenis_tagihan: item.jenis_tagihan,
        jumlah_tagihan: jumlah,
        denda: denda,
        metode_pembayaran_denda: item.metode_pembayaran_denda,
        status_pembayaran: detailStatusPembayaran
      });
      
      // Track jenis tagihan
      if (item.jenis_tagihan && !grouped[key].jenis_tagihan_list.includes(item.jenis_tagihan)) {
        grouped[key].jenis_tagihan_list.push(item.jenis_tagihan);
      }
      
      // Update status: 
      // - If any tagihan is not paid (and not denda paid with deposit), overall status is not paid
      // - Denda paid with deposit is always considered as "lunas"
      // - If this is a standalone denda deposit (key starts with 'denda_deposit_'), always set to 'lunas'
      if (isDendaDeposit) {
        // Denda paid with deposit is always lunas
        grouped[key].status_pembayaran = 'lunas';
      } else if (item.status_pembayaran !== 'lunas' && grouped[key].status_pembayaran === 'lunas') {
        // If new item is not lunas and group was lunas, change status
        grouped[key].status_pembayaran = item.status_pembayaran;
      } else if (item.status_pembayaran === 'lunas' && grouped[key].status_pembayaran !== 'lunas') {
        // If new item is lunas and group was not, check if all items in group are now lunas
        const allItemsLunas = grouped[key].detail_tagihan.every(d => 
          d.status_pembayaran === 'lunas' || 
          (d.jenis_tagihan === 'denda' && d.metode_pembayaran_denda === 'deposit')
        ) && item.status_pembayaran === 'lunas';
        if (allItemsLunas) {
          grouped[key].status_pembayaran = 'lunas';
        }
      }
      
      // Use latest tanggal_jatuh_tempo if available
      if (item.tanggal_jatuh_tempo && (!grouped[key].tanggal_jatuh_tempo || 
          new Date(item.tanggal_jatuh_tempo) > new Date(grouped[key].tanggal_jatuh_tempo))) {
        grouped[key].tanggal_jatuh_tempo = item.tanggal_jatuh_tempo;
      }
      
      // Use latest tanggal_pembayaran if available
      if (item.tanggal_pembayaran && (!grouped[key].tanggal_pembayaran || 
          new Date(item.tanggal_pembayaran) > new Date(grouped[key].tanggal_pembayaran))) {
        grouped[key].tanggal_pembayaran = item.tanggal_pembayaran;
        grouped[key].metode_pembayaran = item.metode_pembayaran;
        grouped[key].foto_bukti_pembayaran = item.foto_bukti_pembayaran;
      }
    });
    
    // Convert grouped object to array and format bulan as string
    return Object.values(grouped).map(item => ({
      ...item,
      bulan: typeof item.bulan === 'number' 
        ? ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
           'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][item.bulan - 1] 
        : item.bulan
    }));
  };

  const displayTagihan = tagihan;

  // Filter tagihan
  const filteredTagihan = displayTagihan.filter(item => {
    const matchFilter = filter === 'semua' || item.status_pembayaran === filter;
    const bulanStr = typeof item.bulan === 'number' 
      ? ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
         'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][item.bulan - 1] || ''
      : (item.bulan || '').toString();
    const matchSearch = (item.nama_kos?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                       (item.nomor_kamar?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                       bulanStr.toLowerCase().includes(searchTerm.toLowerCase());
    return matchFilter && matchSearch;
  });

  // Hitung statistik
  const stats = {
    total: displayTagihan.length,
    lunas: displayTagihan.filter(t => t.status_pembayaran === 'lunas').length,
    belum_lunas: displayTagihan.filter(t => t.status_pembayaran === 'belum_lunas').length,
    terlambat: displayTagihan.filter(t => t.status_pembayaran === 'terlambat').length,
    total_denda: displayTagihan.reduce((sum, t) => sum + (t.denda || 0), 0)
  };

  const formatRupiah = (amount) => {
    // Ensure amount is a valid number
    const numAmount = parseFloat(amount) || 0;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(numAmount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      lunas: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        icon: <CheckCircle size={16} />,
        label: 'Lunas'
      },
      belum_lunas: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        icon: <Clock size={16} />,
        label: 'Belum Lunas'
      },
      menunggu_konfirmasi: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        icon: <Clock size={16} />,
        label: 'Menunggu Konfirmasi'
      },
      terlambat: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        icon: <AlertCircle size={16} />,
        label: 'Terlambat'
      }
    };

    const badge = badges[status] || badges.belum_lunas;

    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded ${badge.bg} border border-gray-200`}>
        <span className={badge.text}>{badge.icon}</span>
        <span className={`${badge.text} font-medium text-sm`}>{badge.label}</span>
      </div>
    );
  };

  // Compress image before converting to base64 (optimized untuk TEXT column)
  const compressImage = (file, maxWidth = 1200, maxSizeKB = 500) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Resize jika terlalu besar (max 1200px width)
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          // Improve image quality during resize
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          
          // Progressive compression: start dengan quality 0.8 dan turunkan jika perlu
          let quality = 0.8;
          let base64 = canvas.toDataURL('image/jpeg', quality);
          const maxSizeBytes = maxSizeKB * 1024; // Convert KB to bytes
          const maxBase64Length = Math.floor(maxSizeBytes * 1.33); // Base64 is ~33% larger
          
          // Loop untuk kompres sampai ukuran masuk batas
          let attempts = 0;
          const maxAttempts = 10;
          
          while (base64.length > maxBase64Length && attempts < maxAttempts) {
            attempts++;
            
            if (quality > 0.3) {
              // Kurangi quality
              quality = Math.max(0.3, quality - 0.1);
              base64 = canvas.toDataURL('image/jpeg', quality);
            } else {
              // Jika quality sudah minimum, resize lagi
              const newWidth = Math.max(600, width * 0.8);
              const newHeight = (height * newWidth) / width;
              
              canvas.width = newWidth;
              canvas.height = newHeight;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, newWidth, newHeight);
              
              width = newWidth;
              height = newHeight;
              quality = 0.6; // Reset quality setelah resize
              base64 = canvas.toDataURL('image/jpeg', quality);
            }
          }
          
          // Jika masih terlalu besar setelah semua usaha, resize ke ukuran minimum
          if (base64.length > maxBase64Length) {
            const finalWidth = 800;
            const finalHeight = (img.height * finalWidth) / img.width;
            canvas.width = finalWidth;
            canvas.height = finalHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
            base64 = canvas.toDataURL('image/jpeg', 0.5);
          }
          
          console.log(`Image compressed: ${Math.round(base64.length / 1024)}KB base64 (${width}x${height}, quality: ${quality.toFixed(2)})`);
          resolve(base64);
        };
        
        img.onerror = () => reject(new Error('Gagal memuat gambar'));
        img.src = e.target.result;
      };
      
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(file);
    });
  };

  // Convert image to base64 string (with aggressive compression)
  const uploadImage = async (file) => {
    try {
      // Kompres image secara agresif (max 500KB base64 = ~375KB actual)
      const compressedBase64 = await compressImage(file, 1200, 500);
      
      // Validasi panjang (max 1MB base64 untuk safety, TEXT bisa handle lebih besar tapi untuk performa lebih baik dibatasi)
      const maxSize = 1024 * 1024; // 1MB base64
      if (compressedBase64.length > maxSize) {
        throw new Error('Gambar terlalu besar setelah kompresi. Silakan pilih gambar yang lebih kecil atau resolusi lebih rendah.');
      }
      
      return compressedBase64;
    } catch (error) {
      console.error('Compression error:', error);
      throw error;
    }
  };

  // Handle file change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File terlalu besar. Maksimal 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        alert('File harus berupa gambar');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleBayar = (id_tagihan) => {
    const tagihanItem = tagihan.find(t => t.id_tagihan === id_tagihan);
    setSelectedTagihan(tagihanItem);
    setShowUploadModal(true);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleDetail = (id_tagihan) => {
    const tagihanItem = tagihan.find(t => t.id_tagihan === id_tagihan);
    setDetailTagihan(tagihanItem);
    setShowDetailModal(true);
  };

  const handleSubmitBukti = async () => {
    if (!imageFile) {
      alert('Silakan pilih foto bukti pembayaran terlebih dahulu');
      return;
    }

    try {
      setUploading(true);
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        alert('Session expired. Silakan login kembali.');
        return;
      }

      // Upload image
      const fotoUrl = await uploadImage(imageFile);

      // Get all tagihan IDs from the merged group
      let tagihanIds = [];
      if (selectedTagihan.detail_tagihan && selectedTagihan.detail_tagihan.length > 0) {
        tagihanIds = selectedTagihan.detail_tagihan.map(d => d.id_tagihan);
      } else {
        tagihanIds = [selectedTagihan.id_tagihan];
      }

      // Fetch current tagihan data once to check status before updating
      const tagihanResponse = await fetch(`${API_URL}/otp/tagihan?supabase_user_id=${session.user.id}`);
      if (!tagihanResponse.ok) {
        throw new Error('Gagal mengambil data tagihan');
      }
      
      const allTagihan = await tagihanResponse.json();
      
      // Filter tagihan IDs to only include unpaid ones
      const unpaidTagihanIds = tagihanIds.filter(id => {
        const tagihanItem = allTagihan.find(t => t.id_tagihan === id);
        if (!tagihanItem) return false;
        
        const status = tagihanItem.status_tagihan || tagihanItem.status_pembayaran;
        // Only update if status is not already paid
        return status !== 'lunas' && 
               status !== 'sudah_dibayar' && 
               status !== null;
      });

      if (unpaidTagihanIds.length === 0) {
        alert('Semua tagihan dalam periode ini sudah terbayar. Tidak ada tagihan yang perlu dibayar.');
        setShowUploadModal(false);
        setSelectedTagihan(null);
        setImageFile(null);
        setImagePreview(null);
        await fetchTagihan();
        return;
      }

      // Update only unpaid tagihan in parallel
      const updatePromises = unpaidTagihanIds.map(id => 
        fetch(`${API_URL}/otp/tagihan/${id}?supabase_user_id=${session.user.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            foto_bukti_pembayaran: fotoUrl,
            status_tagihan: 'menunggu_konfirmasi',
            tanggal_pembayaran: new Date().toISOString().split('T')[0]
          })
        })
      );

      const responses = await Promise.all(updatePromises);
      const failedResponses = responses.filter(r => !r.ok);
      
      if (failedResponses.length > 0) {
        const errorData = await failedResponses[0].json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || 'Gagal mengupdate beberapa tagihan');
      }

      // Show success message with count
      const successMessage = unpaidTagihanIds.length === tagihanIds.length
        ? 'Bukti pembayaran berhasil diupload! Pembayaran Anda sedang menunggu konfirmasi dari pemilik/pengelola.'
        : `Bukti pembayaran berhasil diupload untuk ${unpaidTagihanIds.length} dari ${tagihanIds.length} tagihan${tagihanIds.length - unpaidTagihanIds.length > 0 ? ` (${tagihanIds.length - unpaidTagihanIds.length} tagihan sudah terbayar sebelumnya)` : ''}. Pembayaran Anda sedang menunggu konfirmasi dari pemilik/pengelola.`;

      // All updates successful
      alert(successMessage);
      setShowUploadModal(false);
      setSelectedTagihan(null);
      setImageFile(null);
      setImagePreview(null);
      
      // Refresh tagihan list
      await fetchTagihan();
    } catch (error) {
      console.error('Error uploading bukti:', error);
      const errorMessage = error.message || 'Gagal mengupload bukti pembayaran';
      alert(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Memuat data tagihan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">Tagihan Saya</h1>
          <p className="text-gray-600">Kelola pembayaran sewa kos Anda</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <FileText className="text-gray-600" size={24} />
              </div>
              <span className="text-3xl font-semibold text-gray-900">{stats.total}</span>
            </div>
            <p className="text-gray-600 font-medium">Total Tagihan</p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="text-gray-600" size={24} />
              </div>
              <span className="text-3xl font-semibold text-gray-900">{stats.lunas}</span>
            </div>
            <p className="text-gray-600 font-medium">Sudah Lunas</p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <Clock className="text-gray-600" size={24} />
              </div>
              <span className="text-3xl font-semibold text-gray-900">{stats.belum_lunas}</span>
            </div>
            <p className="text-gray-600 font-medium">Belum Lunas</p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="text-gray-600" size={24} />
              </div>
              <span className="text-3xl font-semibold text-gray-900">{stats.terlambat}</span>
            </div>
            <p className="text-gray-600 font-medium">Terlambat</p>
          </div>
        </div>

        {/* Total Denda Warning */}
        {stats.total_denda > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="text-red-600" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-red-900 mb-1">Perhatian: Ada Denda Keterlambatan</h3>
                <p className="text-red-700 mb-2">
                  Anda memiliki total denda sebesar <span className="font-semibold">{formatRupiah(stats.total_denda)}</span> dari tagihan yang terlambat.
                </p>
                <p className="text-red-600 text-sm">
                  Segera lakukan pembayaran untuk menghindari denda bertambah.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white rounded-lg p-6 border border-gray-200 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Cari nama kos, kamar, atau bulan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-900 transition-colors"
                />
              </div>
            </div>

            {/* Filter Buttons */}
            <div className="flex gap-2 flex-wrap">
              {[
                { value: 'semua', label: 'Semua', icon: <Filter size={16} /> },
                { value: 'belum_lunas', label: 'Belum Lunas', icon: <Clock size={16} /> },
                { value: 'lunas', label: 'Lunas', icon: <CheckCircle size={16} /> },
                { value: 'terlambat', label: 'Terlambat', icon: <AlertCircle size={16} /> }
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  className={`px-4 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors ${
                    filter === item.value
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tagihan List */}
        {filteredTagihan.length === 0 ? (
          <div className="bg-white rounded-lg p-12 border border-gray-200 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="text-gray-400" size={40} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Tidak Ada Tagihan</h3>
            <p className="text-gray-600">
              {searchTerm || filter !== 'semua' 
                ? 'Tidak ditemukan tagihan sesuai pencarian atau filter.'
                : 'Anda belum memiliki tagihan.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTagihan.map((item) => (
              <div
                key={item.id_tagihan}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-gray-300 transition-colors"
              >
                <div className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    {/* Kos Info */}
                    <div className="flex-1">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="flex-shrink-0 w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center">
                          <Home className="text-gray-600" size={24} />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-gray-900 mb-1">{item.nama_kos}</h3>
                          <div className="flex items-center gap-2 text-gray-600">
                            <span className="font-medium">Kamar {item.nomor_kamar}</span>
                            <span>•</span>
                            <span>
                              {typeof item.bulan === 'number' 
                                ? ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                                   'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][item.bulan - 1] || item.bulan
                                : item.bulan} {item.tahun}
                            </span>
                          </div>
                        </div>
                        {getStatusBadge(item.status_pembayaran)}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {/* Jumlah Tagihan */}
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Tagihan Bulanan</p>
                          <p className="text-lg font-semibold text-gray-900">{formatRupiah(item.jumlah_tagihan || 0)}</p>
                        </div>

                        {/* Denda */}
                        {item.denda > 0 && (
                          <div>
                            <p className="text-sm text-red-500 mb-1">Denda Keterlambatan</p>
                            <p className="text-lg font-semibold text-red-600">{formatRupiah(item.denda)}</p>
                          </div>
                        )}

                        {/* Total */}
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Total Bayar</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {formatRupiah(item.total_tagihan || (item.jumlah_tagihan || 0) + (item.denda || 0))}
                          </p>
                        </div>

                        {/* Jatuh Tempo */}
                        <div>
                          <p className="text-sm text-gray-500 mb-1">
                            <Calendar size={14} className="inline mr-1" />
                            Jatuh Tempo
                          </p>
                          <p className="text-sm font-medium text-gray-700">{formatDate(item.tanggal_jatuh_tempo)}</p>
                        </div>
                      </div>

                      {/* Payment Info (if paid) */}
                      {item.status_pembayaran === 'lunas' && item.tanggal_pembayaran && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-gray-500">Dibayar pada:</span>
                            <span className="font-medium text-gray-700">{formatDate(item.tanggal_pembayaran)}</span>
                            {item.metode_pembayaran && (
                              <>
                                <span className="text-gray-400">via</span>
                                <span className="font-medium text-gray-700">{item.metode_pembayaran}</span>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex lg:flex-col gap-3">
                      <button
                        onClick={() => handleDetail(item.id_tagihan)}
                        className="flex-1 lg:flex-none px-6 py-3 bg-white border border-gray-300 text-gray-900 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                      >
                        <Eye size={18} />
                        Detail
                      </button>
                      
                      {item.status_pembayaran !== 'lunas' && item.status_pembayaran !== 'menunggu_konfirmasi' && (
                        <button
                          onClick={() => handleBayar(item.id_tagihan)}
                          className="flex-1 lg:flex-none px-6 py-3 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                        >
                          <CreditCard size={18} />
                          Bayar Sekarang
                        </button>
                      )}

                      {item.status_pembayaran === 'lunas' && (
                        <button
                          className="flex-1 lg:flex-none px-6 py-3 bg-white border border-gray-300 text-gray-900 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                        >
                          <Download size={18} />
                          Unduh Bukti
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Upload Bukti Pembayaran */}
      {showUploadModal && selectedTagihan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border border-gray-200 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <Upload size={20} className="text-gray-600" />
                Upload Bukti Pembayaran
              </h3>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedTagihan(null);
                  setImageFile(null);
                  setImagePreview(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {/* Tagihan Info */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold text-gray-800 mb-2">Detail Tagihan</h4>
                <div className="space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Kos:</span> {selectedTagihan.nama_kos || '-'}</p>
                  <p><span className="font-medium">Kamar:</span> {selectedTagihan.nomor_kamar || '-'}</p>
                  <p><span className="font-medium">Total:</span> {formatRupiah(selectedTagihan.total_tagihan || selectedTagihan.jumlah_tagihan || 0)}</p>
                </div>
              </div>

              {/* Upload Area */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Foto Bukti Pembayaran <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-500 transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="bukti-upload"
                    required
                  />
                  <label htmlFor="bukti-upload" className="cursor-pointer">
                    {imagePreview ? (
                      <div>
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="max-h-64 mx-auto rounded-lg mb-3"
                        />
                        <p className="text-sm text-blue-600 font-semibold">Klik untuk ganti foto</p>
                      </div>
                    ) : (
                      <div>
                        <ImageIcon size={48} className="mx-auto text-gray-400 mb-3" />
                        <p className="text-gray-600 font-semibold mb-1">Klik untuk upload foto</p>
                        <p className="text-sm text-gray-500">PNG, JPG, atau JPEG (Max 5MB)</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setSelectedTagihan(null);
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  disabled={uploading}
                >
                  Batal
                </button>
                <button
                  onClick={handleSubmitBukti}
                  disabled={uploading || !imageFile}
                  className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Mengupload...
                    </>
                  ) : (
                    <>
                      <Upload size={18} />
                      Upload Bukti
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Tagihan */}
      {showDetailModal && detailTagihan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border border-gray-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <Eye size={20} className="text-gray-600" />
                Detail Tagihan
              </h3>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setDetailTagihan(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {/* Tagihan Info */}
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Kos</p>
                    <p className="font-semibold text-gray-800">{detailTagihan.nama_kos || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Kamar</p>
                    <p className="font-semibold text-gray-800">{detailTagihan.nomor_kamar || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Jenis Tagihan</p>
                    <p className="font-semibold text-gray-800 capitalize">
                      {detailTagihan.jenis_tagihan_list && detailTagihan.jenis_tagihan_list.length > 0
                        ? detailTagihan.jenis_tagihan_list.map(j => j.replace(/_/g, ' ')).join(', ')
                        : detailTagihan.jenis_tagihan?.replace(/_/g, ' ') || 'Tagihan Bulanan'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Status</p>
                    {getStatusBadge(detailTagihan.status_pembayaran || detailTagihan.status_tagihan)}
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Tanggal Terbit</p>
                    <p className="font-semibold text-gray-800">{formatDate(detailTagihan.tanggal_terbit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Jatuh Tempo</p>
                    <p className="font-semibold text-gray-800">{formatDate(detailTagihan.tanggal_jatuh_tempo)}</p>
                  </div>
                  {/* Show detail tagihan if merged */}
                  {detailTagihan.detail_tagihan && detailTagihan.detail_tagihan.length > 0 && (
                    <div className="col-span-2 mb-4">
                      <p className="text-sm text-gray-500 mb-2">Detail Tagihan:</p>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                        {detailTagihan.detail_tagihan.map((detail, idx) => {
                          const isDendaDeposit = detail.jenis_tagihan === 'denda' && detail.metode_pembayaran_denda === 'deposit';
                          return (
                            <div key={idx} className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                              <div>
                                <p className="font-medium text-gray-800 capitalize">
                                  {detail.jenis_tagihan?.replace(/_/g, ' ') || 'Tagihan'}
                                  {isDendaDeposit && (
                                    <span className="ml-2 text-xs text-green-600 font-semibold">(Lunas - Deposit)</span>
                                  )}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-gray-900">
                                  {formatRupiah(detail.jumlah_tagihan)}
                                </p>
                                {detail.denda > 0 && (
                                  <p className={`text-sm ${isDendaDeposit ? 'text-green-600' : 'text-red-600'}`}>
                                    Denda: {formatRupiah(detail.denda)}
                                    {isDendaDeposit && ' (Sudah dibayar dengan deposit)'}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Tagihan Dasar</p>
                    <p className="font-semibold text-gray-800">{formatRupiah(detailTagihan.jumlah_tagihan || 0)}</p>
                  </div>
                  {detailTagihan.denda > 0 && (
                    <div>
                      <p className="text-sm text-red-500 mb-1">Total Denda</p>
                      <p className="font-semibold text-red-600">{formatRupiah(detailTagihan.denda)}</p>
                    </div>
                  )}
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500 mb-1">Total yang Harus Dibayar</p>
                    <p className="font-semibold text-blue-600 text-xl">
                      {formatRupiah(detailTagihan.total_tagihan || 0)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Foto Bukti Pembayaran */}
              {detailTagihan.foto_bukti_pembayaran ? (
                <div className="mt-6">
                  <h4 className="font-semibold text-gray-800 mb-3">Bukti Pembayaran</h4>
                  <div className="border-2 border-gray-200 rounded-xl p-4 bg-gray-50">
                    <img
                      src={detailTagihan.foto_bukti_pembayaran}
                      alt="Bukti Pembayaran"
                      className="max-w-full h-auto rounded-lg mx-auto"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/400x300?text=Gambar+Tidak+Ditemukan';
                      }}
                    />
                    {detailTagihan.tanggal_pembayaran && (
                      <p className="text-sm text-gray-500 mt-3 text-center">
                        Dibayar pada: {formatDate(detailTagihan.tanggal_pembayaran)}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
                  <AlertCircle className="mx-auto text-yellow-600 mb-2" size={24} />
                  <p className="text-sm text-yellow-700">Belum ada bukti pembayaran</p>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setDetailTagihan(null);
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
    </div>
  );
};

export default TagihanPage;