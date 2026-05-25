import React from 'react';
import {
  ModalPenyewa,
  ModalKamar,
  ModalAssign,
  ModalTenaga,
  ModalStok,
  ModalQuantity,
  ModalRespon,
  ModalTagihan,
  ModalJadwal,
  ModalPelanggaran,
  ModalBukti,
  ModalPreviewImage,
  ModalConfirmation,
  ToastNotification
} from './Modals/index';

const API_URL = 'https://clarenceapi.smartkos.com/api';

export const AllModals = ({
  modals,
  data,
  handlers,
  onSuccess
}) => {
  return (
    <>
      <ModalPenyewa
        show={modals.showModalPenyewa}
        allPenyewaDatabase={data.allPenyewaDatabase}
        penyewa={data.penyewa}
        selectedKos={data.selectedKos}
        onClose={() => {
          modals.setShowModalPenyewa(false);
        }}
        onSuccess={onSuccess}
      />

      <ModalKamar
        show={modals.showModalKamar}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => modals.setShowModalKamar(false)}
        onSuccess={onSuccess}
      />

      <ModalAssign
        show={modals.showModalAssign && modals.selectedKamar !== null}
        kamar={modals.selectedKamar}
        penyewaTerdaftar={data.penyewaTerdaftar}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalAssign(false);
          modals.setSelectedKamar(null);
        }}
        onSuccess={onSuccess}
        onRemoveLocalTenant={handlers.handleRemovePenyewa}
      />

      <ModalTenaga
        show={modals.showModalTenaga.open}
        type={modals.showModalTenaga.type}
        allPekerjaDatabase={data.allPekerjaDatabase}
        allPengelolaDatabase={data.allPengelolaDatabase}
        pekerjaKos={data.pekerjaKos}
        pengelolaKos={data.pengelolaKos}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalTenaga({ open: false, type: null });
          handlers.setFormDataPekerja({ nama_pengguna: '', email: '', nomor_telepon: '' });
          handlers.setFoundPekerja(null);
          handlers.setFormDataPengelola({ nama_pengguna: '', email: '', nomor_telepon: '' });
          handlers.setFoundPengelola(null);
          handlers.setFormErrorTenaga('');
        }}
        onSuccess={onSuccess}
      />

      <ModalStok
        show={modals.showModalStok}
        isEditing={modals.editingStok !== null}
        editingStok={modals.editingStok}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalStok(false);
          modals.setEditingStok(null);
          handlers.setFormDataStok({
            nama_barang: '',
            posisi_barang: '',
            jumlah_stok: '',
            satuan: '',
            harga_satuan: '',
            keterangan: '',
            minimal_stok: ''
          });
        }}
        onSuccess={onSuccess}
      />

      <ModalJadwal
        show={modals.showModalJadwal}
        isEditing={modals.editingJadwal !== null}
        pekerjaKos={data.pekerjaKos}
        initialData={modals.editingJadwal}
        editingJadwal={modals.editingJadwal}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalJadwal(false);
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
        }}
        onSuccess={onSuccess}
      />

      <ModalRespon
        show={modals.showModalRespon && modals.selectedPengaduan !== null}
        pengaduan={modals.selectedPengaduan}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalRespon(false);
          modals.setSelectedPengaduan(null);
          handlers.setResponForm({
            respon_admin: '',
            status_keluhan: ''
          });
        }}
        onSuccess={onSuccess}
      />

      <ModalPelanggaran
        show={modals.showModalPelanggaran}
        isEditing={modals.editingPelanggaran !== null}
        editingPelanggaran={modals.editingPelanggaran}
        kamarList={data.kamarList}
        penyewa={data.penyewa}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalPelanggaran(false);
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
        }}
        onSuccess={onSuccess}
      />

      <ModalPreviewImage
        show={modals.showImageModalPelanggaran && modals.selectedImagePelanggaran !== null}
        imageUrl={modals.selectedImagePelanggaran}
        title="Bukti Pelanggaran"
        onClose={() => {
          modals.setShowImageModalPelanggaran(false);
          modals.setSelectedImagePelanggaran(null);
        }}
      />

      <ModalQuantity
        show={modals.showModalQuantity && handlers.quantityForm.stokItem !== null}
        stokItem={handlers.quantityForm.stokItem}
        jenisTransaksi={handlers.quantityForm.jenis_transaksi}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalQuantity(false);
          handlers.setQuantityForm({
            stokItem: null,
            jumlah: '',
            jenis_transaksi: 'masuk',
            keterangan: ''
          });
        }}
        onSuccess={onSuccess}
      />

      <ModalTagihan
        show={modals.showModalTagihan}
        kamarList={data.kamarList}
        selectedKos={data.selectedKos}
        API_URL={API_URL}
        onClose={() => {
          modals.setShowModalTagihan(false);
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
        }}
        onSuccess={onSuccess}
      />

      <ModalBukti
        show={modals.showBuktiModal && modals.selectedTagihanBukti !== null}
        tagihan={modals.selectedTagihanBukti}
        approvingTagihan={modals.approvingTagihan}
        onClose={() => {
          modals.setShowBuktiModal(false);
          modals.setSelectedTagihanBukti(null);
        }}
        onApprove={handlers.handleApproveTagihan}
      />

      {/* Confirmation Modal */}
      <ModalConfirmation
        show={modals.showConfirmation}
        title="Konfirmasi Hapus Penyewa"
        message={modals.confirmationData ? `Apakah Anda yakin ingin menghapus ${modals.confirmationData.penyewaItem?.nama_pengguna} dari daftar penyewa kos ini?` : ''}
        confirmText="Ya, Hapus"
        cancelText="Batal"
        type="danger"
        onConfirm={handlers.handleRemovePenyewaFromList}
        onCancel={() => {
          modals.setShowConfirmation(false);
          modals.setConfirmationData(null);
        }}
      />

      {/* Toast Notification */}
      <ToastNotification
        show={modals.showToast}
        message={modals.toastData.message}
        type={modals.toastData.type}
        onClose={() => modals.setShowToast(false)}
      />
    </>
  );
};

