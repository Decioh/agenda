<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAgendaLoteRequest;
use App\Http\Requests\UpdateAgendaInfoRequest;
use App\Models\Agenda;
use App\Models\Assistido;
use App\Models\AssistidoAgenda;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AgendaController extends Controller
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

    public function listMediacao(Request $request): JsonResponse
    {
        if (! $this->isMediador($request)) {
            return response()->json(['message' => 'Usuário não autorizado.'], 403);
        }

        $agendas = Agenda::with('assistido:id,nome')
            ->orderBy('start', 'asc')
            ->orderBy('vag_h', 'desc')
            ->get();

        return response()->json($agendas);
    }

    public function storeBatch(StoreAgendaLoteRequest $request): JsonResponse
    {
        if (! $this->isMediador($request)) {
            return response()->json(['message' => 'Usuário não autorizado.'], 403);
        }

        $data = $request->validated();
        $baseStart = Carbon::parse($data['start']);
        $limitDate = Carbon::parse($data['fim'])->startOfDay();
        $dur = (int) $data['dur'];
        $vagas = (int) $data['vagas'];
        $diasPermitidos = $data['dias'];
        $created = 0;

        for ($vagH = (int) $data['vag_h']; $vagH > 0; $vagH--) {
            $cursorDay = $baseStart->copy();

            while ($cursorDay->copy()->startOfDay()->lte($limitDate)) {
                $dowIndex = $cursorDay->dayOfWeek;

                if (in_array($dowIndex, $diasPermitidos, true)) {
                    $slotStart = $cursorDay->copy();

                    for ($i = 0; $i < $vagas; $i++) {
                        $slotEnd = $slotStart->copy()->addMinutes($dur);

                        Agenda::create([
                            'start' => $slotStart->format('Y-m-d H:i:s'),
                            'end' => $slotEnd->format('Y-m-d H:i:s'),
                            'dia' => self::DIAS_SEMANA[$dowIndex],
                            'dur' => $dur,
                            'vag_h' => $vagH,
                            'Status' => 0,
                            'user_id' => $request->user()->id,
                        ]);

                        $slotStart = $slotEnd;
                        $created++;
                    }
                }

                $cursorDay->addDay();
            }
        }

        return response()->json(['created' => $created], 201);
    }

    public function toggleStatus(Request $request, Agenda $agenda): JsonResponse
    {
        if (! $this->isMediador($request)) {
            return response()->json(['message' => 'Usuário não autorizado.'], 403);
        }

        if ((int) $agenda->Status === 1) {
            $agenda->Status = 2;
            $agenda->save();
        } elseif ((int) $agenda->Status === 2) {
            $agenda->Status = 1;
            $agenda->save();
        }

        return response()->json($agenda->fresh('assistido:id,nome'));
    }

    public function destroy(Request $request, Agenda $agenda): JsonResponse
    {
        if (! $this->isMediador($request)) {
            return response()->json(['message' => 'Usuário não autorizado.'], 403);
        }

        // Corrige o bug original: filtra por agendas.id e usa coluna Status (S maiúsculo).
        $agenda->update([
            'assistido_id' => null,
            'info' => null,
            'Status' => 0,
        ]);

        return response()->json(null, 204);
    }

    public function listHorariosParaAssistido(Assistido $assistido): JsonResponse
    {
        $agendas = Agenda::query()
            ->orderBy('start', 'asc')
            ->orderBy('vag_h', 'desc')
            ->paginate(350);

        return response()->json($agendas);
    }

    public function reservarHorario(Request $request, Assistido $assistido, Agenda $agenda): JsonResponse
    {
        // Coerente com create_users_table: 1 = Mediador (confirmado=2), 2 = Usuário NAJ (pendente=1).
        $status = $this->isMediador($request) ? 2 : 1;

        $agenda->assistido_id = $assistido->id;
        $agenda->Status = $status;
        $agenda->save();

        return response()->json($agenda->fresh('assistido:id,nome'));
    }

    public function salvarInfo(UpdateAgendaInfoRequest $request, Agenda $agenda): JsonResponse
    {
        $agenda->info = $request->validated('info');
        $agenda->save();

        return response()->json($agenda->fresh('assistido:id,nome'));
    }

    public function buscarNovaParte(Request $request, Agenda $agenda): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $query = Assistido::query()->orderBy('nome', 'asc');
        if ($search !== '') {
            $digits = preg_replace('/\D+/', '', $search);
            $query->where(function ($q) use ($search, $digits) {
                $q->where('nome', 'like', "%{$search}%")
                    ->orWhere('cpf', 'like', "%{$search}%");
                if ($digits !== '') {
                    $q->orWhere('cpf', 'like', "%{$digits}%");
                }
            });
        }

        return response()->json($query->paginate(20));
    }

    public function vincularParte(Agenda $agenda, Assistido $assistido): JsonResponse
    {
        $vinculo = AssistidoAgenda::firstOrCreate(
            [
                'agenda_id' => $agenda->id,
                'assistido_id' => $assistido->id,
            ],
            [
                'nome_assistido' => $assistido->nome,
            ]
        );

        return response()->json($vinculo, 201);
    }

    public function removerParte(Assistido $assistido, Agenda $agenda): JsonResponse
    {
        AssistidoAgenda::query()
            ->where('assistido_id', $assistido->id)
            ->where('agenda_id', $agenda->id)
            ->delete();

        return response()->json(null, 204);
    }

    private function isMediador(Request $request): bool
    {
        return (string) ($request->user()?->user_type ?? '') === '1';
    }
}
