<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAssistidoRequest;
use App\Http\Requests\UpdateAssistidoRequest;
use App\Models\Agenda;
use App\Models\Assistido;
use App\Models\AssistidoAgenda;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Derivado de routes/web.php, create_assistidos_table e views Blade.
 * Lacuna explícita: app/Http/Controllers/AssistidoController.php original
 * não pôde ser lido no Drive (Entity not found); regras extras não foram inventadas.
 */
class AssistidoController extends Controller
{
    public function index(Request $request): JsonResponse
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

    public function show(Assistido $assistido): JsonResponse
    {
        $agendas = Agenda::query()
            ->where('assistido_id', $assistido->id)
            ->orderBy('start', 'asc')
            ->get();

        $agendaIds = $agendas->pluck('id');
        $partes = $agendaIds->isEmpty()
            ? collect()
            : AssistidoAgenda::query()->whereIn('agenda_id', $agendaIds)->get();

        return response()->json([
            'assistido' => $assistido,
            'agendas' => $agendas,
            'partes' => $partes,
        ]);
    }

    public function store(StoreAssistidoRequest $request): JsonResponse
    {
        $assistido = Assistido::create($request->validated());

        return response()->json($assistido, 201);
    }

    public function storeForAgenda(StoreAssistidoRequest $request, Agenda $agenda): JsonResponse
    {
        $assistido = Assistido::create($request->validated());

        AssistidoAgenda::create([
            'agenda_id' => $agenda->id,
            'assistido_id' => $assistido->id,
            'nome_assistido' => $assistido->nome,
        ]);

        return response()->json($assistido, 201);
    }

    public function update(UpdateAssistidoRequest $request, Assistido $assistido): JsonResponse
    {
        $assistido->update($request->validated());

        return response()->json($assistido->fresh());
    }

    public function destroy(Assistido $assistido): JsonResponse
    {
        $assistido->delete();

        return response()->json(null, 204);
    }
}
