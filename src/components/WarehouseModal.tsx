import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Building, MapPin, FileText, ToggleLeft, ToggleRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Warehouse } from '../types'

interface WarehouseModalProps {
  isOpen: boolean
  onClose: () => void
  warehouse?: Warehouse | null
}

export default function WarehouseModal({ isOpen, onClose, warehouse }: WarehouseModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    is_active: true
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (warehouse) {
      setFormData({
        name: warehouse.name,
        description: warehouse.description || '',
        address: warehouse.address || '',
        is_active: warehouse.is_active
      })
    } else {
      setFormData({
        name: '',
        description: '',
        address: '',
        is_active: true
      })
    }
  }, [warehouse, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const warehouseData = {
        name: formData.name,
        description: formData.description || null,
        address: formData.address || null,
        is_active: formData.is_active,
        updated_at: new Date().toISOString()
      }

      if (warehouse) {
        const { error } = await supabase
          .from('warehouses')
          .update(warehouseData)
          .eq('id', warehouse.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('warehouses')
          .insert([warehouseData])

        if (error) throw error
      }

      onClose()
    } catch (error) {
      console.error('Error saving warehouse:', error)
      alert('Depo kaydedilirken bir hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      address: '',
      is_active: true
    })
    onClose()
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
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {warehouse ? 'Depoyu Düzenle' : 'Yeni Depo Ekle'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Depo bilgilerini eksiksiz doldurun
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-500 hover:bg-white rounded-xl transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building className="w-4 h-4 inline mr-1" />
                  Depo Adı *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                  placeholder="Örn: Ana Depo, Satış Deposu"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FileText className="w-4 h-4 inline mr-1" />
                  Açıklama
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none transition-all duration-200"
                  placeholder="Depo açıklaması"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  Adres
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none transition-all duration-200"
                  placeholder="Depo adresi"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <span className="text-sm font-medium text-gray-700">Aktif Durum</span>
                  <p className="text-xs text-gray-500 mt-1">Depo aktif mi pasif mi?</p>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                  className={`flex items-center transition-colors ${
                    formData.is_active ? 'text-green-600' : 'text-gray-400'
                  }`}
                >
                  {formData.is_active ? (
                    <ToggleRight className="w-8 h-8" />
                  ) : (
                    <ToggleLeft className="w-8 h-8" />
                  )}
                  <span className="ml-2 text-sm">
                    {formData.is_active ? 'Aktif' : 'Pasif'}
                  </span>
                </motion.button>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  İptal
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 text-sm font-medium text-white bg-gradient-to-r from-orange-600 to-amber-600 border border-transparent rounded-lg hover:from-orange-700 hover:to-amber-700 transition-all duration-200 disabled:opacity-50 flex items-center"
                >
                  {loading && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                    />
                  )}
                  {warehouse ? 'Güncelle' : 'Depo Ekle'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}