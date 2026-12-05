<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\DeviceHeartbeat;
use App\Http\Controllers\Controller;
use App\Services\SavingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DeviceHeartbeatController extends Controller
{
    /**
     * Device sends a heartbeat.
     */
    public function store(Request $request): JsonResponse
    {
        $device = auth('device')->user();

        $data = $request->validate([
            'signal_strength' => ['nullable', 'integer', 'min:-100', 'max:0'],
            'firmware_version' => ['nullable', 'string', 'max:20', 'regex:/^[\w.\-]+$/'],
            'wifi_ssid' => ['nullable', 'string', 'max:32'],
            'device_id' => ['nullable', 'string', 'max:20'],
            'reset_ack' => ['nullable', 'boolean'],
        ]);

        $savings = app(SavingsService::class);

        // Jar confirms the reset: flush is done, total is zero.
        // Now we create the withdrawal and clear the flag.
        $resetAcked = $device->pending_reset
            && ($data['reset_ack'] ?? false);

        if ($resetAcked) {
            DB::transaction(function () use ($device) {
                $device = $device->lockForUpdate()->find($device->id);

                // Use the snapshot from when the app requested the reset,
                // not the live balance — coins uploaded between request and
                // ack belong to the new cycle, not the withdrawal.
                $amount = $device->reset_amount_before ?? 0;

                if ($amount > 0) {
                    $device->withdrawals()->create([
                        'amount' => $amount,
                        'note' => 'Jar reset',
                        'keep_goal_progress' => false,
                        'withdrawn_at' => now(),
                    ]);
                }

                $device->update([
                    'pending_reset' => false,
                    'reset_amount_before' => null,
                ]);
            });

            $device->refresh();
        }

        $device->update([
            'last_heartbeat_at' => now(),
            'is_online' => true,
            'signal_strength' => $data['signal_strength'] ?? $device->signal_strength,
            'firmware_version' => $data['firmware_version'] ?? $device->firmware_version,
            'wifi_ssid' => $data['wifi_ssid'] ?? $device->wifi_ssid,
            'device_id' => $data['device_id'] ?? $device->device_id,
        ]);

        if ($device->isPaired()) {
            DeviceHeartbeat::dispatch($device);
        }

        $configChanged = $device->config_changed;

        if ($configChanged) {
            $device->update(['config_changed' => false]);
        }

        return response()->json([
            'status' => 'ok',
            'name' => $device->name,
            'paired' => $device->isPaired(),
            'balance' => $savings->getBalance($device),
            'reset' => (bool) $device->pending_reset,
            'config_changed' => (bool) $configChanged,
        ]);
    }
}
