import React, { useState } from 'react';

/**
 * Helper function untuk mendapatkan inisial dari nama
 */
export const getInitials = (name) => {
  if (!name) return '?';
  const words = name.trim().split(' ');
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

/**
 * Komponen Avatar dengan fallback ke inisial
 */
export const Avatar = ({ src, name, size = 40, className = '' }) => {
  const initials = getInitials(name);
  const [imageError, setImageError] = useState(false);
  
  const sizeStyle = {
    width: `${size}px`,
    height: `${size}px`,
    fontSize: `${size * 0.4}px`
  };
  
  return (
    <div 
      className={`rounded-full flex items-center justify-center font-semibold text-white bg-gradient-to-br from-blue-500 to-purple-600 ${className}`}
      style={sizeStyle}
    >
      {src && !imageError ? (
        <img 
          src={src} 
          alt={name || 'User'} 
          className="rounded-full object-cover w-full h-full"
          onError={() => setImageError(true)}
        />
      ) : (
        <span style={sizeStyle} className="flex items-center justify-center">
          {initials}
        </span>
      )}
    </div>
  );
};

