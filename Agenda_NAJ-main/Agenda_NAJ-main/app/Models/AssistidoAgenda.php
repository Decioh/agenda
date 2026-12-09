<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AssistidoAgenda extends Model
{
    use HasFactory;

    protected $table = 'assistido_agendas';

    protected $fillable = [
        'agenda_id',
        'assistido_id',
        'nome_assistido',
    ];

    public function assistido()
    {
        return $this->belongsTo(Assistido::class, 'assistido_id');
    }

    public function agenda()
    {
        return $this->belongsTo(Agenda::class, 'agenda_id');
    }
}
