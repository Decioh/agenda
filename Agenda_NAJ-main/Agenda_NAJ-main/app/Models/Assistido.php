<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Assistido extends Model
{
    use HasFactory;

    protected $table = 'assistidos';

    protected $fillable = [
        'nome',
        'nasc',
        'cpf',
        'email',
        'telefone',
    ];

    public function agenda()
    {
        return $this->hasMany(Agenda::class, 'assistido_id');
    }

    public function assistidoAgendas()
    {
        return $this->hasMany(AssistidoAgenda::class, 'assistido_id');
    }
}
