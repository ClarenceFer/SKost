import React from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';

const PenyewaTab = ({ penyewa, kamarList, onAddPenyewa, onRemovePenyewa }) => {
  const handleAddPenyewa = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('handleAddPenyewa clicked', { 
      hasHandler: !!onAddPenyewa, 
      handlerType: typeof onAddPenyewa 
    });
    if (onAddPenyewa && typeof onAddPenyewa === 'function') {
      console.log('Calling onAddPenyewa()');
      onAddPenyewa();
    } else {
      console.error('onAddPenyewa handler is not defined or not a function', {
        onAddPenyewa,
        type: typeof onAddPenyewa
      });
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm relative" style={{ zIndex: 1 }}>
      <div className="p-6 border-b border-gray-200 relative" style={{ zIndex: 2 }}>
        <div className="flex justify-between items-center relative" style={{ zIndex: 3 }}>
          <h3 className="text-lg font-semibold text-gray-700">Daftar Penyewa</h3>
                  <button
                    type="button"
                    onClick={handleAddPenyewa}
                    onMouseDown={(e) => e.stopPropagation()}
                    onMouseUp={(e) => e.stopPropagation()}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors cursor-pointer relative"
                    style={{ 
                      zIndex: 10,
                      pointerEvents: 'auto',
                      position: 'relative'
                    }}
                  >
                    <Plus size={18} />
                    Daftarkan Penyewa
                  </button>
        </div>
      </div>
      <div className="p-6">
        {penyewa.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada penyewa terdaftar di kos ini</p>
                    <button
                      type="button"
                      onClick={handleAddPenyewa}
                      onMouseDown={(e) => e.stopPropagation()}
                      onMouseUp={(e) => e.stopPropagation()}
                      className="mt-4 text-blue-600 hover:text-blue-700 font-medium cursor-pointer relative"
                      style={{ 
                        zIndex: 10,
                        pointerEvents: 'auto',
                        position: 'relative'
                      }}
                    >
                      Daftarkan penyewa pertama
                    </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Nama</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Email</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">No. Telepon</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Status</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {penyewa.map((item) => (
                  <tr key={item.id_pengguna} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {item.foto_profile ? (
                          <img
                            src={item.foto_profile}
                            alt={item.nama_pengguna}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-blue-600 font-semibold text-sm">
                              {item.nama_pengguna.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <span className="text-gray-700">{item.nama_pengguna}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{item.email}</td>
                    <td className="py-3 px-4 text-gray-700">{item.nomor_telepon || '-'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm ${item.status_penempatan === 'menunggu_kamar'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-green-100 text-green-700'
                          }`}
                      >
                        {item.status_penempatan === 'menunggu_kamar' ? 'Menunggu kamar' : 'Aktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onRemovePenyewa(item, kamarList)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus penyewa dari kos"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PenyewaTab;

