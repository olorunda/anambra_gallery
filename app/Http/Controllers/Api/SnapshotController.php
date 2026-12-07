<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\GallerySnapshot;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** The offline app's sync endpoint: the whole collection, or 304 when nothing changed. */
class SnapshotController extends Controller
{
    public function __invoke(Request $request): JsonResponse|Response
    {
        $snapshot = GallerySnapshot::build();
        $etag = '"'.$snapshot['version'].'"';

        if (trim((string) $request->header('If-None-Match')) === $etag) {
            return response('', 304)->header('ETag', $etag);
        }

        return response()->json($snapshot + ['generated_at' => now()->toIso8601String()])
            ->header('ETag', $etag)
            ->header('Cache-Control', 'no-cache');
    }
}
