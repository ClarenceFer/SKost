import React from 'react';
import { Building2, Plus, Trash2 } from 'lucide-react';

const PengelolaTab = ({ pengelolaKos, onOpenModal, onDelete }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">Daftar Pengelola</h3>
          <p className="text-sm text-gray-500">Kelola pengelola yang mengatur kos ini</p>
        </div>
        <button
          onClick={() => onOpenModal('pengelola')}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
        >
          <Plus size={18} />
          Daftarkan Pengelola
        </button>
      </div>
      <div className="p-6">
        {pengelolaKos.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Building2 size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada pengelola terdaftar di kos ini</p>
            <button
              onClick={() => onOpenModal('pengelola')}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              Daftarkan pengelola pertama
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
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pengelolaKos.map(item => (
                  <tr key={item.id_tenaga} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {item.foto_profile ? (
                          <img
                            src={item.foto_profile}
                            alt={item.nama_pengguna}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                            <span className="text-indigo-600 font-semibold text-sm">
                              {item.nama_pengguna?.charAt(0).toUpperCase() || 'P'}
                            </span>
                          </div>
                        )}
                        <span className="text-gray-700">{item.nama_pengguna || '-'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{item.email || '-'}</td>
                    <td className="py-3 px-4 text-gray-700">{item.nomor_telepon || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onDelete(item.id_tenaga, 'pengelola')}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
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

export default PengelolaTab;












