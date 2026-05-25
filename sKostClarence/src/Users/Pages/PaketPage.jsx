import React, { useState, useEffect } from "react";
import { Eye, Pencil, Trash2, PlusCircle, Image as ImageIcon, X } from "lucide-react";
import { supabase } from "../../supabaseConfig";
import { getUserData } from "../../utils/authUtils";

const API_URL = "https://clarenceapi.smartkos.com/api";

export default function PaketPage() {
  const [paketList, setPaketList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [isPengelola, setIsPengelola] = useState(false);
  const [uploading, setUploading] = useState(false);

  // modal add/edit
  const [showModal, setShowModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    id_properti: "",
    jenis_paket: "",
    deskripsi: "",
    foto_paket: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [editId, setEditId] = useState(null);

  // 🔹 Fetch paket
  const fetchPaket = async () => {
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
      // Hanya pengelola yang bisa menambah/edit paket, penyewa hanya bisa melihat
      // Pastikan hanya role 'pengelola' yang bisa mengakses fitur edit/tambah
      // Users (penyewa) tidak boleh melihat tombol tambah atau aksi edit/hapus
      const userRole = (user.role || '').toLowerCase().trim();
      // Hanya role 'pengelola' yang bisa menambahkan, role lain (penyewa, pemilik, pekerja) tidak bisa
      const isUserPengelola = userRole === 'pengelola';
      setIsPengelola(isUserPengelola);
      
      // Debug: log role untuk memastikan kondisi benar
      if (process.env.NODE_ENV === 'development') {
        console.log('PaketPage - User role:', user.role, 'isPengelola:', isUserPengelola);
      }
      
      // Pastikan penyewa tidak bisa menambahkan - tambahkan validasi tambahan
      if (userRole === 'penyewa' && isUserPengelola) {
        console.warn('Warning: Penyewa detected but isPengelola is true. Setting to false.');
        setIsPengelola(false);
      }

      const res = await fetch(
        `${API_URL}/otp/paket?supabase_user_id=${session.user.id}`,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (res.ok) {
        const data = await res.json();
        setPaketList(Array.isArray(data) ? data : []);
      } else {
        setPaketList([]);
      }
    } catch (error) {
      console.error("Fetch paket error:", error);
      setPaketList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaket();
  }, []);

  // 🔹 Convert gambar ke base64
  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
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

  // 🔹 Input handler
  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // 🔹 Add & Edit paket
  const handleSubmit = async () => {
    // Validasi ketat: pastikan user adalah pengelola
    const currentUser = await getUserData();
    const currentRole = (currentUser?.role || '').toLowerCase().trim();
    
    if (currentRole !== 'pengelola' || !isPengelola) {
      alert('Hanya pengelola yang dapat menambah/mengedit paket. Anda tidak memiliki izin untuk melakukan aksi ini.');
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      if (!formData.jenis_paket || !formData.deskripsi) {
        alert("Jenis paket dan deskripsi wajib diisi");
        return;
      }

      setUploading(true);

      let fotoBase64 = formData.foto_paket;
      if (imageFile) {
        fotoBase64 = await convertToBase64(imageFile);
      }

      const url = editId ? `${API_URL}/otp/paket/${editId}` : `${API_URL}/otp/paket`;
      const method = editId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          foto_paket: fotoBase64,
          supabase_user_id: session.user.id
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Gagal menyimpan paket");
      }

      setShowModal(false);
      setFormData({ id_properti: "", jenis_paket: "", deskripsi: "", foto_paket: "" });
      setImageFile(null);
      setImagePreview(null);
      setEditId(null);
      fetchPaket();
    } catch (error) {
      console.error(error);
      alert(error.message || "Terjadi kesalahan saat menyimpan paket");
    } finally {
      setUploading(false);
    }
  };

  // 🔹 Hapus paket
  const handleDelete = async (id) => {
    if (!isPengelola) {
      alert('Hanya pengelola yang dapat menghapus paket');
      return;
    }

    if (!window.confirm("Yakin menghapus paket?")) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        window.location.href = "/login";
        return;
      }

      const res = await fetch(`${API_URL}/otp/paket/${id}`, {
        method: "DELETE",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          supabase_user_id: session.user.id
        })
      });

      if (res.ok) {
        fetchPaket();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || "Gagal menghapus paket");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Terjadi kesalahan saat menghapus paket");
    }
  };

  // 🔹 Open edit modal
  const handleEdit = (row) => {
    setFormData({
      id_properti: row.id_properti || "",
      jenis_paket: row.jenis_paket || "",
      deskripsi: row.deskripsi || "",
      foto_paket: row.foto_paket || "",
    });
    setImagePreview(row.foto_paket || null);
    setImageFile(null);
    setEditId(row.id_paket);
    setShowModal(true);
  };

  // 🔹 View image
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowImageModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">

      {/* Loading */}
      {loading && <p className="text-center py-10 text-gray-600">Memuat data...</p>}

      {!loading && paketList.length === 0 && (
        <p className="text-center py-10 text-gray-600">Belum ada paket layanan.</p>
      )}

      {/* Desktop Table View */}
      {!loading && paketList.length > 0 && (
        <>
          {/* Desktop Table - Hidden on mobile */}
          <div className="hidden md:block bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="p-3 text-left text-sm font-medium text-gray-700">Jenis Paket</th>
                    <th className="p-3 text-left text-sm font-medium text-gray-700">Deskripsi</th>
                    <th className="p-3 text-left text-sm font-medium text-gray-700">Properti</th>
                    <th className="p-3 text-left text-sm font-medium text-gray-700">Gambar</th>
                  </tr>
                </thead>
                <tbody>
                  {paketList.map((row) => (
                    <tr key={row.id_paket} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-3 text-sm text-gray-900">{row.jenis_paket}</td>
                      <td className="p-3 text-sm text-gray-700">{row.deskripsi}</td>
                      <td className="p-3 text-sm text-gray-700">{row.nama_properti || '-'}</td>
                      <td className="p-3">
                        {row.foto_paket ? (
                          <button
                            onClick={() => handleViewImage(row.foto_paket)}
                            className="flex items-center gap-2 text-sm text-gray-900 hover:text-gray-700"
                          >
                            <ImageIcon size={18} />
                            <span>Lihat Gambar</span>
                          </button>
                        ) : (
                          <span className="text-sm text-gray-400">Tidak ada gambar</span>
                        )}
                      </td>
                      {isPengelola && (
                        <td className="p-3">
                          <div className="flex gap-3">
                            <button
                              className="text-gray-700 hover:text-gray-900"
                              onClick={() => handleEdit(row)}
                              title="Edit"
                            >
                              <Pencil size={18} />
                            </button>
                            <button
                              className="text-gray-700 hover:text-gray-900"
                              onClick={() => handleDelete(row.id_paket)}
                              title="Hapus"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View - Visible only on mobile */}
          <div className="md:hidden space-y-4">
            {paketList.map((row) => (
              <div key={row.id_paket} className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg text-gray-800">{row.jenis_paket}</h3>
                    {isPengelola && (
                      <div className="flex gap-2">
                        <button
                          className="text-yellow-600 hover:text-yellow-800 p-1"
                          onClick={() => handleEdit(row)}
                          title="Edit"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          className="text-red-600 hover:text-red-800 p-1"
                          onClick={() => handleDelete(row.id_paket)}
                          title="Hapus"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Deskripsi:</p>
                    <p className="text-gray-800">{row.deskripsi}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Properti:</p>
                    <p className="text-gray-800">{row.nama_properti || '-'}</p>
                  </div>
                  <div>
                    {row.foto_paket ? (
                      <button
                        onClick={() => handleViewImage(row.foto_paket)}
                        className="w-full flex items-center justify-center gap-2 text-gray-900 hover:text-gray-700 bg-gray-50 py-2 rounded-lg transition-colors border border-gray-200"
                      >
                        <ImageIcon size={18} />
                        <span>Lihat Gambar</span>
                      </button>
                    ) : (
                      <span className="text-gray-400 text-sm">Tidak ada gambar</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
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
              alt="Paket"
              className="w-full h-auto max-h-[90vh] rounded-lg object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
