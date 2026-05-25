import React, { useState } from 'react';
import { FileText, Download } from 'lucide-react';

const LaporanKeuanganPenyewaTab = ({ 
  laporanKeuanganPenyewa,
  filterBulanLaporan,
  filterTahunLaporan,
  onFilterChange,
  onExportLaporan
}) => {
  const [selectedPenyewaLaporan, setSelectedPenyewaLaporan] = useState(null);

  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-700">Laporan Keuangan Penyewa</h3>
            <p className="text-sm text-gray-500 mt-1">Laporan tagihan lengkap untuk setiap penyewa</p>
          </div>
          <div className="flex gap-2">
            <select
              value={filterBulanLaporan}
              onChange={(e) => onFilterChange('bulan', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Semua Bulan</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(bulan => (
                <option key={bulan} value={bulan}>
                  {new Date(2024, bulan - 1).toLocaleDateString('id-ID', { month: 'long' })}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={filterTahunLaporan}
              onChange={(e) => onFilterChange('tahun', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-24"
              placeholder="Tahun"
              min="2020"
              max="2100"
            />
          </div>
        </div>
      </div>

      <div className="p-6">
        {laporanKeuanganPenyewa.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FileText size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada data laporan keuangan</p>
          </div>
        ) : (
          <div className="space-y-6">
            {laporanKeuanganPenyewa.map((penyewa) => (
              <div key={penyewa.id_pengguna} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800">{penyewa.nama_pengguna}</h4>
                    <p className="text-sm text-gray-600">{penyewa.email}</p>
                    <p className="text-sm text-gray-600">Kamar: {penyewa.nomor_kamar || penyewa.nomor_kamar || '-'}</p>
                    {penyewa.tanggal_mulai_sewa && (
                      <p className="text-xs text-gray-500 mt-1">
                        Mulai Sewa: {new Date(penyewa.tanggal_mulai_sewa).toLocaleDateString('id-ID')}
                      </p>
                    )}
                    {penyewa.deposit && parseFloat(penyewa.deposit) > 0 && (
                      <p className="text-xs text-green-600 mt-1 font-medium">
                        Deposit: Rp {parseFloat(penyewa.deposit).toLocaleString('id-ID')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => onExportLaporan(penyewa)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    <Download size={16} />
                    Export CSV
                  </button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Sewa Bulanan</p>
                    <p className="text-sm font-semibold text-blue-700">
                      Rp {parseFloat(penyewa.total_sewa || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-cyan-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Air</p>
                    <p className="text-sm font-semibold text-cyan-700">
                      Rp {parseFloat(penyewa.total_air || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Listrik</p>
                    <p className="text-sm font-semibold text-yellow-700">
                      Rp {parseFloat(penyewa.total_listrik || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Denda</p>
                    <p className="text-sm font-semibold text-red-700">
                      Rp {parseFloat(penyewa.total_denda || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Maintenance</p>
                    <p className="text-sm font-semibold text-orange-700">
                      Rp {parseFloat(penyewa.total_maintenance || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Denda Keterlambatan</p>
                    <p className="text-sm font-semibold text-purple-700">
                      Rp {parseFloat(penyewa.total_denda_keterlambatan || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Total Summary */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-center">
                    <p className="text-white font-semibold">Total Semua Tagihan</p>
                    <p className="text-white text-xl font-bold">
                      Rp {parseFloat(penyewa.total_semua_tagihan || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Status Summary */}
                <div className="grid grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <p className="text-xs text-gray-600">Lunas</p>
                    <p className="text-lg font-semibold text-green-600">{penyewa.jumlah_lunas || 0}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-600">Belum Dibayar</p>
                    <p className="text-lg font-semibold text-yellow-600">{penyewa.jumlah_belum_dibayar || 0}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-600">Terlambat</p>
                    <p className="text-lg font-semibold text-red-600">{penyewa.jumlah_terlambat || 0}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-600">Menunggu Konfirmasi</p>
                    <p className="text-lg font-semibold text-blue-600">{penyewa.jumlah_menunggu_konfirmasi || 0}</p>
                  </div>
                </div>

                {/* Detail Tagihan */}
                {penyewa.tagihan_detail && penyewa.tagihan_detail.length > 0 && (
                  <div className="mt-4">
                    <button
                      onClick={() => setSelectedPenyewaLaporan(selectedPenyewaLaporan === penyewa.id_pengguna ? null : penyewa.id_pengguna)}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-700">
                        Detail Tagihan ({penyewa.tagihan_detail.length} item)
                      </span>
                      <span className="text-gray-500">
                        {selectedPenyewaLaporan === penyewa.id_pengguna ? '▲' : '▼'}
                      </span>
                    </button>
                    
                    {selectedPenyewaLaporan === penyewa.id_pengguna && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-2 px-3 text-gray-600 font-medium">Tanggal</th>
                              <th className="text-left py-2 px-3 text-gray-600 font-medium">Jenis</th>
                              <th className="text-right py-2 px-3 text-gray-600 font-medium">Jumlah Tagihan</th>
                              <th className="text-right py-2 px-3 text-gray-600 font-medium">Denda</th>
                              <th className="text-right py-2 px-3 text-gray-600 font-medium">Total</th>
                              <th className="text-center py-2 px-3 text-gray-600 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {penyewa.tagihan_detail.map((tagihan) => (
                              <tr key={tagihan.id_tagihan} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-gray-700">
                                  {new Date(tagihan.tanggal_terbit).toLocaleDateString('id-ID')}
                                </td>
                                <td className="py-2 px-3 text-gray-700 capitalize">
                                  {tagihan.jenis_tagihan === 'sewa_bulanan' ? 'Sewa Bulanan' :
                                   tagihan.jenis_tagihan === 'air' ? 'Air' :
                                   tagihan.jenis_tagihan === 'listrik' ? 'Listrik' :
                                   tagihan.jenis_tagihan === 'denda' ? 'Denda' :
                                   tagihan.jenis_tagihan === 'maintenance' ? 'Maintenance' :
                                   tagihan.jenis_tagihan}
                                </td>
                                <td className="py-2 px-3 text-right text-gray-700">
                                  Rp {parseFloat(tagihan.jumlah_tagihan || 0).toLocaleString('id-ID')}
                                </td>
                                <td className="py-2 px-3 text-right text-red-600">
                                  {parseFloat(tagihan.denda || 0) > 0 ? `Rp ${parseFloat(tagihan.denda).toLocaleString('id-ID')}` : '-'}
                                </td>
                                <td className="py-2 px-3 text-right font-semibold text-gray-800">
                                  Rp {parseFloat(tagihan.total_akhir || 0).toLocaleString('id-ID')}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    tagihan.status_pembayaran === 'lunas' ? 'bg-green-100 text-green-700' :
                                    tagihan.status_pembayaran === 'terlambat' ? 'bg-red-100 text-red-700' :
                                    tagihan.status_pembayaran === 'menunggu_konfirmasi' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {tagihan.status_pembayaran === 'lunas' ? 'Lunas' :
                                     tagihan.status_pembayaran === 'terlambat' ? 'Terlambat' :
                                     tagihan.status_pembayaran === 'menunggu_konfirmasi' ? 'Menunggu' :
                                     'Belum Lunas'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LaporanKeuanganPenyewaTab;

