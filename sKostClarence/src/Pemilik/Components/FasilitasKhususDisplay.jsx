import React from 'react';
import { Package } from 'lucide-react';

// Komponen reusable untuk menampilkan fasilitas khusus kamar
export const FasilitasKhususDisplay = ({ fasilitasKhusus, maxItems = 3, showTable = true }) => {
  if (!fasilitasKhusus) return null;

  // Parse fasilitas
  let fasilitas = [];
  try {
    const parsed = JSON.parse(fasilitasKhusus);
    if (Array.isArray(parsed) && parsed.length > 0) {
      fasilitas = parsed;
    }
  } catch (error) {
    // Jika format lama (string dengan koma)
    if (typeof fasilitasKhusus === 'string' && fasilitasKhusus.trim()) {
      const items = fasilitasKhusus.split(',').map(item => item.trim()).filter(item => item);
      fasilitas = items.map(item => ({
        nama_inventaris: item,
        quantity: 1,
        kondisi: 'baik'
      }));
    }
  }

  if (fasilitas.length === 0) return null;

  const displayItems = maxItems ? fasilitas.slice(0, maxItems) : fasilitas;
  const hasMore = maxItems && fasilitas.length > maxItems;

  // Tampilan tabel
  if (showTable) {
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
              {displayItems.map((item, idx) => (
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
        
        {hasMore && (
          <p className="text-[10px] text-gray-500 italic text-center mt-2">
            +{fasilitas.length - maxItems} item lainnya
          </p>
        )}
      </div>
    );
  }

  // Tampilan list (compact)
  return (
    <div className="mt-3 pt-3 border-t border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        <Package size={14} className="text-blue-600" />
        <p className="text-xs font-medium text-gray-700">Fasilitas:</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {displayItems.map((item, idx) => (
          <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-medium">
            {item.nama_inventaris} ({item.quantity || 1}x)
          </span>
        ))}
        {hasMore && (
          <span className="text-xs text-gray-500 italic">+{fasilitas.length - maxItems} lagi</span>
        )}
      </div>
    </div>
  );
};

export default FasilitasKhususDisplay;













