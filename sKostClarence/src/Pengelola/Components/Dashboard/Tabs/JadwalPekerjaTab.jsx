import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Plus, Edit, Trash2, Clock, ChevronDown, ChevronUp, RefreshCw, X } from 'lucide-react';
import { getSupabaseSession } from '../../../../utils/authUtils';

const JadwalPekerjaTab = ({ 
  jadwalPekerja, 
  pekerjaKos,
  onAddJadwal, 
  onEditJadwal, 
  onDeleteJadwal,
  API_URL 
}) => {
  const [expandedRows, setExpandedRows] = useState({});
  const [logPekerjaan, setLogPekerjaan] = useState({});

  const fetchLogs = useCallback(async () => {
    const session = await getSupabaseSession();
    if (!session) return;

    const logs = {};
    for (const jadwal of jadwalPekerja) {
      if (jadwal.id_jadwal) {
        try {
          const response = await fetch(`${API_URL}/otp/log-pekerjaan/jadwal/${jadwal.id_jadwal}?supabase_user_id=${session.user.id}`);
          if (response.ok) {
            const logData = await response.json();
            logs[jadwal.id_jadwal] = Array.isArray(logData) ? logData : [];
          }
        } catch (err) {
          console.error(`Error fetching log for jadwal ${jadwal.id_jadwal}:`, err);
          logs[jadwal.id_jadwal] = [];
        }
      }
    }
    setLogPekerjaan(logs);
  }, [jadwalPekerja, API_URL]);

  useEffect(() => {
    if (jadwalPekerja.length > 0) {
      fetchLogs();
    }
  }, [jadwalPekerja, fetchLogs]);

  const toggleRow = (idJadwal) => {
    setExpandedRows(prev => ({
      ...prev,
      [idJadwal]: !prev[idJadwal]
    }));
  };
  const handleDelete = async (idJadwal) => {
    if (!idJadwal) {
      console.error('Error: id_jadwal is undefined');
      alert('Gagal menghapus jadwal: ID tidak ditemukan');
      return;
    }
    if (!window.confirm('Hapus jadwal ini?')) return;
    try {
      const session = await getSupabaseSession();
      if (!session) return;
      await onDeleteJadwal(idJadwal, session.user.id);
    } catch (error) {
      console.error('Error:', error);
      alert('Gagal menghapus jadwal');
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">Jadwal Pekerja</h3>
          <p className="text-sm text-gray-500">Kelola jadwal pekerjaan untuk pekerja</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchLogs}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
            title="Refresh log pekerjaan"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <button
            onClick={onAddJadwal}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
          >
            <Plus size={18} />
            Buat Jadwal
          </button>
        </div>
      </div>
      <div className="p-6">
        {jadwalPekerja.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
            <p>Belum ada jadwal pekerja</p>
            <button
              onClick={onAddJadwal}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              Buat jadwal pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Pekerja</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Judul Pekerjaan</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Jenis</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Jadwal</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Deadline</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Status</th>
                  <th className="text-left py-3 px-4 text-gray-600 font-medium">Log Pekerjaan</th>
                  <th className="text-center py-3 px-4 text-gray-600 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {jadwalPekerja.map(item => {
                  const logs = logPekerjaan[item.id_jadwal] || [];
                  const isExpanded = expandedRows[item.id_jadwal];
                  return (
                    <React.Fragment key={item.id_jadwal || item.id}>
                      <tr 
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => toggleRow(item.id_jadwal)}
                      >
                    <td className="py-3 px-4">
                      <span className="text-gray-700">{item.nama_pekerja || '-'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-gray-800">{item.judul_pekerjaan}</p>
                        {item.deskripsi && (
                          <p className="text-xs text-gray-500 mt-1">{item.deskripsi}</p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${item.jenis_pekerjaan === 'cleaning'
                        ? 'bg-blue-100 text-blue-700'
                        : item.jenis_pekerjaan === 'maintenance'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-100 text-gray-700'
                        }`}>
                        {item.jenis_pekerjaan === 'cleaning' ? 'Kebersihan' :
                          item.jenis_pekerjaan === 'maintenance' ? 'Maintenance' : 'Lainnya'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-700">
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar size={14} />
                        {item.hari_jadwal}
                      </div>
                      {item.waktu_jadwal && (
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                          <Clock size={12} />
                          {item.waktu_jadwal}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-700">
                      {item.tanggal_deadline ? new Date(item.tanggal_deadline).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${item.status === 'aktif'
                        ? 'bg-green-100 text-green-700'
                        : item.status === 'selesai'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                        }`}>
                        {item.status === 'aktif' ? 'Aktif' :
                          item.status === 'selesai' ? 'Selesai' : 'Dibatalkan'}
                      </span>
                    </td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      {logs.length > 0 ? (
                        <div className="flex items-center gap-2 text-sm text-blue-600">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          <span>{logs.length} submission{logs.length > 1 ? 's' : ''}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">Belum ada submission</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditJadwal(item);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit jadwal"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id_jadwal || item.id);
                          }}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Hapus jadwal"
                          disabled={!item.id_jadwal && !item.id}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr>
                      <td colSpan="8" className="px-4 py-4 bg-gray-50">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold text-gray-800 text-lg">Detail & History Pekerjaan</h4>
                            <button
                              onClick={() => toggleRow(item.id_jadwal)}
                              className="text-gray-500 hover:text-gray-700"
                            >
                              <X size={20} />
                            </button>
                          </div>
                          
                          {/* Informasi Jadwal */}
                          <div className="bg-white p-4 rounded-lg border border-gray-200 mb-4">
                            <h5 className="font-semibold text-gray-700 mb-3">Informasi Jadwal</h5>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Pekerja:</span>
                                <span className="ml-2 text-gray-800 font-medium">{item.nama_pekerja || '-'}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Jenis Pekerjaan:</span>
                                <span className="ml-2 text-gray-800 font-medium">
                                  {item.jenis_pekerjaan === 'cleaning' ? 'Kebersihan' : 
                                   item.jenis_pekerjaan === 'maintenance' ? 'Maintenance' : 'Lainnya'}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Hari:</span>
                                <span className="ml-2 text-gray-800 font-medium">{item.hari_jadwal}</span>
                              </div>
                              {item.waktu_jadwal && (
                                <div>
                                  <span className="text-gray-500">Waktu:</span>
                                  <span className="ml-2 text-gray-800 font-medium">{item.waktu_jadwal}</span>
                                </div>
                              )}
                              {item.tanggal_deadline && (
                                <div>
                                  <span className="text-gray-500">Deadline:</span>
                                  <span className="ml-2 text-gray-800 font-medium">
                                    {new Date(item.tanggal_deadline).toLocaleDateString('id-ID', {
                                      day: '2-digit',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </span>
                                </div>
                              )}
                              <div>
                                <span className="text-gray-500">Status:</span>
                                <span className={`ml-2 px-2 py-1 rounded text-xs font-semibold ${
                                  item.status === 'aktif' ? 'bg-green-100 text-green-700' :
                                  item.status === 'selesai' ? 'bg-blue-100 text-blue-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {item.status === 'aktif' ? 'Aktif' : 
                                   item.status === 'selesai' ? 'Selesai' : 'Dibatalkan'}
                                </span>
                              </div>
                            </div>
                            {item.deskripsi && (
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                <span className="text-gray-500 text-sm">Deskripsi:</span>
                                <p className="text-gray-700 mt-1">{item.deskripsi}</p>
                              </div>
                            )}
                          </div>

                          {/* History Log Pekerjaan */}
                          {logs.length > 0 ? (
                            <div>
                              <h5 className="font-semibold text-gray-700 mb-3">History Pekerjaan ({logs.length})</h5>
                              <div className="space-y-3">
                                {logs.map((log, idx) => (
                                  <div key={log.id_log || idx} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                    <div className="flex justify-between items-start mb-3">
                                      <div>
                                        <span className="text-xs text-gray-500">Tanggal Submit:</span>
                                        <p className="text-sm font-medium text-gray-800 mt-1">
                                          {new Date(log.created_at).toLocaleString('id-ID', {
                                            day: '2-digit',
                                            month: 'long',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                          })}
                                        </p>
                                      </div>
                                      {log.nama_pekerja && (
                                        <div className="text-right">
                                          <span className="text-xs text-gray-500">Oleh:</span>
                                          <p className="text-sm font-medium text-gray-800 mt-1">{log.nama_pekerja}</p>
                                        </div>
                                      )}
                                    </div>
                                    <div className="mb-3">
                                      <span className="text-xs text-gray-500">Keterangan:</span>
                                      <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{log.keterangan}</p>
                                    </div>
                                    {log.foto_url && (
                                      <div className="mt-3 pt-3 border-t border-gray-200">
                                        <span className="text-xs text-gray-500 mb-2 block">Bukti Pekerjaan:</span>
                                        <img 
                                          src={log.foto_url} 
                                          alt="Bukti pekerjaan" 
                                          className="max-w-md rounded-lg border border-gray-300 cursor-pointer hover:opacity-90 transition-opacity shadow-sm"
                                          onClick={() => window.open(log.foto_url, '_blank')}
                                        />
                                        <p className="text-xs text-gray-400 mt-1">Klik gambar untuk melihat ukuran penuh</p>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="bg-white p-6 rounded-lg border border-gray-200 text-center">
                              <p className="text-gray-500">Belum ada history pekerjaan</p>
                              <p className="text-xs text-gray-400 mt-1">Pekerja belum melakukan submit pekerjaan</p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default JadwalPekerjaTab;

