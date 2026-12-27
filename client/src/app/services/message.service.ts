// Shows a short message at the bottom of the screen, and "are you sure?" questions.
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export interface Question {
  text: string;
  yesLabel: string;
  answer: (yes: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class MessageService {
  message = signal<{ text: string; isError: boolean } | null>(null);
  question = signal<Question | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  success(text: string): void {
    this.show(text, false);
  }

  // Takes the error sent by the backend and shows its text.
  error(err: HttpErrorResponse): void {
    this.show(errorText(err), true);
  }

  // Usage: if (await this.messages.ask('Delete room A-101?', 'Delete room')) { ... }
  ask(text: string, yesLabel: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.question.set({
        text,
        yesLabel,
        answer: (yes) => {
          this.question.set(null);
          resolve(yes);
        }
      });
      // Move the keyboard to the first button, once the question is on the page.
      setTimeout(() => document.querySelector<HTMLElement>('.question button')?.focus());
    });
  }

  private show(text: string, isError: boolean): void {
    clearTimeout(this.timer);
    this.message.set({ text, isError });
    this.timer = setTimeout(() => this.message.set(null), isError ? 7000 : 4000);
  }
}

export function errorText(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Cannot reach the server. Check that the backend is running.';
  return err.error?.error || 'Something went wrong. Try again.';
}
