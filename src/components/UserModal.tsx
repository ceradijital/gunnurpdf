import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Mail, Phone, Shield, Building, Plus, ToggleLeft, ToggleRight, Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { User as UserType, Cashier } from '../types'

interface UserModalProps {
  isOpen: boolean
  onClose: () => void
  user?: UserType | null
  cashiers: Cashier[]
}

export default function UserModal({ isOpen, onClose, user, cashiers }: UserModalProps) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    role: 'employee' as 'admin' | 'manager' | 'employee',
    assigned_cashier_id: '',
    is_active: true
  })
  const [newCashierName, setNewCashierName] = useState('')
  const [showNewCashierForm, setShowNewCashierForm] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email,
        password: '',
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone || '',
        role: user.role,
        assigned_cashier_id: user.assigned_cashier_id || '',
        is_active: user.is_active
      })
    } else {
      setFormData({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        phone: '',
        role: 'employee',
        assigned_cashier_id: '',
        is_active: true
      })
    }
    setNewCashierName('')
    setShowNewCashierForm(false)
  }, [user, isOpen])

  const handleCreateCashier = async () => {
    if (!newCashierName.trim()) return

    try {
      const { data, error } = await supabase
        .from('cashiers')
        .insert([{
          name: newCashierName.trim(),
          description: `${newCashierName.trim()} kasası`,
          is_active: true,
          balance: 0
        }])
        .select()
        .single()

      if (error) throw error

      setFormData({ ...formData, assigned_cashier_id: data.id })
      setNewCashierName('')
      setShowNewCashierForm(false)
    } catch (error) {
      console.error('Error creating cashier:', error)
      alert('Kasa oluşturulurken bir hata oluştu')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // DÜZENLEME MODU
      if (user) {
        const userData = {
          email: formData.email,
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone || null,
          role: formData.role,
          assigned_cashier_id: formData.assigned_cashier_id || null,
          is_active: formData.is_active,
          updated_at: new Date().toISOString()
        }
        const { error } = await supabase
          .from('users')
          .update(userData)
          .eq('id', user.id)

        if (error) throw error
        alert('Kullanıcı başarıyla güncellendi!')
        onClose()

      // YENİ KULLANICI EKLEME MODU
      } else {
        // 1. Mevcut (admin) oturumunu sakla
        const { data: { session: adminSession } } = await supabase.auth.getSession()
        if (!adminSession) throw new Error("Mevcut kullanıcı oturumu bulunamadı. Lütfen tekrar giriş yapın.");

        // 2. Yeni kullanıcıyı Supabase Auth ile oluştur
        // Bu işlem mevcut oturumu yeni kullanıcınınkiyle değiştirecek
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
        })

        if (authError) throw authError
        if (!authData.user) throw new Error('Auth tarafında kullanıcı oluşturulamadı.')

        // 3. Public 'users' tablosuna profil bilgilerini ekle
        const profileData = {
          id: authData.user.id, // Yeni oluşturulan Auth user ID'si
          email: formData.email,
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone || null,
          role: formData.role,
          assigned_cashier_id: formData.assigned_cashier_id || null,
          is_active: formData.is_active
        }

        const { error: profileError } = await supabase
          .from('users')
          .insert(profileData)

        if (profileError) {
          // Eğer profil oluşturma başarısız olursa, oluşturulan auth kullanıcısını sil
          // Bu kısım için bir edge function daha güvenli olurdu ama client-side çözüm
          console.error("Profil oluşturma hatası, auth kullanıcısı silinmeli:", authData.user.id)
          throw profileError
        }

        // 4. Saklanan admin oturumunu geri yükle
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        })

        if (sessionError) {
          console.error("Admin oturumu geri yüklenemedi:", sessionError)
          alert("Yeni kullanıcı oluşturuldu ancak mevcut oturumunuz sonlandı. Lütfen tekrar giriş yapın.")
          await supabase.auth.signOut() // Güvenlik için çıkış yap
          onClose()
          // Burada login sayfasına yönlendirme de yapılabilir.
          return;
        }

        alert('Kullanıcı başarıyla oluşturuldu!')
        onClose()
      }
    } catch (error) {
      console.error('Error saving user:', error)
      alert(`Kullanıcı kaydedilirken bir hata oluştu: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }


  const handleClose = () => {
    setFormData({
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      phone: '',
      role: 'employee',
      assigned_cashier_id: '',
      is_active: true
    })
    setNewCashierName('')
    setShowNewCashierForm(false)
    onClose()
  }

  const availableCashiers = cashiers.filter(c => c.is_active)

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
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-indigo-50">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {user ? 'Kullanıcıyı Düzenle' : 'Yeni Kullanıcı Ekle'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Kullanıcı bilgilerini eksiksiz doldurun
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

            <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <User className="w-5 h-5 mr-2 text-purple-600" />
                    Kişisel Bilgiler
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ad *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Soyadı girin"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Mail className="w-4 h-4 inline mr-1" />
                        E-posta *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="ornek@email.com"
                      />
                    </div>

                    {!user && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <Lock className="w-4 h-4 inline mr-1" />
                          Şifre *
                        </label>
                        <input
                          type="password"
                          required={!user}
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="En az 6 karakter"
                          minLength={6}
                        />
                      </div>
                    )}


                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Phone className="w-4 h-4 inline mr-1" />
                        Telefon
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="05XX XXX XX XX"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-blue-600" />
                    Rol ve Yetkiler
                  </h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kullanıcı Rolü *
                    </label>
                    <select
                      required
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="employee">Çalışan</option>
                      <option value="manager">Yönetici</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Building className="w-5 h-5 mr-2 text-green-600" />
                    Kasa Ataması
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Atanacak Kasa
                      </label>
                      <select
                        value={formData.assigned_cashier_id}
                        onChange={(e) => setFormData({ ...formData, assigned_cashier_id: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      >
                        <option value="">Kasa seçin veya yeni oluşturun</option>
                        {availableCashiers.map(cashier => (
                          <option key={cashier.id} value={cashier.id}>
                            {cashier.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {!showNewCashierForm ? (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowNewCashierForm(true)}
                        className="w-full p-3 border-2 border-dashed border-green-300 rounded-xl text-green-600 hover:border-green-400 hover:bg-green-50 transition-all duration-200 flex items-center justify-center"
                      >
                        <Plus className="w-5 h-5 mr-2" />
                        Yeni Kasa Oluştur
                      </motion.button>
                    ) : (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={newCashierName}
                          onChange={(e) => setNewCashierName(e.target.value)}
                          placeholder="Yeni kasa adı"
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                        <div className="flex space-x-3">
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleCreateCashier}
                            disabled={!newCashierName.trim()}
                            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                          >
                            Oluştur
                          </motion.button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewCashierForm(false)
                              setNewCashierName('')
                            }}
                            className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                          >
                            İptal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Aktif Durum</span>
                    <p className="text-xs text-gray-500 mt-1">Kullanıcı sisteme giriş yapabilir mi?</p>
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
                    className="px-6 py-2 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-600 border border-transparent rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 flex items-center"
                  >
                    {loading && (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                      />
                    )}
                    {user ? 'Güncelle' : 'Kullanıcı Ekle'}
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