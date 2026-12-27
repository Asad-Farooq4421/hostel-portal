// Part 2: Login and roles
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginResponse, User } from '../models/models';

// sessionStorage belongs to one browser tab. So a student can be logged in
// in one tab and the warden in another, without mixing up.
const TOKEN_KEY = 'hostel_token';
const USER_KEY = 'hostel_user';

export interface RegisterForm {
  name: string;
  email: string;
  password: string;
  registrationNo: string;
  phone: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  // A signal holds a value. When it changes, the page updates by itself.
  currentUser = signal<User | null>(this.readSavedUser());

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  register(form: RegisterForm): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/register`, form)
      .pipe(tap((response) => this.saveSession(response)));
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  // The first page to show after login depends on the role.
  homePage(): string {
    return this.currentUser()?.role === 'warden' ? '/warden/dashboard' : '/student/my-room';
  }

  private saveSession(response: LoginResponse): void {
    sessionStorage.setItem(TOKEN_KEY, response.token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.currentUser.set(response.user);
  }

  // Keeps the user logged in after the page is refreshed.
  private readSavedUser(): User | null {
    try {
      return JSON.parse(sessionStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  }
}
