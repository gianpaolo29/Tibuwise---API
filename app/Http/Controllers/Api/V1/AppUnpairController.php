<?php

namespace App\Http\Controllers\Api\V1;

use App\Auth\AppTokenGuard;
use App\Http\Controllers\Controller;
use App\Models\AppToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppUnpairController extends Controller
{
    /**
     * Unpair via authenticated app token (normal flow).
     */
    public function destroy(): JsonResponse
    {
        /** @var AppTokenGuard $guard */
        $guard = auth('app');
        $appToken = $guard->appToken();

        if ($appToken) {
            $appToken->delete();
        }

        return response()->json(['message' => 'Phone unpaired successfully.']);
    }

    /**
     * Unpair via phone_id (fallback when token is invalid/expired).
     */
    public function destroyByPhoneId(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone_id' => ['required', 'string', 'max:64'],
        ]);

        $deleted = AppToken::where('phone_id', $data['phone_id'])->delete();

        return response()->json([
            'message' => $deleted ? 'Phone unpaired successfully.' : 'No pairing found.',
        ]);
    }
}
