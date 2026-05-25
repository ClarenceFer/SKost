import React from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';

export const DashboardHeader = ({ selectedKos, onBack }) => {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">
            {selectedKos?.nama_kos}
          </h1>
          <p className="text-sm text-gray-500 flex items-center gap-1.5">
            <MapPin size={14} />
            {selectedKos?.alamat_lengkap}
          </p>
        </div>
      </div>
    </div>
  );
};

