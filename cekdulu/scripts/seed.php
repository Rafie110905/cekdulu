<?php // Data sintetis untuk akun demo: php scripts/seed.php
require __DIR__ . '/../src/bootstrap.php';
if (strlen(config('demo_password')) < 8) exit("Isi demo_password (minimal 8 karakter) di config.php\n");
if (one('SELECT id FROM users WHERE email=?', [config('demo_email')])) exit("Akun demo sudah ada.\n");
q('INSERT INTO users (email,password_hash) VALUES (?,?)', [config('demo_email'), password_hash(config('demo_password'), PASSWORD_DEFAULT)]);
$uid = (int) db()->lastInsertId();

$products = [
    ['Keripik Pisang 250g', 25000, 50],
    ['Sambal Bawang 150g', 35000, 12],
    ['Kue Kering Nastar', 40000, 15],
    ['Kopi Bubuk Robusta', 65000, 4],
];
$pids = [];
foreach ($products as [$name, $price, $stock]) {
    q('INSERT INTO products (owner_id,name,price,stock) VALUES (?,?,?,?)', [$uid, $name, $price, $stock]);
    $pids[] = (int) db()->lastInsertId();
}

$orders = [
    ['Sari Wulandari', $pids[0], 2, 50101],
    ['Budi Santoso', $pids[1], 1, 35102],
    ['Dewi Lestari', $pids[2], 3, 120103],
    ['Rian Pratama', $pids[3], 1, 65104],
];
foreach ($orders as [$cust, $pid, $qty, $total]) {
    q('INSERT INTO orders (owner_id,customer_name,product_id,qty,total) VALUES (?,?,?,?,?)',
        [$uid, $cust, $pid, $qty, $total]);
}

$now = date('Y-m-d H:i:s');
$muts = [
    [$now, 50101, 'SARI WULANDARI', 'DMY101'],
    [$now, 30000, 'BUDI SANTOSO', 'DMY102'],
    [$now, 120103, 'DEWI LESTARI', 'DMY103'],
];
foreach ($muts as [$paidAt, $amt, $sender, $ref]) {
    q('INSERT INTO bank_mutations (owner_id,paid_at,amount,sender_name,reference_no) VALUES (?,?,?,?,?)',
        [$uid, $paidAt, $amt, $sender, $ref]);
}
echo "Data demo dibuat (" . config('demo_email') . ").\n";
