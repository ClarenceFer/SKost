import React, { useState, useEffect } from "react";
import { Eye, Pencil, Trash2, CheckCircle, Image as ImageIcon, X } from "lucide-react";
import { supabase } from "../../supabaseConfig";
import { getUserData } from "../../utils/authUtils";

const API_URL = "https://clarenceapi.smartkos.com/api";

export default function PelanggaranPage() {
  const [pelanggaranList, setPelanggaranList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [isPengelola, setIsPengelola] = useState(false);
  const [uploading, setUploading] = useState(false);

  // untuk modal add & edit
  const [showModal, setShowModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    id_unit_sewa: "",
    jenis_pelanggaran: "",
    deskripsi: "",
    tanggal_pelanggaran: "",
    status_penanganan: "Belum Ditangani",
    bukti_pelanggaran: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [editId, setEditId] = useState(null);

  // Ambil data pelanggaran
  const fetchPelanggaran = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('No active session');
        window.location.href = "/login";
        return;
      }

      const user = await getUserData();
      
      if (!user || !user.id_pengguna) {
        console.error('Failed to get user data');
        setLoading(false);
        return;
      }

      setUserData(user);
      // Hanya pengelola yang bisa menambah/edit pelanggaran, penyewa hanya bisa melihat
      // Pastikan hanya role 'pengelola' yang bisa mengakses fitur edit/tambah
      // Users (penyewa) tidak boleh melihat tombol tambah atau aksi edit/hapus
      const userRole = (user.role || '').toLowerCase().trim();
      // Hanya role 'pengelola' yang bisa menambahkan, role lain (penyewa, pemilik, pekerja) tidak bisa
      const isUserPengelola = userRole === 'pengelola';
      setIsPengelola(isUserPengelola);
      
      // Debug: log role untuk memastikan kondisi benar
      if (process.env.NODE_ENV === 'development') {
        console.log('PelanggaranPage - User role:', user.role, 'isPengelola:', isUserPengelola);
      }
      
      // Pastikan penyewa tidak bisa menambahkan - tambahkan validasi tambahan
      if (userRole === 'penyewa' && isUserPengelola) {
        console.warn('Warning: Penyewa detected but isPengelola is true. Setting to false.');
        setIsPengelola(false);
      }

      const res = await fetch(
        `${API_URL}/otp/pelanggaran?supabase_user_id=${session.user.id}`,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (res.ok) {
        const data = await res.json();
        setPelanggaranList(Array.isArray(data) ? data : []);
      } else {
        setPelanggaranList([]);
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setPelanggaranList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPelanggaran();
  }, []);

  // 🔹 Upload gambar ke Supabase Storage
  const uploadImage = async (file) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const fileExt = file.name.split('.').pop();
      const fileName = `pelanggaran_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `pelanggaran/${fileName}`;

      const { data, error } = await supabase.storage
        .from('images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('images')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  };

  // 🔹 Handle file change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File terlalu besar. Maksimal 5MB');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Tambah & update
  const handleSave = async () => {
    // Validasi ketat: pastikan user adalah pengelola
    const currentUser = await getUserData();
    const currentRole = (currentUser?.role || '').toLowerCase().trim();
    
    if (currentRole !== 'pengelola' || !isPengelola) {
      alert('Hanya pengelola yang dapat menambah/mengedit pelanggaran. Anda tidak memiliki izin untuk melakukan aksi ini.');
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      if (!formData.jenis_pelanggaran || !formData.deskripsi) {
        alert("Jenis pelanggaran dan deskripsi wajib diisi");
        return;
      }

      setUploading(true);

      let buktiUrl = formData.bukti_pelanggaran;
      if (imageFile) {
        buktiUrl = await uploadImage(imageFile);
      }

      const url = editId
        ? `${API_URL}/otp/pelanggaran/${editId}?supabase_user_id=${session.user.id}`
        : `${API_URL}/otp/pelanggaran?supabase_user_id=${session.user.id}`;

      const method = editId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          bukti_pelanggaran: buktiUrl,
          supabase_user_id: session.user.id
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Gagal menyimpan pelanggaran");
      }

      setShowModal(false);
      setEditId(null);
      setFormData({
        id_unit_sewa: "",
        jenis_pelanggaran: "",
        deskripsi: "",
        tanggal_pelanggaran: "",
        status_penanganan: "Belum Ditangani",
        bukti_pelanggaran: "",
      });
      setImageFile(null);
      setImagePreview(null);
      fetchPelanggaran();
    } catch (error) {
      console.error("Save error:", error);
      alert(error.message || "Terjadi kesalahan saat menyimpan pelanggaran");
    } finally {
      setUploading(false);
    }
  };

  // Update hanya status
  const handleStatusUpdate = async (id, status) => {
    if (!isPengelola) {
      alert('Hanya pengelola yang dapat mengupdate status');
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      const res = await fetch(`${API_URL}/otp/pelanggaran/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status_penanganan: status }),
      });

      if (res.ok) {
        fetchPelanggaran();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || "Gagal mengupdate status");
      }
    } catch (error) {
      console.error("Status update error:", error);
      alert("Terjadi kesalahan saat mengupdate status");
    }
  };

  // Hapus
  const handleDelete = async (id) => {
    if (!isPengelola) {
      alert('Hanya pengelola yang dapat menghapus pelanggaran');
      return;
    }

    if (!window.confirm("Yakin hapus pelanggaran ini?")) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      const res = await fetch(`${API_URL}/otp/pelanggaran/${id}`, {
        method: "DELETE",
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (res.ok) {
        fetchPelanggaran();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || "Gagal menghapus pelanggaran");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Terjadi kesalahan saat menghapus pelanggaran");
    }
  };

  // 🔹 Open edit modal
  const handleEdit = (item) => {
    setFormData({
      id_unit_sewa: item.id_unit_sewa || "",
      jenis_pelanggaran: item.jenis_pelanggaran || "",
      deskripsi: item.deskripsi || "",
      tanggal_pelanggaran: item.tanggal_pelanggaran || "",
      status_penanganan: item.status_penanganan || "Belum Ditangani",
      bukti_pelanggaran: item.bukti_pelanggaran || "",
    });
    setImagePreview(item.bukti_pelanggaran || null);
    setImageFile(null);
    setEditId(item.id_pelanggaran);
    setShowModal(true);
  };

  // 🔹 View image
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowImageModal(true);
  };

  if (loading) return (
    <div className="flex items-center justify-center p-10">
      <p className="text-gray-600">Memuat data...</p>
    </div>
  );

  return (
    <div className="p-3 sm:p-4 md:p-6">

      {/* Desktop Table View */}
      {pelanggaranList.length > 0 && (
        <>
          <div className="hidden md:block bg-white shadow-md rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-200">
                  <tr>
                    <th className="p-3 border text-left">Unit Sewa</th>
                    <th className="p-3 border text-left">Jenis</th>
                    <th className="p-3 border text-left">Tanggal</th>
                    <th className="p-3 border text-left">Status</th>
                    <th className="p-3 border text-left">Bukti</th>
                  </tr>
                </thead>
                <tbody>
                  {pelanggaranList.map((item) => (
                    <tr key={item.id_pelanggaran} className="border hover:bg-gray-50">
                      <td className="p-3">{item.nama_unit || item.id_unit_sewa || '-'}</td>
                      <td className="p-3">{item.jenis_pelanggaran}</td>
                      <td className="p-3">{item.tanggal_pelanggaran ? new Date(item.tanggal_pelanggaran).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs ${
                          item.status_penanganan === 'Selesai' ? 'bg-green-100 text-green-800' :
                          item.status_penanganan === 'Belum Ditangani' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {item.status_penanganan}
                        </span>
                      </td>
                      <td className="p-3">
                        {item.bukti_pelanggaran ? (
                          <button
                            onClick={() => handleViewImage(item.bukti_pelanggaran)}
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                          >
                            <ImageIcon size={18} />
                            <span>Lihat</span>
                          </button>
                        ) : (
                          <span className="text-gray-400">Tidak ada</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {pelanggaranList.map((item) => (
              <div key={item.id_pelanggaran} className="bg-white shadow-md rounded-xl p-4 border border-gray-200">
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-800 mb-1">{item.jenis_pelanggaran}</h3>
                      <p className="text-sm text-gray-600">{item.nama_unit || item.id_unit_sewa || '-'}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs whitespace-nowrap ${
                      item.status_penanganan === 'Selesai' ? 'bg-green-100 text-green-800' :
                      item.status_penanganan === 'Belum Ditangani' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {item.status_penanganan}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Tanggal:</p>
                    <p className="text-gray-800">{item.tanggal_pelanggaran ? new Date(item.tanggal_pelanggaran).toLocaleDateString('id-ID') : '-'}</p>
                  </div>
                  {item.deskripsi && (
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Deskripsi:</p>
                      <p className="text-gray-800 text-sm">{item.deskripsi}</p>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t">
                    {item.bukti_pelanggaran ? (
                      <button
                        onClick={() => handleViewImage(item.bukti_pelanggaran)}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                      >
                        <ImageIcon size={18} />
                        <span className="text-sm">Lihat Bukti</span>
                      </button>
                    ) : (
                      <span className="text-gray-400 text-sm">Tidak ada bukti</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Empty State */}
      {pelanggaranList.length === 0 && (
        <div className="bg-white shadow-md rounded-xl p-10 text-center">
          <p className="text-gray-500">Belum ada data pelanggaran</p>
        </div>
      )}

      {/* MODAL */}
      {showModal && isPengelola && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-4 sm:p-6 rounded-xl w-full max-w-[500px] max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold mb-4 text-lg sm:text-xl">
              {editId ? "Edit Pelanggaran" : "Tambah Pelanggaran"}
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ID Unit Sewa
                </label>
                <input
                  type="text"
                  placeholder="ID Unit Sewa"
                  className="border w-full p-2 rounded"
                  value={formData.id_unit_sewa}
                  onChange={(e) => setFormData({...formData, id_unit_sewa: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jenis Pelanggaran *
                </label>
                <input
                  type="text"
                  placeholder="Jenis Pelanggaran"
                  className="border w-full p-2 rounded"
                  value={formData.jenis_pelanggaran}
                  onChange={(e) => setFormData({...formData, jenis_pelanggaran: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tanggal Pelanggaran
                </label>
                <input
                  type="date"
                  className="border w-full p-2 rounded"
                  value={formData.tanggal_pelanggaran}
                  onChange={(e) => setFormData({...formData, tanggal_pelanggaran: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Deskripsi *
                </label>
                <textarea
                  placeholder="Deskripsi"
                  className="border w-full p-2 rounded"
                  rows="3"
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({...formData, deskripsi: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Upload Bukti Pelanggaran
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="bukti-upload"
                  />
                  <label htmlFor="bukti-upload" className="cursor-pointer">
                    {imagePreview ? (
                      <div>
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="max-h-48 mx-auto rounded-lg mb-2"
                        />
                        <p className="text-sm text-blue-600">Klik untuk ganti gambar</p>
                      </div>
                    ) : (
                      <div>
                        <ImageIcon size={48} className="mx-auto text-gray-400 mb-2" />
                        <p className="text-gray-600">Klik untuk upload gambar</p>
                        <p className="text-xs text-gray-500 mt-1">PNG, JPG, atau JPEG (Max 5MB)</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-4 pt-4 border-t">
              <button
                className="w-full sm:w-auto px-4 py-2 bg-gray-400 rounded hover:bg-gray-500 transition-colors"
                onClick={() => {
                  setShowModal(false);
                  setEditId(null);
                  setImageFile(null);
                  setImagePreview(null);
                }}
                disabled={uploading}
              >
                Batal
              </button>
              <button
                className="w-full sm:w-auto px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                onClick={handleSave}
                disabled={uploading}
              >
                {uploading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal View Image */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setShowImageModal(false)}>
          <div className="relative w-full max-w-4xl max-h-[90vh]">
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-2 right-2 text-white bg-black/50 rounded-full p-2 hover:bg-black/70 z-10 transition-colors"
            >
              <X size={24} />
            </button>
            <img
              src={selectedImage}
              alt="Bukti Pelanggaran"
              className="w-full h-auto max-h-[90vh] rounded-lg object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
