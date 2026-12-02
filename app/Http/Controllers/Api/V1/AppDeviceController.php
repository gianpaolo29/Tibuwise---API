<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppDeviceController extends Controller
{
    /**
     * Get device info and status.
     */
    public function show(): JsonResponse
    {
        $device = auth('app')->user();

        return response()->json([
            'id' => $device->id,
            'name' => $device->name,
            'full_name' => $device->full_name,
            'avatar_url' => $device->avatar_url,
            'mac_address' => $device->mac_address,
            'is_online' => $device->is_online,
            'wifi_ssid' => $device->wifi_ssid,
            'firmware_version' => $device->firmware_version,
            'signal_strength' => $device->signal_strength,
            'pending_uploads' => $device->pending_uploads,
            'last_heartbeat_at' => $device->last_heartbeat_at?->toIso8601String(),
            'paired_at' => $device->appToken?->created_at?->toIso8601String(),
        ]);
    }

    /**
     * Update device name and profile.
     */
    public function update(Request $request): JsonResponse
    {
        $device = auth('app')->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:40'],
            'full_name' => ['nullable', 'string', 'max:100'],
        ]);

        $name = strip_tags(trim($data['name']));
        if ($name === '') {
            return response()->json(['message' => 'Name cannot be empty.'], 422);
        }

        $update = ['name' => $name, 'config_changed' => true];

        if (array_key_exists('full_name', $data)) {
            $fullName = $data['full_name'] ? strip_tags(trim($data['full_name'])) : null;
            $update['full_name'] = $fullName ?: null;
        }

        $device->update($update);

        return response()->json([
            'name' => $device->name,
            'full_name' => $device->full_name,
            'avatar_url' => $device->avatar_url,
        ]);
    }

    /**
     * Upload or replace device avatar.
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $device = auth('app')->user();

        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        // Delete old avatar if exists
        if ($device->avatar_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($device->avatar_path);
        }

        $path = $request->file('avatar')->store("avatars/{$device->id}", 'public');

        $device->update(['avatar_path' => $path]);

        return response()->json([
            'avatar_url' => $device->avatar_url,
        ]);
    }
}
