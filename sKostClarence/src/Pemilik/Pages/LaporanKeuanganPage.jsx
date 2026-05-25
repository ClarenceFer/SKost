import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseConfig';
import { DollarSign, TrendingUp, TrendingDown, FileText, Calendar, Filter, Plus, X, Edit, Trash2 } from 'lucide-react';
import { Table, DatePicker, Card, Statistic, Button, Space, Select, message, Modal, Input, Form } from 'antd';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

const LaporanKeuanganPage = () => {
  const [loading, setLoading] = useState(true);
  const [selectedKos, setSelectedKos] = useState(null);
  const [myKosList, setMyKosList] = useState([]);
  const [pendapatan, setPendapatan] = useState([]);
  const [pengeluaran, setPengeluaran] = useState([]);
  const [pengeluaranManualList, setPengeluaranManualList] = useState([]);
  const [showModalPengeluaran, setShowModalPengeluaran] = useState(false);
  const [editingPengeluaran, setEditingPengeluaran] = useState(null);
  const [formPengeluaran] = Form.useForm();
  const getStartOfMonth = () => {
    const now = new Date();
    return dayjs(new Date(now.getFullYear(), now.getMonth(), 1));
  };
  
  const getEndOfMonth = () => {
    const now = new Date();
    return dayjs(new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59));
  };

  const [dateRange, setDateRange] = useState([getStartOfMonth(), getEndOfMonth()]);
  const [filterType, setFilterType] = useState('all'); // all, pendapatan, pengeluaran

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  useEffect(() => {
    fetchMyKos();
  }, []);

  useEffect(() => {
    if (selectedKos) {
      fetchFinancialData();
    }
  }, [selectedKos, dateRange]);

  const fetchMyKos = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(
        `${API_URL}/otp/pendaftaran-kos/my-status?supabase_user_id=${session.user.id}`
      );
      if (response.ok) {
        const data = await response.json();
        setMyKosList(data);
        if (data.length > 0 && !selectedKos) {
          setSelectedKos(data[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching kos:', error);
    }
  };

  const fetchFinancialData = async () => {
    if (!selectedKos) return;

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const startDate = dateRange[0].format('YYYY-MM-DD');
      const endDate = dateRange[1].format('YYYY-MM-DD');

      // Fetch tagihan (pendapatan dari tagihan yang sudah dibayar)
      const tagihanResponse = await fetch(
        `${API_URL}/otp/tagihan/kos/${selectedKos.id_pendaftaran}?supabase_user_id=${session.user.id}`
      );
      
      let pendapatanData = [];
      if (tagihanResponse.ok) {
        const tagihanData = await tagihanResponse.json();
        pendapatanData = tagihanData
          .filter(t => t.status_tagihan === 'sudah_dibayar')
          .map(t => ({
            id: t.id_tagihan,
            jenis: 'Pendapatan',
            kategori: t.jenis_tagihan || 'Tagihan',
            deskripsi: `Tagihan ${t.jenis_tagihan || 'Sewa'} - ${t.nomor_kamar || 'Kamar'}`,
            jumlah: parseFloat(t.total_tagihan || 0),
            tanggal: t.tanggal_terbit || t.created_at,
            status: 'Pendapatan'
          }))
          .filter(item => {
            const itemDate = dayjs(item.tanggal).format('YYYY-MM-DD');
            return itemDate >= startDate && itemDate <= endDate;
          });
      }

      let pengeluaranData = [];

      // Fetch transaksi stok (pengeluaran dari restok barang)
      const transaksiResponse = await fetch(
        `${API_URL}/otp/transaksi-stok/kos/${selectedKos.id_pendaftaran}?supabase_user_id=${session.user.id}`
      );

      if (transaksiResponse.ok) {
        const transaksiData = await transaksiResponse.json();
        if (Array.isArray(transaksiData) && transaksiData.length > 0) {
          const transaksiPengeluaran = transaksiData
            .filter(t => t.jenis_transaksi === 'masuk' && parseFloat(t.harga_total || 0) > 0)
            .map(t => ({
              id: `transaksi_${t.id_transaksi}`,
              jenis: 'Pengeluaran',
              kategori: 'Restok Barang',
              deskripsi: `${t.nama_barang || 'Restok Barang'} (${t.jumlah || 0} unit)`,
              jumlah: parseFloat(t.harga_total || 0),
              tanggal: t.created_at || t.tanggal_transaksi,
              status: 'Pengeluaran'
            }))
            .filter(item => {
              if (!item.tanggal) return false;
              const itemDate = dayjs(item.tanggal).format('YYYY-MM-DD');
              return itemDate >= startDate && itemDate <= endDate;
            });
          pengeluaranData = [...pengeluaranData, ...transaksiPengeluaran];
        }
      }

      // Fallback: jika tidak ada transaksi_stok, ambil dari stok_barang
      if (pengeluaranData.length === 0) {
        const stokResponse = await fetch(
          `${API_URL}/otp/stok-barang/kos/${selectedKos.id_pendaftaran}?supabase_user_id=${session.user.id}`
        );
        if (stokResponse.ok) {
          const stokData = await stokResponse.json();
          if (Array.isArray(stokData) && stokData.length > 0) {
            const stokPengeluaran = stokData
              .filter(s => {
                const harga = parseFloat(s.harga_satuan || 0);
                const jumlah = parseFloat(s.jumlah_stok || 0);
                return harga > 0 && jumlah > 0;
              })
              .map(s => {
                const hargaSatuan = parseFloat(s.harga_satuan || 0);
                const jumlahStok = parseFloat(s.jumlah_stok || 0);
                return {
                  id: `stok_${s.id_stok || s.id}`,
                  jenis: 'Pengeluaran',
                  kategori: 'Restok Barang',
                  deskripsi: `${s.nama_barang || 'Barang'} (${jumlahStok} ${s.satuan || 'unit'})`,
                  jumlah: hargaSatuan * jumlahStok,
                  tanggal: s.created_at || s.updated_at || new Date().toISOString(),
                  status: 'Pengeluaran'
                };
              })
              .filter(item => {
                if (!item.tanggal) return false;
                const itemDate = dayjs(item.tanggal).format('YYYY-MM-DD');
                return itemDate >= startDate && itemDate <= endDate;
              });
            pengeluaranData = [...pengeluaranData, ...stokPengeluaran];
          }
        }
      }

      // Fetch pengeluaran manual
      const pengeluaranManualResponse = await fetch(
        `${API_URL}/otp/pengeluaran-manual/kos/${selectedKos.id_pendaftaran}?supabase_user_id=${session.user.id}`
      );

      if (pengeluaranManualResponse.ok) {
        const pengeluaranManualData = await pengeluaranManualResponse.json();
        setPengeluaranManualList(Array.isArray(pengeluaranManualData) ? pengeluaranManualData : []);
        if (Array.isArray(pengeluaranManualData) && pengeluaranManualData.length > 0) {
          const manualPengeluaran = pengeluaranManualData
            .map(p => ({
              id: `manual_${p.id_pengeluaran}`,
              jenis: 'Pengeluaran',
              kategori: p.kategori || 'Lainnya',
              deskripsi: p.deskripsi || p.kategori,
              jumlah: parseFloat(p.jumlah || 0),
              tanggal: p.tanggal || p.created_at,
              status: 'Pengeluaran',
              id_pengeluaran: p.id_pengeluaran // untuk edit/delete
            }))
            .filter(item => {
              if (!item.tanggal) return false;
              const itemDate = dayjs(item.tanggal).format('YYYY-MM-DD');
              return itemDate >= startDate && itemDate <= endDate;
            });
          pengeluaranData = [...pengeluaranData, ...manualPengeluaran];
        }
      }

      setPendapatan(pendapatanData);
      setPengeluaran(pengeluaranData);
    } catch (error) {
      console.error('Error fetching financial data:', error);
      message.error('Gagal memuat data keuangan');
    } finally {
      setLoading(false);
    }
  };

  // Calculate totals
  const totalPendapatan = pendapatan.reduce((sum, item) => sum + item.jumlah, 0);
  const totalPengeluaran = pengeluaran.reduce((sum, item) => sum + item.jumlah, 0);
  const keuntunganKotor = totalPendapatan;
  const keuntunganBersih = totalPendapatan - totalPengeluaran;

  // Combine all transactions for table
  const allTransactions = [
    ...pendapatan.map(p => ({ ...p, type: 'pendapatan' })),
    ...pengeluaran.map(p => ({ ...p, type: 'pengeluaran' }))
  ].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

  // Filter transactions based on filterType
  const filteredTransactions = filterType === 'all' 
    ? allTransactions 
    : allTransactions.filter(t => t.type === filterType);

  const columns = [
    {
      title: 'Tanggal',
      dataIndex: 'tanggal',
      key: 'tanggal',
      render: (date) => dayjs(date).format('DD/MM/YYYY'),
      sorter: (a, b) => new Date(a.tanggal) - new Date(b.tanggal),
    },
    {
      title: 'Jenis',
      dataIndex: 'jenis',
      key: 'jenis',
      render: (text) => (
        <span style={{ 
          color: text === 'Pendapatan' ? '#52c41a' : '#ff4d4f',
          fontWeight: 'bold' 
        }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Kategori',
      dataIndex: 'kategori',
      key: 'kategori',
    },
    {
      title: 'Deskripsi',
      dataIndex: 'deskripsi',
      key: 'deskripsi',
    },
    {
      title: 'Jumlah',
      dataIndex: 'jumlah',
      key: 'jumlah',
      render: (amount, record) => (
        <span style={{ 
          color: record.jenis === 'Pendapatan' ? '#52c41a' : '#ff4d4f',
          fontWeight: 'bold' 
        }}>
          {record.jenis === 'Pendapatan' ? '+' : '-'} Rp {amount.toLocaleString('id-ID')}
        </span>
      ),
      sorter: (a, b) => a.jumlah - b.jumlah,
    },
  ];


  if (myKosList.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Anda belum memiliki kos terdaftar.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">
              Laporan Keuangan
            </h1>
            <p className="text-gray-600 text-sm">
              Kelola laporan keuangan kos Anda
            </p>
          </div>
        </div>

        {/* Filters - Mobile Stacked, Desktop Horizontal */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6">
          <Select
            value={selectedKos?.id_pendaftaran}
            onChange={(value) => {
              const kos = myKosList.find(k => k.id_pendaftaran === value);
              setSelectedKos(kos);
            }}
            className="w-full sm:w-48"
            placeholder="Pilih Kos"
          >
            {myKosList.map(kos => (
              <Option key={kos.id_pendaftaran} value={kos.id_pendaftaran}>
                {kos.nama_kos}
              </Option>
            ))}
          </Select>
          <RangePicker
            value={dateRange}
            onChange={(dates) => {
              if (dates) {
                setDateRange([dates[0], dates[1]]);
              }
            }}
            format="DD/MM/YYYY"
            className="w-full sm:w-auto"
          />
          <Select
            value={filterType}
            onChange={setFilterType}
            className="w-full sm:w-40"
          >
            <Option value="all">Semua</Option>
            <Option value="pendapatan">Pendapatan</Option>
            <Option value="pengeluaran">Pengeluaran</Option>
          </Select>
          <Button 
            type="primary" 
            icon={<Plus />} 
            onClick={() => {
              if (!selectedKos) {
                message.warning('Silakan pilih kos terlebih dahulu');
                return;
              }
              setEditingPengeluaran(null);
              formPengeluaran.resetFields();
              setShowModalPengeluaran(true);
            }}
            disabled={!selectedKos}
            className="w-full sm:w-auto"
          >
            <span className="hidden sm:inline">Tambah Pengeluaran</span>
            <span className="sm:hidden">Tambah</span>
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <Statistic
            title="Pendapatan"
            value={totalPendapatan}
            prefix={<DollarSign />}
            precision={0}
            valueStyle={{ color: '#52c41a' }}
            formatter={(value) => `Rp ${value.toLocaleString('id-ID')}`}
          />
        </Card>
        <Card>
          <Statistic
            title="Pengeluaran"
            value={totalPengeluaran}
            prefix={<TrendingDown />}
            precision={0}
            valueStyle={{ color: '#ff4d4f' }}
            formatter={(value) => `Rp ${value.toLocaleString('id-ID')}`}
          />
        </Card>
        <Card>
          <Statistic
            title="Keuntungan Kotor"
            value={keuntunganKotor}
            prefix={<TrendingUp />}
            precision={0}
            valueStyle={{ color: '#1890ff' }}
            formatter={(value) => `Rp ${value.toLocaleString('id-ID')}`}
          />
        </Card>
        <Card>
          <Statistic
            title="Keuntungan Bersih"
            value={keuntunganBersih}
            prefix={<FileText />}
            precision={0}
            valueStyle={{ color: keuntunganBersih >= 0 ? '#52c41a' : '#ff4d4f' }}
            formatter={(value) => `Rp ${value.toLocaleString('id-ID')}`}
          />
        </Card>
      </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Detail Transaksi</h2>
          </div>
          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <Table
            columns={[
              ...columns,
              {
                title: 'Aksi',
                key: 'action',
                width: 120,
                render: (_, record) => {
                  if (record.id_pengeluaran) {
                    return (
                      <Space>
                        <Button
                          type="link"
                          icon={<Edit />}
                          size="small"
                          onClick={() => {
                            const pengeluaranItem = pengeluaranManualList.find(p => p.id_pengeluaran === record.id_pengeluaran);
                            if (pengeluaranItem) {
                              setEditingPengeluaran(pengeluaranItem);
                              formPengeluaran.setFieldsValue({
                                kategori: pengeluaranItem.kategori,
                                deskripsi: pengeluaranItem.deskripsi,
                                jumlah: pengeluaranItem.jumlah,
                                tanggal: dayjs(pengeluaranItem.tanggal)
                              });
                              setShowModalPengeluaran(true);
                            }
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="link"
                          danger
                          icon={<Trash2 />}
                          size="small"
                          onClick={async () => {
                            if (confirm('Apakah Anda yakin ingin menghapus pengeluaran ini?')) {
                              try {
                                const { data: { session } } = await supabase.auth.getSession();
                                if (!session) return;
                              
                              const response = await fetch(
                                `${API_URL}/otp/pengeluaran-manual/${record.id_pengeluaran}?supabase_user_id=${session.user.id}`,
                                { method: 'DELETE' }
                              );
                              
                              if (response.ok) {
                                message.success('Pengeluaran berhasil dihapus');
                                fetchFinancialData();
                              } else {
                                message.error('Gagal menghapus pengeluaran');
                              }
                            } catch (error) {
                              console.error('Error deleting pengeluaran:', error);
                              message.error('Gagal menghapus pengeluaran');
                            }
                          }
                        }}
                      >
                        Hapus
                      </Button>
                    </Space>
                  );
                }
                return null;
              }
            }
          ]}
          dataSource={filteredTransactions}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10 }}
              scroll={{ x: 'max-content' }}
            />
          </div>
          
          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3 p-4">
          {filteredTransactions.map((transaction, index) => (
            <div key={transaction.id || index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      transaction.jenis === 'Pendapatan' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {transaction.jenis}
                    </span>
                    <span className="text-xs text-gray-500">
                      {dayjs(transaction.tanggal).format('DD/MM/YYYY')}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-900 mb-1">{transaction.kategori}</p>
                  <p className="text-xs text-gray-600">{transaction.deskripsi}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${
                    transaction.jenis === 'Pendapatan' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {transaction.jenis === 'Pendapatan' ? '+' : '-'} Rp {transaction.jumlah.toLocaleString('id-ID')}
                  </p>
                  {transaction.id_pengeluaran && (
                    <div className="flex gap-1 mt-2">
                      <Button
                        type="link"
                        icon={<Edit />}
                        size="small"
                        onClick={() => {
                          const pengeluaranItem = pengeluaranManualList.find(p => p.id_pengeluaran === transaction.id_pengeluaran);
                          if (pengeluaranItem) {
                            setEditingPengeluaran(pengeluaranItem);
                            formPengeluaran.setFieldsValue({
                              kategori: pengeluaranItem.kategori,
                              deskripsi: pengeluaranItem.deskripsi,
                              jumlah: pengeluaranItem.jumlah,
                              tanggal: dayjs(pengeluaranItem.tanggal)
                            });
                            setShowModalPengeluaran(true);
                          }
                        }}
                      />
                      <Button
                        type="link"
                        danger
                        icon={<Trash2 />}
                        size="small"
                        onClick={async () => {
                          if (confirm('Apakah Anda yakin ingin menghapus pengeluaran ini?')) {
                            try {
                              const { data: { session } } = await supabase.auth.getSession();
                              if (!session) return;
                              
                              const response = await fetch(
                                `${API_URL}/otp/pengeluaran-manual/${transaction.id_pengeluaran}?supabase_user_id=${session.user.id}`,
                                { method: 'DELETE' }
                              );
                              
                              if (response.ok) {
                                message.success('Pengeluaran berhasil dihapus');
                                fetchFinancialData();
                              } else {
                                message.error('Gagal menghapus pengeluaran');
                              }
                            } catch (error) {
                              console.error('Error deleting pengeluaran:', error);
                              message.error('Gagal menghapus pengeluaran');
                            }
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filteredTransactions.length === 0 && (
            <div className="text-center py-8 text-gray-500 text-sm">
              Tidak ada data transaksi
            </div>
          )}
          </div>
        </div>

      {/* Modal Tambah/Edit Pengeluaran */}
      <Modal
        title={editingPengeluaran ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}
        open={showModalPengeluaran}
        onCancel={() => {
          setShowModalPengeluaran(false);
          setEditingPengeluaran(null);
          formPengeluaran.resetFields();
        }}
        footer={null}
        width="90%"
        style={{ maxWidth: 600 }}
      >
        <Form
          form={formPengeluaran}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const { data: { session } } = await supabase.auth.getSession();
              if (!session) return;

              const payload = {
                id_pendaftaran: selectedKos.id_pendaftaran,
                kategori: values.kategori,
                deskripsi: values.deskripsi,
                jumlah: values.jumlah,
                tanggal: values.tanggal.format('YYYY-MM-DD')
              };

              let response;
              if (editingPengeluaran) {
                response = await fetch(
                  `${API_URL}/otp/pengeluaran-manual/${editingPengeluaran.id_pengeluaran}?supabase_user_id=${session.user.id}`,
                  {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                  }
                );
              } else {
                response = await fetch(
                  `${API_URL}/otp/pengeluaran-manual?supabase_user_id=${session.user.id}`,
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                  }
                );
              }

              const data = await response.json();
              if (response.ok) {
                message.success(editingPengeluaran ? 'Pengeluaran berhasil diupdate' : 'Pengeluaran berhasil ditambahkan');
                setShowModalPengeluaran(false);
                setEditingPengeluaran(null);
                formPengeluaran.resetFields();
                fetchFinancialData();
              } else {
                message.error(data.message || 'Gagal menyimpan pengeluaran');
              }
            } catch (error) {
              console.error('Error saving pengeluaran:', error);
              message.error('Gagal menyimpan pengeluaran');
            }
          }}
        >
          <Form.Item
            name="kategori"
            label="Kategori"
            rules={[{ required: true, message: 'Kategori wajib diisi' }]}
          >
            <Select placeholder="Pilih kategori">
              <Option value="Sewa Pekerja">Sewa Pekerja</Option>
              <Option value="Service AC">Service AC</Option>
              <Option value="Service WiFi">Service WiFi</Option>
              <Option value="Maintenance">Maintenance</Option>
              <Option value="Listrik">Listrik</Option>
              <Option value="Air">Air</Option>
              <Option value="Internet">Internet</Option>
              <Option value="Lainnya">Lainnya</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="deskripsi"
            label="Deskripsi"
          >
            <Input.TextArea rows={3} placeholder="Deskripsi pengeluaran (opsional)" />
          </Form.Item>
          <Form.Item
            name="jumlah"
            label="Jumlah (Rp)"
            rules={[{ required: true, message: 'Jumlah wajib diisi' }]}
          >
            <Input type="number" placeholder="0" min="0" step="1000" />
          </Form.Item>
          <Form.Item
            name="tanggal"
            label="Tanggal"
            rules={[{ required: true, message: 'Tanggal wajib diisi' }]}
            initialValue={dayjs()}
          >
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={() => {
                setShowModalPengeluaran(false);
                setEditingPengeluaran(null);
                formPengeluaran.resetFields();
              }}>
                Batal
              </Button>
              <Button type="primary" htmlType="submit">
                {editingPengeluaran ? 'Update' : 'Simpan'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      </div>
    </div>
  );
};

export default LaporanKeuanganPage;
