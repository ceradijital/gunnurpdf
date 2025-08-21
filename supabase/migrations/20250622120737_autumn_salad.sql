/*
  # Add sample data for testing

  1. Sample Products
    - A few motorcycle brands and models for testing

  2. Sample Customer
    - Test customer data

  3. Note
    - This is optional sample data for development/testing purposes
    - Remove or modify as needed for production
*/

-- Insert sample products
INSERT INTO products (name, model, price, stock_quantity, variants) VALUES
  ('Honda', 'CBR600RR', 185000.00, 5, 'Renk: Kırmızı, Siyah, Mavi'),
  ('Yamaha', 'YZF-R1', 275000.00, 3, 'Renk: Mavi, Siyah; Motor: 1000cc'),
  ('Kawasaki', 'ZX-10R', 245000.00, 4, 'Renk: Yeşil, Siyah'),
  ('Suzuki', 'GSX-R750', 195000.00, 2, 'Renk: Mavi, Beyaz'),
  ('Honda', 'CBR1000RR', 235000.00, 6, 'Renk: Kırmızı, Siyah, Beyaz'),
  ('Yamaha', 'MT-07', 135000.00, 8, 'Renk: Mavi, Gri, Kırmızı'),
  ('Kawasaki', 'Ninja 650', 125000.00, 7, 'Renk: Yeşil, Siyah'),
  ('BMW', 'S1000RR', 385000.00, 2, 'Renk: Beyaz, Mavi, Siyah')
ON CONFLICT DO NOTHING;

-- Insert sample customer
INSERT INTO customers (first_name, last_name, phone, email, address, tc_identity, tc_serial) VALUES
  ('Ahmet', 'Yılmaz', '05551234567', 'ahmet.yilmaz@email.com', 'Atatürk Cad. No:15 Kadıköy/İstanbul', '12345678901', 'A12 345678'),
  ('Fatma', 'Demir', '05559876543', 'fatma.demir@email.com', 'İnönü Mah. Cumhuriyet Sok. No:8 Ankara', '98765432101', 'B98 765432'),
  ('Mehmet', 'Kaya', '05557654321', NULL, 'Barbaros Bulvarı No:23 İzmir', NULL, NULL)
ON CONFLICT DO NOTHING;