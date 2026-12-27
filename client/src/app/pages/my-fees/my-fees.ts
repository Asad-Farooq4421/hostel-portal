// Part 1: Rooms, fees and statistics
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Fee } from '../../models/models';
import { MonthNamePipe, RupeesPipe } from '../../pipes/pipes';
import { FeeService } from '../../services/fee.service';
import { MessageService } from '../../services/message.service';

@Component({
  selector: 'app-my-fees',
  imports: [DatePipe, MonthNamePipe, RupeesPipe],
  templateUrl: './my-fees.html'
})
export class MyFees implements OnInit {
  private feeService = inject(FeeService);
  private messages = inject(MessageService);

  fees = signal<Fee[]>([]);
  loading = signal(true);

  totalUnpaid = computed(() =>
    this.fees()
      .filter((fee) => fee.status === 'Unpaid')
      .reduce((total, fee) => total + fee.amount, 0)
  );

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.feeService.getFees().subscribe({
      next: (response) => {
        this.fees.set(response.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }
}
