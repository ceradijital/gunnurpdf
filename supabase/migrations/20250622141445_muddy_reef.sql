/*
  # Kasalar Tablosu ve Güncellemeler

  1. Yeni Tablolar
    - `cashiers` (Kasa tanımları)
  
  2. Tablolar
    - `transactions` tablosuna cashier_id eklendi
  
  3. Güvenlik
    - RLS politikaları eklendi
*/

CREATE TABLE IF NOT EXISTS cashiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  balance numeric DEFAULT 0 CHECK (balance >= 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE cashiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cashiers are manageable by authenticated users"
  ON cashiers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Transactions tablosuna cashier_id ekleme
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'cashier_id'
  ) THEN
    ALTER TABLE transactions ADD COLUMN cashier_id uuid REFERENCES cashiers(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_cashiers_name ON cashiers(name);
CREATE INDEX IF NOT EXISTS idx_cashiers_is_active ON cashiers(is_active);
CREATE INDEX IF NOT EXISTS idx_transactions_cashier_id ON transactions(cashier_id);

-- Varsayılan kasa oluştur
INSERT INTO cashiers (name, description, is_active, balance)
VALUES ('Ana Kasa', 'Merkez kasa sistemi', true, 0)
ON CONFLICT DO NOTHING;