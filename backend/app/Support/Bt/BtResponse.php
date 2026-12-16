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
    /** Repoint captured CDN image hosts at the configured CDN base (default: local mirror path). */
    public static function rewriteCdn(mixed $data): mixed
    {
        $base = rtrim((string) env('BT_CDN_BASE', '/cdn/img.d4040p.com'), '/');
        if (is_string($data)) {
            return str_replace(['https://img.d4040p.com', 'http://img.d4040p.com'], $base, $data);
        }
        if (is_array($data)) {
            $out = [];
            foreach ($data as $k => $v) {
                if ($k === 'turnstileSiteKey' && is_string($v)) {
                    $out[$k] = (string) env('BT_TURNSTILE_SITE_KEY', $v);
                } else {
                    $out[$k] = self::rewriteCdn($v);
                }
            }
            return $out;
        }
        return $data;
    }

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
