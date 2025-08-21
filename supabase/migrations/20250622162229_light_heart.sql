/*
  # Dinamik Ayarlar ve Ödeme Türleri Sistemi

  1. Yeni Tablolar
    - `settings` tablosu - sistem ayarları için
    - `payment_methods` tablosu - dinamik ödeme türleri için

  2. Varsayılan Veriler
    - Temel ödeme yöntemleri (Nakit, Kredi Kartı, Havale/EFT)
    - Sistem ayarları

  3. Güvenlik
    - RLS politikaları
    - Sadece authenticated kullanıcılar erişebilir
*/

-- Sistem ayarları tablosu
CREATE TABLE IF NOT EXISTS settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  description text,
  type text DEFAULT 'string' CHECK (type = ANY (ARRAY['string'::text, 'number'::text, 'boolean'::text, 'json'::text])),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Settings are manageable by authenticated users"
  ON settings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Ödeme yöntemleri tablosu
CREATE TABLE IF NOT EXISTS payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Payment methods are manageable by authenticated users"
  ON payment_methods
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_payment_methods_code ON payment_methods(code);
CREATE INDEX IF NOT EXISTS idx_payment_methods_is_active ON payment_methods(is_active);
CREATE INDEX IF NOT EXISTS idx_payment_methods_sort_order ON payment_methods(sort_order);

-- Varsayılan ödeme yöntemleri
INSERT INTO payment_methods (code, name, description, is_active, sort_order) VALUES
  ('cash', 'Nakit', 'Nakit ödeme', true, 1),
  ('credit_card', 'Kredi Kartı', 'Kredi kartı ile ödeme', true, 2),
  ('bank_transfer', 'Havale/EFT', 'Banka havalesi veya EFT', true, 3)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = now();

-- Varsayılan sistem ayarları
INSERT INTO settings (key, value, description, type) VALUES
  ('company_name', 'Günnur Motor Otomotiv Limited Şirketi', 'Şirket adı', 'string'),
  ('company_address', 'Dokuzkavaklar Mah. Şehit İlker Kocabıyık Cad. No:3 Pamukkale, DENİZLİ', 'Şirket adresi', 'string'),
  ('company_phone', '+90 (258) 251 2016', 'Şirket telefonu', 'string'),
  ('company_email', 'info@gunnur.com.tr', 'Şirket e-posta', 'string'),
  ('default_cashier', 'Moyepar Satış', 'Varsayılan kasa adı', 'string'),
  ('currency_symbol', '₺', 'Para birimi sembolü', 'string'),
  ('currency_code', 'TRY', 'Para birimi kodu', 'string')
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = now();