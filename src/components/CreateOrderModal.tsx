import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Package, CreditCard, FileText, CheckCircle, Plus, Search, ArrowRight, ArrowLeft, Tag, Palette, Calendar, Car, Trash2, ChevronDown, Warehouse, AlertTriangle, Banknote, Minus, Building, Filter, MessageSquare, BadgePercent, Repeat } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Customer, Product, Discount, PaymentMethod, Warehouse as WarehouseType, Bank, Brand, Model } from '../types';
import { calculateDiscount, formatCurrency } from '../utils/formatters';
import CustomerModal from './CustomerModal';
import ChassisInput from './ChassisInput';
import CurrencyInput from './CurrencyInput';

// Arayüzler
interface OrderItem {
  product: Product;
  quantity: number;
  unit_price: number;
  total_price: number;
  discount?: Discount;
  discount_amount: number;
  original_price: number;
  manual_discount_description?: string;
  selectedVariant: {
    color?: string;
    modelYear?: string;
  };
  chassis_number: string;
  warehouse_id: string;
}

interface TradeInVehicleForm {
    ownerName: string;
    licensePlate: string;
    phoneNumber: string;
}

interface DownPayment {
  method: string;
  amount: number;
  bank_id?: string | null;
  description?: string;
  tradeInVehicle?: TradeInVehicleForm | null;
}

interface PaymentInfo {
  type: 'full' | 'down_payment' | 'no_payment';
  down_payments: DownPayment[];
  remaining_payment_method: string;
}

interface CreateOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (orderId: string) => void;
}

type Step = 'customer' | 'products' | 'payment' | 'summary';

// Manuel İndirim Modalı
const ManualDiscountModal = ({
    isOpen,
    onClose,
    onApply,
    currentItem
}: {
    isOpen: boolean;
    onClose: () => void;
    onApply: (amount: number, description: string) => void;
    currentItem: OrderItem | null;
}) => {
    const [amount, setAmount] = useState(0);
    const [description, setDescription] = useState('');

    if (!isOpen || !currentItem) return null;

    const handleApply = () => {
        onApply(amount, description);
        setAmount(0);
        setDescription('');
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-30" onClick={onClose} />
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                    <h3 className="text-lg font-semibold mb-4">Manuel İndirim Uygula</h3>
                    <p className="text-sm text-gray-600 mb-4">{currentItem.product.model?.name} ürünü için indirim tutarını girin.</p>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">İndirim Tutarı (₺)</label>
                            <CurrencyInput value={amount} onChange={setAmount} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">İndirim Açıklaması</label>
                            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Örn: Pazarlık, özel kampanya" className="w-full p-2 border rounded-lg" />
                        </div>
                    </div>
                    <div className="flex justify-end space-x-3 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg text-sm">İptal</button>
                        <button onClick={handleApply} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Uygula</button>
                    </div>
                </motion.div>
            </div>
            )}
        </AnimatePresence>
    );
};

// 2. El Takas Modalı
const TradeInModal = ({
    isOpen,
    onClose,
    onSave
}: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (vehicle: TradeInVehicleForm) => void;
}) => {
    const [vehicle, setVehicle] = useState<TradeInVehicleForm>({ ownerName: '', licensePlate: '', phoneNumber: '' });
    if (!isOpen) return null;

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(vehicle);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center"><Repeat className="w-5 h-5 mr-2 text-orange-500" />2. El Takas Araç Bilgileri</h3>
                    <form onSubmit={handleSave} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Ruhsat Sahibi Adı Soyadı *</label>
                            <input type="text" value={vehicle.ownerName} onChange={(e) => setVehicle({...vehicle, ownerName: e.target.value})} required className="w-full p-2 border rounded-lg" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Plaka *</label>
                            <input type="text" value={vehicle.licensePlate} onChange={(e) => setVehicle({...vehicle, licensePlate: e.target.value.toUpperCase()})} required className="w-full p-2 border rounded-lg" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Telefon Numarası</label>
                            <input type="text" value={vehicle.phoneNumber} onChange={(e) => setVehicle({...vehicle, phoneNumber: e.target.value})} className="w-full p-2 border rounded-lg" />
                        </div>
                        <div className="flex justify-end space-x-3 mt-6">
                            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg text-sm">İptal</button>
                            <button type="submit" className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm">Kaydet ve Ekle</button>
                        </div>
                    </form>
                </motion.div>
            </div>
            )}
        </AnimatePresence>
    )
};


export default function CreateOrderModal({ isOpen, onClose, onSuccess }: CreateOrderModalProps) {
    const [currentStep, setCurrentStep] = useState<Step>('customer');
    const [loading, setLoading] = useState(false);
    
    // Data States
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [discounts, setDiscounts] = useState<Discount[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
    const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
    const [banks, setBanks] = useState<Bank[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [models, setModels] = useState<Model[]>([]);
  
    // Step States
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [customerSearch, setCustomerSearch] = useState('');
    const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
    const [showCustomerModal, setShowCustomerModal] = useState(false);
    
    const [productSearch, setProductSearch] = useState('');
    const [selectedBrand, setSelectedBrand] = useState<string>('');
    const [selectedModel, setSelectedModel] = useState<string>('');
    const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
    const [stockErrors, setStockErrors] = useState<Record<string, string>>({});
    
    const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
  
    const [paymentInfo, setPaymentInfo] = useState<PaymentInfo>({
      type: 'full',
      down_payments: [{ method: 'cash', amount: 0, bank_id: null, description: '', tradeInVehicle: null }],
      remaining_payment_method: 'cash',
    });
    
    const [orderNotes, setOrderNotes] = useState('');
    const [showManualDiscountModal, setShowManualDiscountModal] = useState(false);
    const [discountingItemIndex, setDiscountingItemIndex] = useState<number | null>(null);
    
    const [showTradeInModal, setShowTradeInModal] = useState(false);
    const [activePaymentIndex, setActivePaymentIndex] = useState<number | null>(null);

    const steps = [
        { id: 'customer', label: 'Müşteri', icon: User, completed: !!selectedCustomer },
        { id: 'products', label: 'Ürünler', icon: Package, completed: orderItems.length > 0 && Object.keys(stockErrors).length === 0 },
        { id: 'payment', label: 'Ödeme', icon: CreditCard, completed: paymentInfo.type !== '' },
        { id: 'summary', label: 'Özet', icon: FileText, completed: false }
    ];

    const fetchInitialData = async () => {
        try {
          const { data: customersData } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
          setCustomers(customersData || []);
      
          const { data: productsData } = await supabase
            .from('products')
            .select(`*, model:models!fk_products_model_id(name, brand_id, brand:brands!fk_models_brand_id(name)), prices:product_prices(*)`)
            .gt('stock_quantity', 0)
            .order('name');
          setProducts(productsData || []);
      
          const { data: discountsData } = await supabase.from('discounts').select('*').eq('is_active', true).order('name');
          setDiscounts(discountsData || []);
      
          const { data: warehousesData } = await supabase.from('warehouses').select('*').eq('is_active', true).order('name');
          setWarehouses(warehousesData || []);
      
          const { data: banksData } = await supabase.from('banks').select('*').eq('is_active', true).order('name');
          setBanks(banksData || []);
          
          const { data: brandsData } = await supabase.from('brands').select('*').eq('is_active', true).order('name');
          setBrands(brandsData || []);
          
          const { data: methods, error: methodsError } = await supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order');
      
          if (methodsError) throw methodsError;
      
          setPaymentMethods(methods || []);
      
          if (methods && methods.length > 0) {
            setPaymentInfo(prev => ({ ...prev, down_payments: [{ method: 'cash', amount: 0, bank_id: null, description: '', tradeInVehicle: null }] }));
          }
      
        } catch (error) {
          console.error('Error fetching data:', error);
        }
      };

    useEffect(() => {
        if (isOpen) {
          fetchInitialData()
        }
      }, [isOpen])
      
      useEffect(() => {
        const fetchModelsForBrand = async () => {
            if (selectedBrand) {
                const { data } = await supabase.from('models').select('*').eq('brand_id', selectedBrand).order('name');
                setModels(data || []);
            } else {
                setModels([]);
            }
            setSelectedModel('');
        };
        fetchModelsForBrand();
      }, [selectedBrand]);

    const resetModal = () => {
        setCurrentStep('customer')
        setSelectedCustomer(null)
        setOrderItems([])
        setStockErrors({})
        setPaymentInfo({
          type: 'full',
          down_payments: [{ method: 'cash', amount: 0, bank_id: null, description: '', tradeInVehicle: null }],
          remaining_payment_method: 'cash',
        })
        setOrderNotes('')
        setCustomerSearch('')
        setProductSearch('')
        setSelectedBrand('')
        setSelectedModel('')
        setShowCustomerDropdown(false)
        setActiveItemIndex(null)
    }

    const handleClose = () => {
        resetModal()
        onClose()
    }
  
    const getFilteredCustomers = () => customers.filter(c => `${c.first_name} ${c.last_name} ${c.phone}`.toLowerCase().includes(customerSearch.toLowerCase()));
      
    const getFilteredProducts = () => {
        return products.filter(p => {
            const matchesBrand = !selectedBrand || p.model?.brand_id === selectedBrand;
            const matchesModel = !selectedModel || p.model_id === selectedModel;
            const matchesSearch = !productSearch || `${p.model?.brand?.name} ${p.model?.name}`.toLowerCase().includes(productSearch.toLowerCase());
            return matchesBrand && matchesModel && matchesSearch;
        });
    };
    
    const updateAllItemPricesForPaymentMethod = useCallback((methodCode: string | undefined) => {
        if (!methodCode || orderItems.length === 0) return;

        const newOrderItems = orderItems.map(item => {
            const product = item.product;
            const specificPrice = product.prices?.find(p => p.payment_method_code === methodCode)?.price;
            const newOriginalPrice = specificPrice !== undefined && specificPrice > 0 ? specificPrice : product.base_price;

            let newDiscountAmount = item.discount_amount;
            if (item.discount) {
                newDiscountAmount = calculateDiscount(newOriginalPrice, item.discount);
            } else if (item.manual_discount_description) {
                newDiscountAmount = Math.min(item.discount_amount, newOriginalPrice);
            }
            const newUnitPrice = newOriginalPrice - newDiscountAmount;

            return { 
                ...item, 
                original_price: newOriginalPrice, 
                unit_price: newUnitPrice, 
                total_price: newUnitPrice * item.quantity, 
                discount_amount: newDiscountAmount 
            };
        });
        
        if (JSON.stringify(newOrderItems) !== JSON.stringify(orderItems)) {
            setOrderItems(newOrderItems);
        }
    }, [orderItems]);

    useEffect(() => {
        let activePaymentMethod: string | undefined;

        if (paymentInfo.type === 'full') {
            activePaymentMethod = paymentInfo.down_payments[0]?.method;
        } else if (paymentInfo.type === 'down_payment') {
            activePaymentMethod = paymentInfo.remaining_payment_method;
        } else {
            activePaymentMethod = 'cash'; 
        }
        
        updateAllItemPricesForPaymentMethod(activePaymentMethod);
    }, [paymentInfo.type, paymentInfo.down_payments, paymentInfo.remaining_payment_method, updateAllItemPricesForPaymentMethod]);
    
    const getOrderTotals = () => {
        const subtotal = orderItems.reduce((sum, item) => sum + (item.original_price * item.quantity), 0);
        const totalDiscount = orderItems.reduce((sum, item) => sum + (item.discount_amount * item.quantity), 0);
        const total = subtotal - totalDiscount;
        return { subtotal, totalDiscount, total };
    };

    useEffect(() => {
        const currentTotal = getOrderTotals().total;
        if (paymentInfo.type === 'full' && paymentInfo.down_payments[0]?.amount !== currentTotal) {
            updateDownPayment(0, 'amount', currentTotal);
        }
    }, [orderItems, paymentInfo.type]);
    
    const addProductToOrder = (product: Product) => {
        let activePaymentMethod: string | undefined;
        if (paymentInfo.type === 'full') {
            activePaymentMethod = paymentInfo.down_payments[0]?.method;
        } else if (paymentInfo.type === 'down_payment') {
            activePaymentMethod = paymentInfo.remaining_payment_method;
        } else {
            activePaymentMethod = 'cash';
        }
        
        const specificPrice = product.prices?.find(p => p.payment_method_code === activePaymentMethod)?.price;
        const initialPrice = specificPrice !== undefined && specificPrice > 0 ? specificPrice : product.base_price;
        const variants = getProductVariants(product);
    
        const newItem: OrderItem = { 
            product, 
            quantity: 1, 
            unit_price: initialPrice, 
            total_price: initialPrice, 
            discount_amount: 0, 
            original_price: initialPrice, 
            selectedVariant: { 
                color: variants.colors.length > 0 ? variants.colors[0] : undefined, 
                modelYear: variants.modelYears.length > 0 ? variants.modelYears[0] : undefined 
            }, 
            chassis_number: '', 
            warehouse_id: warehouses.length > 0 ? warehouses[0].id : '' 
        };
        setOrderItems(prevItems => [...prevItems, newItem]);
        setActiveItemIndex(orderItems.length);
        setProductSearch('');
      };

    const getProductVariants = (product: Product) => {
        if (!product.variants) return { colors: [], modelYears: [] };
        try {
          const parsed = JSON.parse(product.variants);
          return { colors: Array.isArray(parsed.colors) ? parsed.colors : [], modelYears: Array.isArray(parsed.modelYears) ? parsed.modelYears : [] };
        } catch { return { colors: [], modelYears: [] }; }
    };

    const checkStock = useCallback(async (item: OrderItem) => {
        const variants = getProductVariants(item.product);
        const hasVariants = variants.colors.length > 0 || variants.modelYears.length > 0;
        if (!item.product || !item.warehouse_id || item.quantity <= 0) return;
        if (hasVariants && (!item.selectedVariant.color && !item.selectedVariant.modelYear)) {
          setStockErrors(prev => ({...prev, [item.product.id]: 'Lütfen ürün varyantını seçin.'}));
          return;
        }
        try {
          const variantsPayload = {
            ...(item.selectedVariant.color && { color: item.selectedVariant.color }),
            ...(item.selectedVariant.modelYear && { modelYear: item.selectedVariant.modelYear }),
          };
          const { data, error } = await supabase.from('warehouse_stocks').select('quantity').eq('product_id', item.product.id).eq('warehouse_id', item.warehouse_id).eq('variants', JSON.stringify(variantsPayload)).maybeSingle(); 
          if (error) throw error;
          const availableStock = data?.quantity || 0;
          if (item.quantity > availableStock) {
            const { data: alternativeStocks } = await supabase.from('warehouse_stocks').select('quantity, warehouse:warehouses(name)').eq('product_id', item.product.id).eq('variants', JSON.stringify(variantsPayload)).gt('quantity', 0);
            let hint = '';
            if (alternativeStocks && alternativeStocks.length > 0) {
              hint = ' Alternatif depolar: ' + alternativeStocks.map(s => `${s.warehouse?.name} (${s.quantity} adet)`).join(', ');
            }
            setStockErrors(prev => ({...prev, [item.product.id]: `Yetersiz stok! Bu depoda ${availableStock} adet mevcut.${hint}`}));
          } else {
            setStockErrors(prev => {
              const newErrors = {...prev};
              delete newErrors[item.product.id];
              return newErrors;
            });
          }
        } catch (e) {
          console.error("Varyant stok kontrol hatası", e);
          setStockErrors(prev => ({...prev, [item.product.id]: 'Stok kontrolü yapılamadı.'}));
        }
      }, []);

    useEffect(() => {
        orderItems.forEach(item => checkStock(item));
      }, [orderItems, checkStock]);
    
    const updateOrderItem = (index: number, updatedFields: Partial<OrderItem>) => {
        const updated = [...orderItems];
        const oldItem = updated[index];
        updated[index] = { ...oldItem, ...updatedFields };
    
        if (updatedFields.selectedVariant) { 
            updated[index].selectedVariant = { ...oldItem.selectedVariant, ...updatedFields.selectedVariant }; 
        }
    
        let finalPrice = updated[index].original_price;
        if (updated[index].discount_amount && updated[index].discount_amount > 0) {
            finalPrice = updated[index].original_price - updated[index].discount_amount;
        }
        
        updated[index].unit_price = finalPrice;
        updated[index].total_price = updated[index].quantity * finalPrice;
        
        if (updatedFields.quantity !== undefined || updatedFields.warehouse_id !== undefined || updatedFields.selectedVariant !== undefined) { 
          checkStock(updated[index]); 
        }
        setOrderItems(updated);
    };

    const removeOrderItem = (index: number) => {
        const itemToRemove = orderItems[index];
        setOrderItems(orderItems.filter((_, i) => i !== index));
        setStockErrors(prev => { const newErrors = { ...prev }; delete newErrors[itemToRemove.product.id]; return newErrors; });
        setActiveItemIndex(null);
    }
    
    const updateOrderItemDiscount = (index: number, discountId: string) => {
        const item = orderItems[index];
        let discountAmount = 0;
        let unitPrice = item.original_price;
        let discount: Discount | undefined = undefined;
    
        if (discountId) {
            discount = discounts.find(d => d.id === discountId);
            if (discount) {
                discountAmount = calculateDiscount(item.original_price, discount);
                unitPrice = item.original_price - discountAmount;
            }
        }
    
        updateOrderItem(index, {
            discount,
            discount_amount: discountAmount,
            unit_price: unitPrice,
            manual_discount_description: undefined
        });
    };

    const handleApplyManualDiscount = (amount: number, description: string) => {
        if (discountingItemIndex === null) return;
        const item = orderItems[discountingItemIndex];
        const newDiscountAmount = Math.min(amount, item.original_price);
        
        updateOrderItem(discountingItemIndex, {
            unit_price: item.original_price - newDiscountAmount,
            discount_amount: newDiscountAmount,
            discount: undefined,
            manual_discount_description: description || 'Manuel İndirim'
        });
        setShowManualDiscountModal(false);
        setDiscountingItemIndex(null);
    };
    
    const addDownPayment = () => {
        setPaymentInfo(prev => ({
          ...prev,
          down_payments: [...prev.down_payments, { 
            method: 'cash', // Varsayılanı 'nakit' yap
            amount: 0, 
            bank_id: null,
            description: '',
            tradeInVehicle: null
          }]
        }));
    };
    
    const removeDownPayment = (index: number) => {
        setPaymentInfo(prev => ({ ...prev, down_payments: prev.down_payments.filter((_, i) => i !== index) }));
    };
    
    const updateDownPayment = (index: number, field: keyof DownPayment, value: any) => {
        const newDownPayments = [...paymentInfo.down_payments];
        (newDownPayments[index] as any)[field] = field === 'amount' ? Number(value) : value;

        if (field === 'method' && value !== 'swap') {
            newDownPayments[index].tradeInVehicle = null;
        }

        setPaymentInfo(prev => ({ ...prev, down_payments: newDownPayments }));
    };

    const handleSaveTradeIn = (vehicle: TradeInVehicleForm) => {
        if (activePaymentIndex === null) return;
        updateDownPayment(activePaymentIndex, 'tradeInVehicle', vehicle);
    };
    
    const getTotalDownPayment = () => paymentInfo.down_payments.reduce((sum, p) => sum + p.amount, 0);
    
    const canProceedToNextStep = () => {
        switch (currentStep) {
          case 'customer': return !!selectedCustomer;
          case 'products': 
            return orderItems.length > 0 && Object.keys(stockErrors).length === 0;
          case 'payment': return paymentInfo.type !== '';
          case 'summary': return true;
          default: return false;
        }
    };
    
    const handleNext = () => {
        const stepOrder: Step[] = ['customer', 'products', 'payment', 'summary'];
        const currentIndex = stepOrder.indexOf(currentStep);
        if (currentIndex < stepOrder.length - 1) setCurrentStep(stepOrder[currentIndex + 1]);
    };
    
    const handlePrevious = () => {
        const stepOrder: Step[] = ['customer', 'products', 'payment', 'summary'];
        const currentIndex = stepOrder.indexOf(currentStep);
        if (currentIndex > 0) setCurrentStep(stepOrder[currentIndex - 1]);
    };
    
    const handleSubmit = async () => {
        if (!selectedCustomer) {
            alert('Lütfen bir müşteri seçin.');
            return;
        }
        setLoading(true);

        const paymentInfoPayload = {
            ...paymentInfo,
            down_payments: paymentInfo.down_payments.map(dp => ({
                ...dp,
                amount: Number(dp.amount) || 0,
                bank_id: dp.bank_id || null,
                tradeInVehicle: dp.method === 'swap' ? dp.tradeInVehicle : null
            }))
        };
        
        const orderPayload = {
            p_customer_id: selectedCustomer.id,
            p_order_items: orderItems.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
                unit_price: item.unit_price,
                total_price: item.total_price,
                discount_id: item.discount?.id || null,
                discount_amount: item.discount_amount,
                original_price: item.original_price,
                manual_discount_description: item.manual_discount_description,
                selectedVariant: item.selectedVariant,
                chassis_number: item.chassis_number,
                warehouse_id: item.warehouse_id
            })),
            p_payment_info: paymentInfoPayload,
            p_notes: orderNotes
        };

        try {
            const { data: newOrderId, error } = await supabase.rpc('create_order_with_details', orderPayload);

            if (error) {
                throw error;
            }
            onSuccess(newOrderId);
        } catch (error: any) {
            console.error('Sipariş oluşturma hatası:', error);
            alert(`Sipariş oluşturulamadı: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };
    
    const totals = getOrderTotals();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <ManualDiscountModal
                isOpen={showManualDiscountModal}
                onClose={() => setShowManualDiscountModal(false)}
                onApply={handleApplyManualDiscount}
                currentItem={discountingItemIndex !== null ? orderItems[discountingItemIndex] : null}
            />
            <TradeInModal
                isOpen={showTradeInModal}
                onClose={() => setShowTradeInModal(false)}
                onSave={handleSaveTradeIn}
            />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm" onClick={handleClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 flex-shrink-0">
              <div><h2 className="text-2xl font-bold text-gray-900">Yeni Sipariş Oluştur</h2><p className="text-sm text-gray-600 mt-1">Adım adım sipariş oluşturma süreci</p></div>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={handleClose} className="p-3 text-gray-400 hover:text-gray-500 hover:bg-white rounded-xl transition-all duration-200"><X className="w-6 h-6" /></motion.button>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center justify-between">
                {steps.map((step, index) => (<div key={step.id} className="flex items-center"><div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-200 ${step.completed ? 'bg-green-500 border-green-500 text-white' : currentStep === step.id ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-300 text-gray-400'}`}>{step.completed ? <CheckCircle className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}</div><span className={`ml-2 text-sm font-medium ${step.completed || currentStep === step.id ? 'text-gray-900' : 'text-gray-500'}`}>{step.label}</span>{index < steps.length - 1 && (<div className={`w-8 h-0.5 mx-4 ${step.completed ? 'bg-green-500' : 'bg-gray-300'}`} />)}</div>))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="p-6">
                {currentStep === 'customer' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Müşteri Seçimi</h3>
                    <div className="flex items-center space-x-4">
                      <div className="flex-1 relative">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                          <input type="text" placeholder="Müşteri ara ve seç..." value={selectedCustomer ? `${selectedCustomer.first_name} ${selectedCustomer.last_name}` : customerSearch} onChange={(e) => { if (!selectedCustomer) { setCustomerSearch(e.target.value); setShowCustomerDropdown(true); } }} onFocus={() => { if (!selectedCustomer) { setShowCustomerDropdown(true); } }} className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" readOnly={!!selectedCustomer} />
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                            {selectedCustomer ? (<motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => { setSelectedCustomer(null); setCustomerSearch(''); setShowCustomerDropdown(false); }} className="p-1 text-red-400 hover:text-red-600 rounded"><X className="w-4 h-4" /></motion.button>) : (<ChevronDown className="w-5 h-5 text-gray-400" />)}
                          </div>
                        </div>
                        {showCustomerDropdown && !selectedCustomer && (
                          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                            {getFilteredCustomers().length > 0 ? (getFilteredCustomers().map((customer) => (<motion.div key={customer.id} whileHover={{ backgroundColor: '#f3f4f6' }} onClick={() => { setSelectedCustomer(customer); setShowCustomerDropdown(false); setCustomerSearch(''); }} className="p-4 cursor-pointer border-b border-gray-100 last:border-b-0"><div className="flex items-center justify-between"><div><h4 className="font-semibold text-gray-900">{customer.first_name} {customer.last_name}</h4><p className="text-sm text-gray-600">{customer.phone}</p>{customer.email && (<p className="text-sm text-gray-500">{customer.email}</p>)}</div></div></motion.div>))) : (<div className="p-4 text-center text-gray-500">Müşteri bulunamadı</div>)}
                          </motion.div>
                        )}
                      </div>
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowCustomerModal(true)} className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center"><Plus className="w-4 h-4 mr-2" />Yeni Müşteri</motion.button>
                    </div>
                    {selectedCustomer && (<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-blue-50 border border-blue-200 rounded-xl"><h4 className="font-semibold text-blue-900 mb-2">Seçilen Müşteri</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm"><div><p><strong>Ad Soyad:</strong> {selectedCustomer.first_name} {selectedCustomer.last_name}</p><p><strong>Telefon:</strong> {selectedCustomer.phone}</p></div><div>{selectedCustomer.email && (<p><strong>E-posta:</strong> {selectedCustomer.email}</p>)}{selectedCustomer.tc_identity && (<p><strong>TC No:</strong> {selectedCustomer.tc_identity}</p>)}</div></div></motion.div>)}
                  </div>
                )}
                
                {currentStep === 'products' && (
                  <div className="space-y-8">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">1. Sepete Ürün Ekle</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 p-4 bg-gray-50 rounded-xl border">
                        <div className="md:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Building className="w-4 h-4 inline mr-1" />Marka</label><select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"><option value="">Tüm Markalar</option>{brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}</select></div>
                        <div className="md:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Package className="w-4 h-4 inline mr-1" />Model</label><select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} disabled={!selectedBrand} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"><option value="">Tüm Modeller</option>{models.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}</select></div>
                        <div className="md:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Search className="w-4 h-4 inline mr-1" />Arama</label><input type="text" placeholder="Ürün adı ile ara..." value={productSearch} onChange={(e) => setProductSearch(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" /></div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-72 overflow-y-auto p-2">
                        {getFilteredProducts().map((product) => (
                          <motion.div key={product.id} layout whileHover={{ scale: 1.03, zIndex: 10 }} className="p-4 border border-gray-200 rounded-xl hover:border-blue-400 hover:shadow-lg transition-all duration-200 bg-white cursor-pointer flex flex-col justify-between" onClick={() => addProductToOrder(product)}>
                            <div><h5 className="font-semibold text-gray-900">{product.model?.brand?.name} {product.model?.name}</h5><p className="text-xs text-gray-500">Stok: {product.stock_quantity}</p></div>
                            <div className="flex justify-between items-center mt-3"><p className="text-md font-bold text-blue-600">₺{formatCurrency(product.base_price)}</p><div className="p-2 bg-blue-600 text-white rounded-lg"><Plus className="w-4 h-4" /></div></div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                    <div className="border-t border-gray-200"></div>
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">2. Sepeti Düzenle</h3>
                        <div className="text-sm text-gray-600">{orderItems.length} ürün seçildi</div>
                      </div>
                      {orderItems.length > 0 ? (
                        <div className="space-y-4">
                          {orderItems.map((item, index) => {
                            const variants = getProductVariants(item.product);
                            const isExpanded = activeItemIndex === index;
                            return (
                              <motion.div key={item.product.id} layout className={`bg-white rounded-xl border transition-all duration-300 ${isExpanded ? 'border-blue-500 shadow-md' : 'border-gray-200'}`}>
                                <div className="flex items-center p-4 cursor-pointer" onClick={() => setActiveItemIndex(isExpanded ? null : index)}>
                                  <div className="flex-1"><p className="font-semibold text-gray-800">{item.product.model?.brand?.name} {item.product.model?.name}</p><p className="text-sm text-gray-500">₺{formatCurrency(item.unit_price)} / adet</p></div>
                                  <div className="flex items-center space-x-4 mx-4"><motion.button whileTap={{ scale: 0.9 }} onClick={(e) => { e.stopPropagation(); updateOrderItem(index, { quantity: Math.max(1, item.quantity - 1) }) }} className="p-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-red-100 hover:text-red-600 transition-colors"><Minus className="w-4 h-4" /></motion.button><span className="text-lg font-bold min-w-8 text-center">{item.quantity}</span><motion.button whileTap={{ scale: 0.9 }} onClick={(e) => { e.stopPropagation(); updateOrderItem(index, { quantity: item.quantity + 1 }) }} className="p-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-green-100 hover:text-green-600 transition-colors"><Plus className="w-4 h-4" /></motion.button></div>
                                  <div className="w-32 text-right"><p className="text-gray-500 text-sm">Toplam</p><p className="font-bold text-lg text-gray-900">₺{formatCurrency(item.total_price)}</p></div>
                                  <div className="flex items-center ml-4"><motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={(e) => { e.stopPropagation(); removeOrderItem(index) }} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-5 h-5" /></motion.button></div>
                                </div>
                                <AnimatePresence>
                                  {isExpanded && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="bg-gray-50/70">
                                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                                        <div className="lg:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Tag className="w-4 h-4 inline mr-1" />İndirim</label><select value={item.discount?.id || ''} onChange={(e) => updateOrderItemDiscount(index, e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"><option value="">İndirim Seçin</option>{discounts.map(discount => (<option key={discount.id} value={discount.id}>{discount.name} - {discount.type === 'percentage' ? `%${discount.value}` : `₺${formatCurrency(discount.value)}`}</option>))}</select></div>
                                        <div className="lg:col-span-1">
                                          <label className="block text-sm font-medium text-gray-700 mb-2">&nbsp;</label>
                                          <button
                                              type="button"
                                              onClick={() => { setDiscountingItemIndex(index); setShowManualDiscountModal(true); }}
                                              className="w-full px-3 py-2 border border-dashed border-blue-400 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center justify-center text-sm"
                                          >
                                              <BadgePercent className="w-4 h-4 mr-2" />
                                              Manuel İndirim Uygula
                                          </button>
                                        </div>
                                        <div className="lg:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Warehouse className="w-4 h-4 inline mr-1" />Çıkış Deposu</label><select value={item.warehouse_id} onChange={(e) => updateOrderItem(index, { warehouse_id: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"><option value="">Depo Seçin</option>{warehouses.filter(w => w.is_active).map(warehouse => (<option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>))}</select></div>
                                        
                                        <div className="lg:col-span-1">
                                            <label className="flex items-center justify-between text-sm font-medium text-gray-700 mb-2">
                                                <span><Car className="w-4 h-4 inline mr-1" />Şasi Numarası</span>
                                                <span className="font-mono text-xs text-gray-500">({item.chassis_number.trim().length} karakter)</span>
                                            </label>
                                            <ChassisInput 
                                                value={item.chassis_number} 
                                                onChange={(value) => updateOrderItem(index, { chassis_number: value })} 
                                                className="text-sm w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            />
                                        </div>

                                        {variants.colors && variants.colors.length > 0 && (<div className="lg:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Palette className="w-4 h-4 inline mr-1" />Renk</label><select value={item.selectedVariant.color || ''} onChange={(e) => updateOrderItem(index, { selectedVariant: { ...item.selectedVariant, color: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"><option value="">Renk Seçin</option>{variants.colors.map(color => (<option key={color} value={color}>{color}</option>))}</select></div>)}
                                        {variants.modelYears && variants.modelYears.length > 0 && (<div className="lg:col-span-1"><label className="block text-sm font-medium text-gray-700 mb-2"><Calendar className="w-4 h-4 inline mr-1" />Model Yılı</label><select value={item.selectedVariant.modelYear || ''} onChange={(e) => updateOrderItem(index, { selectedVariant: { ...item.selectedVariant, modelYear: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"><option value="">Model Yılı Seçin</option>{variants.modelYears.map(year => (<option key={year} value={year}>{year}</option>))}</select></div>)}
                                      </div>
                                      { (item.discount || item.manual_discount_description) &&
                                        <div className="mx-6 mb-4 p-3 bg-green-100 rounded-lg text-green-800 text-sm">
                                            <p><strong>İndirim Uygulandı:</strong> {item.discount?.name || item.manual_discount_description}</p>
                                            <p><strong>İndirim Tutarı:</strong> ₺{formatCurrency(item.discount_amount || 0)}</p>
                                            <p><strong>İndirimli Fiyat:</strong> ₺{formatCurrency(item.unit_price)}</p>
                                        </div>
                                      }
                                      {stockErrors[item.product.id] && (<motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="mx-6 mb-4 p-3 bg-red-100 text-red-800 rounded-lg text-sm flex items-center"><AlertTriangle className="w-5 h-5 mr-3 flex-shrink-0" /><span>{stockErrors[item.product.id]}</span></motion.div>)}
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-gray-50 rounded-xl">
                          <Package className="w-12 h-12 mx-auto text-gray-400" />
                          <p className="mt-4 text-gray-600">Sepetinizde henüz ürün bulunmuyor.</p>
                          <p className="text-sm text-gray-500">Yukarıdaki arama çubuğunu kullanarak ürün eklemeye başlayın.</p>
                        </div>
                      )}
                    </div>
                    {orderItems.length > 0 && (
                      <div className="mt-8 pt-6 border-t">
                        <div className="max-w-sm ml-auto bg-blue-50/50 p-6 rounded-xl">
                          <h4 className="font-semibold text-gray-800 mb-4">Sipariş Özeti</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-gray-700"><span>Ara Toplam:</span><span className="font-medium">₺{formatCurrency(totals.subtotal)}</span></div>
                            {totals.totalDiscount > 0 && (<div className="flex justify-between items-center text-green-600"><span>Toplam İndirim:</span><span>-₺{formatCurrency(totals.totalDiscount)}</span></div>)}
                            <div className="border-t border-blue-200 my-2"></div>
                            <div className="flex justify-between items-center font-bold text-lg text-blue-900"><span>Genel Toplam:</span><span>₺{formatCurrency(totals.total)}</span></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {currentStep === 'payment' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Ödeme Bilgileri</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <motion.div whileHover={{ scale: 1.02 }} onClick={() => setPaymentInfo(prev => ({ ...prev, type: 'full'}))} className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${paymentInfo.type === 'full' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}><div className="text-center"><h4 className="font-medium text-gray-900">Tam Ödeme</h4><p className="text-sm text-gray-600 mt-1">Tüm tutar şimdi ödenecek</p><p className="text-lg font-bold text-green-600 mt-2">₺{formatCurrency(totals.total)}</p></div></motion.div>
                      <motion.div whileHover={{ scale: 1.02 }} onClick={() => setPaymentInfo(prev => ({ ...prev, type: 'down_payment' }))} className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${paymentInfo.type === 'down_payment' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-orange-300'}`}><div className="text-center"><h4 className="font-medium text-gray-900">Peşinatlı</h4><p className="text-sm text-gray-600 mt-1">Kısmi ödeme + kalan tutar</p><p className="text-lg font-bold text-orange-600 mt-2">Kısmi</p></div></motion.div>
                      <motion.div whileHover={{ scale: 1.02 }} onClick={() => setPaymentInfo(prev => ({ ...prev, type: 'no_payment' }))} className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${paymentInfo.type === 'no_payment' ? 'border-gray-500 bg-gray-50' : 'border-gray-200 hover:border-gray-300'}`}><div className="text-center"><h4 className="font-medium text-gray-900">Peşinatsız</h4><p className="text-sm text-gray-600 mt-1">Hiç ödeme yapılmayacak</p><p className="text-lg font-bold text-gray-600 mt-2">₺0</p></div></motion.div>
                    </div>

                    <div className='pt-6 border-t'>
                      {paymentInfo.type === 'full' && (
                        <div className="bg-blue-50 rounded-xl p-6 space-y-4">
                          <h4 className="font-medium text-gray-900 mb-2">Ödeme Yöntemi</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                            <div className='flex-1'>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Yöntem</label>
                                <select value={paymentInfo.down_payments[0]?.method || ''} onChange={(e) => updateDownPayment(0, 'method', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500">
                                    {paymentMethods.map(method => (<option key={method.code} value={method.code}>{method.name}</option>))}
                                </select>
                            </div>
                            <div className='flex-1'>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                                <input type="text" placeholder="Açıklama girin..." value={paymentInfo.down_payments[0]?.description || ''} onChange={(e) => updateDownPayment(0, 'description', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" />
                            </div>
                          </div>
                          {paymentInfo.down_payments[0]?.method === 'credit_card' && (
                            <div className='mt-4'>
                                <label className="block text-sm font-medium text-gray-700 mb-2"><Banknote className="w-4 h-4 inline mr-1" />Banka Seçin</label>
                                <select value={paymentInfo.down_payments[0]?.bank_id || ''} onChange={(e) => updateDownPayment(0, 'bank_id', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500">
                                    <option value="">Banka Seçin</option>
                                    {banks.map(bank => (<option key={bank.id} value={bank.id}>{bank.name}</option>))}
                                </select>
                            </div>
                          )}
                           {paymentInfo.down_payments[0]?.method === 'swap' && (
                                <div className='mt-4'>
                                {paymentInfo.down_payments[0]?.tradeInVehicle ? (
                                    <div className="p-3 bg-orange-100/50 border border-orange-200 rounded-lg text-sm">
                                        <p><strong>Takas Aracı:</strong> {paymentInfo.down_payments[0].tradeInVehicle.licensePlate} - {paymentInfo.down_payments[0].tradeInVehicle.ownerName}</p>
                                    </div>
                                ) : (
                                    <button type="button" onClick={() => { setActivePaymentIndex(0); setShowTradeInModal(true);}} className="w-full p-2 border-2 border-dashed border-orange-300 text-orange-600 rounded-lg hover:bg-orange-100 flex items-center justify-center">
                                        <Repeat className="w-4 h-4 mr-2"/> Takas Araç Bilgilerini Gir
                                    </button>
                                )}
                                </div>
                            )}
                        </div>
                      )}

                      {paymentInfo.type === 'down_payment' && (
                        <div className="bg-orange-50 rounded-xl p-6 space-y-4">
                          <h4 className="font-medium text-gray-900">Peşinat Detayları</h4>
                          {paymentInfo.down_payments.map((payment, index) => (
                            <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-4 rounded-xl border space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Ödeme Yöntemi</label>
                                    <select value={payment.method} onChange={(e) => updateDownPayment(index, 'method', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg">{paymentMethods.map(method => (<option key={method.code} value={method.code}>{method.name}</option>))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                                    <input type="text" placeholder="Açıklama girin..." value={payment.description || ''} onChange={(e) => updateDownPayment(index, 'description', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                                </div>
                              </div>
                               {payment.method === 'swap' && (
                                    <div className="mt-2">
                                    {payment.tradeInVehicle ? (
                                        <div className="p-3 bg-orange-100/50 border border-orange-200 rounded-lg text-sm">
                                            <p><strong>Takas Aracı:</strong> {payment.tradeInVehicle.licensePlate} - {payment.tradeInVehicle.ownerName}</p>
                                        </div>
                                    ) : (
                                        <button type="button" onClick={() => { setActivePaymentIndex(index); setShowTradeInModal(true);}} className="w-full p-2 border-2 border-dashed border-orange-300 text-orange-600 rounded-lg hover:bg-orange-100 flex items-center justify-center">
                                            <Repeat className="w-4 h-4 mr-2"/> Takas Araç Bilgilerini Gir
                                        </button>
                                    )}
                                    </div>
                                )}
                              <div className='flex items-end space-x-3'>
                                {payment.method === 'credit_card' && (
                                <div className="flex-1 w-full">
                                    <label className="block text-sm font-medium text-gray-700 mb-1"><Banknote className="w-4 h-4 inline mr-1" />Banka</label>
                                    <select value={payment.bank_id || ''} onChange={(e) => updateDownPayment(index, 'bank_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg"><option value="">Banka Seçin</option>{banks.map(bank => (<option key={bank.id} value={bank.id}>{bank.name}</option>))}
                                    </select>
                                </div>
                                )}
                                <div className="flex-1 w-full">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tutar</label>
                                    <CurrencyInput value={payment.amount} onChange={(value) => updateDownPayment(index, 'amount', value)} max={totals.total - (getTotalDownPayment() - payment.amount)} />
                                </div>
                                {paymentInfo.down_payments.length > 1 && (
                                    <motion.button type="button" whileHover={{ scale: 1.1 }} onClick={() => removeDownPayment(index)} className="p-2 text-red-500 hover:bg-red-100 rounded-full mb-1"><Trash2 className="w-4 h-4" />
                                    </motion.button>
                                )}
                              </div>
                            </motion.div>
                          ))}
                          <motion.button type="button" whileHover={{ scale: 1.02 }} onClick={addDownPayment} className="w-full mt-2 p-2 border-2 border-dashed border-orange-300 text-orange-600 rounded-lg hover:bg-orange-100 flex items-center justify-center"><Plus className="w-4 h-4 inline mr-1" /> Başka Ödeme Yöntemi Ekle</motion.button>
                          <div className="bg-white p-4 rounded-lg mt-4 border">
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Kalan Tutar İçin Ödeme Yöntemi</label>
                                <select value={paymentInfo.remaining_payment_method} onChange={(e) => setPaymentInfo(prev => ({...prev, remaining_payment_method: e.target.value}))} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                                    {paymentMethods.map(method => (<option key={method.code} value={method.code}>{method.name}</option>))}
                                </select>
                            </div>
                            <div className="flex justify-between items-center text-sm font-medium"><span>Toplam Peşinat:</span><span className="text-green-600">₺{formatCurrency(getTotalDownPayment())}</span></div>
                            <div className="flex justify-between items-center mt-2 font-medium"><span>Kalan Tutar:</span><span className="text-red-600">₺{formatCurrency(totals.total - getTotalDownPayment())}</span></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {currentStep === 'summary' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Sipariş Özeti</h3>
                    <div className="bg-blue-50 rounded-xl p-6"><h4 className="font-medium text-gray-900 mb-3">Müşteri Bilgileri</h4>{selectedCustomer && (<div><p className="font-medium">{selectedCustomer.first_name} {selectedCustomer.last_name}</p><p className="text-sm text-gray-600">{selectedCustomer.phone}</p>{selectedCustomer.email && <p className="text-sm text-gray-600">{selectedCustomer.email}</p>}</div>)}</div>
                    <div className="bg-green-50 rounded-xl p-6"><h4 className="font-medium text-gray-900 mb-3">Sipariş Kalemleri</h4><div className="space-y-3 max-h-40 overflow-y-auto">{orderItems.map((item, index) => (<div key={index} className="flex justify-between items-center"><div><p className="font-medium">{item.product.model?.brand?.name} {item.product.model?.name}</p><p className="text-sm text-gray-600">{item.quantity} x ₺{formatCurrency(item.unit_price)}</p></div><span className="font-medium">₺{formatCurrency(item.total_price)}</span></div>))}</div></div>
                    <div className="bg-purple-50 rounded-xl p-6"><h4 className="font-medium text-gray-900 mb-3">Finansal Özet</h4><div className="space-y-2"><div className="flex justify-between"><span>Ara Toplam:</span><span>₺{formatCurrency(totals.subtotal)}</span></div>{totals.totalDiscount > 0 && <div className="flex justify-between text-green-600"><span>Toplam İndirim:</span><span>-₺{formatCurrency(totals.totalDiscount)}</span></div>}<div className="border-t border-purple-200 pt-2"><div className="flex justify-between font-bold"><span>Genel Toplam:</span><span>₺{formatCurrency(totals.total)}</span></div></div></div></div>
                    
                    <div className="bg-yellow-50 rounded-xl p-6">
                        <h4 className="font-medium text-gray-900 mb-3">Ödeme Detayları</h4>
                        {paymentInfo.type === 'no_payment' && (<p className="text-gray-600">Peşinatsız sipariş</p>)}
                        
                        {(paymentInfo.type === 'full' || paymentInfo.type === 'down_payment') && (
                            <div className='space-y-3'>
                                {paymentInfo.down_payments.map((dp, idx) => (
                                    <div key={idx} className="pb-2 border-b border-yellow-200 last:border-b-0">
                                        <div className='flex justify-between font-medium'>
                                            <span>{paymentMethods.find(m => m.code === dp.method)?.name || dp.method}</span>
                                            <span className='text-green-700'>₺{formatCurrency(dp.amount)}</span>
                                        </div>
                                        {dp.description && (
                                            <p className='text-sm text-gray-600 mt-1 pl-1'>- {dp.description}</p>
                                        )}
                                        {dp.tradeInVehicle && (
                                            <p className='text-sm text-orange-700 bg-orange-100 p-2 rounded-md mt-1'>
                                                <strong>Takas:</strong> {dp.tradeInVehicle.licensePlate} - {dp.tradeInVehicle.ownerName}
                                            </p>
                                        )}
                                    </div>
                                ))}
                                {paymentInfo.type === 'down_payment' && (
                                    <div className='pt-2 border-t-2 border-yellow-300 flex justify-between font-bold text-red-600'>
                                        <span>Kalan Tutar</span>
                                        <span>₺{formatCurrency(totals.total - getTotalDownPayment())}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Genel Sipariş Notları</label><textarea value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} rows={3} className="w-full px-4 py-3 border border-gray-300 rounded-xl" placeholder="Sipariş ile ilgili genel notlar..." /></div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
              <div className="flex items-center space-x-4">{currentStep !== 'customer' && (<motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handlePrevious} className="px-6 py-3 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 flex items-center"><ArrowLeft className="w-4 h-4 mr-2" />Geri</motion.button>)}</div>
              <div className="flex items-center space-x-4">{currentStep !== 'summary' ? (<motion.button type="button" whileHover={canProceedToNextStep() ? { scale: 1.02 } : {}} whileTap={canProceedToNextStep() ? { scale: 0.98 } : {}} onClick={handleNext} disabled={!canProceedToNextStep()} className="px-8 py-3 bg-blue-600 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center">Devam Et<ArrowRight className="w-4 h-4 ml-2" /></motion.button>) : (<motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleSubmit} disabled={loading || Object.keys(stockErrors).length > 0} className="px-8 py-3 bg-green-600 text-white rounded-xl disabled:opacity-50 flex items-center">{loading && <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />}Siparişi Oluştur</motion.button>)}</div>
            </div>
          </motion.div>
          <CustomerModal isOpen={showCustomerModal} onClose={() => { setShowCustomerModal(false); fetchInitialData(); }} />
        </div>
      )}
    </AnimatePresence>
  );
}