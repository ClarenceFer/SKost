// Helper functions for currency formatting
export const formatCurrency = (value) => {
  if (!value && value !== 0) return '';
  // Convert to string and remove all non-digit characters first
  // Pastikan tidak ada masalah dengan nilai yang sudah ter-format
  const strValue = String(value);
  console.log('[formatCurrency] input:', value, 'strValue:', strValue, 'type:', typeof value);
  const numericValue = strValue.replace(/[^\d]/g, '');
  console.log('[formatCurrency] numericValue:', numericValue);
  if (!numericValue) return '';
  // Format with dots as thousand separators
  const formatted = numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  console.log('[formatCurrency] formatted:', formatted);
  return formatted;
};

export const parseCurrency = (value) => {
  if (!value && value !== 0) return '';
  // Convert to string and remove all non-digit characters
  // This ensures we always get a clean numeric string
  const strValue = String(value).trim();
  
  // Hapus semua non-digit (termasuk titik ribuan dan titik desimal)
  // Ini akan menghapus semua titik, koma, dll dan hanya menyisakan angka
  const cleaned = strValue.replace(/[^\d]/g, '');
  
  // Return string angka tanpa format
  return cleaned;
};

// Helper to convert formatted currency string to number
export const currencyToNumber = (value) => {
  if (!value && value !== 0) return 0;
  const cleaned = parseCurrency(value);
  return cleaned ? parseInt(cleaned, 10) : 0;
};

