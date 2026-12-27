// Part 3: Applications and allotment
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusSteps } from '../../components/status-steps/status-steps';
import { Application } from '../../models/models';
import { RupeesPipe } from '../../pipes/pipes';
import { ApplicationService } from '../../services/application.service';
import { AuthService } from '../../services/auth.service';
import { MessageService } from '../../services/message.service';

@Component({
  selector: 'app-my-room',
  imports: [DatePipe, RouterLink, StatusSteps, RupeesPipe],
  templateUrl: './my-room.html',
  styleUrl: './my-room.css'
})
export class MyRoom implements OnInit {
  private applicationService = inject(ApplicationService);
  private messages = inject(MessageService);
  user = inject(AuthService).currentUser;

  applications = signal<Application[]>([]);
  loading = signal(true);

  // A student has at most one active application. The rest are history.
  active = computed(() => this.applications().find((application) => application.isActive));
  past = computed(() => this.applications().filter((application) => !application.isActive));

  headline = computed(() => {
    const application = this.active();
    if (!application) return 'You do not have a room yet';
    const room = application.room.roomNumber;
    if (application.status === 'Pending') return `You applied for room ${room}`;
    if (application.status === 'Approved') return `Room ${room} is yours`;
    return `You live in room ${room}`;
  });

  nextStep = computed(() => {
    switch (this.active()?.status) {
      case 'Pending': return 'The warden will approve or reject your application. You can cancel it until then.';
      case 'Approved': return 'Your bed is reserved. Visit the hostel office to check in and get your key.';
      case 'Checked In': return 'You are checked in. Your monthly fees are on the My fees page.';
      default: return 'Choose a room with a free bed and apply for it.';
    }
  });

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.applicationService.getApplications().subscribe({
      next: (response) => {
        this.applications.set(response.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }

  async cancel(application: Application): Promise<void> {
    const sure = await this.messages.ask(
      `Cancel your application for room ${application.room.roomNumber}?`,
      'Cancel application'
    );
    if (!sure) return;

    this.applicationService.cancel(application._id).subscribe({
      next: () => {
        this.messages.success('Application cancelled');
        this.load();
      },
      error: (err) => this.messages.error(err)
    });
  }
}
