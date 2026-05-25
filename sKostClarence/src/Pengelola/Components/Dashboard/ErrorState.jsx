import React from 'react';

export const ErrorState = ({ error }) => {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 rounded-lg p-4 mb-4">
          <p className="font-semibold mb-2">Error:</p>
          <p>{error}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
        >
          Muat Ulang
        </button>
      </div>
    </div>
  );
};

