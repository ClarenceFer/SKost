import React from 'react';
import { Plus, Eye, CheckCircle } from 'lucide-react';

const TagihanTab = ({ 
  laporanTagihan, 
  approvingTagihan,
  onAddTagihan, 
  onApproveTagihan, 
  onViewBukti 
}) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Laporan Tagihan</h3>
        <button
          onClick={onAddTagihan}
          className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
        >
          <Plus size={18} />
          Tambah Tagihan
        </button>
      </div>
      <div className="p-6">
        {laporanTagihan.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>Tidak ada data tagihan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Jenis</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Unit</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Tanggal</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-700">Jumlah</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Status</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {laporanTagihan.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-700 capitalize">
                      {item.rawData.jenis_tagihan.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">
                      {item.rawData.nomor_kamar ? `Kamar ${item.rawData.nomor_kamar}` : `Unit ${item.rawData.id_unit_sewa}`}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">{item.tanggal}</td>
                    <td className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      Rp {item.rawData.total_tagihan.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`${item.statusColor} text-white px-3 py-1 rounded text-xs`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.rawData.status_tagihan === 'menunggu_konfirmasi' && (
                        <div className="flex gap-2 justify-center">
                          {item.rawData.foto_bukti_pembayaran && (
                            <button
                              onClick={() => onViewBukti(item.rawData)}
                              className="px-3 py-1 bg-gray-900 text-white rounded text-sm hover:bg-gray-800 transition-colors flex items-center gap-1"
                            >
                              <Eye size={14} />
                              Lihat Bukti
                            </button>
                          )}
                          <button
                            onClick={() => onApproveTagihan(item.id)}
                            disabled={approvingTagihan}
                            className="px-3 py-1 bg-gray-700 text-white rounded text-sm hover:bg-gray-600 transition-colors flex items-center gap-1 disabled:bg-gray-400 disabled:cursor-not-allowed"
                          >
                            {approvingTagihan ? '...' : (
                              <>
                                <CheckCircle size={14} />
                                Approve
                              </>
                            )}
                          </button>
                        </div>
                      )}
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

export default TagihanTab;



