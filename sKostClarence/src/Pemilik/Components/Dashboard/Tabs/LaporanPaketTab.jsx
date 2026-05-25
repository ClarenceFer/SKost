import React, { useState } from 'react';
import { Eye, Package, Calendar, User, MapPin } from 'lucide-react';

const LaporanPaketTab = ({ 
  paketList, 
  onViewImage 
}) => {
  const [selectedImage, setSelectedImage] = useState(null);

  const handleViewImage = (imageUrl) => {
    if (imageUrl) {
      setSelectedImage(imageUrl);
      if (onViewImage) {
        onViewImage(imageUrl);
      }
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="p-4 md:p-6 border-b border-gray-200">
        <h3 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Package size={18} className="md:w-5 md:h-5" />
          Laporan Paket
        </h3>
        <p className="text-xs md:text-sm text-gray-600 mt-1">
          Daftar paket yang telah dibuat oleh pekerja di kos ini
        </p>
      </div>
      <div className="p-3 md:p-6">
        {paketList.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 text-gray-400" />
            <p>Tidak ada data paket</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View - Hidden on mobile */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Jenis Paket</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Deskripsi</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Unit/Kamar</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Pekerja</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Tanggal Dibuat</th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 whitespace-nowrap">Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {paketList.map((item) => (
                    <tr key={item.id_paket} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-700 capitalize">
                        {item.jenis_paket || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700 max-w-xs">
                        <div className="truncate" title={item.deskripsi || '-'}>
                          {item.deskripsi || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700">
                        {item.nomor_kamar ? (
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <MapPin size={14} />
                            Kamar {item.nomor_kamar}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700">
                        {item.nama_pekerja ? (
                          <span className="flex items-center gap-1">
                            <User size={14} />
                            {item.nama_pekerja}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700">
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Calendar size={14} />
                          {formatDate(item.tanggal_dibuat)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {item.foto_paket ? (
                          <button
                            onClick={() => handleViewImage(item.foto_paket)}
                            className="px-3 py-1 bg-gray-900 text-white rounded text-sm hover:bg-gray-800 transition-colors flex items-center gap-1 mx-auto whitespace-nowrap"
                          >
                            <Eye size={14} />
                            Lihat
                          </button>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View - Visible only on mobile/tablet */}
            <div className="lg:hidden space-y-4">
              {paketList.map((item) => (
                <div key={item.id_paket} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-base text-gray-900 capitalize">
                        {item.jenis_paket || '-'}
                      </h3>
                      {item.foto_paket && (
                        <button
                          onClick={() => handleViewImage(item.foto_paket)}
                          className="px-3 py-1.5 bg-gray-900 text-white rounded text-xs hover:bg-gray-800 transition-colors flex items-center gap-1.5 flex-shrink-0"
                        >
                          <Eye size={14} />
                          Foto
                        </button>
                      )}
                    </div>
                    
                    {item.deskripsi && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Deskripsi</p>
                        <p className="text-sm text-gray-700">{item.deskripsi}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      {item.nomor_kamar && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Kamar</p>
                          <p className="text-sm text-gray-700 flex items-center gap-1">
                            <MapPin size={14} />
                            Kamar {item.nomor_kamar}
                          </p>
                        </div>
                      )}
                      
                      {item.nama_pekerja && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Pekerja</p>
                          <p className="text-sm text-gray-700 flex items-center gap-1">
                            <User size={14} />
                            {item.nama_pekerja}
                          </p>
                        </div>
                      )}
                    </div>

                    {item.tanggal_dibuat && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Tanggal Dibuat</p>
                        <p className="text-sm text-gray-700 flex items-center gap-1">
                          <Calendar size={14} />
                          {formatDate(item.tanggal_dibuat)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default LaporanPaketTab;

