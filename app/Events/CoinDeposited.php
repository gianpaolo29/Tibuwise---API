<?php

namespace App\Events;

use App\Models\Coin;
use App\Models\Device;
use App\Services\SavingsService;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Support\Facades\App;

class CoinDeposited implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    public int $balance;

    public function __construct(
        public Device $device,
        public Coin $coin,
    ) {
        $this->balance = App::make(SavingsService::class)->getBalance($device);
    }

    /** @return array<int, \Illuminate\Broadcasting\Channel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel("device.{$this->device->id}")];
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->coin->id,
            'denomination' => $this->coin->denomination,
            'balance' => $this->balance,
            'deposited_at' => $this->coin->deposited_at->toIso8601String(),
        ];
    }
}
