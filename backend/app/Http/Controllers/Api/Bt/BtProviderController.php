<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Models\BtCategory;
use App\Models\BtContent;
use App\Models\BtGame;
use App\Models\BtVendor;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** bt/v1 provider endpoints backed by bt_games / bt_vendors / bt_categories. */
class BtProviderController extends Controller
{
    public function getWebsiteCategory(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $data = BtContent::getData('website_category', $ctx['locale'], $ctx['currencyTypeId']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getJackpotInfo(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $data = BtContent::getData('jackpot_info', $ctx['locale'], $ctx['currencyTypeId']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getCategoriesByGroup(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $gt = (int) $request->input('gameTypeId', 1);
        $locale = $ctx['locale'];

        $rows = BtCategory::where('game_type_id', $gt)
            ->orderBy('group_id')->orderBy('display_order')
            ->get();

        $groups = [];
        $defaultGroupId = null;
        foreach ($rows->groupBy('group_id') as $groupId => $cats) {
            $first = $cats->first();
            if ($first->group_is_default) {
                $defaultGroupId = (int) $groupId;
            }
            $groups[] = [
                'groupId' => (int) $groupId,
                'isDefault' => (bool) $first->group_is_default,
                'isCheckbox' => (bool) $first->group_is_checkbox,
                'name' => $locale === 'bn' ? ($first->group_name_bn ?? $first->group_name_en) : ($first->group_name_en ?? $first->group_name_bn),
                'displayName' => $locale === 'bn' ? ($first->group_display_bn ?? $first->group_display_en) : ($first->group_display_en ?? $first->group_display_bn),
                'categories' => $cats->map(fn (BtCategory $c) => [
                    'categoryId' => $c->category_id,
                    'displayOrder' => $c->display_order,
                    'name' => $c->name,
                    'displayName' => $locale === 'bn' ? ($c->display_name_bn ?? $c->display_name_en) : ($c->display_name_en ?? $c->display_name_bn),
                    'vendor' => $c->vendor,
                ])->values()->all(),
            ];
        }

        return BtResponse::success([
            'defaultGameFilterGroupId' => $defaultGroupId ?? ($groups[0]['groupId'] ?? null),
            'categoriesByGroup' => $groups,
        ], $locale);
    }

    public function getVendors(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $types = $request->input('gameTypes');
        if (is_string($types)) {
            $types = array_map('intval', explode(',', $types));
        }
        if (!is_array($types) || !$types) {
            $types = BtVendor::distinct()->pluck('game_type_id')->all();
        }

        $out = [];
        foreach ($types as $gt) {
            $vendors = BtVendor::where('game_type_id', $gt)->orderBy('display_order')->get();
            if ($vendors->isEmpty()) {
                continue;
            }
            $out[] = [
                'gameTypeId' => (int) $gt,
                'vendorList' => $vendors->map(fn (BtVendor $v) => [
                    'vendorCode' => $v->vendor_code,
                    'vendorId' => $v->vendor_id,
                    'hasTrialPlay' => (bool) $v->has_trial_play,
                    'vendorName' => $v->vendor_name,
                    'vendorStatus' => $v->vendor_status,
                ])->values()->all(),
            ];
        }

        return BtResponse::success($out, $ctx['locale']);
    }

    public function getGameListByCategory(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $gt = (int) $request->input('gameTypeId', 1);
        $page = max(1, (int) $request->input('currentPage', 1));
        $pageSize = max(1, (int) $request->input('pageSize', 24));

        $query = BtGame::where('game_type_id', $gt);

        $cats = [];
        foreach ((array) $request->input('checkboxGameCategory', []) as $item) {
            foreach (explode(',', (string) $item) as $id) {
                $id = trim($id);
                if ($id !== '' && $id !== '0') {
                    $cats[] = (int) $id;
                }
            }
        }
        if ($cats) {
            $gameIds = DB::table('bt_game_category')
                ->where('game_type_id', $gt)
                ->whereIn('category_id', $cats)
                ->pluck('bt_game_id');
            $query->whereIn('id', $gameIds);
        }

        if ($request->input('gameName')) {
            $kw = '%' . $request->input('gameName') . '%';
            $query->where(fn ($q) => $q->where('game_name_en', 'like', $kw)->orWhere('game_name_bn', 'like', $kw));
        }

        $total = $query->count();
        $games = $query->orderBy('display_order')->orderBy('id')
            ->forPage($page, $pageSize)->get();

        return BtResponse::success(BtResponse::rewriteCdn([
            'pageInfo' => [
                'totalPage' => (int) ceil($total / $pageSize),
                'currentPage' => $page,
                'totalRecords' => $total,
                'perPageSize' => $pageSize,
            ],
            'records' => $games->map(fn (BtGame $g) => $g->toBtRecord($ctx['locale']))->values()->all(),
        ]), $ctx['locale']);
    }

    /** Step 7 stub: real provider launch needs vendor keys (step 9). */
    public function getGameUrl(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $gameCode = (string) $request->input('gameCode', '');
        $vendorCode = (string) $request->input('vendorCode', '');
        $game = BtGame::where('game_code', $gameCode)
            ->when($vendorCode !== '', fn ($q) => $q->where('vendor_code', $vendorCode))
            ->first();
        $gameName = $game?->game_name_en ?? $gameCode;
        $params = http_build_query([
            'gameCode' => $gameCode,
            'vendorCode' => $vendorCode,
            'gameName' => $gameName,
            'lang' => $ctx['locale'],
        ]);

        return BtResponse::success([
            'gameUrl' => '/bt-game-stub/index.html?' . $params,
            'userRealIP' => $request->ip(),
        ], $ctx['locale']);
    }

    /** JeetBuzz wv/v1 adapter: GET getGameListByGameFilter -> category list logic. */
    public function getGameListByGameFilter(Request $request): JsonResponse
    {
        $filterIds = (string) $request->input('gameCategoryFilterIds', '');
        $checkbox = $filterIds === '' ? [] : [[$filterIds]];
        $merged = array_merge($request->all(), [
            'checkboxGameCategory' => $filterIds === '' ? [] : explode(',', $filterIds),
        ]);
        $adapted = Request::create($request->fullUrl(), 'POST', $merged);
        return $this->getGameListByCategory($adapted);
    }

    public function getGameListByKeyWord(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $keyword = (string) ($request->input('gameName') ?? $request->input('keyword') ?? $request->input('keyWord') ?? '');
        $gt = (int) $request->input('gameTypeId', 0);
        $page = max(1, (int) $request->input('currentPage', 1));
        $pageSize = max(1, (int) $request->input('pageSize', 24));

        $query = BtGame::query();
        if ($gt) {
            $query->where('game_type_id', $gt);
        }
        if ($keyword !== '') {
            $kw = '%' . $keyword . '%';
            $query->where(fn ($q) => $q
                ->where('game_name_en', 'like', $kw)
                ->orWhere('game_name_bn', 'like', $kw)
                ->orWhere('game_code', 'like', $kw)
                ->orWhere('vendor_code', 'like', $kw));
        }

        $total = $query->count();
        $games = $query->orderBy('display_order')->orderBy('id')
            ->forPage($page, $pageSize)->get();

        return BtResponse::success(BtResponse::rewriteCdn([
            'pageInfo' => [
                'totalPage' => (int) ceil($total / $pageSize),
                'currentPage' => $page,
                'totalRecords' => $total,
                'perPageSize' => $pageSize,
            ],
            'records' => $games->map(fn (BtGame $g) => $g->toBtRecord($ctx['locale']))->values()->all(),
        ]), $ctx['locale']);
    }
}
