<?php

namespace App\Support\Bt;

use Illuminate\Http\JsonResponse;

/**
 * DarazPlay bt/v1 envelope (see doc 32 / captured fixtures):
 * success: {status:"000000", message, messageKey:"fs.api.response.success", data}
 * error:   {status:"<code>", message, errorMessage:"", field, messageKey, ts}
 */
class BtResponse
{
    public static function success(mixed $data, string $locale = 'en'): JsonResponse
    {
        return response()->json([
            'status' => '000000',
            'message' => BtLang::successMessage($locale),
            'messageKey' => 'fs.api.response.success',
            'data' => $data,
        ]);
    }

    public static function error(
        string $status = 'C0001',
        string $messageKey = 'msg.error.validation.fieldNotValid',
        string $message = '',
        string $field = '',
        int $httpStatus = 200
    ): JsonResponse {
        return response()->json([
            'status' => $status,
            'message' => $message,
            'errorMessage' => '',
            'field' => $field,
            'messageKey' => $messageKey,
            'ts' => (int) (microtime(true) * 1000),
        ], $httpStatus);
    }
}
