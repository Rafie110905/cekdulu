<?php
// Enam alat agen. Tidak ada satu pun yang mengubah status pesanan atau stok.

function own_order(int $uid, int $id): array {
    return one('SELECT * FROM orders WHERE id=? AND owner_id=?', [$id, $uid]) ?? throw new HttpError(404, 'Pesanan tidak ditemukan');
}
function latest_proof(int $uid, int $orderId): ?array {
    return one('SELECT * FROM payment_proofs WHERE order_id=? AND owner_id=? ORDER BY id DESC LIMIT 1', [$orderId, $uid]);
}
function is_duplicate(int $uid, array $p): bool {
    return (bool) one('SELECT id FROM payment_proofs WHERE owner_id=? AND order_id<>? AND id<?
        AND (file_hash=? OR (reference_no IS NOT NULL AND reference_no<>\'\' AND reference_no=?)) LIMIT 1',
        [$uid, $p['order_id'], $p['id'], $p['file_hash'], $p['reference_no']]);
}
function evaluate(int $uid, int $orderId): array {
    $order = own_order($uid, $orderId);
    $p = latest_proof($uid, $orderId);
    if ($p) $p['duplicate'] = is_duplicate($uid, $p);
    $muts = all('SELECT m.*, EXISTS(SELECT 1 FROM orders o WHERE o.mutation_id=m.id) AS used
        FROM bank_mutations m WHERE m.owner_id=?', [$uid]);
    return [$order, match_payment((int) $order['total'], $p, $muts), $p];
}

function tool_ambil_pesanan(int $uid): array {
    // Belum lunas, tidak ada usulan menunggu, dan (belum diproses atau ada bukti baru)
    return all("SELECT o.id AS order_id, o.customer_name AS pelanggan, o.total FROM orders o
        WHERE o.owner_id=? AND o.status<>'lunas'
        AND NOT EXISTS (SELECT 1 FROM proposed_actions a WHERE a.order_id=o.id AND a.decision='menunggu')
        AND (o.status='belum_diproses' OR
             (SELECT COALESCE(MAX(id),0) FROM payment_proofs p WHERE p.order_id=o.id) >
             (SELECT COALESCE(MAX(proof_id),0) FROM proposed_actions a WHERE a.order_id=o.id))
        ORDER BY o.id LIMIT 20", [$uid]);
}
function tool_baca_bukti(int $uid, int $orderId): array {
    own_order($uid, $orderId);
    $p = latest_proof($uid, $orderId);
    if (!$p) return ['ada_bukti' => false];
    if (!$p['is_read']) {
        $path = __DIR__ . '/../storage/bukti/' . $p['file_name'];
        $x = extract_proof((string) file_get_contents($path), mime_content_type($path));
        q('UPDATE payment_proofs SET amount=?, paid_at=?, sender_name=?, reference_no=?, uncertain=?, is_read=1 WHERE id=?',
            [...array_values($x), $p['id']]);
        return ['ada_bukti' => true] + $x;
    }
    return ['ada_bukti' => true] + array_intersect_key($p, array_flip(['amount', 'paid_at', 'sender_name', 'reference_no', 'uncertain']));
}
function tool_cek_duplikat(int $uid, int $orderId): array {
    own_order($uid, $orderId);
    $p = latest_proof($uid, $orderId);
    return ['duplikat' => $p ? is_duplicate($uid, $p) : false];
}
function tool_cari_mutasi(int $uid, int $orderId): array { return evaluate($uid, $orderId)[1]; }
function tool_buat_draf_balasan(int $uid, int $orderId): array {
    [$o, $r] = evaluate($uid, $orderId);
    return ['draf' => draft_reply($o['customer_name'], (int) $o['total'], $r)];
}
function tool_usulkan_aksi(int $uid, int $orderId): array {
    // Dihitung ulang di server: model tidak bisa menentukan status.
    db()->beginTransaction();
    try {
        one('SELECT id FROM orders WHERE id=? AND owner_id=? FOR UPDATE', [$orderId, $uid]);
        if (one("SELECT id FROM proposed_actions WHERE order_id=? AND owner_id=? AND decision='menunggu'", [$orderId, $uid]))
            throw new HttpError(409, 'Sudah ada usulan menunggu');
        [$o, $r, $p] = evaluate($uid, $orderId);
        if ($o['status'] === 'lunas') throw new HttpError(409, 'Pesanan sudah lunas');
        q('INSERT INTO proposed_actions (owner_id,order_id,proof_id,match_status,action,reason,mutation_id,draft_reply)
            VALUES (?,?,?,?,?,?,?,?)', [$uid, $orderId, $p['id'] ?? 0, $r['status'], $r['action'], $r['reason'],
            $r['mutationId'], draft_reply($o['customer_name'], (int) $o['total'], $r)]);
        db()->commit();
    } catch (Throwable $e) { db()->rollBack(); throw $e; }
    return ['status' => $r['status'], 'aksi' => $r['action'], 'alasan' => $r['reason']];
}
