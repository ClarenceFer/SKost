import React from 'react';
import { Edit, Save, MapPin, X, Trash2, Image as ImageIcon } from 'lucide-react';

const InformasiKosTab = ({
  informasiKos,
  isEditingInformasiKos,
  formDataInformasiKos,
  dokumentasiList,
  newDokumentasiPreviews,
  uploadingDokumentasi,
  onEdit,
  onCancel,
  onFormChange,
  onDokumentasiFileChange,
  onRemoveNewDokumentasi,
  onUploadDokumentasi,
  onDeleteDokumentasi,
  onPreviewImage,
  onSubmit,
  fotoKos,
  fotoKosFile,
  onFotoKosChange,
  onUploadFotoKos,
  uploadingFotoKos
}) => {
  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-700">Informasi Kos</h3>
            <p className="text-sm text-gray-500 mt-1">Kelola informasi lokasi, alamat, dan fasilitas kos</p>
          </div>
          {!isEditingInformasiKos && (
            <button
              onClick={onEdit}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Edit size={18} />
              Edit Informasi
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {informasiKos ? (
          <form onSubmit={onSubmit} className="space-y-6">
            {/* Foto Kos */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Foto Kos (Untuk Card Pekerja)
              </label>
              {isEditingInformasiKos ? (
                <div className="space-y-3">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={onFotoKosChange}
                      className="hidden"
                      id="foto-kos-upload"
                    />
                    <label htmlFor="foto-kos-upload" className="cursor-pointer">
                      {fotoKos || (informasiKos && informasiKos.foto_kos) ? (
                        <div>
                          <img
                            src={fotoKos || informasiKos.foto_kos}
                            alt="Preview Foto Kos"
                            className="max-h-64 mx-auto rounded-lg mb-3"
                          />
                          <p className="text-sm text-gray-600">Klik untuk ganti foto</p>
                        </div>
                      ) : (
                        <div>
                          <ImageIcon size={48} className="mx-auto text-gray-400 mb-3" />
                          <p className="text-gray-600 font-medium mb-1">Klik untuk upload foto kos</p>
                          <p className="text-sm text-gray-500">PNG, JPG, atau JPEG (Max 5MB)</p>
                        </div>
                      )}
                    </label>
                  </div>
                  {fotoKosFile && (
                    <button
                      type="button"
                      onClick={onUploadFotoKos}
                      disabled={uploadingFotoKos}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 text-sm"
                    >
                      {uploadingFotoKos ? 'Mengupload...' : 'Upload Foto Kos'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-gray-50 px-4 py-3 rounded-lg">
                  {fotoKos || (informasiKos && informasiKos.foto_kos) ? (
                    <div className="relative group">
                      <img
                        src={fotoKos || informasiKos.foto_kos}
                        alt="Foto Kos"
                        className="w-full max-w-md h-48 object-cover rounded-lg border border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => onPreviewImage && onPreviewImage(fotoKos || informasiKos.foto_kos)}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                        <ImageIcon className="text-white opacity-0 group-hover:opacity-100 transition-opacity" size={24} />
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500">Belum ada foto kos</p>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alamat Lengkap *
                </label>
                {isEditingInformasiKos ? (
                  <textarea
                    value={formDataInformasiKos.alamat_lengkap}
                    onChange={(e) => onFormChange('alamat_lengkap', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows="3"
                    required
                  />
                ) : (
                  <p className="text-gray-800 bg-gray-50 px-4 py-2 rounded-lg">
                    {informasiKos.alamat_lengkap || '-'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Kota *
                </label>
                {isEditingInformasiKos ? (
                  <input
                    type="text"
                    value={formDataInformasiKos.kota}
                    onChange={(e) => onFormChange('kota', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                ) : (
                  <p className="text-gray-800 bg-gray-50 px-4 py-2 rounded-lg">
                    {informasiKos.kota || '-'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Provinsi *
                </label>
                {isEditingInformasiKos ? (
                  <input
                    type="text"
                    value={formDataInformasiKos.provinsi}
                    onChange={(e) => onFormChange('provinsi', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                ) : (
                  <p className="text-gray-800 bg-gray-50 px-4 py-2 rounded-lg">
                    {informasiKos.provinsi || '-'}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fasilitas Umum
                </label>
                {isEditingInformasiKos ? (
                  <textarea
                    value={formDataInformasiKos.fasilitas_umum}
                    onChange={(e) => onFormChange('fasilitas_umum', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows="4"
                    placeholder="Masukkan fasilitas umum, pisahkan dengan koma atau baris baru (contoh: WiFi, Parkir, Dapur, dll)"
                  />
                ) : (
                  <div className="bg-gray-50 px-4 py-3 rounded-lg">
                    {informasiKos.fasilitas_umum ? (
                      <div className="flex flex-wrap gap-2">
                        {informasiKos.fasilitas_umum.split(/[,\n]/).map((fasilitas, index) => {
                          const trimmed = fasilitas.trim();
                          return trimmed ? (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-md text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200"
                            >
                              {trimmed}
                            </span>
                          ) : null;
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-500">Belum ada fasilitas umum</p>
                    )}
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dokumentasi (Gambar)
                </label>
                {isEditingInformasiKos ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">
                        Upload Gambar Baru (Bisa multiple)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={onDokumentasiFileChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      {newDokumentasiPreviews.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {newDokumentasiPreviews.map((preview, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={preview}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-32 object-cover rounded-lg border border-gray-300"
                              />
                              <button
                                type="button"
                                onClick={() => onRemoveNewDokumentasi(index)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {newDokumentasiPreviews.length > 0 && (
                        <button
                          type="button"
                          onClick={onUploadDokumentasi}
                          disabled={uploadingDokumentasi}
                          className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 text-sm"
                        >
                          {uploadingDokumentasi ? 'Mengupload...' : 'Upload Gambar'}
                        </button>
                      )}
                    </div>

                    {dokumentasiList.length > 0 && (
                      <div>
                        <label className="block text-sm text-gray-600 mb-2">
                          Gambar Dokumentasi yang Ada
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {dokumentasiList.map((doc) => (
                            <div key={doc.id_dokumentasi} className="relative group">
                              <img
                                src={doc.foto_dokumentasi}
                                alt={doc.deskripsi || 'Dokumentasi'}
                                className="w-full h-32 object-cover rounded-lg border border-gray-300"
                              />
                              <button
                                type="button"
                                onClick={() => onDeleteDokumentasi(doc.id_dokumentasi)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-gray-50 px-4 py-3 rounded-lg">
                    {dokumentasiList.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {dokumentasiList.map((doc) => (
                          <div key={doc.id_dokumentasi} className="relative group">
                            <img
                              src={doc.foto_dokumentasi}
                              alt={doc.deskripsi || 'Dokumentasi'}
                              className="w-full h-32 object-cover rounded-lg border border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => onPreviewImage(doc.foto_dokumentasi)}
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                              <ImageIcon className="text-white opacity-0 group-hover:opacity-100 transition-opacity" size={24} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">Belum ada dokumentasi</p>
                    )}
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Peraturan
                </label>
                {isEditingInformasiKos ? (
                  <div>
                    <textarea
                      value={formDataInformasiKos.peraturan}
                      onChange={(e) => onFormChange('peraturan', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      rows="8"
                      placeholder="Masukkan peraturan kos, setiap baris akan menjadi poin"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tip: Setiap baris akan menjadi poin peraturan. Gunakan angka atau bullet untuk format yang lebih jelas.
                    </p>
                  </div>
                ) : (
                  <div className="bg-gray-50 px-4 py-3 rounded-lg">
                    {informasiKos.peraturan ? (
                      <ul className="list-disc list-inside space-y-2 text-gray-800">
                        {informasiKos.peraturan.split('\n').filter(line => line.trim()).map((line, index) => {
                          const cleanedLine = line.replace(/^[\d.\-\*\•]\s*/, '').trim();
                          return cleanedLine ? (
                            <li key={index} className="text-sm sm:text-base">
                              {cleanedLine}
                            </li>
                          ) : null;
                        })}
                      </ul>
                    ) : (
                      <p className="text-gray-500">Belum ada peraturan</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {isEditingInformasiKos && (
              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Save size={18} />
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
              </div>
            )}
          </form>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <MapPin size={48} className="mx-auto mb-4 text-gray-400" />
            <p>Memuat informasi kos...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InformasiKosTab;



