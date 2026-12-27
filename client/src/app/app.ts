// The outer frame of the website: the top bar, the current page, and messages.
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { MessageService } from './services/message.service';

const STUDENT_LINKS = [
  { label: 'My room', path: '/student/my-room' },
  { label: 'Find a room', path: '/student/find-room' },
  { label: 'My fees', path: '/student/fees' }
];

const WARDEN_LINKS = [
  { label: 'Dashboard', path: '/warden/dashboard' },
  { label: 'Applications', path: '/warden/applications' },
  { label: 'Rooms', path: '/warden/rooms' },
  { label: 'Fees', path: '/warden/fees' }
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  auth = inject(AuthService);
  messages = inject(MessageService);

  // computed() works out a value from a signal, and updates when it changes.
  links = computed(() => (this.auth.currentUser()?.role === 'warden' ? WARDEN_LINKS : STUDENT_LINKS));
}
