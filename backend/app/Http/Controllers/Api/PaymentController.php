<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'payment_type' => ['required', 'string', 'in:PIX,CARD,BOLETO'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'currency' => ['sometimes', 'string', 'size:3', 'in:BRL'],
        ]);

        $payment = Payment::create($validated);

        return response()->json([
            'message' => 'Pagamento criado com sucesso!',
            'data' => $payment,
        ], 201);
    }

    public function show(string $uuid): JsonResponse
    {
        $payment = Payment::where('uuid', $uuid)->first();

        if (!$payment) {
            return response()->json([
                'message' => 'Pagamento não encontrado.',
            ], 404);
        }

        return response()->json([
            'data' => $payment,
        ], 200);
    }
}