<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\WebhookEvent;

class WebhookEventService
{
    public function createStatusChangedEvent(
        Payment $payment,
        string $previousStatus
    ): WebhookEvent {
        return WebhookEvent::create([
            'payment_id' => $payment->id,
            'event_type' => 'PAYMENT_STATUS_CHANGED',
            'payload' => [
                'payment_uuid' => $payment->uuid,
                'payment_type' => $payment->payment_type,
                'amount' => $payment->amount,
                'currency' => $payment->currency,
                'previous_status' => $previousStatus,
                'new_status' => $payment->status,
            ],
            'status' => 'PENDING',
            'attempts' => 0,
        ]);
    }
}