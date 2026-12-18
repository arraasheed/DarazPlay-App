<?php

/*
 * DarazPlay / JeetBuzz brand configuration (step 10 groundwork).
 * One backend serves multiple white-label brands; per-brand values come
 * from the environment so a new brand = env/token/logo change only.
 */
return [
    'brand' => env('BT_BRAND', 'darazplay'),
    'currency_type_id' => (int) env('BT_CURRENCY_TYPE_ID', 8),
    'currency' => env('BT_CURRENCY', 'BDT'),
    'cdn_base' => rtrim(env('BT_CDN_BASE', '/cdn/img.d4040p.com'), '/'),
    'turnstile_site_key' => env('BT_TURNSTILE_SITE_KEY', '1x00000000000000000000AA'),
    // Real provider launch (step 9) needs vendor credentials per brand.
    'provider_keys_configured' => env('BT_PROVIDER_KEYS_CONFIGURED', false),
];
