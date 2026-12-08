<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\PaymentController;

Route::get('/status', function () {
    return response()->json([
        'application' => 'NexaPay',
        'status' => 'online',
        'message' => 'API funcionando corretamente!'
    ]);
});

Route::post('/payments', [PaymentController::class, 'store']);

Route::get('/payments/{uuid}', [PaymentController::class, 'show']);