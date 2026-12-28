<?php
// Kolom: paid_at,amount,sender_name,reference_no
function parse_mutations(string $text): array {
    $lines = preg_split('/\r?\n/', trim(preg_replace('/^\xEF\xBB\xBF/', '', $text)));
    if (trim(array_shift($lines)) !== 'paid_at,amount,sender_name,reference_no') throw new HttpError(400, 'Header CSV salah');
    $rows = [];
    foreach ($lines as $i => $line) {
        if (trim($line) === '') continue;
        $c = array_map('trim', explode(',', $line));
        $time = count($c) === 4 && preg_match('/(Z|[+-]\d\d:\d\d)$/', $c[0]) ? strtotime($c[0]) : false;
        if (!$time || !ctype_digit($c[1]) || (int) $c[1] <= 0 || $c[2] === '')
            throw new HttpError(400, 'Baris ' . ($i + 2) . ' tidak valid (waktu harus menyertakan zona, mis. +07:00)');
        $rows[] = [date('Y-m-d H:i:s', $time), (int) $c[1], $c[2], $c[3] ?: null];
    }
    return $rows;
}
