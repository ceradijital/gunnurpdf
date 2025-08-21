// src/App.tsx
import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Customers from './pages/Customers'
import CustomerDetail from './pages/CustomerDetail'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Inventory from './pages/Inventory'
import CashRegister from './pages/CashRegister'
import CreateOrder from './pages/CreateOrder'
import WarehouseManagement from './pages/WarehouseManagement'
import UserManagement from './pages/UserManagement'
import Settings from './pages/Settings'
import UsedVehicles from './pages/UsedVehicles' // YENİ IMPORT

function App() {
  return (
    <AuthProvider>
      <Router>
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="min-h-screen bg-gray-50"
        >
          <ProtectedRoute>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route path="products/:id" element={<ProductDetail />} />
                <Route path="customers" element={<Customers />} />
                <Route path="customers/:id" element={<CustomerDetail />} />
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:id" element={<OrderDetail />} />
                <Route path="orders/new" element={<CreateOrder />} />
                <Route path="used-vehicles" element={<UsedVehicles />} /> {/* YENİ ROUTE */}
                <Route path="inventory" element={<Inventory />} />
                <Route path="warehouses" element={<WarehouseManagement />} />
                <Route path="users" element={<UserManagement />} />
                <Route path="cash-register" element={<CashRegister />} />
                <Route path="settings" element={<Settings />} />
              </Route>
            </Routes>
          </ProtectedRoute>
        </motion.div>
      </Router>
    </AuthProvider>
  )
}

export default App