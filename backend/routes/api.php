<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\WebhookEventController;

Route::get('/status', function () {
    return response()->json([
        'application' => 'NexaPay',
        'status' => 'online',
        'message' => 'API funcionando corretamente!'
    ]);
});

Route::post('/payments', [PaymentController::class, 'store']);

Route::get('/payments/{uuid}', [PaymentController::class, 'show']);

Route::patch('/payments/{uuid}/status', [PaymentController::class, 'updateStatus']);

Route::post('/webhook-events/{id}/process', [WebhookEventController::class, 'process']);