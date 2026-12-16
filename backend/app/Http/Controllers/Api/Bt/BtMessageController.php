<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Models\BtContent;
use App\Models\BtMessage;
use App\Models\BtPromotion;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** bt/v1 message endpoints backed by bt_messages / bt_promotions / bt_contents. */
class BtMessageController extends Controller
{
    public function getMessageByTypes(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $types = $request->input('typesRequireAllPlatform');
        if (is_string($types)) {
            $types = array_map('intval', explode(',', $types));
        }

        $query = BtMessage::where('status', 1);
        // Observed live behavior: with typesRequireAllPlatform the server returns
        // the broad active message list (platform-filtered), not only those types.
        // Keep all active messages; ordering matches fixture displayOrder.
        $records = $query->orderBy('display_order')->orderBy('message_id')
            ->get()
            ->map(fn (BtMessage $m) => $m->payload($ctx['locale']))
            ->filter()
            ->values();

        return BtResponse::success(BtResponse::rewriteCdn($records->all()), $ctx['locale']);
    }

    public function getMessageDetailById(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $id = $request->input('id') ?? $request->input('messageId');
        $message = BtMessage::where('message_id', $id)->first()
            ?? BtPromotion::where('message_id', $id)->first();
        $data = $message?->payload($ctx['locale']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getFeaturedGames(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $data = BtContent::getData('featured_games', $ctx['locale'], $ctx['currencyTypeId']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getPromotionCategories(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $data = BtContent::getData('promotion_categories', $ctx['locale'], $ctx['currencyTypeId']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getPromotionListByCategories(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $page = max(1, (int) $request->input('currentPage', 1));
        $pageSize = max(1, (int) $request->input('pageSize', 10));

        $query = BtPromotion::query()->orderBy('display_order')->orderBy('message_id');
        $total = $query->count();
        $records = $query->forPage($page, $pageSize)->get()
            ->map(fn (BtPromotion $p) => $p->payload($ctx['locale']))
            ->filter()
            ->values();

        return BtResponse::success(BtResponse::rewriteCdn([
            'pageInfo' => [
                'totalPage' => (int) ceil($total / $pageSize),
                'currentPage' => $page,
                'totalRecords' => $total,
                'perPageSize' => $pageSize,
            ],
            'records' => $records->all(),
        ]), $ctx['locale']);
    }
}
