import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Nfc, Plus, Search, Edit, Trash2, Package, AlertTriangle, ArrowLeft, ArrowRight, CreditCard, ArrowRightLeft, DollarSign, ChevronsUpDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Product } from '../types';
import ProductModal from '../components/ProductModal';

// Ödeme yöntemi ikon ve renk eşleştirmesi
const paymentMethodUI = {
  credit_card: { icon: CreditCard, color: 'text-blue-600', bgColor: 'bg-blue-50' },
  bank_transfer: { icon: ArrowRightLeft, color: 'text-green-600', bgColor: 'bg-green-50' },
  default: { icon: Nfc, color: 'text-gray-600', bgColor: 'bg-gray-100' },
};

export default function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Filtreleme ve arama için state'ler
  const [searchTerm, setSearchTerm] = useState('');
  const [brands, setBrands] = useState<any[]>([]); // Marka listesi için
  const [models, setModels] = useState<any[]>([]); // Seçilen markaya ait model listesi için
  const [selectedBrand, setSelectedBrand] = useState<string>(''); // Seçilen marka ID'si
  const [selectedModel, setSelectedModel] = useState<string>(''); // Seçilen model ID'si

  // Sayfalama için state'ler
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Component ilk yüklendiğinde ürünleri ve tüm markaları çek
  useEffect(() => {
    fetchProducts();
    fetchBrands();
  }, []);

  // Marka seçimi değiştiğinde, o markaya ait modelleri çek
  useEffect(() => {
    if (selectedBrand) {
      fetchModelsForBrand(selectedBrand);
    } else {
      setModels([]); // Marka seçimi kaldırılırsa model listesini temizle
    }
    setSelectedModel(''); // Marka değiştiğinde model seçimini sıfırla
  }, [selectedBrand]);

  // Arama veya filtreleme yapıldığında sayfalamayı başa sar
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedBrand, selectedModel]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          model:models!fk_products_model_id (
            id,
            name,
            brand_id, 
            brand:brands!fk_models_brand_id (
              id,
              name
            )
          ),
          prices:product_prices(*, payment_method:payment_methods(*))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBrands = async () => {
    const { data, error } = await supabase.from('brands').select('id, name').order('name');
    if (error) console.error('Error fetching brands', error);
    else setBrands(data || []);
  };

  const fetchModelsForBrand = async (brandId: string) => {
    const { data, error } = await supabase.from('models').select('id, name').eq('brand_id', brandId).order('name');
    if (error) console.error('Error fetching models for brand', error);
    else setModels(data || []);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Bu ürünü silmek istediğinizden emin misiniz?')) return;
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      setProducts(products.filter(p => p.id !== id));
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const handleEdit = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    setEditingProduct(product);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setShowModal(true);
  };

  const handleRowClick = (productId: string) => {
    navigate(`/products/${productId}`);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingProduct(null);
    fetchProducts();
  };

  // Güncellenmiş Filtreleme Mantığı
  const filteredProducts = products.filter(product => {
    const brandMatch = selectedBrand ? product.model?.brand?.id === selectedBrand : true;
    const modelMatch = selectedModel ? product.model?.id === selectedModel : true;
    const searchMatch = searchTerm
      ? product.model?.brand?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.model?.name.toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    return brandMatch && modelMatch && searchMatch;
  });

  // Sayfalama hesaplamaları
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const goToNextPage = () => {
    setCurrentPage((page) => Math.min(page + 1, totalPages));
  };
  const goToPreviousPage = () => {
    setCurrentPage((page) => Math.max(page - 1, 1));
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

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ürün Yönetimi</h1>
          <p className="mt-1 text-sm text-gray-500">Ürünlerinizi ekleyin, düzenleyin ve stoklarını takip edin</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleAddNew}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Yeni Ürün
        </motion.button>
      </motion.div>

      {/* --- FİLTRELEME ALANI BAŞLANGICI --- */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        {/* Marka Filtresi */}
        <div className="relative">
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
          >
            <option value="">Tüm Markalar</option>
            {brands.map(brand => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
          <ChevronsUpDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
        </div>

        {/* Model Filtresi */}
        <div className="relative">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={!selectedBrand}
            className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none disabled:bg-gray-100 disabled:cursor-not-allowed bg-white"
          >
            <option value="">Tüm Modeller</option>
            {models.map(model => (
              <option key={model.id} value={model.id}>{model.name}</option>
            ))}
          </select>
          <ChevronsUpDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
        </div>
        
        {/* Arama Çubuğu */}
        <div className="relative md:col-span-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Metinle ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </motion.div>
      {/* --- FİLTRELEME ALANI BİTİŞİ --- */}

      {/* --- DATA TABLE YAPISI --- */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="overflow-x-auto bg-white rounded-lg shadow border border-gray-100"
      >
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Görsel</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marka / Model</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nakit Fiyatı</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Diğer Fiyatlar</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stok</th>
              <th scope="col" className="relative px-6 py-3"><span className="sr-only">İşlemler</span></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            <AnimatePresence>
              {paginatedProducts.map((product, index) => (
                <motion.tr
                  key={product.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => handleRowClick(product.id)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    {product.image_url ? (
                      <img className="h-10 w-10 rounded-md object-cover" src={product.image_url} alt={product.model?.name} />
                    ) : (
                      <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center"><Package className="w-5 h-5 text-gray-400" /></div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{product.model?.brand?.name}</div>
                    <div className="text-sm text-gray-500">{product.model?.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900">₺{(product.base_price || 0).toLocaleString('tr-TR')}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {product.prices && product.prices.filter(p => p.price > 0 && p.payment_method?.code !== 'cash').map(priceInfo => {
                        const ui = paymentMethodUI[priceInfo.payment_method.code as keyof typeof paymentMethodUI] || paymentMethodUI.default;
                        const Icon = ui.icon;
                        return (
                          <div key={priceInfo.id} className="flex items-center gap-2 text-xs">
                            <Icon className={`w-3.5 h-3.5 ${ui.color}`} />
                            <span className="font-medium text-gray-600">{priceInfo.payment_method.name}:</span>
                            <span className={`font-semibold ${ui.color}`}>₺{priceInfo.price.toLocaleString('tr-TR')}</span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {product.stock_quantity < 10 && (<AlertTriangle className="w-4 h-4 text-amber-500 mr-1.5" />)}
                      <span className={`text-sm font-medium ${product.stock_quantity < 10 ? 'text-amber-600' : 'text-green-600'}`}>{product.stock_quantity} adet</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={(e) => handleEdit(e, product)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></motion.button>
                      <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={(e) => handleDelete(e, product.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></motion.button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </motion.div>

      {totalPages > 1 && (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-between mt-6"
        >
          <button
              onClick={goToPreviousPage}
              disabled={currentPage === 1}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Önceki
          </button>
          <span className="text-sm text-gray-700">Sayfa {currentPage} / {totalPages}</span>
          <button
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Sonraki
            <ArrowRight className="w-4 h-4 ml-2" />
          </button>
        </motion.div>
      )}

      {filteredProducts.length === 0 && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12 bg-white rounded-lg shadow">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ürün bulunamadı</h3>
          <p className="text-gray-500">{searchTerm || selectedBrand ? 'Filtre kriterlerinize uygun ürün bulunamadı.' : 'Henüz hiç ürün eklemediniz.'}</p>
        </motion.div>
      )}

      <ProductModal isOpen={showModal} onClose={handleModalClose} product={editingProduct} />
    </div>
  );
}