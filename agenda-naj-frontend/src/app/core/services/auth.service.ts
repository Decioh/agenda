import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models';

const TOKEN_KEY = 'agenda_naj_token';
const USER_KEY = 'agenda_naj_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private readonly userSignal = signal<User | null>(this.readStoredUser());

  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null || this.getToken() !== null);
  readonly isMediador = computed(() => String(this.userSignal()?.user_type ?? '') === '1');

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(payload: LoginRequest): Observable<User> {
    const start$ =
      environment.authMode === 'cookie'
        ? this.http.get<void>(`${this.rootOrigin()}/sanctum/csrf-cookie`)
        : of(void 0);

    return start$.pipe(
      switchMap(() => this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload)),
      tap((res) => this.persistSession(res)),
      map((res) => res.user),
    );
  }

  register(payload: RegisterRequest): Observable<User> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, payload).pipe(
      tap((res) => this.persistSession(res)),
      map((res) => res.user),
    );
  }

  fetchCurrentUser(): Observable<User | null> {
    return this.http.get<User>(`${this.apiUrl}/auth/me`).pipe(
      tap((user) => {
        this.userSignal.set(user);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      }),
      catchError(() => {
        this.clearSession();
        return of(null);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/logout`, {}).pipe(
      catchError(() => of(void 0)),
      tap(() => this.clearSession()),
    );
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSignal.set(null);
  }

  private persistSession(res: AuthResponse): void {
    if (res.token) {
      localStorage.setItem(TOKEN_KEY, res.token);
    }
    this.userSignal.set(res.user);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  }

  private readStoredUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  private rootOrigin(): string {
    return this.apiUrl.replace(/\/api\/?$/, '');
  }
}
