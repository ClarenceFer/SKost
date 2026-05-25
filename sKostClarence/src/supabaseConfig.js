import { createClient } from '@supabase/supabase-js';

// Dapatkan credentials dari: https://app.supabase.com/project/_/settings/api
const supabaseUrl = 'https://fqsguqgrospbiueyfrfs.supabase.co'; // contoh: https://xxxxx.supabase.co
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxc2d1cWdyb3NwYml1ZXlmcmZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyODc1MzIsImV4cCI6MjA3OTg2MzUzMn0.eUluupLFlrPc6ngsJdN0m8v0vN-XG2huDkd-k1Imqp0';
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true, // PENTING: Auto refresh token untuk mobile
    persistSession: true, // Simpan session di localStorage
    detectSessionInUrl: false,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    // Untuk mobile, gunakan localStorage yang lebih reliable
    storageKey: 'sb-auth-token',
    flowType: 'pkce' // PKCE flow lebih aman dan kompatibel dengan mobile
  }
});

export default supabase;