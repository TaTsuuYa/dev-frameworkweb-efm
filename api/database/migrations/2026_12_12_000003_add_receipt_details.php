<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('receipts', function (Blueprint $t) {
            foreach (['store_address', 'store_phone', 'store_tax_id', 'receipt_number', 'payment_method'] as $col) {
                $t->string($col)->nullable();
            }
            foreach (['discount', 'service_charge', 'tip', 'other_fees', 'amount_paid', 'change_due'] as $col) {
                $t->decimal($col, 12, 3)->nullable();
            }
        });
        Schema::table('receipt_items', fn (Blueprint $t) => $t->decimal('discount', 12, 3)->nullable());
    }
};
