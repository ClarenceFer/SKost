import { useState } from 'react';
import { supabase } from '../supabaseConfig';
import { Loader2, CheckCircle } from 'lucide-react';

const SignupOTP = () => {
  const [step, setStep] = useState('form'); // form, otp, success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    namaPengguna: '',
    email: '',
    nomorTelepon: ''
  });
  const [otp, setOtp] = useState('');

  // Handle input change
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Kirim OTP untuk signup
  const handleSignup = async () => {
    setLoading(true);
    setError('');

    try {
      // Validasi form
      if (!formData.namaPengguna || !formData.email) {
        throw new Error('Nama pengguna dan email wajib diisi');
      }

      // Langsung kirim OTP untuk signup (akan membuat user baru jika belum ada)
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: formData.email,
        options: {
          shouldCreateUser: true, // Buat user baru jika belum ada
          data: {
            nama_pengguna: formData.namaPengguna,
            nomor_telepon: formData.nomorTelepon
          }
        }
      });

      if (otpError) throw otpError;

      setMessage(`Kode OTP telah dikirim ke ${formData.email}`);
      setStep('otp');

    } catch (error) {
      console.error('Signup error:', error);
      setError(error.message || 'Gagal mendaftar');
    } finally {
      setLoading(false);
    }
  };

  // Verifikasi OTP
  const handleVerifyOTP = async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: formData.email,
        token: otp,
        type: 'email'
      });

      if (error) throw error;

      if (data.user) {
        const backendResponse = await fetch('https://clarenceapi.smartkos.com/api/otp/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            supabase_user_id: data.user.id, // ID dari Supabase
            nama_pengguna: formData.namaPengguna,
            email: formData.email,
            nomor_telepon: formData.nomorTelepon || ''
          })
        });

        const backendData = await backendResponse.json();

        if (!backendResponse.ok) {
          // Jika gagal simpan ke backend, rollback Supabase auth
          await supabase.auth.signOut();
          throw new Error(backendData.message || 'Gagal menyimpan data ke sistem');
        }

        console.log('User berhasil disimpan ke database:', backendData);

        // Ambil role dari response backend atau default ke 'penyewa'
        const userRole = backendData.user?.role || backendData.role || 'penyewa';

        // Tentukan redirect path berdasarkan role
        const getRedirectPath = (role) => {
          switch (role?.toLowerCase()) {
            case 'admin':
              return '/admin';
            case 'pemilik':
              return '/pemilik';
            case 'pengelola':
              return '/pengelola';
            case 'pekerja':
              return '/pekerja';
            case 'penyewa':
            default:
              return '/user';
          }
        };

        const redirectPath = getRedirectPath(userRole);

        setStep('success');
        setMessage('Pendaftaran berhasil!');

        setTimeout(() => {
          window.location.href = redirectPath;
        }, 1500);
      } else {
        // Fallback jika tidak ada data user
        setStep('success');
        setMessage('Pendaftaran berhasil!');

        setTimeout(() => {
          window.location.href = '/user';
        }, 1500);
      }

    } catch (error) {
      console.error('Verify OTP error:', error);
      setError(error.message || 'Kode OTP tidak valid');
    } finally {
      setLoading(false);
    }
  };

  // Kirim ulang OTP
  const handleResendOTP = async () => {
    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: formData.email
      });

      if (error) throw error;

      setMessage('Kode OTP baru telah dikirim!');
    } catch (error) {
      setError(error.message || 'Gagal mengirim ulang OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      if (step === 'form' && formData.namaPengguna && formData.email) {
        handleSignup();
      } else if (step === 'otp' && otp.length === 6) {
        handleVerifyOTP();
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg w-full max-w-md p-8 border border-gray-200">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            {step === 'form' && 'Daftar'}
            {step === 'otp' && 'Verifikasi Email'}
            {step === 'success' && 'Pendaftaran Berhasil'}
          </h2>
          <p className="text-gray-600 text-sm">
            {step === 'form' && 'Daftar tanpa password, login dengan OTP'}
            {step === 'otp' && 'Masukkan kode OTP yang dikirim ke email'}
            {step === 'success' && 'Mengalihkan ke dashboard...'}
          </p>
        </div>

        {/* Alert Messages */}
        {message && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800">{message}</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Form Pendaftaran */}
        {step === 'form' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nama Pengguna *
              </label>
              <input
                type="text"
                name="namaPengguna"
                value={formData.namaPengguna}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                placeholder="Masukkan nama pengguna"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                placeholder="nama@email.com"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nomor Telepon (Opsional)
              </label>
              <input
                type="tel"
                name="nomorTelepon"
                value={formData.nomorTelepon}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                placeholder="08123456789"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors"
              />
            </div>

            <button
              onClick={handleSignup}
              disabled={loading || !formData.namaPengguna || !formData.email}
              className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Mengirim OTP...
                </>
              ) : (
                'Daftar & Kirim OTP'
              )}
            </button>

            <p className="text-center text-sm text-gray-600 mt-4">
              Sudah punya akun?{' '}
              <a href="/login" className="text-gray-900 hover:text-gray-700 underline">
                Login di sini
              </a>
            </p>
          </div>
        )}

        {/* Form OTP */}
        {step === 'otp' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kode OTP
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyPress={handleKeyPress}
                placeholder="123456"
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors text-center text-2xl tracking-widest font-mono"
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                Dikirim ke {formData.email}
              </p>
            </div>

            <button
              onClick={handleVerifyOTP}
              disabled={loading || otp.length !== 6}
              className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                'Verifikasi & Daftar'
              )}
            </button>

            <div className="text-center">
              <button
                onClick={handleResendOTP}
                disabled={loading}
                className="text-sm text-gray-600 hover:text-gray-900 underline disabled:opacity-50"
              >
                Kirim ulang kode
              </button>
              <span className="mx-2 text-gray-400">•</span>
              <button
                onClick={() => {
                  setStep('form');
                  setOtp('');
                  setError('');
                  setMessage('');
                }}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Ubah data
              </button>
            </div>
          </div>
        )}

        {/* Success State */}
        {step === 'success' && (
          <div className="text-center py-8">
            <div className="mb-4">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
            </div>
            <Loader2 className="w-6 h-6 animate-spin text-gray-600 mx-auto" />
          </div>
        )}
      </div>
    </div>
  );
};

export default SignupOTP;