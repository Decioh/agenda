<?php

use App\Http\Controllers\Api\AgendaController;
use App\Http\Controllers\Api\AssistidoController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CalendarioController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Assistidos
    Route::get('/assistidos', [AssistidoController::class, 'index']);
    Route::post('/assistidos', [AssistidoController::class, 'store']);
    Route::get('/assistidos/{assistido}', [AssistidoController::class, 'show']);
    Route::put('/assistidos/{assistido}', [AssistidoController::class, 'update']);
    Route::delete('/assistidos/{assistido}', [AssistidoController::class, 'destroy']);
    Route::post('/agendas/{agenda}/assistidos', [AssistidoController::class, 'storeForAgenda']);

    // Mediação (user_type === '1')
    Route::get('/mediacao/agendamentos', [AgendaController::class, 'listMediacao']);
    Route::post('/mediacao/agendas', [AgendaController::class, 'storeBatch']);
    Route::patch('/mediacao/agendamentos/{agenda}/status', [AgendaController::class, 'toggleStatus']);
    Route::delete('/mediacao/agendamentos/{agenda}', [AgendaController::class, 'destroy']);

    // Agendamento e partes
    Route::get('/assistidos/{assistido}/agendar', [AgendaController::class, 'listHorariosParaAssistido']);
    Route::post('/assistidos/{assistido}/agendar/{agenda}', [AgendaController::class, 'reservarHorario']);
    Route::patch('/agendas/{agenda}/info', [AgendaController::class, 'salvarInfo']);
    Route::get('/agendas/{agenda}/nova-parte', [AgendaController::class, 'buscarNovaParte']);
    Route::post('/agendas/{agenda}/partes/{assistido}', [AgendaController::class, 'vincularParte']);
    Route::delete('/assistidos/{assistido}/agendas/{agenda}', [AgendaController::class, 'removerParte']);

    // Calendário
    Route::get('/calendario', [CalendarioController::class, 'index']);
    Route::post('/calendario/action', [CalendarioController::class, 'action']);
});
