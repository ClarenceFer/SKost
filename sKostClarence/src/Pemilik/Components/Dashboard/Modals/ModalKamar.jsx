import React, { useState, useEffect } from 'react';
import { BedDouble, X, Plus } from 'lucide-react';
import { supabase } from '../../../../supabaseConfig';
import { formatCurrency, parseCurrency } from '../../../../utils/helpers';

const ModalKamar = ({
  show,
  isEditing,
  initialData,
  editingKamarId,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    nomor_kamar: '',
    nama_kamar: '',
    lantai: '',
    harga_sewa_harian: '',
    harga_sewa_mingguan: '',
    harga_sewa_bulanan: '',
    harga_sewa_tahunan: '',
    kapasitas_orang: '',
    status_sewa: 'belum_disewa',
    keterangan: ''
  });
  const [fasilitasList, setFasilitasList] = useState([
    { nama_inventaris: '', quantity: '', kondisi: 'baik' }
  ]);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens/closes or when editing data changes
  useEffect(() => {
    if (show) {
      if (isEditing && initialData) {
        // Parse harga sewa dengan benar - pastikan integer (hilangkan desimal)
        const parseHargaSewa = (value) => {
          if (value === null || value === undefined || value === '') return '';
          if (typeof value === 'number') {
            return Math.floor(value);
          } else {
            const parsed = parseFloat(String(value).replace(/[^\d.]/g, ''));
            return isNaN(parsed) ? '' : Math.floor(parsed);
          }
        };
        
        setFormData({
          nomor_kamar: initialData.nomor_kamar || '',
          nama_kamar: initialData.nama_unit || initialData.nama_kamar || '',
          lantai: initialData.lantai || '',
          harga_sewa_harian: parseHargaSewa(initialData.harga_sewa_harian),
          harga_sewa_mingguan: parseHargaSewa(initialData.harga_sewa_mingguan),
          harga_sewa_bulanan: parseHargaSewa(initialData.harga_sewa_bulanan),
          harga_sewa_tahunan: parseHargaSewa(initialData.harga_sewa_tahunan),
          kapasitas_orang: initialData.kapasitas_orang || '',
          status_sewa: initialData.status_sewa || 'belum_disewa',
          keterangan: initialData.deskripsi || initialData.keterangan || ''
        });

        // Parse fasilitas
        if (initialData.fasilitas_khusus) {
          try {
            const fasilitasParsed = JSON.parse(initialData.fasilitas_khusus);
            if (Array.isArray(fasilitasParsed) && fasilitasParsed.length > 0) {
              setFasilitasList(fasilitasParsed);
            } else {
              setFasilitasList([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
            }
          } catch (error) {
            console.error('Error parsing fasilitas_khusus:', error);
            if (typeof initialData.fasilitas_khusus === 'string' && initialData.fasilitas_khusus.trim()) {
              const items = initialData.fasilitas_khusus.split(',').map(item => item.trim()).filter(item => item);
              const convertedList = items.map(item => ({
                nama_inventaris: item,
                quantity: '1',
                kondisi: 'baik'
              }));
              setFasilitasList(convertedList.length > 0 ? convertedList : [{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
            } else {
              setFasilitasList([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
            }
          }
        } else {
          setFasilitasList([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
        }
      } else {
        // Reset for new entry
        setFormData({
          nomor_kamar: '',
          nama_kamar: '',
          lantai: '',
          harga_sewa_harian: '',
          harga_sewa_mingguan: '',
          harga_sewa_bulanan: '',
          harga_sewa_tahunan: '',
          kapasitas_orang: '',
          status_sewa: 'belum_disewa',
          keterangan: ''
        });
        setFasilitasList([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
      }
      setFormError('');
    }
  }, [show, isEditing, initialData]);

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleFasilitasChange = (index, field, value) => {
    const newList = [...fasilitasList];
    newList[index][field] = value;
    setFasilitasList(newList);
  };

  const handleAddFasilitas = () => {
    setFasilitasList([...fasilitasList, { nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
  };

  const handleRemoveFasilitas = (index) => {
    const newList = fasilitasList.filter((_, i) => i !== index);
    setFasilitasList(newList.length > 0 ? newList : [{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
  };

  const getSupabaseSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  };

  const handleClose = () => {
    setFormData({
      nomor_kamar: '',
      nama_kamar: '',
      lantai: '',
      harga_sewa_harian: '',
      harga_sewa_mingguan: '',
      harga_sewa_bulanan: '',
      harga_sewa_tahunan: '',
      kapasitas_orang: '',
      status_sewa: 'belum_disewa',
      keterangan: ''
    });
    setFasilitasList([{ nama_inventaris: '', quantity: '', kondisi: 'baik' }]);
    setFormError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      // Format fasilitas khusus dari array inventarisasi menjadi JSON string
      const fasilitasKhususFiltered = fasilitasList.filter(f => f.nama_inventaris.trim() !== '');
      const fasilitasKhususJSON = fasilitasKhususFiltered.length > 0 ? JSON.stringify(fasilitasKhususFiltered) : null;

      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        nomor_kamar: formData.nomor_kamar,
        nama_unit: formData.nama_kamar || formData.nomor_kamar,
        lantai: parseInt(formData.lantai) || 1,
        harga_sewa_harian: formData.harga_sewa_harian ? Math.floor(Number(parseCurrency(formData.harga_sewa_harian))) : null,
        harga_sewa_mingguan: formData.harga_sewa_mingguan ? Math.floor(Number(parseCurrency(formData.harga_sewa_mingguan))) : null,
        harga_sewa_bulanan: formData.harga_sewa_bulanan ? Math.floor(Number(parseCurrency(formData.harga_sewa_bulanan))) : null,
        harga_sewa_tahunan: formData.harga_sewa_tahunan ? Math.floor(Number(parseCurrency(formData.harga_sewa_tahunan))) : null,
        kapasitas_orang: parseInt(formData.kapasitas_orang) || 1,
        deskripsi: formData.keterangan || null,
        fasilitas_khusus: fasilitasKhususJSON
      };

      let response;

      if (isEditing && editingKamarId) {
        // Mode Edit - PUT request
        response = await fetch(`${API_URL}/otp/unit-sewa/${editingKamarId}?supabase_user_id=${session.user.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Mode Tambah - POST request
        response = await fetch(`${API_URL}/otp/unit-sewa/kamar-kos?supabase_user_id=${session.user.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || (isEditing ? 'Gagal mengupdate kamar' : 'Gagal menambahkan kamar'));
      }

      alert(isEditing ? 'Kamar berhasil diupdate!' : 'Kamar berhasil ditambahkan!');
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

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <BedDouble size={20} className="text-blue-600" />
            {isEditing ? 'Edit Kamar' : 'Tambah Kamar Baru'}
          </h3>
          <button
            onClick={onClose}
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Nomor Kamar *</label>
              <input
                type="text"
                value={formData.nomor_kamar}
                onChange={(e) => handleFormChange('nomor_kamar', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: 101"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Kamar</label>
              <input
                type="text"
                value={formData.nama_kamar}
                onChange={(e) => handleFormChange('nama_kamar', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: Kamar Deluxe"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Lantai *</label>
                <input
                  type="number"
                  value={formData.lantai}
                  onChange={(e) => handleFormChange('lantai', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Kapasitas *</label>
                <input
                  type="number"
                  value={formData.kapasitas_orang}
                  onChange={(e) => handleFormChange('kapasitas_orang', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">Harga Sewa *</label>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Harian</label>
                  <input
                    type="text"
                    value={formData.harga_sewa_harian ? formatCurrency(formData.harga_sewa_harian) : ''}
                    onChange={(e) => {
                      const raw = parseCurrency(e.target.value);
                      handleFormChange("harga_sewa_harian", raw);
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Contoh: 50.000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Mingguan</label>
                  <input
                    type="text"
                    value={formData.harga_sewa_mingguan ? formatCurrency(formData.harga_sewa_mingguan) : ''}
                    onChange={(e) => {
                      const raw = parseCurrency(e.target.value);
                      handleFormChange("harga_sewa_mingguan", raw);
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Contoh: 300.000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bulanan</label>
                  <input
                    type="text"
                    value={formData.harga_sewa_bulanan ? formatCurrency(formData.harga_sewa_bulanan) : ''}
                    onChange={(e) => {
                      const raw = parseCurrency(e.target.value);
                      handleFormChange("harga_sewa_bulanan", raw);
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Contoh: 1.500.000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tahunan</label>
                  <input
                    type="text"
                    value={formData.harga_sewa_tahunan ? formatCurrency(formData.harga_sewa_tahunan) : ''}
                    onChange={(e) => {
                      const raw = parseCurrency(e.target.value);
                      handleFormChange("harga_sewa_tahunan", raw);
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Contoh: 15.000.000"
                  />
                </div>
              </div>
            </div>

            {/* Inventarisasi Fasilitas Kamar */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Inventarisasi Fasilitas Kamar <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAddFasilitas}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
                >
                  <Plus size={16} />
                  Tambah Item
                </button>
              </div>

              <p className="text-xs text-gray-500 mb-3">
                Daftarkan inventaris fasilitas yang ada di kamar beserta jumlah dan kondisinya
              </p>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {fasilitasList.map((fasilitas, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50 relative">
                    {fasilitasList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFasilitas(index)}
                        className="absolute top-2 right-2 text-red-600 hover:text-red-800 transition-colors"
                        title="Hapus item"
                      >
                        <X size={18} />
                      </button>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-1">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Nama Inventaris *
                        </label>
                        <input
                          type="text"
                          value={fasilitas.nama_inventaris}
                          onChange={(e) => handleFasilitasChange(index, 'nama_inventaris', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Contoh: AC, Kasur, Lemari"
                          required={index === 0}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Jumlah *
                        </label>
                        <input
                          type="number"
                          value={fasilitas.quantity}
                          onChange={(e) => handleFasilitasChange(index, 'quantity', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="1"
                          min="1"
                          required={index === 0}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Kondisi *
                        </label>
                        <select
                          value={fasilitas.kondisi}
                          onChange={(e) => handleFasilitasChange(index, 'kondisi', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                          required={index === 0}
                        >
                          <option value="baik">Baik</option>
                          <option value="cukup">Cukup</option>
                          <option value="rusak">Rusak</option>
                          <option value="perlu_perbaikan">Perlu Perbaikan</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {fasilitasList.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4 border border-dashed border-gray-300 rounded-lg">
                  Belum ada inventaris. Klik "Tambah Item" untuk menambahkan.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Keterangan</label>
              <textarea
                value={formData.keterangan}
                onChange={(e) => handleFormChange('keterangan', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows="3"
                placeholder="Deskripsi kamar (opsional)"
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
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : (isEditing ? 'Update Kamar' : 'Simpan Kamar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalKamar;

