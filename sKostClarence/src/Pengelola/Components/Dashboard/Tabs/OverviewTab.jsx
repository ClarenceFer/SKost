import React from 'react';
import { Users, User as UserIcon, Building2, Package, BedDouble } from 'lucide-react';

const OverviewTab = ({ kamarList, penyewa, pekerjaKos, pengelolaKos, stokBarang }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="p-5 bg-white border border-gray-200 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
            <BedDouble size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 mb-1">Total Kamar</h3>
            <p className="text-2xl font-semibold text-gray-900">{kamarList.length}</p>
            <p className="text-sm text-gray-500 mt-1">
              {kamarList.filter(k => k.status_sewa === 'aktif').length} Terisi
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 bg-white border border-gray-200 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
            <Users size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 mb-1">Penyewa Aktif</h3>
            <p className="text-2xl font-semibold text-gray-900">{penyewa.length}</p>
            <p className="text-sm text-gray-500 mt-1">Total penyewa</p>
          </div>
        </div>
      </div>

      <div className="p-5 bg-white border border-gray-200 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
            <UserIcon size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 mb-1">Pekerja</h3>
            <p className="text-2xl font-semibold text-gray-900">{pekerjaKos.length}</p>
            <p className="text-sm text-gray-500 mt-1">Total pekerja</p>
          </div>
        </div>
      </div>

      <div className="p-5 bg-white border border-gray-200 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
            <Building2 size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 mb-1">Pengelola</h3>
            <p className="text-2xl font-semibold text-gray-900">{pengelolaKos.length}</p>
            <p className="text-sm text-gray-500 mt-1">Total pengelola</p>
          </div>
        </div>
      </div>

      <div className="p-5 bg-white border border-gray-200 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-gray-600">
            <Package size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 mb-1">Stok Barang</h3>
            <p className="text-2xl font-semibold text-gray-900">{stokBarang.length}</p>
            <p className="text-sm text-gray-500 mt-1">Item tersedia</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;

