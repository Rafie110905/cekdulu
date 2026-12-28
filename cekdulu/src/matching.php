<?php
// Aturan pencocokan: status ditentukan kode, bukan pendapat model.

function rupiah(int $n): string { return 'Rp' . number_format($n, 0, ',', '.'); }
function norm(?string $s): string { return preg_replace('/[^A-Z0-9]/', '', strtoupper($s ?? '')); }
function same_name(string $a, string $b): bool {
    $words = fn($s) => array_filter(preg_split('/[^A-Z]+/', strtoupper($s)), fn($w) => strlen($w) > 2);
    return (bool) array_intersect($words($a), $words($b));
}
function result(string $status, string $action, string $reason, ?int $mutationId = null): array {
    return compact('status', 'action', 'reason', 'mutationId');
}

function match_payment(int $total, ?array $proof, array $mutations): array {
    $manual = fn($why) => result('perlu_cek_manual', 'cek_manual', $why);
    $dup = fn($why) => result('bukti_ganda', 'tolak_bukti', $why);

    if (!$proof) return $manual('Belum ada bukti transfer.');
    if ($proof['duplicate']) return $dup('Berkas atau nomor referensi sudah dipakai pesanan lain.');
    if ($proof['uncertain'] || !$proof['amount'] || !$proof['paid_at']) return $manual('Bukti tidak terbaca dengan yakin.');

    $ref = norm($proof['reference_no']);
    $found = $ref === '' ? [] : array_filter($mutations, fn($m) => norm($m['reference_no']) === $ref);
    $byRef = (bool) $found;
    if (!$byRef) {
        $t = strtotime($proof['paid_at']);
        $found = array_filter($mutations, fn($m) => (int) $m['amount'] === (int) $proof['amount']
            && abs(strtotime($m['paid_at']) - $t) <= 86400);
    }
    if (!$found) return result('dana_tidak_ditemukan', 'tolak_bukti', 'Tidak ada mutasi yang sesuai dengan bukti.');
    $free = array_values(array_filter($found, fn($m) => !$m['used']));
    if (!$free) return $dup('Mutasi yang sesuai sudah melunasi pesanan lain.');
    if (count($free) > 1) return $manual('Ada beberapa mutasi yang sama-sama cocok.');

    $m = $free[0];
    $paid = (int) $m['amount'];
    $id = (int) $m['id'];
    if ($paid !== (int) $proof['amount'])
        return $manual('Nominal di bukti (' . rupiah((int) $proof['amount']) . ') berbeda dengan mutasi (' . rupiah($paid) . ').');
    if (!$byRef) {
        if ($ref !== '' && $m['reference_no']) return $manual('Nomor referensi bukti berbeda dengan mutasi.');
        if (!same_name($proof['sender_name'] ?? '', $m['sender_name'])) return $manual('Nama pengirim tidak sama dengan mutasi.');
    }
    if ($paid < $total) return result('nominal_kurang', 'minta_kekurangan', 'Kurang ' . rupiah($total - $paid) . '.', $id);
    if ($paid > $total) return result('nominal_lebih', 'tandai_lunas', 'Lebih ' . rupiah($paid - $total) . '. Kembalikan selisihnya.', $id);
    return result('cocok', 'tandai_lunas', 'Dana masuk dan nominal sesuai.', $id);
}

function draft_reply(string $name, int $total, array $r): string {
    $hi = "Halo Kak $name, ";
    return $hi . match ($r['status']) {
        'cocok' => 'pembayaran ' . rupiah($total) . ' sudah kami terima. Pesanan segera diproses. Terima kasih!',
        'nominal_kurang' => 'pembayarannya sudah masuk, tetapi masih ' . lcfirst($r['reason']) . ' Mohon dilengkapi ya.',
        'nominal_lebih' => 'pembayaran sudah kami terima dan ada kelebihan transfer. Selisihnya akan kami kembalikan.',
        'perlu_cek_manual' => 'pembayarannya sedang kami cek dulu ya. Mohon ditunggu.',
        default => 'dana belum dapat kami verifikasi. Boleh kirim ulang bukti transfer yang sesuai?',
    };
}
