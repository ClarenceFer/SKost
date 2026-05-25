import React from 'react';
import { BedDouble, Plus, X, Edit, Users, Trash2, Package } from 'lucide-react';
import { Avatar } from '../../../../utils/avatarHelper';

const KamarTab = ({ 
  kamarList, 
  penyewa, 
  selectedKos,
  API_URL,
  onAddKamar, 
  onEditKamar, 
  onDeleteKamar, 
  onOpenAssignModal, 
  onRemovePenyewa,
  onSuccess
}) => {
  const handleDeleteKamarInternal = async (kamar) => {
    if (kamar.id_pengguna) {
      alert('Tidak dapat menghapus kamar yang masih memiliki penyewa. Silakan hapus penyewa terlebih dahulu.');
      return;
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus ${kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/unit-sewa/${kamar.id_unit_sewa}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal menghapus kamar');
      }

      const result = await response.json();
      alert(result.message || 'Kamar berhasil dihapus!');
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      alert(err.message || 'Gagal menghapus kamar');
      console.error('Error deleting kamar:', err);
    }
  };

  const handleRemovePenyewaInternal = async (kamar) => {
    if (!kamar.id_pengguna) {
      alert('Kamar ini tidak memiliki penyewa');
      return;
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus penyewa dari ${kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/unit-sewa/${kamar.id_unit_sewa}/remove-penyewa`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal menghapus penyewa');
      }

      const result = await response.json();
      alert(result.message || 'Penyewa berhasil dihapus dari kamar!');
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      alert(err.message || 'Gagal menghapus penyewa');
      console.error('Error removing penyewa:', err);
    }
  };
  const renderFasilitasKamar = (kamar) => {
    if (!kamar.fasilitas_khusus) return null;
    
    try {
      const fasilitas = JSON.parse(kamar.fasilitas_khusus);
      if (Array.isArray(fasilitas) && fasilitas.length > 0) {
        return (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="flex items-center gap-2 mb-3">
              <Package size={14} className="text-blue-600" />
              <p className="text-xs font-semibold text-gray-700">Inventaris Fasilitas Kamar</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200">
                    <th className="text-left py-2 px-2 font-semibold text-gray-700">Nama Item</th>
                    <th className="text-center py-2 px-2 font-semibold text-gray-700">Jumlah</th>
                    <th className="text-center py-2 px-2 font-semibold text-gray-700">Kondisi</th>
                  </tr>
                </thead>
                <tbody>
                  {fasilitas.slice(0, 3).map((item, idx) => (
                    <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2 px-2 font-medium text-gray-800">{item.nama_inventaris || 'Item'}</td>
                      <td className="py-2 px-2 text-center font-semibold text-gray-700">{item.quantity || '1'}</td>
                      <td className="py-2 px-2 text-center">
                        <span className={`inline-block px-2 py-1 rounded text-[10px] font-semibold ${
                          item.kondisi === 'baik' ? 'bg-green-100 text-green-700' :
                          item.kondisi === 'cukup' ? 'bg-yellow-100 text-yellow-700' :
                          item.kondisi === 'rusak' ? 'bg-red-100 text-red-700' :
                          item.kondisi === 'perlu_perbaikan' ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {item.kondisi === 'perlu_perbaikan' ? 'Perlu Perbaikan' : 
                           item.kondisi ? item.kondisi.charAt(0).toUpperCase() + item.kondisi.slice(1) : 'Baik'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {fasilitas.length > 3 && (
              <p className="text-[10px] text-gray-500 italic text-center mt-2">
                +{fasilitas.length - 3} item lainnya
              </p>
            )}
          </div>
        );
      }
    } catch (error) {
      // Format lama (string)
      if (typeof kamar.fasilitas_khusus === 'string' && kamar.fasilitas_khusus.trim()) {
        const items = kamar.fasilitas_khusus.split(',').map(item => item.trim()).filter(item => item).slice(0, 3);
        if (items.length > 0) {
          return (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <Package size={14} className="text-blue-600" />
                <p className="text-xs font-medium text-gray-700">Fasilitas Kamar:</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {items.map((item, idx) => (
                  <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-medium">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          );
        }
      }
    }
    return null;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-700">Daftar Kamar</h3>
          <button
            onClick={onAddKamar}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Plus size={18} />
            Tambah Kamar
          </button>
        </div>
      </div>

      <div className="p-6">
        {kamarList.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <BedDouble size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada kamar yang terdaftar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {kamarList.map((kamar) => (
              <div key={kamar.id_unit_sewa} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative">
                <button
                  onClick={() => handleDeleteKamarInternal(kamar)}
                  className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  title="Hapus Kamar"
                >
                  <X size={16} />
                </button>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <BedDouble className="text-blue-600" size={24} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-800">
                        {kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : (kamar.nama_unit || `Kamar ${kamar.id_unit_sewa}`)}
                      </h4>
                      <p className="text-xs text-gray-500">Lantai {kamar.lantai || 1}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${kamar.status_sewa === 'aktif'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                    }`}>
                    {kamar.status_sewa === 'aktif' ? 'Terisi' : 'Kosong'}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Harga:</span>
                    <span className="font-semibold text-gray-800">
                    Rp {parseFloat(kamar.harga_sewa || 0).toLocaleString('id-ID')}

                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Kapasitas:</span>
                    <span className="text-gray-800">{kamar.kapasitas_orang || 1} orang</span>
                  </div>

                  {renderFasilitasKamar(kamar)}

                  {kamar.id_pengguna && (() => {
                    const penyewaData = penyewa.find(p => String(p.id_pengguna) === String(kamar.id_pengguna));
                    return (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs text-gray-500 mb-2">Penyewa:</p>
                        <div className="flex items-center gap-2">
                          <Avatar 
                            src={penyewaData?.foto_profile} 
                            name={kamar.nama_penyewa || penyewaData?.nama_pengguna || 'Unknown'} 
                            size={32}
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-800">
                              {kamar.nama_penyewa || penyewaData?.nama_pengguna || 'Unknown'}
                            </p>
                            {penyewaData?.email && (
                              <p className="text-xs text-gray-500">{penyewaData.email}</p>
                            )}
                          </div>
                        </div>
                        {kamar.deposit && parseFloat(kamar.deposit) > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500">Deposit:</p>
                            <p className="text-sm font-semibold text-green-700">
                              Rp {parseFloat(kamar.deposit).toLocaleString('id-ID')}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEditKamar(kamar)}
                      className="flex-1 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-100 text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <Edit size={16} />
                      Edit Kamar
                    </button>
                    <button
                      onClick={() => onOpenAssignModal(kamar)}
                      className="flex-1 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg hover:bg-emerald-100 text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <Users size={16} />
                      {kamar.id_pengguna ? 'Ubah Penyewa' : 'Atur Penyewa'}
                    </button>
                  </div>
                  {kamar.id_pengguna && (
                    <button
                      onClick={() => handleRemovePenyewaInternal(kamar)}
                      className="w-full bg-red-50 text-red-700 px-3 py-2 rounded-lg hover:bg-red-100 text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} />
                      Hapus Penyewa
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default KamarTab;

