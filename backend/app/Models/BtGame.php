<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class BtGame extends Model
{
    protected $table = 'bt_games';
    protected $guarded = [];

    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(BtCategory::class, 'bt_game_category', 'bt_game_id', 'category_id');
    }

    public function toBtRecord(string $locale, bool $isFavorite = false): array
    {
        return [
            'vendorId' => $this->vendor_id,
            'vendorCode' => $this->vendor_code,
            'vendorName' => $this->vendor_name,
            'trialPlayType' => $this->trial_play_type,
            'gameTypeId' => $this->game_type_id,
            'gameId' => $this->game_id,
            'gameCode' => $this->game_code,
            'gameName' => $locale === 'bn' ? ($this->game_name_bn ?? $this->game_name_en) : ($this->game_name_en ?? $this->game_name_bn),
            'gameIconPath' => $this->game_icon_path,
            'isFavorite' => $isFavorite,
            'hasFreeSpin' => (bool) $this->has_free_spin,
        ];
    }
}
