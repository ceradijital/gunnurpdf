/*
  # Depo ve Kullanıcı Yönetim Sistemi

  1. Yeni Tablolar
    - `warehouses` - Depolar
    - `warehouse_stocks` - Depo stokları  
    - `warehouse_transfers` - Depolar arası transferler
    - `users` - Sistem kullanıcıları/personeller
    - `user_sessions` - Kullanıcı oturum kayıtları
    - `daily_closures` - Günlük kapanış kayıtları

  2. Mevcut Tabloları Güncelle
    - `transactions` tablosuna `user_id` ekle
    - `cashiers` tablosuna `assigned_user_id` ekle
    - `orders` tablosunda `chassis_number` zorunlu yap

  3. Güvenlik
    - RLS politikaları
*/

-- Depolar tablosu
CREATE TABLE IF NOT EXISTS warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  address text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Depo stokları tablosu
CREATE TABLE IF NOT EXISTS warehouse_stocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(warehouse_id, product_id)
);

-- Depolar arası transferler tablosu
CREATE TABLE IF NOT EXISTS warehouse_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  to_warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  notes text,
  transferred_by uuid, -- Will reference users after table creation
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_transit', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Kullanıcılar tablosu
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'manager', 'employee')),
  assigned_cashier_id uuid REFERENCES cashiers(id) ON DELETE SET NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Kullanıcı oturum kayıtları
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cashier_id uuid NOT NULL REFERENCES cashiers(id) ON DELETE CASCADE,
  session_start timestamptz DEFAULT now(),
  session_end timestamptz,
  opening_balance numeric DEFAULT 0,
  closing_balance numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Günlük kapanış kayıtları
CREATE TABLE IF NOT EXISTS daily_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cashier_id uuid NOT NULL REFERENCES cashiers(id) ON DELETE CASCADE,
  closure_date date NOT NULL,
  opening_balance numeric NOT NULL DEFAULT 0,
  total_income numeric NOT NULL DEFAULT 0,
  total_expense numeric NOT NULL DEFAULT 0,
  closing_balance numeric NOT NULL DEFAULT 0,
  transferred_amount numeric DEFAULT 0,
  transfer_to_cashier_id uuid REFERENCES cashiers(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Foreign key constraints ekle
ALTER TABLE warehouse_transfers 
ADD CONSTRAINT warehouse_transfers_transferred_by_fkey 
FOREIGN KEY (transferred_by) REFERENCES users(id) ON DELETE SET NULL;

-- Mevcut tablolara alanlar ekle
DO $$
BEGIN
  -- transactions tablosuna user_id ekle
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE transactions ADD COLUMN user_id uuid REFERENCES users(id) ON DELETE SET NULL;
  END IF;

  -- cashiers tablosuna assigned_user_id ekle
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cashiers' AND column_name = 'assigned_user_id'
  ) THEN
    ALTER TABLE cashiers ADD COLUMN assigned_user_id uuid REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- RLS Politikaları
ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_closures ENABLE ROW LEVEL SECURITY;

-- Politikalar
CREATE POLICY "Warehouses are manageable by authenticated users"
  ON warehouses FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Warehouse stocks are manageable by authenticated users"
  ON warehouse_stocks FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Warehouse transfers are manageable by authenticated users"
  ON warehouse_transfers FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Users are manageable by authenticated users"
  ON users FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "User sessions are manageable by authenticated users"
  ON user_sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Daily closures are manageable by authenticated users"
  ON daily_closures FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- İndexler
CREATE INDEX IF NOT EXISTS idx_warehouses_is_active ON warehouses(is_active);
CREATE INDEX IF NOT EXISTS idx_warehouse_stocks_warehouse_id ON warehouse_stocks(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_stocks_product_id ON warehouse_stocks(product_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_from_warehouse ON warehouse_transfers(from_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_to_warehouse ON warehouse_transfers(to_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_status ON warehouse_transfers(status);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_is_active ON user_sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_daily_closures_user_id ON daily_closures(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_closures_date ON daily_closures(closure_date);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);

-- Varsayılan depolar
INSERT INTO warehouses (name, description, is_active) VALUES
  ('Ana Depo', 'Merkez ana depo', true),
  ('Satış Deposu', 'Mağaza satış deposu', true),
  ('Servis Deposu', 'Servis parça deposu', true)
ON CONFLICT DO NOTHING;

-- Varsayılan admin kullanıcı
INSERT INTO users (email, first_name, last_name, role, is_active) VALUES
  ('admin@gunnur.com.tr', 'Admin', 'User', 'admin', true)
ON CONFLICT (email) DO NOTHING;

-- Ana Depo için tüm ürünlerin stok kayıtlarını oluştur
INSERT INTO warehouse_stocks (warehouse_id, product_id, quantity)
SELECT 
  (SELECT id FROM warehouses WHERE name = 'Ana Depo'),
  p.id,
  p.stock_quantity
FROM products p
ON CONFLICT (warehouse_id, product_id) DO NOTHING;