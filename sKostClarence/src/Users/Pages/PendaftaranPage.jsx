import React, { useState, useEffect } from 'react';
import { Home, MapPin, User, FileText, Loader2, CheckCircle, AlertCircle, X, Image as ImageIcon, Upload } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { getUserData } from '../../utils/authUtils';

const PendaftaranPage = () => {
  const [formData, setFormData] = useState({
    nama_pemilik: '',
    nama_kos: '',
    alamat_lengkap: '',
    kota: '',
    provinsi: '',
    catatan: '',
    fasilitas_umum: ''
  });
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState({});
  const [myPendaftaran, setMyPendaftaran] = useState(null);
  const [fotoKosFile, setFotoKosFile] = useState(null);
  const [fotoKosPreview, setFotoKosPreview] = useState(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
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
      
      // Pre-fill nama_pemilik dengan nama user
      setFormData(prev => ({
        ...prev,
        nama_pemilik: user.nama_pengguna || ''
      }));

      // Fetch my pendaftaran status
      await fetchMyPendaftaranStatus(session.user.id);
    } catch (err) {
      console.error('Auth error:', err);
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  const fetchMyPendaftaranStatus = async (supabaseUserId) => {
    try {
      const API_URL = 'https://clarenceapi.smartkos.com/api';
      const response = await fetch(`${API_URL}/otp/pendaftaran-kos/my-all-status?supabase_user_id=${supabaseUserId}`);
      if (response.ok) {
        const data = await response.json();
        // Get the most recent pendaftaran (could be pending, approved, or rejected)
        if (Array.isArray(data) && data.length > 0) {
          // Sort by created_at descending to get the latest
          const sorted = data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          setMyPendaftaran(sorted[0]);
        } else if (data && !Array.isArray(data)) {
          setMyPendaftaran(data);
        }
      }
    } catch (err) {
      console.error('Error fetching pendaftaran status:', err);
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
          
          console.log(`Image compressed: ${Math.round(base64.length / 1024)}KB base64`);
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
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.nama_pemilik.trim()) {
      newErrors.nama_pemilik = 'Nama pemilik wajib diisi';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    try {
      setSubmitting(true);
      
      // Get Supabase session for authentication
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const API_URL = 'https://clarenceapi.smartkos.com/api';

      // Compress foto if exists
      let fotoKosBase64 = null;
      if (fotoKosFile) {
        fotoKosBase64 = await compressImage(fotoKosFile);
      }

      // Use Supabase-compatible endpoint
      const response = await fetch(`${API_URL}/pendaftaran-kos/otp?supabase_user_id=${session.user.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nama_pemilik: formData.nama_pemilik,
          nama_kos: formData.nama_kos,
          alamat_lengkap: formData.alamat_lengkap,
          kota: formData.kota,
          provinsi: formData.provinsi,
          catatan: formData.catatan || null,
          fasilitas_umum: formData.fasilitas_umum || null,
          foto_kos: fotoKosBase64,
          supabase_user_id: session.user.id
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal mendaftarkan kos');
      }

      setSuccess(true);
      // Reset form
      setFormData({
        nama_pemilik: userData.nama_pengguna || '',
        nama_kos: '',
        alamat_lengkap: '',
        kota: '',
        provinsi: '',
        catatan: '',
        fasilitas_umum: ''
      });
      
      // Reset foto
      setFotoKosFile(null);
      if (fotoKosPreview) {
        URL.revokeObjectURL(fotoKosPreview);
      }
      setFotoKosPreview(null);

      // Refresh pendaftaran status
      if (session) {
        await fetchMyPendaftaranStatus(session.user.id);
      }

      // Hide success message after 5 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 5000);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat mendaftarkan kos');
      console.error('Error submitting form:', err);
    } finally {
      setSubmitting(false);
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
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-4 sm:mb-6 md:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2 flex items-center gap-2 sm:gap-3">
            <Home className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-blue-500" />
            Daftarkan Kos
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Isi formulir di bawah ini untuk mendaftarkan kos Anda. Data akan diverifikasi oleh admin.
          </p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-green-800 mb-1">Berhasil!</h3>
              <p className="text-sm text-green-700">
                Pendaftaran kos Anda berhasil dikirim. Tim admin akan memverifikasi data Anda.
              </p>
            </div>
            <button
              onClick={() => setSuccess(false)}
              className="text-green-600 hover:text-green-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-800 mb-1">Error</h3>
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

        {/* Status Pendaftaran */}
        {myPendaftaran && (
          <div className={`mb-6 border rounded-lg p-4 ${
            myPendaftaran.status_verifikasi === 'approved' 
              ? 'bg-green-50 border-green-200' 
              : myPendaftaran.status_verifikasi === 'rejected'
              ? 'bg-red-50 border-red-200'
              : 'bg-yellow-50 border-yellow-200'
          }`}>
            <div className="flex items-start gap-3">
              {myPendaftaran.status_verifikasi === 'approved' ? (
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              ) : myPendaftaran.status_verifikasi === 'rejected' ? (
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              ) : (
                <Loader2 className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5 animate-spin" />
              )}
              <div className="flex-1">
                <h3 className={`font-semibold mb-1 ${
                  myPendaftaran.status_verifikasi === 'approved' 
                    ? 'text-green-800' 
                    : myPendaftaran.status_verifikasi === 'rejected'
                    ? 'text-red-800'
                    : 'text-yellow-800'
                }`}>
                  {myPendaftaran.status_verifikasi === 'approved' 
                    ? 'Pendaftaran Disetujui' 
                    : myPendaftaran.status_verifikasi === 'rejected'
                    ? 'Pendaftaran Ditolak'
                    : 'Pendaftaran Sedang Diverifikasi'}
                </h3>
                <p className={`text-sm mb-2 ${
                  myPendaftaran.status_verifikasi === 'approved' 
                    ? 'text-green-700' 
                    : myPendaftaran.status_verifikasi === 'rejected'
                    ? 'text-red-700'
                    : 'text-yellow-700'
                }`}>
                  <strong>Nama Kos:</strong> {myPendaftaran.nama_kos}
                </p>
                {myPendaftaran.status_verifikasi === 'rejected' && myPendaftaran.catatan_penolakan && (
                  <div className="mt-3 p-3 bg-white rounded border border-red-200">
                    <p className="text-sm font-medium text-red-800 mb-1">Alasan Penolakan:</p>
                    <p className="text-sm text-red-700">{myPendaftaran.catatan_penolakan}</p>
                  </div>
                )}
                {myPendaftaran.status_verifikasi === 'rejected' && (
                  <p className="text-xs text-red-600 mt-2">
                    Anda dapat memperbaiki aplikasi dan mengajukan ulang dengan mengisi formulir di bawah.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-4 sm:p-5 md:p-6 space-y-4 sm:space-y-5 md:space-y-6">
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
                      if (fotoKosPreview) {
                        URL.revokeObjectURL(fotoKosPreview);
                      }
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
            <p className="mt-1 text-xs text-gray-500">
              Upload foto kos Anda untuk membantu admin dalam proses verifikasi
            </p>
          </div>

          {/* Nama Pemilik */}
          <div>
            <label htmlFor="nama_pemilik" className="block text-sm font-medium text-gray-700 mb-2">
              <User className="w-4 h-4 inline mr-2" />
              Nama Pemilik <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="nama_pemilik"
              name="nama_pemilik"
              value={formData.nama_pemilik}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.nama_pemilik ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Masukkan nama pemilik"
            />
            {errors.nama_pemilik && (
              <p className="mt-1 text-sm text-red-600">{errors.nama_pemilik}</p>
            )}
          </div>

          {/* Nama Kos */}
          <div>
            <label htmlFor="nama_kos" className="block text-sm font-medium text-gray-700 mb-2">
              <Home className="w-4 h-4 inline mr-2" />
              Nama Kos <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="nama_kos"
              name="nama_kos"
              value={formData.nama_kos}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.nama_kos ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Contoh: Kos Sejahtera, Kost Mawar, dll"
            />
            {errors.nama_kos && (
              <p className="mt-1 text-sm text-red-600">{errors.nama_kos}</p>
            )}
          </div>

          {/* Alamat Lengkap */}
          <div>
            <label htmlFor="alamat_lengkap" className="block text-sm font-medium text-gray-700 mb-2">
              <MapPin className="w-4 h-4 inline mr-2" />
              Alamat Lengkap <span className="text-red-500">*</span>
            </label>
            <textarea
              id="alamat_lengkap"
              name="alamat_lengkap"
              value={formData.alamat_lengkap}
              onChange={handleChange}
              rows={3}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.alamat_lengkap ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Masukkan alamat lengkap kos (jalan, nomor, RT/RW, dll)"
            />
            {errors.alamat_lengkap && (
              <p className="mt-1 text-sm text-red-600">{errors.alamat_lengkap}</p>
            )}
          </div>

          {/* Kota dan Provinsi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="kota" className="block text-sm font-medium text-gray-700 mb-2">
                Kota <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="kota"
                name="kota"
                value={formData.kota}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.kota ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Contoh: Jakarta, Bandung, Surabaya"
              />
              {errors.kota && (
                <p className="mt-1 text-sm text-red-600">{errors.kota}</p>
              )}
            </div>

            <div>
              <label htmlFor="provinsi" className="block text-sm font-medium text-gray-700 mb-2">
                Provinsi <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="provinsi"
                name="provinsi"
                value={formData.provinsi}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.provinsi ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Contoh: DKI Jakarta, Jawa Barat"
              />
              {errors.provinsi && (
                <p className="mt-1 text-sm text-red-600">{errors.provinsi}</p>
              )}
            </div>
          </div>

          {/* Fasilitas Umum */}
          <div>
            <label htmlFor="fasilitas_umum" className="block text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 inline mr-2" />
              Fasilitas Umum <span className="text-red-500">*</span>
            </label>
            <textarea
              id="fasilitas_umum"
              name="fasilitas_umum"
              value={formData.fasilitas_umum}
              onChange={handleChange}
              rows={4}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.fasilitas_umum ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Masukkan fasilitas umum yang tersedia di kos (contoh: WiFi, Parkir, Dapur, Ruang Tamu, dll). Pisahkan dengan koma atau baris baru."
            />
            {errors.fasilitas_umum && (
              <p className="mt-1 text-sm text-red-600">{errors.fasilitas_umum}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Daftarkan semua fasilitas umum yang tersedia di kos Anda
            </p>
          </div>

          {/* Catatan */}
          <div>
            <label htmlFor="catatan" className="block text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 inline mr-2" />
              Catatan (Opsional)
            </label>
            <textarea
              id="catatan"
              name="catatan"
              value={formData.catatan}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Tambahkan catatan atau informasi tambahan tentang kos Anda (aturan, dll)"
            />
            <p className="mt-1 text-xs text-gray-500">
              Informasi tambahan yang mungkin berguna untuk admin saat verifikasi
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-medium py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  Daftarkan Kos
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  nama_pemilik: userData?.nama_pengguna || '',
                  nama_kos: '',
                  alamat_lengkap: '',
                  kota: '',
                  provinsi: '',
                  catatan: '',
                  fasilitas_umum: ''
                });
                setErrors({});
                setError('');
              }}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition text-sm sm:text-base"
            >
              Reset
            </button>
          </div>
        </form>

        {/* Info Box */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-800 mb-2">Informasi Penting</h3>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Pastikan semua data yang Anda masukkan akurat dan benar</li>
            <li>Data akan diverifikasi oleh admin sebelum disetujui</li>
            <li>Anda akan mendapat notifikasi setelah verifikasi selesai</li>
            <li>Status pendaftaran dapat dilihat di halaman dashboard</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PendaftaranPage;
