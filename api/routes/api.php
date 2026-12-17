<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ReceiptController;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:10,1')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

// opened from the e-mail: no token, the signed URL is the proof
Route::get('email/verify/{id}/{hash}', function (string $id, string $hash) {
    $user = User::findOrFail($id);
    abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);
    if (! $user->hasVerifiedEmail()) {
        $user->markEmailAsVerified();
    }

    return redirect(config('services.frontend'));
})->middleware('signed')->name('verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('user', fn (Request $r) => ['verified' => $r->user()->hasVerifiedEmail(), 'email' => $r->user()->email]);
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('email/resend', function (Request $r) {
        $r->user()->sendEmailVerificationNotification();

        return response()->noContent();
    })->middleware('throttle:3,1');

    Route::middleware('verified')->group(function () {
        Route::get('stats', [ReceiptController::class, 'stats']);
        Route::get('receipts/{receipt}/image', [ReceiptController::class, 'image']);
        Route::post('receipts/{receipt}/retry', [ReceiptController::class, 'retry']);
        Route::apiResource('receipts', ReceiptController::class);
    });
});
