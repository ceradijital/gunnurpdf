import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DollarSign, TrendingUp, TrendingDown, Calendar, Download, Plus, CreditCard, Building2, Settings, ArrowRightLeft, History, AlertTriangle, FileText, Filter } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Transaction, Cashier, DayEndReport, CashierTransfer } from '../types'
import { generateDayEndPDF } from '../utils/pdfGenerator'
import ConfirmationModal from '../components/ConfirmationModal'

export default function CashRegister() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [cashiers, setCashiers] = useState<Cashier[]>([])
  const [transfers, setTransfers] = useState<CashierTransfer[]>([])
  const [dayEndReports, setDayEndReports] = useState<CashierTransfer[]>([])
  const [selectedCashier, setSelectedCashier] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showModal, setShowModal] = useState(false)
  const [showCashierModal, setShowCashierModal] = useState(false)
  const [showEndDayModal, setShowEndDayModal] = useState(false)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [endDayLoading, setEndDayLoading] = useState(false)
  const [targetCashier, setTargetCashier] = useState<string>('')
  const [activeTab, setActiveTab] = useState<'current' | 'reports'>('current')
  const [reportDateRange, setReportDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 gün önce
    endDate: new Date().toISOString().split('T')[0]
  })
  
  const [transactionForm, setTransactionForm] = useState({
    type: 'income' as 'income' | 'expense',
    amount: '',
    description: '',
    payment_method: 'cash'
  })
  
  const [cashierForm, setCashierForm] = useState({
    name: '',
    description: ''
  })

  const [transferForm, setTransferForm] = useState({
    to_cashier_id: '',
    amount: '',
    description: ''
  })

  useEffect(() => {
    fetchCashiers()
  }, [])

  useEffect(() => {
    if (selectedCashier) {
      fetchTransactions()
      fetchTransfers()
    }
  }, [selectedDate, selectedCashier])

  useEffect(() => {
    fetchDayEndReports()
  }, [reportDateRange])

  const fetchCashiers = async () => {
    try {
      const { data, error } = await supabase
        .from('cashiers')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      
      setCashiers(data || [])
      
      if (data && data.length > 0) {
        // Moyepar Satış kasasını varsayılan olarak seç
        const moyeparKasa = data.find(c => c.name === 'Moyepar Satış')
        const gunnurKasa = data.find(c => c.name === 'Günnur Ana Kasa')
        
        if (moyeparKasa) {
          setSelectedCashier(moyeparKasa.id)
        } else {
          setSelectedCashier(data[0].id)
        }
        
        if (gunnurKasa) {
          setTargetCashier(gunnurKasa.id)
        }
      } else {
        // Eğer kasa yoksa varsayılan kasaları oluştur
        await createDefaultCashiers()
      }
    } catch (error) {
      console.error('Error fetching cashiers:', error)
    } finally {
      setLoading(false)
    }
  }

  const createDefaultCashiers = async () => {
    try {
      const { data, error } = await supabase
        .from('cashiers')
        .insert([
          { name: 'Moyepar Satış', description: 'Ana satış kasası - tüm sipariş işlemleri burada', is_active: true, balance: 0 },
          { name: 'Günnur Ana Kasa', description: 'Merkez ana kasa - gün sonu transferleri', is_active: true, balance: 0 }
        ])
        .select()

      if (error) throw error

      if (data && data.length > 0) {
        setCashiers(data)
        setSelectedCashier(data[0].id) // Moyepar Satış
        setTargetCashier(data[1].id) // Günnur Ana Kasa
      }
    } catch (error) {
      console.error('Error creating default cashiers:', error)
    }
  }

  const fetchTransactions = async () => {
    if (!selectedCashier) return

    try {
      const startDate = selectedDate + 'T00:00:00.000Z'
      const endDate = selectedDate + 'T23:59:59.999Z'

      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('cashier_id', selectedCashier)
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false })

      if (error) throw error
      
      setTransactions(data || [])
    } catch (error) {
      console.error('Error fetching transactions:', error)
    }
  }

  const fetchTransfers = async () => {
    if (!selectedCashier) return

    try {
      const startDate = selectedDate + 'T00:00:00.000Z'
      const endDate = selectedDate + 'T23:59:59.999Z'

      const { data, error } = await supabase
        .from('cashier_transfers')
        .select(`
          *,
          from_cashier:from_cashier_id(name),
          to_cashier:to_cashier_id(name)
        `)
        .or(`from_cashier_id.eq.${selectedCashier},to_cashier_id.eq.${selectedCashier}`)
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false })

      if (error) throw error
      
      setTransfers(data || [])
    } catch (error) {
      console.error('Error fetching transfers:', error)
    }
  }

  const fetchDayEndReports = async () => {
    try {
      const startDate = reportDateRange.startDate + 'T00:00:00.000Z'
      const endDate = reportDateRange.endDate + 'T23:59:59.999Z'

      const { data, error } = await supabase
        .from('cashier_transfers')
        .select(`
          *,
          from_cashier:from_cashier_id(name),
          to_cashier:to_cashier_id(name)
        `)
        .eq('transfer_type', 'end_of_day')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false })

      if (error) throw error
      
      setDayEndReports(data || [])
    } catch (error) {
      console.error('Error fetching day end reports:', error)
    }
  }

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedCashier) {
      alert('Lütfen önce bir kasa seçin')
      return
    }
    
    try {
      const { error } = await supabase
        .from('transactions')
        .insert([{
          type: transactionForm.type,
          amount: parseFloat(transactionForm.amount),
          description: transactionForm.description,
          payment_method: transactionForm.payment_method,
          cashier_id: selectedCashier
        }])

      if (error) throw error

      // Kasa bakiyesini güncelle
      const currentCashier = cashiers.find(c => c.id === selectedCashier)
      if (currentCashier) {
        const balanceChange = transactionForm.type === 'income' 
          ? parseFloat(transactionForm.amount)
          : -parseFloat(transactionForm.amount)
        
        await supabase
          .from('cashiers')
          .update({ 
            balance: currentCashier.balance + balanceChange,
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedCashier)
      }

      setTransactionForm({
        type: 'income',
        amount: '',
        description: '',
        payment_method: 'cash'
      })
      setShowModal(false)
      fetchTransactions()
      fetchCashiers()
    } catch (error) {
      console.error('Error adding transaction:', error)
      alert('İşlem eklenirken bir hata oluştu')
    }
  }

  const handleAddCashier = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const { error } = await supabase
        .from('cashiers')
        .insert([{
          name: cashierForm.name,
          description: cashierForm.description,
          is_active: true,
          balance: 0
        }])

      if (error) throw error

      setCashierForm({ name: '', description: '' })
      setShowCashierModal(false)
      fetchCashiers()
    } catch (error) {
      console.error('Error adding cashier:', error)
      alert('Kasa eklenirken bir hata oluştu')
    }
  }

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedCashier || !transferForm.to_cashier_id) {
      alert('Kaynak ve hedef kasa seçilmelidir')
      return
    }

    if (selectedCashier === transferForm.to_cashier_id) {
      alert('Aynı kasaya transfer yapılamaz')
      return
    }

    const transferAmount = parseFloat(transferForm.amount)
    const currentCashier = cashiers.find(c => c.id === selectedCashier)
    
    if (!currentCashier || currentCashier.balance < transferAmount) {
      alert('Yetersiz bakiye')
      return
    }

    try {
      // Transfer kaydı oluştur
      const { data: transferData, error: transferError } = await supabase
        .from('cashier_transfers')
        .insert([{
          from_cashier_id: selectedCashier,
          to_cashier_id: transferForm.to_cashier_id,
          amount: transferAmount,
          description: transferForm.description,
          transfer_type: 'manual'
        }])
        .select()
        .single()

      if (transferError) throw transferError

      // Kaynak kasadan düş
      await supabase
        .from('cashiers')
        .update({ 
          balance: currentCashier.balance - transferAmount,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedCashier)

      // Hedef kasaya ekle
      const targetCashierData = cashiers.find(c => c.id === transferForm.to_cashier_id)
      if (targetCashierData) {
        await supabase
          .from('cashiers')
          .update({ 
            balance: targetCashierData.balance + transferAmount,
            updated_at: new Date().toISOString()
          })
          .eq('id', transferForm.to_cashier_id)
      }

      // Transaction kayıtları oluştur
      await supabase
        .from('transactions')
        .insert([
          {
            type: 'expense',
            amount: transferAmount,
            description: `Transfer: ${transferForm.description}`,
            payment_method: 'bank_transfer',
            cashier_id: selectedCashier,
            transfer_id: transferData.id
          },
          {
            type: 'income',
            amount: transferAmount,
            description: `Transfer alındı: ${transferForm.description}`,
            payment_method: 'bank_transfer',
            cashier_id: transferForm.to_cashier_id,
            transfer_id: transferData.id
          }
        ])

      setTransferForm({ to_cashier_id: '', amount: '', description: '' })
      setShowTransferModal(false)
      fetchTransactions()
      fetchTransfers()
      fetchCashiers()
      
      alert('Transfer başarıyla tamamlandı!')
    } catch (error) {
      console.error('Error processing transfer:', error)
      alert('Transfer işlemi sırasında bir hata oluştu')
    }
  }

  const checkDayCanEnd = () => {
    // Gün sonu yapabilmek için kontroller
    if (!selectedCashier || !targetCashier) {
      return { canEnd: false, reason: 'Kaynak ve hedef kasa seçilmelidir' }
    }

    if (selectedCashier === targetCashier) {
      return { canEnd: false, reason: 'Aynı kasaya gün sonu transferi yapılamaz' }
    }

    // O gün hiç işlem yoksa gün sonu yapılmasın
    if (transactions.length === 0) {
      return { canEnd: false, reason: 'Bu tarihte hiç işlem olmadığı için gün sonu yapılamaz' }
    }

    // Sadece nakit işlemlerini kontrol et
    const cashTransactions = transactions.filter(t => t.payment_method === 'cash')
    if (cashTransactions.length === 0) {
      return { canEnd: false, reason: 'Bu tarihte nakit işlem olmadığı için gün sonu yapılamaz' }
    }

    const cashNet = cashTransactions.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0)
    
    if (cashNet <= 0) {
      return { canEnd: false, reason: 'Transfer edilecek nakit bulunmuyor' }
    }

    // O gün zaten gün sonu yapılmış mı kontrol et
    const todayTransfers = transfers.filter(t => t.transfer_type === 'end_of_day')
    if (todayTransfers.length > 0) {
      return { canEnd: false, reason: 'Bu tarih için zaten gün sonu işlemi yapılmış' }
    }

    return { canEnd: true, reason: '' }
  }

  const handleEndOfDay = async () => {
    const checkResult = checkDayCanEnd()
    if (!checkResult.canEnd) {
      alert(checkResult.reason)
      return
    }

    setEndDayLoading(true)
    
    try {
      const currentCashier = cashiers.find(c => c.id === selectedCashier)
      const targetCashierData = cashiers.find(c => c.id === targetCashier)
      
      if (!currentCashier || !targetCashierData) return

      // Sadece nakit işlemlerini transfer et
      const cashTransactions = transactions.filter(t => t.payment_method === 'cash')
      const cashNet = cashTransactions.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0)

      // Gün sonu transfer kaydı oluştur
      const { data: transferData, error: transferError } = await supabase
        .from('cashier_transfers')
        .insert([{
          from_cashier_id: selectedCashier,
          to_cashier_id: targetCashier,
          amount: cashNet,
          description: `Gün sonu nakit transferi - ${selectedDate}`,
          transfer_type: 'end_of_day'
        }])
        .select()
        .single()

      if (transferError) throw transferError

      // ÖNEMLI: Kaynak kasadan sadece nakit miktarını çıkar (toplam bakiyeyi sıfırlama)
      // Nakit olmayan ödemeler (kredi kartı vb.) kasada kalır
      await supabase
        .from('cashiers')
        .update({ 
          balance: currentCashier.balance - cashNet,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedCashier)

      // Hedef kasaya nakit ekle
      await supabase
        .from('cashiers')
        .update({ 
          balance: targetCashierData.balance + cashNet,
          updated_at: new Date().toISOString()
        })
        .eq('id', targetCashier)

      // Transaction kayıtları oluştur
      await supabase
        .from('transactions')
        .insert([
          {
            type: 'expense',
            amount: cashNet,
            description: `Gün sonu nakit transferi - ${targetCashierData.name}`,
            payment_method: 'bank_transfer',
            cashier_id: selectedCashier,
            transfer_id: transferData.id
          },
          {
            type: 'income',
            amount: cashNet,
            description: `Gün sonu nakit alındı - ${currentCashier.name}`,
            payment_method: 'bank_transfer',
            cashier_id: targetCashier,
            transfer_id: transferData.id
          }
        ])

      // PDF raporu oluştur
      const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
      const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
      const netAmount = income - expense

      const report: DayEndReport = {
        date: selectedDate,
        cashier: currentCashier,
        targetCashier: targetCashierData,
        openingBalance: currentCashier.balance + cashNet - netAmount,
        totalIncome: income,
        totalExpense: expense,
        netAmount: netAmount,
        transferredAmount: cashNet,
        closingBalance: currentCashier.balance,
        cashTransactions: cashTransactions,
        cardTransactions: transactions.filter(t => t.payment_method === 'credit_card'),
        transferTransactions: transactions.filter(t => t.payment_method === 'bank_transfer'),
        orderCount: transactions.filter(t => t.order_id).length
      }

      await generateDayEndPDF(report)

      alert(`Gün sonu tamamlandı! ₺${cashNet.toLocaleString('tr-TR')} nakit ${targetCashierData.name}'ya aktarıldı.`)
      
      fetchTransactions()
      fetchTransfers()
      fetchCashiers()
      fetchDayEndReports()
    } catch (error) {
      console.error('Error processing end of day:', error)
      alert('Gün sonu işlemi sırasında bir hata oluştu')
    } finally {
      setEndDayLoading(false)
      setShowEndDayModal(false)
    }
  }

  const generateDayReport = async () => {
    if (!selectedCashier) return

    try {
      const currentCashier = cashiers.find(c => c.id === selectedCashier)
      const targetCashierData = cashiers.find(c => c.id === targetCashier)
      
      if (!currentCashier) return

      const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
      const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
      const netAmount = income - expense
      const cashTransactions = transactions.filter(t => t.payment_method === 'cash')
      const cashNet = cashTransactions.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0)

      const report: DayEndReport = {
        date: selectedDate,
        cashier: currentCashier,
        targetCashier: targetCashierData,
        openingBalance: currentCashier.balance - netAmount,
        totalIncome: income,
        totalExpense: expense,
        netAmount: netAmount,
        transferredAmount: 0,
        closingBalance: currentCashier.balance,
        cashTransactions: cashTransactions,
        cardTransactions: transactions.filter(t => t.payment_method === 'credit_card'),
        transferTransactions: transactions.filter(t => t.payment_method === 'bank_transfer'),
        orderCount: transactions.filter(t => t.order_id).length
      }

      await generateDayEndPDF(report)
    } catch (error) {
      console.error('Error generating day report:', error)
      alert('Rapor oluşturulurken bir hata oluştu')
    }
  }

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
  const netAmount = totalIncome - totalExpense

  const cashTransactions = transactions.filter(t => t.payment_method === 'cash')
  const cashNet = cashTransactions.reduce((sum, t) => {
    return sum + (t.type === 'income' ? t.amount : -t.amount)
  }, 0)

  const currentCashier = cashiers.find(c => c.id === selectedCashier)
  const targetCashierData = cashiers.find(c => c.id === targetCashier)
  const dayEndCheck = checkDayCanEnd()

  const paymentMethodLabels = {
    cash: 'Nakit',
    credit_card: 'Kredi Kartı',
    bank_transfer: 'Havale/Transfer',
    main_register: 'Ana Kasa'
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
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Moyepar Kasa Sistemi</h1>
          <p className="mt-1 text-sm text-gray-500">
            Satış kasasından diğer kasalara nakit transferi yapın ve gün sonu işlemlerini yönetin
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3 flex-wrap gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowCashierModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700"
          >
            <Building2 className="w-4 h-4 mr-2" />
            Yeni Kasa
          </motion.button>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-xl shadow-sm border border-gray-100"
      >
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-8">
            <button
              onClick={() => setActiveTab('current')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'current'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Günlük İşlemler
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'reports'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Gün Sonu Raporları
              <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                activeTab === 'reports' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {dayEndReports.length}
              </span>
            </button>
          </nav>
        </div>

        <div className="p-8">
          {activeTab === 'current' && (
            <div className="space-y-6">
              {/* Kasa Seçimi ve Kontroller */}
              <div className="flex items-center space-x-4 flex-wrap gap-2">
                <select
                  value={selectedCashier}
                  onChange={(e) => setSelectedCashier(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[200px]"
                >
                  <option value="">Kasa Seçin</option>
                  {cashiers.map(cashier => (
                    <option key={cashier.id} value={cashier.id}>
                      {cashier.name} (₺{cashier.balance.toLocaleString('tr-TR')})
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowTransferModal(true)}
                  disabled={!selectedCashier}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                >
                  <ArrowRightLeft className="w-4 h-4 mr-2" />
                  Transfer
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowModal(true)}
                  disabled={!selectedCashier}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  İşlem Ekle
                </motion.button>
              </div>

              {/* Current Cashier Info */}
              {currentCashier && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <Building2 className="w-8 h-8 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">{currentCashier.name}</h3>
                        <p className="text-sm text-gray-600">{currentCashier.description}</p>
                        {currentCashier.name === 'Moyepar Satış' && (
                          <p className="text-xs text-green-600 font-medium">✓ Aktif Satış Kasası</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Mevcut Bakiye</p>
                      <p className="text-3xl font-bold text-blue-600">₺{currentCashier.balance.toLocaleString('tr-TR')}</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {!selectedCashier && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-amber-50 border border-amber-200 rounded-xl p-6"
                >
                  <div className="flex items-center space-x-3">
                    <Building2 className="w-8 h-8 text-amber-600" />
                    <div>
                      <h3 className="text-lg font-semibold text-amber-900">Kasa Seçilmedi</h3>
                      <p className="text-amber-700">Lütfen yukarıdan "Moyepar Satış" kasasını veya başka bir kasa seçin.</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Summary Cards */}
              {selectedCashier && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Toplam Gelir</p>
                        <p className="text-2xl font-bold text-green-600 mt-2">
                          ₺{totalIncome.toLocaleString('tr-TR')}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-green-500">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Toplam Gider</p>
                        <p className="text-2xl font-bold text-red-600 mt-2">
                          ₺{totalExpense.toLocaleString('tr-TR')}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-red-500">
                        <TrendingDown className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Net Tutar</p>
                        <p className={`text-2xl font-bold mt-2 ${netAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          ₺{netAmount.toLocaleString('tr-TR')}
                        </p>
                      </div>
                      <div className={`p-3 rounded-lg ${netAmount >= 0 ? 'bg-green-500' : 'bg-red-500'}`}>
                        <DollarSign className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Nakit Net</p>
                        <p className={`text-2xl font-bold mt-2 ${cashNet >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                          ₺{cashNet.toLocaleString('tr-TR')}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-blue-500">
                        <CreditCard className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}

              {/* Gün Sonu Kontrol Mesajı */}
              {selectedCashier && !dayEndCheck.canEnd && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-amber-50 border border-amber-200 rounded-xl p-4"
                >
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                    <div>
                      <h4 className="font-medium text-amber-900">Gün Sonu Yapılamaz</h4>
                      <p className="text-amber-700 text-sm">{dayEndCheck.reason}</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Actions */}
              {selectedCashier && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                >
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Gün Sonu İşlemleri</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gün Sonu Transfer Hedefi
                      </label>
                      <select
                        value={targetCashier}
                        onChange={(e) => setTargetCashier(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      >
                        <option value="">Hedef kasa seçin</option>
                        {cashiers.filter(c => c.id !== selectedCashier).map(cashier => (
                          <option key={cashier.id} value={cashier.id}>
                            {cashier.name} (₺{cashier.balance.toLocaleString('tr-TR')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end space-x-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowEndDayModal(true)}
                        disabled={!dayEndCheck.canEnd}
                        className="flex-1 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                      >
                        <Calendar className="w-4 h-4 mr-2" />
                        Gün Sonu Yap
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={generateDayReport}
                        disabled={!selectedCashier || transactions.length === 0}
                        className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Rapor İndir
                      </motion.button>
                    </div>
                  </div>
                  {targetCashierData && dayEndCheck.canEnd && (
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-700">
                        <strong>Transfer Edilecek:</strong> ₺{cashNet.toLocaleString('tr-TR')} nakit → {targetCashierData.name}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Transfers List */}
              {selectedCashier && transfers.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-100"
                >
                  <div className="p-6 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                      <History className="w-5 h-5 mr-2" />
                      Günlük Transferler ({transfers.length})
                    </h2>
                  </div>
                  <div className="p-6 space-y-4 max-h-64 overflow-y-auto">
                    {transfers.map((transfer) => (
                      <div key={transfer.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${
                            transfer.from_cashier_id === selectedCashier ? 'bg-red-100' : 'bg-green-100'
                          }`}>
                            <ArrowRightLeft className={`w-4 h-4 ${
                              transfer.from_cashier_id === selectedCashier ? 'text-red-600' : 'text-green-600'
                            }`} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{transfer.description}</p>
                            <p className="text-xs text-gray-500">
                              {transfer.from_cashier?.name} → {transfer.to_cashier?.name}
                            </p>
                            {transfer.transfer_type === 'end_of_day' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 mt-1">
                                Gün Sonu
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${
                            transfer.from_cashier_id === selectedCashier ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {transfer.from_cashier_id === selectedCashier ? '-' : '+'}₺{transfer.amount.toLocaleString('tr-TR')}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(transfer.created_at).toLocaleTimeString('tr-TR', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Transactions List */}
              {selectedCashier && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-100"
                >
                  <div className="p-6 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Günlük İşlemler ({new Date(selectedDate).toLocaleDateString('tr-TR')})
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Tür
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Açıklama
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ödeme Yöntemi
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Tutar
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Saat
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {transactions.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                {transaction.type === 'income' ? (
                                  <div className="flex items-center">
                                    <div className="p-2 rounded-lg bg-green-100 mr-3">
                                      <TrendingUp className="w-4 h-4 text-green-600" />
                                    </div>
                                    <span className="text-sm font-medium text-green-800">Gelir</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center">
                                    <div className="p-2 rounded-lg bg-red-100 mr-3">
                                      <TrendingDown className="w-4 h-4 text-red-600" />
                                    </div>
                                    <span className="text-sm font-medium text-red-800">Gider</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-900">{transaction.description}</div>
                              {transaction.transfer_id && (
                                <div className="text-xs text-blue-600">Transfer</div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm text-gray-500">
                                {paymentMethodLabels[transaction.payment_method as keyof typeof paymentMethodLabels]}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`text-sm font-medium ${
                                transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {transaction.type === 'income' ? '+' : '-'}₺{transaction.amount.toLocaleString('tr-TR')}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(transaction.created_at).toLocaleTimeString('tr-TR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {transactions.length === 0 && (
                    <div className="text-center py-12">
                      <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">İşlem bulunamadı</h3>
                      <p className="text-gray-500">Bu tarihte henüz hiç işlem yapılmamış.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Geçmiş Gün Sonu Raporları</h3>
                <div className="flex items-center space-x-3">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    value={reportDateRange.startDate}
                    onChange={(e) => setReportDateRange({...reportDateRange, startDate: e.target.value})}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                  <span className="text-gray-500">-</span>
                  <input
                    type="date"
                    value={reportDateRange.endDate}
                    onChange={(e) => setReportDateRange({...reportDateRange, endDate: e.target.value})}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
              </div>

              {dayEndReports.length > 0 ? (
                <div className="space-y-4">
                  {dayEndReports.map((report) => (
                    <div key={report.id} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="p-3 bg-green-100 rounded-lg">
                            <FileText className="w-6 h-6 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              Gün Sonu Raporu - {new Date(report.created_at).toLocaleDateString('tr-TR')}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {report.from_cashier?.name} → {report.to_cashier?.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(report.created_at).toLocaleString('tr-TR')}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">
                            ₺{report.amount.toLocaleString('tr-TR')}
                          </p>
                          <p className="text-sm text-gray-500">Transfer Tutarı</p>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <p className="text-sm text-gray-700">{report.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Gün sonu raporu bulunamadı</h3>
                  <p className="text-gray-500">Seçilen tarih aralığında gün sonu işlemi yapılmamış.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Transfer Modal */}
      <AnimatePresence>
        {showTransferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setShowTransferModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-xl shadow-xl w-full max-w-md"
            >
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Kasalar Arası Transfer</h3>
                <form onSubmit={handleTransfer} className="space-y-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Kaynak:</strong> {currentCashier?.name} (₺{currentCashier?.balance.toLocaleString('tr-TR')})
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hedef Kasa
                    </label>
                    <select
                      required
                      value={transferForm.to_cashier_id}
                      onChange={(e) => setTransferForm({ ...transferForm, to_cashier_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="">Hedef kasa seçin</option>
                      {cashiers.filter(c => c.id !== selectedCashier).map(cashier => (
                        <option key={cashier.id} value={cashier.id}>
                          {cashier.name} (₺{cashier.balance.toLocaleString('tr-TR')})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Transfer Tutarı (₺)
                    </label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      max={currentCashier?.balance}
                      value={transferForm.amount}
                      onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Açıklama
                    </label>
                    <input
                      type="text"
                      required
                      value={transferForm.description}
                      onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Transfer açıklaması"
                    />
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowTransferModal(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      İptal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700"
                    >
                      Transfer Yap
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Transaction Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setShowModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-xl shadow-xl w-full max-w-md"
            >
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Yeni İşlem Ekle</h3>
                <form onSubmit={handleAddTransaction} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      İşlem Türü
                    </label>
                    <select
                      value={transactionForm.type}
                      onChange={(e) => setTransactionForm({ ...transactionForm, type: e.target.value as 'income' | 'expense' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="income">Gelir</option>
                      <option value="expense">Gider</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tutar (₺)
                    </label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={transactionForm.amount}
                      onChange={(e) => setTransactionForm({ ...transactionForm, amount: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Açıklama
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionForm.description}
                      onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="İşlem açıklaması"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ödeme Yöntemi
                    </label>
                    <select
                      value={transactionForm.payment_method}
                      onChange={(e) => setTransactionForm({ ...transactionForm, payment_method: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="cash">Nakit</option>
                      <option value="credit_card">Kredi Kartı</option>
                      <option value="bank_transfer">Havale</option>
                    </select>
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      İptal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
                    >
                      Ekle
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Cashier Modal */}
      <AnimatePresence>
        {showCashierModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setShowCashierModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-xl shadow-xl w-full max-w-md"
            >
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Yeni Kasa Ekle</h3>
                <form onSubmit={handleAddCashier} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kasa Adı *
                    </label>
                    <input
                      type="text"
                      required
                      value={cashierForm.name}
                      onChange={(e) => setCashierForm({ ...cashierForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Örn: Şube Kasası, Mobil Kasa"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Açıklama
                    </label>
                    <input
                      type="text"
                      value={cashierForm.description}
                      onChange={(e) => setCashierForm({ ...cashierForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Kasa açıklaması"
                    />
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowCashierModal(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      İptal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700"
                    >
                      Kasa Ekle
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* End of Day Confirmation Modal */}
      <ConfirmationModal
        isOpen={showEndDayModal}
        onClose={() => setShowEndDayModal(false)}
        onConfirm={handleEndOfDay}
        title="Gün Sonu İşlemi"
        message={`${currentCashier?.name} kasasından ${targetCashierData?.name} kasasına ₺${cashNet.toLocaleString('tr-TR')} nakit transfer edilecek. Bu işlemi onaylıyor musunuz?`}
        confirmText="Gün Sonu Yap"
        cancelText="İptal"
        type="info"
        loading={endDayLoading}
      />
    </div>
  )
}