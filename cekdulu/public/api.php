<?php
declare(strict_types=1);
foreach (['bootstrap', 'matching', 'gemini', 'tools', 'agent', 'decide', 'csv'] as $f) require __DIR__ . "/../src/$f.php";

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();

function body(): array { return json_decode(file_get_contents('php://input'), true) ?: []; }
function int_field(array $b, string $k, int $min): int {
    if (!is_int($b[$k] ?? null) || $b[$k] < $min) throw new HttpError(400, "Isian $k tidak valid");
    return $b[$k];
}
function text_field(array $b, string $k, int $max): string {
    $v = is_string($b[$k] ?? null) ? trim($b[$k]) : '';
    if ($v === '' || mb_strlen($v) > $max) throw new HttpError(400, "Isian $k kosong atau terlalu panjang");
    return $v;
}
function opt_text(array $b, string $k, int $max): ?string {
    if (!isset($b[$k]) || $b[$k] === null || $b[$k] === '') return null;
    if (!is_string($b[$k])) throw new HttpError(400, "Isian $k harus teks");
    $v = trim($b[$k]);
    if ($v === '') return null;
    if (mb_strlen($v) > $max) throw new HttpError(400, "Isian $k terlalu panjang");
    return $v;
}
function ai_configured(): bool {
    return (bool) (config('gemini_key') && config('gemini_model'));
}
function seed_demo_data(int $uid): void {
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
}

try {
    $route = $_GET['r'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];
    // Perlindungan CSRF: situs lain tidak bisa menambahkan header ini.
    if ($method === 'POST' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'cekdulu')
        throw new HttpError(403, 'Header X-Requested-With: cekdulu wajib');

    if ($route === 'login' && $method === 'POST') {
        $b = body();
        $u = one('SELECT * FROM users WHERE email=?', [text_field($b, 'email', 190)]);
        if (!$u || !password_verify((string) ($b['password'] ?? ''), $u['password_hash'])) {
            sleep(1);
            throw new HttpError(401, 'Email atau kata sandi salah');
        }
        session_regenerate_id(true);
        $_SESSION['uid'] = (int) $u['id'];
        $_SESSION['email'] = $u['email'];
        exit(json_encode([
            'email' => $u['email'],
            'ai_configured' => ai_configured(),
            'is_demo' => config('demo_email') !== '' && strcasecmp($u['email'], config('demo_email')) === 0,
        ]));
    }
    if ($route === 'register' && $method === 'POST') {
        $b = body();
        $email = strtolower(text_field($b, 'email', 190));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError(400, 'Format email tidak valid');
        $pw = (string) ($b['password'] ?? '');
        if (mb_strlen($pw) < 8 || mb_strlen($pw) > 128) throw new HttpError(400, 'Kata sandi harus 8–128 karakter');
        if (one('SELECT id FROM users WHERE email=?', [$email])) throw new HttpError(409, 'Email sudah terdaftar');
        q('INSERT INTO users (email,password_hash) VALUES (?,?)', [$email, password_hash($pw, PASSWORD_DEFAULT)]);
        $uid = (int) db()->lastInsertId();
        session_regenerate_id(true);
        $_SESSION['uid'] = $uid;
        $_SESSION['email'] = $email;
        exit(json_encode([
            'email' => $email,
            'ai_configured' => ai_configured(),
            'is_demo' => config('demo_email') !== '' && strcasecmp($email, config('demo_email')) === 0,
        ]));
    }
    if ($route === 'logout' && $method === 'POST') {
        $_SESSION = [];
        session_destroy();
        exit(json_encode(['ok' => true]));
    }

    $uid = $_SESSION['uid'] ?? throw new HttpError(401, 'Belum login');
    $userEmail = $_SESSION['email'] ?? (one('SELECT email FROM users WHERE id=?', [$uid])['email'] ?? '');
    $isDemo = config('demo_email') !== '' && strcasecmp($userEmail, config('demo_email')) === 0;
    session_write_close(); // agar permintaan lain tidak menunggu agen selesai

    if ($route === 'proof_file' && $method === 'GET') {
        $proofId = (int) ($_GET['id'] ?? 0);
        $p = one('SELECT file_name FROM payment_proofs WHERE id=? AND owner_id=?', [$proofId, $uid])
            ?? throw new HttpError(404, 'Bukti tidak ditemukan');
        $file = basename((string) $p['file_name']);
        if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $file))
            throw new HttpError(404, 'Bukti tidak memiliki berkas gambar');
        $path = __DIR__ . '/../storage/bukti/' . $file;
        if (!is_file($path)) throw new HttpError(404, 'Berkas gambar tidak tersedia');
        $mime = mime_content_type($path) ?: 'application/octet-stream';
        if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true))
            throw new HttpError(415, 'Format berkas tidak didukung');
        header('Content-Type: ' . $mime);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, max-age=3600');
        readfile($path);
        exit;
    }

    $out = match ("$method $route") {
        'GET me' => [
            'email' => $userEmail,
            'ai_configured' => ai_configured(),
            'is_demo' => $isDemo,
        ],
        'GET products' => all('SELECT * FROM products WHERE owner_id=? ORDER BY name', [$uid]),
        'POST products' => (function () use ($uid) {
            $b = body();
            q('INSERT INTO products (owner_id,name,price,stock) VALUES (?,?,?,?)',
                [$uid, text_field($b, 'name', 190), int_field($b, 'price', 1), int_field($b, 'stock', 0)]);
            return ['id' => (int) db()->lastInsertId()];
        })(),
        'POST product_update' => (function () use ($uid) {
            $id = (int) ($_GET['id'] ?? 0);
            one('SELECT id FROM products WHERE id=? AND owner_id=?', [$id, $uid])
                ?? throw new HttpError(404, 'Produk tidak ditemukan');
            $b = body();
            q('UPDATE products SET name=?, price=?, stock=? WHERE id=? AND owner_id=?',
                [text_field($b, 'name', 190), int_field($b, 'price', 1), int_field($b, 'stock', 0), $id, $uid]);
            return ['ok' => true];
        })(),
        'GET orders' => all('SELECT o.*, p.name AS product_name, p.price AS product_price,
            (SELECT COUNT(*) FROM payment_proofs x WHERE x.order_id=o.id) AS jumlah_bukti,
            lp.id AS proof_id, lp.file_name AS proof_file, lp.amount AS proof_amount, lp.paid_at AS proof_paid_at,
            lp.sender_name AS proof_sender, lp.reference_no AS proof_ref, lp.uncertain AS proof_uncertain, lp.is_read AS proof_is_read,
            m.paid_at AS mutation_paid_at, m.amount AS mutation_amount, m.sender_name AS mutation_sender, m.reference_no AS mutation_ref
            FROM orders o
            JOIN products p ON p.id=o.product_id
            LEFT JOIN payment_proofs lp ON lp.id=(SELECT MAX(id) FROM payment_proofs x WHERE x.order_id=o.id AND x.owner_id=o.owner_id)
            LEFT JOIN bank_mutations m ON m.id=o.mutation_id
            WHERE o.owner_id=? ORDER BY o.id DESC', [$uid]),
        'POST orders' => (function () use ($uid) {
            $b = body() + ['unique_code' => 0];
            $p = one('SELECT * FROM products WHERE id=? AND owner_id=?', [int_field($b, 'product_id', 1), $uid])
                ?? throw new HttpError(404, 'Produk tidak ditemukan');
            $qty = int_field($b, 'qty', 1);
            $code = int_field($b, 'unique_code', 0);
            if ($code > 999 || $qty > 10000) throw new HttpError(400, 'Jumlah atau kode unik terlalu besar');
            $total = (int) $p['price'] * $qty + $code; // total dihitung server
            q('INSERT INTO orders (owner_id,customer_name,product_id,qty,total) VALUES (?,?,?,?,?)',
                [$uid, text_field($b, 'customer_name', 190), $p['id'], $qty, $total]);
            return ['id' => (int) db()->lastInsertId(), 'total' => $total];
        })(),
        'POST proof' => (function () use ($uid) {
            $orderId = (int) ($_GET['order_id'] ?? 0);
            own_order($uid, $orderId);
            $f = $_FILES['file'] ?? null;
            if (!$f || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > 2_000_000) throw new HttpError(400, 'Unggah gambar maksimal 2 MB');
            $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][mime_content_type($f['tmp_name'])]
                ?? throw new HttpError(400, 'Hanya JPG, PNG, atau WEBP');
            $dir = __DIR__ . '/../storage/bukti';
            if (!is_dir($dir)) mkdir($dir, 0775, true);
            $name = bin2hex(random_bytes(16)) . ".$ext";
            if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) throw new RuntimeException('Gagal menyimpan');
            q('INSERT INTO payment_proofs (owner_id,order_id,file_name,file_hash) VALUES (?,?,?,?)',
                [$uid, $orderId, $name, hash_file('sha256', "$dir/$name")]);
            return ['id' => (int) db()->lastInsertId()];
        })(),
        'POST proof_manual' => (function () use ($uid) {
            $orderId = (int) ($_GET['order_id'] ?? 0);
            own_order($uid, $orderId);
            $b = body();
            $amount = int_field($b, 'amount', 1);
            $paidRaw = text_field($b, 'paid_at', 40);
            $time = strtotime($paidRaw);
            if (!$time) throw new HttpError(400, 'Format waktu transfer tidak valid');
            $paidAt = date('Y-m-d H:i:s', $time);
            $sender = opt_text($b, 'sender_name', 190);
            $ref = opt_text($b, 'reference_no', 100);
            $proofId = isset($b['proof_id']) && is_int($b['proof_id']) ? $b['proof_id'] : 0;

            if ($proofId > 0) {
                $existing = one('SELECT id FROM payment_proofs WHERE id=? AND order_id=? AND owner_id=?', [$proofId, $orderId, $uid])
                    ?? throw new HttpError(404, 'Bukti tidak ditemukan');
                q('UPDATE payment_proofs SET amount=?, paid_at=?, sender_name=?, reference_no=?, uncertain=0, is_read=1 WHERE id=?',
                    [$amount, $paidAt, $sender, $ref, $existing['id']]);
                return ['id' => (int) $existing['id'], 'mode' => 'updated'];
            }
            $fakeHash = hash('sha256', "manual:$uid:$orderId:" . microtime(true) . ':' . bin2hex(random_bytes(8)));
            q('INSERT INTO payment_proofs (owner_id,order_id,file_name,file_hash,amount,paid_at,sender_name,reference_no,uncertain,is_read) VALUES (?,?,?,?,?,?,?,?,0,1)',
                [$uid, $orderId, 'manual', $fakeHash, $amount, $paidAt, $sender, $ref]);
            return ['id' => (int) db()->lastInsertId(), 'mode' => 'created'];
        })(),
        'GET mutations' => all('SELECT m.*,
            EXISTS(SELECT 1 FROM orders o WHERE o.mutation_id=m.id) AS used,
            (SELECT o.id FROM orders o WHERE o.mutation_id=m.id LIMIT 1) AS used_order_id,
            (SELECT o.customer_name FROM orders o WHERE o.mutation_id=m.id LIMIT 1) AS used_customer
            FROM bank_mutations m WHERE m.owner_id=? ORDER BY m.paid_at DESC, m.id DESC', [$uid]),
        'POST mutations' => (function () use ($uid) {
            $rows = parse_mutations(file_get_contents('php://input'));
            if (!$rows) throw new HttpError(400, 'Tidak ada baris data mutasi pada CSV');
            db()->beginTransaction();
            try {
                foreach ($rows as $r) q('INSERT INTO bank_mutations (owner_id,paid_at,amount,sender_name,reference_no) VALUES (?,?,?,?,?)', [$uid, ...$r]);
                db()->commit();
            } catch (PDOException $e) {
                db()->rollBack();
                throw new HttpError(409, 'Impor dibatalkan: ada nomor referensi ganda atau data terlalu panjang');
            }
            return ['ditambahkan' => count($rows)];
        })(),
        'POST agent' => (function () use ($uid) {
            $b = body();
            $instruction = text_field($b, 'instruction', 500);
            $mode = ($b['mode'] ?? 'gemini') === 'rules' ? 'rules' : 'gemini';
            return $mode === 'rules' ? run_agent_rules($uid, $instruction) : run_agent($uid, $instruction);
        })(),
        'GET proposals' => all('SELECT a.*, o.customer_name, o.total, o.qty, o.status AS order_status, o.ready_to_ship,
            o.mutation_id AS order_mutation_id, p.name AS product_name,
            lp.id AS proof_id, lp.file_name AS proof_file, lp.amount AS proof_amount, lp.paid_at AS proof_paid_at,
            lp.sender_name AS proof_sender, lp.reference_no AS proof_ref, lp.uncertain AS proof_uncertain, lp.is_read AS proof_is_read,
            m.paid_at AS mutation_paid_at, m.amount AS mutation_amount, m.sender_name AS mutation_sender, m.reference_no AS mutation_ref
            FROM proposed_actions a
            JOIN orders o ON o.id=a.order_id
            JOIN products p ON p.id=o.product_id
            LEFT JOIN payment_proofs lp ON lp.id=NULLIF(a.proof_id, 0)
            LEFT JOIN bank_mutations m ON m.id=COALESCE(o.mutation_id, a.mutation_id)
            WHERE a.owner_id=? ORDER BY a.id DESC', [$uid]),
        'POST decide' => (function () use ($uid) {
            $b = body();
            if (!is_bool($b['approve'] ?? null)) throw new HttpError(400, 'approve harus true/false');
            $reply = opt_text($b, 'reply', 1000);
            $mut = isset($b['mutation_id']) ? int_field($b, 'mutation_id', 1) : null;
            return ['hasil' => decide($uid, (int) ($_GET['id'] ?? 0), $b['approve'], $reply, $mut)];
        })(),
        'GET logs' => all('SELECT * FROM agent_logs WHERE owner_id=? ORDER BY id DESC LIMIT 200', [$uid]),
        'POST reset_demo' => (function () use ($uid, $isDemo) {
            if (!$isDemo) throw new HttpError(403, 'Reset data hanya tersedia untuk akun demo');
            $files = all('SELECT file_name FROM payment_proofs WHERE owner_id=?', [$uid]);
            db()->beginTransaction();
            try {
                q('DELETE FROM proposed_actions WHERE owner_id=?', [$uid]);
                q('DELETE FROM payment_proofs WHERE owner_id=?', [$uid]);
                q('DELETE FROM agent_logs WHERE owner_id=?', [$uid]);
                q('DELETE FROM orders WHERE owner_id=?', [$uid]);
                q('DELETE FROM bank_mutations WHERE owner_id=?', [$uid]);
                q('DELETE FROM products WHERE owner_id=?', [$uid]);
                seed_demo_data($uid);
                db()->commit();
            } catch (Throwable $e) {
                db()->rollBack();
                throw $e;
            }
            $dir = __DIR__ . '/../storage/bukti';
            foreach ($files as $row) {
                $f = basename((string) $row['file_name']);
                if (preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $f) && is_file("$dir/$f")) {
                    @unlink("$dir/$f");
                }
            }
            return ['ok' => true];
        })(),
        default => throw new HttpError(404, 'Rute tidak ditemukan'),
    };
    echo json_encode($out, JSON_UNESCAPED_UNICODE);
} catch (HttpError $e) {
    http_response_code($e->status);
    echo json_encode(['error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log((string) $e);
    http_response_code(500);
    echo json_encode(['error' => 'Terjadi kesalahan server'], JSON_UNESCAPED_UNICODE);
}
