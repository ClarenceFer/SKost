import React from 'react';
import { Package, Plus, Trash2, AlertTriangle, Edit } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const StokTab = ({ 
  stokBarang, 
  selectedKos,
  API_URL, 
  onAddStok,
  onEditStok,
  onUpdateQuantity,
  onDeleteStok,
  onSuccess 
}) => {
  const handleDeleteStokInternal = async (id) => {
    if (!window.confirm('Hapus stok barang ini?')) return;

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const supabaseUserId = session.user.id;
      const response = await fetch(`${API_URL}/otp/stok-barang/${id}?supabase_user_id=${supabaseUserId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menghapus stok barang');
      }

      alert(data.message || 'Stok barang berhasil dihapus!');
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error) {
      console.error('Error menghapus stok:', error);
      alert(error.message || 'Gagal menghapus stok barang');
    }
  };

  const lowStockItems = stokBarang.filter(item => item.minimal_stok > 0 && item.jumlah_stok <= item.minimal_stok);
  
  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">Stok Barang</h3>
          <p className="text-sm text-gray-500">Kelola inventaris barang di kos</p>
        </div>
        <button
          onClick={onAddStok}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
        >
          <Plus size={18} />
          Tambah Stok
        </button>
      </div>
      <div className="p-6">
        {/* Notifikasi Stok Rendah */}
        {lowStockItems.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <div className="flex-1">
                <h4 className="font-semibold text-red-900 mb-2">⚠️ Peringatan: Stok Rendah!</h4>
                <p className="text-sm text-red-800 mb-2">
                  Ada {lowStockItems.length} item yang perlu restock:
                </p>
                <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                  {lowStockItems.map(item => (
                    <li key={item.id || item.id_stok}>
                      <strong>{item.nama_barang}</strong> - Stok: {item.jumlah_stok} {item.satuan} 
                      {item.minimal_stok > 0 && ` (Minimal: ${item.minimal_stok} ${item.satuan})`}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {stokBarang.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada stok barang</p>
            <button
              onClick={onAddStok}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              Tambah stok pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Nama Barang</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Posisi Barang</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Jumlah</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Minimal Stok</th>
                  <th className="text-right py-3 px-4 text-gray-600 font-medium">Harga Satuan</th>
                  <th className="text-right py-3 px-4 text-gray-600 font-medium">Total Nilai</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {stokBarang.map((item, index) => {
                  const isStokRendah = item.minimal_stok > 0 && item.jumlah_stok <= item.minimal_stok;
                  return (
                    <tr 
                      key={item.id || item.id_stok || `stok-${index}-${item.nama_barang}`} 
                      className={`border-b border-gray-100 hover:bg-gray-50 ${isStokRendah ? 'bg-red-50' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {item.foto_barang ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200 bg-gray-100">
                              <img
                                src={item.foto_barang}
                                alt={item.nama_barang}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Hide image and show icon fallback
                                  e.target.style.display = 'none';
                                  const fallback = document.createElement('div');
                                  fallback.className = `w-10 h-10 rounded-lg flex items-center justify-center ${isStokRendah ? 'bg-red-100' : 'bg-purple-100'}`;
                                  fallback.innerHTML = `<svg class="${isStokRendah ? 'text-red-600' : 'text-purple-600'}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`;
                                  e.target.parentElement.appendChild(fallback);
                                }}
                              />
                            </div>
                          ) : (
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isStokRendah ? 'bg-red-100' : 'bg-purple-100'}`}>
                              <Package className={isStokRendah ? 'text-red-600' : 'text-purple-600'} size={20} />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-gray-800">{item.nama_barang}</p>
                              {isStokRendah && (
                                <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1">
                                  <AlertTriangle size={12} />
                                  Restock!
                                </span>
                              )}
                            </div>
                            {item.keterangan && (
                              <p className="text-xs text-gray-500">{item.keterangan}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                          {item.posisi_barang}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onUpdateQuantity(item, 'keluar')}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
                            title="Kurangi stok"
                          >
                            <span className="font-bold">-</span>
                          </button>
                          <span className={`font-semibold min-w-[80px] ${isStokRendah ? 'text-red-700' : 'text-gray-800'}`}>
                            {item.jumlah_stok} {item.satuan}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(item, 'masuk')}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors border border-green-200"
                            title="Tambah stok"
                          >
                            <span className="font-bold">+</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {item.minimal_stok > 0 ? (
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            isStokRendah 
                              ? 'bg-red-100 text-red-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {item.minimal_stok} {item.satuan}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        Rp {item.harga_satuan?.toLocaleString('id-ID') || '0'}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-800">
                        Rp {((item.jumlah_stok || 0) * (item.harga_satuan || 0)).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onEditStok(item)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit stok"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={async () => {
                              const stokId = item.id || item.id_stok;
                              if (onDeleteStok && typeof onDeleteStok === 'function') {
                                try {
                                  await onDeleteStok(stokId);
                                } catch (error) {
                                  console.error('Error calling onDeleteStok:', error);
                                  // Fallback to internal handler if external handler fails
                                  await handleDeleteStokInternal(stokId);
                                }
                              } else {
                                await handleDeleteStokInternal(stokId);
                              }
                            }}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Hapus stok"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-300 bg-gray-50">
                  <td colSpan="5" className="py-3 px-4 text-right font-semibold text-gray-700">
                    Total Nilai Stok:
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-gray-900">
                    Rp {stokBarang.reduce((total, item) => total + ((item.jumlah_stok || 0) * (item.harga_satuan || 0)), 0).toLocaleString('id-ID')}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default StokTab;

