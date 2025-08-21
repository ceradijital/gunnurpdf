/*
  # Çoklu Ödeme Sistemi için Payment Items Tablosu

  1. New Tables
    - `payment_items`
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key to orders)
      - `payment_method` (text)
      - `amount` (numeric)
      - `description` (text)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `payment_items` table
    - Add policy for authenticated users to manage payment items

  3. Changes
    - Bu tablo siparişlerin çoklu ödeme detaylarını tutar
    - Her sipariş için birden fazla ödeme yöntemi kaydedilebilir
*/

CREATE TABLE IF NOT EXISTS payment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_method text NOT NULL CHECK (payment_method = ANY (ARRAY['cash'::text, 'credit_card'::text, 'bank_transfer'::text, 'installment'::text, 'credit'::text])),
  amount numeric NOT NULL CHECK (amount > 0),
  description text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payment_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Payment items are manageable by authenticated users"
  ON payment_items
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_payment_items_order_id ON payment_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_items_payment_method ON payment_items(payment_method);
CREATE INDEX IF NOT EXISTS idx_payment_items_created_at ON payment_items(created_at);