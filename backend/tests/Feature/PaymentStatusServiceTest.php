<?php

namespace Tests\Feature;

use App\Services\PaymentStatusService;
use Tests\TestCase;

class PaymentStatusServiceTest extends TestCase
{
    public function test_pending_payment_can_be_approved(): void
    {
        $service = new PaymentStatusService();

        $result = $service->canTransition('PENDING', 'APPROVED');

        $this->assertTrue($result);
    }

    public function test_approved_payment_cannot_return_to_pending(): void
    {
        $service = new PaymentStatusService();

        $result = $service->canTransition('APPROVED', 'PENDING');

        $this->assertFalse($result);
    }
}