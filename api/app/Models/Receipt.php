<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Receipt extends Model
{
    public const TEXT = ['store', 'store_address', 'store_phone', 'store_tax_id', 'receipt_number', 'payment_method'];
    public const AMOUNTS = ['subtotal', 'discount', 'tax', 'service_charge', 'tip', 'other_fees', 'total', 'amount_paid', 'change_due'];
    public const ITEM_AMOUNTS = ['quantity', 'unit_price', 'discount', 'line_total'];

    protected $guarded = ['id'];
    protected $hidden = ['image_path', 'user_id'];
    protected $casts = ['purchased_at' => 'datetime'];
    protected $appends = ['has_image'];

    public function items()
    {
        return $this->hasMany(ReceiptItem::class);
    }

    public function getHasImageAttribute(): bool
    {
        return $this->image_path !== null;
    }

    // shared by the scan job and the update endpoint
    public static function rules(): array
    {
        $rules = [
            'purchased_at' => 'nullable|date',
            'currency' => 'nullable|string|size:3',
            'items' => 'present|array',
            'items.*.name' => 'required|string|max:255',
        ];
        foreach (self::TEXT as $f) $rules[$f] = 'nullable|string|max:255';
        foreach (self::AMOUNTS as $f) $rules[$f] = 'nullable|numeric';
        foreach (self::ITEM_AMOUNTS as $f) $rules["items.*.$f"] = 'nullable|numeric';

        return $rules;
    }

    public function amountMismatch(): bool
    {
        if ($this->items->isEmpty()) return false;

        // line totals are already net of item discounts
        $sum = $this->items->sum('line_total');
        $net = $sum - abs((float) $this->discount);
        $extras = (float) $this->service_charge + (float) $this->tip + (float) $this->other_fees;
        $close = fn ($value, array $options) => collect($options)->contains(fn ($o) => abs($value - $o) <= 0.05);

        // prices may include tax or not
        if ($this->total !== null) {
            return ! $close($this->total, [$net + $extras, $net + $extras + (float) $this->tax]);
        }

        return $this->subtotal !== null && ! $close($this->subtotal, [$sum, $net]);
    }
}
