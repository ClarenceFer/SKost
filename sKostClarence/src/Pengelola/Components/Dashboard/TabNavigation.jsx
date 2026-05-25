import React from 'react';
import { Home, MapPin, BedDouble, Users, User as UserIcon, Calendar, Package, MessageSquare, DollarSign, CircleAlert, Inbox } from 'lucide-react';

const tabs = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'informasi-kos', label: 'Informasi Kos', icon: MapPin },
  { id: 'kamar', label: 'Daftar Kamar', icon: BedDouble },
  { id: 'penyewa', label: 'Penyewa', icon: Users },
  { id: 'pekerja', label: 'Pekerja', icon: UserIcon },
  { id: 'jadwal-pekerja', label: 'Jadwal Pekerja', icon: Calendar },
  { id: 'stok', label: 'Stok Barang', icon: Package },
  { id: 'pengaduan', label: 'Laporan Pengaduan', icon: MessageSquare },
  { id: 'tagihan', label: 'Tagihan', icon: DollarSign },
  { id: 'pelanggaran', label: 'Pelanggaran', icon: CircleAlert },
  { id: 'laporan-paket', label: 'Laporan Paket', icon: Inbox },
];

export const TabNavigation = ({ activeTab, onTabChange }) => {
  return (
    <div className="mb-6 border-b border-gray-200">
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0" style={{
        scrollbarWidth: 'thin',
        scrollbarColor: '#cbd5e1 #f1f5f9'
      }}>
        <style>{`
          .tabs-scroll::-webkit-scrollbar {
            height: 8px;
          }
          .tabs-scroll::-webkit-scrollbar-track {
            background: #f1f5f9;
            border-radius: 4px;
          }
          .tabs-scroll::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
          }
          .tabs-scroll::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
          }
        `}</style>
        <div className="flex gap-2 sm:gap-4 min-w-max sm:min-w-0 tabs-scroll">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
                activeTab === tab.id
                  ? 'border-gray-900 text-gray-900 font-medium'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <tab.icon size={16} className="sm:w-[18px] sm:h-[18px]" />
              <span className="text-sm sm:text-base">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
