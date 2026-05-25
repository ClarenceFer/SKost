import React from 'react';
import { Home, CheckCircle, MapPin } from 'lucide-react';

export const KosSelection = ({ userData, myKosList, onSelectKos }) => {
  const uniqueKosList = myKosList.filter((kos, index, self) =>
    index === self.findIndex((k) => k.id_pendaftaran === kos.id_pendaftaran)
  );
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <button
            onClick={() => window.location.href = '/user'}
            className="mb-6 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Home size={18} />
            Dashboard Penyewa
          </button>
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">
            {userData?.nama_pengguna || 'Selamat Datang'}
          </h1>
          <p className="text-sm text-gray-500">
            Pilih kos yang ingin Anda kelola
          </p>
        </div>

       {uniqueKosList.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Home size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada kos yang terdaftar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {uniqueKosList.map((kos) => (
              <button
                key={kos.id_pendaftaran}
                onClick={() => onSelectKos(kos)}
                className="text-left p-5 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
                    <Home size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-medium text-gray-900">
                        {kos.nama_kos}
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                        <CheckCircle size={12} />
                        Aktif
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 flex items-start gap-1.5">
                      <MapPin size={14} className="flex-shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{kos.alamat_lengkap}</span>
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

