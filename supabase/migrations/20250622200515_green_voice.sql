/*
  # Default Payment Methods Setup

  1. New Data
    - Insert default payment methods that match the database constraints
    - These payment methods are compatible with both orders and transactions tables

  2. Constraints
    - Orders table allows: ['cash', 'credit_card', 'bank_transfer', 'installment', 'credit']
    - Transactions table allows: ['cash', 'credit_card', 'bank_transfer', 'installment', 'credit', 'main_register']
*/

-- Insert default payment methods if they don't exist
INSERT INTO payment_methods (code, name, description, is_active, sort_order)
VALUES 
  ('cash', 'Nakit', 'Nakit ödeme', true, 1),
  ('credit_card', 'Kredi Kartı', 'Kredi kartı ile ödeme', true, 2),
  ('bank_transfer', 'Havale/EFT', 'Banka havalesi veya EFT', true, 3),
  ('installment', 'Taksit', 'Taksitli ödeme', true, 4),
  ('credit', 'Kredi', 'Kredi ile ödeme', true, 5)
ON CONFLICT (code) 
DO UPDATE SET 
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();