import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, Trash2, CreditCard, DollarSign, Calculator, Banknote } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Order, PaymentMethod, Bank } from '../types'

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  order: Order
  onPaymentAdded: () => void
}

interface PaymentForm {
  payment_method: string
  amount: string
  description: string
  bank_id?: string | null
}

export default function PaymentModal({ isOpen, onClose, order, onPaymentAdded }: PaymentModalProps) {
  const [paymentItems, setPaymentItems] = useState<PaymentForm[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [loading, setLoading] = useState(false)

  // Modal her açıldığında veya order değiştiğinde başlangıç verilerini sıfırla ve çek
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const { data: methodsData, error: methodsError } = await supabase
          .from('payment_methods')
          .select('*')
          .eq('is_active', true)
          .order('sort_order');
        if (methodsError) throw methodsError;
        
        const { data: banksData, error: banksError } = await supabase
          .from('banks')
          .select('*')
          .eq('is_active', true)
          .order('name');
        if (banksError) throw banksError;

        setPaymentMethods(methodsData || []);
        setBanks(banksData || []);
        
        // Modal açıldığında her zaman tek bir boş ödeme satırıyla başla
        const defaultMethod = methodsData && methodsData.length > 0 ? methodsData[0].code : '';
        setPaymentItems([{ payment_method: defaultMethod, amount: '', description: '', bank_id: null }]);

      } catch (error) {
        console.error('Error fetching initial data:', error);
      }
    };

    if (isOpen) {
      fetchInitialData();
    }
  }, [isOpen, order]);


  const addPaymentItem = () => {
    const defaultMethodCode = paymentMethods.length > 0 ? paymentMethods[0].code : '';
    setPaymentItems(prevItems => [...prevItems, { payment_method: defaultMethodCode, amount: '', description: '', bank_id: null }])
  }

  const removePaymentItem = (index: number) => {
    if (paymentItems.length > 1) {
      setPaymentItems(prevItems => prevItems.filter((_, i) => i !== index))
    }
  }

  const updatePaymentItem = (index: number, field: keyof PaymentForm, value: string | null) => {
    const updated = [...paymentItems]
    const currentItem = { ...updated[index] };
    (currentItem as any)[field] = value;

    if (field === 'payment_method' && value !== 'credit_card') {
      currentItem.bank_id = null;
    }

    updated[index] = currentItem;
    setPaymentItems(updated);
  }

  const getTotalPayment = () => {
    // Sayısal dönüşümde NaN (Not-a-Number) olasılığına karşı daha güvenli bir hesaplama
    return paymentItems.reduce((sum, item) => {
        const amount = parseFloat(item.amount);
        return sum + (isNaN(amount) ? 0 : amount);
    }, 0);
  }

  const getNewRemainingAmount = () => {
    return Math.max(0, order.remaining_amount - getTotalPayment());
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log("--- Ödeme İşlemi Başladı ---");
    console.log("Mevcut Ödeme Kalemleri (UI State):", paymentItems);

    const validPaymentItems = paymentItems.filter(item => {
        const amount = parseFloat(item.amount);
        return !isNaN(amount) && amount > 0;
    });

    if (validPaymentItems.length === 0) {
      alert('Lütfen geçerli bir ödeme tutarı giriniz.');
      return;
    }

    const totalPayment = validPaymentItems.reduce((sum, item) => sum + parseFloat(item.amount), 0);
    
    console.log("Geçerli Ödeme Kalemleri:", validPaymentItems);
    console.log("Hesaplanan Toplam Ödeme:", totalPayment);
    console.log("Siparişin Kalan Tutarı:", order.remaining_amount);

    if (totalPayment > order.remaining_amount + 0.01) { // Kuruş farkları için küçük bir tolerans
      alert('Ödeme tutarı kalan borçtan fazla olamaz.');
      return;
    }

    setLoading(true);

    try {
      const paymentItemsData = validPaymentItems.map(item => {
        const methodLabel = paymentMethods.find(m => m.code === item.payment_method)?.name || item.payment_method;
        let finalDescription = item.description || `${methodLabel} ödemesi`;
        
        if (item.payment_method === 'credit_card' && item.bank_id) {
            const bankName = banks.find(b => b.id === item.bank_id)?.name;
            if (bankName) {
                finalDescription = item.description || `${bankName} Kredi Kartı ödemesi`;
            }
        }
        
        return {
          order_id: order.id,
          payment_method: item.payment_method,
          amount: parseFloat(item.amount),
          description: finalDescription,
          bank_id: item.payment_method === 'credit_card' ? item.bank_id : null,
        }
      });

      console.log("Veritabanına Gönderilecek Ödeme Kayıtları:", paymentItemsData);

      const { error: paymentItemsError } = await supabase
        .from('payment_items')
        .insert(paymentItemsData);

      if (paymentItemsError) throw paymentItemsError;

      for (const item of paymentItemsData) {
        const { error: transactionError } = await supabase
          .from('transactions')
          .insert([{
            type: 'income',
            amount: item.amount,
            description: `${item.description} - Sipariş #${order.id.slice(0, 8)}`,
            payment_method: item.payment_method,
            order_id: order.id,
            bank_id: item.bank_id
          }]);
        if (transactionError) throw transactionError;
      }

      const newPaidAmount = order.paid_amount + totalPayment;
      const newRemainingAmount = order.total_amount - newPaidAmount;

      console.log("Sipariş Güncelleme Verileri:", {
          paid_amount: newPaidAmount,
          remaining_amount: newRemainingAmount,
      });

      const { error: orderError } = await supabase
        .from('orders')
        .update({
          paid_amount: newPaidAmount,
          remaining_amount: newRemainingAmount,
          status: newRemainingAmount <= 0.01 ? 'completed' : order.status,
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      if (orderError) throw orderError;

      alert('Ödeme başarıyla kaydedildi!');
      console.log("--- Ödeme İşlemi Başarıyla Bitti ---");
      onPaymentAdded();
      handleClose();

    } catch (error) {
      console.error('Ödeme kaydedilirken bir hata oluştu:', error);
      alert('Ödeme kaydedilirken bir hata oluştu. Lütfen konsol kayıtlarını kontrol edin.');
      console.log("--- Ödeme İşlemi Hatayla Sonuçlandı ---");
    } finally {
      setLoading(false);
    }
  }

  const handleClose = () => {
    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between p-8 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Ödeme Ekle</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Sipariş #{order.id.slice(0, 8)} - Kalan Borç: ₺{order.remaining_amount.toLocaleString('tr-TR')}
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                className="p-3 text-gray-400 hover:text-gray-500 hover:bg-white rounded-xl transition-all duration-200"
              >
                <X className="w-6 h-6" />
              </motion.button>
            </div>

            <div className="overflow-y-auto flex-grow">
              <form onSubmit={handleSubmit} className="p-8">
                <div className="space-y-6">
                  <div className="bg-blue-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <CreditCard className="w-5 h-5 mr-2 text-blue-600" />
                      Ödeme Detayları
                    </h3>

                    {paymentItems.map((item, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-lg p-4 mb-4 border border-gray-200"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium text-gray-900">Ödeme {index + 1}</h4>
                          {paymentItems.length > 1 && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              type="button"
                              onClick={() => removePaymentItem(index)}
                              className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </motion.button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Ödeme Yöntemi
                            </label>
                            <select
                              value={item.payment_method}
                              onChange={(e) => updatePaymentItem(index, 'payment_method', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              <option value="" disabled>Seçiniz...</option>
                              {paymentMethods.map(method => (
                                <option key={method.id} value={method.code}>
                                  {method.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Tutar (₺)
                            </label>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={item.amount}
                              onChange={(e) => updatePaymentItem(index, 'amount', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="0.00"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Açıklama
                            </label>
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => updatePaymentItem(index, 'description', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="Ödeme açıklaması"
                            />
                          </div>
                        </div>
                        
                        {item.payment_method === 'credit_card' && (
                          <div className="mt-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              <Banknote className="w-4 h-4 inline mr-1" />
                              Banka Seçin
                            </label>
                            <select
                              value={item.bank_id || ''}
                              onChange={(e) => updatePaymentItem(index, 'bank_id', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              <option value="">Banka Seçin</option>
                              {banks.map(bank => (
                                <option key={bank.id} value={bank.id}>{bank.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </motion.div>
                    ))}

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={addPaymentItem}
                      className="w-full p-3 border-2 border-dashed border-blue-300 rounded-lg text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 flex items-center justify-center"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Başka Ödeme Yöntemi Ekle
                    </motion.button>
                  </div>

                  {/* Ödeme Özeti */}
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Calculator className="w-5 h-5 mr-2 text-purple-600" />
                      Ödeme Özeti
                    </h3>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Mevcut Kalan Borç:</span>
                        <span className="text-lg font-medium text-gray-900">₺{order.remaining_amount.toLocaleString('tr-TR')}</span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Toplam Ödeme:</span>
                        <span className="text-lg font-medium text-blue-600">₺{getTotalPayment().toLocaleString('tr-TR')}</span>
                      </div>
                      
                      <div className="pt-3 border-t border-purple-200">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">Yeni Kalan Borç:</span>
                          <span className={`text-xl font-bold ${getNewRemainingAmount() === 0 ? 'text-green-600' : 'text-red-600'}`}>
                            ₺{getNewRemainingAmount().toLocaleString('tr-TR')}
                          </span>
                        </div>
                        {getNewRemainingAmount() === 0 && getTotalPayment() > 0 && (
                          <p className="text-sm text-green-600 mt-2 flex items-center">
                            <DollarSign className="w-4 h-4 mr-1" />
                            Bu ödeme ile sipariş tamamen ödenmiş olacak!
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-8 mt-8 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={loading}
                    className="px-6 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    İptal
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading || getTotalPayment() <= 0}
                    className="px-8 py-3 text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 border border-transparent rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 flex items-center"
                  >
                    {loading && (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                      />
                    )}
                    <CreditCard className="w-4 h-4 mr-2" />
                    Ödemeyi Kaydet
                  </motion.button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}