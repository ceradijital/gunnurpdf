// src/pages/OrderDetail.tsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Package, User, Calendar, DollarSign, CreditCard, FileText, Download, Edit, Trash2, Plus, Eye, MapPin, Phone, Mail, Image, Loader, Tag, Percent, MessageSquare, Repeat } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Order, OrderItem as OrderItemType, Customer, PaymentItem, Bank, UsedVehicle } from '../types';
import { generateOrderPDF } from '../utils/pdfGenerator';
import PaymentModal from '../components/PaymentModal';
import ConfirmationModal from '../components/ConfirmationModal';
import PdfStatusModal from '../components/PdfStatusModal';
import { formatCurrency } from '../utils/formatters';
import { getPaymentMethodLabels } from '../utils/paymentMethods';


interface OrderItemWithDetails extends OrderItemType {
    product: {
        id: string;
        image_url?: string;
        model: {
            name: string;
            brand: {
                name: string;
            }
        }
    }
}

export default function OrderDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItemWithDetails[]>([]);
  const [paymentItems, setPaymentItems] = useState<(PaymentItem & { bank: Bank | null; used_vehicle: UsedVehicle | null; })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [paymentMethodLabels, setPaymentMethodLabels] = useState<Record<string, string>>({});

  const [pdfStatus, setPdfStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchOrderDetails();
      fetchPaymentMethodLabels();
    }
  }, [id]);

  const fetchPaymentMethodLabels = async () => {
    const labels = await getPaymentMethodLabels();
    setPaymentMethodLabels(labels);
  };

  const fetchOrderDetails = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select(`*, customer:customers(*)`)
        .eq('id', id)
        .single();
      if (orderError) throw orderError;
      setOrder(orderData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select(`
            *, 
            product:products(
                *,
                model:models!fk_products_model_id(
                    name,
                    brand:brands!fk_models_brand_id(name)
                )
            ), 
            discount:discounts(*)
        `)
        .eq('order_id', id);
        
      if (itemsError) throw itemsError;
      setOrderItems((itemsData as OrderItemWithDetails[]) || []);

      const { data: paymentsData, error: paymentsError } = await supabase
        .from('payment_items')
        .select('*, bank:banks(*), used_vehicle:used_vehicles(*)')
        .eq('order_id', id)
        .order('created_at', { ascending: false });
      if (paymentsError) throw paymentsError;
      setPaymentItems(paymentsData as any || []);

    } catch (error) {
      console.error('Error fetching order details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    if (!order || !order.customer || !orderItems) {
      alert('PDF oluşturulamadı: Eksik veri');
      return;
    }

    setPdfStatus('loading');
    try {
      const generatedUrl = await generateOrderPDF(order, order.customer as Customer, orderItems, paymentItems);
      
      setPdfUrl(generatedUrl);
      setPdfStatus('success');

    } catch (error) {
      console.error('Error generating PDF:', error);
      setPdfStatus('error');
    }
  };
  
  const closePdfModal = () => {
      if (pdfUrl) {
          window.URL.revokeObjectURL(pdfUrl);
      }
      setPdfStatus('idle');
      setPdfUrl(null);
  };

  const handleDeleteOrder = async () => {
    if (!order) return;
    setDeleteLoading(true);
    try {
      await supabase.from('orders').delete().eq('id', order.id);
      navigate('/orders');
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Sipariş silinirken bir hata oluştu');
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  const handlePaymentAdded = () => {
    fetchOrderDetails();
    setShowPaymentModal(false);
  };

  const getOrderTotals = () => {
    const subtotal = orderItems.reduce((sum, item) => sum + ((item.original_price || item.unit_price) * item.quantity), 0);
    const totalDiscount = orderItems.reduce((sum, item) => sum + ((item.discount_amount || 0) * item.quantity), 0);
    const total = orderItems.reduce((sum, item) => sum + item.total_price, 0);
    
    return {
      subtotal,
      totalDiscount,
      total
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Sipariş bulunamadı</h3>
        <button onClick={() => navigate('/orders')} className="text-blue-600 hover:text-blue-700">
          Siparişler listesine dön
        </button>
      </div>
    );
  }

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

  const totals = getOrderTotals();
  const tradeInVehicle = paymentItems.find(p => p.payment_method === 'swap' && p.used_vehicle)?.used_vehicle;


  return (
    <div className="max-w-6xl mx-auto space-y-6 p-4 md:p-0">
      <PdfStatusModal
        status={pdfStatus}
        pdfUrl={pdfUrl}
        onClose={closePdfModal}
      />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/orders')} className="p-3 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200">
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sipariş #{order.id.slice(0, 8)}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {new Date(order.order_date).toLocaleDateString('tr-TR')} tarihli sipariş
              {totals.totalDiscount > 0 && (
                <span className="inline-flex items-center ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <Tag className="w-3 h-3 mr-1" />
                  İndirimli Sipariş
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 self-end md:self-center">
          {order.remaining_amount > 0 && (
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowPaymentModal(true)} className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
              <Plus className="w-4 h-4 mr-2" />
              Ödeme Ekle
            </motion.button>
          )}

          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleGeneratePDF} disabled={pdfStatus === 'loading'} className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {pdfStatus === 'loading' ? (<Loader className="w-4 h-4 mr-2 animate-spin" />) : (<Download className="w-4 h-4 mr-2" />)}
            PDF İndir
          </motion.button>

          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowDeleteModal(true)} className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
            <Trash2 className="w-4 h-4 mr-2" />
            Sil
          </motion.button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-3 mb-4">
              <Package className="w-8 h-8 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Sipariş Durumu</h3>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status as keyof typeof statusColors]}`}>
                  {statusLabels[order.status as keyof typeof statusLabels]}
                </span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-xl">
                <DollarSign className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Toplam Tutar</p>
                <p className="text-2xl font-bold text-blue-600">₺{formatCurrency(order.total_amount)}</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-xl">
                <CreditCard className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Ödenen Tutar</p>
                <p className="text-2xl font-bold text-green-600">₺{formatCurrency(order.paid_amount)}</p>
              </div>
              <div className={`text-center p-4 rounded-xl ${order.remaining_amount > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                <Calendar className="w-8 h-8 mx-auto mb-2" style={{ color: order.remaining_amount > 0 ? '#dc2626' : '#16a34a' }} />
                <p className="text-sm text-gray-600">Kalan Tutar</p>
                <p className={`text-2xl font-bold ${order.remaining_amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  ₺{formatCurrency(order.remaining_amount)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <User className="w-6 h-6 mr-3 text-blue-600" />
            Müşteri Bilgileri
          </h3>
          {order.customer && (
            <div className="space-y-4">
              <div>
                <p className="text-lg font-semibold text-gray-900">
                  {order.customer.first_name} {order.customer.last_name}
                </p>
              </div>
              <div className="flex items-center space-x-3"><Phone className="w-4 h-4 text-gray-400" /><span className="text-gray-700">{order.customer.phone}</span></div>
              {order.customer.email && (<div className="flex items-center space-x-3"><Mail className="w-4 h-4 text-gray-400" /><span className="text-gray-700">{order.customer.email}</span></div>)}
              {order.customer.address && (<div className="flex items-start space-x-3"><MapPin className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" /><span className="text-gray-700">{order.customer.address}</span></div>)}
              {order.customer.tc_identity && (<div className="pt-4 border-t border-gray-100"><p className="text-sm text-gray-600"><strong>TC Kimlik:</strong> {order.customer.tc_identity}</p></div>)}
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => navigate(`/customers/${order.customer?.id}`)} className="w-full mt-4 p-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors flex items-center justify-center">
                <Eye className="w-4 h-4 mr-2" />
                Müşteri Detayını Görüntüle
              </motion.button>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-green-600" />
            Sipariş Bilgileri
          </h3>
          <div className="space-y-4">
            {order.notes && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Notlar</p>
                <p className="text-gray-800 bg-gray-50/70 px-4 py-3 rounded-lg text-sm whitespace-pre-wrap leading-relaxed">{order.notes}</p>
              </div>
            )}
            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">Oluşturulma: {new Date(order.created_at).toLocaleString('tr-TR')}</p>
              <p className="text-xs text-gray-500">Güncellenme: {new Date(order.updated_at).toLocaleString('tr-TR')}</p>
            </div>
          </div>
        </motion.div>
      </div>

       {tradeInVehicle && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white rounded-2xl p-8 shadow-sm border border-orange-200">
                <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                    <Repeat className="w-6 h-6 mr-3 text-orange-600" />
                    Takas Araç Bilgileri
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                        <p className="font-medium text-gray-500">Ruhsat Sahibi</p>
                        <p className="text-gray-800 font-semibold">{tradeInVehicle.owner_name}</p>
                    </div>
                        <div>
                        <p className="font-medium text-gray-500">Plaka</p>
                        <p className="text-gray-800 font-semibold">{tradeInVehicle.license_plate}</p>
                    </div>
                        <div>
                        <p className="font-medium text-gray-500">Telefon</p>
                        <p className="text-gray-800 font-semibold">{tradeInVehicle.phone_number || 'N/A'}</p>
                    </div>
                </div>
            </motion.div>
        )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-8 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900">Sipariş Kalemleri ({orderItems.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Ürün</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Miktar</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Birim Fiyat</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">İndirim</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Toplam</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {orderItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mr-4 flex-shrink-0">
                        {item.product?.image_url ? (<img src={item.product.image_url} alt={item.product.model.name} className="w-12 h-12 object-cover rounded-lg" />) : (<Package className="w-6 h-6 text-gray-400" />)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                            {item.product?.model?.brand?.name} {item.product?.model?.name}
                        </p>
                        {item.discount && (<div className="flex items-center mt-1"><Tag className="w-3 h-3 text-orange-500 mr-1" /><span className="text-xs text-orange-600 font-medium">{item.discount.name}</span></div>)}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{item.quantity}</td>
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      {item.discount_amount && item.discount_amount > 0 ? (<><p className="text-gray-500 line-through">₺{formatCurrency(item.original_price || 0)}</p><p className="text-green-600 font-medium">₺{formatCurrency(item.unit_price)}</p></>) : (<p className="text-gray-900">₺{formatCurrency(item.unit_price)}</p>)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {item.discount_amount && item.quantity && item.discount_amount > 0 ? (
                      <div className="text-sm">
                        <p className="text-red-600 font-medium">-₺{formatCurrency(item.discount_amount * item.quantity)}</p>
                        <p className="text-xs text-gray-500">({item.quantity} x ₺{formatCurrency(item.discount_amount)})</p>
                      </div>
                    ) : (<span className="text-gray-400 text-sm">-</span>)}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">₺{formatCurrency(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-end">
            <div className="text-right space-y-2">
              {totals.totalDiscount > 0 ? (
                <>
                  <div className="flex justify-between items-center min-w-64 gap-8">
                    <span className="text-gray-600">Ara Toplam:</span>
                    <span className="font-medium">₺{formatCurrency(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-red-600">Toplam İndirim:</span>
                    <span className="font-medium text-red-600">-₺{formatCurrency(totals.totalDiscount)}</span>
                  </div>
                  <div className="border-t border-gray-300 pt-2 mt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-gray-900">Genel Toplam:</span>
                      <span className="text-lg font-bold text-gray-900">₺{formatCurrency(order.total_amount)}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center min-w-64">
                  <span className="text-lg font-semibold text-gray-900">Genel Toplam:</span>
                  <span className="text-lg font-bold text-gray-900">₺{formatCurrency(order.total_amount)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {paymentItems.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-white rounded-2xl shadow-sm border border-gray-100">
          <div className="p-8 border-b border-gray-200">
            <h3 className="text-xl font-semibold text-gray-900">Ödeme Geçmişi ({paymentItems.length})</h3>
          </div>
          <div className="p-8">
            <div className="space-y-4">
              {paymentItems.map((payment) => (
                <div key={payment.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-green-50/50 rounded-lg border border-green-200 gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CreditCard className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{paymentMethodLabels[payment.payment_method] || payment.payment_method}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(payment.created_at).toLocaleDateString('tr-TR')}
                      </p>
                      {payment.description && (
                        <p className="text-sm text-green-800 mt-1 flex items-center">
                          <MessageSquare className="w-3 h-3 mr-1.5 flex-shrink-0" />
                         {payment.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right sm:text-right w-full sm:w-auto">
                    <p className="text-lg font-bold text-green-700">
                      ₺{formatCurrency(payment.amount)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {order && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          order={order}
          onPaymentAdded={handlePaymentAdded}
        />
      )}

      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteOrder}
        title="Siparişi Sil"
        message="Bu siparişi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz."
        confirmText="Sil"
        cancelText="İptal"
        type="danger"
        loading={deleteLoading}
      />
    </div>
  );
}