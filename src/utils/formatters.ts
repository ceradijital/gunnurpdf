// Türk Lirası formatlaması için yardımcı fonksiyonlar

export const formatCurrency = (amount: number): string => {
  return amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

export const parseCurrency = (value: string): number => {
  // Türkçe sayı formatını parse et
  const cleanValue = value.replace(/[^\d,-]/g, '').replace(',', '.')
  return parseFloat(cleanValue) || 0
}

export const formatCurrencyInput = (value: string): string => {
  // Input için format
  const number = parseCurrency(value)
  return number.toFixed(2)
}

// Şasi numarası doğrulaması
export const validateChassisNumber = (chassis: string): { isValid: boolean; error?: string } => {
  if (!chassis) {
    return { isValid: false, error: 'Şasi numarası gereklidir' }
  }

  if (chassis.length !== 17) {
    return { isValid: false, error: 'Şasi numarası 17 karakter olmalıdır' }
  }

  // I, O, Q, U, Z karakterleri kullanılamaz
  const invalidChars = /[IOQUZ]/gi
  if (invalidChars.test(chassis)) {
    return { isValid: false, error: 'Şasi numarasında I, O, Q, U, Z karakterleri kullanılamaz' }
  }

  // Sadece harf ve rakam olmalı
  const validPattern = /^[A-HJ-NPR-TVW-Y0-9]{17}$/i
  if (!validPattern.test(chassis)) {
    return { isValid: false, error: 'Geçersiz şasi numarası formatı' }
  }

  return { isValid: true }
}

export const formatChassisNumber = (value: string): string => {
  // Büyük harfe çevir ve geçersiz karakterleri kaldır
  return value.toUpperCase().replace(/[^A-HJ-NPR-TVW-Y0-9]/g, '').slice(0, 17)
}

// T.C. Kimlik Numarası doğrulaması
export const validateTCIdentityNumber = (tc: string): { isValid: boolean; error?: string } => {
  if (!tc) {
    return { isValid: false, error: 'T.C. Kimlik Numarası zorunludur' }
  }
  
  tc = String(tc);
  if (!/^[0-9]{11}$/.test(tc)) {
      return { isValid: false, error: 'T.C. Kimlik Numarası 11 rakamdan oluşmalıdır' };
  }

  const digits = tc.split('').map(Number);
  
  if (digits[0] === 0) {
      return { isValid: false, error: 'T.C. Kimlik Numarası 0 ile başlayamaz' };
  }
  
  if (digits[10] % 2 !== 0) {
      return { isValid: false, error: 'T.C. Kimlik Numarasının son hanesi çift olmalıdır' };
  }

  const sumFirst10 = digits.slice(0, 10).reduce((a, b) => a + b, 0);
  if (sumFirst10 % 10 !== digits[10]) {
      return { isValid: false, error: 'Geçersiz T.C. Kimlik Numarası (11. hane kontrolü)' };
  }

  const sumOdd = (digits[0] + digits[2] + digits[4] + digits[6] + digits[8]) * 7;
  const sumEven = (digits[1] + digits[3] + digits[5] + digits[7]); // 9 ile çarpma kuralı her zaman doğru olmayabilir, daha temel kurallar kullanıldı.
  
  if ((sumOdd - sumEven) % 10 !== digits[9]) {
      return { isValid: false, error: 'Geçersiz T.C. Kimlik Numarası (10. hane kontrolü)' };
  }

  return { isValid: true };
}


// Seri Numarası doğrulaması
export const validateTCSerialNumber = (serial: string): { isValid: boolean; error?: string } => {
    if (!serial) {
        return { isValid: false, error: 'Seri Numarası zorunludur' };
    }
    // Format: 1 Harf, 2 Rakam, 1 Harf, 5 Rakam (Toplam 9 karakter)
    // Örnek: A12B34567
    const validPattern = /^[A-Z][0-9]{2}[A-Z][0-9]{5}$/i;
    if (!validPattern.test(serial.replace(/\s/g, ''))) {
        return { isValid: false, error: 'Geçersiz Seri Numarası formatı (Örn: A12B34567)' };
    }
    return { isValid: true };
}


// İndirim hesaplaması
export const calculateDiscount = (originalPrice: number, discount: { type: 'percentage' | 'fixed_amount'; value: number }): number => {
  if (discount.type === 'percentage') {
    return (originalPrice * discount.value) / 100
  } else {
    return Math.min(discount.value, originalPrice) // İndirim asıl fiyattan fazla olamaz
  }
}

export const calculateDiscountedPrice = (originalPrice: number, discount: { type: 'percentage' | 'fixed_amount'; value: number }): number => {
  const discountAmount = calculateDiscount(originalPrice, discount)
  return Math.max(0, originalPrice - discountAmount)
}