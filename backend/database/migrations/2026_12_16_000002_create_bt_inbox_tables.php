<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bt_inbox_messages', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('inbox_id')->unique();
            $table->integer('inbox_type_id')->default(0);
            $table->text('title')->nullable();
            $table->text('message')->nullable();
            $table->bigInteger('content_id')->nullable();
            $table->integer('template_seq')->default(0);
            $table->bigInteger('create_timestamp')->nullable();
            $table->bigInteger('update_timestamp')->nullable();
            $table->timestamps();
        });

        Schema::create('bt_inbox_reads', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->bigInteger('inbox_id');
            $table->boolean('is_read')->default(false);
            $table->boolean('is_deleted')->default(false);
            $table->timestamps();
            $table->unique(['user_id', 'inbox_id']);
            $table->index(['user_id', 'is_deleted']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bt_inbox_reads');
        Schema::dropIfExists('bt_inbox_messages');
    }
};
