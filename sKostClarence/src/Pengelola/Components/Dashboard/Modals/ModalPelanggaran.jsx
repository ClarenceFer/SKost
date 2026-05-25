import React, { useState, useEffect } from 'react';
import { CircleAlert, X } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalPelanggaran = ({
  show,
  isEditing,
  editingPelanggaran,
  kamarList,
  penyewa,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    id_unit_sewa: '',
    jenis_pelanggaran: '',
    deskripsi: '',
    tanggal_pelanggaran: new Date().toISOString().split('T')[0],
    status_penanganan: 'Belum Ditangani',
    bukti_pelanggaran: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  // Compress image before converting to base64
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

  const uploadImage = async (file) => {
    try {
      const compressedBase64 = await compressImage(file, 1200, 500);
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

  useEffect(() => {
    if (show) {
      if (isEditing && editingPelanggaran) {
        setFormData({
          id_unit_sewa: editingPelanggaran.id_unit_sewa || '',
          jenis_pelanggaran: editingPelanggaran.jenis_pelanggaran || '',
          deskripsi: editingPelanggaran.deskripsi || '',
          tanggal_pelanggaran: editingPelanggaran.tanggal_pelanggaran ? new Date(editingPelanggaran.tanggal_pelanggaran).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          status_penanganan: editingPelanggaran.status_penanganan || 'Belum Ditangani',
          bukti_pelanggaran: editingPelanggaran.bukti_pelanggaran || ''
        });
        setImageFile(null);
        setImagePreview(editingPelanggaran.bukti_pelanggaran || null);
      } else {
        setFormData({
          id_unit_sewa: '',
          jenis_pelanggaran: '',
          deskripsi: '',
          tanggal_pelanggaran: new Date().toISOString().split('T')[0],
          status_penanganan: 'Belum Ditangani',
          bukti_pelanggaran: ''
        });
        setImageFile(null);
        setImagePreview(null);
      }
      setFormError('');
    }
  }, [show, isEditing, editingPelanggaran]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setFormError('File terlalu besar. Maksimal 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setFormError('File harus berupa gambar');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setFormError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedKos) {
      setFormError('Silakan pilih kos terlebih dahulu');
      return;
    }

    if (!formData.id_unit_sewa || !formData.jenis_pelanggaran || !formData.deskripsi) {
      setFormError('Unit sewa, jenis pelanggaran, dan deskripsi wajib diisi');
      return;
    }

    setUploading(true);
    setFormError('');

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session tidak ditemukan. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;

      let buktiUrl = formData.bukti_pelanggaran;
      if (imageFile) {
        buktiUrl = await uploadImage(imageFile);
      }

      const url = isEditing && editingPelanggaran
        ? `${API_URL}/otp/pelanggaran/${editingPelanggaran.id_pelanggaran}?supabase_user_id=${supabaseUserId}`
        : `${API_URL}/otp/pelanggaran?supabase_user_id=${supabaseUserId}`;

      const method = isEditing && editingPelanggaran ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_unit_sewa: formData.id_unit_sewa,
          jenis_pelanggaran: formData.jenis_pelanggaran,
          deskripsi: formData.deskripsi,
          tanggal_pelanggaran: formData.tanggal_pelanggaran,
          status_penanganan: formData.status_penanganan,
          bukti_pelanggaran: buktiUrl
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menyimpan pelanggaran');
      }

      alert(isEditing && editingPelanggaran ? 'Pelanggaran berhasil diperbarui!' : 'Pelanggaran berhasil ditambahkan!');
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error) {
      console.error('Error menyimpan pelanggaran:', error);
      setFormError(error.message || 'Gagal menyimpan pelanggaran');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      id_unit_sewa: '',
      jenis_pelanggaran: '',
      deskripsi: '',
      tanggal_pelanggaran: new Date().toISOString().split('T')[0],
      status_penanganan: 'Belum Ditangani',
      bukti_pelanggaran: ''
    });
    setImageFile(null);
    setImagePreview(null);
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-white">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <CircleAlert size={20} className="text-red-600" />
            {isEditing && editingPelanggaran ? 'Edit Pelanggaran' : 'Tambah Pelanggaran'}
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{formError}</p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pilih Penyewa & Unit *
              </label>
              <select
                value={formData.id_unit_sewa}
                onChange={(e) => handleFormChange('id_unit_sewa', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                required
              >
                <option value="">-- Pilih Penyewa & Unit --</option>
                {kamarList
                  .filter(kamar => kamar.id_pengguna && kamar.status_sewa === 'aktif')
                  .map((kamar) => {
                    const penyewaData = penyewa.find(p => String(p.id_pengguna) === String(kamar.id_pengguna));
                    return (
                      <option key={kamar.id_unit_sewa} value={kamar.id_unit_sewa}>
                        {penyewaData?.nama_pengguna || 'Penyewa'} - {kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : (kamar.nama_unit || `Unit ${kamar.id_unit_sewa}`)}
                      </option>
                    );
                  })}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Hanya menampilkan unit yang sudah terisi penyewa
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jenis Pelanggaran *
              </label>
              <input
                type="text"
                value={formData.jenis_pelanggaran}
                onChange={(e) => handleFormChange('jenis_pelanggaran', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                placeholder="Contoh: Kebisingan, Kerusakan Fasilitas, dll"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deskripsi Pelanggaran *
              </label>
              <textarea
                value={formData.deskripsi}
                onChange={(e) => handleFormChange('deskripsi', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                rows="4"
                placeholder="Jelaskan detail pelanggaran yang terjadi..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tanggal Pelanggaran *
              </label>
              <input
                type="date"
                value={formData.tanggal_pelanggaran}
                onChange={(e) => handleFormChange('tanggal_pelanggaran', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status Penanganan
              </label>
              <select
                value={formData.status_penanganan}
                onChange={(e) => handleFormChange('status_penanganan', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              >
                <option value="Belum Ditangani">Belum Ditangani</option>
                <option value="Sedang Ditangani">Sedang Ditangani</option>
                <option value="Sudah Ditangani">Sudah Ditangani</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bukti Pelanggaran (Foto)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              />
              {imagePreview && (
                <div className="mt-3">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-full h-48 object-contain border border-gray-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="mt-2 text-sm text-red-600 hover:text-red-700"
                  >
                    Hapus Preview
                  </button>
                </div>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Maksimal 5MB. Format: JPG, PNG, dll
              </p>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {uploading ? 'Menyimpan...' : (isEditing && editingPelanggaran ? 'Update' : 'Simpan')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalPelanggaran;

