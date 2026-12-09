<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarActionRequest;
use App\Models\Agenda;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CalendarioController extends Controller
{
    private const DIAS_SEMANA = [
        'Domingo',
        'Segunda-feira',
        'Terça-feira',
        'Quarta-feira',
        'Quinta-feira',
        'Sexta-feira',
        'Sábado',
    ];

    public function index(Request $request): JsonResponse
    {
        $query = Agenda::query()->orderBy('start', 'asc');

        if ($request->filled('start')) {
            $query->whereDate('start', '>=', (string) $request->query('start'));
        }
        if ($request->filled('end')) {
            $query->whereDate('end', '<=', (string) $request->query('end'));
        }

        return response()->json($query->get(['id', 'assistido_id', 'start', 'end']));
    }

    public function action(CalendarActionRequest $request): JsonResponse
    {
        $data = $request->validated();

        if ($data['type'] === 'add') {
            $start = Carbon::parse($data['start']);
            $end = Carbon::parse($data['end']);

            $event = Agenda::create([
                'assistido_id' => $data['assistido_id'] ?? null,
                'start' => $start->format('Y-m-d H:i:s'),
                'end' => $end->format('Y-m-d H:i:s'),
                'dia' => self::DIAS_SEMANA[$start->dayOfWeek],
                'dur' => max(1, $start->diffInMinutes($end)),
                'vag_h' => 1,
                'Status' => isset($data['assistido_id']) ? 1 : 0,
                'user_id' => $request->user()->id,
            ]);

            return response()->json($event->only(['id', 'assistido_id', 'start', 'end']), 201);
        }

        $event = Agenda::findOrFail($data['id']);

        if ($data['type'] === 'update') {
            $start = Carbon::parse($data['start']);
            $end = Carbon::parse($data['end']);

            $event->update([
                'assistido_id' => array_key_exists('assistido_id', $data)
                    ? $data['assistido_id']
                    : $event->assistido_id,
                'start' => $start->format('Y-m-d H:i:s'),
                'end' => $end->format('Y-m-d H:i:s'),
                'dia' => self::DIAS_SEMANA[$start->dayOfWeek],
                'dur' => max(1, $start->diffInMinutes($end)),
            ]);

            return response()->json($event->fresh()->only(['id', 'assistido_id', 'start', 'end']));
        }

        $event->delete();

        return response()->json(['deleted' => true]);
    }
}
