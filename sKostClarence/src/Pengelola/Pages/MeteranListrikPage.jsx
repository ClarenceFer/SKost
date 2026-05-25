import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Table, 
  Button, 
  Modal, 
  Form, 
  Input, 
  DatePicker, 
  Upload, 
  message, 
  Space, 
  Image,
  Select,
  Popconfirm,
  InputNumber
} from 'antd';
import { 
  PlusOutlined, 
  UploadOutlined, 
  EditOutlined, 
  DeleteOutlined,
  EyeOutlined 
} from '@ant-design/icons';
import axios from 'axios';
import { getUserData } from '../../utils/authUtils';
import dayjs from 'dayjs';
import { useParams } from 'react-router-dom';
import { supabase } from '../../supabaseConfig';

const { TextArea } = Input;

const MeteranListrikPage = () => {
  const { id_pendaftaran } = useParams();
  const [form] = Form.useForm();
  const [dataSource, setDataSource] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [fileList, setFileList] = useState([]);
  const [previewImage, setPreviewImage] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [userData, setUserData] = useState(null);
  const [kosList, setKosList] = useState([]);
  const [selectedKos, setSelectedKos] = useState(null);
  const [propertiData, setPropertiData] = useState(null);
  const [kamarList, setKamarList] = useState([]);

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (userData && userData.id_pengguna) {
      fetchKosList();
    }
  }, [userData]);

  useEffect(() => {
    if (selectedKos) {
      fetchPropertiData();
    }
  }, [selectedKos]);

  useEffect(() => {
    if (selectedKos) {
      fetchKamarList();
      fetchMeteranData();
    }
  }, [selectedKos]);

  const fetchUserData = async () => {
    try {
      const data = await getUserData();
      setUserData(data);
    } catch (error) {
      console.error('Error fetching user data:', error);
      message.error('Gagal mengambil data pengguna');
    }
  };

  const fetchKosList = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        message.error('Session tidak ditemukan');
        return;
      }

      const response = await axios.get(
        `https://clarenceapi.smartkos.com/api/otp/tenaga-kos/my-status?supabase_user_id=${session.user.id}`
      );

      if (response.data && Array.isArray(response.data)) {
        const mappedKosList = response.data.map((item) => ({
          id_pendaftaran: item.id_pendaftaran,
          nama_kos: item.nama_kos,
          alamat_lengkap: item.alamat_lengkap,
          kota: item.kota,
          provinsi: item.provinsi,
          status_verifikasi: item.status_verifikasi || 'approved'
        }));

        setKosList(mappedKosList);

        // If only one kos, auto-select it
        if (mappedKosList.length === 1) {
          setSelectedKos(mappedKosList[0]);
        } else if (id_pendaftaran && mappedKosList.length > 0) {
          // If id_pendaftaran is in URL, try to find and select it
          const foundKos = mappedKosList.find(kos => kos.id_pendaftaran === parseInt(id_pendaftaran));
          if (foundKos) {
            setSelectedKos(foundKos);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching kos list:', error);
      message.error('Gagal mengambil daftar kos');
    }
  };

  const fetchPropertiData = async () => {
    try {
      if (!selectedKos || !selectedKos.id_pendaftaran) {
        message.error('Kos tidak dipilih');
        return;
      }
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        message.error('Session tidak ditemukan');
        return;
      }
      
      // Get properti from pendaftaran_kos using selectedKos.id_pendaftaran
      const propertiResponse = await axios.get(`https://clarenceapi.smartkos.com/api/pendaftaran-kos/${selectedKos.id_pendaftaran}`);
      if (propertiResponse.data && propertiResponse.data.id_properti) {
        // Get properti details
        const propertiDetailsResponse = await axios.get(`https://clarenceapi.smartkos.com/api/properti/${propertiResponse.data.id_properti}`);
        if (propertiDetailsResponse.data) {
          setPropertiData(propertiDetailsResponse.data);
        }
      }
    } catch (error) {
      console.error('Error fetching properti:', error);
      message.error('Gagal mengambil data properti');
    }
  };

  const fetchKamarList = async () => {
    if (!selectedKos) return;
    try {
      const response = await axios.get(`https://clarenceapi.smartkos.com/api/unit-sewa/kos/${selectedKos.id_pendaftaran}`);
      
      // Filter units that are rented (have id_unit_sewa)
      const filteredUnits = response.data
        .filter(unit => unit.id_unit_sewa)
        .map(unit => ({
          id_unit_sewa: unit.id_unit_sewa,
          nomor_kamar: unit.nomor_kamar || unit.nama_unit || '',
          nama_kamar: unit.nama_unit || '',
          nama_penyewa: unit.nama_penyewa || unit.nama_pengguna || 'Belum ada penyewa',
          id_properti: unit.id_properti
        }));
      
      setKamarList(filteredUnits);
    } catch (error) {
      console.error('Error fetching kamar:', error);
      message.error('Gagal mengambil data kamar');
    }
  };

  const fetchMeteranData = async () => {
    setLoading(true);
    try {
      if (!selectedKos || !selectedKos.id_pendaftaran) {
        setDataSource([]);
        setLoading(false);
        return;
      }
      
      // Get unit sewa untuk mendapatkan id_properti
      const unitResponse = await axios.get(`https://clarenceapi.smartkos.com/api/unit-sewa/kos/${selectedKos.id_pendaftaran}`);
      if (unitResponse.data && unitResponse.data.length > 0) {
        // Get id_properti from first unit (all units in same kos should have same properti)
        const firstUnit = unitResponse.data[0];
        if (firstUnit.id_properti) {
          const response = await axios.get(`https://clarenceapi.smartkos.com/api/listrik/properti/${firstUnit.id_properti}`);
          // Normalize data to ensure nilai_meteran is not ID
          const normalizedData = Array.isArray(response.data) ? response.data.map(item => {
            let nilaiMeteran = item.nilai_meteran || item.nilai_meteran_listrik || null;
            // Jika nilai_meteran sama dengan id_listrik atau id, berarti itu ID bukan nilai meteran
            if (nilaiMeteran === item.id_listrik || nilaiMeteran === item.id) {
              nilaiMeteran = item.nilai_meteran_listrik || null;
            }
            return {
              ...item,
              nilai_meteran: nilaiMeteran
            };
          }) : [];
          setDataSource(normalizedData);
        } else {
          setDataSource([]);
        }
      } else {
        setDataSource([]);
      }
    } catch (error) {
      console.error('Error fetching meteran listrik:', error);
      message.error('Gagal mengambil data meteran listrik');
      setDataSource([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    if (!selectedKos) {
      message.warning('Silakan pilih kos terlebih dahulu');
      return;
    }
    setEditingRecord(null);
    form.resetFields();
    setFileList([]);
    setIsModalOpen(true);
    // Fetch kamar list again to ensure we have the latest data
    fetchKamarList();
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    // Parse tanggal dan waktu jika ada
    let tanggalWaktu = null;
    if (record.tanggal || record.tanggal_meteran) {
      const dateStr = record.tanggal || record.tanggal_meteran;
      // Jika format datetime, gunakan langsung; jika hanya date, tambahkan waktu default
      if (dateStr.includes('T') || dateStr.includes(' ')) {
        tanggalWaktu = dayjs(dateStr);
      } else {
        tanggalWaktu = dayjs(dateStr + ' 00:00:00');
      }
    }
    
    form.setFieldsValue({
      judul: record.judul,
      id_unit_sewa: record.id_unit_sewa,
      meteran_awal: record.nilai_meteran,
      tanggal_waktu: tanggalWaktu,
    });
    if (record.foto_meteran) {
      setFileList([{
        uid: '-1',
        name: 'foto_meteran.png',
        status: 'done',
        url: record.foto_meteran,
      }]);
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`https://clarenceapi.smartkos.com/api/listrik/${id}`);
      message.success('Data meteran listrik berhasil dihapus');
      fetchMeteranData();
    } catch (error) {
      console.error('Error deleting meteran listrik:', error);
      message.error('Gagal menghapus data meteran listrik');
    }
  };

  const handleSubmit = async (values) => {
    try {
      // Format tanggal dan waktu
      let tanggalWaktu = null;
      if (values.tanggal_waktu) {
        tanggalWaktu = values.tanggal_waktu.format('YYYY-MM-DD HH:mm:ss');
      } else {
        // Default ke waktu sekarang jika tidak diisi
        tanggalWaktu = dayjs().format('YYYY-MM-DD HH:mm:ss');
      }
      
      const formData = {
        id_unit_sewa: values.id_unit_sewa,
        judul: values.judul,
        nilai_meteran: values.meteran_awal,
        foto_meteran: fileList.length > 0 ? fileList[0].url || fileList[0].thumbUrl : null,
        tanggal: tanggalWaktu,
        tanggal_meteran: tanggalWaktu
      };

      if (editingRecord) {
        await axios.put(`https://clarenceapi.smartkos.com/api/listrik/${editingRecord.id || editingRecord.id_listrik}`, formData);
        message.success('Data meteran listrik berhasil diupdate');
      } else {
        await axios.post('https://clarenceapi.smartkos.com/api/listrik', formData);
        message.success('Data meteran listrik berhasil ditambahkan');
      }

      setIsModalOpen(false);
      form.resetFields();
      setFileList([]);
      fetchMeteranData();
    } catch (error) {
      console.error('Error saving meteran listrik:', error);
      message.error('Gagal menyimpan data meteran listrik');
    }
  };

  const handleUploadChange = ({ fileList: newFileList }) => {
    // Convert image to base64
    if (newFileList.length > 0 && newFileList[0].originFileObj) {
      const reader = new FileReader();
      reader.readAsDataURL(newFileList[0].originFileObj);
      reader.onload = () => {
        newFileList[0].url = reader.result;
        newFileList[0].thumbUrl = reader.result;
        setFileList(newFileList);
      };
    } else {
      setFileList(newFileList);
    }
  };

  const handlePreview = async (file) => {
    setPreviewImage(file.url || file.thumbUrl);
    setPreviewOpen(true);
  };

  const columns = [
    {
      title: 'No',
      key: 'no',
      width: 50,
      render: (text, record, index) => index + 1,
    },
    {
      title: 'Judul',
      dataIndex: 'judul',
      key: 'judul',
    },
    {
      title: 'Kamar',
      dataIndex: 'nama_kamar',
      key: 'nama_kamar',
      render: (text, record) => `${record.nomor_kamar} - ${record.nama_kamar}`,
    },
    {
      title: 'Meteran (kWh)',
      dataIndex: 'nilai_meteran',
      key: 'nilai_meteran',
    },
    {
      title: 'Foto',
      dataIndex: 'foto_meteran',
      key: 'foto_meteran',
      render: (foto) => foto ? (
        <Image
          width={50}
          src={foto}
          placeholder={<div>Loading...</div>}
        />
      ) : '-',
    },
    {
      title: 'Aksi',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            size="small"
          />
          <Popconfirm
            title="Hapus data meteran listrik?"
            description="Apakah Anda yakin ingin menghapus data ini?"
            onConfirm={() => handleDelete(record.id_listrik)}
            okText="Ya"
            cancelText="Tidak"
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              size="small"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">
              Data Meteran Listrik
            </h1>
            <p className="text-gray-600 text-sm">
              Kelola data meteran listrik kamar kos Anda
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {kosList.length > 1 && (
              <Select
                className="w-full sm:w-48"
                placeholder="Pilih Kos"
                value={selectedKos?.id_pendaftaran}
                onChange={(value) => {
                  const kos = kosList.find(k => k.id_pendaftaran === value);
                  setSelectedKos(kos);
                }}
                options={kosList.map(kos => ({
                  label: kos.nama_kos,
                  value: kos.id_pendaftaran
                }))}
              />
            )}
            <button
              onClick={handleAdd}
              disabled={!selectedKos}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <PlusOutlined />
              <span className="hidden sm:inline">Tambah Data</span>
              <span className="sm:hidden">Tambah</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Judul</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Kamar</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Meteran (kWh)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Tanggal & Waktu Pencatatan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700">Foto</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-700">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dataSource.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500 text-sm">
                      {loading ? 'Memuat data...' : 'Belum ada data meteran listrik'}
                    </td>
                  </tr>
                ) : (
                  dataSource.map((record, index) => (
                    <tr key={record.id || record.id_listrik || index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">{index + 1}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{record.judul || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {record.nomor_kamar ? `${record.nomor_kamar} - ${record.nama_kamar || '-'}` : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{record.nilai_meteran || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {record.tanggal || record.tanggal_meteran 
                          ? dayjs(record.tanggal || record.tanggal_meteran).format('DD/MM/YYYY HH:mm')
                          : '-'}
                      </td>
                      <td className="px-6 py-4">
                        {record.foto_meteran ? (
                          <Image
                            width={50}
                            height={50}
                            src={record.foto_meteran}
                            className="rounded border border-gray-200 object-cover"
                            preview={{
                              src: record.foto_meteran
                            }}
                          />
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Space>
                          <Button
                            type="link"
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record)}
                            size="small"
                            className="text-gray-700 hover:text-gray-900"
                          />
                          <Popconfirm
                            title="Hapus data meteran listrik?"
                            description="Apakah Anda yakin ingin menghapus data ini?"
                            onConfirm={() => handleDelete(record.id_listrik)}
                            okText="Ya"
                            cancelText="Tidak"
                          >
                            <Button
                              type="link"
                              danger
                              icon={<DeleteOutlined />}
                              size="small"
                            />
                          </Popconfirm>
                        </Space>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Mobile Card View */}
        <div className="sm:hidden space-y-3 p-4">
          {dataSource.map((record, index) => (
            <div key={record.id || record.id_listrik || index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 mb-1">{record.judul || '-'}</p>
                  <p className="text-xs text-gray-600 mb-1">
                    {record.nomor_kamar || ''} - {record.nama_kamar || '-'}
                  </p>
                  <p className="text-xs text-gray-500">{record.nama_penyewa || '-'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">{record.nilai_meteran || '-'} kWh</p>
                </div>
              </div>
              {record.foto_meteran && (
                <div className="mb-3">
                  <Image
                    width="100%"
                    src={record.foto_meteran}
                    className="rounded border border-gray-200"
                    preview={{
                      src: record.foto_meteran
                    }}
                  />
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={() => handleEdit(record)}
                  size="small"
                  className="flex-1"
                >
                  Edit
                </Button>
                <Popconfirm
                  title="Hapus data meteran listrik?"
                  description="Apakah Anda yakin ingin menghapus data ini?"
                  onConfirm={() => handleDelete(record.id_listrik)}
                  okText="Ya"
                  cancelText="Tidak"
                >
                  <Button
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                    className="flex-1"
                  >
                    Hapus
                  </Button>
                </Popconfirm>
              </div>
            </div>
          ))}
          {dataSource.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-500 text-sm">
              Tidak ada data meteran listrik
            </div>
          )}
        </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                {editingRecord ? "Edit Data Meteran Listrik" : "Tambah Data Meteran Listrik"}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  form.resetFields();
                  setFileList([]);
                }}
                className="text-gray-500 hover:text-gray-700 text-sm"
              >
                Tutup
              </button>
            </div>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="judul"
            label="Judul"
            rules={[{ required: true, message: 'Judul harus diisi!' }]}
          >
            <Input placeholder="Contoh: Pencatatan Meteran Listrik Bulan Januari 2024" />
          </Form.Item>

          <Form.Item
            name="id_unit_sewa"
            label="Penyewa & Kamar"
            rules={[{ required: true, message: 'Penyewa & Kamar harus dipilih!' }]}
          >
            <Select
              placeholder="Pilih Penyewa & Kamar"
              options={kamarList.map(k => ({
                label: `${k.nomor_kamar || ''} - ${k.nama_kamar || ''}${k.nama_penyewa && k.nama_penyewa !== 'Belum ada penyewa' ? ` (${k.nama_penyewa})` : ''}`,
                value: k.id_unit_sewa
              }))}
            />
          </Form.Item>

          <Form.Item
            name="meteran_awal"
            label="Meteran (kWh)"
            rules={[
              { required: true, message: 'Meteran harus diisi!' },
              { 
                pattern: /^\d+(\.\d{1,2})?$/, 
                message: 'Meteran harus berupa angka (contoh: 1000 atau 1000.50)' 
              }
            ]}
            extra="Tidak ada batasan maksimal nilai meteran"
          >
            <Input 
              type="text"
              placeholder="0 (tidak ada batasan maksimal)" 
              style={{ width: '100%' }}
              onInput={(e) => {
                // Hanya allow angka dan titik desimal
                e.target.value = e.target.value.replace(/[^\d.]/g, '');
                // Hanya allow satu titik desimal
                const parts = e.target.value.split('.');
                if (parts.length > 2) {
                  e.target.value = parts[0] + '.' + parts.slice(1).join('');
                }
                // Limit decimal places to 2
                if (parts[1] && parts[1].length > 2) {
                  e.target.value = parts[0] + '.' + parts[1].substring(0, 2);
                }
              }}
            />
          </Form.Item>

          <Form.Item
            name="tanggal_waktu"
            label="Tanggal dan Waktu"
            rules={[{ required: true, message: 'Tanggal dan waktu harus diisi!' }]}
            initialValue={dayjs()}
          >
            <DatePicker
              showTime
              format="YYYY-MM-DD HH:mm:ss"
              style={{ width: '100%' }}
              placeholder="Pilih tanggal dan waktu"
            />
          </Form.Item>

          <Form.Item
            label="Foto Meteran"
          >
            <Upload
              listType="picture-card"
              fileList={fileList}
              onChange={handleUploadChange}
              onPreview={handlePreview}
              beforeUpload={() => false}
              maxCount={1}
            >
              {fileList.length < 1 && (
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              )}
            </Upload>
          </Form.Item>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                form.resetFields();
                setFileList([]);
              }}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => form.submit()}
              className="px-4 py-2 text-sm rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors"
            >
              Simpan
            </button>
          </div>
        </Form>
          </div>
        </div>
      )}

      <Modal
        open={previewOpen}
        footer={null}
        onCancel={() => setPreviewOpen(false)}
      >
        <img alt="preview" style={{ width: '100%' }} src={previewImage} />
      </Modal>
      </div>
    </div>
  );
};

export default MeteranListrikPage;

