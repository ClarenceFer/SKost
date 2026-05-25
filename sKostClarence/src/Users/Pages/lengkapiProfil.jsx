import React, { useState } from "react";

const LengkapiProfil = () => {
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const handleSave = async () => {
    setLoading(true);
    setMsg("");

    const token = localStorage.getItem("token");

    const res = await fetch("https://clarenceapi.smartkos.com/api/auth/lengkapi-profil", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nama, no_hp: noHp }),
    });

    const data = await res.json();
    setMsg(data.message);

    setTimeout(() => {
      window.location.href = "/user";
    }, 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-3 sm:p-4">
      <div className="bg-white w-full max-w-md shadow-lg rounded-xl p-4 sm:p-6 md:p-8">
        <h2 className="text-xl sm:text-2xl font-bold mb-2 text-gray-800">Lengkapi Profil</h2>
        <p className="text-gray-500 text-xs sm:text-sm mb-4 sm:mb-6">Isi data diri sebelum masuk dashboard</p>

        {msg && (
          <div className="bg-green-50 border border-green-300 text-green-700 p-3 rounded mb-4 text-sm">
            {msg}
          </div>
        )}

        <input
          type="text"
          placeholder="Nama lengkap"
          className="w-full border px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg mb-3 sm:mb-4 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
        />

        <input
          type="text"
          placeholder="No HP"
          className="w-full border px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg mb-4 sm:mb-6 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={noHp}
          onChange={(e) => setNoHp(e.target.value)}
        />

        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 sm:py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
        >
          {loading ? "Menyimpan..." : "Simpan & Lanjutkan"}
        </button>
      </div>
    </div>
  );
};

export default LengkapiProfil;
