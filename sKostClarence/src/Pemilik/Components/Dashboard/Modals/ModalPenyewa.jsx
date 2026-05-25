import React, { useState, useEffect } from 'react';
import { Users, X, AlertTriangle, CheckCircle } from 'lucide-react';

const ModalPenyewa = ({
  show,
  allPenyewaDatabase,
  penyewa,
  selectedKos,
  onClose,
  onSuccess
}) => {
  const [email, setEmail] = useState("");
  const [foundPenyewa, setFoundPenyewa] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (show) {
      setEmail("");
      setFoundPenyewa(null);
      setFormError("");
    }
  }, [show]);

  const handleSearch = () => {
    setFormError("");
    setFoundPenyewa(null);

    if (!email) {
      setFormError("Email wajib diisi");
      return;
    }

    // Trim email untuk menghilangkan spasi di awal/akhir
    const searchEmail = email.trim().toLowerCase();

    if (!searchEmail) {
      setFormError("Email wajib diisi");
      return;
    }

    // cek penyewa di database berdasarkan email
    // Cari user di database (multi entitas - semua role bisa jadi penyewa)
    // allPenyewaDatabase sekarang berisi semua user, bukan hanya yang role penyewa
    const found = allPenyewaDatabase.find((p) => {
      if (!p || !p.email) return false;
      return p.email.trim().toLowerCase() === searchEmail;
    });

    if (!found) {
      setFormError("Email tidak ditemukan dalam database pengguna.");
      return;
    }

    // cek apakah penyewa sudah terdaftar di kos ini
    const alreadyRegistered = penyewa.some(
      (p) => String(p.id_pengguna) === String(found.id_pengguna)
    );

    if (alreadyRegistered) {
      setFormError("Penyewa ini sudah terdaftar di kos ini.");
      return;
    }

    setFoundPenyewa(found);
  };

  const handleDaftarkan = async () => {
    if (!foundPenyewa) {
      setFormError("Tidak ada penyewa yang ditemukan");
      return;
    }

    const newTenant = {
      id_pengguna: String(foundPenyewa.id_pengguna),
      nama_pengguna: foundPenyewa.nama_pengguna,
      email: foundPenyewa.email,
      nomor_telepon: foundPenyewa.nomor_telepon || "-",
      status_penempatan: "menunggu_kamar"
    };

    try {
      const key = `registeredTenants:${selectedKos.id_pendaftaran}`;
      const existing = JSON.parse(localStorage.getItem(key) || "[]");

      const updated = [
        ...existing.filter(t => String(t.id_pengguna) !== String(newTenant.id_pengguna)),
        newTenant
      ];

      localStorage.setItem(key, JSON.stringify(updated));
    } catch (err) {
      console.error("Error saving tenant:", err);
    }

    onClose();
    alert("Penyewa berhasil ditambahkan. Silakan atur penyewa ke kamar.");

    if (onSuccess) await onSuccess();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <Users size={20} className="text-green-600" />
              Daftarkan Penyewa ke Kos
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Input email penyewa untuk mendaftarkan.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm flex items-start gap-2">
                <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </p>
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
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="Masukkan email penyewa"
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
                <p className="font-medium text-gray-800">{foundPenyewa.nama_pengguna}</p>
                <p className="text-sm text-gray-600">{foundPenyewa.email}</p>
                <p className="text-sm text-gray-600">
                  <strong>Telepon:</strong> {foundPenyewa.nomor_telepon || "-"}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setEmail(""); setFoundPenyewa(null); }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cari Lagi
                </button>
                <button
                  onClick={handleDaftarkan}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  Daftarkan Penyewa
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
