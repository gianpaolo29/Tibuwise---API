<?php

use App\Models\Device;
use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
|
| Channel authorization for the mobile app.
| The "user" resolved by auth:app is a Device instance.
|
*/

Broadcast::channel('device.{deviceId}', function (Device $device, int $deviceId) {
    return $device->id === $deviceId;
});
