import { useState, useEffect } from "react";
import { supabase } from "../../supabaseConfig";
import { Bed, CreditCard, FileText, Settings, ArrowRight, Search, Bell, User, Package, CircleAlert, Home, CheckCircle, Briefcase } from "lucide-react";

export default function UserDashboard() {
  const [ownerStatus, setOwnerStatus] = useState(null);
  const [tenagaStatus, setTenagaStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  useEffect(() => {
    checkAllStatus();
  }, []);

  const checkAllStatus = async () => {
    try {
      // Get Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        console.log('No active session');
        setLoading(false);
        return;
      }

      // Get user data from Supabase
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        console.log('Failed to get user:', userError);
        setLoading(false);
        return;
      }

      // Get user data from backend database
      try {
        const userResponse = await fetch(`${API_URL}/otp/auth/me?supabase_user_id=${user.id}`);
        
        if (userResponse.ok) {
          const dbUser = await userResponse.json();
          
          // Set user data dari database backend (lebih akurat)
          setUserData({
            id_pengguna: dbUser.id_pengguna,
            supabase_user_id: dbUser.supabase_user_id,
            email: dbUser.email,
            nama_pengguna: dbUser.nama_pengguna,
            nomor_telepon: dbUser.nomor_telepon,
            role: dbUser.role,
            foto_profile: dbUser.foto_profile
          });
        } else {
          // Fallback ke data Supabase jika backend gagal
          setUserData({
            supabase_user_id: user.id,
            email: user.email,
            nama_pengguna: user.user_metadata?.nama_pengguna || user.email?.split('@')[0],
            nomor_telepon: user.user_metadata?.nomor_telepon || '',
            role: 'penyewa'
          });
        }
      } catch (err) {
        console.log('Failed to get user from backend:', err);
        // Fallback ke data Supabase
        setUserData({
          supabase_user_id: user.id,
          email: user.email,
          nama_pengguna: user.user_metadata?.nama_pengguna || user.email?.split('@')[0],
          nomor_telepon: user.user_metadata?.nomor_telepon || '',
          role: 'penyewa'
        });
      }

      // Check status sebagai pengelola/pekerja
      try {
        const tenagaResponse = await fetch(`${API_URL}/otp/tenaga-kos/my-status?supabase_user_id=${user.id}`);

        if (tenagaResponse.ok) {
          const tenagaData = await tenagaResponse.json();
          setTenagaStatus(tenagaData);
        }
      } catch (err) {
        console.log('No tenaga status found:', err);
      }

      // Check if user has approved owner registration
      try {
        const ownerResponse = await fetch(`${API_URL}/otp/pendaftaran-kos/my-status?supabase_user_id=${user.id}`);

        if (ownerResponse.ok) {
          const ownerData = await ownerResponse.json();
          
          if (ownerData.length > 0) {
            setOwnerStatus({
              isApproved: true,
              data: ownerData[0] // Ambil pendaftaran pertama yang approved
            });
          }
        }
      } catch (err) {
        console.log('No owner status found:', err);
      }
    } catch (err) {
      console.error('Error checking status:', err);
    } finally {
      setLoading(false);
    }
  };

  const fiturData = [
    {
      icon: <Bed size={24} />,
      title: "Kamar Anda",
      link: "/user/kamar",
      desc: "Informasi lengkap tentang kamar Anda"
    },
    {
      icon: <CreditCard size={24} />,
      title: "Tagihan",
      link: "/user/tagihan",
      desc: "Kelola pembayaran dan tagihan bulanan"
    },
    {
      icon: <FileText size={24} />,
      title: "Laporan & Pengaduan",
      link: "/user/pengaduan",
      desc: "Laporkan masalah atau keluhan Anda"
    },
    {
      icon: <Package size={24} />,
      title: "Paket",
      link: "/user/paket",
      desc: "Daftar paket yang telah diterima"
    },
    {
      icon: <CircleAlert size={24} />,
      title: "Pelanggaran",
      link: "/user/pelanggaran",
      desc: "Riwayat pelanggaran dan sanksi"
    },
  ];

  const [search, setSearch] = useState("");

  const fitur = fiturData.filter((f) =>
    f.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Title Section */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">
            {loading ? 'Loading...' : (userData?.nama_pengguna || 'Selamat Datang')}
          </h1>
          <p className="text-sm text-gray-500">
            {userData?.email || 'Kelola kebutuhan kos Anda'}
          </p>
        </div>

        {/* Banner Akses Pengelola/Pekerja */}
        {!loading && tenagaStatus.length > 0 && (
          <div className="mb-6 space-y-3">
            {tenagaStatus.map((tenaga, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 bg-gray-50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle size={16} className="text-gray-600" />
                      <h3 className="text-sm font-medium text-gray-900">
                        Akses {tenaga.peran === 'pengelola' ? 'Pengelola' : 'Pekerja'}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-600 mb-1">
                      {tenaga.nama_kos}
                    </p>
                    <p className="text-xs text-gray-500">
                      {tenaga.alamat_lengkap}
                    </p>
                  </div>
                  <button
                    onClick={() => window.location.href = `${tenaga.peran}/${tenaga.id_pendaftaran}`}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                  >
                    Buka
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Owner Access Banner */}
        {!loading && ownerStatus?.isApproved && (
          <div className="mb-6">
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle size={16} className="text-gray-600" />
                    <h3 className="text-sm font-medium text-gray-900">
                      Akses Pemilik Kos
                    </h3>
                  </div>
                  <p className="text-xs text-gray-600 mb-1">
                    {ownerStatus.data.nama_kos}
                  </p>
                  <p className="text-xs text-gray-500">
                    Pendaftaran telah disetujui
                  </p>
                </div>
                <button
                  onClick={() => window.location.href = '/pemilik'}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                >
                  Buka
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Cari fitur..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-400 transition-colors"
            />
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fitur.map((item, i) => (
            <button
              key={i}
              onClick={() => (window.location.href = item.link)}
              className="text-left p-5 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-medium text-gray-900 mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {item.desc}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}