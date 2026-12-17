<?php

namespace App\Services;

use App\Models\Receipt;
use Illuminate\Support\Facades\Http;

class GeminiScanner implements ReceiptScanner
{
    public function scan(string $bytes, string $mime): array
    {
        $str = ['type' => 'STRING', 'nullable' => true];
        $num = ['type' => 'NUMBER', 'nullable' => true];

        $item = ['name' => ['type' => 'STRING']] + array_fill_keys(Receipt::ITEM_AMOUNTS, $num);
        $fields = array_fill_keys([...Receipt::TEXT, 'purchased_at', 'currency'], $str)
            + array_fill_keys(Receipt::AMOUNTS, $num)
            + ['items' => ['type' => 'ARRAY', 'items' => ['type' => 'OBJECT', 'properties' => $item, 'required' => ['name']]]];

        $prompt = <<<'TXT'
Extract this receipt. Use null for anything absent or unreadable, never guess or compute missing values.
- purchased_at: YYYY-MM-DD HH:MM. currency: ISO 4217 code.
- store_tax_id: VAT number, tax ID or ICE.
- payment_method: cash, card, cheque, voucher, mobile or other.
- discounts, rebates and coupons are positive numbers.
- items.discount: discount printed for that item; line_total is the price after it.
- discount: only receipt-wide discounts, not already counted on items. Never list a discount as an item.
- service_charge, tip, other_fees (stamp duty, delivery, bags, deposit): separate from items.
- change_due: change given back.
TXT;

        $url = 'https://generativelanguage.googleapis.com/v1beta/models/'
            . config('services.gemini.model') . ':generateContent';

        $response = Http::withHeaders(['x-goog-api-key' => config('services.gemini.key')])
            ->timeout(60)
            ->post($url, [
                'contents' => [['parts' => [
                    ['inline_data' => ['mime_type' => $mime, 'data' => base64_encode($bytes)]],
                    ['text' => $prompt],
                ]]],
                'generationConfig' => [
                    'responseMimeType' => 'application/json',
                    'responseSchema' => ['type' => 'OBJECT', 'properties' => $fields, 'required' => ['items']],
                ],
            ])->throw();

        return json_decode($response->json('candidates.0.content.parts.0.text') ?? '', true, flags: JSON_THROW_ON_ERROR);
    }
}
