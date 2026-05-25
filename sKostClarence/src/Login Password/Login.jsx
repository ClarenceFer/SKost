import { useState } from 'react';
import { supabase } from '../supabaseConfig';
import { Loader2, CheckCircle } from 'lucide-react';

const LoginOTP = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('email'); // email, otp, success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Kirim OTP ke email - CEK DATABASE DULU
  const handleSendOTP = async () => {
    setLoading(true);
    setError('');

    try {
      // STEP 1: Cek apakah email terdaftar di database backend
      const checkResponse = await fetch('https://clarenceapi.smartkos.com/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email })
      });

      if (!checkResponse.ok) {
        const errorData = await checkResponse.json();
        throw new Error(errorData.message || 'Email tidak terdaftar di sistem');
      }

      const userData = await checkResponse.json();
      console.log('User ditemukan:', userData);

      // STEP 2: Kalau email terdaftar, baru kirim OTP
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: false, // PENTING: Jangan buat user baru
        }
      });

      if (error) throw error;

      setMessage(`Kode OTP 6 digit telah dikirim ke ${email}`);
      setStep('otp');
    } catch (error) {
      console.error('Send OTP error:', error);
      
      // Error handling yang lebih spesifik
      if (error.message.includes('tidak terdaftar')) {
        setError('Email ini belum terdaftar. Silakan daftar terlebih dahulu.');
      } else {
        setError(error.message || 'Gagal mengirim OTP');
      }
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
        email: email,
        token: otp,
        type: 'email'
      });

      if (error) throw error;

      // VALIDASI: Cek apakah user terdaftar di database backend
      const token = data.session.access_token;
      
      const checkUserResponse = await fetch('https://clarenceapi.smartkos.com/api/otp/auth/check-user', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          supabase_user_id: data.user.id,
          email: data.user.email
        })
      });

      if (!checkUserResponse.ok) {
        // User belum terdaftar di sistem
        throw new Error('Akun belum terdaftar di sistem. Silakan daftar terlebih dahulu.');
      }

      // Ambil data user untuk mendapatkan role
      const userData = await checkUserResponse.json();
      const userRole = userData.user?.role || 'penyewa';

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
      setMessage('Login berhasil!');

      setTimeout(() => {
        window.location.href = redirectPath;
      }, 1500);
    } catch (error) {
      setError(error.message || 'Kode OTP tidak valid');
      
      // Jika user belum terdaftar, logout dari Supabase
      if (error.message.includes('belum terdaftar')) {
        await supabase.auth.signOut();
      }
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
        email: email,
      });

      if (error) throw error;

      setMessage('Kode OTP baru telah dikirim!');
    } catch (error) {
      setError(error.message || 'Gagal mengirim ulang OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailKeyPress = (e) => {
    if (e.key === 'Enter' && email) {
      handleSendOTP();
    }
  };

  const handleOtpKeyPress = (e) => {
    if (e.key === 'Enter' && otp.length === 6) {
      handleVerifyOTP();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg w-full max-w-md p-8 border border-gray-200">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            {step === 'email' && 'Login'}
            {step === 'otp' && 'Verifikasi Kode OTP'}
            {step === 'success' && 'Login Berhasil'}
          </h1>
          <p className="text-gray-600 text-sm">
            {step === 'email' && 'Masukkan email untuk menerima kode OTP'}
            {step === 'otp' && 'Masukkan 6 digit kode yang dikirim ke email'}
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
            <p className="text-sm text-red-800 mb-2">{error}</p>
            {error.includes('belum terdaftar') && (
              <a 
                href="/signup" 
                className="text-sm text-red-700 underline hover:text-red-900"
              >
                Daftar di sini →
              </a>
            )}
          </div>
        )}

        {/* Form Email */}
        {step === 'email' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyPress={handleEmailKeyPress}
                placeholder="nama@email.com"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors"
              />
            </div>

            <button
              onClick={handleSendOTP}
              disabled={loading || !email}
              className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Mengirim OTP...
                </>
              ) : (
                'Kirim Kode OTP'
              )}
            </button>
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
                onKeyPress={handleOtpKeyPress}
                placeholder="123456"
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 transition-colors text-center text-2xl tracking-widest font-mono"
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                Dikirim ke {email}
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
                'Verifikasi OTP'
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
                  setStep('email');
                  setOtp('');
                  setError('');
                  setMessage('');
                }}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Ganti email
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

        {/* Link ke Signup - Tampil di step email */}
        {step === 'email' && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-center text-sm text-gray-600">
              Belum punya akun?{' '}
              <a 
                href="/signup" 
                className="text-gray-900 hover:text-gray-700 underline"
              >
                Daftar di sini
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginOTP;