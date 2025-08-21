import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Package, Tag, Palette, Calendar, Warehouse, DollarSign, CreditCard, ToggleLeft, ToggleRight, Plus, Trash2, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Product, Brand, Model, Warehouse as WarehouseType, PaymentMethod, ProductPrice } from '../types';
import CurrencyInput from './CurrencyInput';
import { formatCurrency } from '../utils/formatters';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
}

interface ProductVariant {
  colors: string[];
  modelYears: string[];
}

const PREDEFINED_COLORS = ['Kırmızı', 'Mavi', 'Siyah', 'Beyaz', 'Gri', 'Sarı', 'Yeşil', 'Mor', 'Turuncu', 'Pembe', 'Kahverengi', 'Lacivert', 'Bordo', 'Altın', 'Gümüş'];
const PREDEFINED_YEARS = ['2025', '2024', '2023'];

interface StockDistribution {
  id: number;
  warehouse_id: string;
  quantity: number;
  variants: { color?: string; modelYear?: string; };
}

export default function ProductModal({ isOpen, onClose, product }: ProductModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({ model_id: '', base_price: 0, image_url: '' });
  const [variants, setVariants] = useState<ProductVariant>({ colors: [], modelYears: [] });
  const [stockDistribution, setStockDistribution] = useState<StockDistribution[]>([])
  const [loading, setLoading] = useState(false);
  
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [priceOverrides, setPriceOverrides] = useState<Record<string, number | undefined>>({});
  
  const isEditing = !!product;
  const steps = [
    { number: 1, title: "Temel Bilgiler", icon: Package },
    { number: 2, title: "Varyantlar", icon: Tag },
    { number: 3, title: "Fiyatlandırma", icon: DollarSign },
    ...(isEditing ? [] : [{ number: 4, title: "Başlangıç Stoğu", icon: Warehouse }])
  ];

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: brandsData } = await supabase.from('brands').select('*').order('name');
      setBrands(brandsData || []);
      
      const { data: warehousesData } = await supabase.from('warehouses').select('*').eq('is_active', true).order('name');
      setWarehouses(warehousesData || []);
      
      const { data: paymentMethodsData } = await supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order');
      setPaymentMethods(paymentMethodsData || []);
    } catch (error) { console.error("Error fetching initial data", error); } 
    finally { setLoading(false); }
  }, []);

  const fetchModelsForBrand = useCallback(async (brandId: string) => {
    if (brandId) {
      const { data } = await supabase.from('models').select('*').eq('brand_id', brandId).order('name');
      setModels(data || []);
    } else {
      setModels([]);
    }
  }, []);
  
  const fetchProductPrices = useCallback(async (productId: string) => {
    const { data } = await supabase.from('product_prices').select('*').eq('product_id', productId);
    const overrides: Record<string, number> = {};
    (data || []).forEach(p => { overrides[p.payment_method_code] = p.price; });
    setPriceOverrides(overrides);
  }, []);

  const resetState = () => {
    setCurrentStep(1);
    setSelectedBrand('');
    setModels([]);
    setFormData({ model_id: '', base_price: 0, image_url: '' });
    setVariants({ colors: [], modelYears: [] });
    setPriceOverrides({});
    setStockDistribution([{ id: 1, warehouse_id: '', quantity: 1, variants: {} }]);
  };

  useEffect(() => {
    if (isOpen) {
      fetchInitialData();
      if (isEditing) {
        setSelectedBrand(product.model?.brand_id || '');
        fetchModelsForBrand(product.model?.brand_id || '');
        fetchProductPrices(product.id);
        setFormData({
          model_id: product.model_id,
          base_price: product.base_price,
          image_url: product.image_url || ''
        });
        setVariants(product.variants ? JSON.parse(product.variants) : { colors: [], modelYears: [] });
        setStockDistribution([]);
      } else {
        resetState();
      }
    }
  }, [isOpen, product, isEditing, fetchInitialData, fetchModelsForBrand, fetchProductPrices]);

  useEffect(() => {
    if(selectedBrand) fetchModelsForBrand(selectedBrand);
  }, [selectedBrand, fetchModelsForBrand]);

  const handleNext = () => { if (isStepValid()) { setCurrentStep(prev => Math.min(prev + 1, isEditing ? 3 : 4)); } };
  const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 1));
  const isStepValid = () => { if (currentStep === 1) return !!(selectedBrand && formData.model_id); if (currentStep === 3) return formData.base_price > 0; return true; };
  const toggleColor = (color: string) => setVariants(prev => ({...prev, colors: prev.colors.includes(color) ? prev.colors.filter(c => c !== color) : [...prev.colors, color]}))
  const toggleYear = (year: string) => setVariants(prev => ({...prev, modelYears: prev.modelYears.includes(year) ? prev.modelYears.filter(y => y !== year) : [...prev.modelYears, year]}))
  const handleStockChange = (id: number, field: keyof Omit<StockDistribution, 'id' | 'variants'>, value: any) => { const updated = stockDistribution.map(item => item.id === id ? { ...item, [field]: value } : item); setStockDistribution(updated); }
  const handleStockVariantChange = (id: number, type: 'color' | 'modelYear', value: string) => { const updated = stockDistribution.map(item => item.id === id ? { ...item, variants: { ...item.variants, [type]: value } } : item); setStockDistribution(updated); }
  const addStockEntry = () => setStockDistribution([...stockDistribution, { id: Date.now(), warehouse_id: '', quantity: 1, variants: {} }]);
  const removeStockEntry = (id: number) => setStockDistribution(stockDistribution.filter(item => item.id !== id));
  const handlePriceOverrideChange = (code: string, value: number) => setPriceOverrides(prev => ({ ...prev, [code]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalStep = isEditing ? 3 : 4;
    if (currentStep < finalStep) {
        handleNext();
        return;
    }
    if (!isStepValid()) return;

    setLoading(true);
    
    try {
        let productId = product?.id;

        if (isEditing) {
            const productData = {
                model_id: formData.model_id,
                base_price: formData.base_price,
                image_url: formData.image_url || null,
                variants: (variants.colors.length > 0 || variants.modelYears.length > 0) ? JSON.stringify(variants) : null,
                updated_at: new Date().toISOString()
            };
            const { error } = await supabase.from('products').update(productData).eq('id', product.id);
            if (error) throw error;
        } else {
            const stockDistributionPayload = stockDistribution
                .map(sd => ({...sd, quantity: Number(sd.quantity)}))
                .filter(sd => sd.warehouse_id && sd.quantity > 0)
                .map(({id, ...rest}) => rest);

            const { data, error } = await supabase.rpc('create_product_with_initial_stock', {
                p_model_id: formData.model_id,
                p_base_price: formData.base_price,
                p_image_url: formData.image_url || null,
                p_variants: (variants.colors.length > 0 || variants.modelYears.length > 0) ? JSON.parse(JSON.stringify(variants)) : null,
                p_stock_distribution: stockDistributionPayload
            });

            if (error) throw error;
            productId = data;
        }
  
        if (!productId) throw new Error("Product ID not found after save.");
  
        const priceUpserts = Object.entries(priceOverrides).filter(([_, price]) => price !== undefined && price > 0).map(([code, price]) => ({ product_id: productId, payment_method_code: code, price: price }));
        if (priceUpserts.length > 0) {
            const { error: priceError } = await supabase.from('product_prices').upsert(priceUpserts, { onConflict: 'product_id,payment_method_code' });
            if (priceError) throw priceError;
        }
  
        const pricesToDelete = Object.entries(priceOverrides).filter(([_, price]) => price === undefined || price <= 0).map(([code, _]) => code);
        if (pricesToDelete.length > 0) {
          await supabase.from('product_prices').delete().eq('product_id', productId).in('payment_method_code', pricesToDelete);
        }

        onClose();
    } catch (error) {
        console.error('Error saving product:', error);
        alert(`Ürün kaydedilirken bir hata oluştu: ${error.message}`);
    } finally { setLoading(false); }
  };

  const renderStepContent = (step) => {
    switch(step) {
        case 1: return <motion.div key={1} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-4"><h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center"><Package className="w-5 h-5 mr-2 text-blue-600" />Temel Ürün Bilgileri</h3><div><label className="block text-sm font-medium text-gray-700 mb-2">Marka *</label><select required value={selectedBrand} onChange={(e) => { setSelectedBrand(e.target.value); setFormData({ ...formData, model_id: '' }); }} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"><option value="">Marka Seçin</option>{brands.map(brand => (<option key={brand.id} value={brand.id}>{brand.name}</option>))}</select></div><div><label className="block text-sm font-medium text-gray-700 mb-2">Model *</label><select required value={formData.model_id} onChange={(e) => setFormData({ ...formData, model_id: e.target.value })} disabled={!selectedBrand || models.length === 0} className="w-full px-4 py-3 border border-gray-300 rounded-xl disabled:bg-gray-100"><option value="">Model Seçin</option>{models.map(model => (<option key={model.id} value={model.id}>{model.name}</option>))}</select></div><div><label className="block text-sm font-medium text-gray-700 mb-2">Görsel URL</label><input type="url" value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} className="w-full px-4 py-3 border rounded-xl" /></div></motion.div>;
        case 2: return <motion.div key={2} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}><h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center"><Tag className="w-5 h-5 mr-2 text-indigo-600" />Ürün Varyantları</h3><div className="mb-8"><h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center"><Palette className="w-4 h-4 mr-2 text-pink-500" />Renk Seçenekleri</h4><div className="grid grid-cols-3 gap-3">{PREDEFINED_COLORS.map(color => (<motion.button key={color} type="button" whileHover={{ scale: 1.02 }} onClick={() => toggleColor(color)} className={`p-3 rounded-lg border-2 text-sm font-medium ${variants.colors.includes(color) ? 'border-pink-500 bg-pink-50 text-pink-700' : 'border-gray-200 hover:border-pink-300'}`}><div className="flex items-center justify-between"><span>{color}</span>{variants.colors.includes(color) ? <ToggleRight className="w-4 h-4 text-pink-500" /> : <ToggleLeft className="w-4 h-4 text-gray-400" />}</div></motion.button>))}</div></div><div><h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center"><Calendar className="w-4 h-4 mr-2 text-blue-500" />Model Yılları</h4><div className="grid grid-cols-5 gap-3">{PREDEFINED_YEARS.map(year => (<motion.button key={year} type="button" whileHover={{ scale: 1.02 }} onClick={() => toggleYear(year)} className={`p-3 rounded-lg border-2 text-sm font-medium ${variants.modelYears.includes(year) ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-blue-300'}`}><div className="flex flex-col items-center"><span>{year}</span>{variants.modelYears.includes(year) ? <ToggleRight className="w-4 h-4 mt-1" /> : <ToggleLeft className="w-4 h-4 mt-1" />}</div></motion.button>))}</div></div></motion.div>;
        case 3: return <motion.div key={3} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}><h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center"><DollarSign className="w-5 h-5 mr-2 text-green-600" />Fiyatlandırma</h3><div className="space-y-4"><div><label className="block text-sm font-medium text-gray-700 mb-2">Liste Fiyatı (Nakit) *</label><CurrencyInput value={formData.base_price} onChange={(value) => setFormData({ ...formData, base_price: value })} required /></div><h4 className='text-sm font-medium pt-2'>Ödeme Yöntemine Göre Fiyatlar (Opsiyonel)</h4>{paymentMethods.filter(pm => pm.code !== 'cash').map(method => (<div key={method.code}><label className="block text-sm text-gray-600 mb-1">{method.name}</label><CurrencyInput value={priceOverrides[method.code] || 0} onChange={(value) => handlePriceOverrideChange(method.code, value)} placeholder={`Boş bırakılırsa liste fiyatı (${formatCurrency(formData.base_price)}) geçerlidir`}/></div>))}</div></motion.div>;
        case 4: return <motion.div key={4} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}><h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center"><Warehouse className="w-5 h-5 mr-2 text-green-600" />Başlangıç Stoğu</h3><div className="space-y-3">{stockDistribution.map((entry) => (<motion.div key={entry.id} className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end p-3 border rounded-lg"><div><label className="text-xs">Depo *</label><select value={entry.warehouse_id} onChange={(e) => handleStockChange(entry.id, 'warehouse_id', e.target.value)} className="w-full p-2 border rounded-lg text-sm"><option value="">Seçiniz</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>{variants.colors.length > 0 && <div><label className="text-xs">Renk</label><select value={entry.variants.color || ''} onChange={(e) => handleStockVariantChange(entry.id, 'color', e.target.value)} className="w-full p-2 border rounded-lg text-sm"><option value="">Seçiniz</option>{variants.colors.map(c => <option key={c} value={c}>{c}</option>)}</select></div>}{variants.modelYears.length > 0 && <div><label className="text-xs">Model Yılı</label><select value={entry.variants.modelYear || ''} onChange={(e) => handleStockVariantChange(entry.id, 'modelYear', e.target.value)} className="w-full p-2 border rounded-lg text-sm"><option value="">Seçiniz</option>{variants.modelYears.map(y => <option key={y} value={y}>{y}</option>)}</select></div>}<div><label className="text-xs">Miktar *</label><input type="number" min="1" value={entry.quantity} onChange={(e) => handleStockChange(entry.id, 'quantity', Number(e.target.value))} className="w-full p-2 border rounded-lg text-sm" /></div>{stockDistribution.length > 1 && <button type="button" onClick={() => removeStockEntry(entry.id)} className="p-2 text-red-500"><Trash2 size={16} /></button>} </motion.div>))} <button type="button" onClick={addStockEntry} className="w-full mt-3 p-2 border-2 border-dashed rounded-lg flex items-center justify-center text-green-600"><Plus size={16} className="mr-2" />Satır Ekle</button></div> </motion.div>;
        default: return null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50/50 flex-shrink-0">
              <h2 className="text-xl font-bold text-gray-900">{isEditing ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}</h2>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></motion.button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                {!isEditing && (
                    <div className="px-6 py-4 border-b">
                        <div className="flex justify-between items-center">
                            {steps.map((step, index) => (
                                <React.Fragment key={step.number}>
                                    <div className="flex flex-col items-center text-center">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${currentStep > step.number ? 'bg-green-500 border-green-500 text-white' : currentStep === step.number ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-300 text-gray-400'}`}>
                                            {currentStep > step.number ? <CheckCircle size={16} /> : step.number}
                                        </div>
                                        <p className={`text-xs mt-1 ${currentStep >= step.number ? 'font-semibold text-gray-800' : 'text-gray-500'}`}>{step.title}</p>
                                    </div>
                                    {index < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 ${currentStep > step.number ? 'bg-green-500' : 'bg-gray-300'}`}></div>}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                )}
                
                <div className="flex-1 overflow-y-auto p-8">
                    {isEditing ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div>{renderStepContent(1)}</div>
                            <div className="lg:row-span-2">{renderStepContent(2)}</div>
                            <div>{renderStepContent(3)}</div>
                        </div>
                    ) : (
                        <AnimatePresence mode="wait">{renderStepContent(currentStep)}</AnimatePresence>
                    )}
                </div>

                <div className="flex justify-between items-center p-6 border-t bg-gray-50/50 flex-shrink-0">
                    <button type="button" onClick={onClose} disabled={loading} className="px-5 py-2 text-sm font-medium rounded-lg hover:bg-gray-100">İptal</button>
                    <div className="flex items-center space-x-3">
                        {currentStep > 1 && (<motion.button type="button" onClick={handleBack} disabled={loading} className="px-5 py-2 text-sm font-medium rounded-lg bg-white border flex items-center"><ArrowLeft size={16} className="mr-1"/>Geri</motion.button>)}
                        <motion.button type="submit" disabled={loading || !isStepValid()} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg disabled:opacity-50 flex items-center">
                            {loading ? "Kaydediliyor..." : ((!isEditing && currentStep < 4) || (isEditing && currentStep < 3)) ? <>İleri <ArrowRight size={16} className="ml-1"/></> : 'Kaydet'}
                        </motion.button>
                    </div>
                </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}