import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  ShoppingCart,
  Users,
  Package,
  AlertTriangle,
  DollarSign
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DashboardStats } from '../types'

const StatCard = ({ title, value, icon: Icon, color, change }: {
  title: string
  value: string | number
  icon: React.ElementType
  color: string
  change?: string
}) => (
  <motion.div
    whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}
    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        {change && (
          <p className="text-sm text-green-600 mt-1">
            <TrendingUp className="inline w-4 h-4 mr-1" />
            {change}
          </p>
        )}
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
)

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    todayOrders: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    lowStockProducts: 0,
    totalCustomers: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      
      // Fetch orders
      const { data: orders } = await supabase
        .from('orders')
        .select('*')
      
      const { data: todayOrders } = await supabase
        .from('orders')
        .select('*')
        .gte('created_at', today)
      
      // Fetch customers
      const { data: customers } = await supabase
        .from('customers')
        .select('*')
      
      // Fetch low stock products
      const { data: lowStockProducts } = await supabase
        .from('products')
        .select('*')
        .lt('stock_quantity', 10)

      const totalRevenue = orders?.reduce((sum, order) => sum + order.total_amount, 0) || 0
      const todayRevenue = todayOrders?.reduce((sum, order) => sum + order.total_amount, 0) || 0

      setStats({
        totalOrders: orders?.length || 0,
        todayOrders: todayOrders?.length || 0,
        totalRevenue,
        todayRevenue,
        lowStockProducts: lowStockProducts?.length || 0,
        totalCustomers: customers?.length || 0
      })
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            İşletmenizin genel durumunu takip edin
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <p className="text-sm text-gray-500">
            Son güncelleme: {new Date().toLocaleString('tr-TR')}
          </p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Toplam Sipariş"
          value={stats.totalOrders}
          icon={ShoppingCart}
          color="bg-blue-500"
          change="+12% bu ay"
        />
        <StatCard
          title="Bugünkü Siparişler"
          value={stats.todayOrders}
          icon={TrendingUp}
          color="bg-green-500"
        />
        <StatCard
          title="Toplam Gelir"
          value={`₺${stats.totalRevenue.toLocaleString('tr-TR')}`}
          icon={DollarSign}
          color="bg-purple-500"
          change="+8% bu ay"
        />
        <StatCard
          title="Bugünkü Gelir"
          value={`₺${stats.todayRevenue.toLocaleString('tr-TR')}`}
          icon={DollarSign}
          color="bg-emerald-500"
        />
        <StatCard
          title="Toplam Müşteri"
          value={stats.totalCustomers}
          icon={Users}
          color="bg-indigo-500"
          change="+5% bu ay"
        />
        <StatCard
          title="Düşük Stoklu Ürünler"
          value={stats.lowStockProducts}
          icon={AlertTriangle}
          color="bg-red-500"
        />
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
      >
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Hızlı İşlemler</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="p-4 text-left border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all"
          >
            <Package className="w-8 h-8 text-blue-500 mb-2" />
            <h3 className="font-medium text-gray-900">Yeni Ürün Ekle</h3>
            <p className="text-sm text-gray-500 mt-1">Stokta yeni ürün tanımla</p>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="p-4 text-left border border-gray-200 rounded-lg hover:border-green-300 hover:bg-green-50 transition-all"
          >
            <Users className="w-8 h-8 text-green-500 mb-2" />
            <h3 className="font-medium text-gray-900">Yeni Müşteri</h3>
            <p className="text-sm text-gray-500 mt-1">Müşteri kaydı oluştur</p>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="p-4 text-left border border-gray-200 rounded-lg hover:border-purple-300 hover:bg-purple-50 transition-all"
          >
            <ShoppingCart className="w-8 h-8 text-purple-500 mb-2" />
            <h3 className="font-medium text-gray-900">Yeni Sipariş</h3>
            <p className="text-sm text-gray-500 mt-1">Sipariş oluştur ve takip et</p>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="p-4 text-left border border-gray-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-all"
          >
            <DollarSign className="w-8 h-8 text-indigo-500 mb-2" />
            <h3 className="font-medium text-gray-900">Gün Sonu</h3>
            <p className="text-sm text-gray-500 mt-1">Kasa durumunu kontrol et</p>
          </motion.button>
        </div>
      </motion.div>
    </div>
  )
}