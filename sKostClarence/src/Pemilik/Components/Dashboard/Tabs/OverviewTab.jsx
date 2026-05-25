import React from 'react';
import { Home, Users, User as UserIcon, Building2, Package, BedDouble } from 'lucide-react';

const OverviewTab = ({ kamarList, penyewa, pekerjaKos, pengelolaKos, stokBarang }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Total Kamar</h3>
          <BedDouble className="text-blue-500" size={24} />
        </div>
        <p className="text-3xl font-bold text-gray-800">{kamarList.length}</p>
        <p className="text-sm text-gray-500 mt-2">
          {kamarList.filter(k => k.status_sewa === 'aktif').length} Terisi
        </p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Penyewa Aktif</h3>
          <Users className="text-green-500" size={24} />
        </div>
        <p className="text-3xl font-bold text-gray-800">{penyewa.length}</p>
        <p className="text-sm text-gray-500 mt-2">Total penyewa</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Pekerja</h3>
          <UserIcon className="text-orange-500" size={24} />
        </div>
        <p className="text-3xl font-bold text-gray-800">{pekerjaKos.length}</p>
        <p className="text-sm text-gray-500 mt-2">Total pekerja</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Pengelola</h3>
          <Building2 className="text-indigo-500" size={24} />
        </div>
        <p className="text-3xl font-bold text-gray-800">{pengelolaKos.length}</p>
        <p className="text-sm text-gray-500 mt-2">Total pengelola</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Stok Barang</h3>
          <Package className="text-purple-500" size={24} />
        </div>
        <p className="text-3xl font-bold text-gray-800">{stokBarang.length}</p>
        <p className="text-sm text-gray-500 mt-2">Item tersedia</p>
      </div>
    </div>
  );
};

export default OverviewTab;












