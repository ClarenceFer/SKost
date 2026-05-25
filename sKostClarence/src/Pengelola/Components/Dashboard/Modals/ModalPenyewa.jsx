import React, { useState, useEffect } from 'react';
import { Users, X, AlertTriangle, CheckCircle } from 'lucide-react';

const ModalPenyewa = ({
  show,
  allPenyewaDatabase,
  penyewa,
  selectedKos,
  onClose,
  onSuccess,
  onTambahUnit
}) => {
  const [email, setEmail] = useState('');
  const [foundPenyewa, setFoundPenyewa] = useState(null);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (show) {
      setEmail('');
      setFoundPenyewa(null);
      setFormError('');
    }
  }, [show]);

  const handleSearch = () => {
    setFormError('');
    setFoundPenyewa(null);

    if (!email) {
      setFormError('Email wajib diisi');
      return;
    }

    // Cari user di database berdasarkan email (exact match)
    // allPenyewaDatabase sekarang berisi semua user, bukan hanya yang role penyewa
    const found = allPenyewaDatabase.find(p => {
      if (!p || !p.email) return false;
      return (p.email || '').trim().toLowerCase() === email.trim().toLowerCase();
    });

    if (found) {
      // Cek apakah sudah terdaftar di kos ini (punya unit aktif)
      const alreadyRegistered = penyewa.some(p => p.id_pengguna === found.id_pengguna);
      if (alreadyRegistered) {
        setFormError('Penyewa ini sudah menyewa unit di kos ini');
        return;
      }
      setFoundPenyewa(found);
      setFormError('');
    } else {
      setFormError('Penyewa tidak ditemukan di database. Pastikan data yang diinput benar.');
    }
  };

  const handleDaftarkan = async () => {
    if (!foundPenyewa) {
      setFormError('Tidak ada penyewa yang ditemukan');
      return;
    }

    // Tambahkan penyewa ke daftar lokal agar muncul di tab Penyewa meski belum dapat kamar
    const tenantPayload = {
      id_pengguna: String(foundPenyewa.id_pengguna),
      nama_pengguna: foundPenyewa.nama_pengguna,
      email: foundPenyewa.email,
      nomor_telepon: foundPenyewa.nomor_telepon || '-',
      status_penempatan: 'menunggu_kamar'
    };

    if (selectedKos && typeof window !== 'undefined') {
      try {
        const existing = JSON.parse(localStorage.getItem(`registeredTenants:${selectedKos.id_pendaftaran}`) || '[]');
        const normalized = {
          ...tenantPayload,
          id_pengguna: String(tenantPayload.id_pengguna),
          status_penempatan: tenantPayload.status_penempatan || 'menunggu_kamar'
        };
        const updated = [
          ...existing.filter(t => String(t.id_pengguna) !== String(normalized.id_pengguna)),
          normalized
        ];
        localStorage.setItem(`registeredTenants:${selectedKos.id_pendaftaran}`, JSON.stringify(updated));
      } catch (err) {
        console.error('Error saving local registered tenant:', err);
      }
    }

    // Tutup modal pencarian, pemilihan kamar dilakukan di halaman daftar kamar
    handleClose();
    alert('Penyewa siap diatur. Silakan buka daftar kamar dan pilih "Atur Penyewa" pada kamar yang diinginkan.');

    if (onSuccess) {
      await onSuccess();
    }
  };

  const handleClose = () => {
    setEmail('');
    setFoundPenyewa(null);
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <Users size={20} className="text-green-600" />
              Daftarkan Penyewa ke Kos
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Cari penyewa dari database dan assign ke unit yang tersedia
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Cara kerja:</strong> Cari penyewa yang sudah terdaftar, lalu sistem akan otomatis membuka form untuk assign penyewa tersebut ke unit yang tersedia.
            </p>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm flex items-start gap-2">
                <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </p>
              {formError.includes('Tidak ada unit tersedia') && (
                <button
                  onClick={onTambahUnit}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium underline"
                >
                  Tambah Unit Baru
                </button>
              )}
            </div>
          )}

          {!foundPenyewa ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Penyewa
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFormError('');
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="Masukkan email"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleSearch();
                    }
                  }}
                />
              </div>

              <button
                onClick={handleSearch}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
              >
                Cari Penyewa
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle className="text-green-600" size={24} />
                  <p className="font-semibold text-green-800">Penyewa Ditemukan!</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {foundPenyewa.foto_profile ? (
                      <img
                        src={foundPenyewa.foto_profile}
                        alt={foundPenyewa.nama_pengguna}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-lg">
                          {foundPenyewa.nama_pengguna.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-800">{foundPenyewa.nama_pengguna}</p>
                      <p className="text-sm text-gray-600">{foundPenyewa.email}</p>
                    </div>
                  </div>

                  {foundPenyewa.nomor_telepon && (
                    <p className="text-sm text-gray-600">
                      <strong>Telepon:</strong> {foundPenyewa.nomor_telepon}
                    </p>
                  )}

                  <p className="text-xs text-gray-500">
                    <strong>Terdaftar sejak:</strong> {new Date(foundPenyewa.tanggal_daftar).toLocaleDateString('id-ID')}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    setFoundPenyewa(null);
                    setFormError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cari Lagi
                </button>
                <button
                  onClick={handleDaftarkan}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                >
                  Lanjut Assign ke Unit
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalPenyewa;

