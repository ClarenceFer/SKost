import React, { useState, useEffect } from 'react';
import { Calendar, X } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalJadwal = ({
  show,
  isEditing,
  pekerjaKos,
  initialData,
  editingJadwal,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    id_pekerja: '',
    judul_pekerjaan: '',
    deskripsi: '',
    jenis_pekerjaan: 'cleaning',
    hari_jadwal: '',
    waktu_jadwal: '',
    tanggal_deadline: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (show) {
      if (isEditing && (editingJadwal || initialData)) {
        // Gunakan editingJadwal jika ada, jika tidak gunakan initialData
        const data = editingJadwal || initialData;
        
        // Format tanggal_deadline untuk input date (YYYY-MM-DD)
        let formattedDeadline = '';
        if (data.tanggal_deadline) {
          const deadlineDate = new Date(data.tanggal_deadline);
          if (!isNaN(deadlineDate.getTime())) {
            // Format ke YYYY-MM-DD untuk input type="date"
            formattedDeadline = deadlineDate.toISOString().split('T')[0];
          }
        }
        
        // Format waktu_jadwal untuk input time (HH:MM)
        let formattedWaktu = '';
        if (data.waktu_jadwal) {
          // Jika waktu_jadwal adalah string TIME dari database (HH:MM:SS), ambil hanya HH:MM
          if (typeof data.waktu_jadwal === 'string') {
            formattedWaktu = data.waktu_jadwal.substring(0, 5); // Ambil HH:MM
          } else {
            formattedWaktu = data.waktu_jadwal;
          }
        }
        
        // Pastikan id_pekerja di-convert ke string untuk matching dengan select option
        // id_pekerja dari database adalah id_tenaga, jadi harus cocok dengan value di select
        const idPekerjaValue = data.id_pekerja ? String(data.id_pekerja) : '';
        
        setFormData({
          id_pekerja: idPekerjaValue,
          judul_pekerjaan: data.judul_pekerjaan || '',
          deskripsi: data.deskripsi || '',
          jenis_pekerjaan: data.jenis_pekerjaan || 'cleaning',
          hari_jadwal: data.hari_jadwal || '',
          waktu_jadwal: formattedWaktu,
          tanggal_deadline: formattedDeadline
        });
      } else {
        setFormData({
          id_pekerja: '',
          judul_pekerjaan: '',
          deskripsi: '',
          jenis_pekerjaan: 'cleaning',
          hari_jadwal: '',
          waktu_jadwal: '',
          tanggal_deadline: ''
        });
      }
      setFormError('');
    }
  }, [show, isEditing, editingJadwal, initialData]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedKos) {
      setFormError('Silakan pilih kos terlebih dahulu');
      return;
    }

    if (!formData.id_pekerja || !formData.judul_pekerjaan || !formData.hari_jadwal) {
      setFormError('Pekerja, judul pekerjaan, dan hari jadwal wajib diisi');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        id_pekerja: parseInt(formData.id_pekerja, 10),
        judul_pekerjaan: formData.judul_pekerjaan,
        deskripsi: formData.deskripsi || null,
        jenis_pekerjaan: formData.jenis_pekerjaan,
        hari_jadwal: formData.hari_jadwal,
        waktu_jadwal: formData.waktu_jadwal || null,
        tanggal_deadline: formData.tanggal_deadline || null
      };

      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;
      const endpoint = editingJadwal 
        ? `${API_URL}/otp/jadwal-pekerja/${editingJadwal.id_jadwal}?supabase_user_id=${supabaseUserId}`
        : `${API_URL}/otp/jadwal-pekerja?supabase_user_id=${supabaseUserId}`;
      
      const method = editingJadwal ? 'PUT' : 'POST';

      const response = await fetch(endpoint, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || `Gagal ${editingJadwal ? 'memperbarui' : 'membuat'} jadwal`);
      }

      alert(data.message || `Jadwal berhasil ${editingJadwal ? 'diperbarui' : 'dibuat'}!`);
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error) {
      console.error('Error submit jadwal:', error);
      setFormError(error.message || `Gagal ${editingJadwal ? 'memperbarui' : 'membuat'} jadwal`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      id_pekerja: '',
      judul_pekerjaan: '',
      deskripsi: '',
      jenis_pekerjaan: 'cleaning',
      hari_jadwal: '',
      waktu_jadwal: '',
      tanggal_deadline: ''
    });
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Calendar size={20} className="text-blue-600" />
            {isEditing ? 'Edit Jadwal Pekerja' : 'Buat Jadwal Pekerja'}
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Pekerja *</label>
              <select
                value={formData.id_pekerja}
                onChange={(e) => handleFormChange('id_pekerja', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Pilih Pekerja</option>
                {pekerjaKos.map(p => (
                  <option key={p.id_tenaga} value={p.id_tenaga}>
                    {p.nama_pengguna || p.email}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Judul Pekerjaan *</label>
              <input
                type="text"
                value={formData.judul_pekerjaan}
                onChange={(e) => handleFormChange('judul_pekerjaan', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: Bersihkan Kamar 101"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Deskripsi</label>
              <textarea
                value={formData.deskripsi}
                onChange={(e) => handleFormChange('deskripsi', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows="3"
                placeholder="Detail pekerjaan yang harus dilakukan..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Pekerjaan *</label>
                <select
                  value={formData.jenis_pekerjaan}
                  onChange={(e) => handleFormChange('jenis_pekerjaan', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="cleaning">Kebersihan</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hari Jadwal *</label>
                <input
                  type="text"
                  value={formData.hari_jadwal}
                  onChange={(e) => handleFormChange('hari_jadwal', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Contoh: Senin, Rabu, Jumat"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Waktu Jadwal</label>
                <input
                  type="time"
                  value={formData.waktu_jadwal}
                  onChange={(e) => handleFormChange('waktu_jadwal', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Deadline</label>
                <input
                  type="date"
                  value={formData.tanggal_deadline}
                  onChange={(e) => handleFormChange('tanggal_deadline', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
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
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : (isEditing ? 'Update Jadwal' : 'Simpan Jadwal')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalJadwal;

