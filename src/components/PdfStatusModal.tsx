import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertTriangle, Loader, ExternalLink } from 'lucide-react';

interface PdfStatusModalProps {
  status: 'idle' | 'loading' | 'success' | 'error';
  pdfUrl: string | null;
  onClose: () => void;
}

export default function PdfStatusModal({ status, pdfUrl, onClose }: PdfStatusModalProps) {
  const isOpen = status !== 'idle';

  const modalContent = {
    loading: {
      icon: <Loader className="w-12 h-12 text-blue-500 animate-spin" />,
      title: 'PDF Oluşturuluyor',
      message: 'Lütfen bekleyin, raporunuz sunucuda hazırlanıyor...',
      button: null,
    },
    success: {
      icon: <CheckCircle className="w-12 h-12 text-green-500" />,
      title: 'Başarıyla Oluşturuldu',
      message: 'PDF dosyanız hazır. Görüntüleyebilir veya yeni sekmeden indirebilirsiniz.',
      button: (
        // --- KRİTİK DÜZELTME BURADA: onClick={onClose} kaldırıldı. ---
        // Bu linkin tek görevi yeni sekmede PDF'i açmaktır.
        <a
          href={pdfUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
        >
          <ExternalLink className="w-5 h-5 mr-2" />
          PDF'i Görüntüle
        </a>
      ),
    },
    error: {
      icon: <AlertTriangle className="w-12 h-12 text-red-500" />,
      title: 'Hata Oluştu',
      message: 'PDF oluşturulurken bir sunucu hatasıyla karşılaşıldı. Lütfen tekrar deneyin.',
      button: (
        <button
          onClick={onClose}
          className="inline-flex items-center justify-center w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold"
        >
          Kapat
        </button>
      ),
    },
  };

  const currentContent = status !== 'idle' ? modalContent[status] : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-60"
            // Modal, dışına tıklandığında kapanacak ve URL'i temizleyecek.
            onClick={onClose} 
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-8 text-center"
            onClick={(e) => e.stopPropagation()} // İçeriye tıklanınca modalın kapanmasını engelle
          >
            {currentContent && (
              <>
                <div className="mx-auto mb-6 flex items-center justify-center">{currentContent.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{currentContent.title}</h3>
                <p className="text-gray-600 mb-8">{currentContent.message}</p>
                {currentContent.button}
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}