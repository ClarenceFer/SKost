import React, { useEffect, useState } from "react";
import { Plus, Users, BedDouble, Home, Loader2, UserPlus, Building } from "lucide-react";
import { supabase } from "../../supabaseConfig";
import { getUserData } from "../../utils/authUtils";
import { formatCurrency, parseCurrency } from "../../utils/helpers";

const API_URL = "https://clarenceapi.smartkos.com/api";

export default function DaftarKosPemilikPage() {
    const [units, setUnits] = useState([]);
    const [penyewaList, setPenyewaList] = useState([]);
    const [propertiList, setPropertiList] = useState([]);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showTambahModal, setShowTambahModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedUnit, setSelectedUnit] = useState(null);

    const [tambahForm, setTambahForm] = useState({
        id_properti: "",
        id_jenis: "1",
        nama_unit: "",
        id_tipe_unit: "",
        lantai: "",
        kapasitas_orang: "",
        status_buka: true,
    });

    const [assignForm, setAssignForm] = useState({
        id_pengguna_penyewa: "",
        tanggal_mulai_sewa: "",
        tanggal_akhir_sewa: "",
        deposit: "",
    });

    const [submittingTambah, setSubmittingTambah] = useState(false);
    const [submittingAssign, setSubmittingAssign] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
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
                console.error('Failed to get user data');
                window.location.href = "/login";
                return;
            }

            setUserData(user);
            fetchAllData(session.user.id);
        } catch (err) {
            console.error("Auth error:", err);
            window.location.href = "/login";
        }
    };

    const fetchAllData = async (supabaseUserId) => {
        if (!supabaseUserId) return;
        try {
            setLoading(true);
            setError("");

            const [unitRes, propertiRes, penyewaRes] = await Promise.all([
                fetch(`${API_URL}/otp/unit-properti/milik?supabase_user_id=${supabaseUserId}`, {
                    headers: { 'Content-Type': 'application/json' },
                }),
                fetch(`${API_URL}/otp/properti/milik?supabase_user_id=${supabaseUserId}`, {
                    headers: { 'Content-Type': 'application/json' },
                }),
                fetch(`${API_URL}/pengguna/penyewa-terdaftar`),
            ]);

            if (!unitRes.ok) {
                throw new Error(`Gagal mengambil data kamar (status ${unitRes.status})`);
            }
            const unitData = await unitRes.json();
            setUnits(Array.isArray(unitData) ? unitData : []);

            if (propertiRes.ok) {
                const propertiData = await propertiRes.json();
                setPropertiList(Array.isArray(propertiData) ? propertiData : []);
            } else {
                setPropertiList([]);
            }

            if (penyewaRes.ok) {
                const penyewaData = await penyewaRes.json();
                setPenyewaList(Array.isArray(penyewaData) ? penyewaData : []);
            } else {
                setPenyewaList([]);
            }
        } catch (err) {
            console.error("Fetch error:", err);
            setError(err.message || "Gagal mengambil data kamar");
        } finally {
            setLoading(false);
        }
    };

    const openTambahModal = () => {
        setTambahForm({
            id_properti: propertiList[0]?.id_properti || "",
            id_jenis: "1",
            nama_unit: "",
            id_tipe_unit: "",
            lantai: "",
            kapasitas_orang: "",
            status_buka: true,
        });
        setShowTambahModal(true);
    };

    const handleTambahChange = (e) => {
        const { name, value } = e.target;
        setTambahForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmitTambah = async (e) => {
        e.preventDefault();
        if (!tambahForm.id_properti) {
            alert("Silakan pilih properti terlebih dahulu");
            return;
        }
        setSubmittingTambah(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (!session) {
                window.location.href = "/login";
                return;
            }

            const res = await fetch(`${API_URL}/otp/unit-properti?supabase_user_id=${session.user.id}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id_properti: parseInt(tambahForm.id_properti, 10),
                    id_jenis: tambahForm.id_jenis ? parseInt(tambahForm.id_jenis, 10) : 1,
                    nama_unit: tambahForm.nama_unit,
                    id_tipe_unit: tambahForm.id_tipe_unit,
                    lantai: tambahForm.lantai ? parseInt(tambahForm.lantai, 10) : 0,
                    kapasitas_orang: tambahForm.kapasitas_orang ? parseInt(tambahForm.kapasitas_orang, 10) : 1,
                    status_buka: tambahForm.status_buka === "false" ? false : Boolean(tambahForm.status_buka),
                    supabase_user_id: session.user.id
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || data.message || "Gagal menambahkan kamar");
            }

            alert("Kamar berhasil ditambahkan");
            setShowTambahModal(false);
            fetchAllData(session.user.id);
        } catch (err) {
            console.error("Error tambah kamar:", err);
            alert(err.message || "Gagal menambahkan kamar");
        } finally {
            setSubmittingTambah(false);
        }
    };

    const openAssignModal = (unit) => {
        setSelectedUnit(unit);
        setAssignForm({
            id_pengguna_penyewa: "",
            tanggal_mulai_sewa: "",
            tanggal_akhir_sewa: "",
            deposit: "",
        });
        setShowAssignModal(true);
    };

    const handleAssignChange = (e) => {
        const { name, value } = e.target;
        setAssignForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmitAssign = async (e) => {
        e.preventDefault();
        if (!selectedUnit) return;

        if (
            !assignForm.id_pengguna_penyewa ||
            !assignForm.tanggal_mulai_sewa ||
            !assignForm.tanggal_akhir_sewa
        ) {
            alert("Pilih penyewa, tanggal mulai, dan tanggal selesai wajib diisi");
            return;
        }

        setSubmittingAssign(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (!session) {
                window.location.href = "/login";
                return;
            }

            // Parse deposit ke number sebelum dikirim
            const depositNumber = assignForm.deposit ? parseFloat(parseCurrency(assignForm.deposit)) : null;
            const submitData = {
                id_pengguna: assignForm.id_pengguna_penyewa,
                tanggal_mulai_sewa: assignForm.tanggal_mulai_sewa,
                tanggal_selesai_sewa: assignForm.tanggal_akhir_sewa,
                deposit: depositNumber
            };
            const res = await fetch(`${API_URL}/unit-sewa/${selectedUnit.id_unit_sewa || selectedUnit.id_unit}/assign`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(submitData),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Gagal mengatur penyewa");
            }

            alert("Penyewa berhasil diatur");
            setShowAssignModal(false);
            setSelectedUnit(null);
            fetchAllData(session.user.id);
        } catch (err) {
            console.error("Error assign penyewa:", err);
            alert(err.message || "Gagal mengatur penyewa");
        } finally {
            setSubmittingAssign(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-900 mx-auto mb-3" />
                    <p className="text-gray-600">Memuat data kamar...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">
                            Daftar Kamar Kos
                        </h1>
                        <p className="text-gray-600 text-sm">
                            Kelola kamar yang Anda miliki dan atur penyewanya.
                        </p>
                    </div>
                    <button
                        onClick={openTambahModal}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Kamar
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}

                {propertiList.length === 0 && (
                    <div className="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded text-sm">
                        Anda belum memiliki properti. Tambahkan properti terlebih dahulu sebelum membuat kamar.
                    </div>
                )}

                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Kamar</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Properti</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-700">Status</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-700">Penyewa</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {units.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-gray-500 text-sm">
                                            Belum ada kamar yang terdaftar.
                                        </td>
                                    </tr>
                                ) : (
                                    units.map((unit) => (
                                        <tr key={unit.id_unit} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 align-top">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600">
                                                        <BedDouble className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-gray-900">{unit.nama_unit}</p>
                                                        <p className="text-xs text-gray-500">
                                                            Lantai {unit.lantai || "-"} • Kapasitas {unit.kapasitas_orang || "-"} orang
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 align-top text-sm text-gray-700">
                                                <div className="space-y-1">
                                                    <p className="font-medium text-gray-900 flex items-center gap-1">
                                                        <Building className="w-4 h-4" />
                                                        {unit.nama_properti}
                                                    </p>
                                                    <p className="text-xs text-gray-500">{unit.alamat}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 align-top text-center">
                                                <span
                                                    className={`inline-flex px-3 py-1 rounded text-xs font-medium ${
                                                        unit.status_sewa === "aktif"
                                                            ? "bg-gray-100 text-gray-700"
                                                            : unit.status_sewa === "selesai"
                                                            ? "bg-gray-100 text-gray-700"
                                                            : "bg-gray-100 text-gray-700"
                                                    }`}
                                                >
                                                    {unit.status_sewa ? unit.status_sewa.toUpperCase() : "BELUM DISEWA"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 align-top text-sm text-center">
                                                {unit.nama_penyewa ? (
                                                    <div className="space-y-1">
                                                        <p className="font-medium text-gray-900">{unit.nama_penyewa}</p>
                                                        <p className="text-xs text-gray-500">{unit.email_penyewa}</p>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-gray-400">Belum ada penyewa</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 align-top text-center">
                                                <button
                                                    onClick={() => openAssignModal(unit)}
                                                    className="inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-medium bg-gray-900 text-white hover:bg-gray-800 transition-colors"
                                                >
                                                    <UserPlus className="w-3 h-3" />
                                                    Atur Penyewa
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Tambah Kamar */}
                {showTambahModal && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg shadow-lg max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                    <Plus className="w-4 h-4 text-blue-500" />
                                    Tambah Kamar
                                </h2>
                                <button
                                    onClick={() => setShowTambahModal(false)}
                                    className="text-gray-500 hover:text-gray-700 text-sm"
                                >
                                    Tutup
                                </button>
                            </div>

                            <form onSubmit={handleSubmitTambah} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Pilih Properti</label>
                                    <select
                                        name="id_properti"
                                        value={tambahForm.id_properti}
                                        onChange={handleTambahChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="">-- Pilih Properti --</option>
                                        {propertiList.map((prop) => (
                                            <option key={prop.id_properti} value={prop.id_properti}>
                                                {prop.nama_properti}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Nama Unit</label>
                                        <input
                                            type="text"
                                            name="nama_unit"
                                            value={tambahForm.nama_unit}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">ID Tipe Unit</label>
                                        <input
                                            type="text"
                                            name="id_tipe_unit"
                                            value={tambahForm.id_tipe_unit}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                            placeholder="Misal: A1"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">ID Jenis</label>
                                        <input
                                            type="number"
                                            name="id_jenis"
                                            value={tambahForm.id_jenis}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Lantai</label>
                                        <input
                                            type="number"
                                            name="lantai"
                                            value={tambahForm.lantai}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Kapasitas Orang</label>
                                        <input
                                            type="number"
                                            name="kapasitas_orang"
                                            value={tambahForm.kapasitas_orang}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Status Buka</label>
                                        <select
                                            name="status_buka"
                                            value={tambahForm.status_buka}
                                            onChange={handleTambahChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        >
                                            <option value="true">Dibuka</option>
                                            <option value="false">Ditutup</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowTambahModal(false)}
                                        className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingTambah}
                                        className="px-4 py-2 text-sm rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
                                    >
                                        {submittingTambah ? "Menyimpan..." : "Simpan"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Atur Penyewa */}
                {showAssignModal && selectedUnit && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                    <Users className="w-4 h-4 text-emerald-500" />
                                    Atur Penyewa Kamar
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowAssignModal(false);
                                        setSelectedUnit(null);
                                    }}
                                    className="text-gray-500 hover:text-gray-700 text-sm"
                                >
                                    Tutup
                                </button>
                            </div>

                            <div className="mb-4 p-3 rounded-lg bg-gray-50 text-sm text-gray-700">
                                <p className="font-medium">{selectedUnit.nama_unit}</p>
                                <p className="text-xs text-gray-500">
                                    Lantai {selectedUnit.lantai || "-"} • {selectedUnit.nama_properti}
                                </p>
                            </div>

                            <form onSubmit={handleSubmitAssign} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Pilih Penyewa</label>
                                    <select
                                        name="id_pengguna_penyewa"
                                        value={assignForm.id_pengguna_penyewa}
                                        onChange={handleAssignChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="">-- Pilih Penyewa --</option>
                                        {penyewaList.map((p) => (
                                            <option key={p.id_pengguna} value={p.id_pengguna}>
                                                {p.nama_pengguna} ({p.email})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Tanggal Mulai Sewa *</label>
                                        <input
                                            type="date"
                                            name="tanggal_mulai_sewa"
                                            value={assignForm.tanggal_mulai_sewa}
                                            onChange={handleAssignChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Tanggal Selesai Sewa *</label>
                                        <input
                                            type="date"
                                            name="tanggal_akhir_sewa"
                                            value={assignForm.tanggal_akhir_sewa}
                                            onChange={handleAssignChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Deposit</label>
                                    <input
                                        type="text"
                                        name="deposit"
                                        value={formatCurrency(assignForm.deposit)}
                                        onChange={(e) => {
                                            const parsed = parseCurrency(e.target.value);
                                            setAssignForm((prev) => ({ ...prev, deposit: parsed }));
                                        }}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                        placeholder="Masukkan jumlah deposit (opsional)"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Deposit akan digunakan untuk pembayaran denda jika diperlukan
                                    </p>
                                </div>

                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAssignModal(false);
                                            setSelectedUnit(null);
                                        }}
                                        className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingAssign}
                                        className="px-4 py-2 text-sm rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
                                    >
                                        {submittingAssign ? "Menyimpan..." : "Simpan"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}