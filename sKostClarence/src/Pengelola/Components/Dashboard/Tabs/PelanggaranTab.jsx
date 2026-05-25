import React from 'react';
import { CircleAlert, Plus, Eye, Pencil, Trash2 } from 'lucide-react';

const PelanggaranTab = ({ 
  pelanggaran, 
  penyewa,
  kamarList,
  onAddPelanggaran, 
  onEditPelanggaran, 
  onDeletePelanggaran,
  onViewImage 
}) => {
  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-700">Daftar Pelanggaran</h3>
          <button
            onClick={onAddPelanggaran}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
          >
            <Plus size={18} />
            Tambah Pelanggaran
          </button>
        </div>
      </div>
      <div className="p-6">
        {pelanggaran.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CircleAlert size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada pelanggaran yang tercatat</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Penyewa</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Unit</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Jenis Pelanggaran</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Tanggal</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Deskripsi</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Status</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Bukti</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pelanggaran.map((item) => {
                  // Gunakan nama_penyewa dari query jika ada, atau cari dari penyewa list
                  const namaPenyewa = item.nama_penyewa || penyewa.find(p => {
                    const kamar = kamarList.find(k => k.id_unit_sewa === item.id_unit_sewa);
                    return kamar && String(p.id_pengguna) === String(kamar.id_pengguna);
                  })?.nama_pengguna || 'Tidak diketahui';

                  const kamarData = kamarList.find(k => k.id_unit_sewa === item.id_unit_sewa);
                  const unitName = kamarData?.nomor_kamar ? `Kamar ${kamarData.nomor_kamar}` : (item.nama_unit || kamarData?.nama_kamar || `Unit ${item.id_unit_sewa}`);
                  const lantai = item.lantai || kamarData?.lantai;

                  return (
                    <tr key={item.id_pelanggaran} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-700">
                        {namaPenyewa}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {unitName}{lantai ? ` (Lt. ${lantai})` : ''}
                      </td>
                      <td className="py-3 px-4 text-gray-700 capitalize">
                        {item.jenis_pelanggaran?.replace(/_/g, ' ') || '-'}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {item.tanggal_pelanggaran ? new Date(item.tanggal_pelanggaran).toLocaleDateString('id-ID') : '-'}
                      </td>
                      <td className="py-3 px-4 text-gray-700 max-w-xs truncate" title={item.deskripsi || '-'}>
                        {item.deskripsi || '-'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${item.status_penanganan === 'Sudah Ditangani'
                          ? 'bg-green-100 text-green-700'
                          : item.status_penanganan === 'Sedang Ditangani'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                          }`}>
                          {item.status_penanganan || 'Belum Ditangani'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {item.bukti_pelanggaran ? (
                          <button
                            onClick={() => onViewImage(item.bukti_pelanggaran)}
                            className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm flex items-center gap-1 mx-auto"
                          >
                            <Eye size={14} />
                            Lihat
                          </button>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => onEditPelanggaran(item)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit pelanggaran"
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            onClick={() => onDeletePelanggaran(item.id_pelanggaran)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Hapus pelanggaran"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PelanggaranTab;

