<?php

use Illuminate\Support\Facades\Route;

Route::get('/status', function () {
    return response()->json([
        'application' => 'NexaPay',
        'status' => 'online',
        'message' => 'API funcionando corretamente!'
    ]);
});