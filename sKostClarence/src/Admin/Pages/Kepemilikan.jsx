import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, CheckCircle, XCircle, Clock, X } from "lucide-react";

export default function KepemilikanPage() {
  const [pendaftaranList, setPendaftaranList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [selectedPendaftaran, setSelectedPendaftaran] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declining, setDeclining] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPendaftaranKos();
  }, []);

  const fetchPendaftaranKos = async () => {
    try {
      setLoading(true);
      const res = await fetch("https://clarenceapi.smartkos.com/api/pendaftaran-kos");
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('Data pendaftaran:', data); // Debug log
      // Backend returns array directly, not wrapped in { data: [...] }
      setPendaftaranList(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || "Gagal mengambil data pendaftaran");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!window.confirm("Apakah Anda yakin ingin menyetujui pendaftaran ini?")) {
      return;
    }

    try {
      const res = await fetch(`https://clarenceapi.smartkos.com/api/pendaftaran-kos/${id}/verifikasi`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "approved",
          catatan: "Pendaftaran disetujui"
        })
      });

      if (!res.ok) throw new Error("Gagal menyetujui pendaftaran");

      alert("Pendaftaran berhasil disetujui!");
      fetchPendaftaranKos(); // Refresh data
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReject = (id) => {
    const pendaftaran = pendaftaranList.find(p => p.id_pendaftaran === id);
    setSelectedPendaftaran(pendaftaran);
    setDeclineReason('');
    setShowDeclineModal(true);
  };

  const handleDeclineSubmit = async () => {
    if (!declineReason.trim()) {
      alert('Alasan penolakan wajib diisi');
      return;
    }

    try {
      setDeclining(true);
      const res = await fetch(`https://clarenceapi.smartkos.com/api/pendaftaran-kos/${selectedPendaftaran.id_pendaftaran}/verifikasi`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "rejected",
          catatan: declineReason.trim(),
          catatan_penolakan: declineReason.trim()
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal menolak pendaftaran");
      }

      alert("Pendaftaran berhasil ditolak!");
      setShowDeclineModal(false);
      setSelectedPendaftaran(null);
      setDeclineReason('');
      fetchPendaftaranKos(); // Refresh data
    } catch (err) {
      alert(err.message);
    } finally {
      setDeclining(false);
    }
  };

  const handleDetail = (id) => {
    console.log('Navigating to detail, ID:', id); // Debug log
    navigate(`/admin/pendaftaran-kos/${id}`);
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: "bg-yellow-100", text: "text-yellow-800", icon: Clock, label: "Pending" },
      approved: { bg: "bg-green-100", text: "text-green-800", icon: CheckCircle, label: "Disetujui" },
      rejected: { bg: "bg-red-100", text: "text-red-800", icon: XCircle, label: "Ditolak" }
    };
    
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${badge.bg} ${badge.text}`}>
        <Icon size={14} />
        {badge.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-6">Pemilik</h1>
          <p className="text-gray-500">Loading data pendaftaran...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Pemilik</h1>
          <p className="text-gray-600 mt-1">List Pendaftaran Pemilik Kos</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* Table Container */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Pemilik
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    <CheckCircle size={20} className="inline" />
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    <XCircle size={20} className="inline" />
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    <Eye size={20} className="inline" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {pendaftaranList.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                      Tidak ada data pendaftaran
                    </td>
                  </tr>
                ) : (
                  pendaftaranList.map((item, index) => (
                    <tr key={item.id_pendaftaran} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{item.nama_kos}</p>
                            <p className="text-sm text-gray-500">{item.nama_pemilik}</p>
                            <div className="mt-1">
                              {getStatusBadge(item.status_verifikasi)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleApprove(item.id_pendaftaran)}
                          disabled={item.status_verifikasi !== 'pending'}
                          className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto transition-all ${
                            item.status_verifikasi === 'pending'
                              ? 'bg-green-500 hover:bg-green-600 cursor-pointer'
                              : 'bg-gray-300 cursor-not-allowed'
                          }`}
                          title={item.status_verifikasi === 'pending' ? 'Setujui' : 'Sudah diproses'}
                        >
                          <CheckCircle size={20} className="text-white" />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleReject(item.id_pendaftaran)}
                          disabled={item.status_verifikasi !== 'pending'}
                          className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto transition-all ${
                            item.status_verifikasi === 'pending'
                              ? 'bg-red-500 hover:bg-red-600 cursor-pointer'
                              : 'bg-gray-300 cursor-not-allowed'
                          }`}
                          title={item.status_verifikasi === 'pending' ? 'Tolak' : 'Sudah diproses'}
                        >
                          <XCircle size={20} className="text-white" />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDetail(item.id_pendaftaran)}
                          className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 flex items-center justify-center mx-auto transition-all cursor-pointer"
                          title="Lihat Detail"
                        >
                          <Eye size={20} className="text-white" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Info */}
        {pendaftaranList.length > 0 && (
          <div className="mt-4 text-sm text-gray-600 flex items-center gap-4">
            <span>Total Pendaftaran: <strong>{pendaftaranList.length}</strong></span>
            <span>Pending: <strong>{pendaftaranList.filter(p => p.status_verifikasi === 'pending').length}</strong></span>
            <span>Disetujui: <strong>{pendaftaranList.filter(p => p.status_verifikasi === 'approved').length}</strong></span>
            <span>Ditolak: <strong>{pendaftaranList.filter(p => p.status_verifikasi === 'rejected').length}</strong></span>
          </div>
        )}

        {/* Decline Modal */}
        {showDeclineModal && selectedPendaftaran && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-800">Tolak Pendaftaran</h2>
                  <button
                    onClick={() => {
                      setShowDeclineModal(false);
                      setSelectedPendaftaran(null);
                      setDeclineReason('');
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">
                    <strong>Nama Kos:</strong> {selectedPendaftaran.nama_kos}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    <strong>Pemilik:</strong> {selectedPendaftaran.nama_pemilik}
                  </p>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Alasan Penolakan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    rows={5}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    placeholder="Masukkan alasan penolakan pendaftaran ini. Alasan ini akan dikirimkan ke pemilik kos."
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowDeclineModal(false);
                      setSelectedPendaftaran(null);
                      setDeclineReason('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                    disabled={declining}
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleDeclineSubmit}
                    disabled={declining || !declineReason.trim()}
                    className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {declining ? 'Memproses...' : 'Tolak Pendaftaran'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}