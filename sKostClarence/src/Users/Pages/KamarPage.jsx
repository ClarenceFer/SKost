import React, { useState, useEffect } from 'react';
import { Calendar, AlertCircle, Loader2 } from 'lucide-react';
import { getUserData } from '../../utils/authUtils';
import { supabase } from '../../supabaseConfig';

const UsersPage = () => {
  const [kamarData, setKamarData] = useState([]);
  const [selectedKamar, setSelectedKamar] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get user data dari Supabase
      const user = await getUserData();
      if (user) {
        setUserData(user);
      }

      // Get Supabase session untuk access token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      // Fetch kamar data menggunakan Supabase user ID
      const API_URL = 'https://clarenceapi.smartkos.com/api';
      const response = await fetch(`${API_URL}/otp/my-rooms?supabase_user_id=${session.user.id}`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Gagal mengambil data kamar');
      }
      
      const data = await response.json();
      setKamarData(Array.isArray(data) ? data : []);
      
      if (Array.isArray(data) && data.length > 0) {
        setSelectedKamar(data[0]);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };


  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" />
          <p className="text-gray-600">Memuat data kamar...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-800 mb-1">Error</h3>
              <p className="text-sm text-red-700">{error}</p>
              <button 
                onClick={() => fetchData()}
                className="mt-3 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 rounded text-sm font-medium transition"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedKamar) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600 mb-4">Anda belum memiliki kamar yang disewa</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        {/* Pilihan Kamar jika lebih dari 1 */}
        {kamarData.length > 1 && (
          <div className="mb-4 sm:mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Pilih Kamar
            </label>
            <select 
              value={selectedKamar.id_unit_sewa}
              onChange={(e) => {
                const kamar = kamarData.find(k => k.id_unit_sewa === parseInt(e.target.value));
                setSelectedKamar(kamar);
              }}
              className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {kamarData.map(kamar => (
                <option key={kamar.id_unit_sewa} value={kamar.id_unit_sewa}>
                  {kamar.nama_unit} - {kamar.nama_properti}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Header Kamar dengan Badge */}
        <div className="border border-gray-200 rounded-lg p-4 sm:p-6 mb-6">
          <div className="flex flex-col gap-4">
            {/* Bagian Kiri - Info Kamar & Quick Stats */}
            <div className="flex-1 w-full">
              <div className="flex items-start gap-3 mb-4">
                {/* Icon Kamar */}
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </div>
                
                {/* Nama Kamar */}
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-semibold text-gray-900 mb-1">
                    {selectedKamar.nama_unit}
                  </h1>
                  <p className="text-sm text-gray-600 mb-3">{selectedKamar.nama_properti}</p>
                  
                  {/* Quick Stats */}
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex items-center gap-1.5 text-gray-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>
                        {(() => {
                          const start = new Date(selectedKamar.tanggal_mulai_sewa);
                          const end = new Date(selectedKamar.tanggal_selesai_sewa);
                          const now = new Date();
                          const diffTime = end - now;
                          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                          
                          if (selectedKamar.status_sewa === 'aktif' && diffDays > 0) {
                            return `${diffDays} hari lagi`;
                          } else if (selectedKamar.status_sewa === 'selesai') {
                            return 'Selesai';
                          } else {
                            return 'Tidak aktif';
                          }
                        })()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-900">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-medium">
                        {formatCurrency(selectedKamar.harga_sewa)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Badge Status */}
              <div className="flex flex-wrap gap-2">
                <span className={`inline-flex items-center px-3 py-1 rounded text-xs font-medium ${
                  selectedKamar.status_sewa === 'aktif' ? 'bg-green-50 text-green-700 border border-green-200' :
                  selectedKamar.status_sewa === 'selesai' ? 'bg-gray-50 text-gray-700 border border-gray-200' :
                  'bg-red-50 text-red-700 border border-red-200'
                }`}>
                  {selectedKamar.status_sewa === 'aktif' ? 'Aktif' : 
                   selectedKamar.status_sewa === 'selesai' ? 'Selesai' : 'Dibatalkan'}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200 capitalize">
                  Sewa {selectedKamar.durasi}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Info Unit */}
        <div className="border border-gray-200 rounded-lg p-4 sm:p-6 mb-6">
          <h2 className="text-base font-medium text-gray-900 mb-4 pb-2 border-b">
            Informasi Unit
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Tipe Unit</p>
              <p className="text-sm font-medium text-gray-900">
                {selectedKamar.id_tipe_unit}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Lantai</p>
              <p className="text-sm font-medium text-gray-900">
                Lantai {selectedKamar.lantai}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Kapasitas</p>
              <p className="text-sm font-medium text-gray-900">
                {selectedKamar.kapasitas_orang} Orang
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Status Unit</p>
              <p className="text-sm font-medium text-gray-900">
                {selectedKamar.status_isi ? 'Terisi' : 'Kosong'}
              </p>
            </div>
          </div>

          {(selectedKamar.alamat_lengkap || selectedKamar.alamat) && (
            <div className="mt-6 pt-4 border-t">
              <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Alamat Lengkap</p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {selectedKamar.alamat_lengkap || selectedKamar.alamat}
              </p>
              {(selectedKamar.kota || selectedKamar.provinsi) && (
                <p className="text-sm text-gray-600 mt-1">
                  {selectedKamar.kota && selectedKamar.provinsi 
                    ? `${selectedKamar.kota}, ${selectedKamar.provinsi}`
                    : selectedKamar.kota || selectedKamar.provinsi}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Info Sewa */}
        <div className="border border-gray-200 rounded-lg p-4 sm:p-6 mb-6">
          <h3 className="text-base font-medium text-gray-900 mb-4 pb-2 border-b">
            Informasi Sewa
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Tanggal Mulai</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(selectedKamar.tanggal_mulai_sewa)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Tanggal Selesai</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(selectedKamar.tanggal_selesai_sewa)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Harga Sewa</p>
              <p className="text-base font-semibold text-gray-900">
                {formatCurrency(selectedKamar.harga_sewa)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Tanggal Kontrak</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(selectedKamar.tanggal_dibuat)}
              </p>
            </div>
          </div>
        </div>

        {/* Fasilitas Umum Kost */}
        {selectedKamar.fasilitas_umum && (
          <div className="border border-gray-200 rounded-lg p-4 sm:p-6 mb-6">
            <h3 className="text-base font-medium text-gray-900 mb-4 pb-2 border-b">
              Fasilitas Umum Kost
            </h3>
            <div className="flex flex-wrap gap-2">
              {selectedKamar.fasilitas_umum.split(/[,\n]/).map((fasilitas, index) => {
                const trimmed = fasilitas.trim();
                return trimmed ? (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1.5 rounded text-sm text-gray-700 bg-gray-50 border border-gray-200"
                  >
                    {trimmed}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        )}

        {/* Fasilitas Khusus Kamar */}
        {selectedKamar.fasilitas_khusus && (
          <div className="border border-gray-200 rounded-lg p-4 sm:p-6 mb-6">
            <h3 className="text-base font-medium text-gray-900 mb-4 pb-2 border-b">
              Fasilitas Khusus Kamar
            </h3>
            
            {(() => {
              try {
                // Parse JSON array
                const fasilitas = JSON.parse(selectedKamar.fasilitas_khusus);
                if (Array.isArray(fasilitas) && fasilitas.length > 0) {
                  return (
                    <div className="overflow-x-auto -mx-4 sm:mx-0">
                      <div className="inline-block min-w-full align-middle sm:px-0 px-4">
                        {/* Desktop Table */}
                        <table className="hidden sm:table w-full">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left py-3 px-4 font-medium text-gray-700 text-sm">Nama Item</th>
                              <th className="text-center py-3 px-4 font-medium text-gray-700 text-sm">Jumlah</th>
                              <th className="text-center py-3 px-4 font-medium text-gray-700 text-sm">Kondisi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {fasilitas.map((item, index) => (
                              <tr key={index}>
                                <td className="py-3 px-4">
                                  <span className="text-sm text-gray-900">{item.nama_inventaris || 'Item'}</span>
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs font-medium">
                                    {item.quantity || 1}x
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span className={`inline-block px-3 py-1 rounded text-xs font-medium ${
                                    item.kondisi === 'baik' ? 'bg-green-50 text-green-700 border border-green-200' :
                                    item.kondisi === 'cukup' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                                    item.kondisi === 'rusak' ? 'bg-red-50 text-red-700 border border-red-200' :
                                    item.kondisi === 'perlu_perbaikan' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                                    'bg-gray-50 text-gray-700 border border-gray-200'
                                  }`}>
                                    {item.kondisi === 'perlu_perbaikan' ? 'Perlu Perbaikan' : 
                                     item.kondisi ? item.kondisi.charAt(0).toUpperCase() + item.kondisi.slice(1) : 'Baik'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        
                        {/* Mobile Cards */}
                        <div className="sm:hidden space-y-3">
                          {fasilitas.map((item, index) => (
                            <div key={index} className="border border-gray-200 rounded-lg p-3">
                              <div className="flex items-start justify-between mb-2">
                                <span className="text-sm font-medium text-gray-900">{item.nama_inventaris || 'Item'}</span>
                                <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs font-medium">
                                  {item.quantity || 1}x
                                </span>
                              </div>
                              <div>
                                <span className={`inline-block px-3 py-1 rounded text-xs font-medium ${
                                  item.kondisi === 'baik' ? 'bg-green-50 text-green-700 border border-green-200' :
                                  item.kondisi === 'cukup' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                                  item.kondisi === 'rusak' ? 'bg-red-50 text-red-700 border border-red-200' :
                                  item.kondisi === 'perlu_perbaikan' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                                  'bg-gray-50 text-gray-700 border border-gray-200'
                                }`}>
                                  {item.kondisi === 'perlu_perbaikan' ? 'Perlu Perbaikan' : 
                                   item.kondisi ? item.kondisi.charAt(0).toUpperCase() + item.kondisi.slice(1) : 'Baik'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }
              } catch (error) {
                // Format lama (string dengan koma)
                if (typeof selectedKamar.fasilitas_khusus === 'string') {
                  const items = selectedKamar.fasilitas_khusus.split(',').map(item => item.trim()).filter(item => item);
                  if (items.length > 0) {
                    return (
                      <div className="flex flex-wrap gap-2">
                        {items.map((fasilitas, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-3 py-1.5 rounded text-sm text-gray-700 bg-gray-50 border border-gray-200"
                          >
                            {fasilitas}
                          </span>
                        ))}
                      </div>
                    );
                  }
                }
              }
              return <p className="text-gray-500 text-sm">Tidak ada data fasilitas</p>;
            })()}
          </div>
        )}

        {/* Jadwal Kebersihan */}
        {selectedKamar.jadwal_kebersihan && (
          <div className="border border-gray-200 rounded-lg p-4 sm:p-6">
            <h3 className="text-base font-medium text-gray-900 mb-4 pb-2 border-b">
              Jadwal Kebersihan
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed">
              {selectedKamar.jadwal_kebersihan}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersPage;