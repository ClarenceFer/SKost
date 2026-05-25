import React, { useEffect, useState } from "react";
import { Edit, Trash2, X, Shield } from "lucide-react";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form state untuk edit
  const [formData, setFormData] = useState({
    nama_pengguna: "",
    email: "",
    nomor_telepon: "",
    role: ""
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("https://clarenceapi.smartkos.com/api/users");
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      setUsers(data.users || []);
      setError("");
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || "Gagal mengambil data pengguna");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      nama_pengguna: user.nama_pengguna,
      email: user.email,
      nomor_telepon: user.nomor_telepon || "",
      role: user.role || ""
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    if (!formData.nama_pengguna || !formData.email) {
      alert("Nama dan email wajib diisi!");
      return;
    }

    try {
      // Hanya kirim data yang berubah
      const updateData = {
        nama_pengguna: formData.nama_pengguna,
        email: formData.email,
        nomor_telepon: formData.nomor_telepon,
        role: formData.role
      };

      const res = await fetch(`https://clarenceapi.smartkos.com/api/users/${editingUser.id_pengguna}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal mengupdate pengguna");
      }

      alert("Data pengguna berhasil diupdate!");
      setShowEditModal(false);
      setEditingUser(null);
      fetchUsers(); // Refresh data
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus pengguna "${user.nama_pengguna}"?`)) {
      return;
    }

    try {
      const res = await fetch(`https://clarenceapi.smartkos.com/api/users/${user.id_pengguna}`, {
        method: "DELETE"
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal menghapus pengguna");
      }

      alert("Pengguna berhasil dihapus!");
      fetchUsers(); // Refresh data
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCloseModal = () => {
    setShowEditModal(false);
    setEditingUser(null);
    setFormData({
      nama_pengguna: "",
      email: "",
      nomor_telepon: "",
      role: ""
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
        <h1 className="text-xl sm:text-2xl font-bold mb-4">Admin Dashboard</h1>
        <p className="text-gray-500">Loading data pengguna...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6 lg:p-8">
      <h1 className="text-xl sm:text-2xl font-bold mb-4">Admin Dashboard</h1>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm sm:text-base">
          {error}
        </div>
      )}

      {users.length === 0 ? (
        <p className="text-gray-500 text-sm sm:text-base">Tidak ada data pengguna</p>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300 bg-white shadow-sm">
              <thead>
                <tr className="bg-gray-200">
                  <th className="border border-gray-300 p-3 text-left">Nama</th>
                  <th className="border border-gray-300 p-3 text-left">Email</th>
                  <th className="border border-gray-300 p-3 text-left">Role</th>
                  <th className="border border-gray-300 p-3 text-left">No. Telepon</th>
                  <th className="border border-gray-300 p-3 text-left">Tanggal Daftar</th>
                  <th className="border border-gray-300 p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id_pengguna} className="hover:bg-gray-50">
                    <td className="border border-gray-300 p-3">{user.nama_pengguna}</td>
                    <td className="border border-gray-300 p-3">{user.email}</td>
                    <td className="border border-gray-300 p-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                        user.role === 'pemilik' ? 'bg-blue-100 text-blue-800' :
                        user.role === 'pengelola' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {user.role === 'admin' && <Shield size={12} className="mr-1" />}
                        {user.role || '-'}
                      </span>
                    </td>
                    <td className="border border-gray-300 p-3">{user.nomor_telepon || '-'}</td>
                    <td className="border border-gray-300 p-3">
                      {new Date(user.tanggal_daftar).toLocaleDateString('id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="border border-gray-300 p-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors"
                          title="Hapus"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="mt-4 text-sm text-gray-600">
              Total Pengguna: <strong>{users.length}</strong>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {users.map((user) => (
              <div key={user.id_pengguna} className="bg-white border border-gray-300 rounded-lg shadow-sm p-4">
                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-gray-500">Nama</p>
                    <p className="text-sm font-semibold text-gray-900">{user.nama_pengguna}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="text-sm text-gray-700 break-all">{user.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Role</p>
                    <p className="text-sm">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                        user.role === 'pemilik' ? 'bg-blue-100 text-blue-800' :
                        user.role === 'pengelola' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {user.role === 'admin' && <Shield size={12} className="mr-1" />}
                        {user.role || '-'}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">No. Telepon</p>
                    <p className="text-sm text-gray-700">{user.nomor_telepon || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Tanggal Daftar</p>
                    <p className="text-sm text-gray-700">
                      {new Date(user.tanggal_daftar).toLocaleDateString('id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200">
                    <button
                      onClick={() => handleEdit(user)}
                      className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(user)}
                      className="p-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors"
                      title="Hapus"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            <div className="mt-4 text-sm text-gray-600 text-center">
              Total Pengguna: <strong>{users.length}</strong>
            </div>
          </div>
        </>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
              <h2 className="text-lg sm:text-xl font-bold">Edit Pengguna</h2>
              <button
                onClick={handleCloseModal}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Pengguna *
                </label>
                <input
                  type="text"
                  value={formData.nama_pengguna}
                  onChange={(e) => setFormData({ ...formData, nama_pengguna: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor Telepon
                </label>
                <input
                  type="text"
                  value={formData.nomor_telepon}
                  onChange={(e) => setFormData({ ...formData, nomor_telepon: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  required
                >
                  <option value="">Pilih Role</option>
                  <option value="admin">Admin</option>
                  <option value="pemilik">Pemilik</option>
                  <option value="pengelola">Pengelola</option>
                  <option value="penyewa">Penyewa</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Pilih role untuk pengguna ini. Admin memiliki akses penuh ke sistem.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded transition-colors text-sm sm:text-base"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors text-sm sm:text-base"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}