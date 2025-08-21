// src/types/index.ts

export interface Brand {
  id: string
  name: string
  logo_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Model {
  id: string
  brand_id: string
  name: string
  created_at: string
  updated_at: string
  brand?: Brand
}

export interface ProductPrice {
  id: string
  product_id: string
  payment_method_code: string
  price: number
  payment_method?: PaymentMethod
}

export interface Product {
  id: string
  model_id: string
  base_price: number
  stock_quantity: number
  image_url?: string
  variants?: string
  created_at: string
  updated_at: string
  model?: Model
  prices?: ProductPrice[]
}

export interface Customer {
  id: string
  first_name: string
  last_name: string
  phone: string
  email?: string
  address?: string
  tc_identity: string
  tc_serial: string
  created_at: string
  updated_at: string
}

export interface Discount {
  id: string
  name: string
  description?: string
  type: 'percentage' | 'fixed_amount'
  value: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  customer_id: string
  chassis_number?: string
  order_date: string
  status: 'draft' | 'confirmed' | 'completed' | 'cancelled'
  payment_method: string
  total_amount: number
  paid_amount: number
  remaining_amount: number
  notes?: string
  created_at: string
  updated_at: string
  customer?: Customer
  order_items?: OrderItem[]
  payment_items?: PaymentItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number
  discount_id?: string
  discount_amount?: number
  original_price?: number
  manual_discount_description?: string
  created_at: string
  product?: Product
  discount?: Discount
  details?: any
  warehouse_id: string
}

export interface UsedVehicle {
    id: string;
    owner_name: string;
    license_plate: string;
    phone_number?: string;
    order_id?: string | null;
    notes?: string;
    created_at: string;
    updated_at: string;
    order?: Order;
}

export interface PaymentItem {
  id: string
  order_id: string
  payment_method: string
  amount: number
  description: string
  created_at: string
  bank_id?: string | null
  used_vehicle_id?: string | null;
  used_vehicle?: UsedVehicle;
}


export interface Transaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  description: string
  payment_method: string
  order_id?: string
  cashier_id?: string
  user_id?: string
  transfer_id?: string
  created_at: string
}

export interface Cashier {
  id: string
  name: string
  description?: string
  is_active: boolean
  balance: number
  assigned_user_id?: string
  created_at: string
  updated_at: string
}

export interface CashierTransfer {
  id: string
  from_cashier_id: string
  to_cashier_id: string
  amount: number
  description: string
  transfer_type: 'end_of_day' | 'manual' | 'correction'
  created_at: string
  from_cashier?: Cashier
  to_cashier?: Cashier
}

export interface PaymentMethod {
  id: string
  code: string
  name: string
  description?: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Setting {
  id: string
  key: string
  value: string
  description?: string
  type: 'string' | 'number' | 'boolean' | 'json'
  created_at: string
  updated_at: string
}

export interface DashboardStats {
  totalOrders: number
  todayOrders: number
  totalRevenue: number
  todayRevenue: number
  lowStockProducts: number
  totalCustomers: number
}

export interface DayEndReport {
  date: string
  cashier: Cashier
  targetCashier?: Cashier
  openingBalance: number
  totalIncome: number
  totalExpense: number
  netAmount: number
  transferredAmount: number
  closingBalance: number
  cashTransactions: Transaction[]
  cardTransactions: Transaction[]
  transferTransactions: Transaction[]
  orderCount: number
}

export interface Warehouse {
  id: string
  name: string
  description?: string
  address?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface WarehouseStock {
  id: string
  warehouse_id: string
  product_id: string
  quantity: number
  created_at: string
  updated_at: string
  variants?: { color?: string; modelYear?: string };
  warehouse?: Warehouse
  product?: Product
}

export interface WarehouseTransfer {
  id: string
  from_warehouse_id: string
  to_warehouse_id: string
  product_id: string
  quantity: number
  notes?: string
  transferred_by?: string
  status: 'pending' | 'in_transit' | 'completed' | 'cancelled'
  created_at: string
  completed_at?: string
  from_warehouse?: Warehouse
  to_warehouse?: Warehouse
  product?: Product
  transferred_by_user?: User
}

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  role: 'admin' | 'manager' | 'employee'
  assigned_cashier_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
  assigned_cashier?: Cashier
}

export interface UserSession {
  id: string
  user_id: string
  cashier_id: string
  session_start: string
  session_end?: string
  opening_balance: number
  closing_balance: number
  is_active: boolean
  created_at: string
  user?: User
  cashier?: Cashier
}

export interface DailyClosure {
  id: string
  user_id: string
  cashier_id: string
  closure_date: string
  opening_balance: number
  total_income: number
  total_expense: number
  closing_balance: number
  transferred_amount: number
  transfer_to_cashier_id?: string
  notes?: string
  created_at: string
  user?: User
  cashier?: Cashier
  transfer_to_cashier?: Cashier
}

export interface Bank {
  id: string
  name: string
  is_active: boolean
  created_at: string
  updated_at: string
}