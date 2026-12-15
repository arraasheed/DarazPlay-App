<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_exclusives', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('game_id');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_exclusives');
    }
};
