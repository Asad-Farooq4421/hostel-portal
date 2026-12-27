// Part 1: Rooms, fees and statistics
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Building } from '../../components/building/building';
import { Application, Room } from '../../models/models';
import { MessageService } from '../../services/message.service';
import { RoomForm, RoomService } from '../../services/room.service';

function emptyForm(): RoomForm {
  return { roomNumber: '', block: 'A', floor: 1, capacity: 2, monthlyRent: 16000, hasAC: false };
}

@Component({
  selector: 'app-manage-rooms',
  imports: [FormsModule, Building],
  templateUrl: './manage-rooms.html',
  styleUrl: './manage-rooms.css'
})
export class ManageRooms implements OnInit {
  private roomService = inject(RoomService);
  private messages = inject(MessageService);
  private route = inject(ActivatedRoute);

  rooms = signal<Room[]>([]);
  selected = signal<Room | null>(null); // null means the form adds a new room
  residents = signal<Application[]>([]);
  form = signal<RoomForm>(emptyForm());
  saving = signal(false);

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.load(() => {
      // The dashboard can open this page with ?room=A-101
      const number = this.route.snapshot.queryParamMap.get('room');
      const room = this.rooms().find((item) => item.roomNumber === number);
      if (room) this.select(room);
    });
  }

  load(afterwards?: () => void): void {
    this.roomService.getRooms().subscribe({
      next: (response) => {
        this.rooms.set(response.data);
        afterwards?.();
      },
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
      }
    });
  }

  select(room: Room): void {
    this.selected.set(room);
    this.residents.set([]);
    // Copy the values, so typing in the form does not change the building.
    const { roomNumber, block, floor, capacity, monthlyRent, hasAC } = room;
    this.form.set({ roomNumber, block, floor, capacity, monthlyRent, hasAC });

    this.roomService.getResidents(room._id).subscribe({
      next: (response) => {
        // Ignore the answer if the warden has already clicked another room.
        if (this.selected()?._id === room._id) this.residents.set(response.data);
      },
      error: (err) => this.messages.error(err)
    });
  }

  startNew(): void {
    this.selected.set(null);
    this.form.set(emptyForm());
  }

  save(): void {
    const room = this.selected();
    const request = room
      ? this.roomService.updateRoom(room._id, this.form())
      : this.roomService.createRoom(this.form());

    this.saving.set(true);
    request.subscribe({
      next: (response) => {
        this.saving.set(false);
        this.messages.success(`Room ${response.data.roomNumber} saved`);
        this.load();
        this.select(response.data);
      },
      error: (err) => {
        this.saving.set(false);
        this.messages.error(err);
      }
    });
  }

  async remove(room: Room): Promise<void> {
    const sure = await this.messages.ask(`Delete room ${room.roomNumber}? This cannot be undone.`, 'Delete room');
    if (!sure) return;

    this.roomService.deleteRoom(room._id).subscribe({
      next: () => {
        this.messages.success(`Room ${room.roomNumber} deleted`);
        this.startNew();
        this.load();
      },
      error: (err) => this.messages.error(err)
    });
  }
}
