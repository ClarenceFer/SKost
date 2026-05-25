import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Save, X, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { Avatar } from '../../utils/avatarHelper';

const EditProfile = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [editFormData, setEditFormData] = useState({ nama_pengguna: '', nomor_telepon: '', foto_profile: null });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [overlay, setOverlay] = useState({ show: false, message: '', type: 'success' });
  const API_URL = 'https://clarenceapi.smartkos.com/api';

  const showOverlay = (message, type = 'success') => {
    setOverlay({ show: true, message, type });
    setTimeout(() => {
      setOverlay({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }

      const userResponse = await fetch(`${API_URL}/otp/auth/me?supabase_user_id=${session.user.id}`);
      if (userResponse.ok) {
        const user = await userResponse.json();
        setUserData(user);
        setEditFormData({ 
          nama_pengguna: user.nama_pengguna || '',
          nomor_telepon: user.nomor_telepon || '', 
          foto_profile: user.foto_profile 
        });
      }
    } catch (err) {
      console.error('Error fetching user data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Compress image before converting to base64 - very aggressive compression
  const compressImage = (file, maxWidth = 400, maxSizeKB = 100) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Resize jika terlalu besar
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';
          ctx.drawImage(img, 0, 0, width, height);
          
          // Very aggressive compression
          let quality = 0.5;
          let attempts = 0;
          const maxAttempts = 20;
          
          const tryCompress = () => {
            const base64 = canvas.toDataURL('image/jpeg', quality);
            const sizeKB = (base64.length * 3) / 4 / 1024;
            
            if (sizeKB <= maxSizeKB || quality <= 0.15 || attempts >= maxAttempts) {
              console.log(`Image compressed: ${Math.round(sizeKB)}KB, quality: ${quality.toFixed(2)}, size: ${width}x${height}`);
              if (sizeKB > maxSizeKB) {
                console.warn(`Image masih ${Math.round(sizeKB)}KB setelah kompresi maksimal`);
              }
              resolve(base64);
            } else {
              attempts++;
              // Reduce quality more aggressively
              if (quality > 0.3) {
                quality = Math.max(0.3, quality - 0.1);
              } else {
                quality = Math.max(0.15, quality - 0.05);
              }
              tryCompress();
            }
          };
          
          tryCompress();
        };
        img.onerror = () => reject(new Error('Gagal memuat gambar'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showOverlay('File harus berupa gambar', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showOverlay('Ukuran file maksimal 5MB', 'error');
      return;
    }

    setUploadingPhoto(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showOverlay('Session tidak ditemukan', 'error');
        return;
      }

      // Compress and convert to base64
      const fotoBase64 = await compressImage(file);
      
      // Check size
      const sizeKB = (fotoBase64.length * 3) / 4 / 1024;
      console.log(`Foto setelah kompresi: ${Math.round(sizeKB)}KB`);
      
      if (sizeKB > 150) {
        showOverlay(`Ukuran foto masih terlalu besar (${Math.round(sizeKB)}KB). Silakan pilih foto yang lebih kecil.`, 'error');
        setUploadingPhoto(false);
        return;
      }

      // Update form data with base64 image
      setEditFormData({ ...editFormData, foto_profile: fotoBase64 });

      // Prepare update data
      const updateData = {
        foto_profile: fotoBase64,
        nomor_telepon: userData.nomor_telepon || null,
        nama_pengguna: userData.nama_pengguna || '',
        email: userData.email || '',
        role: userData.role || 'pemilik',
        login_tipe: userData.login_tipe || 'local_login'
      };

      // Validate required fields
      if (!updateData.nama_pengguna || !updateData.email || !updateData.role) {
        showOverlay('Data user tidak lengkap. Silakan refresh halaman dan coba lagi.', 'error');
        setUploadingPhoto(false);
        return;
      }

      console.log('Updating profile with data:', {
        ...updateData,
        foto_profile: `[base64 ${Math.round(sizeKB)}KB]`
      });

      // Update user profile in backend
      const updateResponse = await fetch(`${API_URL}/pengguna/${userData.id_pengguna}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });

      if (updateResponse.ok) {
        await fetchUserData();
        showOverlay('Foto profile berhasil diupdate!', 'success');
      } else {
        const errorText = await updateResponse.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText || 'Unknown error' };
        }
        console.error('Update error response:', errorData);
        console.error('Response status:', updateResponse.status);
        console.error('Foto size:', Math.round(sizeKB), 'KB');
        throw new Error(errorData.error || errorData.message || `Gagal update foto profile (Status: ${updateResponse.status})`);
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      showOverlay(error.message || 'Gagal mengupload foto profile. Pastikan ukuran gambar tidak terlalu besar.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showOverlay('Session tidak ditemukan', 'error');
        return;
      }

      const updateResponse = await fetch(`${API_URL}/pengguna/${userData.id_pengguna}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomor_telepon: editFormData.nomor_telepon,
          nama_pengguna: editFormData.nama_pengguna || userData.nama_pengguna,
          email: userData.email,
          role: userData.role,
          foto_profile: editFormData.foto_profile || userData.foto_profile,
          login_tipe: userData.login_tipe || 'local_login'
        })
      });

      if (updateResponse.ok) {
        await fetchUserData();
        showOverlay('Profile berhasil diupdate!', 'success');
        setTimeout(() => {
          navigate('/pemilik');
        }, 1500);
      } else {
        throw new Error('Gagal update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      showOverlay('Gagal mengupdate profile', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Overlay Notification */}
      {overlay.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className={`bg-white rounded-lg shadow-xl max-w-md w-full p-6 ${overlay.type === 'success' ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'}`}>
            <div className="flex items-start gap-4">
              <div className={`flex-shrink-0 ${overlay.type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                {overlay.type === 'success' ? (
                  <CheckCircle size={24} />
                ) : (
                  <AlertCircle size={24} />
                )}
              </div>
              <div className="flex-1">
                <h3 className={`font-semibold mb-1 ${overlay.type === 'success' ? 'text-green-900' : 'text-red-900'}`}>
                  {overlay.type === 'success' ? 'Berhasil' : 'Error'}
                </h3>
                <p className="text-gray-700 text-sm">{overlay.message}</p>
              </div>
              <button
                onClick={() => setOverlay({ show: false, message: '', type: 'success' })}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/pemilik')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} />
            <span>Kembali ke Dashboard</span>
          </button>
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Edit Profile</h1>
          <p className="text-sm text-gray-500">Kelola informasi profil Anda</p>
        </div>

        {/* Profile Card */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6">
          <div className="space-y-6">
            {/* Foto Profile */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Foto Profile</label>
              <div className="flex items-center gap-4">
                <Avatar 
                  src={editFormData.foto_profile} 
                  name={userData?.nama_pengguna || 'User'} 
                  size={80}
                />
                <div>
                  <label className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 cursor-pointer transition-colors">
                    <Camera size={18} />
                    {uploadingPhoto ? 'Uploading...' : 'Ganti Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      disabled={uploadingPhoto}
                    />
                  </label>
                  <p className="text-xs text-gray-500 mt-2">
                    Format: JPG, PNG. Maksimal 5MB
                  </p>
                </div>
              </div>
            </div>

            {/* Nama */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nama</label>
              <input
                type="text"
                value={editFormData.nama_pengguna || ''}
                onChange={(e) => setEditFormData({ ...editFormData, nama_pengguna: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={userData?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
              />
              <p className="text-xs text-gray-500 mt-1">Email tidak dapat diubah</p>
            </div>

            {/* Nomor Telepon */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nomor Telepon</label>
              <input
                type="text"
                value={editFormData.nomor_telepon}
                onChange={(e) => setEditFormData({ ...editFormData, nomor_telepon: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="08xxxxxxxxxx"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => navigate('/pemilik')}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleUpdateProfile}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Save size={18} />
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;

