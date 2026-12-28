<?php // Salin menjadi config.php, lalu isi.
return [
    'db_dsn'  => 'mysql:host=127.0.0.1;dbname=cekdulu;charset=utf8mb4',
    'db_user' => 'root',
    'db_pass' => '',
    'gemini_key'   => '',
    'gemini_model' => '', // model dari Google AI Studio (function calling + input gambar)
    'gemini_base'  => 'https://generativelanguage.googleapis.com/v1beta',
    'demo_email'    => 'demo@cekdulu.test',
    'demo_password' => '', // khusus demo
];
