import React, { useState, useEffect } from 'react';
import { MessageSquare, X, Save } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalRespon = ({
  show,
  pengaduan,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    respon_admin: '',
    status_keluhan: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (show && pengaduan) {
      setFormData({
        respon_admin: pengaduan.respon_admin || '',
        status_keluhan: pengaduan.status_keluhan || 'pending'
      });
      setFormError('');
    }
  }, [show, pengaduan]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.respon_admin.trim()) {
      setFormError('Respon tidak boleh kosong');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const session = await getSupabaseSession();
      if (!session || !session.user) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/pengaduan/${pengaduan.id_pengaduan}/respon?supabase_user_id=${supabaseUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || data.error || 'Gagal menyimpan respon');
      }

      alert('Respon berhasil disimpan!');
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      console.error('Error:', err);
      setFormError(err.message || 'Gagal menyimpan respon');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      respon_admin: '',
      status_keluhan: ''
    });
    setFormError('');
    onClose();
  };

  if (!show || !pengaduan) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <MessageSquare size={20} className="text-blue-600" />
            Respon Pengaduan #{pengaduan.id_pengaduan}
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{formError}</p>
            </div>
          )}

          {/* Info Penyewa */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3 mb-3">
              {pengaduan.foto_profile ? (
                <img
                  src={pengaduan.foto_profile}
                  alt={pengaduan.nama_pengguna}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-blue-600 font-semibold">
                    {pengaduan.nama_pengguna?.charAt(0).toUpperCase() || 'P'}
                  </span>
                </div>
              )}
              <div>
                <h4 className="font-semibold text-gray-800">{pengaduan.nama_pengguna}</h4>
                <p className="text-sm text-gray-600">{pengaduan.email}</p>
                {pengaduan.nama_unit && (
                  <p className="text-xs text-gray-500">
                    {pengaduan.nama_unit} {pengaduan.lantai && `(Lt. ${pengaduan.lantai})`}
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Pengaduan:</p>
              <p className="text-gray-700 bg-white p-3 rounded border border-gray-200">
                {pengaduan.deskripsi}
              </p>
            </div>
          </div>

          {/* Form Respon */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status Pengaduan *
                </label>
                <select
                  value={formData.status_keluhan}
                  onChange={(e) => handleFormChange('status_keluhan', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="pending">Pending</option>
                  <option value="dalam_proses">Dalam Proses</option>
                  <option value="selesai">Selesai</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Respon Anda *
                </label>
                <textarea
                  value={formData.respon_admin}
                  onChange={(e) => handleFormChange('respon_admin', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows="6"
                  placeholder="Berikan respon atau solusi untuk pengaduan ini..."
                  required
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Simpan Respon
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ModalRespon;

