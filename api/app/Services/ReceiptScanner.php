<?php

namespace App\Services;

interface ReceiptScanner
{
    public function scan(string $bytes, string $mime): array;
}
