import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Package, Warehouse, Plus, Hash, TrendingUp, TrendingDown, Palette, Calendar, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Product, Warehouse as WarehouseType } from '../types'

interface StockUpdateModalProps {
  isOpen: boolean
  onClose: () => void
  product: Product | null
  warehouses: WarehouseType[]
  onStockUpdated: () => void
}

interface StockEntry {
  warehouse_id: string
  quantity: number
  color?: string
  modelYear?: string
}

export default function StockUpdateModal({
  isOpen,
  onClose,
  product,
  warehouses,
  onStockUpdated
}: StockUpdateModalProps) {
  const [entries, setEntries] = useState<StockEntry[]>([])
  const [stockType, setStockType] = useState<'in' | 'out'>('in')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  const productVariants = product?.variants ? JSON.parse(product.variants) : { colors: [], modelYears: [] };

  useEffect(() => {
    if (isOpen && product) {
      setEntries([{ 
        warehouse_id: warehouses.length > 0 ? warehouses[0].id : '', 
        quantity: 1,
        color: productVariants.colors?.[0] || undefined,
        modelYear: productVariants.modelYears?.[0] || undefined
      }])
      setStockType('in')
      setReason('')
    }
  }, [isOpen, product, warehouses])

  const handleEntryChange = (index: number, field: keyof StockEntry, value: string | number) => {
    const newEntries = [...entries]
    const currentEntry = { ...newEntries[index], [field]: value };
    
    if (field === "modelYear" && !currentEntry.color && productVariants.colors.length > 0) {
        currentEntry.color = productVariants.colors[0];
    }
     if (field === "color" && !currentEntry.modelYear && productVariants.modelYears.length > 0) {
        currentEntry.modelYear = productVariants.modelYears[0];
    }

    newEntries[index] = currentEntry;
    setEntries(newEntries)
  }

  const addEntry = () => {
    setEntries([...entries, { 
      warehouse_id: warehouses.length > 0 ? warehouses[0].id : '', 
      quantity: 1,
      color: productVariants.colors?.[0] || undefined,
      modelYear: productVariants.modelYears?.[0] || undefined
    }])
  }

  const removeEntry = (index: number) => {
    setEntries(entries.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || entries.some(entry => !entry.warehouse_id || entry.quantity <= 0) || !reason) {
      alert('Lütfen tüm zorunlu alanları doldurun.');
      return;
    }

    setLoading(true);
    let totalQuantityChange = 0;

    try {
        for (const entry of entries) {
            const quantityChange = stockType === 'in' ? entry.quantity : -entry.quantity;
            totalQuantityChange += quantityChange;
            
            const variantsPayload = {
                ...(entry.color && { color: entry.color }),
                ...(entry.modelYear && { modelYear: entry.modelYear }),
            };

            await supabase.rpc('update_warehouse_variant_stock', {
                p_warehouse_id: entry.warehouse_id,
                p_product_id: product.id,
                p_variants: variantsPayload,
                p_quantity_change: quantityChange
            });

            const movementReason = `${reason} (${warehouses.find(w => w.id === entry.warehouse_id)?.name}) - ${entry.color || ''} ${entry.modelYear || ''}`.trim();
            await supabase.from('stock_movements').insert([{
                product_id: product.id,
                type: stockType,
                quantity: entry.quantity,
                reason: movementReason
            }]);
        }

        // Ana ürün stoğunu tek seferde ve doğru şekilde güncelle
        const { data: currentProduct, error: fetchError } = await supabase.from('products').select('stock_quantity').eq('id', product.id).single();
        if(fetchError) throw fetchError;
        
        await supabase
            .from('products')
            .update({ stock_quantity: currentProduct.stock_quantity + totalQuantityChange })
            .eq('id', product.id);

        alert('Stok başarıyla güncellendi!');
        onStockUpdated();
        onClose();
    } catch (error) {
        console.error('Stok güncellenirken hata:', error);
        alert('Stok güncellenirken bir hata oluştu.');
    } finally {
        setLoading(false);
    }
  };

  if (!product) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold">Stok Güncelle: {product.name}</h2>
              <button onClick={onClose}><X /></button>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={() => setStockType('in')} className={`p-3 rounded-lg flex items-center justify-center ${stockType === 'in' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
                  <TrendingUp className="mr-2" /> Stok Girişi
                </button>
                <button type="button" onClick={() => setStockType('out')} className={`p-3 rounded-lg flex items-center justify-center ${stockType === 'out' ? 'bg-red-600 text-white' : 'bg-gray-200'}`}>
                  <TrendingDown className="mr-2" /> Stok Çıkışı
                </button>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Hareket Sebebi *</label>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} required className="w-full p-2 border rounded-lg" />
              </div>

              {entries.map((entry, index) => (
                <motion.div key={index} className="flex flex-wrap items-end gap-3 bg-gray-50 p-4 rounded-xl border">
                  <div className="flex-1 min-w-[150px]">
                    <label className="text-xs font-semibold">Depo *</label>
                    <select value={entry.warehouse_id} onChange={(e) => handleEntryChange(index, 'warehouse_id', e.target.value)} className="w-full p-2 mt-1 border rounded-lg bg-white">
                      <option disabled value="">Seçiniz</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  {productVariants.colors.length > 0 && (
                    <div className="flex-1 min-w-[120px]">
                      <label className="text-xs font-semibold">Renk *</label>
                      <select value={entry.color} onChange={(e) => handleEntryChange(index, 'color', e.target.value)} className="w-full p-2 mt-1 border rounded-lg bg-white">
                        <option disabled value="">Seçiniz</option>
                        {productVariants.colors.map((c:string) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  )}
                  {productVariants.modelYears.length > 0 && (
                    <div className="flex-1 min-w-[120px]">
                      <label className="text-xs font-semibold">Model Yılı *</label>
                      <select value={entry.modelYear} onChange={(e) => handleEntryChange(index, 'modelYear', e.target.value)} className="w-full p-2 mt-1 border rounded-lg bg-white">
                         <option disabled value="">Seçiniz</option>
                        {productVariants.modelYears.map((y:string) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="w-24">
                    <label className="text-xs font-semibold">Miktar *</label>
                    <input type="number" value={entry.quantity} onChange={(e) => handleEntryChange(index, 'quantity', Number(e.target.value))} min="1" className="w-full p-2 mt-1 border rounded-lg" />
                  </div>
                  {entries.length > 1 && <button type="button" onClick={() => removeEntry(index)} className="p-2 text-red-500"><Trash2 size={18} /></button>}
                </motion.div>
              ))}
              <button type="button" onClick={addEntry} className="w-full p-2 border-2 border-dashed rounded-lg flex items-center justify-center text-blue-600">
                <Plus size={16} className="mr-2" /> Başka Varyant/Depo Ekle
              </button>
               <div className="flex justify-end space-x-3 p-6 border-t">
                 <button type="button" onClick={onClose} disabled={loading} className="px-4 py-2 bg-gray-200 rounded-lg">İptal</button>
                 <button type="submit" disabled={loading} className="px-6 py-2 text-white bg-blue-600 rounded-lg">
                   {loading ? "Kaydediliyor..." : "Stokları Güncelle"}
                 </button>
               </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}