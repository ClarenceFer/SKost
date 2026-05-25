import React, { useState, useEffect } from "react";
import { Plus, Send, MessageSquare, Clock, Home, AlertCircle, Loader2 } from "lucide-react";
import { supabase } from "../../supabaseConfig";
import { getUserData } from "../../utils/authUtils";

const API_URL = "https://clarenceapi.smartkos.com/api";

export default function PengaduanPage() {
  const [pengaduanList, setPengaduanList] = useState([]);
  const [unitSewaList, setUnitSewaList] = useState([]);
  const [selectedPengaduan, setSelectedPengaduan] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    id_unit_sewa: "",
    deskripsi: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('No active session');
        window.location.href = "/login";
        return;
      }

      // Get user data dari Supabase dan backend
      const user = await getUserData();
      
      if (!user || !user.id_pengguna) {
        throw new Error("Gagal mengambil data user");
      }

      setUserData(user);

      // Fetch unit sewa menggunakan endpoint OTP
      const unitRes = await fetch(
        `${API_URL}/otp/pengaduan/unit-sewa?supabase_user_id=${session.user.id}`,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (!unitRes.ok) {
        throw new Error("Gagal mengambil data unit sewa");
      }

      const unitData = await unitRes.json();
      setUnitSewaList(Array.isArray(unitData) ? unitData : []);

      // Fetch pengaduan menggunakan endpoint OTP
      const pengaduanRes = await fetch(
        `${API_URL}/otp/pengaduan?supabase_user_id=${session.user.id}`,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (!pengaduanRes.ok) {
        throw new Error("Gagal mengambil data pengaduan");
      }

      const pengaduanData = await pengaduanRes.json();
      const dataArray = Array.isArray(pengaduanData) ? pengaduanData : [];
      setPengaduanList(dataArray);

      if (dataArray.length > 0) {
        setSelectedPengaduan(dataArray[0]);
      }

    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat data");
      console.error("Fetch data error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async () => {
    if (!formData.id_unit_sewa) {
      alert("Silakan pilih unit/kamar terlebih dahulu");
      return;
    }

    if (!formData.deskripsi.trim()) {
      alert("Deskripsi tidak boleh kosong");
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      setSubmitting(true);

      const res = await fetch(
        `${API_URL}/otp/pengaduan?supabase_user_id=${session.user.id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id_unit_sewa: parseInt(formData.id_unit_sewa),
            deskripsi: formData.deskripsi.trim(),
            supabase_user_id: session.user.id
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Gagal mengirim pengaduan");
      }

      setShowAddModal(false);
      setFormData({ id_unit_sewa: "", deskripsi: "" });
      await fetchData();
    } catch (error) {
      console.error(error);
      alert(error.message || "Terjadi kesalahan saat mengirim pengaduan");
    } finally {
      setSubmitting(false);
    }
  };

  const openAddModal = () => {
    setFormData({ id_unit_sewa: "", deskripsi: "" });
    setShowAddModal(true);
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      selesai: "bg-green-100 text-green-800 border border-green-200",
      dalam_proses: "bg-yellow-100 text-yellow-800 border border-yellow-200",
      ditolak: "bg-red-100 text-red-800 border border-red-200",
      menunggu: "bg-blue-100 text-blue-800 border border-blue-200",
    };
    return badges[status] || badges.menunggu;
  };

  const getStatusText = (status) => {
    const texts = {
      selesai: "● Selesai",
      dalam_proses: "● Dalam Proses",
      ditolak: "● Ditolak",
      menunggu: "● Menunggu",
    };
    return texts[status] || "● Menunggu";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" />
          <p className="text-gray-600">Memuat data pengaduan...</p>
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-3 sm:p-4 md:p-6">
        {/* Header dengan tombol tambah */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Pengaduan Saya</h1>
          <button
            onClick={openAddModal}
            className="w-full sm:w-auto px-5 py-2 bg-blue-600 text-white rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition"
          >
            <Plus size={18} /> <span className="text-sm sm:text-base">Buat Pengaduan</span>
          </button>
        </div>

        {/* Pilihan Pengaduan jika lebih dari 1 */}
        {pengaduanList.length > 1 && (
          <div className="mb-4 sm:mb-5 md:mb-6">
            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-2">
              Pilih Pengaduan
            </label>
            <select
              value={selectedPengaduan?.id_pengaduan || ""}
              onChange={(e) => {
                const pengaduan = pengaduanList.find(
                  (p) => p.id_pengaduan === parseInt(e.target.value)
                );
                setSelectedPengaduan(pengaduan);
              }}
              className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {pengaduanList.map((pengaduan) => (
                <option key={pengaduan.id_pengaduan} value={pengaduan.id_pengaduan}>
                  Pengaduan #{pengaduan.id_pengaduan} - {pengaduan.nama_unit}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Empty State */}
        {pengaduanList.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 sm:p-10 md:p-12 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <MessageSquare className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-gray-400" />
            </div>
            <p className="text-base sm:text-lg md:text-xl text-gray-600 mb-2 font-medium">Belum ada pengaduan</p>
            <p className="text-sm sm:text-base text-gray-400 mb-4">
              Klik tombol "Buat Pengaduan" untuk menambah pengaduan baru
            </p>
          </div>
        ) : (
          selectedPengaduan && (
            <>
              {/* Header Pengaduan dengan Badge */}
              <div className="bg-white rounded-lg shadow-sm p-4 sm:p-5 md:p-6 lg:p-8 mb-4 sm:mb-5 md:mb-6">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 sm:gap-6">
                  {/* Bagian Kiri - Info Pengaduan */}
                  <div className="flex-1 w-full">
                    <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
                      {/* Icon Pengaduan */}
                      <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                        <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" />
                      </div>

                      {/* Info Pengaduan */}
                      <div className="flex-1 min-w-0">
                        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
                          Pengaduan #{selectedPengaduan.id_pengaduan}
                        </h1>
                        {selectedPengaduan.nama_unit && (
                          <p className="text-sm sm:text-base text-gray-600 mb-2 sm:mb-3 flex items-center gap-1">
                            <Home size={16} className="flex-shrink-0" />
                            <span className="truncate">{selectedPengaduan.nama_unit}
                            {selectedPengaduan.lantai && ` (Lt. ${selectedPengaduan.lantai})`}</span>
                          </p>
                        )}

                        {/* Quick Stats */}
                        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm">
                          <div className="flex items-center gap-1.5 text-gray-600">
                            <Clock size={14} className="sm:w-4 sm:h-4 flex-shrink-0" />
                            <span className="font-medium">
                              {formatDateTime(selectedPengaduan.tanggal_pengaduan)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bagian Kanan - Badge Status */}
                  <div className="flex flex-row sm:flex-col gap-2 items-start sm:items-end w-full sm:w-auto">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm md:text-base font-semibold ${getStatusBadge(
                        selectedPengaduan.status_keluhan
                      )}`}
                    >
                      {getStatusText(selectedPengaduan.status_keluhan)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Deskripsi Pengaduan */}
              <div className="bg-white rounded-lg shadow-sm p-4 sm:p-5 md:p-6 lg:p-8 mb-4 sm:mb-5 md:mb-6">
                <h2 className="text-base sm:text-lg md:text-xl font-semibold text-gray-700 mb-3 sm:mb-4 border-b pb-2">
                  Deskripsi Pengaduan
                </h2>
                <div className="bg-gray-50 rounded-lg p-3 sm:p-4 md:p-5 border border-gray-100">
                  <p className="text-sm sm:text-base md:text-lg text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {selectedPengaduan.deskripsi}
                  </p>
                </div>
              </div>

              {/* Respon Admin */}
              <div className="bg-white rounded-lg shadow-sm p-4 sm:p-5 md:p-6 lg:p-8">
                <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-700 mb-3 sm:mb-4 border-b pb-2">
                  Respon Pengelola
                </h3>
                {selectedPengaduan.respon_admin ? (
                  <div className="bg-blue-50 rounded-lg p-3 sm:p-4 md:p-5 border border-blue-200">
                    <p className="text-sm sm:text-base md:text-lg text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {selectedPengaduan.respon_admin}
                    </p>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg p-3 sm:p-4 md:p-5 border border-gray-200">
                    <p className="text-sm sm:text-base text-gray-500 flex items-center gap-2">
                      <Clock size={16} className="flex-shrink-0" /> Menunggu respon dari pengelola...
                    </p>
                  </div>
                )}
              </div>
            </>
          )
        )}

        {/* Modal Tambah Pengaduan */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-4 sm:p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-lg sm:text-xl font-bold mb-4">Buat Pengaduan Baru</h2>

              {/* Dropdown Pilih Unit Sewa */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pilih Unit/Kamar <span className="text-red-500">*</span>
                </label>
                {unitSewaList.length === 0 ? (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700">
                    Anda belum memiliki unit sewa aktif
                  </div>
                ) : (
                  <select
                    name="id_unit_sewa"
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.id_unit_sewa}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">-- Pilih Unit/Kamar --</option>
                    {unitSewaList.map((unit) => (
                      <option key={unit.id_unit_sewa} value={unit.id_unit_sewa}>
                        {unit.nama_unit} (Lt. {unit.lantai}) - {unit.nama_properti}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Deskripsi Pengaduan */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deskripsi Pengaduan <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="deskripsi"
                  rows="6"
                  className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Jelaskan keluhan Anda dengan detail..."
                  value={formData.deskripsi}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 mt-5">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={submitting}
                >
                  Batal
                </button>
                <button
                  onClick={handleSubmit}
                  className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition disabled:bg-blue-400 disabled:cursor-not-allowed"
                  disabled={submitting || unitSewaList.length === 0}
                >
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Mengirim...
                    </>
                  ) : (
                    <>
                      <Send size={18} /> Kirim
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}