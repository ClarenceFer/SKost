import React, { useState, useEffect } from 'react';
import { Package, X, Image as ImageIcon } from 'lucide-react';
import { supabase } from '../../../../supabaseConfig';
import { formatCurrency, parseCurrency } from '../../../../utils/helpers';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalStok = ({
  show,
  isEditing,
  editingStok,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    nama_barang: '',
    posisi_barang: '',
    jumlah_stok: '',
    satuan: '',
    harga_satuan: '',
    minimal_stok: '',
    keterangan: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
            quality -= 0.1;
            base64 = canvas.toDataURL('image/jpeg', quality);
            attempts++;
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

  useEffect(() => {
    if (show) {
      if (isEditing && editingStok) {
        setFormData({
          nama_barang: editingStok.nama_barang || '',
          posisi_barang: editingStok.posisi_barang || '',
          jumlah_stok: editingStok.jumlah_stok || '',
          satuan: editingStok.satuan || 'unit',
          harga_satuan: editingStok.harga_satuan || '',
          minimal_stok: editingStok.minimal_stok || '',
          keterangan: editingStok.keterangan || editingStok.catatan || ''
        });
        setImageFile(null);
        setImagePreview(editingStok.foto_barang || null);
      } else {
        setFormData({
          nama_barang: '',
          posisi_barang: '',
          jumlah_stok: '',
          satuan: '',
          harga_satuan: '',
          minimal_stok: '',
          keterangan: ''
        });
        setImageFile(null);
        setImagePreview(null);
      }
      setFormError('');
    }
  }, [show, isEditing, editingStok]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedKos) {
      alert('Silakan pilih kos terlebih dahulu');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session tidak ditemukan. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;

      let fotoBarang = null;
      if (imageFile) {
        fotoBarang = await uploadImage(imageFile);
      } else if (isEditing && editingStok && editingStok.foto_barang && !imageFile) {
        // Keep existing image if no new file is uploaded
        fotoBarang = editingStok.foto_barang;
      }

      const payload = {
        nama_barang: formData.nama_barang,
        posisi_barang: formData.posisi_barang,
        jumlah_stok: formData.jumlah_stok ? parseInt(formData.jumlah_stok, 10) : 0,
        satuan: formData.satuan || 'unit',
        harga_satuan: formData.harga_satuan ? parseFloat(formData.harga_satuan) : 0,
        minimal_stok: formData.minimal_stok ? parseInt(formData.minimal_stok, 10) : 0,
        catatan: formData.keterangan || null,
        foto_barang: fotoBarang
      };

      let response;
      if (isEditing && editingStok) {
        const stokId = editingStok.id || editingStok.id_stok;
        response = await fetch(`${API_URL}/otp/stok-barang/${stokId}?supabase_user_id=${supabaseUserId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        payload.id_pendaftaran = selectedKos.id_pendaftaran;
        response = await fetch(`${API_URL}/otp/stok-barang?supabase_user_id=${supabaseUserId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || (isEditing ? 'Gagal memperbarui stok barang' : 'Gagal menambahkan stok barang'));
      }

      alert(data.message || (isEditing ? 'Stok barang berhasil diperbarui!' : 'Stok barang berhasil ditambahkan!'));
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error) {
      console.error('Error:', error);
      setFormError(error.message || 'Terjadi kesalahan saat menyimpan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      nama_barang: '',
      posisi_barang: '',
      jumlah_stok: '',
      satuan: '',
      harga_satuan: '',
      minimal_stok: '',
      keterangan: ''
    });
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Package size={20} className="text-purple-600" />
            {isEditing ? 'Edit Stok Barang' : 'Tambah Stok Barang'}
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Foto Barang</label>
              <div className="space-y-2">
                {imagePreview && (
                  <div className="relative w-32 h-32 border border-gray-300 rounded-lg overflow-hidden">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
                <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                  <ImageIcon size={18} className="text-gray-600" />
                  <span className="text-sm text-gray-700">
                    {imagePreview ? 'Ganti Foto' : 'Upload Foto'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500">Maksimal 5MB. Format: JPG, PNG</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nama Barang *</label>
              <input
                type="text"
                value={formData.nama_barang}
                onChange={(e) => handleFormChange('nama_barang', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="Contoh: Tisu Gulung"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Posisi Barang *</label>
              <input
                type="text"
                value={formData.posisi_barang}
                onChange={(e) => handleFormChange('posisi_barang', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="Contoh: Gudang 1 - Rak 2"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah *</label>
                <input
                  type="number"
                  value={formData.jumlah_stok}
                  onChange={(e) => handleFormChange('jumlah_stok', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  min="0"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Satuan *</label>
                <input
                  type="text"
                  value={formData.satuan}
                  onChange={(e) => handleFormChange('satuan', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="pcs, roll, box"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Harga Satuan *</label>
              <input
                type="text"
                value={formatCurrency(formData.harga_satuan)}
                onChange={(e) => {
                  const parsed = parseCurrency(e.target.value);
                  handleFormChange('harga_satuan', parsed);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="Contoh: 5.000 atau 1.000.000"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Tidak ada batasan maksimal harga</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Minimal Stok</label>
              <input
                type="number"
                value={formData.minimal_stok}
                onChange={(e) => handleFormChange('minimal_stok', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="Contoh: 10 (untuk notifikasi restock)"
                min="0"
              />
              <p className="text-xs text-gray-500 mt-1">Stok akan menampilkan notifikasi ketika di bawah nilai ini</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Keterangan</label>
              <textarea
                value={formData.keterangan}
                onChange={(e) => handleFormChange('keterangan', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                rows="2"
                placeholder="Catatan tambahan (opsional)"
              />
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
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : (isEditing ? 'Update Stok' : 'Simpan Stok')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalStok;

