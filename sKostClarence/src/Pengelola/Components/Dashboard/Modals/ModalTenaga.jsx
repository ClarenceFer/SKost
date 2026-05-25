import React, { useState, useEffect } from 'react';
import { User as UserIcon, X, CheckCircle } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const ModalTenaga = ({
  show,
  type,
  allPekerjaDatabase,
  allPengelolaDatabase,
  pekerjaKos,
  pengelolaKos,
  selectedKos,
  API_URL,
  onClose,
  onSuccess
}) => {
  const [email, setEmail] = useState('');
  const [foundUser, setFoundUser] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPekerja = type === 'pekerja';
  const title = isPekerja ? 'Daftarkan Pekerja' : 'Daftarkan Pengelola';
  const allDatabase = isPekerja ? allPekerjaDatabase : allPengelolaDatabase;
  const registeredList = isPekerja ? pekerjaKos : pengelolaKos;

  useEffect(() => {
    if (show) {
      setEmail('');
      setFoundUser(null);
      setFormError('');
    }
  }, [show, type]);

  const handleSearch = () => {
    setFormError('');
    setFoundUser(null);

    if (!email) {
      setFormError('Email wajib diisi');
      return;
    }

    // Cari berdasarkan email (exact match)
    const found = allDatabase.find(
      (p) => p.email.toLowerCase() === email.toLowerCase()
    );

    if (!found) {
      setFormError(`${isPekerja ? 'Pekerja' : 'Pengelola'} tidak ditemukan dalam database.`);
      return;
    }

    // Cek apakah sudah terdaftar di kos ini
    const alreadyRegistered = registeredList.some(
      (p) => String(p.id_pengguna) === String(found.id_pengguna)
    );

    if (alreadyRegistered) {
      setFormError(`${isPekerja ? 'Pekerja' : 'Pengelola'} ini sudah terdaftar di kos ini.`);
      return;
    }

    setFoundUser(found);
  };

  const handleDaftarkan = async () => {
    if (!foundUser) {
      setFormError(`Tidak ada ${isPekerja ? 'pekerja' : 'pengelola'} yang ditemukan`);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        id_pengguna: foundUser.id_pengguna,
        peran: isPekerja ? 'pekerja' : 'pengelola'
      };

      const response = await fetch(`${API_URL}/otp/tenaga-kos?supabase_user_id=${session.user.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || `Gagal mendaftarkan ${isPekerja ? 'pekerja' : 'pengelola'}`);
      }

      alert(`${isPekerja ? 'Pekerja' : 'Pengelola'} berhasil didaftarkan!`);
      handleClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      console.error('Error:', err);
      setFormError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setEmail('');
    setFoundUser(null);
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <UserIcon size={20} className="text-blue-600" />
            {title}
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{formError}</p>
            </div>
          )}

          {!foundUser ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email {isPekerja ? 'Pekerja' : 'Pengelola'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFormError('');
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
                Cari {isPekerja ? 'Pekerja' : 'Pengelola'}
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle className="text-green-600" size={24} />
                  <p className="font-semibold text-green-800">{isPekerja ? 'Pekerja' : 'Pengelola'} Ditemukan!</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {foundUser.foto_profile ? (
                      <img
                        src={foundUser.foto_profile}
                        alt={foundUser.nama_pengguna}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-lg">
                          {foundUser.nama_pengguna?.charAt(0)?.toUpperCase() || '?'}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-800">{foundUser.nama_pengguna}</p>
                      <p className="text-sm text-gray-600">{foundUser.email}</p>
                    </div>
                  </div>

                  {foundUser.nomor_telepon && (
                    <p className="text-sm text-gray-600">
                      <strong>Telepon:</strong> {foundUser.nomor_telepon}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    setFoundUser(null);
                    setFormError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cari Lagi
                </button>
                <button
                  onClick={handleDaftarkan}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Daftarkan'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalTenaga;

