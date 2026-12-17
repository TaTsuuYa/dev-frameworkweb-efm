<?php

namespace App\Providers;

use App\Services\GeminiScanner;
use App\Services\ReceiptScanner;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ReceiptScanner::class, GeminiScanner::class);
    }
}
