<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'cpf' => ['required', 'digits:11'],
            'telefone' => ['required', 'digits_between:10,11'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ];
    }
}
