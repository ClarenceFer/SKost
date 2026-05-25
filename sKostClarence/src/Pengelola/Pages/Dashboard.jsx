import React from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import { useDashboardModals } from '../hooks/useDashboardModals';
import { useDashboardHandlers } from '../hooks/useDashboardHandlers';
import { KosSelection } from '../Components/Dashboard/KosSelection';
import { LoadingState } from '../Components/Dashboard/LoadingState';
import { ErrorState } from '../Components/Dashboard/ErrorState';
import { DashboardHeader } from '../Components/Dashboard/DashboardHeader';
import { TabNavigation } from '../Components/Dashboard/TabNavigation';
import { AllTabs } from '../Components/Dashboard/AllTabs';
import { AllModals } from '../Components/Dashboard/AllModals';
import { ImagePreviewModal } from '../Components/Dashboard/ImagePreviewModal';

const DashboardHome = () => {
  const data = useDashboardData();
  const modals = useDashboardModals();
  const handlers = useDashboardHandlers({
    selectedKos: data.selectedKos,
    fetchAllData: data.fetchAllData,
    penyewa: data.penyewa,
    setPenyewa: data.setPenyewa,
    setPenyewaTerdaftar: data.setPenyewaTerdaftar,
    pekerjaKos: data.pekerjaKos,
    setPekerjaKos: data.setPekerjaKos,
    pengelolaKos: data.pengelolaKos,
    setPengelolaKos: data.setPengelolaKos,
    stokBarang: data.stokBarang,
    setStokBarang: data.setStokBarang,
    jadwalPekerja: data.jadwalPekerja,
    setJadwalPekerja: data.setJadwalPekerja,
    allPenyewaDatabase: data.allPenyewaDatabase,
    allPekerjaDatabase: data.allPekerjaDatabase,
    allPengelolaDatabase: data.allPengelolaDatabase,
    getLocalRegisteredTenants: data.getLocalRegisteredTenants,
    saveLocalRegisteredTenants: data.saveLocalRegisteredTenants,
    removeLocalRegisteredTenant: data.removeLocalRegisteredTenant,
    addLocalRegisteredTenant: data.addLocalRegisteredTenant,
    modals: modals
  });

  if (data.loading) {
    return <LoadingState error={data.error} />;
  }

  if (data.error && !data.showKosSelection) {
    return <ErrorState error={data.error} />;
  }

  if (data.showKosSelection) {
    return <KosSelection userData={data.userData} myKosList={data.myKosList} onSelectKos={data.handleSelectKos} />;
  }


  const handleSuccess = () => {
    if (data.selectedKos) {
      data.fetchAllData(data.selectedKos.id_pendaftaran);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <DashboardHeader selectedKos={data.selectedKos} onBack={data.handleBackToKosSelection} />
        <TabNavigation activeTab={data.activeTab} onTabChange={data.setActiveTab} />
        <AllTabs activeTab={data.activeTab} data={data} modals={modals} handlers={handlers} />
      </div>
      <AllModals modals={modals} data={data} handlers={handlers} onSuccess={handleSuccess} />
      <ImagePreviewModal previewImage={modals.previewImage} onClose={() => modals.setPreviewImage(null)} />
    </div>
  );
};

export default DashboardHome;
