<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAssistidoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'cpf' => preg_replace('/\D+/', '', (string) $this->input('cpf', '')),
            'telefone' => preg_replace('/\D+/', '', (string) $this->input('telefone', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'nome' => ['required', 'string', 'max:255'],
            'nasc' => ['nullable', 'date'],
            'cpf' => ['required', 'digits:11'],
            'email' => ['required', 'email', 'max:45'],
            'telefone' => ['required', 'digits_between:10,11'],
        ];
    }
}
