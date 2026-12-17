<?php

namespace App\Jobs;

use App\Models\Receipt;
use App\Services\ReceiptScanner;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class ScanReceipt implements ShouldQueue
{
    use Queueable;

    public $tries = 3;
    public $backoff = 30;
    public $timeout = 75;

    public function __construct(public Receipt $receipt) {}

    public function handle(ReceiptScanner $scanner): void
    {
        $path = $this->receipt->image_path;
        $raw = $scanner->scan(Storage::get($path), Storage::mimeType($path));

        $data = Validator::make($raw, Receipt::rules())->validate();

        DB::transaction(function () use ($data) {
            $items = $data['items'];
            unset($data['items']);
            $this->receipt->update($data + ['status' => 'ready']);
            $this->receipt->items()->delete();
            $this->receipt->items()->createMany($items);
        });
    }

    public function failed(): void
    {
        $this->receipt->update(['status' => 'failed']);
    }
}
