const P={"Keripik tempe":[25000,20],"Sambal bawang":[35000,12],"Kue kering":[40000,15],"Kopi bubuk":[65000,8]};
const O=[],M=[],L=[],used=new Set(["TRX087"]);let tab="Dasbor",busy=false,n=101,flt="Semua";
const $=id=>document.getElementById(id),rp=v=>"Rp"+v.toLocaleString("id-ID"),esc=s=>String(s).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
const jam=()=>new Date().toLocaleTimeString("id-ID"),log=t=>L.unshift([jam(),t]);
const add=(nama,barang,qty,tf,ref,img)=>O.push({id:"#"+n++,nama,barang,qty,total:P[barang][0]*qty,tf,ref,img});
add("Sari","Keripik tempe",2,50000,"TRX101");add("Budi","Sambal bawang",1,35000,"TRX102");add("Dewi","Kue kering",3,120000,"TRX087");add("Rian","Kopi bubuk",1,65000,"TRX104");
M.push(["TRX101","Sari",50000],["TRX102","Budi",30000],["TRX087","Dewi",120000]);
const A={lunas:"Tandai lunas, kurangi stok, masukkan daftar kirim",tahan:"Tahan pesanan",cek:"Cek manual"};
function verify(o){
const m=M.find(x=>x[0]===o.ref),twin=O.some(x=>x!==o&&x.ref===o.ref&&O.indexOf(x)<O.indexOf(o));
let r;
if(used.has(o.ref)||twin)r=["Bukti ganda","bad","Nomor referensi "+o.ref+" sudah pernah dipakai.","tahan"];
else if(!m)r=["Dana tidak ditemukan","bad","Tidak ada mutasi dengan referensi "+o.ref+".","tahan"];
else if(m[1].toLowerCase()!==o.nama.toLowerCase()||m[2]!==o.tf)r=["Perlu cek manual","warn","Nama atau nominal di bukti berbeda dengan mutasi.","cek"];
else if(m[2]<o.total)r=["Nominal kurang","warn","Dana masuk "+rp(m[2])+", kurang "+rp(o.total-m[2])+".","tahan"];
else if(m[2]>o.total)r=["Nominal lebih","warn","Lebih "+rp(m[2]-o.total)+". Kembalikan selisihnya.","lunas"];
else r=["Cocok","ok","Mutasi "+rp(m[2])+" sesuai tagihan dan nama pengirim.","lunas"];
const say={lunas:"pembayaran sudah kami terima. Pesanan segera diproses.",tahan:"pembayaran belum bisa kami konfirmasi. "+r[2],cek:"mohon tunggu, pembayaran sedang kami cek."};
o.r=r;o.pilih=r[3];o.msg="Halo Kak "+o.nama+", "+say[r[3]]}
const views={
Dasbor(){const c=f=>O.filter(f).length,hold=O.filter(o=>o.r&&o.dec!=="lunas").reduce((a,o)=>a+o.total,0);
return '<div class="g">'+[["Total pesanan",O.length],["Belum diperiksa",c(o=>!o.r)],["Menunggu keputusan",c(o=>o.r&&!o.dec)],["Lunas",c(o=>o.dec==="lunas")],["Nilai belum lunas",rp(hold)]].map(x=>`<div class="card"><p class="mut">${x[0]}</p><p class="big">${x[1]}</p></div>`).join("")+'</div><section class="card"><b>Stok</b>'+Object.entries(P).map(([k,v])=>`<p>${k}: ${v[1]}</p>`).join("")+'</section><section class="card"><b>Daftar kirim</b>'+(O.filter(o=>o.dec==="lunas").map(o=>`<p>${o.id} ${esc(o.nama)} · ${o.qty}× ${o.barang}</p>`).join("")||'<p class="mut">Belum ada.</p>')+'</section>'},
Verifikasi(){return `<section class="card"><label for="cmd">Instruksi untuk agen</label><input id="cmd" value="Proses semua pesanan hari ini"><p><button class="p" id="run" ${busy?"disabled":""}>${busy?"Agen bekerja…":"Jalankan agen"}</button></p></section><p class="row" style="justify-content:flex-start">${["Semua","Belum diperiksa","Menunggu","Selesai"].map(k=>`<button data-flt="${k}" aria-pressed="${k===flt}" class="${k===flt?"p":""}">${k}</button>`).join("")}</p>`+O.map((o,i)=>{
if(flt!=="Semua"&&flt!==(o.dec?"Selesai":o.r?"Menunggu":"Belum diperiksa"))return "";
const head=`<article class="card"><div class="row"><strong>${o.id} · ${esc(o.nama)}</strong>${o.r?`<span class="tag ${o.r[1]}">${o.r[0]}</span>`:'<span class="mut">Belum diperiksa</span>'}</div><p>${o.qty}× ${o.barang} · tagihan ${rp(o.total)} · di bukti ${rp(o.tf)} · ${esc(o.ref)}</p>${o.img?`<img src="${o.img}" alt="Bukti transfer ${o.id}">`:`<div class="bukti"><b>Bukti transfer (contoh)</b><br>Pengirim: ${esc(o.nama)}<br>Nominal: ${rp(o.tf)}<br>Ref: ${esc(o.ref)}</div>`}`;
if(!o.r)return head+'</article>';
const can=o.r[3]==="lunas";
return head+`<p class="mut">${esc(o.r[2])}</p>`+(o.dec?`<p><b>Diputuskan:</b> ${o.dec==="ditolak"?"usulan ditolak":A[o.dec]}</p></article>`:`<label for="a${i}">Usulan aksi (bisa diubah)</label><select id="a${i}" data-f="pilih" data-i="${i}">${Object.keys(A).filter(k=>k!=="lunas"||can).map(k=>`<option value="${k}" ${k===o.pilih?"selected":""}>${A[k]}</option>`).join("")}</select><label for="m${i}">Draf balasan</label><textarea id="m${i}" rows="3" data-f="msg" data-i="${i}">${esc(o.msg)}</textarea><p class="row" style="justify-content:flex-start"><button class="p" data-ok="${i}">Setujui</button><button data-no="${i}">Tolak</button><button data-copy="${i}">Salin balasan</button></p></article>`)}).join("")},
Tambah(){return `<form class="card" id="form"><label>Nama pembeli<input name="nama" required></label><label>Barang<select name="barang">${Object.keys(P).map(k=>`<option value="${k}">${k} (${rp(P[k][0])})</option>`).join("")}</select></label><label>Jumlah<input name="qty" type="number" min="1" value="1" required></label><label>Bukti transfer (gambar)<input name="img" type="file" accept="image/*"></label><p class="mut">Pada prototipe, isi sendiri data yang nantinya dibaca AI dari gambar.</p><label>Nominal di bukti<input name="tf" type="number" min="1" required></label><label>Nomor referensi<input name="ref" required></label><p><button class="p">Simpan pesanan</button></p></form>`},
Mutasi(){return `<section class="card x"><table><tr><th>Referensi</th><th>Pengirim</th><th>Nominal</th></tr>${M.map(m=>`<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${rp(m[2])}</td></tr>`).join("")}</table></section><form class="card" id="mf"><b>Tambah mutasi simulasi</b><label>Referensi<input name="ref" required></label><label>Pengirim<input name="nama" required></label><label>Nominal<input name="tf" type="number" min="1" required></label><p><button class="p">Tambah</button></p></form>`},
Log(){return '<section class="card">'+(L.map(l=>`<p><span class="mut">${l[0]}</span> ${esc(l[1])}</p>`).join("")||'<p class="mut">Belum ada aktivitas. Jalankan agen dari tab Verifikasi.</p>')+'</section>'}};
function draw(){$("nav").innerHTML=Object.keys(views).map(k=>`<button data-t="${k}" ${k===tab?'aria-current="page"':""}>${k}</button>`).join("");$("view").innerHTML=views[tab]();$("ttl").textContent=tab;
try{localStorage.setItem("cekdulu",JSON.stringify({O,M,L,n,P,used:[...used]}))}catch(x){}}
const note=t=>$("note").textContent=t;
$("nav").onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;note("");draw()}};
$("view").oninput=e=>{const d=e.target.dataset;if(d.f)O[d.i][d.f]=e.target.value};
$("view").onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.flt){flt=d.flt;return draw()}
if(b.id==="run"){const todo=O.filter(o=>!o.dec);if(!todo.length)return note("Semua pesanan sudah diputuskan.");busy=true;draw();log("Instruksi: "+$("cmd").value);log("ambil_pesanan: "+todo.length+" pesanan");
setTimeout(()=>{todo.forEach(o=>{verify(o);log("cari_mutasi & cek_duplikat "+o.id+": "+o.r[0])});log("usulkan_aksi: menunggu persetujuan");busy=false;draw();note("Pemeriksaan selesai.")},900)}
else if(d.ok){const o=O[d.ok];if(o.pilih==="lunas"){if(used.has(o.ref))return note("Ditolak sistem: referensi sudah dipakai.");if(P[o.barang][1]<o.qty)return note("Stok "+o.barang+" tidak cukup.");P[o.barang][1]-=o.qty;used.add(o.ref)}o.dec=o.pilih;log("Penjual menyetujui "+o.id+": "+A[o.dec]);draw();note(o.id+" disetujui.")}
else if(d.no){const o=O[d.no];o.dec="ditolak";log("Penjual menolak usulan "+o.id);draw();note(o.id+": tidak ada data yang diubah.")}
else if(d.copy){const t=$("m"+d.copy);t.select();const f=()=>note("Teks dipilih, salin secara manual.");try{navigator.clipboard.writeText(t.value).then(()=>note("Balasan disalin."),f)}catch(x){f()}}};
$("view").onsubmit=e=>{e.preventDefault();const f=e.target.elements,v=k=>f[k].value.trim();
if(e.target.id==="mf"){M.push([v("ref").toUpperCase(),v("nama"),+v("tf")]);log("Mutasi simulasi ditambahkan: "+v("ref"));draw();return note("Mutasi ditambahkan.")}
const file=f.img.files[0],args=[v("nama"),v("barang"),+v("qty"),+v("tf"),v("ref").toUpperCase()];
const save=img=>{add(...args,img);log("Pesanan baru dari "+args[0]);tab="Verifikasi";draw();note("Pesanan disimpan.")};
if(!file)return save();const r=new FileReader();r.onload=()=>save(r.result);r.onerror=()=>save();r.readAsDataURL(file)};
try{const s=JSON.parse(localStorage.getItem("cekdulu"));if(s){O.splice(0,O.length,...s.O);M.splice(0,M.length,...s.M);L.push(...s.L);n=s.n;Object.assign(P,s.P);s.used.forEach(u=>used.add(u))}}catch(x){}
$("login").onsubmit=e=>{e.preventDefault();$("login").hidden=true;$("shell").hidden=false;draw()};
$("out").onclick=()=>{$("shell").hidden=true;$("login").hidden=false};
let yakin=false;
$("reset").onclick=()=>{if(!yakin){yakin=true;$("reset").textContent="Klik lagi untuk reset";setTimeout(()=>{yakin=false;$("reset").textContent="Reset data"},3000);return}
try{localStorage.removeItem("cekdulu")}catch(x){}location.reload()};
