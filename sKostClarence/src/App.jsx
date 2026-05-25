import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Import semua layout dan halaman
import UserLayout from './Users/Layout/MainLayout';
import AdminLayout from './Admin/Layout/MainLayout';
import PekerjaLayout from './Pekerja/Layout/MainLayout';
import PengelolaLayout from './Pengelola/Layout/MainLayout';
import PemilikLayout from './Pemilik/Layout/MainLayout';

import UserDashboard from './Users/Pages/Dashboard';
import TagihanPage from './Users/Pages/TagihanPage';
import PaketPage from './Users/Pages/PaketPage';
import KamarPage from './Users/Pages/KamarPage';
import InformasiKosPage from './Users/Pages/InformasiKosPage';
import PengaduanPage from './Users/Pages/PengaduanPage';
import PelanggaranPage from './Users/Pages/PelanggaranPage';
import PendaftaranPage from './Users/Pages/PendaftaranPage';
import DaftarKosPageUser from './Users/Pages/DaftarKosPage';
// import HistoryPage from './Users/Pages/HistoryPage';

import AdminDashboard from './Admin/Pages/Dashboard';
import PersetujuanPage from './Admin/Pages/Kepemilikan';
import DetailKosPage from './Admin/Pages/DetailKosPage';
import EditProfileAdmin from './Admin/Pages/EditProfile';

import PemilikDashboard from './Pemilik/Pages/Dashboard'
import LaporanInventarisasiKamar from './Pemilik/Pages/LaporanInventarisasiKamar';
import LaporanKeuanganPage from './Pemilik/Pages/LaporanKeuanganPage';
import DaftarKosPage from './Pemilik/Pages/DaftarKos';
import MeteranAirPagePemilik from './Pemilik/Pages/MeteranAirPage';
import MeteranListrikPagePemilik from './Pemilik/Pages/MeteranListrikPage';
import EditProfile from './Pemilik/Pages/EditProfile';
import BukuTamu from './Pemilik/Pages/SurveyBukuTamu';

import PengelolaDashboard from './Pengelola/Pages/Dashboard'
import LaporanKeuanganPagePengelola from './Pengelola/Pages/LaporanKeuanganPage';
import MeteranAirPagePengelola from './Pengelola/Pages/MeteranAirPage';
import MeteranListrikPagePengelola from './Pengelola/Pages/MeteranListrikPage';
import EditProfilePengelola from './Pengelola/Pages/EditProfile';
import BukuTamuPengelola from './Pengelola/Pages/SurveyBukuTamu'

import PekerjaDashboard from './Pekerja/Pages/Dashboard'
import EditProfilePekerja from './Pekerja/Pages/EditProfile';

import EditProfileUser from './Users/Pages/EditProfile';

import MainPage from './MainPage/MainPage';
import Login from './Login Password/Login';
import SignUp from './Login Password/SignUp';





function App() {
  return (
    <Router>
      <Routes>
        {/* Rute untuk Halaman Login */}
        <Route path="/" element={<MainPage />} />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Rute untuk User */}
        <Route path="/user" element={<UserLayout />}>
          <Route index element={<UserDashboard />} />
          <Route path="edit-profile" element={<EditProfileUser />} />
          <Route path="kamar" element={<KamarPage />} />
          <Route path="informasi-kos" element={<InformasiKosPage />} />
          <Route path="tagihan" element={<TagihanPage />} />
          <Route path="paket" element={<PaketPage />} />
          <Route path="pengaduan" element={<PengaduanPage />} />
          <Route path="pelanggaran" element={<PelanggaranPage />} />
          <Route path="pendaftaranKos" element={<PendaftaranPage />} />
          <Route path="daftar-kos" element={<DaftarKosPageUser />} />
          {/* <Route path="history" element={<HistoryPage />} /> */}
        </Route>

        // App.jsx
        {/* Rute untuk Admin */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="edit-profile" element={<EditProfileAdmin />} />
          <Route path="persetujuan" element={<PersetujuanPage />} />
          <Route path="pendaftaran-kos/:id" element={<DetailKosPage />} />
          {/* Rute admin lainnya di sini */}
        </Route>

        {/* Rute untuk Pekerja */}
        <Route path="/pekerja" element={<PekerjaLayout />}>
          <Route index element={<PekerjaDashboard />} />
          <Route path="edit-profile" element={<EditProfilePekerja />} />
          <Route path=":id_pendaftaran" element={<PekerjaDashboard />} />
        </Route>


        {/* Rute untuk Pengelola */}
        <Route path="/pengelola" element={<PengelolaLayout />}>
          <Route index element={<PengelolaDashboard />} />
          <Route path="edit-profile" element={<EditProfilePengelola />} />
          <Route path=":id_pendaftaran" element={<PengelolaDashboard />} />
          <Route path="keuangan" element={<LaporanKeuanganPagePengelola />} />
          <Route path="meteran-air" element={<MeteranAirPagePengelola />} />
          <Route path="meteran-listrik" element={<MeteranListrikPagePengelola />} />
          <Route path='layanan-survey' element={<BukuTamuPengelola />} />

          {/* Rute pekerja di sini */}
        </Route>

        {/* Rute untuk Pemilik */}
        <Route path="/pemilik" element={<PemilikLayout />}>
          <Route index element={<PemilikDashboard />} />
          <Route path="edit-profile" element={<EditProfile />} />
          <Route path="inventarisasi-kamar" element={<LaporanInventarisasiKamar />} />
          <Route path="keuangan" element={<LaporanKeuanganPage />} />
          <Route path="daftarKamar" element={<DaftarKosPage />} />
          <Route path="meteran-air" element={<MeteranAirPagePemilik />} />
          <Route path="meteran-listrik" element={<MeteranListrikPagePemilik />} />
          <Route path='layanan-survey' element={<BukuTamu />} />
          {/* Rute pekerja di sini */}
        </Route>
      </Routes>
    </Router >
  );
}

export default App;
