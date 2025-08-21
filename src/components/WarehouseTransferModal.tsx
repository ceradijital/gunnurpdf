import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowLeftRight, Package, Building, Hash, FileText, Palette, Calendar } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Warehouse, Product, WarehouseStock, Model, Brand } from '../types'

// Product tipini daha detaylı hale getiriyoruz
interface ProductWithDetails extends Product {
    model: Model & {
        brand: Brand
    }
    variants?: string; 
}

interface WarehouseTransferModalProps {
  isOpen: boolean
  onClose: () => void
  warehouses: Warehouse[]
  products: ProductWithDetails[]
}

interface TransferForm {
    from_warehouse_id: string;
    to_warehouse_id: string;
    product_id: string;
    quantity: string;
    notes: string;
    color?: string;
    modelYear?: string;
}

export default function WarehouseTransferModal({ 
  isOpen, 
  onClose, 
  warehouses, 
  products 
}: WarehouseTransferModalProps) {
  const [formData, setFormData] = useState<TransferForm>({
    from_warehouse_id: '',
    to_warehouse_id: '',
    product_id: '',
    quantity: '',
    notes: '',
    color: undefined,
    modelYear: undefined,
  })
  const [availableStock, setAvailableStock] = useState(0)
  const [loading, setLoading] = useState(false)
  
  const selectedProduct = products.find(p => p.id === formData.product_id);
  
  const productVariants = useMemo(() => {
    if (!selectedProduct?.variants) return { colors: [], modelYears: [] };
    try {
      const parsed = JSON.parse(selectedProduct.variants);
      return {
        colors: Array.isArray(parsed.colors) ? parsed.colors : [],
        modelYears: Array.isArray(parsed.modelYears) ? parsed.modelYears : [],
      };
    } catch {
      return { colors: [], modelYears: [] };
    }
  }, [selectedProduct]);

  const fetchAvailableStock = async () => {
    if (!formData.from_warehouse_id || !formData.product_id) {
        setAvailableStock(0);
        return;
    }

    try {
        const variantsPayload = {
            ...(formData.color && { color: formData.color }),
            ...(formData.modelYear && { modelYear: formData.modelYear }),
        };

      const { data, error } = await supabase
        .from('warehouse_stocks')
        .select('quantity')
        .eq('warehouse_id', formData.from_warehouse_id)
        .eq('product_id', formData.product_id)
        .eq('variants', JSON.stringify(variantsPayload))
        .maybeSingle()

      if (error) throw error
      setAvailableStock(data?.quantity || 0)
    } catch (error) {
      console.error('Error fetching stock:', error)
      setAvailableStock(0)
    }
  };

  useEffect(() => {
    fetchAvailableStock();
  }, [formData.from_warehouse_id, formData.product_id, formData.color, formData.modelYear]);

  const handleProductChange = (productId: string) => {
    const product = products.find(p => p.id === productId);
    let newColor: string | undefined = undefined;
    let newModelYear: string | undefined = undefined;

    if (product?.variants) {
        try {
            const parsed = JSON.parse(product.variants);
            if (Array.isArray(parsed.colors) && parsed.colors.length > 0) {
                newColor = parsed.colors[0];
            }
            if (Array.isArray(parsed.modelYears) && parsed.modelYears.length > 0) {
                newModelYear = parsed.modelYears[0];
            }
        } catch (e) {
            console.error("Varyant JSON parse hatası:", e);
        }
    }

    setFormData({
        ...formData,
        product_id: productId,
        color: newColor,
        modelYear: newModelYear,
    });
};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const quantity = parseInt(formData.quantity)
    
    if (quantity > availableStock) {
      alert(`Yetersiz stok! Bu varyant için mevcut stok: ${availableStock}`)
      return
    }

    if (formData.from_warehouse_id === formData.to_warehouse_id) {
      alert('Kaynak ve hedef depo aynı olamaz!')
      return
    }

    setLoading(true)

    try {
        const variantsPayload = {
            ...(formData.color && { color: formData.color }),
            ...(formData.modelYear && { modelYear: formData.modelYear }),
        };

        const { data: transferData, error: transferError } = await supabase
        .from('warehouse_transfers')
        .insert([{
          from_warehouse_id: formData.from_warehouse_id,
          to_warehouse_id: formData.to_warehouse_id,
          product_id: formData.product_id,
          quantity: quantity,
          notes: formData.notes || null,
          status: 'completed',
        }])
        .select()
        .single()

      if (transferError) throw transferError

      await supabase.rpc('update_warehouse_variant_stock', {
        p_warehouse_id: formData.from_warehouse_id,
        p_product_id: formData.product_id,
        p_variants: variantsPayload,
        p_quantity_change: -quantity
      })

      await supabase.rpc('update_warehouse_variant_stock', {
        p_warehouse_id: formData.to_warehouse_id,
        p_product_id: formData.product_id,
        p_variants: variantsPayload,
        p_quantity_change: quantity
      })
      
      alert('Transfer başarıyla tamamlandı!')
      handleClose()
    } catch (error) {
      console.error('Error creating transfer:', error)
      alert('Transfer sırasında bir hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setFormData({
      from_warehouse_id: '',
      to_warehouse_id: '',
      product_id: '',
      quantity: '',
      notes: '',
      color: undefined,
      modelYear: undefined,
    })
    setAvailableStock(0)
    onClose()
  }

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
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Depo Transferi</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Ürünleri bir depodan diğerine transfer edin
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

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="w-4 h-4 inline mr-1" />
                    Kaynak Depo *
                  </label>
                  <select
                    required
                    value={formData.from_warehouse_id}
                    onChange={(e) => setFormData({ ...formData, from_warehouse_id: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Depo seçin</option>
                    {warehouses.map(warehouse => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="w-4 h-4 inline mr-1" />
                    Hedef Depo *
                  </label>
                  <select
                    required
                    value={formData.to_warehouse_id}
                    onChange={(e) => setFormData({ ...formData, to_warehouse_id: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Depo seçin</option>
                    {warehouses
                      .filter(w => w.id !== formData.from_warehouse_id)
                      .map(warehouse => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Package className="w-4 h-4 inline mr-1" />
                  Ürün *
                </label>
                <select
                  required
                  value={formData.product_id}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Ürün seçin</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.model?.brand?.name} {product.model?.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && (productVariants.colors.length > 0 || productVariants.modelYears.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {productVariants.colors.length > 0 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2"><Palette className="w-4 h-4 inline mr-1"/>Renk *</label>
                            <select required value={formData.color || ''} onChange={(e) => setFormData({...formData, color: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl">
                                {productVariants.colors.length > 1 && <option value="">Renk seçin</option>}
                                {productVariants.colors.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    )}
                    {productVariants.modelYears.length > 0 && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2"><Calendar className="w-4 h-4 inline mr-1"/>Model Yılı *</label>
                            <select required value={formData.modelYear || ''} onChange={(e) => setFormData({...formData, modelYear: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl">
                                {productVariants.modelYears.length > 1 && <option value="">Yıl seçin</option>}
                                {productVariants.modelYears.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    )}
                </div>
              )}

              {formData.from_warehouse_id && formData.product_id && (
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <p className="text-sm text-blue-700">
                    <strong>Seçili Varyant İçin Mevcut Stok:</strong> {availableStock} adet
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Hash className="w-4 h-4 inline mr-1" />
                  Transfer Miktarı *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={availableStock > 0 ? availableStock : undefined}
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Transfer edilecek miktar"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FileText className="w-4 h-4 inline mr-1" />
                  Notlar
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Transfer notları (opsiyonel)"
                />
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
                  disabled={loading || !formData.from_warehouse_id || !formData.to_warehouse_id || !formData.product_id || !formData.quantity}
                  className="px-6 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 border border-transparent rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 flex items-center"
                >
                  {loading && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                    />
                  )}
                  <ArrowLeftRight className="w-4 h-4 mr-2" />
                  Transfer Yap
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}