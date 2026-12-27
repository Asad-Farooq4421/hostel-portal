// Part 2: Login and roles
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { errorText } from '../../services/message.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: '../login/login.css'
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);

  form = { name: '', email: '', password: '', registrationNo: '', phone: '' };
  error = signal('');
  loading = signal(false);
  windows = [1, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1];

  register(): void {
    this.error.set('');
    this.loading.set(true);

    this.auth.register(this.form).subscribe({
      next: () => this.router.navigate(['/student/find-room']),
      error: (err) => {
        this.error.set(errorText(err));
        this.loading.set(false);
      }
    });
  }
}
