<?php

namespace App\Services;

class PaymentStatusService
{
    private const ALLOWED_TRANSITIONS = [
        'CREATED' => [
            'PENDING',
        ],

        'PENDING' => [
            'APPROVED',
            'REJECTED',
            'EXPIRED',
        ],

        'APPROVED' => [],

        'REJECTED' => [],

        'EXPIRED' => [],
    ];

    public function canTransition(string $currentStatus, string $newStatus): bool
    {
        return in_array(
            $newStatus,
            self::ALLOWED_TRANSITIONS[$currentStatus] ?? [],
            true
        );
    }
}