import React, { useState, useEffect } from 'react';
import { Home, MapPin, Edit, Send, Clock, XCircle, CheckCircle, Loader2, X, Image as ImageIcon, Upload, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { getUserData } from '../../utils/authUtils';

const DaftarKosPage = () => {
  const [pendaftaranList, setPendaftaranList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPendaftaran, setSelectedPendaftaran] = useState(null);
  const [userData, setUserData] = useState(null);
  const [formData, setFormData] = useState({
    nama_pemilik: '',
    nama_kos: '',
    alamat_lengkap: '',
    kota: '',
    provinsi: '',
    catatan: '',
    fasilitas_umum: ''
  });
  const [fotoKosFile, setFotoKosFile] = useState(null);
  const [fotoKosPreview, setFotoKosPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [resubmitting, setResubmitting] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        window.location.href = '/login';
        return;
      }

      // Get user data for auto-filling nama_pemilik
      const user = await getUserData();
      if (user) {
        setUserData(user);
      }

      await fetchPendaftaranList(session.user.id);
    } catch (err) {
      console.error('Auth error:', err);
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  const fetchPendaftaranList = async (supabaseUserId) => {
    try {
      setLoading(true);
      const API_URL = 'https://clarenceapi.smartkos.com/api';
      const response = await fetch(`${API_URL}/otp/pendaftaran-kos/my-all-status?supabase_user_id=${supabaseUserId}`);
      
      if (response.ok) {
        const data = await response.json();
        // Filter hanya yang pending atau rejected
        const filtered = Array.isArray(data) 
          ? data.filter(p => p.status_verifikasi === 'pending' || p.status_verifikasi === 'rejected')
          : [];
        setPendaftaranList(filtered);
      } else {
        setError('Gagal mengambil data pendaftaran');
      }
    } catch (err) {
      console.error('Error fetching pendaftaran list:', err);
      setError('Terjadi kesalahan saat mengambil data');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (pendaftaran) => {
    setSelectedPendaftaran(pendaftaran);
    // Auto-fill nama_pemilik from logged-in user data
    const namaPemilik = userData?.nama_pengguna || pendaftaran.nama_pemilik || '';
    setFormData({
      nama_pemilik: namaPemilik,
      nama_kos: pendaftaran.nama_kos || '',
      alamat_lengkap: pendaftaran.alamat_lengkap || '',
      kota: pendaftaran.kota || '',
      provinsi: pendaftaran.provinsi || '',
      catatan: pendaftaran.catatan || '',
      fasilitas_umum: pendaftaran.fasilitas_umum || ''
    });
    
    // Set foto preview jika ada
    if (pendaftaran.foto_kos) {
      setFotoKosPreview(pendaftaran.foto_kos);
    } else {
      setFotoKosPreview(null);
    }
    setFotoKosFile(null);
    setErrors({});
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedPendaftaran(null);
    setFormData({
      nama_pemilik: '',
      nama_kos: '',
      alamat_lengkap: '',
      kota: '',
      provinsi: '',
      catatan: '',
      fasilitas_umum: ''
    });
    setFotoKosFile(null);
    setFotoKosPreview(null);
    setErrors({});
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

  const handleFotoKosChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoKosFile(file);
      setFotoKosPreview(URL.createObjectURL(file));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Nama pemilik diambil otomatis dari user data, jadi validasi hanya jika kosong (seharusnya tidak terjadi)
    if (!formData.nama_pemilik.trim()) {
      // Jika masih kosong, coba ambil dari userData
      if (userData?.nama_pengguna) {
        setFormData(prev => ({ ...prev, nama_pemilik: userData.nama_pengguna }));
      } else {
        newErrors.nama_pemilik = 'Nama pemilik wajib diisi';
      }
    }

    if (!formData.nama_kos.trim()) {
      newErrors.nama_kos = 'Nama kos wajib diisi';
    }

    if (!formData.alamat_lengkap.trim()) {
      newErrors.alamat_lengkap = 'Alamat lengkap wajib diisi';
    }

    if (!formData.kota.trim()) {
      newErrors.kota = 'Kota wajib diisi';
    }

    if (!formData.provinsi.trim()) {
      newErrors.provinsi = 'Provinsi wajib diisi';
    }

    if (!formData.fasilitas_umum.trim()) {
      newErrors.fasilitas_umum = 'Fasilitas umum wajib diisi';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setSubmitting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const API_URL = 'https://clarenceapi.smartkos.com/api';

      // Compress foto if exists
      let fotoKosBase64 = undefined;
      if (fotoKosFile) {
        // New file selected, compress it
        fotoKosBase64 = await compressImage(fotoKosFile);
      } else if (fotoKosPreview === null) {
        // User removed the photo (clicked X button), send null to delete it
        fotoKosBase64 = null;
      } else if (fotoKosPreview && fotoKosPreview.startsWith('data:image')) {
        // Preview exists and is base64 (from database or previous upload), use it
        fotoKosBase64 = fotoKosPreview;
      } else if (selectedPendaftaran?.foto_kos) {
        // No preview but we have original from database, keep it
        fotoKosBase64 = selectedPendaftaran.foto_kos;
      }

      // Build request body - always include all fields
      // Ensure nama_pemilik is always from userData if available
      const namaPemilikFinal = formData.nama_pemilik || userData?.nama_pengguna || '';
      const requestBody = {
        nama_pemilik: namaPemilikFinal,
        nama_kos: formData.nama_kos || '',
        alamat_lengkap: formData.alamat_lengkap || '',
        kota: formData.kota || '',
        provinsi: formData.provinsi || '',
        catatan: formData.catatan || null,
        fasilitas_umum: formData.fasilitas_umum || null
      };

      // Always include foto_kos if we have a value (null, base64, or undefined)
      if (fotoKosBase64 !== undefined) {
        requestBody.foto_kos = fotoKosBase64;
      }

      const response = await fetch(
        `${API_URL}/otp/pendaftaran-kos/${selectedPendaftaran.id_pendaftaran}?supabase_user_id=${session.user.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengupdate pendaftaran');
      }

      alert('Pendaftaran kos berhasil diupdate!');
      
      // Refresh list to ensure we have latest data from database
      await fetchPendaftaranList(session.user.id);
      
      // Close modal after data is refreshed
      closeEditModal();
    } catch (err) {
      console.error('Error updating pendaftaran:', err);
      alert(err.message || 'Terjadi kesalahan saat mengupdate pendaftaran');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmit = async (idPendaftaran) => {
    if (!window.confirm('Apakah Anda yakin ingin mengajukan ulang pendaftaran ini ke admin?')) {
      return;
    }

    try {
      setResubmitting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const API_URL = 'https://clarenceapi.smartkos.com/api';

      const response = await fetch(
        `${API_URL}/otp/pendaftaran-kos/${idPendaftaran}/resubmit?supabase_user_id=${session.user.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengajukan ulang pendaftaran');
      }

      alert('Pendaftaran kos berhasil diajukan ulang ke admin!');
      await fetchPendaftaranList(session.user.id);
    } catch (err) {
      console.error('Error resubmitting pendaftaran:', err);
      alert(err.message || 'Terjadi kesalahan saat mengajukan ulang pendaftaran');
    } finally {
      setResubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
          <Clock size={14} />
          Menunggu Approval
        </span>
      );
    } else if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
          <XCircle size={14} />
          Ditolak
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
          <CheckCircle size={14} />
          Disetujui
        </span>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" />
          <p className="text-gray-600">Memuat halaman...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 md:py-8 px-3 sm:px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2 flex items-center gap-2 sm:gap-3">
            <Home className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-blue-500" />
            Daftar Kos Menunggu Approval
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Kelola pendaftaran kos Anda yang sedang menunggu persetujuan atau ditolak oleh admin
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={() => setError('')}
              className="text-red-600 hover:text-red-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* List Pendaftaran */}
        {pendaftaranList.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <Home className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Tidak Ada Pendaftaran</h3>
            <p className="text-gray-600 mb-4">
              Anda belum memiliki pendaftaran kos yang sedang menunggu approval atau ditolak.
            </p>
            <a
              href="/user/pendaftaranKos"
              className="inline-block px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              Daftarkan Kos Baru
            </a>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pendaftaranList.map((pendaftaran) => (
              <div
                key={pendaftaran.id_pendaftaran}
                className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition"
              >
                {/* Foto Kos */}
                {pendaftaran.foto_kos && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={pendaftaran.foto_kos}
                      alt={pendaftaran.nama_kos}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-4 sm:p-5">
                  {/* Status Badge */}
                  <div className="mb-3">
                    {getStatusBadge(pendaftaran.status_verifikasi)}
                  </div>

                  {/* Nama Kos */}
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 line-clamp-1">
                    {pendaftaran.nama_kos}
                  </h3>

                  {/* Alamat */}
                  <div className="flex items-start gap-2 mb-3 text-sm text-gray-600">
                    <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="line-clamp-2">{pendaftaran.alamat_lengkap}</p>
                      <p className="mt-1">
                        {pendaftaran.kota}, {pendaftaran.provinsi}
                      </p>
                    </div>
                  </div>

                  {/* Catatan Penolakan */}
                  {pendaftaran.status_verifikasi === 'rejected' && pendaftaran.catatan_penolakan && (
                    <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-xs font-medium text-red-800 mb-1">Alasan Penolakan:</p>
                      <p className="text-xs text-red-700">{pendaftaran.catatan_penolakan}</p>
                    </div>
                  )}

                  {/* Tanggal */}
                  <p className="text-xs text-gray-500 mb-4">
                    Didaftarkan: {new Date(pendaftaran.created_at).toLocaleDateString('id-ID', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(pendaftaran)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm"
                    >
                      <Edit size={16} />
                      Edit
                    </button>
                    {pendaftaran.status_verifikasi === 'rejected' && (
                      <button
                        onClick={() => handleResubmit(pendaftaran.id_pendaftaran)}
                        disabled={resubmitting}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition text-sm disabled:opacity-50"
                      >
                        {resubmitting ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Send size={16} />
                        )}
                        Resubmit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && selectedPendaftaran && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center z-10">
                <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <Edit className="w-5 h-5 text-blue-500" />
                  Edit Pendaftaran Kos
                </h2>
                <button
                  onClick={closeEditModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdate} className="p-6 space-y-4">
                {/* Foto Kos */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <ImageIcon className="w-4 h-4 inline mr-2" />
                    Foto Kos (Opsional)
                  </label>
                  {fotoKosPreview ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <img
                          src={fotoKosPreview}
                          alt="Preview Foto Kos"
                          className="w-full h-64 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFotoKosFile(null);
                            // If preview is from URL.createObjectURL, revoke it
                            if (fotoKosPreview && fotoKosPreview.startsWith('blob:')) {
                              URL.revokeObjectURL(fotoKosPreview);
                            }
                            // Clear preview - this means user wants to remove the photo
                            setFotoKosPreview(null);
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <label className="block text-center">
                        <span className="inline-block px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer transition text-sm">
                          <Upload size={16} className="inline mr-2" />
                          Ganti Foto
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFotoKosChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="block">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition cursor-pointer">
                        <ImageIcon className="mx-auto text-gray-400 mb-3" size={48} />
                        <p className="text-gray-600 mb-2">Klik untuk upload foto kos</p>
                        <p className="text-sm text-gray-500">Format: JPG, PNG (Maks. 5MB)</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFotoKosChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Nama Pemilik */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Pemilik <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="nama_pemilik"
                    value={formData.nama_pemilik}
                    onChange={handleChange}
                    readOnly
                    className={`w-full px-4 py-2 border rounded-lg bg-gray-50 cursor-not-allowed ${
                      errors.nama_pemilik ? 'border-red-500' : 'border-gray-300'
                    }`}
                    title="Nama pemilik diambil otomatis dari data akun Anda"
                  />
                  {errors.nama_pemilik && (
                    <p className="mt-1 text-sm text-red-600">{errors.nama_pemilik}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">Nama pemilik diambil otomatis dari data akun Anda</p>
                </div>

                {/* Nama Kos */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Kos <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="nama_kos"
                    value={formData.nama_kos}
                    onChange={handleChange}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.nama_kos ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.nama_kos && (
                    <p className="mt-1 text-sm text-red-600">{errors.nama_kos}</p>
                  )}
                </div>

                {/* Alamat Lengkap */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat Lengkap <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="alamat_lengkap"
                    value={formData.alamat_lengkap}
                    onChange={handleChange}
                    rows={3}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.alamat_lengkap ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.alamat_lengkap && (
                    <p className="mt-1 text-sm text-red-600">{errors.alamat_lengkap}</p>
                  )}
                </div>

                {/* Kota dan Provinsi */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kota <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="kota"
                      value={formData.kota}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                        errors.kota ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.kota && (
                      <p className="mt-1 text-sm text-red-600">{errors.kota}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Provinsi <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="provinsi"
                      value={formData.provinsi}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                        errors.provinsi ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.provinsi && (
                      <p className="mt-1 text-sm text-red-600">{errors.provinsi}</p>
                    )}
                  </div>
                </div>

                {/* Fasilitas Umum */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fasilitas Umum <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="fasilitas_umum"
                    value={formData.fasilitas_umum}
                    onChange={handleChange}
                    rows={4}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.fasilitas_umum ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.fasilitas_umum && (
                    <p className="mt-1 text-sm text-red-600">{errors.fasilitas_umum}</p>
                  )}
                </div>

                {/* Catatan */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catatan (Opsional)
                  </label>
                  <textarea
                    name="catatan"
                    value={formData.catatan}
                    onChange={handleChange}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <CheckCircle size={16} />
                        Simpan Perubahan
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DaftarKosPage;

