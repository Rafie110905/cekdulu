<?php // php tests/matching_test.php
require __DIR__ . '/../src/matching.php';
$at = '2026-12-28 10:00:00';
$p = ['amount'=>50101,'paid_at'=>$at,'sender_name'=>'Ani S','reference_no'=>'R1','uncertain'=>0,'duplicate'=>false];
$m = ['id'=>1,'amount'=>50101,'paid_at'=>$at,'sender_name'=>'ANI SARI','reference_no'=>'R1','used'=>0];
$n = ['reference_no'=>null] + $p;
$cases = [
  ['cocok', $p, [$m], 50101], ['nominal_kurang', $p, [$m], 60000], ['nominal_lebih', $p, [$m], 40000],
  ['dana_tidak_ditemukan', $p, [], 50101], ['bukti_ganda', $p, [['used'=>1]+$m], 50101],
  ['bukti_ganda', ['duplicate'=>true]+$p, [$m], 50101], ['perlu_cek_manual', ['uncertain'=>1]+$p, [$m], 50101],
  ['perlu_cek_manual', null, [$m], 50101], ['perlu_cek_manual', ['amount'=>90000]+$p, [$m], 50101],
  ['cocok', $n, [$m], 50101], ['perlu_cek_manual', $n, [$m, ['id'=>2]+$m], 50101],
  ['perlu_cek_manual', ['sender_name'=>'Dodi']+$n, [$m], 50101], ['perlu_cek_manual', ['reference_no'=>'PALSU']+$p, [$m], 50101],
];
$fail = 0;
foreach ($cases as $i => [$want, $proof, $muts, $total]) {
    $got = match_payment($total, $proof, $muts)['status'];
    if ($got !== $want) { echo "Kasus $i: harap $want, dapat $got\n"; $fail++; }
}
echo count($cases) - $fail, '/', count($cases), " lolos\n";
exit($fail ? 1 : 0);
