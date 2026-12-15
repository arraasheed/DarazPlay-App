<?php

namespace App\Http\Controllers\Games;

use App\Http\Controllers\Controller;
use App\Helpers\Core as Helper;
use App\Models\Game;
use App\Models\User;
use App\Models\Wallet;
use App\Models\Order;
use Illuminate\Http\Request;

class Fortune_Gems_2Controller extends Controller
{
    /**
     * Get Game Session
     *
     * @param $token
     * @return \Illuminate\Http\JsonResponse
     */
    public function session($token)
    {
        $tokenOpen = Helper::DecToken($token);

        if (isset($tokenOpen['status']) && $tokenOpen['status']) {
            $user = User::find($tokenOpen['id']);
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'User not found'], 400);
            }

            $wallet = Wallet::where('user_id', $user->id)->first();
            $totalBalance = $user->is_demo_agent ? $wallet->balance_demo : $wallet->total_balance;

            // Initialize Session variables for turnover tracking
            $gameCode = 'Fortune_Gems_2';
            if (!session()->has('start_balance_' . $gameCode)) {
                session(['start_balance_' . $gameCode => $totalBalance]);
                session(['session_wagers_' . $gameCode => 0]);
                session(['target_turnover_' . $gameCode => max(500, $totalBalance * 5)]);
            }

            $settingGame = [
                'num_line' => 5,
                'line_num' => 5,
                'bet_amount' => 1.00,
                'free_num' => 0,
                'free_total' => 0,
                'free_amount' => 0.00,
                'free_multi' => 0,
                'freespin_mode' => false,
                'credit_line' => 1,
                'buy_feature' => false,
                'buy_max' => 0,
                'total_way' => 5,
                'multiply' => 1,
                'previous_session' => false,
                'game_state' => 'init',
            ];

            $iconData = [
                1 => ["id" => 1, "name" => "Wild", "win" => [0, 0, 10, 50, 200]],
                2 => ["id" => 2, "name" => "GoldFace", "win" => [0, 0, 8, 30, 100]],
                3 => ["id" => 3, "name" => "RedFace", "win" => [0, 0, 5, 20, 50]],
                4 => ["id" => 4, "name" => "BlueFace", "win" => [0, 0, 3, 15, 30]],
                5 => ["id" => 5, "name" => "GreenFace", "win" => [0, 0, 2, 10, 20]],
                6 => ["id" => 6, "name" => "A", "win" => [0, 0, 1, 5, 12]],
                7 => ["id" => 7, "name" => "K", "win" => [0, 0, 0.8, 4, 10]],
                8 => ["id" => 8, "name" => "Q", "win" => [0, 0, 0.5, 3, 8]],
                9 => ["id" => 9, "name" => "J", "win" => [0, 0, 0.4, 2, 5]],
            ];

            $activeLines = [
                ["line" => 1, "slots" => [1, 4, 7]], // middle horizontal
                ["line" => 2, "slots" => [0, 3, 6]], // top horizontal
                ["line" => 3, "slots" => [2, 5, 8]], // bottom horizontal
                ["line" => 4, "slots" => [0, 4, 8]], // diagonal down
                ["line" => 5, "slots" => [2, 4, 6]], // diagonal up
            ];

            $data = new \stdClass();
            $data->user_name            = $user->name;
            $data->credit               = $totalBalance;
            $data->num_line             = $settingGame['num_line'];
            $data->line_num             = $settingGame['line_num'];
            $data->bet_amount           = $settingGame['bet_amount'];
            $data->free_num             = $settingGame['free_num'];
            $data->free_total           = $settingGame['free_total'];
            $data->free_amount          = $settingGame['free_amount'];
            $data->free_multi           = $settingGame['free_multi'];
            $data->freespin_mode        = $settingGame['freespin_mode'];
            $data->multiple_list        = [1, 2, 3, 5, 10, 15];
            $data->credit_line          = $settingGame['credit_line'];
            $data->buy_feature          = $settingGame['buy_feature'];
            $data->buy_max              = $settingGame['buy_max'];
            $data->feature              = [];
            $data->total_way            = $settingGame['total_way'];
            $data->multiply             = $settingGame['multiply'];
            $data->icon_data            = $iconData;
            $data->active_lines         = $activeLines;
            $data->drop_line            = [];
            $data->currency_prefix      = $wallet->symbol ?? '৳';
            $data->currency_suffix      = "";
            $data->currency_thousand    = ",";
            $data->currency_decimal     = ".";
            $data->bet_size_list        = [1, 2, 5, 10, 20, 50, 100, 200];
            $data->previous_session     = $settingGame['previous_session'];
            $data->game_state           = $settingGame['game_state'];
            $data->feature_result       = [];

            return response()->json([
                "data" => $data,
                "success" => true,
                "message" => "Session success"
            ]);
        }

        return response()->json(['success' => false, 'message' => 'Invalid session token'], 400);
    }

    /**
     * Spin Handler with Custom Dynamic RTP
     *
     * @param Request $request
     * @param $token
     * @return \Illuminate\Http\JsonResponse
     */
    public function spin(Request $request, $token)
    {
        $tokenOpen = Helper::DecToken($token);

        if (isset($tokenOpen['status']) && $tokenOpen['status']) {
            $user = User::find($tokenOpen['id']);
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'User not found'], 400);
            }

            $wallet = Wallet::where('user_id', $user->id)->first();
            if (!$wallet) {
                return response()->json(['success' => false, 'message' => 'Wallet not found'], 400);
            }

            $cpl = intval($request->cpl ?? 1);
            $betamount = floatval($request->betamount ?? 1);
            $numline = 5;
            $bet = $cpl * $betamount * $numline;

            // Debit user wallet
            $changeBonus = Helper::DiscountBalance($wallet, $bet);
            if ($changeBonus === 'no_balance') {
                return response()->json(['success' => false, 'message' => 'Insufficient balance'], 400);
            }

            $gameCode = 'Fortune_Gems_2';
            $totalBalance = $user->is_demo_agent ? $wallet->balance_demo : $wallet->total_balance;

            // Turnover Tracker calculations
            $sessionWagers = session('session_wagers_' . $gameCode, 0) + $bet;
            session(['session_wagers_' . $gameCode => $sessionWagers]);

            $targetTurnover = session('target_turnover_' . $gameCode, max(500, $totalBalance * 5));
            $ratio = $sessionWagers / $targetTurnover;

            // Zero-Balance Protection check
            $zeroBalanceProtection = false;
            if ($totalBalance < 5 && $user->is_demo_agent == 0) {
                $zeroBalanceProtection = true;
            }

            // Determine RTP phase & Win Chance
            if ($zeroBalanceProtection) {
                $winChance = 80;
                $payoutCategory = 'low'; // small win to extend play
            } elseif ($ratio < 0.50) {
                // Engagement Phase (RTP 250%)
                $winChance = 70;
                $payoutCategory = 'high';
            } elseif ($ratio >= 0.50 && $ratio < 0.80) {
                // Retention Phase (RTP 80%)
                $winChance = 45;
                $payoutCategory = 'low';
            } elseif ($ratio >= 0.80 && $ratio < 0.95) {
                // Collection Phase (RTP 10%)
                $winChance = 10;
                $payoutCategory = 'low';
            } else {
                // Normal Phase (RTP 96%)
                $winChance = 30;
                $payoutCategory = 'low';
            }

            $roll = rand(1, 100);
            if ($roll <= $winChance) {
                $result = $this->generateReelResult($payoutCategory, $betamount);
            } else {
                $result = $this->generateReelResult('loss', $betamount);
            }

            $winAmount = $result['win_amount'];
            $tx = 'source_' . time() . '_' . rand(1000, 9999);

            // Save history & award win balance
            if ($user->is_demo_agent == 0) {
                // Log Order for frontend/backend wagers tracking
                Order::create([
                    'user_id' => $user->id,
                    'session_id' => session()->getId(),
                    'transaction_id' => $tx,
                    'game' => 'Fortune Gems 2',
                    'game_uuid' => $gameCode,
                    'type' => $winAmount > 0 ? 'win' : 'loss',
                    'type_money' => $changeBonus,
                    'amount' => $winAmount > 0 ? $winAmount : $bet,
                    'providers' => 'source',
                    'status' => 1,
                ]);

                Helper::generateGameHistory($user->id, $winAmount > 0 ? 'win' : 'loss', $winAmount, $bet, $changeBonus, $tx);
            } else {
                if ($winAmount > 0) {
                    $wallet->increment('balance_demo', $winAmount);
                }
            }

            // Refresh balance
            $wallet->refresh();
            $totalBalance = $user->is_demo_agent ? $wallet->balance_demo : $wallet->total_balance;

            $data = [
                "credit"            => $totalBalance,
                "freemode"          => false,
                "jackpot"           => 0,
                "free_spin"         => 0,
                "free_num"          => 0,
                "scaler"            => $result['multiply_count'],
                "num_line"          => 5,
                "cpl"               => $cpl,
                "betamount"         => $betamount,
                "bet_amount"        => $bet,
                "pull"              => [
                    "WinAmount" => $winAmount,
                    "WinOnDrop" => $winAmount,
                    "SlotIcons" => $result['slot_icons'],
                    "ActiveIcons" => $result['active_icons'],
                    "ActiveLines" => $result['active_lines'],
                    "DropLineData" => []
                ]
            ];

            return response()->json([
                "data" => $data,
                "success" => true,
                "message" => "Spin success"
            ]);
        }

        return response()->json(['success' => false, 'message' => 'Invalid spin token'], 400);
    }

    /**
     * Free Num Handler
     *
     * @param Request $request
     * @param $token
     * @return \Illuminate\Http\JsonResponse
     */
    public function freenum(Request $request, $token)
    {
        return response()->json(["success" => true]);
    }

    /**
     * Reels and Paylines generator
     */
    private function generateReelResult($category, $betamount)
    {
        $symbols = [
            1 => ['id' => 1, 'win' => 40], // Wild
            2 => ['id' => 2, 'win' => 20], // GoldFace
            3 => ['id' => 3, 'win' => 10], // RedFace
            4 => ['id' => 4, 'win' => 6],  // BlueFace
            5 => ['id' => 5, 'win' => 4],  // GreenFace
            6 => ['id' => 6, 'win' => 2.4],  // A
            7 => ['id' => 7, 'win' => 2],  // K
            8 => ['id' => 8, 'win' => 1.6],  // Q
            9 => ['id' => 9, 'win' => 1],  // J
        ];

        $lines = [
            1 => [1, 4, 7], // middle horizontal
            2 => [0, 3, 6], // top horizontal
            3 => [2, 5, 8], // bottom horizontal
            4 => [0, 4, 8], // diagonal down
            5 => [2, 4, 6], // diagonal up
        ];

        $multipliers = [1, 2, 3, 5, 10, 15];

        if ($category === 'loss') {
            do {
                $grid = [];
                for ($i = 0; $i < 9; $i++) {
                    $grid[$i] = rand(6, 9); // Use letter symbols to avoid wild matches
                }
                $hasWin = false;
                foreach ($lines as $line) {
                    $s1 = $grid[$line[0]];
                    $s2 = $grid[$line[1]];
                    $s3 = $grid[$line[2]];
                    if ($s1 === $s2 && $s2 === $s3) {
                        $hasWin = true;
                        break;
                    }
                }
            } while ($hasWin);

            $multVal = $multipliers[array_rand($multipliers)];
            $slotIcons = array_merge($grid, [1, $this->getMultiplierSymbolId($multVal), 1]);

            return [
                'slot_icons' => $slotIcons,
                'active_icons' => [],
                'active_lines' => [],
                'win_amount' => 0,
                'payout' => 0,
                'multiply_count' => 1,
            ];
        }

        // Win spin
        if ($category === 'high') {
            $winSymbols = [1, 2, 3]; // Wild, Gold, Red
            $multVal = rand(5, 15);
        } else {
            $winSymbols = [4, 5, 6, 7, 8, 9];
            $multVal = rand(1, 3);
        }

        $symId = $winSymbols[array_rand($winSymbols)];
        $lineId = rand(1, 5);
        $winLine = $lines[$lineId];

        // Construct grid
        $grid = [];
        for ($i = 0; $i < 9; $i++) {
            $grid[$i] = rand(6, 9);
        }

        // Force winning line
        $grid[$winLine[0]] = $symId;
        $grid[$winLine[1]] = $symId;
        $grid[$winLine[2]] = $symId;

        $multSymbol = $this->getMultiplierSymbolId($multVal);
        $baseWin = $symbols[$symId]['win'];
        $winFactor = $baseWin * $multVal;
        $winAmount = $betamount * $winFactor;

        $slotIcons = array_merge($grid, [1, $multSymbol, 1]);

        $activeLineRecord = [
            [
                "line" => $lineId,
                "win_amount" => $winAmount,
            ]
        ];

        return [
            'slot_icons' => $slotIcons,
            'active_icons' => [$winLine],
            'active_lines' => $activeLineRecord,
            'win_amount' => $winAmount,
            'payout' => $winFactor,
            'multiply_count' => $multVal,
        ];
    }

    private function getMultiplierSymbolId($mult)
    {
        switch ($mult) {
            case 1: return 10;
            case 2: return 11;
            case 3: return 12;
            case 5: return 13;
            case 10: return 14;
            case 15: return 15;
            default: return 10;
        }
    }
}
