// Part 2: Login and roles
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { errorText } from '../../services/message.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = signal('');
  loading = signal(false);

  // Decoration only: which windows are lit in the picture (1 = lit)
  windows = [0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0];

  login(): void {
    this.error.set('');
    this.loading.set(true);

    // Nothing is sent until we subscribe to the Observable.
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate([this.auth.homePage()]),
      error: (err) => {
        this.error.set(errorText(err));
        this.loading.set(false);
      }
    });
  }
}
