<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Jakarta');

class HttpError extends Exception {
    public function __construct(public int $status, string $message) { parent::__construct($message); }
}
function config(string $key): string {
    static $c;
    $c ??= require getenv('CEKDULU_CONFIG') ?: __DIR__ . '/../config.php';
    return $c[$key] ?? '';
}
function db(): PDO {
    static $db;
    if (!$db) {
        $db = new PDO(config('db_dsn'), config('db_user'), config('db_pass'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $db->exec("SET time_zone = '+07:00'");
    }
    return $db;
}
function q(string $sql, array $params = []): PDOStatement {
    $s = db()->prepare($sql);
    $s->execute($params);
    return $s;
}
function one(string $sql, array $params = []): ?array { return q($sql, $params)->fetch() ?: null; }
function all(string $sql, array $params = []): array { return q($sql, $params)->fetchAll(); }
