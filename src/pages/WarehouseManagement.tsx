import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Warehouse, Package, Plus, ArrowLeftRight, Search, Building, PackageSearch, Palette, Calendar, Edit, Trash2, History, ToggleRight, ToggleLeft, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Warehouse as WarehouseType, Product, WarehouseStock, WarehouseTransfer, Brand, Model, User as UserType } from '../types';
import WarehouseModal from '../components/WarehouseModal';
import WarehouseTransferModal from '../components/WarehouseTransferModal';
import { formatCurrency } from '../utils/formatters';

// Arayüzleri genişletiyoruz
interface ProductWithDetails extends Product {
    model: Model & {
        brand: Brand
    }
}
interface WarehouseStockWithDetails extends WarehouseStock {
  warehouse: WarehouseType,
  product: ProductWithDetails
}

interface WarehouseTransferWithDetails extends WarehouseTransfer {
    from_warehouse: WarehouseType,
    to_warehouse: WarehouseType,
    product: ProductWithDetails,
    transferred_by_user: UserType
}

interface GroupedStock {
    product: ProductWithDetails;
    totalStock: number;
    totalValue: number;
    warehouses: {
        [key: string]: { // warehouse_id
            warehouseName: string;
            totalStock: number;
            variants: {
                variantKey: string;
                color?: string;
                modelYear?: string;
                quantity: number;
            }[];
        }
    }
}

const statusColors: { [key: string]: string } = {
    pending: 'bg-yellow-100 text-yellow-800',
    in_transit: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800'
};

const statusLabels: { [key: string]: string } = {
    pending: 'Beklemede',
    in_transit: 'Yolda',
    completed: 'Tamamlandı',
    cancelled: 'İptal Edildi'
};


export default function WarehouseManagement() {
  const [warehouses, setWarehouses] = useState<WarehouseType[]>([])
  const [products, setProducts] = useState<ProductWithDetails[]>([])
  const [warehouseStocks, setWarehouseStocks] = useState<WarehouseStockWithDetails[]>([])
  const [transfers, setTransfers] = useState<WarehouseTransferWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'stocks' | 'transfers' | 'warehouses'>('stocks')
  const [showWarehouseModal, setShowWarehouseModal] = useState(false)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseType | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)

      const { data: warehousesData, error: warehousesError } = await supabase.from('warehouses').select('*').order('name')
      if (warehousesError) throw warehousesError
      setWarehouses(warehousesData || [])

      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select(`*, model:models!fk_products_model_id(name, brand:brands!fk_models_brand_id(name))`)
        .order('name')
      if (productsError) throw productsError
      setProducts((productsData as ProductWithDetails[]) || [])

      const { data: stocksData, error: stocksError } = await supabase
        .from('warehouse_stocks')
        .select(`*, warehouse:warehouses(*), product:products!inner(*, model:models!inner(*, brand:brands!fk_models_brand_id(*)))`)
        .order('created_at', { ascending: false })
      if (stocksError) throw stocksError
      setWarehouseStocks((stocksData as WarehouseStockWithDetails[]) || [])

      const { data: transfersData, error: transfersError } = await supabase
        .from('warehouse_transfers')
        .select(`
          *,
          from_warehouse:warehouses!warehouse_transfers_from_warehouse_id_fkey(*),
          to_warehouse:warehouses!warehouse_transfers_to_warehouse_id_fkey(*),
          product:products!inner(*, model:models!inner(*, brand:brands!fk_models_brand_id(*))),
          transferred_by_user:users(*)
        `)
        .order('created_at', { ascending: false })
        .limit(50)
      if (transfersError) throw transfersError
      setTransfers((transfersData as WarehouseTransferWithDetails[]) || [])

    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const groupedStocks = useMemo(() => {
    const stockMap: Record<string, GroupedStock> = {}

    warehouseStocks.forEach(stock => {
      if (!stock.product) return;
      const productId = stock.product.id;
      if (!stockMap[productId]) {
        stockMap[productId] = {
          product: stock.product,
          totalStock: 0,
          totalValue: 0,
          warehouses: {}
        }
      }
      
      const group = stockMap[productId];
      group.totalStock += stock.quantity;
      group.totalValue += (stock.product.base_price || 0) * stock.quantity;

      if (!group.warehouses[stock.warehouse_id]) {
        group.warehouses[stock.warehouse_id] = {
            warehouseName: stock.warehouse.name,
            totalStock: 0,
            variants: []
        }
      }

      const warehouseGroup = group.warehouses[stock.warehouse_id];
      warehouseGroup.totalStock += stock.quantity;
      
      const color = stock.variants?.color;
      const modelYear = stock.variants?.modelYear;
      const variantKey = `${color || 'N/A'}-${modelYear || 'N/A'}`;

      warehouseGroup.variants.push({
        variantKey,
        color,
        modelYear,
        quantity: stock.quantity
      });
    });

    return Object.values(stockMap);
  }, [warehouseStocks]);

  const filteredGroupedStocks = useMemo(() => {
    if (!searchTerm) return groupedStocks;
    return groupedStocks.filter(group => 
        (group.product.model.brand.name.toLowerCase() + " " + group.product.model.name.toLowerCase())
        .includes(searchTerm.toLowerCase())
    );
  }, [groupedStocks, searchTerm]);

  const filteredTransfers = useMemo(() => {
    if (!searchTerm) return transfers;
    const lowerCaseSearch = searchTerm.toLowerCase();
    return transfers.filter(transfer =>
        (transfer.product?.model?.brand?.name + " " + transfer.product?.model?.name).toLowerCase().includes(lowerCaseSearch) ||
        (transfer.from_warehouse?.name.toLowerCase().includes(lowerCaseSearch)) ||
        (transfer.to_warehouse?.name.toLowerCase().includes(lowerCaseSearch))
    );
  }, [transfers, searchTerm]);


  const handleDeleteWarehouse = async (id: string) => {
    if (!confirm('Bu depoyu silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchData()
    } catch (error) {
      console.error('Error deleting warehouse:', error)
      alert('Depo silinirken bir hata oluştu')
    }
  }

  const handleEditWarehouse = (warehouse: WarehouseType) => {
    setEditingWarehouse(warehouse)
    setShowWarehouseModal(true)
  }
  
    const handleWarehouseModalClose = () => {
        setShowWarehouseModal(false);
        setEditingWarehouse(null);
        fetchData();
    };

    const handleTransferModalClose = () => {
        setShowTransferModal(false);
        fetchData();
    };


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-orange-600 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center space-x-4"
      >
        <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
          <Warehouse className="w-6 h-6 text-orange-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Depo Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-1">Depo stokları, transferler ve depo ayarlarını yönetin</p>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-8">
            {[
              { id: 'stocks', label: 'Depo Stokları', icon: Package, count: groupedStocks.length },
              { id: 'transfers', label: 'Transfer İşlemleri', icon: ArrowLeftRight, count: transfers.length },
              { id: 'warehouses', label: 'Depo Ayarları', icon: Building, count: warehouses.length }
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center ${activeTab === tab.id ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                <tab.icon className="w-4 h-4 mr-2" /> {tab.label}
                <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${activeTab === tab.id ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-600'}`}>{tab.count}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
                <div className="flex-1 w-full max-w-md">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input type="text" placeholder={activeTab === 'stocks' ? 'Marka veya model ara...' : 'Ara...'} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"/>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    {activeTab === 'stocks' && (<motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowTransferModal(true)} className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"><ArrowLeftRight className="w-4 h-4 mr-2" />Transfer Yap</motion.button>)}
                    {activeTab === 'warehouses' && (<motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowWarehouseModal(true)} className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"><Plus className="w-4 h-4 mr-2" />Yeni Depo</motion.button>)}
                </div>
            </div>

            {activeTab === 'stocks' && (
                <div className="space-y-4">
                    {filteredGroupedStocks.map(group => (
                        <motion.div key={group.product.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="p-4 bg-gray-50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div className="flex items-center">
                                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center mr-4 flex-shrink-0">
                                        {group.product.image_url ? <img src={group.product.image_url} alt={group.product.model.name} className="w-full h-full object-cover rounded-lg"/> : <Package className="w-6 h-6 text-gray-400" />}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">{group.product.model.brand.name} {group.product.model.name}</h3>
                                        <p className="text-sm text-gray-500">ID: {group.product.id.slice(0, 8)}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-2 gap-x-6 gap-y-2 text-sm text-right md:text-left">
                                    <div>
                                        <p className="font-medium text-gray-500">Toplam Stok</p>
                                        <p className="font-bold text-xl text-blue-600">{group.totalStock}</p>
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-500">Toplam Değer</p>
                                        <p className="font-bold text-xl text-green-600">₺{formatCurrency(group.totalValue)}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="p-4">
                                {Object.values(group.warehouses).length > 0 ? Object.values(group.warehouses).map(wh => (
                                    <div key={wh.warehouseName} className="mb-3 last:mb-0">
                                        <div className="flex items-center font-semibold text-gray-800 mb-2">
                                            <Warehouse size={16} className="mr-2 text-gray-500"/>
                                            <span>{wh.warehouseName}</span>
                                            <span className="ml-2 text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">{wh.totalStock} adet</span>
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pl-6">
                                            {wh.variants.map(v => (
                                                <div key={v.variantKey} className="bg-gray-50 p-2 rounded-md text-sm">
                                                    <div className="flex items-center text-gray-600">
                                                        {v.color && <Palette size={12} className="mr-1.5 text-pink-500"/>}
                                                        <span>{v.color || 'Standart'}</span>
                                                    </div>
                                                    <div className="flex items-center text-gray-600">
                                                        {v.modelYear && <Calendar size={12} className="mr-1.5 text-blue-500"/>}
                                                        <span>{v.modelYear || '-'}</span>
                                                    </div>
                                                    <div className="font-bold text-right mt-1">{v.quantity} adet</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )) : <p className="text-sm text-gray-500 pl-6">Bu ürün için hiçbir depoda stok bulunmuyor.</p>}
                            </div>
                        </motion.div>
                    ))}
                    {filteredGroupedStocks.length === 0 && (
                        <div className="text-center py-12">
                            <PackageSearch className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Stok Kaydı Bulunamadı</h3>
                            <p className="text-gray-500">Arama kriterlerinize uygun ürün stoğu bulunamadı.</p>
                        </div>
                    )}
                </div>
            )}
             
             {activeTab === 'transfers' && (
                <div className="space-y-4">
                    {filteredTransfers.map((transfer) => (
                        <motion.div
                        key={transfer.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-xl p-4 sm:p-6 border border-gray-200"
                        >
                        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                            <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3">
                                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <ArrowLeftRight className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                <h3 className="text-md font-medium text-gray-900">
                                    {transfer.product?.model?.brand?.name} {transfer.product?.model?.name}
                                </h3>
                                <p className="text-sm text-gray-500">
                                    {transfer.from_warehouse?.name} → {transfer.to_warehouse?.name}
                                </p>
                                </div>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[transfer.status]}`}>
                                {statusLabels[transfer.status]}
                                </span>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                <p className="font-medium text-gray-700">Miktar</p>
                                <p className="text-gray-600">{transfer.quantity} adet</p>
                                </div>
                                <div>
                                <p className="font-medium text-gray-700">Tarih</p>
                                <p className="text-gray-600">
                                    {new Date(transfer.created_at).toLocaleDateString('tr-TR')}
                                </p>
                                </div>
                                <div>
                                <p className="font-medium text-gray-700">Transfer Eden</p>
                                <p className="text-gray-600">
                                    {transfer.transferred_by_user 
                                    ? `${transfer.transferred_by_user.first_name} ${transfer.transferred_by_user.last_name}`
                                    : 'Bilinmiyor'
                                    }
                                </p>
                                </div>
                            </div>

                            {transfer.notes && (
                                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-sm text-gray-700">{transfer.notes}</p>
                                </div>
                            )}
                            </div>
                        </div>
                        </motion.div>
                    ))}
                     {filteredTransfers.length === 0 && (
                        <div className="text-center py-12">
                            <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Transfer Kaydı Bulunamadı</h3>
                            <p className="text-gray-500">Henüz hiç transfer işlemi yapılmamış.</p>
                        </div>
                    )}
                </div>
            )}
             
            {activeTab === 'warehouses' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {warehouses.map((warehouse) => (
                    <motion.div
                    key={warehouse.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -5, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                    >
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center">
                        <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                            <Building className="w-6 h-6 text-orange-600" />
                        </div>
                        <div className="ml-3">
                            <h3 className="text-lg font-semibold text-gray-900">{warehouse.name}</h3>
                            <p className={`text-sm font-medium ${warehouse.is_active ? 'text-green-600' : 'text-red-500'}`}>
                            {warehouse.is_active ? 'Aktif' : 'Pasif'}
                            </p>
                        </div>
                        </div>
                        <div className="flex items-center space-x-1">
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleEditWarehouse(warehouse)}
                            className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                        >
                            <Edit className="w-4 h-4" />
                        </motion.button>
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDeleteWarehouse(warehouse.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </motion.button>
                        </div>
                    </div>

                    {warehouse.description && (
                        <p className="text-sm text-gray-600 mb-3">{warehouse.description}</p>
                    )}

                    {warehouse.address && (
                        <div className="flex items-center text-sm text-gray-600 mb-3">
                        <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                        <span>{warehouse.address}</span>
                        </div>
                    )}
                    </motion.div>
                ))}
                </div>
            )}

        </div>
      </motion.div>

      <WarehouseModal isOpen={showWarehouseModal} onClose={handleWarehouseModalClose} warehouse={editingWarehouse}/>
      <WarehouseTransferModal isOpen={showTransferModal} onClose={handleTransferModalClose} warehouses={warehouses} products={products} />
    </div>
  )
}