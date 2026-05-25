import React from 'react';
import { X } from 'lucide-react';

const ModalBukti = ({
  show,
  tagihan,
  approvingTagihan,
  onClose,
  onApprove
}) => {
  if (!show || !tagihan) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-700">Bukti Pembayaran</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">Jenis Tagihan:</p>
            <p className="font-semibold text-gray-800 capitalize">
              {tagihan.jenis_tagihan?.replace(/_/g, ' ')}
            </p>
          </div>
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">Jumlah:</p>
            <p className="font-semibold text-gray-800">
              Rp {tagihan.total_tagihan?.toLocaleString('id-ID')}
            </p>
          </div>
          {tagihan.tanggal_pembayaran && (
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Tanggal Pembayaran:</p>
              <p className="font-semibold text-gray-800">
                {new Date(tagihan.tanggal_pembayaran).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            </div>
          )}
          {tagihan.foto_bukti_pembayaran && (
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Foto Bukti:</p>
              <div className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50">
                <img
                  src={tagihan.foto_bukti_pembayaran}
                  alt="Bukti Pembayaran"
                  className="max-w-full h-auto rounded-lg mx-auto"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/400x300?text=Gambar+Tidak+Ditemukan';
                  }}
                />
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Tutup
            </button>
            {tagihan.status_tagihan === 'menunggu_konfirmasi' && (
              <button
                onClick={() => {
                  if (onApprove) {
                    onApprove(tagihan.id_tagihan);
                  }
                  onClose();
                }}
                disabled={approvingTagihan}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
              >
                {approvingTagihan ? 'Memproses...' : 'Approve Pembayaran'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalBukti;

