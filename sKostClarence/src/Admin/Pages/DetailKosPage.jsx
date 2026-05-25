import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, MapPin, Home, DollarSign, Users, 
  Phone, Mail, Wifi, Car, UtensilsCrossed, 
  Shirt, Wind, Dumbbell, CheckCircle, XCircle, Clock,
  Image as ImageIcon, Upload, X, Loader2
} from "lucide-react";
import { supabase } from "../../supabaseConfig";
import { getUserData } from "../../utils/authUtils";

export default function DetailKosPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userData, setUserData] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [fotoKosFile, setFotoKosFile] = useState(null);
  const [fotoKosPreview, setFotoKosPreview] = useState(null);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [showFotoModal, setShowFotoModal] = useState(false);

  useEffect(() => {
    console.log('ID from params:', id); // Debug log
    
    // Jangan fetch kalau id undefined
    if (!id || id === 'undefined') {
      setError('ID tidak valid');
      setLoading(false);
      return;
    }
    
    checkUserAndFetchDetail();
  }, [id]);

  // Check if user is owner after detail and userData are set
  useEffect(() => {
    if (detail && userData && detail.id_pemilik === userData.id_pengguna) {
      setIsOwner(true);
    }
  }, [detail, userData]);

  const checkUserAndFetchDetail = async () => {
    try {
      // Check if user is logged in (for owner access)
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        try {
          const user = await getUserData();
          if (user) {
            setUserData(user);
          }
        } catch (userErr) {
          console.log('Error getting user data:', userErr);
        }
      }
    } catch (err) {
      console.log('No user session or error:', err);
    }
    
    await fetchDetail();
  };

  const fetchDetail = async () => {
    if (!id || id === 'undefined') {
      setError('ID tidak valid');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching detail for ID:', id); // Debug log
      
      const res = await fetch(`https://clarenceapi.smartkos.com/api/pendaftaran-kos/${id}`);
      
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      
      const data = await res.json();
      console.log('Detail data:', data); // Debug log
      
      // Backend returns object directly, not wrapped in { data: {...} }
      setDetail(data);
      
      // Set foto preview if exists
      if (data.foto_kos) {
        setFotoKosPreview(data.foto_kos);
      }
      
      setError("");
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || "Gagal mengambil detail pendaftaran");
    } finally {
      setLoading(false);
    }
  };

  const getFasilitasIcon = (fasilitas) => {
    const icons = {
      wifi: <Wifi size={18} />,
      parkir: <Car size={18} />,
      dapur: <UtensilsCrossed size={18} />,
      laundry: <Shirt size={18} />,
      ac: <Wind size={18} />,
      gym: <Dumbbell size={18} />
    };
    return icons[fasilitas] || <CheckCircle size={18} />;
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: "bg-yellow-100", text: "text-yellow-800", icon: Clock, label: "Menunggu Verifikasi" },
      approved: { bg: "bg-green-100", text: "text-green-800", icon: CheckCircle, label: "Disetujui" },
      rejected: { bg: "bg-red-100", text: "text-red-800", icon: XCircle, label: "Ditolak" }
    };
    
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    
    return (
      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg ${badge.bg} ${badge.text}`}>
        <Icon size={20} />
        <span className="font-semibold">{badge.label}</span>
      </div>
    );
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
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

  const handleUploadFotoKos = async () => {
    if (!fotoKosFile) {
      alert('Silakan pilih foto terlebih dahulu');
      return;
    }

    try {
      setUploadingFoto(true);
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        alert('Session expired. Silakan login kembali.');
        return;
      }

      // Compress image
      const compressedImage = await compressImage(fotoKosFile);

      // Update foto_kos
      const response = await fetch(
        `https://clarenceapi.smartkos.com/api/otp/pendaftaran-kos/${id}/informasi?supabase_user_id=${session.user.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            foto_kos: compressedImage
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Gagal mengupload foto');
      }

      alert('Foto kos berhasil diupload!');
      setFotoKosFile(null);
      await fetchDetail(); // Refresh detail
    } catch (err) {
      console.error('Error uploading foto:', err);
      alert(err.message || 'Gagal mengupload foto kos');
    } finally {
      setUploadingFoto(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto">
          <p className="text-gray-500">Loading detail...</p>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error || "Data tidak ditemukan"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft size={20} />
            <span>Kembali</span>
          </button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">{detail.nama_kos}</h1>
              <p className="text-gray-600 mt-1">Detail Pendaftaran Kos</p>
            </div>
            {getStatusBadge(detail.status_verifikasi)}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Foto Kos */}
            {detail.foto_kos && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Foto Kos</h2>
                <div className="relative">
                  <img
                    src={detail.foto_kos}
                    alt="Foto Kos"
                    className="w-full h-64 object-cover rounded-lg cursor-pointer"
                    onClick={() => setShowFotoModal(true)}
                  />
                </div>
              </div>
            )}

            {/* Informasi Dasar */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Informasi Dasar</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="text-blue-500 flex-shrink-0 mt-1" size={20} />
                  <div>
                    <p className="font-semibold text-gray-700">Alamat Lengkap</p>
                    <p className="text-gray-600">{detail.alamat_lengkap}</p>
                    <p className="text-gray-500 text-sm">{detail.kota}, {detail.provinsi}</p>
                    {detail.kode_pos && <p className="text-gray-500 text-sm">Kode Pos: {detail.kode_pos}</p>}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Home className="text-blue-500 flex-shrink-0 mt-1" size={20} />
                  <div>
                    <p className="font-semibold text-gray-700">Jumlah Kamar</p>
                    <p className="text-gray-600">{detail.jumlah_kamar} Kamar Tersedia</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="text-blue-500 flex-shrink-0 mt-1" size={20} />
                  <div>
                    <p className="font-semibold text-gray-700">Tipe Kos</p>
                    <p className="text-gray-600 capitalize">{detail.tipe_kos}</p>
                  </div>
                </div>

              </div>
            </div>

            {/* Fasilitas */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Fasilitas Umum</h2>
              {detail.fasilitas_umum && detail.fasilitas_umum.trim() ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {detail.fasilitas_umum.split(/[,\n]/).map((fasilitas, index) => {
                    const trimmed = fasilitas.trim();
                    if (!trimmed) return null;
                    return (
                      <div key={index} className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg">
                        {getFasilitasIcon(trimmed.toLowerCase())}
                        <span className="text-sm font-medium">{trimmed}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-500">Tidak ada fasilitas yang tercatat</p>
              )}
            </div>

            {/* Catatan Penolakan (jika ditolak) */}
            {detail.catatan_penolakan && detail.status_verifikasi === 'rejected' && (
              <div className="rounded-lg shadow-md p-6 bg-red-50 border border-red-200">
                <h2 className="text-lg sm:text-xl font-bold text-red-800 mb-2">Alasan Penolakan</h2>
                <p className="text-red-700">{detail.catatan_penolakan}</p>
              </div>
            )}

            {/* Catatan Admin (jika ada) */}
            {detail.catatan_admin && (
              <div className="rounded-lg shadow-md p-6 bg-white">
                <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Catatan Admin</h2>
                <p className="text-gray-700">{detail.catatan_admin}</p>
              </div>
            )}
          </div>

          {/* Right Column - Contact & Timeline */}
          <div className="space-y-6">
            {/* Info Pemilik */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Info Pemilik</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Nama Pemilik</p>
                  <p className="font-semibold text-gray-800">{detail.nama_pemilik}</p>
                </div>
                {detail.nomor_telepon && (
                  <div className="flex items-center gap-2">
                    <Phone className="text-green-500" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Nomor Telepon</p>
                      <p className="font-semibold text-gray-800">{detail.nomor_telepon}</p>
                    </div>
                  </div>
                )}
                {detail.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="text-blue-500" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-semibold text-gray-800 text-sm break-all">{detail.email}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Timeline</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Tanggal Pendaftaran</p>
                  <p className="font-semibold text-gray-800">
                    {detail.tanggal_daftar || detail.created_at ? new Date(detail.tanggal_daftar || detail.created_at).toLocaleDateString('id-ID', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : '-'}
                  </p>
                </div>
                {detail.tanggal_verifikasi && (
                  <div>
                    <p className="text-sm text-gray-500">Tanggal Verifikasi</p>
                    <p className="font-semibold text-gray-800">
                      {new Date(detail.tanggal_verifikasi).toLocaleDateString('id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Foto Modal */}
      {showFotoModal && fotoKosPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={() => setShowFotoModal(false)}>
          <div className="relative max-w-4xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowFotoModal(false)}
              className="absolute top-4 right-4 bg-white rounded-full p-2 hover:bg-gray-100 transition z-10"
            >
              <X size={24} className="text-gray-800" />
            </button>
            <img
              src={fotoKosPreview}
              alt="Foto Kos"
              className="w-full h-auto rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}