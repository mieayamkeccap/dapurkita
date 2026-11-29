START TRANSACTION;

INSERT INTO users (name, email, password, phone, role) VALUES
('Admin DapurKita', 'admin@gmail.com',
 '$2b$10$JSShsbqDpsaPB1BgQeCYIOXrdjLL3WEd6MewF7GsysTGOA.AYyqpi',
 '081234567890', 'admin'),
('Eros Wasis', 'eros@gmail.com',
 '$2b$10$E3pMmfXOURcrRld5GxRUMOXnn.ZJJ.NjEH9B5eu7sCCmk.aw9DB1q',
 '081234567891', 'customer');

INSERT INTO categories (name, description) VALUES
('Nasi', 'Menu berbahan dasar nasi'),
('Mie', 'Menu berbahan dasar mie'),
('Minuman', 'Minuman dingin dan hangat'),
('Snack', 'Makanan ringan dan camilan');

INSERT INTO products (category_id, name, description, price, image_url, is_available) VALUES
((SELECT id FROM categories WHERE name = 'Nasi'),
 'Ayam Balado', 'Ayam goreng dengan sambal balado khas DapurKita', 24000.00, NULL, 1),
((SELECT id FROM categories WHERE name = 'Nasi'),
 'Ayam Bakar', 'Ayam bakar dengan bumbu kecap manis pedas', 25000.00, NULL, 1),
((SELECT id FROM categories WHERE name = 'Nasi'),
 'Ayam Geprek', 'Ayam goreng geprek dengan sambal bawang', 24000.00, NULL, 1);

COMMIT;

SELECT
    (SELECT COUNT(*) FROM users) AS jumlah_users,
    (SELECT COUNT(*) FROM categories) AS jumlah_categories,
    (SELECT COUNT(*) FROM products) AS jumlah_products;
