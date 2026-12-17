<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('receipts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('image_path');
            $t->string('status')->default('pending');
            $t->string('store')->nullable();
            $t->dateTime('purchased_at')->nullable();
            $t->string('currency', 3)->nullable();
            foreach (['subtotal', 'tax', 'total'] as $col) {
                $t->decimal($col, 12, 3)->nullable();
            }
            $t->timestamps();
        });

        Schema::create('receipt_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('receipt_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            foreach (['quantity', 'unit_price', 'line_total'] as $col) {
                $t->decimal($col, 12, 3)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('receipt_items');
        Schema::dropIfExists('receipts');
    }
};
