/*
  # Create customers table

  1. New Tables
    - `customers`
      - `id` (uuid, primary key)
      - `first_name` (text) - Ad
      - `last_name` (text) - Soyad
      - `phone` (text) - Telefon numarası
      - `email` (text, optional) - E-posta
      - `address` (text, optional) - Adres
      - `tc_identity` (text, optional) - TC Kimlik No (11 haneli)
      - `tc_serial` (text, optional) - TC Seri No
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `customers` table
    - Add policy for authenticated users to manage customers

  3. Constraints
    - TC Identity number must be exactly 11 digits if provided
    - Phone number is required
    - Email must be unique if provided
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text NOT NULL,
  email text UNIQUE,
  address text,
  tc_identity text CHECK (tc_identity IS NULL OR (tc_identity ~ '^[0-9]{11}$')),
  tc_serial text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers are manageable by authenticated users"
  ON customers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_tc_identity ON customers(tc_identity);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(first_name, last_name);