<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAgendaLoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $dias = $this->input('dias');

        if (! is_array($dias)) {
            $map = [
                'dom' => 0,
                'seg' => 1,
                'ter' => 2,
                'qua' => 3,
                'qui' => 4,
                'sex' => 5,
                'sab' => 6,
            ];
            $dias = [];
            foreach ($map as $key => $dayIndex) {
                if ($this->has($key) && $this->input($key) !== null && $this->input($key) !== false) {
                    $dias[] = $dayIndex;
                }
            }
        }

        $this->merge([
            'dias' => array_values(array_unique(array_map('intval', $dias))),
        ]);
    }

    public function rules(): array
    {
        return [
            'start' => ['required', 'date'],
            'fim' => ['required', 'date', 'after_or_equal:start'],
            'dur' => ['required', 'integer', 'min:1', 'max:60'],
            'vagas' => ['required', 'integer', 'min:1', 'max:40'],
            'vag_h' => ['required', 'integer', 'min:1', 'max:40'],
            'dias' => ['required', 'array', 'min:1'],
            'dias.*' => ['integer', 'between:0,6'],
        ];
    }
}
