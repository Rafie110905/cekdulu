<?php
// Satu-satunya jalan mengubah status dan stok: keputusan penjual.
function decide(int $uid, int $proposalId, bool $approve, ?string $reply, ?int $chosenMutation): string {
    db()->beginTransaction();
    try {
        $a = one('SELECT * FROM proposed_actions WHERE id=? AND owner_id=? FOR UPDATE', [$proposalId, $uid])
            ?? throw new HttpError(404, 'Usulan tidak ditemukan');
        if ($a['decision'] !== 'menunggu') throw new HttpError(409, 'Usulan sudah diputuskan');
        $o = one('SELECT * FROM orders WHERE id=? AND owner_id=? FOR UPDATE', [$a['order_id'], $uid])
            ?? throw new HttpError(404, 'Pesanan tidak ditemukan');
        if ($o['status'] === 'lunas') throw new HttpError(409, 'Pesanan sudah lunas');

        if ($approve) {
            $action = $a['action'];
            if ($action === 'tandai_lunas' || ($action === 'cek_manual' && $chosenMutation)) {
                $m = one('SELECT * FROM bank_mutations WHERE id=? AND owner_id=? FOR UPDATE',
                    [$chosenMutation ?: $a['mutation_id'], $uid]) ?? throw new HttpError(422, 'Mutasi tidak ditemukan');
                if ($m['amount'] < $o['total']) throw new HttpError(422, 'Nominal mutasi kurang dari total pesanan');
                if (one('SELECT id FROM orders WHERE mutation_id=?', [$m['id']]))
                    throw new HttpError(409, 'Mutasi sudah dipakai pesanan lain');
                $stock = q('UPDATE products SET stock=stock-? WHERE id=? AND owner_id=? AND stock>=?',
                    [$o['qty'], $o['product_id'], $uid, $o['qty']]);
                if (!$stock->rowCount()) throw new HttpError(409, 'Stok tidak cukup');
                q("UPDATE orders SET status='lunas', ready_to_ship=1, mutation_id=? WHERE id=?", [$m['id'], $o['id']]);
            } elseif ($action === 'minta_kekurangan') {
                q("UPDATE orders SET status='kurang_bayar' WHERE id=?", [$o['id']]);
            } elseif ($action === 'tolak_bukti') {
                q("UPDATE orders SET status='bukti_ditolak' WHERE id=?", [$o['id']]);
            } else {
                throw new HttpError(422, 'Pilih mutasi dulu, atau tolak usulan ini');
            }
        }
        $decision = $approve ? 'disetujui' : 'ditolak';
        q('UPDATE proposed_actions SET decision=?, draft_reply=?, decided_at=NOW() WHERE id=?',
            [$decision, $reply ?? $a['draft_reply'], $a['id']]);
        q('INSERT INTO agent_logs (owner_id,tool,input,output) VALUES (?,?,?,?)', [$uid, 'keputusan_penjual',
            json_encode(['usulan' => $proposalId, 'setuju' => $approve, 'mutasi' => $chosenMutation]),
            json_encode(['aksi' => $a['action'], 'pesanan' => $o['id']])]);
        db()->commit();
        return $decision;
    } catch (Throwable $e) { db()->rollBack(); throw $e; }
}
