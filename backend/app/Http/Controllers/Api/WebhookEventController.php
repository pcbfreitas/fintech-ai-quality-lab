<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WebhookEvent;
use App\Services\WebhookProcessingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebhookEventController extends Controller
{
    public function process(
        Request $request,
        int $id,
        WebhookProcessingService $processingService
    ): JsonResponse {
        $validated = $request->validate([
            'simulate_failure' => ['sometimes', 'boolean'],
        ]);

        $event = WebhookEvent::find($id);

        if (!$event) {
            return response()->json([
                'message' => 'Evento de webhook não encontrado.',
            ], 404);
        }

        $processedEvent = $processingService->process(
            $event,
            $validated['simulate_failure'] ?? false
        );

        return response()->json([
            'message' => 'Processamento do evento finalizado.',
            'data' => $processedEvent,
        ], 200);
    }
}