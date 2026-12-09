import { HttpClient, HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

interface Session { token: string; expiresAt: string; name: string; email: string; }
const KEY = 'duoprime.admin';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private session = signal<Session | null>(this.load());

  readonly isLoggedIn = computed(() => {
    const s = this.session();
    return !!s && new Date(s.expiresAt).getTime() > Date.now();
  });
  readonly name = computed(() => this.session()?.name ?? '');
  get token() { return this.isLoggedIn() ? this.session()!.token : null; }

  login(email: string, password: string) {
    return this.http.post<Session>('/api/auth/login', { email, password }).pipe(
      tap((s) => { localStorage.setItem(KEY, JSON.stringify(s)); this.session.set(s); }),
    );
  }

  logout(redirect = true) {
    localStorage.removeItem(KEY);
    this.session.set(null);
    if (redirect) this.router.navigate(['/admin/login']);
  }

  private load(): Session | null {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isAdminCall = req.url.startsWith('/api/admin') || req.url.startsWith('/api/auth/change-password');
  const token = isAdminCall ? auth.token : null;
  const r = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(r).pipe(
    catchError((e: HttpErrorResponse) => {
      if (isAdminCall && e.status === 401) auth.logout();
      return throwError(() => e);
    }),
  );
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/admin/login']);
};
