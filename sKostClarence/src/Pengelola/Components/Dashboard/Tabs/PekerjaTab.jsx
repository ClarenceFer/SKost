import React from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';
import { Avatar } from '../../../../utils/avatarHelper';

const PekerjaTab = ({ pekerjaKos, onAddPekerja, onDeletePekerja }) => {
  const handleOpenTenagaModal = (type) => {
    onAddPekerja(type);
  };
  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">Daftar Pekerja</h3>
          <p className="text-sm text-gray-500">Kelola pekerja yang bertugas di kos ini</p>
        </div>
        <button
          onClick={() => handleOpenTenagaModal('pekerja')}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
        >
          <Plus size={18} />
          Daftarkan Pekerja
        </button>
      </div>
      <div className="p-6">
        {pekerjaKos.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada pekerja terdaftar di kos ini</p>
            <button
              onClick={() => handleOpenTenagaModal('pekerja')}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              Daftarkan pekerja pertama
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
                {pekerjaKos.map(item => (
                  <tr key={item.id_tenaga} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar 
                          src={item.foto_profile} 
                          name={item.nama_pengguna || 'Pekerja'} 
                          size={32}
                        />
                        <span className="text-gray-700">{item.nama_pengguna || '-'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{item.email || '-'}</td>
                    <td className="py-3 px-4 text-gray-700">{item.nomor_telepon || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onDeletePekerja(item.id_tenaga, 'pekerja')}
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

export default PekerjaTab;

