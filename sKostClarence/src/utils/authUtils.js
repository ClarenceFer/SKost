// utils/authUtils.js
import { supabase } from '../supabaseConfig';

/**
 * Mendapatkan session Supabase yang aktif
 */
export const getSupabaseSession = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Error getting session:', error);
      return null;
    }
    
    return session;
  } catch (error) {
    console.error('Error in getSupabaseSession:', error);
    return null;
  }
};

/**
 * Mendapatkan user data dari Supabase dan backend
 */
export const getUserData = async () => {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !session) {
      return null;
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return null;
    }

    // Get user data from backend database
    const API_URL = 'https://clarenceapi.smartkos.com/api';
    const userResponse = await fetch(`${API_URL}/otp/auth/me?supabase_user_id=${user.id}`);
    
    if (!userResponse.ok) {
      // Fallback ke data Supabase jika backend gagal
      return {
        supabase_user_id: user.id,
        email: user.email,
        nama_pengguna: user.user_metadata?.nama_pengguna || user.email?.split('@')[0],
        nomor_telepon: user.user_metadata?.nomor_telepon || '',
        role: 'penyewa'
      };
    }

    const dbUser = await userResponse.json();
    return {
      id_pengguna: dbUser.id_pengguna,
      supabase_user_id: dbUser.supabase_user_id,
      email: dbUser.email,
      nama_pengguna: dbUser.nama_pengguna,
      nomor_telepon: dbUser.nomor_telepon,
      role: dbUser.role,
      foto_profile: dbUser.foto_profile
    };
  } catch (error) {
    console.error('Error in getUserData:', error);
    return null;
  }
};

/**
 * Logout dari Supabase
 */
export const logout = async () => {
  try {
    await supabase.auth.signOut();
    window.location.href = '/login';
  } catch (error) {
    console.error('Error logging out:', error);
  }
};

