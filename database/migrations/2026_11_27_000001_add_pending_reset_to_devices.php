<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('devices', function (Blueprint $table) {
            $table->boolean('pending_reset')->default(false)->after('pending_uploads');
            $table->unsignedInteger('reset_amount_before')->nullable()->after('pending_reset');
        });
    }

    public function down(): void
    {
        Schema::table('devices', function (Blueprint $table) {
            $table->dropColumn(['pending_reset', 'reset_amount_before']);
        });
    }
};
