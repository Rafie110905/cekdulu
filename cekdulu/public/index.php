<?php
declare(strict_types=1);
$html = __DIR__ . '/index.html';
if (is_file($html)) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($html);
    exit;
}
echo 'Backend CekDulu aktif.';
