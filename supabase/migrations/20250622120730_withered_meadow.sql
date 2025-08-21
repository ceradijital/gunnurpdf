/*
  # Create stock_movements table

  1. New Tables
    - `stock_movements`
      - `id` (uuid, primary key)
      - `product_id` (uuid, foreign key to products)
      - `type` (text) - Hareket türü (in: giriş, out: çıkış)
      - `quantity` (integer) - Miktar
      - `reason` (text) - Hareket sebebi/açıklama
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `stock_movements` table
    - Add policy for authenticated users to manage stock movements

  3. Constraints
    - Product must exist
    - Type must be valid (in or out)
    - Quantity must be positive
*/

CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('in', 'out')),
  quantity integer NOT NULL CHECK (quantity > 0),
  reason text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- Add foreign key constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'stock_movements_product_id_fkey'
  ) THEN
    ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_product_id_fkey 
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE POLICY "Stock movements are manageable by authenticated users"
  ON stock_movements
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_type ON stock_movements(type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON stock_movements(created_at);