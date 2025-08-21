import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Settings as SettingsIcon, Save, Plus, Edit, Trash2, CreditCard, Building, DollarSign, ArrowUpDown, Percent, Tag, Banknote, Car, Loader } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { PaymentMethod, Setting, Discount, Bank, Brand, Model } from '../types'
import { refreshPaymentMethods } from '../utils/paymentMethods'
import { formatCurrency } from '../utils/formatters'
import CurrencyInput from '../components/CurrencyInput'

// Banka Yönetimi Bileşeni
const BankManagement = () => {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBank, setEditingBank] = useState<Bank | null>(null);
  const [newBankName, setNewBankName] = useState('');

  const fetchBanks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('banks').select('*').order('name');
      if (error) throw error;
      setBanks(data || []);
    } catch (error) {
      console.error('Error fetching banks:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanks();
  }, [fetchBanks]);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBank && !newBankName.trim()) return;

    try {
      if (editingBank) {
        await supabase.from('banks').update({ name: editingBank.name, is_active: editingBank.is_active }).eq('id', editingBank.id);
      } else {
        await supabase.from('banks').insert([{ name: newBankName.trim() }]).select();
      }
      setNewBankName('');
      setEditingBank(null);
      fetchBanks();
    } catch (error) {
      console.error('Error saving bank:', error);
      alert('Banka kaydedilirken bir hata oluştu.');
    }
  };

  const handleDeleteBank = async (id: string) => {
    if (window.confirm('Bu bankayı silmek istediğinizden emin misiniz?')) {
      try {
        await supabase.from('banks').delete().eq('id', id);
        fetchBanks();
      } catch (error) {
        console.error('Error deleting bank:', error);
        alert('Banka silinirken bir hata oluştu.');
      }
    }
  };

  if (loading) return <div className="flex justify-center p-8"><Loader className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900">Banka Yönetimi</h3>
      <motion.form onSubmit={handleSaveBank} className="flex items-center space-x-4 bg-gray-50 p-4 rounded-xl shadow-sm border">
        <Banknote className="w-6 h-6 text-gray-400" />
        <input
          type="text"
          value={editingBank ? editingBank.name : newBankName}
          onChange={(e) => editingBank ? setEditingBank({ ...editingBank, name: e.target.value }) : setNewBankName(e.target.value)}
          placeholder={editingBank ? "Banka adını düzenle..." : "Yeni banka adı ekle..."}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
        {editingBank && (
          <label className="flex items-center space-x-2 text-sm text-gray-700">
            <input type="checkbox" checked={editingBank.is_active} onChange={(e) => setEditingBank({ ...editingBank, is_active: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500" />
            <span>Aktif</span>
          </label>
        )}
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center">
          <Plus className="w-4 h-4 mr-2" /> {editingBank ? 'Güncelle' : 'Ekle'}
        </motion.button>
        {editingBank && <button type="button" onClick={() => { setEditingBank(null); setNewBankName(''); }} className="px-4 py-2 bg-gray-200 rounded-lg">İptal</button>}
      </motion.form>

      <div className="bg-white rounded-xl shadow-sm border"><ul className="divide-y divide-gray-200">{banks.map((bank, index) => (<motion.li key={bank.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="p-4 flex items-center justify-between hover:bg-gray-50"><div className="flex items-center space-x-3"><span className={`h-2.5 w-2.5 rounded-full ${bank.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span><span className="font-medium text-gray-800">{bank.name}</span></div><div className="flex items-center space-x-2"><motion.button whileHover={{ scale: 1.1 }} onClick={() => setEditingBank(bank)} className="p-2 text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleDeleteBank(bank.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></motion.button></div></motion.li>))}</ul></div>
    </div>
  )
}

// Marka Yönetimi
const BrandManagement = () => {
    const [brands, setBrands] = useState<Brand[]>([])
    const [loading, setLoading] = useState(true)
    const [editingBrand, setEditingBrand] = useState<Brand | null>(null)
    const [newBrandName, setNewBrandName] = useState('')
  
    const fetchBrands = useCallback(async () => {
      setLoading(true)
      try {
        const { data, error } = await supabase.from('brands').select('*').order('name')
        if (error) throw error
        setBrands(data || [])
      } catch (error) {
        console.error('Error fetching brands:', error)
      } finally {
        setLoading(false)
      }
    }, [])
  
    useEffect(() => {
      fetchBrands()
    }, [fetchBrands])
  
    const handleSaveBrand = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!newBrandName.trim() && !editingBrand) return
  
      try {
        if (editingBrand) {
          await supabase.from('brands').update({ name: editingBrand.name, is_active: editingBrand.is_active }).eq('id', editingBrand.id)
        } else {
          await supabase.from('brands').insert([{ name: newBrandName.trim() }])
        }
        setNewBrandName('')
        setEditingBrand(null)
        fetchBrands()
      } catch (error) {
        console.error('Error saving brand:', error)
        alert('Marka kaydedilirken hata oluştu.')
      }
    }
  
    const handleDeleteBrand = async (id: string) => {
      if (window.confirm('Bu markayı ve ilişkili tüm modelleri silmek istediğinizden emin misiniz?')) {
        try {
          await supabase.from('brands').delete().eq('id', id)
          fetchBrands()
        } catch (error) {
          console.error('Error deleting brand:', error)
          alert('Marka silinirken hata oluştu.')
        }
      }
    }
  
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-gray-900">Marka Yönetimi</h3>
        <motion.form onSubmit={handleSaveBrand} className="flex items-center space-x-4 bg-gray-50 p-4 rounded-xl shadow-sm border">
          <input
            type="text"
            value={editingBrand ? editingBrand.name : newBrandName}
            onChange={(e) => editingBrand ? setEditingBrand({...editingBrand, name: e.target.value}) : setNewBrandName(e.target.value)}
            placeholder={editingBrand ? "Marka adını düzenle..." : "Yeni marka adı ekle..."}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          {editingBrand && (
              <label className="flex items-center space-x-2 text-sm text-gray-700">
                  <input type="checkbox" checked={editingBrand.is_active} onChange={(e) => setEditingBrand({...editingBrand, is_active: e.target.checked})} className="rounded text-blue-600 focus:ring-blue-500" />
                  <span>Aktif</span>
              </label>
          )}
          <motion.button type="submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"><Plus className="w-4 h-4 mr-2" />{editingBrand ? 'Güncelle' : 'Ekle'}</motion.button>
          {editingBrand && <button type="button" onClick={() => { setEditingBrand(null); setNewBrandName('') }} className="px-4 py-2 bg-gray-200 rounded-lg">İptal</button>}
        </motion.form>
        <div className="bg-white rounded-xl shadow-sm border"><ul className="divide-y divide-gray-200">{brands.map((brand, index) => (<motion.li key={brand.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="p-4 flex items-center justify-between hover:bg-gray-50"><div className="flex items-center space-x-3"><span className={`h-2.5 w-2.5 rounded-full ${brand.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span><span className="font-medium text-gray-800">{brand.name}</span></div><div className="flex items-center space-x-2"><motion.button whileHover={{ scale: 1.1 }} onClick={() => setEditingBrand(brand)} className="p-2 text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleDeleteBrand(brand.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></motion.button></div></motion.li>))}</ul></div>
      </div>
    )
}
  
// Model Yönetimi
const ModelManagement = () => {
    const [brands, setBrands] = useState<Brand[]>([])
    const [models, setModels] = useState<Model[]>([])
    const [selectedBrand, setSelectedBrand] = useState<string>('')
    const [newModelName, setNewModelName] = useState('')
    const [editingModel, setEditingModel] = useState<Model | null>(null)
  
    useEffect(() => {
      const fetchBrands = async () => {
        const { data } = await supabase.from('brands').select('*').eq('is_active', true).order('name')
        setBrands(data || [])
      }
      fetchBrands()
    }, [])
  
    const fetchModels = useCallback(async () => {
      if (!selectedBrand) {
        setModels([]);
        return;
      }
      const { data } = await supabase.from('models').select('*').eq('brand_id', selectedBrand).order('name')
      setModels(data || [])
    }, [selectedBrand])
  
    useEffect(() => {
      fetchModels()
    }, [selectedBrand, fetchModels])
  
    const handleSaveModel = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedBrand || (!newModelName.trim() && !editingModel)) return;
      try {
        if (editingModel) {
          await supabase.from('models').update({ name: editingModel.name }).eq('id', editingModel.id)
        } else {
          await supabase.from('models').insert([{ name: newModelName.trim(), brand_id: selectedBrand }])
        }
        setNewModelName('')
        setEditingModel(null)
        fetchModels()
      } catch (error) {
        console.error('Error saving model:', error)
        alert('Model kaydedilirken hata oluştu.')
      }
    }
  
    const handleDeleteModel = async (id: string) => {
      if (window.confirm('Bu modeli silmek istediğinizden emin misiniz?')) {
        try {
          await supabase.from('models').delete().eq('id', id)
          fetchModels()
        } catch (error) {
          console.error('Error deleting model:', error)
          alert('Model silinirken hata oluştu.')
        }
      }
    }
    
    return (
      <div className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-900">Model Yönetimi</h3>
          <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Marka Seçin</label>
              <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"><option value="">Marka Seçin</option>{brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}</select>
          </div>
          {selectedBrand && (
              <>
                  <motion.form onSubmit={handleSaveModel} className="flex items-center space-x-4 bg-gray-50 p-4 rounded-xl shadow-sm border">
                      <input type="text" value={editingModel ? editingModel.name : newModelName} onChange={(e) => editingModel ? setEditingModel({...editingModel, name: e.target.value}) : setNewModelName(e.target.value)} placeholder={editingModel ? "Model adını düzenle..." : "Yeni model adı ekle..."} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                      <motion.button type="submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingModel ? 'Güncelle' : 'Ekle'}</motion.button>
                      {editingModel && <button type="button" onClick={() => setEditingModel(null)} className="px-4 py-2 bg-gray-200 rounded-lg">İptal</button>}
                  </motion.form>
                  <div className="bg-white rounded-xl shadow-sm border"><ul className="divide-y divide-gray-200">{models.map((model, index) => (<motion.li key={model.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="p-4 flex items-center justify-between hover:bg-gray-50"><span className="font-medium text-gray-800">{model.name}</span><div className="flex items-center space-x-2"><motion.button whileHover={{ scale: 1.1 }} onClick={() => setEditingModel(model)} className="p-2 text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleDeleteModel(model.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></motion.button></div></motion.li>))}</ul></div>
              </>
          )}
      </div>
    )
}

export default function Settings() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [settings, setSettings] = useState<Setting[]>([])
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'brands' | 'payment' | 'banks' | 'discounts' | 'company' | 'system'>('brands')
  
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentMethod | null>(null)
  const [paymentForm, setPaymentForm] = useState({ code: '', name: '', description: '', is_active: true })

  const [showDiscountModal, setShowDiscountModal] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null)
  const [discountForm, setDiscountForm] = useState({ name: '', description: '', type: 'percentage' as 'percentage' | 'fixed_amount', value: 0, is_active: true })

  const fetchData = useCallback(async () => {
    try {
        setLoading(true);
        const { data: paymentData } = await supabase.from('payment_methods').select('*').order('sort_order')
        setPaymentMethods(paymentData || [])

        const { data: discountData } = await supabase.from('discounts').select('*').order('created_at', { ascending: false })
        setDiscounts(discountData || [])

        const { data: settingsData } = await supabase.from('settings').select('*').order('key')
        setSettings(settingsData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
        setLoading(false);
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSavePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const methodData = {
        code: paymentForm.code.toLowerCase().replace(/\s+/g, '_'),
        name: paymentForm.name,
        description: paymentForm.description,
        is_active: paymentForm.is_active,
        sort_order: editingPayment ? editingPayment.sort_order : paymentMethods.length + 1,
        updated_at: new Date().toISOString()
      }

      if (editingPayment) {
        await supabase.from('payment_methods').update(methodData).eq('id', editingPayment.id)
      } else {
        await supabase.from('payment_methods').insert([methodData])
      }

      setPaymentForm({ code: '', name: '', description: '', is_active: true })
      setEditingPayment(null)
      setShowPaymentModal(false)
      fetchData()
      refreshPaymentMethods()
    } catch (error) {
      console.error('Error saving payment method:', error)
      alert('Ödeme yöntemi kaydedilirken bir hata oluştu')
    }
  }

  const handleDeletePaymentMethod = async (id: string) => {
    if (!confirm('Bu ödeme yöntemini silmek istediğinizden emin misiniz?')) return
    try {
      await supabase.from('payment_methods').delete().eq('id', id)
      fetchData()
      refreshPaymentMethods()
    } catch (error) {
      console.error('Error deleting payment method:', error)
      alert('Ödeme yöntemi silinirken bir hata oluştu')
    }
  }

  const handleEditPaymentMethod = (method: PaymentMethod) => {
    setEditingPayment(method)
    setPaymentForm({
      code: method.code,
      name: method.name,
      description: method.description || '',
      is_active: method.is_active
    })
    setShowPaymentModal(true)
  }

  const handleSaveDiscount = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const discountData = {
        name: discountForm.name,
        description: discountForm.description,
        type: discountForm.type,
        value: discountForm.value,
        is_active: discountForm.is_active,
        updated_at: new Date().toISOString()
      }
      if (editingDiscount) {
        await supabase.from('discounts').update(discountData).eq('id', editingDiscount.id)
      } else {
        await supabase.from('discounts').insert([discountData])
      }
      setDiscountForm({ name: '', description: '', type: 'percentage', value: 0, is_active: true })
      setEditingDiscount(null)
      setShowDiscountModal(false)
      fetchData()
    } catch (error) {
      console.error('Error saving discount:', error)
      alert('İndirim kaydedilirken bir hata oluştu')
    }
  }

  const handleDeleteDiscount = async (id: string) => {
    if (!confirm('Bu indirimi silmek istediğinizden emin misiniz?')) return
    try {
      await supabase.from('discounts').delete().eq('id', id)
      fetchData()
    } catch (error) {
      console.error('Error deleting discount:', error)
      alert('İndirim silinirken bir hata oluştu')
    }
  }

  const handleEditDiscount = (discount: Discount) => {
    setEditingDiscount(discount)
    setDiscountForm({
      name: discount.name,
      description: discount.description || '',
      type: discount.type,
      value: discount.value,
      is_active: discount.is_active
    })
    setShowDiscountModal(true)
  }

  const updateSetting = async (key: string, value: string) => {
    try {
      await supabase.from('settings').update({ value, updated_at: new Date().toISOString() }).eq('key', key)
      setSettings(settings.map(s => s.key === key ? { ...s, value } : s))
    } catch (error) {
      console.error('Error updating setting:', error)
      alert('Ayar güncellenirken bir hata oluştu')
    }
  }

  const getSetting = (key: string): string => {
    return settings.find(s => s.key === key)?.value || ''
  }

  const reorderPaymentMethods = async (fromIndex: number, toIndex: number) => {
    const reorderedMethods = [...paymentMethods]
    const [movedMethod] = reorderedMethods.splice(fromIndex, 1)
    reorderedMethods.splice(toIndex, 0, movedMethod)
    const updates = reorderedMethods.map((method, index) => ({ id: method.id, sort_order: index + 1 }))
    try {
      for (const update of updates) {
        await supabase.from('payment_methods').update({ sort_order: update.sort_order, updated_at: new Date().toISOString() }).eq('id', update.id)
      }
      setPaymentMethods(reorderedMethods)
      refreshPaymentMethods()
    } catch (error) {
      console.error('Error reordering payment methods:', error)
      alert('Sıralama güncellenirken bir hata oluştu')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center"><SettingsIcon className="w-6 h-6 text-blue-600" /></div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sistem Ayarları</h1>
          <p className="text-sm text-gray-500 mt-1">Marka, model, ödeme yöntemleri ve diğer sistem ayarlarını yönetin</p>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-8">
            {[
              { id: 'brands', label: 'Marka & Model', icon: Car, count: null },
              { id: 'payment', label: 'Ödeme Yöntemleri', icon: CreditCard, count: paymentMethods.length },
              { id: 'banks', label: 'Banka Yönetimi', icon: Banknote, count: null },
              { id: 'discounts', label: 'İndirimler', icon: Tag, count: discounts.length },
              { id: 'company', label: 'Şirket Bilgileri', icon: Building, count: null },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center ${activeTab === tab.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                <tab.icon className="w-4 h-4 mr-2" />
                {tab.label}
                {tab.count !== null && <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}`}>{tab.count}</span>}
              </button>
            ))}
          </nav>
        </div>
        <div className="p-8">
          {activeTab === 'brands' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <BrandManagement />
              <ModelManagement />
            </div>
          )}
          {activeTab === 'payment' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-gray-900">Ödeme Yöntemleri</h3><motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowPaymentModal(true)} className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"><Plus className="w-4 h-4 mr-2" />Yeni Ödeme Yöntemi</motion.button></div>
              <div className="space-y-3">{paymentMethods.map((method, index) => (<motion.div key={method.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border"><div className="flex items-center space-x-4"><div className="flex flex-col space-y-1"><motion.button whileHover={{ scale: 1.1 }} onClick={() => index > 0 && reorderPaymentMethods(index, index - 1)} disabled={index === 0} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"><ArrowUpDown className="w-3 h-3 rotate-90" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => index < paymentMethods.length - 1 && reorderPaymentMethods(index, index + 1)} disabled={index === paymentMethods.length - 1} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"><ArrowUpDown className="w-3 h-3 -rotate-90" /></motion.button></div><div className={`w-3 h-3 rounded-full ${method.is_active ? 'bg-green-500' : 'bg-red-500'}`} /><div><h4 className="font-medium text-gray-900">{method.name}</h4><p className="text-sm text-gray-500">Kod: {method.code}</p>{method.description && (<p className="text-sm text-gray-600">{method.description}</p>)}</div></div><div className="flex items-center space-x-2"><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleEditPaymentMethod(method)} className="p-2 text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleDeletePaymentMethod(method.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></motion.button></div></motion.div>))}</div>
            </div>
          )}
          {activeTab === 'banks' && <BankManagement />}
          {activeTab === 'discounts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-gray-900">İndirimler</h3><motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowDiscountModal(true)} className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"><Plus className="w-4 h-4 mr-2" />Yeni İndirim</motion.button></div>
              <div className="space-y-3">{discounts.map((discount, index) => (<motion.div key={discount.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border"><div className="flex items-center space-x-4"><div className={`w-3 h-3 rounded-full ${discount.is_active ? 'bg-green-500' : 'bg-red-500'}`} /><div><h4 className="font-medium text-gray-900">{discount.name}</h4><p className="text-sm text-gray-500">{discount.type === 'percentage' ? `%${discount.value} indirim` : `₺${formatCurrency(discount.value)} indirim`}</p></div></div><div className="flex items-center space-x-2"><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleEditDiscount(discount)} className="p-2 text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></motion.button><motion.button whileHover={{ scale: 1.1 }} onClick={() => handleDeleteDiscount(discount.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></motion.button></div></motion.div>))}</div>
              {discounts.length === 0 && <div className="text-center py-12"><Tag className="w-12 h-12 text-gray-400 mx-auto mb-4" /><h3 className="text-lg font-medium">Henüz indirim yok</h3></div>}
            </div>
          )}
          {activeTab === 'company' && (
            <div className="space-y-6"><h3 className="text-lg font-semibold text-gray-900">Şirket Bilgileri</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-6"><div><label className="block text-sm font-medium text-gray-700 mb-2">Şirket Adı</label><input type="text" value={getSetting('company_name')} onChange={(e) => updateSetting('company_name', e.target.value)} className="w-full px-4 py-3 border rounded-xl" /></div><div><label className="block text-sm font-medium text-gray-700 mb-2">Telefon</label><input type="text" value={getSetting('company_phone')} onChange={(e) => updateSetting('company_phone', e.target.value)} className="w-full px-4 py-3 border rounded-xl" /></div></div><div><label className="block text-sm font-medium text-gray-700 mb-2">Şirket Adresi</label><textarea value={getSetting('company_address')} onChange={(e) => updateSetting('company_address', e.target.value)} rows={4} className="w-full px-4 py-3 border rounded-xl" /></div></div>
          )}
        </div>
      </motion.div>
      <AnimatePresence>
        {showPaymentModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4"><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowPaymentModal(false)} /><motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl w-full max-w-md p-6"><h3 className="text-lg font-semibold mb-4">{editingPayment ? 'Düzenle' : 'Yeni Ödeme Yöntemi'}</h3><form onSubmit={handleSavePaymentMethod} className="space-y-4"><div><label>Görünen Ad *</label><input type="text" required value={paymentForm.name} onChange={(e) => setPaymentForm({ ...paymentForm, name: e.target.value })} className="w-full p-2 border rounded" /></div><div><label>Kod *</label><input type="text" required value={paymentForm.code} onChange={(e) => setPaymentForm({ ...paymentForm, code: e.target.value })} className="w-full p-2 border rounded" /></div><div><label>Açıklama</label><input type="text" value={paymentForm.description} onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })} className="w-full p-2 border rounded" /></div><div className="flex items-center"><input type="checkbox" checked={paymentForm.is_active} onChange={(e) => setPaymentForm({ ...paymentForm, is_active: e.target.checked })} /><label className="ml-2">Aktif</label></div><div className="flex justify-end space-x-2"><button type="button" onClick={() => setShowPaymentModal(false)}>İptal</button><button type="submit">Kaydet</button></div></form></motion.div></div>)}
      </AnimatePresence>
      <AnimatePresence>
        {showDiscountModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4"><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowDiscountModal(false)} /><motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl w-full max-w-md p-6"><h3 className="text-lg font-semibold mb-4">{editingDiscount ? 'Düzenle' : 'Yeni İndirim'}</h3><form onSubmit={handleSaveDiscount} className="space-y-4"><div><label>İndirim Adı *</label><input type="text" required value={discountForm.name} onChange={(e) => setDiscountForm({ ...discountForm, name: e.target.value })} className="w-full p-2 border rounded" /></div><div><label>İndirim Türü *</label><select value={discountForm.type} onChange={(e) => setDiscountForm({ ...discountForm, type: e.target.value as any})} className="w-full p-2 border rounded"><option value="percentage">Yüzde (%)</option><option value="fixed_amount">Sabit Tutar (₺)</option></select></div><div><label>İndirim Miktarı *</label>{discountForm.type === 'percentage' ? <input type="number" required value={discountForm.value} onChange={(e) => setDiscountForm({ ...discountForm, value: parseFloat(e.target.value) || 0 })} className="w-full p-2 border rounded" /> : <CurrencyInput value={discountForm.value} onChange={v => setDiscountForm({...discountForm, value: v})} />}</div><div className="flex items-center"><input type="checkbox" checked={discountForm.is_active} onChange={(e) => setDiscountForm({ ...discountForm, is_active: e.target.checked })} /><label className="ml-2">Aktif</label></div><div className="flex justify-end space-x-2"><button type="button" onClick={() => setShowDiscountModal(false)}>İptal</button><button type="submit">Kaydet</button></div></form></motion.div></div>)}
      </AnimatePresence>
    </div>
  )
}