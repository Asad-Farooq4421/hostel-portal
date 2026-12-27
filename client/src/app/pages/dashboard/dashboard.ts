// Part 1: Rooms, fees and statistics
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Building } from '../../components/building/building';
import { Room, Stats } from '../../models/models';
import { MonthNamePipe, RupeesPipe } from '../../pipes/pipes';
import { MessageService } from '../../services/message.service';
import { RoomService } from '../../services/room.service';
import { StatsService } from '../../services/stats.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Building, MonthNamePipe, RupeesPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private statsService = inject(StatsService);
  private roomService = inject(RoomService);
  private messages = inject(MessageService);
  private router = inject(Router);

  stats = signal<Stats | null>(null);
  rooms = signal<Room[]>([]);

  // The backend gives numbers per block. Here we add the blocks together.
  totalBeds = computed(() => this.stats()?.bedsByBlock.reduce((sum, block) => sum + block.beds, 0) ?? 0);
  takenBeds = computed(() => this.stats()?.bedsByBlock.reduce((sum, block) => sum + block.occupied, 0) ?? 0);

  pending = computed(() => this.countOf('Pending'));
  approved = computed(() => this.countOf('Approved'));

  // The tallest bar in the chart is 100% high. Others are compared with it.
  highestMonth = computed(() =>
    Math.max(1, ...(this.stats()?.feesByMonth.map((month) => month.paid + month.unpaid) ?? []))
  );

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.statsService.getStats().subscribe({
      next: (response) => this.stats.set(response.data),
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
      }
    });
    this.roomService.getRooms().subscribe({
      next: (response) => this.rooms.set(response.data),
      error: (err) => this.messages.error(err)
    });
  }

  heightOf(amount: number): number {
    return (amount / this.highestMonth()) * 100;
  }

  openRoom(room: Room): void {
    this.router.navigate(['/warden/rooms'], { queryParams: { room: room.roomNumber } });
  }

  private countOf(status: string): number {
    return this.stats()?.applicationsByStatus.find((item) => item.status === status)?.count ?? 0;
  }
}
