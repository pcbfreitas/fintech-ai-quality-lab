<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentStatusService;
use App\Services\WebhookEventService;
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

        $validated['currency'] = $validated['currency'] ?? 'BRL';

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

    public function updateStatus(
        Request $request,
        string $uuid,
        PaymentStatusService $statusService,
        WebhookEventService $webhookEventService
    ): JsonResponse {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:CREATED,PENDING,APPROVED,REJECTED,EXPIRED'],
        ]);

        $payment = Payment::where('uuid', $uuid)->first();

        if (!$payment) {
            return response()->json([
                'message' => 'Pagamento não encontrado.',
            ], 404);
        }

        if (!$statusService->canTransition(
            $payment->status,
            $validated['status']
        )) {
            return response()->json([
                'message' => 'Transição de status não permitida.',
                'current_status' => $payment->status,
                'requested_status' => $validated['status'],
            ], 422);
        }

        // Guarda o status anterior para registrar no evento.
        $previousStatus = $payment->status;

        // Atualiza o pagamento.
        $payment->status = $validated['status'];
        $payment->save();

        // Registra o evento de webhook.
        $webhookEventService->createStatusChangedEvent(
            $payment,
            $previousStatus
        );

        return response()->json([
            'message' => 'Status do pagamento atualizado com sucesso!',
            'data' => $payment,
        ], 200);
    }
}