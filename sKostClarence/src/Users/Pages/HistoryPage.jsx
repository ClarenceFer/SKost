import React from 'react';
import { FileText, Calendar, Clock } from 'lucide-react';

const HistoryPage = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-3 sm:p-4 md:p-6">
        <div className="mb-4 sm:mb-6 md:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2 flex items-center gap-2 sm:gap-3">
            <FileText className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-blue-500" />
            Riwayat Transaksi
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Lihat riwayat transaksi dan aktivitas Anda
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 sm:p-8 md:p-10 text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-2">
            Belum Ada Riwayat
          </h3>
          <p className="text-sm sm:text-base text-gray-600">
            Riwayat transaksi dan aktivitas Anda akan muncul di sini
          </p>
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;