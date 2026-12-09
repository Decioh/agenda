<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Agenda extends Model
{
    use HasFactory;

    protected $table = 'agendas';

    protected $fillable = [
        'start',
        'end',
        'dia',
        'dur',
        'vag_h',
        'info',
        'Status',
        'user_id',
        'assistido_id',
    ];

    protected $casts = [
        'Status' => 'integer',
        'dur' => 'integer',
        'vag_h' => 'integer',
        'user_id' => 'integer',
        'assistido_id' => 'integer',
    ];

    public function assistido()
    {
        return $this->belongsTo(Assistido::class, 'assistido_id');
    }

    public function assistidoAgenda()
    {
        return $this->hasMany(AssistidoAgenda::class, 'agenda_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
