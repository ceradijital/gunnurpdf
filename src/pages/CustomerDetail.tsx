import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Phone, Mail, MapPin, CreditCard, ShoppingCart, DollarSign, Calendar, Eye, TrendingUp, Plus, AlertCircle, Download, Loader } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Customer, Order, Transaction, PaymentItem, OrderItem } from '../types';
import PaymentModal from '../components/PaymentModal';
import { generateOrderPDF } from '../utils/pdfGenerator';
import PdfStatusModal from '../components/PdfStatusModal';

export default function CustomerDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<(Order & { order_items: OrderItem[] })[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentItems, setPaymentItems] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'summary' | 'orders' | 'payments' | 'account'>('summary');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoadingOrderId, setPdfLoadingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchCustomerData();
    }
  }, [id]);

  const fetchCustomerData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single();
      if (customerError) throw customerError;
      setCustomer(customerData);

      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*, product:products(*), discount:discounts(*))
        `)
        .eq('customer_id', id)
        .order('created_at', { ascending: false });
      if (ordersError) throw ordersError;
      setOrders(ordersData || []);

      const orderIds = ordersData?.map(o => o.id) || [];
      if (orderIds.length > 0) {
        // ✨ DÜZELTME: Ödeme kalemlerini çekerken ilişkili banka ve takas aracı bilgilerini de alıyoruz.
        const { data: paymentItemsData, error: paymentItemsError } = await supabase
          .from('payment_items')
          .select('*, bank:banks(*), used_vehicle:used_vehicles(*)')
          .in('order_id', orderIds)
          .order('created_at', { ascending: false });
        if (paymentItemsError) throw paymentItemsError;
        setPaymentItems(paymentItemsData || []);

        const { data: transactionsData, error: transactionsError } = await supabase
          .from('transactions')
          .select('*')
          .in('order_id', orderIds)
          .order('created_at', { ascending: false });
        if (transactionsError) throw transactionsError;
        setTransactions(transactionsData || []);
      }
    } catch (error) {
      console.error('Error fetching customer data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✨ DEĞİŞİKLİK BURADA BAŞLIYOR ✨
  const handleGeneratePDF = async (order: Order & { order_items: OrderItem[] }) => {
    if (!customer || !order.order_items) {
      alert('PDF oluşturulamadı: Müşteri veya sipariş kalemleri eksik.');
      return;
    }

    setPdfLoadingOrderId(order.id);
    setPdfStatus('loading');
    try {
      // 1. Tüm ödeme kalemleri arasından sadece bu siparişe ait olanları filtrele.
      const relevantPaymentItems = paymentItems.filter(p => p.order_id === order.id);

      // 2. Filtrelenmiş ödeme kalemlerini PDF oluşturma fonksiyonuna gönder.
      const generatedUrl = await generateOrderPDF(order, customer, order.order_items, relevantPaymentItems);
      setPdfUrl(generatedUrl);
      setPdfStatus('success');
    } catch (error) {
      console.error('Error generating PDF:', error);
      setPdfStatus('error');
    } finally {
      setPdfLoadingOrderId(null);
    }
  };
  // ✨ DEĞİŞİKLİK BURADA BİTİYOR ✨

  const closePdfModal = () => {
    if (pdfUrl) {
      window.URL.revokeObjectURL(pdfUrl);
    }
    setPdfStatus('idle');
    setPdfUrl(null);
  };

  const handleAddPayment = (order: Order) => {
    setSelectedOrder(order);
    setShowPaymentModal(true);
  };

  const handlePaymentAdded = async () => {
    await fetchCustomerData();
    setShowPaymentModal(false);
    setSelectedOrder(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-12">
        <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Müşteri bulunamadı</h3>
        <button
          onClick={() => navigate('/customers')}
          className="text-blue-600 hover:text-blue-700"
        >
          Müşteri listesine dön
        </button>
      </div>
    );
  }

  const totalSpent = orders.reduce((sum, order) => sum + order.total_amount, 0);
  const totalPaid = orders.reduce((sum, order) => sum + order.paid_amount, 0);
  const totalRemaining = orders.reduce((sum, order) => sum + order.remaining_amount, 0);
  const ordersWithDebt = orders.filter(order => order.remaining_amount > 0);

  const statusColors = {
    draft: 'bg-gray-100 text-gray-800',
    confirmed: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800'
  };

  const statusLabels = {
    draft: 'Taslak',
    confirmed: 'Onaylandı',
    completed: 'Tamamlandı',
    cancelled: 'İptal Edildi'
  };

  const paymentMethodLabels = {
    cash: 'Nakit',
    credit_card: 'Kredi Kartı',
    bank_transfer: 'Havale',
    installment: 'Taksit',
    credit: 'Kredi',
    swap: '2.El Takas'
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PdfStatusModal
        status={pdfStatus}
        pdfUrl={pdfUrl}
        onClose={closePdfModal}
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center space-x-4"
      >
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate('/customers')}
          className="p-3 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {customer.first_name} {customer.last_name}
          </h1>
          <p className="text-sm text-gray-500 mt-1">Müşteri Detayları ve Cari Hesap</p>
        </div>
      </motion.div>

      {/* Customer Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <User className="w-6 h-6 mr-3 text-blue-600" />
              Kişisel Bilgiler
            </h2>
            <div className="space-y-4">
              {customer.birth_date && (
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-700">
                    {new Date(customer.birth_date).toLocaleDateString('tr-TR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              )}
              <div className="flex items-center space-x-3">
                <Phone className="w-5 h-5 text-gray-400" />
                <span className="text-gray-700">{customer.phone}</span>
              </div>
              {customer.email && (
                <div className="flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-700">{customer.email}</span>
                </div>
              )}
              {customer.address && (
                <div className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                  <span className="text-gray-700">{customer.address}</span>
                </div>
              )}
              {customer.tc_identity && (
                <div className="flex items-center space-x-3">
                  <CreditCard className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-700">
                    TC: {customer.tc_identity}
                    {customer.tc_serial && ` (${customer.tc_serial})`}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <DollarSign className="w-6 h-6 mr-3 text-green-600" />
              Finansal Özet
            </h2>
            <div className="grid grid-cols-1 gap-4">
              <div className="p-4 bg-blue-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-blue-600">Toplam Harcama</span>
                  <span className="text-lg font-bold text-blue-700">₺{totalSpent.toLocaleString('tr-TR')}</span>
                </div>
              </div>
              <div className="p-4 bg-green-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-green-600">Ödenen Tutar</span>
                  <span className="text-lg font-bold text-green-700">₺{totalPaid.toLocaleString('tr-TR')}</span>
                </div>
              </div>
              <div className="p-4 bg-red-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-red-600">Kalan Borç</span>
                  <span className="text-lg font-bold text-red-700">₺{totalRemaining.toLocaleString('tr-TR')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Toplam Sipariş</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{orders.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-500">
              <ShoppingCart className="w-6 h-6 text-white" />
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
              <p className="text-sm font-medium text-gray-600">Borçlu Sipariş</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{ordersWithDebt.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-amber-500">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ortalama Sipariş</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ₺{orders.length > 0 ? Math.round(totalSpent / orders.length).toLocaleString('tr-TR') : '0'}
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
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Kayıt Tarihi</p>
              <p className="text-lg font-bold text-gray-900 mt-2">
                {new Date(customer.created_at).toLocaleDateString('tr-TR')}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-purple-500">
              <Calendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white rounded-2xl shadow-sm border border-gray-100"
      >
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-8">
            {[
              { id: 'summary', label: 'Özet', count: null },
              { id: 'account', label: 'Cari Hesap', count: ordersWithDebt.length },
              { id: 'orders', label: 'Siparişler', count: orders.length },
              { id: 'payments', label: 'Ödemeler', count: paymentItems.length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-8">
          {activeTab === 'summary' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Müşteri Özeti</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-700">Son Siparişler</h4>
                  {orders.slice(0, 3).map(order => (
                    <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">#{order.id.slice(0, 8)}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(order.order_date).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          ₺{order.total_amount.toLocaleString('tr-TR')}
                        </p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status as keyof typeof statusColors]}`}>
                          {statusLabels[order.status as keyof typeof statusLabels]}
                        </span>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <p className="text-gray-500 text-sm">Henüz sipariş yok</p>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium text-gray-700">Son Ödemeler</h4>
                  {paymentItems.slice(0, 3).map(payment => (
                    <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{payment.description}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(payment.created_at).toLocaleDateString('tr-TR')} - {paymentMethodLabels[payment.payment_method as keyof typeof paymentMethodLabels]}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600">
                          ₺{payment.amount.toLocaleString('tr-TR')}
                        </p>
                      </div>
                    </div>
                  ))}
                  {paymentItems.length === 0 && (
                    <p className="text-gray-500 text-sm">Henüz ödeme yok</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Cari Hesap - Borçlu Siparişler</h3>
                {totalRemaining > 0 && (
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Toplam Borç</p>
                    <p className="text-2xl font-bold text-red-600">₺{totalRemaining.toLocaleString('tr-TR')}</p>
                  </div>
                )}
              </div>

              {ordersWithDebt.map(order => (
                <div key={order.id} className="p-6 border border-red-200 rounded-xl bg-red-50">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-semibold text-gray-900">Sipariş #{order.id.slice(0, 8)}</h4>
                      <p className="text-sm text-gray-600">
                        {new Date(order.order_date).toLocaleDateString('tr-TR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Kalan Borç</p>
                      <p className="text-xl font-bold text-red-600">₺{order.remaining_amount.toLocaleString('tr-TR')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Toplam Tutar</p>
                      <p className="text-sm text-gray-600">₺{order.total_amount.toLocaleString('tr-TR')}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Ödenen</p>
                      <p className="text-sm text-green-600">₺{order.paid_amount.toLocaleString('tr-TR')}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Durum</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status as keyof typeof statusColors]}`}>
                        {statusLabels[order.status as keyof typeof statusLabels]}
                      </span>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleAddPayment(order)}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-2 px-4 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Ödeme Ekle
                  </motion.button>
                </div>
              ))}

              {ordersWithDebt.length === 0 && (
                <div className="text-center py-12">
                  <DollarSign className="w-12 h-12 text-green-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Borç bulunmuyor!</h3>
                  <p className="text-gray-500">Bu müşterinin tüm siparişleri ödenmiş durumda.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Siparişler ({orders.length})</h3>
              {orders.map(order => (
                <div key={order.id} className="p-6 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <h4 className="font-semibold text-gray-900">Sipariş #{order.id.slice(0, 8)}</h4>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status as keyof typeof statusColors]}`}>
                          {statusLabels[order.status as keyof typeof statusLabels]}
                        </span>
                        {order.remaining_amount > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            Borçlu
                          </span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Tarih</p>
                          <p className="text-sm text-gray-600">
                            {new Date(order.order_date).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Toplam</p>
                          <p className="text-sm text-gray-600">₺{order.total_amount.toLocaleString('tr-TR')}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Ödenen</p>
                          <p className="text-sm text-green-600">₺{order.paid_amount.toLocaleString('tr-TR')}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Kalan</p>
                          <p className="text-sm text-red-600">₺{order.remaining_amount.toLocaleString('tr-TR')}</p>
                        </div>
                      </div>

                      {order.remaining_amount > 0 && (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleAddPayment(order)}
                          className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors text-sm"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Ödeme Ekle
                        </motion.button>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleGeneratePDF(order)} disabled={pdfLoadingOrderId === order.id} className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed" title="PDF İndir">
                            {pdfLoadingOrderId === order.id ? (<Loader className="w-4 h-4 animate-spin" />) : (<Download className="w-4 h-4" />)}
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => navigate(`/orders/${order.id}`)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Sipariş Detayını Görüntüle"
                        >
                          <Eye className="w-5 h-5" />
                        </motion.button>
                    </div>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <div className="text-center py-12">
                  <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Bu müşterinin henüz siparişi bulunmuyor</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Ödemeler ({paymentItems.length})</h3>
              {paymentItems.map(payment => (
                <div key={payment.id} className="p-6 border border-gray-200 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-green-100">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{payment.description}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(payment.created_at).toLocaleDateString('tr-TR')} - {' '}
                          {paymentMethodLabels[payment.payment_method as keyof typeof paymentMethodLabels]}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">
                        ₺{payment.amount.toLocaleString('tr-TR')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {paymentItems.length === 0 && (
                <div className="text-center py-12">
                  <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Bu müşterinin henüz ödemesi bulunmuyor</p>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Payment Modal */}
      {selectedOrder && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          order={selectedOrder}
          onPaymentAdded={handlePaymentAdded}
        />
      )}
    </div>
  )
}
