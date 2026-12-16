<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BtVendor extends Model
{
    protected $table = 'bt_vendors';
    protected $guarded = [];
    protected $casts = ['has_trial_play' => 'bool'];
}

