<?php

use App\Http\Controllers\Api\SnapshotController;
use Illuminate\Support\Facades\Route;

Route::get('v1/snapshot', SnapshotController::class)
    ->middleware('throttle:60,1')
    ->name('api.snapshot');
