// src/pages/UsedVehicles.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Repeat, Plus, Search, Edit, Trash2, Eye, User, Phone, Tag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { UsedVehicle } from '../types';
import { useNavigate } from 'react-router-dom';
import ConfirmationModal from '../components/ConfirmationModal';

// 2. El Araç Modal'ı (Ekleme/Düzenleme için)
const UsedVehicleModal = ({
    isOpen,
    onClose,
    onSave,
    vehicle
}: {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    vehicle: Partial<UsedVehicle> | null;
}) => {
    const [formData, setFormData] = useState<Partial<UsedVehicle>>({ owner_name: '', license_plate: '', phone_number: '', notes: '' });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setFormData(vehicle ? { ...vehicle } : { owner_name: '', license_plate: '', phone_number: '', notes: '' });
    }, [vehicle, isOpen]);
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const saveData = {
                owner_name: formData.owner_name,
                license_plate: formData.license_plate?.toUpperCase(),
                phone_number: formData.phone_number,
                notes: formData.notes,
            };

            if (formData.id) {
                await supabase.from('used_vehicles').update(saveData).eq('id', formData.id);
            } else {
                await supabase.from('used_vehicles').insert([saveData]);
            }
            onSave();
        } catch (error) {
            console.error("Error saving used vehicle:", error);
            alert("Araç kaydedilirken bir hata oluştu.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
                    <h3 className="text-lg font-semibold mb-4">{formData.id ? 'Aracı Düzenle' : 'Yeni Araç Ekle'}</h3>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Ruhsat Sahibi *</label>
                            <input type="text" value={formData.owner_name} onChange={(e) => setFormData({...formData, owner_name: e.target.value})} required className="w-full p-2 border rounded-lg" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Plaka *</label>
                            <input type="text" value={formData.license_plate} onChange={(e) => setFormData({...formData, license_plate: e.target.value.toUpperCase()})} required className="w-full p-2 border rounded-lg" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Telefon</label>
                            <input type="text" value={formData.phone_number} onChange={(e) => setFormData({...formData, phone_number: e.target.value})} className="w-full p-2 border rounded-lg" />
                        </div>
                         <div>
                            <label className="block text-sm font-medium mb-1">Notlar</label>
                            <textarea value={formData.notes || ''} onChange={(e) => setFormData({...formData, notes: e.target.value})} rows={3} className="w-full p-2 border rounded-lg" />
                        </div>
                    <div className="flex justify-end space-x-3 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg text-sm">İptal</button>
                        <button type="submit" disabled={loading} className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm">{loading ? 'Kaydediliyor...' : 'Kaydet'}</button>
                    </div>
                    </form>
                </motion.div>
            </div>
            )}
        </AnimatePresence>
    )
}

export default function UsedVehicles() {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState<UsedVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<UsedVehicle | null>(null);
  const [deletingVehicleId, setDeletingVehicleId] = useState<string | null>(null);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('used_vehicles').select('*, order:orders(id)').order('created_at', { ascending: false });
      if (error) throw error;
      setVehicles(data || []);
    } catch (error) {
      console.error("Error fetching used vehicles", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const handleModalSave = () => {
    setShowModal(false);
    setEditingVehicle(null);
    fetchVehicles();
  }

  const handleDelete = async () => {
    if (!deletingVehicleId) return;
    try {
        await supabase.from('used_vehicles').delete().eq('id', deletingVehicleId);
        fetchVehicles();
    } catch (error) {
        console.error('Error deleting vehicle:', error);
        alert('Araç silinirken bir hata oluştu.')
    } finally {
        setDeletingVehicleId(null);
    }
  };

  const filteredVehicles = vehicles.filter(v => 
    v.owner_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.license_plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.phone_number && v.phone_number.includes(searchTerm))
  );

  return (
    <div className="space-y-6">
        <UsedVehicleModal isOpen={showModal} onClose={() => { setShowModal(false); setEditingVehicle(null); }} onSave={handleModalSave} vehicle={editingVehicle} />
        <ConfirmationModal isOpen={!!deletingVehicleId} onClose={() => setDeletingVehicleId(null)} onConfirm={handleDelete} title="Aracı Sil" message="Bu aracı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz." type="danger" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">2. El Araç Yönetimi</h1>
          <p className="mt-1 text-sm text-gray-500">Takasa alınan ve harici eklenen araçları yönetin.</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} onClick={() => setShowModal(true)} className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg"><Plus className="w-4 h-4 mr-2" />Yeni Araç Ekle</motion.button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input type="text" placeholder="Ara (Plaka, Sahip Adı, Telefon)..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg" />
      </motion.div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVehicles.map(vehicle => (
          <motion.div key={vehicle.id} whileHover={{ y: -5 }} className="bg-white rounded-xl p-6 shadow-sm border">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{vehicle.license_plate}</h3>
                {vehicle.order_id && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Sipariş Takası</span>}
                {!vehicle.order_id && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Harici Kayıt</span>}
              </div>
              <div className="flex space-x-1">
                <button onClick={() => { setEditingVehicle(vehicle); setShowModal(true); }} className="p-2 text-gray-400 hover:text-blue-600"><Edit size={16}/></button>
                <button onClick={() => setDeletingVehicleId(vehicle.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 size={16}/></button>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center"><User size={14} className="mr-2 text-gray-400"/> {vehicle.owner_name}</p>
              <p className="flex items-center"><Phone size={14} className="mr-2 text-gray-400"/> {vehicle.phone_number || 'Belirtilmemiş'}</p>
              {vehicle.order_id && <button onClick={() => navigate(`/orders/${vehicle.order_id}`)} className="text-blue-600 hover:underline flex items-center"><Eye size={14} className="mr-2"/> Siparişi Gör</button>}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}