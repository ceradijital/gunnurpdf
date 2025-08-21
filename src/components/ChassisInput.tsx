// ChassisInput.js (veya .tsx) dosyanızın YENİ ve SON İÇERİĞİ

import React from 'react';

// İhtiyaç duyulmayan tüm doğrulama ve ikon import'ları kaldırıldı.
// formatChassisNumber, girilen değeri otomatik olarak büyük harfe çevirmek gibi
// basit formatlama işlemleri için tutulmuştur. İsterseniz bunu da kaldırabilirsiniz.
import { formatChassisNumber } from '../utils/formatters';

interface ChassisInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean; // Bu prop artık görsel bir etki yaratmıyor.
}

export default function ChassisInput({
  value,
  onChange,
  placeholder = "Şasi numarasını girin",
  className = ""
}: ChassisInputProps) {
  
  // ❌ Doğrulama ile ilgili state ve useEffect kancası tamamen kaldırıldı.

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Değeri formatlayıp üst bileşene gönderir (örn: büyük harf yapar).
    const formattedValue = formatChassisNumber(e.target.value);
    onChange(formattedValue);
  };

  // ❌ getBorderColor ve getIcon gibi koşullu render fonksiyonları kaldırıldı.

  return (
    // KESİN ÇÖZÜM: Tüm doğrulama mantığı, ikonlar, hata mesajları ve kural listeleri
    // JSX içerisinden tamamen temizlendi. Artık sadece basit bir input elemanı var.
    <div className="w-full">
      <input
        type="text"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        // Stil artık doğrulama durumuna göre değişmiyor. Nötr ve statik hale getirildi.
        className={`w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 font-mono text-sm ${className}`}
      />
    </div>
  );
}