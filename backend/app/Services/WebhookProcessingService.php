<?php

namespace App\Services;

use App\Models\WebhookEvent;
use Illuminate\Support\Carbon;

class WebhookProcessingService
{
    public function process(
        WebhookEvent $event,
        bool $simulateFailure = false
    ): WebhookEvent {
        if ($event->status !== 'PENDING') {
            return $event;
        }

        $event->attempts++;

        if ($simulateFailure) {
            $event->status = 'PENDING';
            $event->last_error = 'Falha simulada no processamento do webhook.';
            $event->save();

            return $event;
        }

        $event->status = 'PROCESSED';
        $event->processed_at = Carbon::now();
        $event->last_error = null;

        $event->save();

        return $event;
    }
}