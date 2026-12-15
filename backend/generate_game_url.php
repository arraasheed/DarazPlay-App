<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$response = $kernel->handle(
    $request = Illuminate\Http\Request::capture()
);

// We need a user to generate a token for
$user = \App\Models\User::find(1);
if (!$user) {
    echo "No user found with ID 1.\n";
    exit;
}

$token = \App\Helpers\Core::MakeToken([
    'id' => $user->id,
    'game' => 'Fortune_Gems_2'
]);

$gameUrl = "http://viperpro.test/originals/Fortune_Gems_2/index.html?domain_platform=0008:1.0.0.721&token=" . $token;
echo $gameUrl . "\n";

