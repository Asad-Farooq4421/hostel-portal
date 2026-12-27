// Part 3: Applications and allotment
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Application, ApplicationStatus, Room } from '../../models/models';
import { ApplicationService } from '../../services/application.service';
import { MessageService } from '../../services/message.service';
import { RoomService } from '../../services/room.service';

@Component({
  selector: 'app-manage-applications',
  imports: [DatePipe, FormsModule],
  templateUrl: './manage-applications.html',
  styleUrl: './manage-applications.css'
})
export class ManageApplications implements OnInit {
  private applicationService = inject(ApplicationService);
  private roomService = inject(RoomService);
  private messages = inject(MessageService);
  private route = inject(ActivatedRoute);

  readonly statuses: ApplicationStatus[] = ['Pending', 'Approved', 'Checked In', 'Checked Out', 'Rejected'];

  applications = signal<Application[]>([]);
  rooms = signal<Room[]>([]);
  status = signal<ApplicationStatus>('Pending');
  loading = signal(true);
  busy = signal(false);

  // The application being decided on, and the warden's choices for it
  opened = signal<Application | null>(null);
  roomId = '';
  remark = '';

  shown = computed(() => this.applications().filter((item) => item.status === this.status()));
  freeRooms = computed(() => this.rooms().filter((room) => room.freeBeds > 0));

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    // The dashboard can open this page with ?status=Approved
    const status = this.route.snapshot.queryParamMap.get('status') as ApplicationStatus;
    if (this.statuses.includes(status)) this.status.set(status);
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
    this.roomService.getRooms().subscribe({
      next: (response) => this.rooms.set(response.data),
      error: (err) => this.messages.error(err)
    });
  }

  countOf(status: ApplicationStatus): number {
    return this.applications().filter((item) => item.status === status).length;
  }

  open(application: Application): void {
    this.opened.set(application);
    this.remark = '';
    // Start with the room the student asked for, if it still has a free bed.
    const stillFree = this.freeRooms().some((room) => room._id === application.room._id);
    this.roomId = stillFree ? application.room._id : '';
  }

  approve(application: Application): void {
    this.changeStatus(application, 'Approved', { roomId: this.roomId, remark: this.remark });
  }

  reject(application: Application): void {
    this.changeStatus(application, 'Rejected', { remark: this.remark });
  }

  checkIn(application: Application): void {
    this.changeStatus(application, 'Checked In');
  }

  async checkOut(application: Application): Promise<void> {
    const sure = await this.messages.ask(
      `Check ${application.student.name} out of room ${application.room.roomNumber}? The bed becomes free.`,
      'Check out'
    );
    if (sure) this.changeStatus(application, 'Checked Out');
  }

  private changeStatus(
    application: Application,
    status: ApplicationStatus,
    extra: { roomId?: string; remark?: string } = {}
  ): void {
    this.busy.set(true);
    this.applicationService.changeStatus(application._id, status, extra).subscribe({
      next: () => {
        this.messages.success(`${application.student.name}: ${status.toLowerCase()}`);
        this.finish();
      },
      error: (err) => {
        this.messages.error(err);
        this.finish();
      }
    });
  }

  // Close the form and get fresh data, so free beds are always correct.
  private finish(): void {
    this.busy.set(false);
    this.opened.set(null);
    this.load();
  }
}
