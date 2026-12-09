/** 1 = Mediador, 2 = Usuário NAJ (migration create_users_table). */
export type UserType = '1' | '2';

/** 1 = Ativo, 2 = Inativo (migration create_users_table). */
export type UserStatus = '1' | '2';

export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  telefone: string;
  cpf: string;
  status: UserStatus;
  user_type: UserType;
  current_team_id?: number | null;
  profile_photo_path?: string | null;
  profile_photo_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  cpf: string;
  telefone: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
}
