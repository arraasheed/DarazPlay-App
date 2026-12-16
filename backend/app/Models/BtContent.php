<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BtContent extends Model
{
    protected $table = 'bt_contents';
    protected $guarded = [];
    protected $casts = ['data' => 'array'];

    public static function getData(string $key, string $locale, int $currencyTypeId = 8): mixed
    {
        $row = static::where('key', $key)
            ->where('currency_type_id', $currencyTypeId)
            ->where('locale', $locale)
            ->first()
            ?? static::where('key', $key)->where('locale', $locale)->first()
            ?? static::where('key', $key)->first();

        return $row?->data;
    }
}
