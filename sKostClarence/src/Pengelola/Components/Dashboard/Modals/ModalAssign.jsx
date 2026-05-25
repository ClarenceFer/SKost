import React, { useState, useEffect } from 'react';
import { Users, X } from 'lucide-react';
import { formatCurrency, parseCurrency } from '../../../../utils/helpers';
import { Avatar } from '../../../../utils/avatarHelper';

const ModalAssign = ({
  show,
  kamar,
  penyewaTerdaftar,
  selectedKos,
  API_URL,
  onClose,
  onSuccess,
  onRemoveLocalTenant
}) => {
  const [formData, setFormData] = useState({
    id_pengguna: '',
    tanggal_mulai_sewa: '',
    tanggal_selesai_sewa: '',
    deposit: ''
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (show && kamar) {
      setFormData({
        id_pengguna: '',
        tanggal_mulai_sewa: '',
        tanggal_selesai_sewa: '',
        deposit: ''
      });
      setFormError('');
    }
  }, [show, kamar]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/unit-sewa/${kamar.id_unit_sewa}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_pengguna: formData.id_pengguna,
          tanggal_mulai_sewa: formData.tanggal_mulai_sewa,
          tanggal_selesai_sewa: formData.tanggal_selesai_sewa,
          deposit: formData.deposit ? parseFloat(parseCurrency(formData.deposit)) : null
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal mengatur penyewa');
      }

      // Hapus dari daftar lokal yang masih menunggu kamar
      if (onRemoveLocalTenant && selectedKos) {
        onRemoveLocalTenant(selectedKos.id_pendaftaran, formData.id_pengguna);
      }

      const result = await response.json();
      alert(result.message || 'Penyewa berhasil di-assign ke kamar!');
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      console.error('Error:', err);
      setFormError(err.message || 'Terjadi kesalahan saat menyimpan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      id_pengguna: '',
      tanggal_mulai_sewa: '',
      tanggal_selesai_sewa: '',
      deposit: ''
    });
    setFormError('');
    onClose();
  };

  if (!show || !kamar) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Users size={20} className="text-emerald-600" />
            Atur Penyewa Kamar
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
            <p className="font-medium text-gray-800">
              {kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`}
            </p>
            <p className="text-sm text-gray-600">Lantai {kamar.lantai || 1}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{formError}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Penyewa *</label>
              <select
                value={formData.id_pengguna}
                onChange={(e) => handleFormChange('id_pengguna', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">-- Pilih Penyewa --</option>
                {penyewaTerdaftar.map((p) => (
                  <option key={p.id_pengguna} value={p.id_pengguna}>
                    {p.nama_pengguna} ({p.email})
                  </option>
                ))}
              </select>
              {formData.id_pengguna && (
                <div className="mt-3 flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  {(() => {
                    const selectedPenyewa = penyewaTerdaftar.find(p => String(p.id_pengguna) === String(formData.id_pengguna));
                    return selectedPenyewa ? (
                      <>
                        <Avatar 
                          src={selectedPenyewa.foto_profile} 
                          name={selectedPenyewa.nama_pengguna} 
                          size={40}
                        />
                        <div>
                          <p className="font-medium text-gray-900">{selectedPenyewa.nama_pengguna}</p>
                          <p className="text-sm text-gray-500">{selectedPenyewa.email}</p>
                        </div>
                      </>
                    ) : null;
                  })()}
                </div>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Daftar semua penyewa yang terdaftar di database
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Mulai *</label>
                <input
                  type="date"
                  value={formData.tanggal_mulai_sewa}
                  onChange={(e) => handleFormChange('tanggal_mulai_sewa', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Selesai *</label>
                <input
                  type="date"
                  value={formData.tanggal_selesai_sewa}
                  onChange={(e) => handleFormChange('tanggal_selesai_sewa', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Deposit</label>
              <input
                type="text"
                value={formatCurrency(formData.deposit)}
                onChange={(e) => {
                  const parsed = parseCurrency(e.target.value);
                  handleFormChange('deposit', parsed);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Masukkan jumlah deposit (opsional)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Deposit akan digunakan untuk pembayaran denda jika diperlukan
              </p>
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
                className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ModalAssign;

