import React, { useState, useEffect } from 'react';
import { User as UserIcon, X, CheckCircle } from 'lucide-react';
import { supabase } from '../../../../supabaseConfig';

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
  const [formData, setFormData] = useState({
    email: ''
  });
  const [foundUser, setFoundUser] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPekerja = type === 'pekerja';
  const title = isPekerja ? 'Daftarkan Pekerja' : 'Daftarkan Pengelola';
  const allDatabase = isPekerja ? allPekerjaDatabase : allPengelolaDatabase;
  const registeredList = isPekerja ? pekerjaKos : pengelolaKos;

  useEffect(() => {
    if (show) {
      setFormData({
        email: ''
      });
      setFoundUser(null);
      setFormError('');
    }
  }, [show, type]);

  const getSupabaseSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  };

  const handleFormChange = (field, value) => {
    if (field === 'reset') {
      setFormData({ email: '' });
      setFoundUser(null);
      setFormError('');
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
      setFormError('');
    }
  };

  const handleSearch = () => {
    setFormError('');
    setFoundUser(null);

    const { email } = formData;

    if (!email) {
      setFormError('Masukkan email untuk mencari');
      return;
    }

    const found = allDatabase.find(p => {
      const matchEmail = p.email.toLowerCase() === email.toLowerCase();
      return matchEmail;
    });

    if (found) {
      const alreadyRegistered = registeredList.some(p => p.id_pengguna === found.id_pengguna);
      if (alreadyRegistered) {
        setFormError(`${isPekerja ? 'Pekerja' : 'Pengelola'} ini sudah terdaftar di kos ini`);
        return;
      }
      setFoundUser(found);
      setFormError('');
    } else {
      // Jika tidak ditemukan, set foundUser ke null tapi tetap bisa daftarkan
      setFoundUser(null);
      setFormError(`${isPekerja ? 'Pekerja' : 'Pengelola'} tidak ditemukan. Anda dapat mendaftarkan sebagai ${isPekerja ? 'pekerja' : 'pengelola'} baru.`);
    }
  };

  const handleDaftarkan = async () => {
    // Validasi jika membuat user baru
    if (!foundUser) {
      if (!formData.email) {
        setFormError(`Email wajib diisi untuk mendaftarkan ${isPekerja ? 'pekerja' : 'pengelola'} baru`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const session = await getSupabaseSession();
      if (!session) {
        throw new Error('Session expired. Silakan login kembali.');
      }

      const payload = {
        id_pendaftaran: selectedKos.id_pendaftaran,
        peran: isPekerja ? 'pekerja' : 'pengelola',
        catatan: ''
      };

      // Jika ditemukan, gunakan id_pengguna. Jika tidak, kirim data untuk membuat user baru
      if (foundUser) {
        payload.id_pengguna = foundUser.id_pengguna;
      } else {
        // Buat user baru dengan data dari form (hanya email)
        payload.email = formData.email;
      }

      const response = await fetch(`${API_URL}/otp/tenaga-kos?supabase_user_id=${session.user.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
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
    setFormData({ email: '' });
    setFoundUser(null);
    setFormError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div>
            <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <UserIcon size={20} className="text-blue-600" />
              {title}
            </h3>
            <p className="text-sm text-gray-500 mt-1">Input email {isPekerja ? 'pekerja' : 'pengelola'} untuk mendaftarkan.</p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {formError && !formError.includes('ditemukan') && (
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
                  value={formData.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder={`Masukkan email ${isPekerja ? 'pekerja' : 'pengelola'}`}
                  required
                />
              </div>

              <button
                onClick={handleSearch}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
              >
                Cari {isPekerja ? 'Pekerja' : 'Pengelola'}
              </button>

              {formError && formError.includes('tidak ditemukan') && (
                <div className="mt-4">
                  <button
                    onClick={handleDaftarkan}
                    disabled={!formData.email || isSubmitting}
                    className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                  >
                    {isSubmitting ? 'Menyimpan...' : `Daftarkan sebagai ${isPekerja ? 'Pekerja' : 'Pengelola'} Baru`}
                  </button>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Pastikan email sudah diisi
                  </p>
                </div>
              )}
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
                          {foundUser.nama_pengguna.charAt(0).toUpperCase()}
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
                  onClick={() => handleFormChange('reset', null)}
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

