import React from 'react';
import { Outlet, NavLink, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    LayoutDashboard,
    Package,
    Users,
    ShoppingCart,
    Warehouse,
    CreditCard,
    Settings,
    LogOut,
    User,
    Building,
    UserCheck,
    Repeat
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import gunnurLogo from '../assets/logo.png';

const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Ürünler', href: '/products', icon: Package },
    { name: 'Müşteriler', href: '/customers', icon: Users },
    { name: 'Siparişler', href: '/orders', icon: ShoppingCart },
    { name: '2.El Araçlar', href: '/used-vehicles', icon: Repeat },
    { name: 'Stok & Depo', href: '/inventory', icon: Warehouse },
    { name: 'Depo Yönetimi', href: '/warehouses', icon: Building },
    { name: 'Kullanıcılar', href: '/users', icon: UserCheck },
    { name: 'Merkez Kasa', href: '/cash-register', icon: CreditCard },
    { name: 'Ayarlar', href: '/settings', icon: Settings },
];

export default function Layout() {
    const location = useLocation();
    const { user, signOut } = useAuth();

    const handleSignOut = async () => {
        if (confirm('Çıkış yapmak istediğinizden emin misiniz?')) {
            await signOut();
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Üst Header Alanı */}
            <motion.header
                initial={{ y: -80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="bg-white shadow-sm sticky top-0 z-40"
            >
                {/* GÜNCELLENDİ: `max-w-7xl` kaldırıldı, sadece yan boşluklar (`px`) kaldı */}
                <div className="w-full mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <div className="flex-shrink-0">
                            <Link to="/" className="flex items-center space-x-2">
                                <motion.img
                                    whileHover={{ rotate: 10, scale: 1.05 }}
                                    className="h-10 w-auto"
                                    src={gunnurLogo}
                                    alt="Günnur Motor Logo"
                                />
                            </Link>
                        </div>

                        {/* Kullanıcı Menüsü */}
                        <div className="flex items-center space-x-4">
                            <div className="hidden sm:flex items-center space-x-3">
                                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                                    <User className="w-4 h-4 text-gray-600" />
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                        {user?.email}
                                    </p>
                                    <p className="text-xs text-gray-500">Yönetici</p>
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.05, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleSignOut}
                                className="p-2 text-gray-500 hover:text-red-600 rounded-lg transition-colors"
                                title="Çıkış Yap"
                            >
                                <LogOut className="w-5 h-5" />
                            </motion.button>
                        </div>
                    </div>
                </div>
            </motion.header>

            {/* Navigasyon Barı */}
            <motion.nav
                 initial={{ y: -50, opacity: 0 }}
                 animate={{ y: 0, opacity: 1 }}
                 transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
                 className="bg-white shadow-md sticky top-16 z-30"
            >
                {/* GÜNCELLENDİ: `max-w-7xl` kaldırıldı, menü artık daha geniş bir alana yayılacak */}
                <div className="w-full mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center space-x-1 overflow-x-auto">
                        {navigation.map((item) => {
                            const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
                            return (
                                <NavLink
                                    key={item.name}
                                    to={item.href}
                                    className={`group flex items-center px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-200 ${
                                        isActive
                                            ? 'border-blue-600 text-blue-700'
                                            : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                                    }`}
                                >
                                    <item.icon
                                        className={`mr-2 h-5 w-5 transition-colors ${
                                            isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                                        }`}
                                    />
                                    {item.name}
                                </NavLink>
                            )
                        })}
                    </div>
                </div>
            </motion.nav>

            {/* Ana İçerik */}
            <main className="flex-1">
                <motion.div
                    key={location.pathname}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: 'easeInOut' }}
                    // GÜNCELLENDİ: `max-w-7xl` kaldırıldı, içerik alanı da artık daha geniş
                    className="mx-auto py-6 px-4 sm:px-6 lg:px-8"
                >
                    <Outlet />
                </motion.div>
            </main>
        </div>
    );
}