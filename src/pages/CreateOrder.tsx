import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import CreateOrderModal from '../components/CreateOrderModal'

export default function CreateOrder() {
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(true)

  const handleModalClose = () => {
    setShowModal(false)
    navigate('/orders')
  }

  const handleOrderSuccess = (orderId: string) => {
    setShowModal(false)
    navigate(`/orders/${orderId}`)
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center space-x-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/orders')}
            className="p-3 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Yeni Sipariş Oluştur</h1>
            <p className="text-sm text-gray-500 mt-1">Step-by-step sipariş oluşturma süreci</p>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Sipariş Oluştur
        </motion.button>
      </motion.div>

      <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sipariş Oluşturma</h2>
          <p className="text-gray-500 mb-6">
            Yeni sipariş oluşturmak için step-by-step süreci başlatın
          </p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowModal(true)}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Sipariş Oluşturmaya Başla
          </motion.button>
        </div>
      </div>

      <CreateOrderModal
        isOpen={showModal}
        onClose={handleModalClose}
        onSuccess={handleOrderSuccess}
      />
    </div>
  )
}