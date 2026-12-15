<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            if (!Schema::hasColumn('settings', 'sharkpay_is_enable')) {
                $table->boolean('sharkpay_is_enable')->default(true);
            }
            if (!Schema::hasColumn('settings', 'digitopay_is_enable')) {
                $table->boolean('digitopay_is_enable')->default(false);
            }
            if (!Schema::hasColumn('settings', 'mercadopago_is_enable')) {
                $table->boolean('mercadopago_is_enable')->default(false);
            }
            if (!Schema::hasColumn('settings', 'turn_on_football')) {
                $table->boolean('turn_on_football')->default(true);
            }
            if (!Schema::hasColumn('settings', 'revshare_reverse')) {
                $table->boolean('revshare_reverse')->default(true);
            }
            if (!Schema::hasColumn('settings', 'maintenance_mode')) {
                $table->boolean('maintenance_mode')->default(false);
            }
            if (!Schema::hasColumn('settings', 'withdrawal_limit')) {
                $table->bigInteger('withdrawal_limit')->nullable();
            }
            if (!Schema::hasColumn('settings', 'withdrawal_period')) {
                $table->string('withdrawal_period', 30)->nullable();
            }
            if (!Schema::hasColumn('settings', 'cpa_baseline')) {
                $table->decimal('cpa_baseline', 10, 2)->nullable();
            }
            if (!Schema::hasColumn('settings', 'cpa_value')) {
                $table->decimal('cpa_value', 10, 2)->nullable();
            }
            if (!Schema::hasColumn('settings', 'software_background')) {
                $table->string('software_background')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            $table->dropColumn([
                'sharkpay_is_enable', 'digitopay_is_enable', 'mercadopago_is_enable',
                'turn_on_football', 'revshare_reverse', 'maintenance_mode',
                'withdrawal_limit', 'withdrawal_period', 'cpa_baseline', 'cpa_value',
                'software_background',
            ]);
        });
    }
};
