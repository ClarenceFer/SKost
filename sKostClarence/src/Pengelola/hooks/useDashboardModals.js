import { useState } from 'react';

export const useDashboardModals = () => {
  const [showModalPenyewa, setShowModalPenyewa] = useState(false);
  const [showModalKamar, setShowModalKamar] = useState(false);
  const [showModalAssign, setShowModalAssign] = useState(false);
  const [showModalStok, setShowModalStok] = useState(false);
  const [showModalQuantity, setShowModalQuantity] = useState(false);
  const [showModalJadwal, setShowModalJadwal] = useState(false);
  const [showModalRespon, setShowModalRespon] = useState(false);
  const [showModalTagihan, setShowModalTagihan] = useState(false);
  const [showModalPelanggaran, setShowModalPelanggaran] = useState(false);
  const [showModalTenaga, setShowModalTenaga] = useState({ open: false, type: null });
  const [showBuktiModal, setShowBuktiModal] = useState(false);
  const [showImageModalPelanggaran, setShowImageModalPelanggaran] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const [selectedKamar, setSelectedKamar] = useState(null);
  const [selectedPengaduan, setSelectedPengaduan] = useState(null);
  const [selectedTagihanBukti, setSelectedTagihanBukti] = useState(null);
  const [selectedImagePelanggaran, setSelectedImagePelanggaran] = useState(null);
  const [editingStok, setEditingStok] = useState(null);
  const [editingJadwal, setEditingJadwal] = useState(null);
  const [editingPelanggaran, setEditingPelanggaran] = useState(null);
  const [approvingTagihan, setApprovingTagihan] = useState(false);

  // State untuk overlay konfirmasi dan toast
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastData, setToastData] = useState({ message: '', type: 'success' });

  return {
    showModalPenyewa,
    setShowModalPenyewa,
    showModalKamar,
    setShowModalKamar,
    showModalAssign,
    setShowModalAssign,
    showModalStok,
    setShowModalStok,
    showModalQuantity,
    setShowModalQuantity,
    showModalJadwal,
    setShowModalJadwal,
    showModalRespon,
    setShowModalRespon,
    showModalTagihan,
    setShowModalTagihan,
    showModalPelanggaran,
    setShowModalPelanggaran,
    showModalTenaga,
    setShowModalTenaga,
    showBuktiModal,
    setShowBuktiModal,
    showImageModalPelanggaran,
    setShowImageModalPelanggaran,
    previewImage,
    setPreviewImage,
    selectedKamar,
    setSelectedKamar,
    selectedPengaduan,
    setSelectedPengaduan,
    selectedTagihanBukti,
    setSelectedTagihanBukti,
    selectedImagePelanggaran,
    setSelectedImagePelanggaran,
    editingStok,
    setEditingStok,
    editingJadwal,
    setEditingJadwal,
    editingPelanggaran,
    setEditingPelanggaran,
    approvingTagihan,
    setApprovingTagihan,
    showConfirmation,
    setShowConfirmation,
    confirmationData,
    setConfirmationData,
    showToast,
    setShowToast,
    toastData,
    setToastData
  };
};

