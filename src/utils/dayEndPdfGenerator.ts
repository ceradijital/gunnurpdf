// Dosya: generateDayEndPDF.ts

import { DayEndReport } from '../types';

// RENDER.COM'DAKİ SERVİSİNİN ADRESİ
const API_BASE_URL_DAY_END = 'https://gunnur-pdf.onrender.com'; // Aynı adresi kullanıyoruz

export const generateDayEndPDF = async (report: DayEndReport) => {
  try {
    const response = await fetch(`${API_BASE_URL_DAY_END}/api/generate/day-end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ report }), // Sadece rapor verisini gönderiyoruz
    });

    if (!response.ok) throw new Error('Sunucu hatası');

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GunSonu_${report.cashier.name.replace(/\s+/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (error) {
    console.error('Gün sonu PDF oluşturma hatası:', error);
    alert('Gün sonu PDF oluşturulamadı.');
  }
};