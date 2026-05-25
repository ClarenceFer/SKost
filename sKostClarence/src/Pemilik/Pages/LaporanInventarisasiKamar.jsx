import React, { useState, useEffect } from 'react';
import { Package, BedDouble, ChevronDown, ChevronUp, AlertCircle, CheckCircle, AlertTriangle, Search } from 'lucide-react';
import { supabase } from '../../supabaseConfig';

const LaporanInventarisasiKamar = () => {
  const [kamarList, setKamarList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKos, setSelectedKos] = useState(null);
  const [myKosList, setMyKosList] = useState([]);
  const [expandedKamar, setExpandedKamar] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  useEffect(() => {
    fetchMyKosList();
  }, []);

  const fetchMyKosList = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`${API_URL}/otp/pendaftaran-kos/my-status?supabase_user_id=${session.user.id}`);
      if (response.ok) {
        const myApprovedKos = await response.json();
        setMyKosList(Array.isArray(myApprovedKos) ? myApprovedKos : []);
        
        if (myApprovedKos.length > 0) {
          setSelectedKos(myApprovedKos[0]);
          await fetchKamarData(myApprovedKos[0].id_pendaftaran);
        }
      }
      setLoading(false);
    } catch (err) {
      console.error('Error:', err);
      setLoading(false);
    }
  };

  const fetchKamarData = async (idPendaftaran) => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${API_URL}/unit-sewa/kos/${idPendaftaran}`);
      if (response.ok) {
        const data = await response.json();
        setKamarList(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching kamar:', err);
    } finally {
      setLoading(false);
    }
  };

  const parseFasilitas = (fasilitasKhusus) => {
    if (!fasilitasKhusus) return [];
    
    try {
      const parsed = JSON.parse(fasilitasKhusus);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      // Format lama (string dengan koma)
      if (typeof fasilitasKhusus === 'string') {
        return fasilitasKhusus.split(',').map(item => ({
          nama_inventaris: item.trim(),
          quantity: 1,
          kondisi: 'baik'
        }));
      }
      return [];
    }
  };

  const getKondisiIcon = (kondisi) => {
    switch (kondisi) {
      case 'baik':
        return <CheckCircle className="text-green-600" size={16} />;
      case 'cukup':
        return <AlertCircle className="text-yellow-600" size={16} />;
      case 'rusak':
        return <AlertTriangle className="text-red-600" size={16} />;
      case 'perlu_perbaikan':
        return <AlertTriangle className="text-orange-600" size={16} />;
      default:
        return <CheckCircle className="text-gray-600" size={16} />;
    }
  };

  const getKondisiBadgeColor = (kondisi) => {
    switch (kondisi) {
      case 'baik':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'cukup':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'rusak':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'perlu_perbaikan':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const filteredKamar = kamarList.filter(kamar => {
    const searchLower = searchTerm.toLowerCase();
    const nomorKamar = kamar.nomor_kamar?.toLowerCase() || '';
    const namaUnit = kamar.nama_unit?.toLowerCase() || '';
    const fasilitas = parseFasilitas(kamar.fasilitas_khusus);
    const hasFasilitasMatch = fasilitas.some(f => 
      f.nama_inventaris?.toLowerCase().includes(searchLower)
    );
    
    return nomorKamar.includes(searchLower) || 
           namaUnit.includes(searchLower) || 
           hasFasilitasMatch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <Package className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Laporan Inventarisasi Kamar</h1>
              <p className="text-gray-600">Daftar inventaris fasilitas di setiap kamar</p>
            </div>
          </div>

          {/* Kos Selector */}
          {myKosList.length > 1 && (
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pilih Kos:
              </label>
              <select
                value={selectedKos?.id_pendaftaran || ''}
                onChange={(e) => {
                  const kos = myKosList.find(k => k.id_pendaftaran === parseInt(e.target.value));
                  setSelectedKos(kos);
                  if (kos) fetchKamarData(kos.id_pendaftaran);
                }}
                className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {myKosList.map(kos => (
                  <option key={kos.id_pendaftaran} value={kos.id_pendaftaran}>
                    {kos.nama_kos}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Cari berdasarkan nomor kamar atau nama inventaris..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">Total Kamar</p>
            <p className="text-2xl font-bold text-gray-900">{filteredKamar.length}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">Kondisi Baik</p>
            <p className="text-2xl font-bold text-green-600">
              {filteredKamar.reduce((acc, k) => {
                const fasilitas = parseFasilitas(k.fasilitas_khusus);
                return acc + fasilitas.filter(f => f.kondisi === 'baik').length;
              }, 0)}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">Perlu Perbaikan</p>
            <p className="text-2xl font-bold text-orange-600">
              {filteredKamar.reduce((acc, k) => {
                const fasilitas = parseFasilitas(k.fasilitas_khusus);
                return acc + fasilitas.filter(f => f.kondisi === 'perlu_perbaikan').length;
              }, 0)}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">Rusak</p>
            <p className="text-2xl font-bold text-red-600">
              {filteredKamar.reduce((acc, k) => {
                const fasilitas = parseFasilitas(k.fasilitas_khusus);
                return acc + fasilitas.filter(f => f.kondisi === 'rusak').length;
              }, 0)}
            </p>
          </div>
        </div>

        {/* Kamar List */}
        <div className="space-y-4">
          {filteredKamar.length === 0 ? (
            <div className="bg-white rounded-lg p-12 text-center shadow-sm">
              <Package className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600">Tidak ada data kamar yang ditemukan</p>
            </div>
          ) : (
            filteredKamar.map((kamar) => {
              const fasilitas = parseFasilitas(kamar.fasilitas_khusus);
              const isExpanded = expandedKamar === kamar.id_unit_sewa;

              return (
                <div key={kamar.id_unit_sewa} className="bg-white rounded-lg shadow-sm overflow-hidden">
                  {/* Header */}
                  <div 
                    onClick={() => setExpandedKamar(isExpanded ? null : kamar.id_unit_sewa)}
                    className="p-6 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <BedDouble className="text-blue-600" size={24} />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {kamar.nomor_kamar ? `Kamar ${kamar.nomor_kamar}` : kamar.nama_unit}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                            <span>Lantai {kamar.lantai || 1}</span>
                            <span>•</span>
                            <span>{fasilitas.length} item inventaris</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          kamar.status_sewa === 'aktif' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {kamar.status_sewa === 'aktif' ? 'Terisi' : 'Kosong'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="text-gray-400" size={20} />
                        ) : (
                          <ChevronDown className="text-gray-400" size={20} />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 p-6 bg-gray-50">
                      {fasilitas.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">Belum ada inventaris yang terdaftar</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full bg-white rounded-lg overflow-hidden">
                            <thead>
                              <tr className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b-2 border-blue-200">
                                <th className="text-left py-3 px-4 font-semibold text-gray-700">Nama Item</th>
                                <th className="text-center py-3 px-4 font-semibold text-gray-700">Jumlah</th>
                                <th className="text-center py-3 px-4 font-semibold text-gray-700">Kondisi</th>
                                <th className="text-center py-3 px-4 font-semibold text-gray-700">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {fasilitas.map((item, idx) => (
                                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                      <Package size={16} className="text-blue-600" />
                                      <span className="font-semibold text-gray-900">{item.nama_inventaris}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">
                                      {item.quantity}x
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold border-2 ${getKondisiBadgeColor(item.kondisi)}`}>
                                      {item.kondisi === 'perlu_perbaikan' ? 'Perlu Perbaikan' : item.kondisi.charAt(0).toUpperCase() + item.kondisi.slice(1)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <div className="flex items-center justify-center gap-2">
                                      {getKondisiIcon(item.kondisi)}
                                      <span className="text-xs font-medium text-gray-600">
                                        {item.kondisi === 'baik' ? 'Siap Pakai' :
                                         item.kondisi === 'cukup' ? 'Perhatian' :
                                         item.kondisi === 'rusak' ? 'Tidak Layak' :
                                         'Butuh Service'}
                                      </span>
                                    </div>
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
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LaporanInventarisasiKamar;
