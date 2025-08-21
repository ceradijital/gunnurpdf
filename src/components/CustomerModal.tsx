import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Phone, Mail, MapPin, CreditCard, AlertCircle, Calendar } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Customer } from '../types'
import { validateTCIdentityNumber, validateTCSerialNumber } from '../utils/formatters'

interface CustomerModalProps {
  isOpen: boolean
  onClose: () => void
  customer?: Customer | null
}

export default function CustomerModal({ isOpen, onClose, customer }: CustomerModalProps) {
  // --- DEĞİŞİKLİK 1: State'e birth_date eklendi ---
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    address: '',
    tc_identity: '',
    tc_serial: '',
    birth_date: '' // Doğum tarihi state'i eklendi
  })
  const [loading, setLoading] = useState(false)
  // --- DEĞİŞİKLİK 2: Hata state'i genişletildi ---
  const [errors, setErrors] = useState<{ tc_identity?: string; tc_serial?: string; birth_date?: string }>({})

  useEffect(() => {
    if (customer) {
      setFormData({
        first_name: customer.first_name,
        last_name: customer.last_name,
        phone: customer.phone,
        email: customer.email || '',
        address: customer.address || '',
        tc_identity: customer.tc_identity || '',
        tc_serial: customer.tc_serial || '',
        // --- DEĞİŞİKLİK 3: Düzenleme için doğum tarihi ayarlandı ---
        // Supabase'den gelen tarih (YYYY-MM-DDTHH:mm:ss) formatını input'un istediği (YYYY-MM-DD) formatına çeviriyoruz.
        birth_date: customer.birth_date ? customer.birth_date.slice(0, 10) : ''
      })
    } else {
      // Formu sıfırla
      setFormData({
        first_name: '',
        last_name: '',
        phone: '',
        email: '',
        address: '',
        tc_identity: '',
        tc_serial: '',
        birth_date: ''
      })
    }
    setErrors({})
  }, [customer, isOpen])

  const handleTcChange = (value: string) => {
    const numericValue = value.replace(/\D/g, '').slice(0, 11)
    setFormData({ ...formData, tc_identity: numericValue })
  }
  
  const handleSerialChange = (value: string) => {
    const upperValue = value.toUpperCase().replace(/\s/g, '').slice(0, 9);
    setFormData({ ...formData, tc_serial: upperValue });
  }

  const validateForm = () => {
    // --- DEĞİŞİKLİK 4: Doğum tarihi validasyonu eklendi ---
    const newErrors: { tc_identity?: string; tc_serial?: string; birth_date?: string } = {};
    
    if (!formData.birth_date) {
      newErrors.birth_date = 'Doğum tarihi zorunludur.';
    }

    const tcValidation = validateTCIdentityNumber(formData.tc_identity);
    if (!tcValidation.isValid) {
      newErrors.tc_identity = tcValidation.error;
    }

    const serialValidation = validateTCSerialNumber(formData.tc_serial);
    if (!serialValidation.isValid) {
      newErrors.tc_serial = serialValidation.error;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return;
    }

    setLoading(true)

    try {
      // --- DEĞİŞİKLİK 5: Gönderilen veriye birth_date eklendi ---
      const customerData = {
        ...formData,
        email: formData.email || null,
        address: formData.address || null,
        birth_date: formData.birth_date, // Doğum tarihi verisi eklendi
        updated_at: new Date().toISOString()
      }

      if (customer) {
        const { error } = await supabase
          .from('customers')
          .update(customerData)
          .eq('id', customer.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('customers')
          .insert([customerData])

        if (error) throw error
      }

      onClose()
    } catch (error) {
      console.error('Error saving customer:', error)
      alert('Müşteri kaydedilirken bir hata oluştu')
    } finally {
      setLoading(false)
    }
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
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
          >
            <div className="flex items-center justify-between p-8 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {customer ? 'Müşteriyi Düzenle' : 'Yeni Müşteri Ekle'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Müşteri bilgilerini eksiksiz doldurun
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-3 text-gray-400 hover:text-gray-500 hover:bg-white rounded-xl transition-all duration-200"
              >
                <X className="w-6 h-6" />
              </motion.button>
            </div>

            <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
              <form onSubmit={handleSubmit} className="p-8 space-y-8">
                {/* Personal Information */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
                    <User className="w-5 h-5 mr-2 text-green-600" />
                    Kişisel Bilgiler
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ad *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                        placeholder="Adı girin"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Soyad *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.last_name}
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                        placeholder="Soyadı girin"
                      />
                    </div>

                    {/* --- DEĞİŞİKLİK 6: Doğum tarihi input alanı eklendi --- */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Calendar className="w-4 h-4 inline mr-1" />
                        Doğum Tarihi *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.birth_date}
                        onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 ${errors.birth_date ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`}
                      />
                      {errors.birth_date && (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xs text-red-600 mt-2 flex items-center"
                        >
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {errors.birth_date}
                        </motion.p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Phone className="w-4 h-4 inline mr-1" />
                        Telefon *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                        placeholder="05XX XXX XX XX"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Mail className="w-4 h-4 inline mr-1" />
                        E-posta
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                        placeholder="ornek@email.com"
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      Adres
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none transition-all duration-200"
                      placeholder="Tam adres bilgisini girin"
                    />
                  </div>
                </div>

                {/* Identity Information */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
                    <CreditCard className="w-5 h-5 mr-2 text-blue-600" />
                    Kimlik Bilgileri (Zorunlu)
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        T.C. Kimlik No *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.tc_identity}
                        onChange={(e) => handleTcChange(e.target.value)}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 ${errors.tc_identity ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
                        placeholder="11 Haneli T.C. Kimlik No"
                        maxLength={11}
                      />
                      {errors.tc_identity && (
                        <motion.p 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xs text-red-600 mt-2 flex items-center"
                        >
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {errors.tc_identity}
                        </motion.p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Seri No *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.tc_serial}
                        onChange={(e) => handleSerialChange(e.target.value)}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 ${errors.tc_serial ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
                        placeholder="A12B34567"
                        maxLength={9}
                      />
                        {errors.tc_serial && (
                        <motion.p 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xs text-red-600 mt-2 flex items-center"
                        >
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {errors.tc_serial}
                        </motion.p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="px-6 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    İptal
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="px-8 py-3 text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 border border-transparent rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 flex items-center"
                  >
                    {loading && (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                      />
                    )}
                    {customer ? 'Güncelle' : 'Müşteri Ekle'}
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
