import React, { useState, useEffect } from 'react';
import { Calendar, AlertCircle, Loader2, MapPin, FileText, BookOpen, Home, Image as ImageIcon, X } from 'lucide-react';
import { getUserData } from '../../utils/authUtils';
import { supabase } from '../../supabaseConfig';

const InformasiKosPage = () => {
  const [kamarData, setKamarData] = useState([]);
  const [selectedKamar, setSelectedKamar] = useState(null);
  const [informasiKos, setInformasiKos] = useState(null);
  const [dokumentasiList, setDokumentasiList] = useState([]);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedKamar && selectedKamar.id_pendaftaran) {
      fetchInformasiKos(selectedKamar.id_pendaftaran);
      fetchDokumentasiKos(selectedKamar.id_pendaftaran);
    }
  }, [selectedKamar]);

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

  const fetchInformasiKos = async (idPendaftaran) => {
    try {
      const API_URL = 'https://clarenceapi.smartkos.com/api';
      const response = await fetch(`${API_URL}/pendaftaran-kos/${idPendaftaran}`);
      
      if (response.ok) {
        const data = await response.json();
        setInformasiKos(data);
      } else {
        setInformasiKos(null);
      }
    } catch (error) {
      console.error('Error fetching informasi kos:', error);
      setInformasiKos(null);
    }
  };

  const fetchDokumentasiKos = async (idPendaftaran) => {
    try {
      const API_URL = 'https://clarenceapi.smartkos.com/api';
      const response = await fetch(`${API_URL}/otp/dokumentasi-kos/kos/${idPendaftaran}`);
      
      if (response.ok) {
        const data = await response.json();
        setDokumentasiList(Array.isArray(data) ? data : []);
      } else {
        setDokumentasiList([]);
      }
    } catch (error) {
      console.error('Error fetching dokumentasi:', error);
      setDokumentasiList([]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" />
          <p className="text-gray-600">Memuat data...</p>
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
      <div className="max-w-3xl mx-auto p-6 sm:p-8">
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
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {kamarData.map(kamar => {
                const namaKamar = kamar.nama_unit || `Kamar ${kamar.nomor_kamar || kamar.id_unit_sewa}`;
                const namaKos = kamar.nama_kos || 'Kos';
                let alamatKos = '';
                if (kamar.alamat_lengkap) {
                  alamatKos = kamar.alamat_lengkap;
                  if (kamar.kota) alamatKos += `, ${kamar.kota}`;
                  if (kamar.provinsi) alamatKos += `, ${kamar.provinsi}`;
                } else if (kamar.kota) {
                  alamatKos = kamar.kota;
                  if (kamar.provinsi) alamatKos += `, ${kamar.provinsi}`;
                }
                const displayText = `${namaKamar} | ${namaKos}${alamatKos ? ` - ${alamatKos}` : ''}`;
                
                return (
                  <option key={kamar.id_unit_sewa} value={kamar.id_unit_sewa}>
                    {displayText}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {/* Info Kos jika hanya 1 kamar */}
        {kamarData.length === 1 && selectedKamar && (
          <div className="mb-6 border-b border-gray-200 pb-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm text-gray-500 mb-1">
                  {selectedKamar.nama_unit || `Kamar ${selectedKamar.nomor_kamar || selectedKamar.id_unit_sewa}`}
                </p>
                <p className="text-base font-medium text-gray-900 mb-1">
                  {selectedKamar.nama_kos || 'Kos'}
                </p>
                {selectedKamar.alamat_lengkap && (
                  <p className="text-sm text-gray-500 flex items-start gap-1.5">
                    <MapPin size={14} className="mt-0.5 flex-shrink-0" />
                    <span>
                      {selectedKamar.alamat_lengkap}
                      {selectedKamar.kota && `, ${selectedKamar.kota}`}
                      {selectedKamar.provinsi && `, ${selectedKamar.provinsi}`}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            {informasiKos?.nama_kos || 'Informasi Kos'}
          </h1>
          {informasiKos?.alamat_lengkap && (
            <p className="text-sm text-gray-600 flex items-center gap-1.5">
              <MapPin size={14} />
              <span>
                {informasiKos.alamat_lengkap}
                {informasiKos.kota && `, ${informasiKos.kota}`}
                {informasiKos.provinsi && `, ${informasiKos.provinsi}`}
              </span>
            </p>
          )}
        </div>

        {/* Informasi Kos */}
        {informasiKos ? (
          <div className="space-y-6">
            {/* Lokasi */}
            <div className="mb-6">
              <h2 className="text-base font-medium text-gray-900 mb-4">
                Lokasi
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Alamat Lengkap</p>
                  <p className="text-sm text-gray-900">{informasiKos.alamat_lengkap || '-'}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Kota</p>
                    <p className="text-sm text-gray-900">{informasiKos.kota || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Provinsi</p>
                    <p className="text-sm text-gray-900">{informasiKos.provinsi || '-'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fasilitas Umum */}
            {informasiKos.fasilitas_umum && (
              <div className="mb-6">
                <h2 className="text-base font-medium text-gray-900 mb-4">
                  Fasilitas Umum
                </h2>
                <div className="flex flex-wrap gap-2">
                  {informasiKos.fasilitas_umum.split(/[,\n]/).map((fasilitas, index) => {
                    const trimmed = fasilitas.trim();
                    return trimmed ? (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1.5 rounded text-sm text-gray-700 bg-gray-100"
                      >
                        {trimmed}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            )}

            {/* Dokumentasi */}
            {dokumentasiList.length > 0 && (
              <div className="mb-6">
                <h2 className="text-base font-medium text-gray-900 mb-4">
                  Dokumentasi
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {dokumentasiList.map((doc) => (
                    <div 
                      key={doc.id_dokumentasi} 
                      className="relative cursor-pointer"
                      onClick={() => setPreviewImage(doc.foto_dokumentasi)}
                    >
                      <img
                        src={doc.foto_dokumentasi}
                        alt={doc.deskripsi || 'Dokumentasi'}
                        className="w-full h-32 object-cover rounded border border-gray-200 hover:opacity-90 transition-opacity"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Peraturan */}
            {informasiKos.peraturan && (
              <div className="mb-6">
                <h2 className="text-base font-medium text-gray-900 mb-4">
                  Peraturan
                </h2>
                <ul className="space-y-2 text-gray-700 text-sm">
                  {informasiKos.peraturan.split('\n').filter(line => line.trim()).map((line, index) => {
                    // Remove leading numbers or bullets if present
                    const cleanedLine = line.replace(/^[\d.\-\*\•]\s*/, '').trim();
                    return cleanedLine ? (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-gray-400 mt-1">•</span>
                        <span>{cleanedLine}</span>
                      </li>
                    ) : null;
                  })}
                </ul>
              </div>
            )}

            {/* Jika tidak ada informasi */}
            {!informasiKos.fasilitas_umum && dokumentasiList.length === 0 && !informasiKos.peraturan && (
              <div className="text-center py-8">
                <p className="text-gray-400 text-sm">Belum ada informasi tambahan</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">Memuat informasi kos...</p>
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-7xl max-h-full">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <X size={32} />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default InformasiKosPage;

