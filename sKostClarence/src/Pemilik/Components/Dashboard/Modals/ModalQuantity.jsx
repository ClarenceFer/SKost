import React, { useState, useEffect } from 'react';
import { Package, X } from 'lucide-react';
import { supabase } from '../../../../supabaseConfig';

const ModalQuantity = ({
  show,
  stokItem,
  jenisTransaksi,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    jumlah: '',
    jenis_transaksi: 'masuk',
    keterangan: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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
    if (show && stokItem) {
      setFormData({
        jumlah: '',
        jenis_transaksi: jenisTransaksi || 'masuk',
        keterangan: ''
      });
      setFormError('');
    }
  }, [show, stokItem, jenisTransaksi]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stokItem || !formData.jumlah) {
      setFormError('Jumlah harus diisi');
      return;
    }

    const jumlahInt = parseInt(formData.jumlah, 10);
    if (isNaN(jumlahInt) || jumlahInt <= 0) {
      setFormError('Jumlah harus berupa angka positif');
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
      const stokId = stokItem.id || stokItem.id_stok;

      // Calculate jumlah: positif untuk masuk, negatif untuk keluar
      const jumlah = formData.jenis_transaksi === 'masuk' ? jumlahInt : -jumlahInt;

      const payload = {
        jumlah: jumlah,
        jenis_transaksi: formData.jenis_transaksi,
        keterangan: formData.keterangan || null
      };

      const response = await fetch(`${API_URL}/otp/stok-barang/${stokId}/quantity?supabase_user_id=${supabaseUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal memperbarui quantity stok');
      }

      alert(data.message || `Stok berhasil ${formData.jenis_transaksi === 'masuk' ? 'ditambahkan' : 'dikurangi'}!`);
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error) {
      console.error('Error memperbarui quantity stok:', error);
      setFormError(error.message || 'Gagal memperbarui quantity stok');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      jumlah: '',
      jenis_transaksi: 'masuk',
      keterangan: ''
    });
    setFormError('');
    onClose();
  };

  if (!show || !stokItem) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Package size={20} className={formData.jenis_transaksi === 'masuk' ? 'text-green-600' : 'text-red-600'} />
            {formData.jenis_transaksi === 'masuk' ? 'Tambah Stok' : 'Kurangi Stok'}
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="font-medium text-gray-800">{stokItem.nama_barang}</p>
            <p className="text-sm text-gray-600">
              Stok saat ini: {stokItem.jumlah_stok} {stokItem.satuan}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{formError}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Transaksi *</label>
              <select
                value={formData.jenis_transaksi}
                onChange={(e) => handleFormChange('jenis_transaksi', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="masuk">Tambah Stok (Masuk)</option>
                <option value="keluar">Kurangi Stok (Keluar)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah *</label>
              <input
                type="number"
                value={formData.jumlah}
                onChange={(e) => handleFormChange('jumlah', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Masukkan jumlah"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Keterangan</label>
              <textarea
                value={formData.keterangan}
                onChange={(e) => handleFormChange('keterangan', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows="3"
                placeholder="Catatan transaksi (opsional)"
              />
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
                className={`flex-1 px-4 py-2 text-white rounded-lg disabled:opacity-50 ${
                  formData.jenis_transaksi === 'masuk'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {isSubmitting ? 'Menyimpan...' : (formData.jenis_transaksi === 'masuk' ? 'Tambah Stok' : 'Kurangi Stok')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ModalQuantity;

