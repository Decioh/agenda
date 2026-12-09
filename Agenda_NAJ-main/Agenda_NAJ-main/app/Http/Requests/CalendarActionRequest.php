<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CalendarActionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:add,update,delete'],
            'id' => ['required_if:type,update,delete', 'nullable', 'integer', 'exists:agendas,id'],
            'assistido_id' => ['nullable', 'integer', 'exists:assistidos,id'],
            'start' => ['required_if:type,add,update', 'nullable', 'date'],
            'end' => ['required_if:type,add,update', 'nullable', 'date', 'after_or_equal:start'],
        ];
    }
}
