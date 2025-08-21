/*
  # İndirim Sistemi

  1. Yeni Tablolar
    - `discounts`
      - `id` (uuid, primary key)
      - `name` (text) - İndirim adı
      - `description` (text) - Açıklama
      - `type` (text) - 'percentage' veya 'fixed_amount'
      - `value` (numeric) - İndirim miktarı
      - `is_active` (boolean) - Aktif mi
      - `created_at`, `updated_at` (timestamptz)

  2. Mevcut Tabloları Güncelle
    - `order_items` tablosuna indirim alanları eklenir
      - `discount_id` (uuid, foreign key)
      - `discount_amount` (numeric) - uygulanan indirim tutarı
      - `original_price` (numeric) - indirim öncesi fiyat

  3. Güvenlik
    - RLS politikaları
*/

-- İndirimler tablosu
CREATE TABLE IF NOT EXISTS discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  type text NOT NULL CHECK (type IN ('percentage', 'fixed_amount')),
  value numeric NOT NULL CHECK (value >= 0),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- İndexler
CREATE INDEX IF NOT EXISTS idx_discounts_is_active ON discounts(is_active);
CREATE INDEX IF NOT EXISTS idx_discounts_type ON discounts(type);

-- RLS
ALTER TABLE discounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Discounts are manageable by authenticated users"
  ON discounts
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- order_items tablosuna indirim alanları ekle
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'discount_id'
  ) THEN
    ALTER TABLE order_items ADD COLUMN discount_id uuid REFERENCES discounts(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE order_items ADD COLUMN discount_amount numeric DEFAULT 0 CHECK (discount_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'original_price'
  ) THEN
    ALTER TABLE order_items ADD COLUMN original_price numeric;
  END IF;
END $$;

-- İndexler
CREATE INDEX IF NOT EXISTS idx_order_items_discount_id ON order_items(discount_id);

-- Varsayılan indirimler ekle
INSERT INTO discounts (name, description, type, value, is_active)
VALUES 
  ('Nakit İndirimi', 'Nakit ödeme yapan müşterilere %5 indirim', 'percentage', 5, true),
  ('Öğrenci İndirimi', 'Öğrenci müşterilere %10 indirim', 'percentage', 10, true),
  ('Toplu Alım İndirimi', 'Birden fazla ürün alan müşterilere 1000 TL indirim', 'fixed_amount', 1000, true)
ON CONFLICT DO NOTHING;