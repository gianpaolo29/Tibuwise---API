<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\SavingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AppResetController extends Controller
{
    public function __construct(protected SavingsService $savings) {}

    /**
     * Queue a jar reset.
     *
     * Sets pending_reset and snapshots the balance. The actual withdrawal
     * is created when the jar acks the reset, so coins uploaded between
     * now and then aren't lost.
     */
    public function store(): JsonResponse
    {
        $device = auth('app')->user();

        return DB::transaction(function () use ($device) {
            $device = $device->lockForUpdate()->find($device->id);

            if ($device->pending_reset) {
                return response()->json([
                    'message' => 'A reset is already pending.',
                ], 409);
            }

            $balance = $this->savings->getBalance($device);

            $device->update([
                'pending_reset' => true,
                'reset_amount_before' => $balance,
            ]);

            return response()->json([
                'message' => 'Reset queued. The jar will zero itself shortly.',
                'balance' => $balance,
            ]);
        });
    }
}
