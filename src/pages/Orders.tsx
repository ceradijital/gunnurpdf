// src/pages/Orders.tsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Eye, Download, ShoppingCart, Calendar, DollarSign, User, Loader, CreditCard, Clock, Filter, Trash2 } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Order, OrderItem, Customer, PaymentItem, Bank, UsedVehicle, Product } from '../types';
import { generateOrderPDF } from '../utils/pdfGenerator';
import ConfirmationModal from '../components/ConfirmationModal';
import PdfStatusModal from '../components/PdfStatusModal';
import { getPaymentMethodLabels } from '../utils/paymentMethods';
import { formatCurrency } from '../utils/formatters';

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

const getPaymentStatusBadge = (remainingAmount: number) => {
    if (remainingAmount > 0) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">₺{formatCurrency(remainingAmount)}</span>;
    }
    return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Ödeme Tamamlandı</span>;
};


export default function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<(Order & { order_items: (OrderItem & { product: Product })[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'all' | 'down_payment' | 'completed'>('all');
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [paymentMethodLabels, setPaymentMethodLabels] = useState<Record<string, string>>({});

  const [pdfStatus, setPdfStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoadingOrderId, setPdfLoadingOrderId] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();
    fetchPaymentMethodLabels();
  }, []);

  const fetchPaymentMethodLabels = async () => {
    try {
      const labels = await getPaymentMethodLabels();
      setPaymentMethodLabels(labels);
    } catch (error) {
      console.error('Error fetching payment method labels:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *, 
          customer:customers(*),
          order_items(
            *, 
            product:products(*, model:models!fk_products_model_id(name, brand:brands!fk_models_brand_id(name))), 
            discount:discounts(*)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data as any || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteOrderId) return;
    setDeleteLoading(true);
    try {
      await supabase.from('orders').delete().eq('id', deleteOrderId);
      setOrders(orders.filter(o => o.id !== deleteOrderId));
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Sipariş silinirken bir hata oluştu');
    } finally {
      setDeleteLoading(false);
      setDeleteOrderId(null);
    }
  };

  const handleGeneratePDF = async (e: React.MouseEvent, order: Order) => {
    e.stopPropagation();
    if (!order.customer) {
        alert('PDF oluşturulamadı: Müşteri bilgisi eksik.');
        return;
    }
    
    setPdfLoadingOrderId(order.id);
    setPdfStatus('loading');

    try {
        const { data: orderItemsData, error: itemsError } = await supabase
            .from('order_items')
            .select(`*, product:products(*, model:models!fk_products_model_id(name, brand:brands!fk_models_brand_id(name))), discount:discounts(*)`)
            .eq('order_id', order.id);
            
        const { data: paymentItemsData, error: paymentsError } = await supabase
            .from('payment_items')
            .select('*, bank:banks(*), used_vehicle:used_vehicles(*)')
            .eq('order_id', order.id);

        if (itemsError || paymentsError) throw itemsError || paymentsError;
        if (!orderItemsData) throw new Error('Sipariş kalemleri bulunamadı.');

        const typedOrderItems = (orderItemsData as (OrderItem & { product: any, discount: any })[]) || [];
        const typedPaymentItems = (paymentItemsData as (PaymentItem & { bank: Bank | null; used_vehicle: UsedVehicle | null; })[]) || [];
        
        // Frontend PDF oluşturucuyu çağır
        const generatedUrl = await generateOrderPDF(order, order.customer as Customer, typedOrderItems, typedPaymentItems);
        
        setPdfUrl(generatedUrl);
        setPdfStatus('success');
    } catch (error) {
        console.error('Error generating PDF:', error);
        setPdfStatus('error');
    } finally {
        setPdfLoadingOrderId(null);
    }
  };


  const closePdfModal = () => {
      if (pdfUrl) {
          window.URL.revokeObjectURL(pdfUrl);
      }
      setPdfStatus('idle');
      setPdfUrl(null);
  };

  const handleRowClick = (orderId: string) => {
    navigate(`/orders/${orderId}`)
  }

  const getFilteredOrders = () => {
    let filtered = orders.filter(order => {
      const searchString = `${order.id} ${order.customer?.first_name || ''} ${order.customer?.last_name || ''} ${order.customer?.email || ''}`.toLowerCase();
      const matchesSearch = searchString.includes(searchTerm.toLowerCase());
      const matchesStatus = !statusFilter || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    switch (activeTab) {
      case 'down_payment':
        return filtered.filter(order => order.remaining_amount > 0 && order.status !== 'cancelled');
      case 'completed':
        return filtered.filter(order => order.remaining_amount === 0 && order.status === 'completed');
      default:
        return filtered;
    }
  };

  const filteredOrders = getFilteredOrders();
  const downPaymentOrders = orders.filter(order => order.remaining_amount > 0 && order.status !== 'cancelled');
  const completedOrders = orders.filter(order => order.remaining_amount === 0 && order.status === 'completed');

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

  return (
    <div className="space-y-6">
        <PdfStatusModal
            status={pdfStatus}
            pdfUrl={pdfUrl}
            onClose={closePdfModal}
        />

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Sipariş Yönetimi</h1>
                <p className="mt-1 text-sm text-gray-500">Siparişlerinizi oluşturun, takip edin ve peşinat durumlarını yönetin</p>
            </div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <NavLink to="/orders/new" className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Sipariş
                </NavLink>
            </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-8">
              {[
                { id: 'all', label: 'Tüm Siparişler', count: orders.length, icon: ShoppingCart },
                { id: 'down_payment', label: 'Açık Hesaplar', count: downPaymentOrders.length, icon: CreditCard },
                { id: 'completed', label: 'Kapanan Siparişler', count: completedOrders.length, icon: Clock }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mr-2" />
                  {tab.label}
                  <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input type="text" placeholder="Sipariş ID veya müşteri adı ile ara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                </div>
                <div className="sm:w-48">
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                        <option value="">Tüm Durumlar</option>
                        <option value="draft">Taslak</option>
                        <option value="confirmed">Onaylandı</option>
                        <option value="completed">Tamamlandı</option>
                        <option value="cancelled">İptal Edildi</option>
                    </select>
                </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sipariş</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tarih</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Müşteri</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kalan Ödeme</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Toplam Tutar</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Satış Kanalı</th>
                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">İşlemler</span></th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <AnimatePresence>
                    {filteredOrders.map((order) => (
                      <motion.tr
                        key={order.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleRowClick(order.id)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#{order.id.slice(0, 8)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{new Date(order.order_date).toLocaleDateString('tr-TR')}</div>
                            <div className="text-sm text-gray-500">{new Date(order.order_date).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{order.customer?.first_name} {order.customer?.last_name}</div>
                            <div className="text-sm text-gray-500">{order.customer?.email}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">{getPaymentStatusBadge(order.remaining_amount)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">₺{formatCurrency(order.total_amount)}</div>
                            <div className="text-sm text-gray-500">{order.order_items.length} ürün</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center text-sm text-gray-700">
                                <ShoppingCart size={16} className="mr-2 text-gray-400" />
                                Manuel Sipariş
                            </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <motion.button whileHover={{ scale: 1.1 }} onClick={(e) => handleGeneratePDF(e, order)} disabled={pdfLoadingOrderId === order.id} className="p-2 text-gray-400 hover:text-blue-600" title="PDF İndir">{pdfLoadingOrderId === order.id ? <Loader className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}</motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); navigate(`/orders/${order.id}`); }} className="p-2 text-gray-400 hover:text-green-600" title="Detayları Görüntüle"><Eye className="w-4 h-4" /></motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); setDeleteOrderId(order.id) }} className="p-2 text-gray-400 hover:text-red-600" title="Sil"><Trash2 className="w-4 h-4" /></motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {filteredOrders.length === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                    <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {activeTab === 'down_payment' && 'Açık hesaplı sipariş bulunamadı'}
                      {activeTab === 'completed' && 'Tamamlanan sipariş bulunamadı'}
                      {activeTab === 'all' && 'Sipariş bulunamadı'}
                    </h3>
                    <p className="text-gray-500 mb-6">
                      {activeTab === 'down_payment' && 'Henüz borcu olan sipariş yok.'}
                      {activeTab === 'completed' && 'Henüz tamamen ödenmiş sipariş yok.'}
                      {activeTab === 'all' && (searchTerm || statusFilter ? 'Arama kriterlerinize uygun sipariş bulunamadı.' : 'Henüz hiç sipariş oluşturulmamış.')}
                    </p>
                    <NavLink to="/orders/new" className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
                        <Plus className="w-4 h-4 mr-2" />
                        {activeTab === 'all' ? 'İlk siparişinizi oluşturun' : 'Yeni Sipariş Oluştur'}
                    </NavLink>
                </motion.div>
            )}
          </div>
        </motion.div>

        <ConfirmationModal
            isOpen={!!deleteOrderId}
            onClose={() => setDeleteOrderId(null)}
            onConfirm={handleDelete}
            title="Siparişi Sil"
            message="Bu siparişi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve sipariş ile ilgili tüm veriler silinecektir."
            confirmText="Sil"
            cancelText="İptal"
            type="danger"
            loading={deleteLoading}
        />
    </div>
  );
}