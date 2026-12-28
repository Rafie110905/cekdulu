-- CekDulu: buat database "cekdulu", lalu impor berkas ini.
SET NAMES utf8mb4;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  name VARCHAR(190) NOT NULL,
  price BIGINT NOT NULL,
  stock INT NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE bank_mutations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  paid_at DATETIME NOT NULL,
  amount BIGINT NOT NULL,
  sender_name VARCHAR(190) NOT NULL,
  reference_no VARCHAR(100) NULL,
  UNIQUE (owner_id, reference_no),
  FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  customer_name VARCHAR(190) NOT NULL,
  product_id INT NOT NULL,
  qty INT NOT NULL,
  total BIGINT NOT NULL,
  status ENUM('belum_diproses','lunas','kurang_bayar','bukti_ditolak') NOT NULL DEFAULT 'belum_diproses',
  ready_to_ship TINYINT(1) NOT NULL DEFAULT 0,
  mutation_id INT NULL UNIQUE,  -- satu mutasi hanya melunasi satu pesanan
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (mutation_id) REFERENCES bank_mutations(id)
) ENGINE=InnoDB;

CREATE TABLE payment_proofs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  order_id INT NOT NULL,
  file_name VARCHAR(100) NOT NULL,
  file_hash CHAR(64) NOT NULL,
  amount BIGINT NULL,
  paid_at DATETIME NULL,
  sender_name VARCHAR(190) NULL,
  reference_no VARCHAR(100) NULL,
  uncertain TINYINT(1) NOT NULL DEFAULT 1,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB;

CREATE TABLE proposed_actions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  order_id INT NOT NULL,
  proof_id INT NOT NULL DEFAULT 0,
  match_status VARCHAR(30) NOT NULL,
  action VARCHAR(30) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  draft_reply TEXT NOT NULL,
  mutation_id INT NULL,
  decision ENUM('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  decided_at DATETIME NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB;

CREATE TABLE agent_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  tool VARCHAR(50) NOT NULL,
  input TEXT,
  output TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
