CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0)
);
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  email TEXT,
  referred_by INTEGER REFERENCES customers(id)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  ordered_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid','pending','cancelled')),
  amount INTEGER NOT NULL CHECK (amount >= 0)
);
CREATE TABLE order_items (
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, product_id)
);
INSERT INTO products VALUES
(1,'Наушники','Аудио',4900,12),
(2,'Клавиатура','Периферия',3500,8),
(3,'Мышь','Периферия',1800,24),
(4,'Монитор','Экраны',21900,5),
(5,'Колонка','Аудио',3200,0),
(6,'Кабель USB-C','Аксессуары',600,50),
(7,'Веб-камера','Видео',4100,7),
(8,'Микрофон','Аудио',5900,4),
(9,'Чехол','Аксессуары',1200,0),
(10,'Док-станция','Аксессуары',4900,9),
(11,'Проектор','Экраны',32500,3),
(12,'Коврик','Периферия',900,18);
INSERT INTO customers VALUES
(1,'Анна','Москва','2025-01-02','anna@example.com',NULL),
(2,'Лев','Казань','2025-01-03','lev@example.com',1),
(3,'Лия','Омск','2025-01-08',NULL,1),
(4,'Марк','Москва','2025-01-18','mark@example.com',NULL),
(5,'Ирина','Казань','2025-02-01',NULL,2),
(6,'Артём','Пермь','2025-02-07','art@example.com',2),
(7,'Ева','Омск','2025-02-10','eva@example.com',NULL),
(8,'Антон','Москва','2025-02-12',NULL,5),
(9,'Нина','Пермь','2025-03-04','nina@example.com',NULL),
(10,'София','Самара','2025-03-10','sofia@example.com',6),
(11,'Тимур','Казань','2025-04-04',NULL,3),
(12,'Алина','Омск','2025-04-10','alina@example.com',5);
INSERT INTO orders VALUES
(101,1,'2025-01-03','paid',0),
(102,2,'2025-01-05','paid',0),
(103,1,'2025-01-08','cancelled',0),
(104,3,'2025-01-10','paid',0),
(105,2,'2025-01-18','paid',0),
(106,4,'2025-01-28','paid',0),
(107,1,'2025-02-01','paid',0),
(108,3,'2025-02-03','paid',0),
(109,5,'2025-02-05','paid',0),
(110,6,'2025-02-08','paid',0),
(111,4,'2025-02-09','cancelled',0),
(112,1,'2025-02-10','paid',0),
(113,7,'2025-02-15','paid',0),
(114,8,'2025-02-19','pending',0),
(115,2,'2025-03-01','paid',0),
(116,9,'2025-03-04','paid',0),
(117,1,'2025-03-10','paid',0),
(118,5,'2025-03-10','paid',0),
(119,7,'2025-03-14','paid',0),
(120,6,'2025-03-17','cancelled',0),
(121,3,'2025-03-20','paid',0),
(122,7,'2025-03-28','paid',0),
(123,1,'2025-04-01','paid',0),
(124,4,'2025-04-02','paid',0),
(125,9,'2025-04-05','pending',0),
(126,2,'2025-04-08','paid',0),
(127,10,'2025-04-12','paid',0),
(128,5,'2025-04-16','paid',0),
(129,6,'2025-04-20','pending',0),
(130,1,'2025-04-20','paid',0);
INSERT INTO order_items VALUES
(101,1,1,4900),(101,6,2,600),(102,2,1,3500),(102,3,1,1800),
(103,11,1,32500),(104,3,1,1800),(105,1,1,4900),(106,4,1,21900),
(106,6,1,600),(107,8,1,5900),(108,5,1,3200),(109,7,1,4100),
(109,6,1,600),(110,10,1,4900),(111,3,2,1800),(112,2,1,3500),
(112,3,1,1800),(113,6,3,600),(114,7,1,4100),(115,6,1,600),
(116,1,1,4900),(116,8,1,5900),(117,4,1,21100),(118,10,1,4900),
(119,1,1,4900),(120,5,1,3200),(121,6,1,600),(121,2,1,3400),
(122,9,2,1200),(123,3,1,1800),(124,11,1,32500),(125,5,1,3200),
(126,6,3,600),(127,4,2,21900),(128,8,1,5900),(128,7,1,4000),
(129,9,1,1200),(130,10,1,4900),(130,6,2,600);
UPDATE orders SET amount=(SELECT SUM(quantity*unit_price) FROM order_items WHERE order_id=orders.id);
