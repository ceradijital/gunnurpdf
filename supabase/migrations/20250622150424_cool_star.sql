/*
  # Kasa sistemi düzeltmesi

  1. Mevcut kasaları temizle ve doğru kasaları oluştur
  2. Moyepar Satış kasasını varsayılan olarak ayarla
  3. Günnur Ana Kasa'yı transfer hedefi olarak ayarla
*/

-- Mevcut kasaları temizle
DELETE FROM cashiers;

-- Doğru kasaları oluştur
INSERT INTO cashiers (name, description, is_active, balance) VALUES
  ('Moyepar Satış', 'Ana satış kasası - tüm sipariş işlemleri burada', true, 0),
  ('Günnur Ana Kasa', 'Merkez ana kasa - gün sonu transferleri', true, 0);

-- Tüm mevcut transactions'ları Moyepar Satış kasasına ata
UPDATE transactions 
SET cashier_id = (SELECT id FROM cashiers WHERE name = 'Moyepar Satış')
WHERE cashier_id IS NULL;