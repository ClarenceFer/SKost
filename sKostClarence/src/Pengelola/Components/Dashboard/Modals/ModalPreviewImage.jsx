import React from 'react';
import { X } from 'lucide-react';

const ModalPreviewImage = ({
  show,
  imageUrl,
  title = 'Preview Gambar',
  onClose
}) => {
  if (!show || !imageUrl) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-7xl max-h-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors z-10"
        >
          <X size={32} />
        </button>
        <div className="bg-white rounded-lg p-4 max-w-4xl max-h-[90vh] overflow-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>
          <img
            src={imageUrl}
            alt={title}
            className="max-w-full h-auto rounded-lg"
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/400x300?text=Gambar+Tidak+Ditemukan';
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ModalPreviewImage;

