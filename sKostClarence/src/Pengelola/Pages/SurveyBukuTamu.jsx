import React, { useState, useEffect } from "react";
import { Plus, Trash2, Edit2 } from "lucide-react";
import { supabase } from "../../supabaseConfig";

const API_URL = "https://clarenceapi.smartkos.com/api";

const SurveyPage = () => {
  const [surveyList, setSurveyList] = useState([]);
  const [myKosList, setMyKosList] = useState([]);
  const [selectedKos, setSelectedKos] = useState(null);
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    nama_tamu: "",
    waktu_kunjungan: "",
    keterangan: "",
    follow_up: ""
  });
  
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [followUpText, setFollowUpText] = useState("");

  useEffect(() => {
    fetchMyKosList();
  }, []);

 
  const fetchMyKosList = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Pengelola menggunakan endpoint tenaga-kos/my-status
      const res = await fetch(
        `${API_URL}/otp/tenaga-kos/my-status?supabase_user_id=${session.user.id}`
      );
      
      if (!res.ok) {
        console.error("Error fetching kos list:", res.status);
        setMyKosList([]);
        return;
      }
      
      const tenagaKosList = await res.json();
      
      if (!Array.isArray(tenagaKosList)) {
        console.error("Response is not an array:", tenagaKosList);
        setMyKosList([]);
        return;
      }

      // Map response ke format yang diharapkan
      const myKosList = tenagaKosList.map((item) => ({
        id_pendaftaran: item.id_pendaftaran,
        nama_kos: item.nama_kos,
        alamat_lengkap: item.alamat_lengkap,
        kota: item.kota,
        provinsi: item.provinsi,
        status_verifikasi: item.status_verifikasi || 'approved'
      }));

      setMyKosList(myKosList);

      if (myKosList.length > 0) {
        setSelectedKos(myKosList[0]);
        fetchSurveyList(myKosList[0].id_pendaftaran);
      }
    } catch (err) {
      console.error("Error fetch kos:", err);
      setMyKosList([]);
    }
  };

  const fetchSurveyList = async (id_pendaftaran) => {
    if (!id_pendaftaran) {
      setSurveyList([]);
      return;
    }

    setLoading(true);
    try {
      // Ambil session ID
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      // Gunakan session.user.id sebagai query parameter
      const res = await fetch(
        `${API_URL}/otp/survey/kos/${id_pendaftaran}?supabase_user_id=${session.user.id}`
      );

      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setSurveyList(Array.isArray(result.data) ? result.data : []);
        } else {
          setSurveyList([]);
        }
      } else {
        setSurveyList([]);
      }
    } catch (err) {
      console.error("Error fetch survey:", err);
      setSurveyList([]);
    } finally {
      setLoading(false);
    }
  };


const saveSurvey = async () => {
  if (!selectedKos) {
    alert('Silakan pilih kos terlebih dahulu');
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    alert('Session tidak ditemukan. Silakan login kembali.');
    return;
  }

  const method = editingId ? "PUT" : "POST";
  const base_url = editingId 
    ? `${API_URL}/otp/survey/${editingId}` 
    : `${API_URL}/otp/survey`;
  const url = `${base_url}?supabase_user_id=${session.user.id}`;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id_pendaftaran: selectedKos.id_pendaftaran,
        ...formData
      })
    });

    const result = await res.json();
    if (result.success) {
      closeModal();
      fetchSurveyList(selectedKos.id_pendaftaran);
    } else {
      alert(result.message || 'Gagal menyimpan survey');
    }
  } catch (error) {
    console.error('Error saving survey:', error);
    alert('Terjadi kesalahan saat menyimpan survey');
  }
};

const deleteSurvey = async (id_survey) => {
  if (!confirm("Hapus data ini?")) return;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const url = `${API_URL}/otp/survey/${id_survey}?supabase_user_id=${session.user.id}`;

  await fetch(url, {
    method: "DELETE",
  });

  fetchSurveyList(selectedKos.id_pendaftaran);
};

const openAddModal = () => {
  setEditingId(null);
  setFormData({ nama_tamu: "", waktu_kunjungan: "", keterangan: "", follow_up: "" });
  setShowModal(true);
};

const openEditModal = (item) => {
  setEditingId(item.id_survey);
  // Format waktu_kunjungan untuk input datetime-local (YYYY-MM-DDTHH:mm)
  let formattedWaktu = item.waktu_kunjungan;
  if (item.waktu_kunjungan) {
    try {
      const date = new Date(item.waktu_kunjungan);
      // Format ke YYYY-MM-DDTHH:mm untuk input datetime-local
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      formattedWaktu = `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch (error) {
      // Jika error, gunakan nilai asli
      formattedWaktu = item.waktu_kunjungan;
    }
  }
  
  setFormData({
    nama_tamu: item.nama_tamu,
    waktu_kunjungan: formattedWaktu,
    keterangan: item.keterangan,
    follow_up: item.follow_up || ""
  });
  setShowModal(true);
};

const openFollowUpModal = (item) => {
  setSelectedSurvey(item);
  setFollowUpText(item.follow_up || "");
  setShowFollowUpModal(true);
};

const saveFollowUp = async () => {
  if (!selectedSurvey) return;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    alert('Session tidak ditemukan. Silakan login kembali.');
    return;
  }

  try {
    const res = await fetch(
      `${API_URL}/otp/survey/${selectedSurvey.id_survey}/follow-up?supabase_user_id=${session.user.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ follow_up: followUpText })
      }
    );

    const result = await res.json();
    if (result.success) {
      setShowFollowUpModal(false);
      setSelectedSurvey(null);
      setFollowUpText("");
      fetchSurveyList(selectedKos.id_pendaftaran);
    } else {
      alert(result.message || 'Gagal menyimpan follow up');
    }
  } catch (error) {
    console.error('Error saving follow up:', error);
    alert('Terjadi kesalahan saat menyimpan follow up');
  }
};

const closeModal = () => {
  setShowModal(false);
  setEditingId(null);
};

// Format waktu kunjungan untuk ditampilkan
const formatWaktuKunjungan = (dateString) => {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return dateString; // Return original jika error
  }
};

return (
  <div className="p-6">
    <h1 className="font-semibold text-xl mb-4">Survey Buku Tamu</h1>

    {/* Dropdown Pemilihan Kos */}
    {myKosList.length === 0 ? (
      <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800">Belum ada kos yang ditugaskan kepada Anda. Silakan hubungi pemilik untuk mendapatkan akses.</p>
      </div>
    ) : (
      <>
        <select
          className="border rounded p-2 mb-4 w-full"
          value={selectedKos?.id_pendaftaran || ""}
          onChange={(e) => {
            const kos = myKosList.find(k => k.id_pendaftaran == e.target.value);
            if (kos) {
              setSelectedKos(kos);
              fetchSurveyList(kos.id_pendaftaran);
            }
          }}
        >
          <option value="">-- Pilih Kos --</option>
          {myKosList.map((k) => (
            <option key={k.id_pendaftaran} value={k.id_pendaftaran}>
              {k.nama_kos}
            </option>
          ))}
        </select>

        <button
          onClick={openAddModal}
          disabled={!selectedKos}
          className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded mb-4 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <Plus size={18} /> Tambah Survey
        </button>
      </>
    )}

    {loading ? (
      <p>Loading...</p>
    ) : surveyList.length === 0 ? (
      <p>Belum ada data.</p>
    ) : (
      <table className="w-full border">
        <thead className="bg-gray-100">
          <tr>
            <th className="border p-2">Nama Tamu</th>
            <th className="border p-2">Waktu Kunjungan</th>
            <th className="border p-2">Keterangan</th>
            <th className="border p-2">Follow Up</th>
            <th className="border p-2">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {surveyList.map((item) => (
            <tr key={item.id_survey}>
              <td className="border p-2">{item.nama_tamu}</td>
              <td className="border p-2">{formatWaktuKunjungan(item.waktu_kunjungan)}</td>
              <td className="border p-2">{item.keterangan || '-'}</td>
              <td className="border p-2">
                {item.follow_up ? (
                  <span className="text-green-600 font-medium">✓ Ada</span>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </td>
              <td className="border p-2 flex gap-2 justify-center">
                <button onClick={() => openEditModal(item)} className="text-yellow-600" title="Edit">
                  <Edit2 size={18} />
                </button>
                <button onClick={() => openFollowUpModal(item)} className="text-blue-600" title="Follow Up">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
                <button onClick={() => deleteSurvey(item.id_survey)} className="text-red-600" title="Hapus">
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}

    {/* MODAL */}
    {showModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
        <div className="bg-white rounded p-5 w-[400px]">
          <h2 className="font-semibold text-lg mb-3">
            {editingId ? "Edit Survey" : "Tambah Survey"}
          </h2>

          <label>Nama Tamu</label>
          <input
            type="text"
            className="border p-2 w-full mb-3"
            value={formData.nama_tamu}
            onChange={(e) => setFormData({ ...formData, nama_tamu: e.target.value })}
          />

          <label>Waktu Kunjungan</label>
          <input
            type="datetime-local"
            className="border p-2 w-full mb-3"
            value={formData.waktu_kunjungan}
            onChange={(e) => setFormData({ ...formData, waktu_kunjungan: e.target.value })}
          />

          <label>Keterangan</label>
          <textarea
            className="border p-2 w-full mb-3"
            value={formData.keterangan}
            onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
          />

          <div className="flex justify-end gap-3">
            <button onClick={closeModal} className="px-3 py-2 border rounded">
              Batal
            </button>
            <button
              onClick={saveSurvey}
              className="px-3 py-2 bg-blue-600 text-white rounded"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    )}

    {/* MODAL FOLLOW UP */}
    {showFollowUpModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded p-5 w-[500px] max-w-[90vw]">
          <h2 className="font-semibold text-lg mb-3">Follow Up - {selectedSurvey?.nama_tamu}</h2>

          <label className="block mb-2">Follow Up</label>
          <textarea
            className="border p-2 w-full mb-3 min-h-[150px]"
            placeholder="Masukkan catatan follow up..."
            value={followUpText}
            onChange={(e) => setFollowUpText(e.target.value)}
          />

          <div className="flex justify-end gap-3">
            <button 
              onClick={() => {
                setShowFollowUpModal(false);
                setSelectedSurvey(null);
                setFollowUpText("");
              }} 
              className="px-3 py-2 border rounded"
            >
              Batal
            </button>
            <button
              onClick={saveFollowUp}
              className="px-3 py-2 bg-blue-600 text-white rounded"
            >
              Simpan Follow Up
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
};

export default SurveyPage;