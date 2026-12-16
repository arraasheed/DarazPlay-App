<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bt_contents', function (Blueprint $table) {
            $table->id();
            $table->string('key', 80);
            $table->string('locale', 5)->default('en');
            $table->integer('currency_type_id')->default(8);
            $table->json('data');
            $table->timestamps();
            $table->unique(['key', 'locale', 'currency_type_id']);
        });

        Schema::create('bt_messages', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('message_id')->unique();
            $table->integer('message_type')->default(0);
            $table->integer('status')->default(1);
            $table->integer('page_type')->default(-1);
            $table->integer('display_order')->default(0);
            $table->integer('content_type')->default(0);
            $table->bigInteger('start_timestamp')->nullable();
            $table->bigInteger('end_timestamp')->nullable();
            $table->text('title_en')->nullable();
            $table->text('title_bn')->nullable();
            $table->json('data_en')->nullable();
            $table->json('data_bn')->nullable();
            $table->timestamps();
            $table->index(['message_type', 'status']);
        });

        Schema::create('bt_promotions', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('message_id')->unique();
            $table->integer('message_type')->default(0);
            $table->integer('display_order')->default(0);
            $table->text('title_en')->nullable();
            $table->text('title_bn')->nullable();
            $table->json('data_en')->nullable();
            $table->json('data_bn')->nullable();
            $table->timestamps();
        });

        Schema::create('bt_vendors', function (Blueprint $table) {
            $table->id();
            $table->integer('game_type_id');
            $table->integer('vendor_id')->nullable();
            $table->string('vendor_code', 80);
            $table->string('vendor_name', 120)->nullable();
            $table->boolean('has_trial_play')->default(false);
            $table->integer('vendor_status')->default(1);
            $table->integer('display_order')->default(0);
            $table->timestamps();
            $table->unique(['game_type_id', 'vendor_code']);
        });

        Schema::create('bt_categories', function (Blueprint $table) {
            $table->id();
            $table->integer('category_id');
            $table->integer('game_type_id');
            $table->integer('group_id')->nullable();
            $table->boolean('group_is_default')->default(false);
            $table->boolean('group_is_checkbox')->default(false);
            $table->string('group_name_en')->nullable();
            $table->string('group_name_bn')->nullable();
            $table->string('group_display_en')->nullable();
            $table->string('group_display_bn')->nullable();
            $table->string('name', 120)->nullable();
            $table->string('display_name_en')->nullable();
            $table->string('display_name_bn')->nullable();
            $table->integer('display_order')->default(0);
            $table->string('vendor', 120)->nullable();
            $table->timestamps();
            $table->unique(['category_id', 'game_type_id']);
        });

        Schema::create('bt_games', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('game_id');
            $table->integer('vendor_id')->nullable();
            $table->string('vendor_code', 80)->nullable();
            $table->string('vendor_name', 120)->nullable();
            $table->integer('trial_play_type')->default(0);
            $table->integer('game_type_id');
            $table->string('game_code', 120)->nullable();
            $table->string('game_name_en')->nullable();
            $table->string('game_name_bn')->nullable();
            $table->string('game_icon_path')->nullable();
            $table->boolean('has_free_spin')->default(false);
            $table->integer('display_order')->default(0);
            $table->timestamps();
            $table->unique(['game_id', 'game_type_id']);
            $table->index(['game_type_id', 'vendor_code']);
        });

        Schema::create('bt_game_category', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('bt_game_id');
            $table->integer('category_id');
            $table->integer('game_type_id');
            $table->timestamps();
            $table->unique(['bt_game_id', 'category_id']);
            $table->foreign('bt_game_id')->references('id')->on('bt_games')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bt_game_category');
        Schema::dropIfExists('bt_games');
        Schema::dropIfExists('bt_categories');
        Schema::dropIfExists('bt_vendors');
        Schema::dropIfExists('bt_promotions');
        Schema::dropIfExists('bt_messages');
        Schema::dropIfExists('bt_contents');
    }
};
