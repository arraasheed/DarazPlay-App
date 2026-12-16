<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BtPromotion extends Model
{
    protected $table = 'bt_promotions';
    protected $guarded = [];
    protected $casts = ['data_en' => 'array', 'data_bn' => 'array'];

    public function payload(string $locale): ?array
    {
        return $locale === 'bn' ? ($this->data_bn ?? $this->data_en) : ($this->data_en ?? $this->data_bn);
    }
}
