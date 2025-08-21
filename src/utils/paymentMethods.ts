import { supabase } from '../lib/supabase'
import { PaymentMethod } from '../types'

let cachedPaymentMethods: PaymentMethod[] = []
let lastFetch = 0
const CACHE_DURATION = 5 * 60 * 1000 // 5 dakika

// Allowed payment methods for orders table (based on database constraint)
const ORDERS_ALLOWED_PAYMENT_METHODS = ['cash', 'credit_card', 'bank_transfer', 'installment', 'credit']

// Allowed payment methods for transactions table (based on database constraint)
const TRANSACTIONS_ALLOWED_PAYMENT_METHODS = ['cash', 'credit_card', 'bank_transfer', 'installment', 'credit', 'main_register']

export const getPaymentMethods = async (forceRefresh = false): Promise<PaymentMethod[]> => {
  const now = Date.now()
  
  if (!forceRefresh && cachedPaymentMethods.length > 0 && (now - lastFetch) < CACHE_DURATION) {
    return cachedPaymentMethods
  }

  try {
    const { data, error } = await supabase
      .from('payment_methods')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')

    if (error) throw error

    cachedPaymentMethods = data || []
    lastFetch = now
    
    return cachedPaymentMethods
  } catch (error) {
    console.error('Error fetching payment methods:', error)
    // Fallback to default methods
    return [
      { id: '1', code: 'cash', name: 'Nakit', description: 'Nakit ödeme', is_active: true, sort_order: 1, created_at: '', updated_at: '' },
      { id: '2', code: 'credit_card', name: 'Kredi Kartı', description: 'Kredi kartı ile ödeme', is_active: true, sort_order: 2, created_at: '', updated_at: '' },
      { id: '3', code: 'bank_transfer', name: 'Havale/EFT', description: 'Banka havalesi veya EFT', is_active: true, sort_order: 3, created_at: '', updated_at: '' }
    ]
  }
}

// Get payment methods that are valid for orders table
export const getPaymentMethodsForOrders = async (forceRefresh = false): Promise<PaymentMethod[]> => {
  const allMethods = await getPaymentMethods(forceRefresh)
  return allMethods.filter(method => ORDERS_ALLOWED_PAYMENT_METHODS.includes(method.code))
}

// Get payment methods that are valid for transactions table
export const getPaymentMethodsForTransactions = async (forceRefresh = false): Promise<PaymentMethod[]> => {
  const allMethods = await getPaymentMethods(forceRefresh)
  return allMethods.filter(method => TRANSACTIONS_ALLOWED_PAYMENT_METHODS.includes(method.code))
}

// Validate if a payment method code is allowed for orders
export const isValidOrderPaymentMethod = (code: string): boolean => {
  return ORDERS_ALLOWED_PAYMENT_METHODS.includes(code)
}

// Validate if a payment method code is allowed for transactions
export const isValidTransactionPaymentMethod = (code: string): boolean => {
  return TRANSACTIONS_ALLOWED_PAYMENT_METHODS.includes(code)
}

// Get the first valid payment method for orders
export const getDefaultOrderPaymentMethod = async (): Promise<string> => {
  const validMethods = await getPaymentMethodsForOrders()
  return validMethods.length > 0 ? validMethods[0].code : 'cash'
}

export const getPaymentMethodLabels = async (): Promise<Record<string, string>> => {
  const methods = await getPaymentMethods()
  return methods.reduce((labels, method) => {
    labels[method.code] = method.name
    return labels
  }, {} as Record<string, string>)
}

export const refreshPaymentMethods = () => {
  cachedPaymentMethods = []
  lastFetch = 0
}