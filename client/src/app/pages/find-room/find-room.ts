// Part 3: Applications and allotment
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Building } from '../../components/building/building';
import { Application, Room } from '../../models/models';
import { RupeesPipe } from '../../pipes/pipes';
import { ApplicationService } from '../../services/application.service';
import { MessageService } from '../../services/message.service';
import { RoomService } from '../../services/room.service';

@Component({
  selector: 'app-find-room',
  imports: [FormsModule, RouterLink, Building, RupeesPipe],
  templateUrl: './find-room.html',
  styleUrl: './find-room.css'
})
export class FindRoom implements OnInit {
  private roomService = inject(RoomService);
  private applicationService = inject(ApplicationService);
  private messages = inject(MessageService);
  private router = inject(Router);

  rooms = signal<Room[]>([]);
  selected = signal<Room | null>(null);
  activeApplication = signal<Application | null>(null);
  sending = signal(false);
  note = '';

  // Filters
  beds = signal('any');
  maxRent = signal('any');
  onlyAC = signal(false);

  matches = computed(() =>
    this.rooms().filter(
      (room) =>
        room.freeBeds > 0 &&
        (this.beds() === 'any' || room.capacity === Number(this.beds())) &&
        (this.maxRent() === 'any' || room.monthlyRent <= Number(this.maxRent())) &&
        (!this.onlyAC() || room.hasAC)
    )
  );

  // Rooms that do not match are faded in the building, not hidden.
  dimmedIds = computed(() => {
    const matchIds = this.matches().map((room) => room._id);
    return this.rooms().map((room) => room._id).filter((id) => !matchIds.includes(id));
  });

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.loadRooms();
    this.applicationService.getApplications().subscribe({
      next: (response) => this.activeApplication.set(response.data.find((item) => item.isActive) || null),
      error: (err) => this.messages.error(err)
    });
  }

  loadRooms(): void {
    this.roomService.getRooms().subscribe({
      next: (response) => this.rooms.set(response.data),
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
      }
    });
  }

  apply(room: Room): void {
    this.sending.set(true);
    this.applicationService.apply(room._id, this.note).subscribe({
      next: () => {
        this.messages.success(`Applied for room ${room.roomNumber}`);
        this.router.navigate(['/student/my-room']);
      },
      error: (err) => {
        this.messages.error(err);
        this.sending.set(false);
        this.selected.set(null);
        this.loadRooms(); // the room may have been filled in the meantime
      }
    });
  }
}
