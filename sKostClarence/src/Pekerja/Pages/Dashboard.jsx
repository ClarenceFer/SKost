import React, { useState, useEffect } from 'react';
import { Eye, Home, FileText, DollarSign, AlertTriangle, Users, Plus, X, Trash2, ArrowLeft, User as UserIcon, MapPin, Building2, CheckCircle, BedDouble, Package, Edit, Save, ArrowRight, Calendar, ClipboardCheck, Clock, ChevronRight } from 'lucide-react';
import { supabase } from '../../supabaseConfig';
import { getSupabaseSession, getUserData } from '../../utils/authUtils';

const DashboardHome = () => {
  const [selectedKost, setSelectedKost] = useState(null);
  const [activeTab, setActiveTab] = useState('jadwal');
  const [selectedTask, setSelectedTask] = useState(null);
  const [submitForm, setSubmitForm] = useState({
    keterangan: '',
    foto: null,
    fotoPreview: null
  });
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState({}); 
  
  const [paketForm, setPaketForm] = useState({
    id_unit_sewa: '',
    jenisPaket: 'laundry',
    deskripsi: '',
    foto: null,
    fotoPreview: null
  });
  
  const [penyewaList, setPenyewaList] = useState([]);

  const [assignedKosts, setAssignedKosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState(null);

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (selectedKost) {
      fetchPenyewaByKos(selectedKost.id_pendaftaran);
    }
  }, [selectedKost]);

  const fetchUserData = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('No active session');
        setLoading(false);
        setError('Session tidak ditemukan. Silakan login kembali.');
        window.location.href = '/login';
        return;
      }


      const user = await getUserData();
      
      if (!user || !user.id_pengguna) {
        console.error('Failed to get user data');
        setLoading(false);
        setError('Gagal memuat data pengguna. Pastikan Anda sudah login.');
        window.location.href = '/login';
        return;
      }

      setUserData(user);
      await fetchMyKosList(session.user.id);
      await fetchJadwalPekerja(session.user.id);
    } catch (err) {
      console.error('Error fetching user data:', err);
      setLoading(false);
      setError('Gagal memuat data. Pastikan backend sudah berjalan.');
    }
  };

  const fetchMyKosList = async (supabaseUserId) => {
    try {
      console.log('Fetching kos list for pekerja with supabase_user_id:', supabaseUserId);
      const response = await fetch(`${API_URL}/otp/tenaga-kos/my-status?supabase_user_id=${supabaseUserId}`);

      console.log('Response status:', response.status);
      
      if (response.ok) {
        const tenagaKosList = await response.json();
        console.log('Tenaga kos list received:', tenagaKosList);
        
        if (!Array.isArray(tenagaKosList)) {
          console.error('Response is not an array:', tenagaKosList);
          setError('Format data tidak valid dari server.');
          setLoading(false);
          return;
        }
        
        const kosMap = new Map();
        tenagaKosList.forEach((item) => {

          if (!kosMap.has(item.id_pendaftaran)) {
            kosMap.set(item.id_pendaftaran, {
              id: item.id_pendaftaran,
              id_pendaftaran: item.id_pendaftaran,
              name: item.nama_kos,
              address: item.alamat_lengkap || `${item.kota || ''}, ${item.provinsi || ''}`,
              rooms: 0, 
              occupancy: 0, 
              image: item.foto_kos || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400' 
            });
          }
        });
        
        const myKosList = Array.from(kosMap.values());
        console.log('Mapped kos list (deduplicated):', myKosList);

      setAssignedKosts(myKosList);
      setLoading(false);
      

      if (myKosList.length > 0) {
        fetchPenyewaByKos(myKosList[0].id_pendaftaran);
      }
    } else {
        console.error('Error fetching tenaga kos status:', response.status);
        if (response.status === 401 || response.status === 403) {
          setError('Akses ditolak. Pastikan Anda sudah login dan memiliki akses sebagai pekerja.');
        } else {
          setError('Gagal memuat daftar kos. Pastikan backend sudah berjalan.');
        }
        setLoading(false);
      }
    } catch (err) {
      console.error('Error fetching kos list:', err);
      setError('Gagal memuat daftar kos. Pastikan backend sudah berjalan.');
      setLoading(false);
    }
  };

  const fetchJadwalPekerja = async (supabaseUserId) => {
    try {
      const response = await fetch(`${API_URL}/otp/jadwal-pekerja/my-jadwal?supabase_user_id=${supabaseUserId}`);
      if (response.ok) {
        const jadwalData = await response.json();
        const mappedTasks = (Array.isArray(jadwalData) ? jadwalData : []).map(j => ({
          id: j.id_jadwal,
          id_jadwal: j.id_jadwal,
          title: j.judul_pekerjaan,
          schedule: `${j.hari_jadwal}${j.waktu_jadwal ? ' - ' + j.waktu_jadwal : ''}`,
          deadline: j.tanggal_deadline,
          completed: j.status === 'selesai',
          type: j.jenis_pekerjaan,
          deskripsi: j.deskripsi,
          nama_kos: j.nama_kos,
          submissions: []
        }));
        setTasks(mappedTasks);
        

        for (const task of mappedTasks) {
          await fetchLogPekerjaan(task.id_jadwal, supabaseUserId);
        }
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Error fetching jadwal pekerja:', err);
      setTasks([]);
    }
  };

  const fetchLogPekerjaan = async (idJadwal, supabaseUserId) => {
    try {
      const response = await fetch(`${API_URL}/otp/log-pekerjaan/jadwal/${idJadwal}?supabase_user_id=${supabaseUserId}`);
      if (response.ok) {
        const logData = await response.json();
        setLogs(prev => ({
          ...prev,
          [idJadwal]: Array.isArray(logData) ? logData : []
        }));
        

        setTasks(prev => prev.map(task => {
          if (task.id_jadwal === idJadwal) {
            return {
              ...task,
              submissions: Array.isArray(logData) ? logData.map(log => ({
                date: new Date(log.created_at).toLocaleString('id-ID'),
                keterangan: log.keterangan,
                foto: log.foto_url
              })) : []
            };
          }
          return task;
        }));
      }
    } catch (err) {
      console.error('Error fetching log pekerjaan:', err);
    }
  };

  const fetchPenyewaByKos = async (idPendaftaran) => {
    try {
      const response = await fetch(`${API_URL}/unit-sewa/kos/${idPendaftaran}`);
      if (response.ok) {
        const unitSewaData = await response.json();

        const penyewaWithUnit = (Array.isArray(unitSewaData) ? unitSewaData : [])
          .filter(unit => unit.id_pengguna && unit.status_sewa !== 'belum_disewa')
          .map(unit => ({
            id_unit_sewa: unit.id_unit_sewa,
            nama_penyewa: unit.nama_penyewa || 'Penyewa',
            nama_unit: unit.nama_unit || unit.nomor_kamar || '-',
            lantai: unit.lantai || ''
          }));
        setPenyewaList(penyewaWithUnit);
      } else {
        setPenyewaList([]);
      }
    } catch (err) {
      console.error('Error fetching penyewa:', err);
      setPenyewaList([]);
    }
  };

  const handleTaskComplete = (task) => {
    setSelectedTask(task);
    setSubmitForm({
      keterangan: '',
      foto: null,
      fotoPreview: null
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSubmitForm({
        ...submitForm,
        foto: file,
        fotoPreview: URL.createObjectURL(file)
      });
    }
  };

  const handleSubmitTask = async (e) => {
    e.preventDefault();
    
    if (!submitForm.keterangan) {
      alert('Keterangan wajib diisi');
      return;
    }

    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session) {
        alert('Session tidak ditemukan. Silakan login kembali.');
        return;
      }

      const supabaseUserId = session.data.session.user.id;
      

      let fotoBase64 = null;
      if (submitForm.foto) {
        const convertToBase64 = (file) => {
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
          });
        };
        fotoBase64 = await convertToBase64(submitForm.foto);
      }

      const payload = {
        id_jadwal: selectedTask.id_jadwal || selectedTask.id,
        keterangan: submitForm.keterangan,
        foto_url: fotoBase64
      };

      const response = await fetch(`${API_URL}/otp/log-pekerjaan?supabase_user_id=${supabaseUserId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal submit pekerjaan');
      }


      setTasks(tasks.map(task => 
        (task.id === selectedTask.id || task.id_jadwal === selectedTask.id_jadwal)
          ? { 
              ...task, 
              completed: true,
              status: 'selesai',
              submissions: [...task.submissions, {
                date: new Date().toLocaleString('id-ID'),
                keterangan: submitForm.keterangan,
                foto: fotoBase64
              }]
          } 
          : task
      ));

      alert('Pekerjaan berhasil diselesaikan!');
      setSelectedTask(null);
      setSubmitForm({
        keterangan: '',
        foto: null,
        fotoPreview: null
      });
    } catch (error) {
      console.error('Error submitting task:', error);
      alert(error.message || 'Gagal submit pekerjaan');
    }
  };

  const handlePaketFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPaketForm({
        ...paketForm,
        foto: file,
        fotoPreview: URL.createObjectURL(file)
      });
    }
  };


  const compressImage = (file, maxWidth = 1200, maxSizeKB = 500) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          

          let quality = 0.8;
          let base64 = canvas.toDataURL('image/jpeg', quality);
          const maxSizeBytes = maxSizeKB * 1024;
          const maxBase64Length = Math.floor(maxSizeBytes * 1.33);
          
          let attempts = 0;
          const maxAttempts = 10;
          
          while (base64.length > maxBase64Length && attempts < maxAttempts) {
            attempts++;
            
            if (quality > 0.3) {
              quality = Math.max(0.3, quality - 0.1);
              base64 = canvas.toDataURL('image/jpeg', quality);
            } else {
              const newWidth = Math.max(600, width * 0.8);
              const newHeight = (height * newWidth) / width;
              
              canvas.width = newWidth;
              canvas.height = newHeight;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, newWidth, newHeight);
              
              width = newWidth;
              height = newHeight;
              quality = 0.6;
              base64 = canvas.toDataURL('image/jpeg', quality);
            }
          }
          
          if (base64.length > maxBase64Length) {
            const finalWidth = 800;
            const finalHeight = (img.height * finalWidth) / img.width;
            canvas.width = finalWidth;
            canvas.height = finalHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
            base64 = canvas.toDataURL('image/jpeg', 0.5);
          }
          
          console.log(`Image compressed: ${Math.round(base64.length / 1024)}KB base64`);
          resolve(base64);
        };
        
        img.onerror = () => reject(new Error('Gagal memuat gambar'));
        img.src = e.target.result;
      };
      
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(file);
    });
  };

  const handlePaketSubmit = async (e) => {
    e.preventDefault();
    
    if (!paketForm.id_unit_sewa) {
      alert('Silakan pilih penyewa terlebih dahulu');
      return;
    }
    
    if (!paketForm.foto) {
      alert('Gambar paket wajib diupload');
      return;
    }

    try {
      const session = await getSupabaseSession();
      if (!session) {
        alert('Session tidak ditemukan. Silakan login kembali.');
        return;
      }


      const fotoBase64 = await compressImage(paketForm.foto, 1200, 500);

      const response = await fetch(`${API_URL}/otp/paket?supabase_user_id=${session.user.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id_unit_sewa: paketForm.id_unit_sewa,
          jenis_paket: paketForm.jenisPaket,
          deskripsi: paketForm.deskripsi,
          foto_paket: fotoBase64
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Gagal menambahkan paket');
      }

      const selectedPenyewa = penyewaList.find(p => p.id_unit_sewa === parseInt(paketForm.id_unit_sewa));
      alert(`Paket ${paketForm.jenisPaket} untuk ${selectedPenyewa?.nama_penyewa || 'penyewa'} di ${selectedPenyewa?.nama_unit || 'kamar'} berhasil ditambahkan!`);
      

      setPaketForm({
        id_unit_sewa: '',
        jenisPaket: 'laundry',
        deskripsi: '',
        foto: null,
        fotoPreview: null
      });

      if (selectedKost) {
        await fetchPenyewaByKos(selectedKost.id_pendaftaran);
      }
    } catch (error) {
      console.error('Error submitting paket:', error);
      alert(error.message || 'Gagal menambahkan paket');
    }
  };

  if (selectedKost) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => {
                setSelectedKost(null);
                setSelectedTask(null);
              }}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
            >
              <ArrowLeft size={20} />
              Kembali ke Dashboard
            </button>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-lg overflow-hidden">
                  <img src={selectedKost.image} alt={selectedKost.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h1 className="text-3xl font-semibold text-gray-900">{selectedKost.name}</h1>
                  <p className="text-gray-600 flex items-center gap-2 mt-1">
                    <MapPin size={16} />
                    {selectedKost.address}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Submit Tugas */}
          {selectedTask && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg border border-gray-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
                  <h2 className="text-2xl font-semibold text-gray-900">Submit Pekerjaan</h2>
                  <button
                    onClick={() => setSelectedTask(null)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="p-6">
                  {/* Info Tugas */}
                  <div className="bg-gray-50 rounded-lg p-5 mb-6 border border-gray-200">
                    <h3 className="font-semibold text-lg text-gray-900 mb-2">{selectedTask.title}</h3>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600 flex items-center gap-2">
                        <Calendar size={16} />
                        Jadwal: {selectedTask.schedule}
                      </p>
                      <p className="text-sm text-gray-600 flex items-center gap-2">
                        <Clock size={16} />
                        Deadline: {selectedTask.deadline}
                      </p>
                    </div>
                  </div>

                  {/* Form Submit */}
                  <form onSubmit={handleSubmitTask} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Foto Bukti <span className="text-red-500">*</span>
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                          id="foto-upload"
                          required
                        />
                        <label htmlFor="foto-upload" className="cursor-pointer">
                          {submitForm.fotoPreview ? (
                            <div>
                              <img
                                src={submitForm.fotoPreview}
                                alt="Preview"
                                className="max-h-64 mx-auto rounded-lg mb-3"
                              />
                              <p className="text-sm text-gray-600 font-medium">Klik untuk ganti foto</p>
                            </div>
                          ) : (
                            <div>
                              <Package size={48} className="mx-auto text-gray-400 mb-3" />
                              <p className="text-gray-600 font-semibold mb-1">Klik untuk upload foto</p>
                              <p className="text-sm text-gray-500">PNG, JPG, atau JPEG (Max 5MB)</p>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Keterangan Pekerjaan <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={submitForm.keterangan}
                        onChange={(e) => setSubmitForm({...submitForm, keterangan: e.target.value})}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none transition-colors"
                        placeholder="Jelaskan detail pekerjaan yang sudah diselesaikan..."
                        rows="5"
                        required
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedTask(null)}
                        className="flex-1 px-4 py-3 bg-white text-gray-900 font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                      >
                        <CheckCircle size={20} />
                        Submit Pekerjaan
                      </button>
                    </div>
                  </form>

                  {/* Riwayat Submission (jika ada) */}
                  {selectedTask.submissions.length > 0 && (
                    <div className="mt-8 pt-6 border-t border-gray-200">
                      <h3 className="font-semibold text-gray-900 mb-4">Riwayat Penyelesaian</h3>
                      <div className="space-y-4">
                        {selectedTask.submissions.map((sub, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                            <p className="text-sm text-gray-500 mb-2">{sub.date}</p>
                            <p className="text-gray-700 mb-3">{sub.keterangan}</p>
                            {sub.foto && (
                              <img src={sub.foto} alt="Bukti" className="rounded-lg max-h-48" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('jadwal')}
                className={`flex-1 py-4 px-6 font-medium transition-colors ${
                  activeTab === 'jadwal'
                    ? 'bg-gray-900 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Calendar className="inline mr-2" size={20} />
                Jadwal Pekerjaan
              </button>
              <button
                onClick={() => setActiveTab('paket')}
                className={`flex-1 py-4 px-6 font-medium transition-colors ${
                  activeTab === 'paket'
                    ? 'bg-gray-900 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Package className="inline mr-2" size={20} />
                Input Paket Penyewa
              </button>
            </div>

            <div className="p-6">
              {/* Tab Jadwal Pekerjaan */}
              {activeTab === 'jadwal' && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-6">Jadwal Pekerjaan Anda</h2>
                  {tasks.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
                      <p>Belum ada jadwal pekerjaan yang di-assign untuk Anda</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {tasks.map(task => (
                      <div
                        key={task.id}
                        className={`p-5 rounded-lg border transition-colors ${
                          task.completed
                            ? 'bg-gray-50 border-gray-200'
                            : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-start gap-3 mb-3">
                              <div className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                task.completed
                                  ? 'bg-gray-900 border-gray-900'
                                  : 'border-gray-300'
                              }`}>
                                {task.completed && <CheckCircle size={16} className="text-white" />}
                              </div>
                              <div className="flex-1">
                                <h3 className={`font-semibold text-lg ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                                  {task.title}
                                </h3>
                              </div>
                            </div>
                            <div className="ml-9 space-y-2">
                              <div className="flex items-center gap-4 flex-wrap">
                                <span className="flex items-center gap-1 text-sm text-gray-600">
                                  <Calendar size={16} />
                                  {task.schedule}
                                </span>
                                {task.deadline && (
                                  <span className="flex items-center gap-1 text-sm text-gray-600">
                                    <Clock size={16} />
                                    Deadline: {new Date(task.deadline).toLocaleDateString('id-ID')}
                                  </span>
                                )}
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  task.type === 'cleaning'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-orange-100 text-orange-700'
                                }`}>
                                  {task.type === 'cleaning' ? 'Kebersihan' : 'Maintenance'}
                                </span>
                              </div>
                              {!task.completed && (
                                <button
                                  onClick={() => handleTaskComplete(task)}
                                  className="mt-3 px-6 py-2 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                  <CheckCircle size={18} />
                                  Submit Pekerjaan
                                </button>
                              )}
                              {task.completed && task.submissions.length > 0 && (
                                <div className="mt-3 bg-white rounded-lg p-3 border border-gray-200">
                                  <p className="text-sm text-gray-500 mb-1">Terakhir diselesaikan:</p>
                                  <p className="text-sm text-gray-700">{task.submissions[task.submissions.length - 1].date}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      ))}
                    </div>
                  )}
                  
                  {tasks.length > 0 && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">Progress Pekerjaan</p>
                          <p className="text-sm text-gray-600">
                            {tasks.filter(t => t.completed).length} dari {tasks.length} tugas selesai
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-3xl font-semibold text-gray-900">
                            {Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab Input Paket */}
              {activeTab === 'paket' && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-6">Input Paket untuk Penyewa</h2>
                  <form onSubmit={handlePaketSubmit} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Pilih Penyewa <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={paketForm.id_unit_sewa}
                        onChange={(e) => {
                          setPaketForm({...paketForm, id_unit_sewa: e.target.value});
                        }}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none transition-colors"
                        required
                      >
                        <option value="">-- Pilih Penyewa --</option>
                        {penyewaList.map((penyewa) => (
                          <option key={penyewa.id_unit_sewa} value={penyewa.id_unit_sewa}>
                            {penyewa.nama_penyewa} - {penyewa.nama_unit} {penyewa.lantai ? `(Lt. ${penyewa.lantai})` : ''}
                          </option>
                        ))}
                      </select>
                      {penyewaList.length === 0 && (
                        <p className="text-sm text-gray-500 mt-1">
                          Belum ada penyewa terdaftar di kos ini. Pilih kos yang memiliki penyewa terlebih dahulu.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Jenis Paket
                      </label>
                      <select
                        value={paketForm.jenisPaket}
                        onChange={(e) => setPaketForm({...paketForm, jenisPaket: e.target.value})}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none transition-colors"
                        required
                      >
                        <option value="laundry">Laundry</option>
                        <option value="cleaning">Cleaning Kamar</option>
                        <option value="makanan">Paket Makanan</option>
                        <option value="lainnya">Lainnya</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Gambar Paket <span className="text-red-500">*</span>
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePaketFileChange}
                          className="hidden"
                          id="paket-foto-upload"
                          required
                        />
                        <label htmlFor="paket-foto-upload" className="cursor-pointer">
                          {paketForm.fotoPreview ? (
                            <div>
                              <img
                                src={paketForm.fotoPreview}
                                alt="Preview"
                                className="max-h-64 mx-auto rounded-lg mb-3"
                              />
                              <p className="text-sm text-gray-600 font-medium">Klik untuk ganti gambar</p>
                            </div>
                          ) : (
                            <div>
                              <Package size={48} className="mx-auto text-gray-400 mb-3" />
                              <p className="text-gray-600 font-semibold mb-1">Klik untuk upload gambar paket</p>
                              <p className="text-sm text-gray-500">PNG, JPG, atau JPEG (Max 5MB)</p>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Deskripsi / Catatan
                      </label>
                      <textarea
                        value={paketForm.deskripsi}
                        onChange={(e) => setPaketForm({...paketForm, deskripsi: e.target.value})}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none transition-colors"
                        placeholder="Tambahkan catatan atau detail paket..."
                        rows="4"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full px-6 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                    >
                      <Save size={20} />
                      Simpan Paket
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="bg-white rounded-lg border border-gray-200 p-8 max-w-md text-center">
          <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Terjadi Kesalahan</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-semibold text-gray-900 mb-2">Dashboard Pekerja</h1>
            <p className="text-gray-600">Kelola kost yang Anda tangani</p>
          </div>
          <button
            onClick={() => window.location.href = '/user'}
            className="px-6 py-3 bg-white text-gray-900 font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Home size={20} />
            Dashboard Penyewa
            <ArrowRight size={20} />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Kost</p>
                <p className="text-4xl font-semibold text-gray-900">{assignedKosts.length}</p>
              </div>
              <Building2 size={48} className="text-gray-400" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Tugas Aktif</p>
                <p className="text-4xl font-semibold text-gray-900">{tasks.filter(t => !t.completed).length}</p>
              </div>
              <ClipboardCheck size={48} className="text-gray-400" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Tugas Selesai</p>
                <p className="text-4xl font-semibold text-gray-900">{tasks.filter(t => t.completed).length}</p>
              </div>
              <CheckCircle size={48} className="text-gray-400" />
            </div>
          </div>
        </div>

        {/* Kost Cards */}
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Kost yang Anda Kelola</h2>
          {assignedKosts.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Building2 size={64} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Belum Ada Kost yang Di-assign</h3>
              <p className="text-gray-600 mb-4">
                Anda belum di-assign ke kost manapun. Silakan hubungi pemilik kost untuk mendapatkan akses.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignedKosts.map(kost => (
                <div
                  key={kost.id || kost.id_pendaftaran}
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-gray-300 transition-colors cursor-pointer"
                  onClick={() => setSelectedKost(kost)}
                >
                  <div className="h-48 overflow-hidden">
                    <img
                      src={kost.image}
                      alt={kost.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {kost.name}
                    </h3>
                    <p className="text-gray-600 text-sm flex items-center gap-2 mb-4">
                      <MapPin size={16} />
                      {kost.address}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div className="flex items-center gap-2">
                        <BedDouble size={18} className="text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {kost.rooms > 0 ? (
                            <>
                              <span className="font-semibold text-gray-900">{kost.occupancy}</span>/{kost.rooms} Kamar
                            </>
                          ) : (
                            <span className="text-gray-500">Kost terdaftar</span>
                          )}
                        </span>
                      </div>
                      <ChevronRight className="text-gray-400" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;