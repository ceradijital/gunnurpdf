/*
  # Kasalar arası transfer sistemi

  1. Tables
    - `cashier_transfers` tablosu oluşturuldu
    - Kasalar arası para transferi için
  
  2. Security
    - RLS politikaları eklendi
    - Transfer işlemleri authenticated kullanıcılar tarafından yönetilebilir
*/

-- Kasalar arası transfer tablosu
CREATE TABLE IF NOT EXISTS cashier_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_cashier_id uuid REFERENCES cashiers(id) ON DELETE CASCADE,
  to_cashier_id uuid REFERENCES cashiers(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  description text NOT NULL,
  transfer_type text NOT NULL CHECK (transfer_type = ANY (ARRAY['end_of_day'::text, 'manual'::text, 'correction'::text])),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cashier_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cashier transfers are manageable by authenticated users"
  ON cashier_transfers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_cashier_transfers_from_cashier ON cashier_transfers(from_cashier_id);
CREATE INDEX IF NOT EXISTS idx_cashier_transfers_to_cashier ON cashier_transfers(to_cashier_id);
CREATE INDEX IF NOT EXISTS idx_cashier_transfers_created_at ON cashier_transfers(created_at);
CREATE INDEX IF NOT EXISTS idx_cashier_transfers_type ON cashier_transfers(transfer_type);

-- Transactions tablosuna transfer referansı
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'transfer_id'
  ) THEN
    ALTER TABLE transactions ADD COLUMN transfer_id uuid REFERENCES cashier_transfers(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_transactions_transfer_id ON transactions(transfer_id);