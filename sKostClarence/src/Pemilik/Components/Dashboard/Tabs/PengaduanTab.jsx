import React from 'react';
import { MessageSquare, Edit } from 'lucide-react';

const PengaduanTab = ({ pengaduanList, onRespond }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-700">Daftar Pengaduan Penyewa</h3>
        <p className="text-sm text-gray-500">Kelola dan respon pengaduan dari penyewa</p>
      </div>

      <div className="p-6">
        {pengaduanList.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <MessageSquare size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada pengaduan dari penyewa</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pengaduanList.map((pengaduan) => (
              <div
                key={pengaduan.id_pengaduan}
                className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-start gap-3">
                    {pengaduan.foto_profile ? (
                      <img
                        src={pengaduan.foto_profile}
                        alt={pengaduan.nama_pengguna}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 font-semibold">
                          {pengaduan.nama_pengguna?.charAt(0).toUpperCase() || 'P'}
                        </span>
                      </div>
                    )}
                    <div>
                      <h4 className="font-semibold text-gray-800">{pengaduan.nama_pengguna}</h4>
                      <p className="text-sm text-gray-500">{pengaduan.email}</p>
                      {pengaduan.nama_unit && (
                        <p className="text-xs text-gray-400 mt-1">
                          {pengaduan.nama_unit} {pengaduan.lantai && `(Lt. ${pengaduan.lantai})`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      pengaduan.status_keluhan === 'selesai' ? 'bg-green-100 text-green-700' :
                      pengaduan.status_keluhan === 'dalam_proses' ? 'bg-yellow-100 text-yellow-700' :
                      pengaduan.status_keluhan === 'ditolak' ? 'bg-red-100 text-red-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {pengaduan.status_keluhan}
                    </span>
                    <span className="text-xs text-gray-400">
                      #{pengaduan.id_pengaduan}
                    </span>
                  </div>
                </div>

                {/* Deskripsi Pengaduan */}
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-600 mb-1">Pengaduan:</p>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">
                    {pengaduan.deskripsi}
                  </p>
                </div>

                {/* Tanggal */}
                <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                  <span>
                    Dibuat: {new Date(pengaduan.tanggal_pengaduan).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                  {pengaduan.tanggal_update && pengaduan.tanggal_update !== pengaduan.tanggal_pengaduan && (
                    <span>
                      Diupdate: {new Date(pengaduan.tanggal_update).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  )}
                </div>

                {/* Respon Admin */}
                {pengaduan.respon_admin ? (
                  <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-2">Respon Anda:</p>
                    <p className="text-gray-700 text-sm">{pengaduan.respon_admin}</p>
                  </div>
                ) : (
                  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-700">Belum ada respon</p>
                  </div>
                )}

                {/* Action Button */}
                <button
                  onClick={() => onRespond(pengaduan)}
                  className="w-full bg-blue-50 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-100 text-sm font-medium flex items-center justify-center gap-2"
                >
                  <Edit size={16} />
                  {pengaduan.respon_admin ? 'Edit Respon' : 'Beri Respon'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PengaduanTab;












