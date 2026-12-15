<?php

namespace App\Support\Bt;

use Illuminate\Http\Request;

/**
 * DarazPlay bt/v1 language + currency id mapping.
 * Frontend sends languageTypeId / currencyTypeId in body or query.
 * This is independent of the admin panel locale (see SetDefaultLanguage).
 */
class BtLang
{
    /** languageTypeId => app locale */
    public const LANGUAGES = [
        1 => 'en',
        8 => 'bn',
    ];

    /** currencyTypeId => currency code */
    public const CURRENCIES = [
        8 => 'BDT',
    ];

    public static function fromRequest(Request $request): array
    {
        $langId = (int) ($request->input('languageTypeId') ?? $request->query('languageTypeId') ?? 1);
        $currencyId = (int) ($request->input('currencyTypeId') ?? $request->query('currencyTypeId') ?? 8);

        return [
            'languageTypeId' => $langId,
            'locale' => self::LANGUAGES[$langId] ?? 'en',
            'currencyTypeId' => $currencyId,
            'currency' => self::CURRENCIES[$currencyId] ?? 'BDT',
        ];
    }

    public static function successMessage(string $locale): string
    {
        return $locale === 'bn' ? 'সফল' : 'Success';
    }
}
