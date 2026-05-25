import React from 'react';
import {
  OverviewTab,
  InformasiKosTab,
  KamarTab,
  PenyewaTab,
  PekerjaTab,
  JadwalPekerjaTab,
  StokTab,
  PengaduanTab,
  TagihanTab,
  PelanggaranTab,
  LaporanKeuanganPenyewaTab,
  LaporanPaketTab
} from './Tabs';

const API_URL = 'https://clarenceapi.smartkos.com/api';

export const AllTabs = ({
  activeTab,
  data,
  modals,
  handlers
}) => {
  // Ensure handlers is always defined
  if (!handlers) {
    console.error('handlers is not defined in AllTabs');
    return <div>Error: Handlers not available</div>;
  }

  // Ensure handlers.handleDeleteStok is a function
  if (handlers && typeof handlers.handleDeleteStok !== 'function') {
    console.warn('handlers.handleDeleteStok is not a function:', handlers.handleDeleteStok);
  }
  
  // Ensure all required handler functions exist
  if (!handlers.handleRemovePenyewa) {
    console.warn('handleRemovePenyewa is not defined in handlers');
  }
  if (activeTab === 'informasi-kos') {
    return (
      <InformasiKosTab
        informasiKos={data.informasiKos}
        isEditingInformasiKos={handlers.isEditingInformasiKos}
        formDataInformasiKos={handlers.formDataInformasiKos}
        dokumentasiList={data.dokumentasiList}
        newDokumentasiPreviews={handlers.newDokumentasiPreviews}
        uploadingDokumentasi={handlers.uploadingDokumentasi}
        onEdit={() => handlers.setIsEditingInformasiKos(true)}
        onCancel={() => {
          handlers.setIsEditingInformasiKos(false);
          handlers.setFormDataInformasiKos({
            alamat_lengkap: data.informasiKos?.alamat_lengkap || '',
            kota: data.informasiKos?.kota || '',
            provinsi: data.informasiKos?.provinsi || '',
            fasilitas_umum: data.informasiKos?.fasilitas_umum || '',
            peraturan: data.informasiKos?.peraturan || ''
          });
          handlers.newDokumentasiPreviews.forEach(preview => URL.revokeObjectURL(preview));
          handlers.setNewDokumentasiFiles([]);
          handlers.setNewDokumentasiPreviews([]);
        }}
        onFormChange={(field, value) => handlers.setFormDataInformasiKos({ ...handlers.formDataInformasiKos, [field]: value })}
        onDokumentasiFileChange={handlers.handleDokumentasiFileChange}
        onRemoveNewDokumentasi={handlers.handleRemoveNewDokumentasi}
        onUploadDokumentasi={handlers.handleUploadDokumentasi}
        onDeleteDokumentasi={handlers.handleDeleteDokumentasi}
        onPreviewImage={modals.setPreviewImage}
        onSubmit={handlers.handleUpdateInformasiKos}
      />
    );
  }

  if (activeTab === 'overview') {
    return (
      <OverviewTab
        kamarList={data.kamarList}
        penyewa={data.penyewa}
        pekerjaKos={data.pekerjaKos}
        pengelolaKos={data.pengelolaKos}
        stokBarang={data.stokBarang}
      />
    );
  }

  if (activeTab === 'kamar') {
    return (
      <KamarTab
        kamarList={data.kamarList}
        penyewa={data.penyewa}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onAddKamar={() => modals.setShowModalKamar(true)}
        onOpenAssignModal={(kamar) => {
          handlers.handleOpenAssignModal(kamar);
          modals.setSelectedKamar(kamar);
          modals.setShowModalAssign(true);
        }}
        onRemovePenyewa={undefined}
        onDeleteKamar={handlers?.handleDeleteKamar || (() => {})}
        onSuccess={() => data.fetchAllData(data.selectedKos.id_pendaftaran)}
      />
    );
  }

  if (activeTab === 'penyewa') {
    return (
      <PenyewaTab
        penyewa={data.penyewa}
        kamarList={data.kamarList}
        onAddPenyewa={() => {
          handlers.handleOpenModalPenyewa();
          modals.setShowModalPenyewa(true);
        }}
        onRemovePenyewa={(penyewaItem, kamarList) => handlers.handleRemovePenyewaClick(penyewaItem, kamarList)}
      />
    );
  }

  if (activeTab === 'pekerja') {
    return (
      <PekerjaTab
        pekerjaKos={data.pekerjaKos}
        onAddPekerja={(type) => modals.setShowModalTenaga({ open: true, type })}
        onDeletePekerja={(id, type) => handlers.handleDeleteTenaga(id, type)}
      />
    );
  }

  if (activeTab === 'jadwal-pekerja') {
    return (
      <JadwalPekerjaTab
        jadwalPekerja={data.jadwalPekerja}
        pekerjaKos={data.pekerjaKos}
        API_URL={API_URL}
        onAddJadwal={() => {
          modals.setEditingJadwal(null);
          handlers.setFormDataJadwal({
            id_pekerja: '',
            judul_pekerjaan: '',
            deskripsi: '',
            jenis_pekerjaan: 'cleaning',
            hari_jadwal: '',
            waktu_jadwal: '',
            tanggal_deadline: ''
          });
          modals.setShowModalJadwal(true);
        }}
        onEditJadwal={(item) => {
          modals.setEditingJadwal(item);
          handlers.setFormDataJadwal({
            id_pekerja: item.id_pekerja,
            judul_pekerjaan: item.judul_pekerjaan || '',
            deskripsi: item.deskripsi || '',
            jenis_pekerjaan: item.jenis_pekerjaan || 'cleaning',
            hari_jadwal: item.hari_jadwal || '',
            waktu_jadwal: item.waktu_jadwal || '',
            tanggal_deadline: item.tanggal_deadline || ''
          });
          modals.setShowModalJadwal(true);
        }}
        onDeleteJadwal={async (idJadwal, supabaseUserId) => {
          try {
            const response = await fetch(`${API_URL}/otp/jadwal-pekerja/${idJadwal}?supabase_user_id=${supabaseUserId}`, {
              method: 'DELETE'
            });
            if (response.ok) {
              // Update state langsung
              if (data.setJadwalPekerja) {
                data.setJadwalPekerja(prev => prev.filter(j => j.id_jadwal !== idJadwal));
              }
              // Refresh data untuk memastikan konsistensi
              if (data.selectedKos && data.fetchAllData) {
                await data.fetchAllData(data.selectedKos.id_pendaftaran);
              }
              alert('Jadwal berhasil dihapus');
            } else {
              const errorData = await response.json().catch(() => ({ message: 'Gagal menghapus jadwal' }));
              alert(errorData.message || 'Gagal menghapus jadwal');
            }
          } catch (error) {
            console.error('Error deleting jadwal:', error);
            alert('Gagal menghapus jadwal');
          }
        }}
      />
    );
  }

  if (activeTab === 'stok') {
    return (
      <StokTab
        stokBarang={data.stokBarang}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onAddStok={() => modals.setShowModalStok(true)}
        onEditStok={handlers.handleEditStok}
        onUpdateQuantity={(item, jenis) => {
          handlers.setQuantityForm({
            stokItem: item,
            jumlah: '',
            jenis_transaksi: jenis,
            keterangan: ''
          });
          modals.setShowModalQuantity(true);
        }}
        onDeleteStok={handlers?.handleDeleteStok}
        onSuccess={() => {
          if (data.selectedKos && data.fetchAllData) {
            data.fetchAllData(data.selectedKos.id_pendaftaran);
          }
        }}
      />
    );
  }

  if (activeTab === 'pengaduan') {
    return (
      <PengaduanTab
        pengaduanList={data.pengaduanList}
        onOpenResponModal={(pengaduan) => {
          modals.setSelectedPengaduan(pengaduan);
          handlers.setResponForm({
            respon_admin: pengaduan.respon_admin || '',
            status_keluhan: pengaduan.status_keluhan || 'pending'
          });
          modals.setShowModalRespon(true);
        }}
      />
    );
  }

  if (activeTab === 'tagihan') {
    return (
      <TagihanTab
        laporanTagihan={data.laporanTagihan}
        onAddTagihan={() => {
          handlers.setFormDataTagihan({
            jenis_tagihan: '',
            id_unit_sewa: '',
            id_pengguna: '',
            total_tagihan: '',
            tanggal_terbit: new Date().toISOString().split('T')[0],
            tanggal_jatuh_tempo: '',
            status_tagihan: 'belum_dibayar',
            meteran_awal: '',
            meteran_akhir: '',
            harga_per_unit: '',
            metode_pembayaran_denda: ''
          });
          modals.setShowModalTagihan(true);
        }}
        onViewBukti={(tagihan) => {
          modals.setSelectedTagihanBukti(tagihan);
          modals.setShowBuktiModal(true);
        }}
        onApproveTagihan={handlers.handleApproveTagihan}
        approvingTagihan={modals.approvingTagihan}
      />
    );
  }

  if (activeTab === 'pelanggaran') {
    return (
      <PelanggaranTab
        pelanggaran={data.pelanggaran}
        penyewa={data.penyewa}
        kamarList={data.kamarList}
        onAddPelanggaran={() => {
          modals.setEditingPelanggaran(null);
          handlers.setFormDataPelanggaran({
            id_unit_sewa: '',
            jenis_pelanggaran: '',
            deskripsi: '',
            tanggal_pelanggaran: new Date().toISOString().split('T')[0],
            status_penanganan: 'Belum Ditangani',
            bukti_pelanggaran: ''
          });
          handlers.setImageFilePelanggaran(null);
          handlers.setImagePreviewPelanggaran(null);
          modals.setShowModalPelanggaran(true);
        }}
        onEditPelanggaran={handlers.handleEditPelanggaran}
        onDeletePelanggaran={handlers.handleDeletePelanggaran}
        onViewImage={(imageUrl) => {
          modals.setSelectedImagePelanggaran(imageUrl);
          modals.setShowImageModalPelanggaran(true);
        }}
      />
    );
  }

  if (activeTab === 'laporan-keuangan-penyewa') {
    return (
      <LaporanKeuanganPenyewaTab
        laporanKeuanganPenyewa={data.laporanKeuanganPenyewa}
        filterBulanLaporan={data.filterBulanLaporan}
        filterTahunLaporan={data.filterTahunLaporan}
        onFilterChange={(type, value) => {
          if (type === 'bulan') data.setFilterBulanLaporan(value);
          if (type === 'tahun') data.setFilterTahunLaporan(value);
        }}
        onExportLaporan={handlers.handleExportLaporanPenyewa}
      />
    );
  }

  if (activeTab === 'laporan-paket') {
    return (
      <LaporanPaketTab
        paketList={data.paketList || []}
        onViewImage={(imageUrl) => {
          modals.setPreviewImage(imageUrl);
        }}
      />
    );
  }

  return null;
};

