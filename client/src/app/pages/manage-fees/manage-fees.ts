// Part 1: Rooms, fees and statistics
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Application, Fee } from '../../models/models';
import { MonthNamePipe, RupeesPipe } from '../../pipes/pipes';
import { ApplicationService } from '../../services/application.service';
import { FeeService } from '../../services/fee.service';
import { MessageService } from '../../services/message.service';

function thisMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

@Component({
  selector: 'app-manage-fees',
  imports: [DatePipe, FormsModule, MonthNamePipe, RupeesPipe],
  templateUrl: './manage-fees.html',
  styleUrl: './manage-fees.css'
})
export class ManageFees implements OnInit {
  private feeService = inject(FeeService);
  private applicationService = inject(ApplicationService);
  private messages = inject(MessageService);

  fees = signal<Fee[]>([]);
  residents = signal<Application[]>([]); // checked in students, for the dropdown
  loading = signal(true);
  busy = signal(false); // stops a double click from sending twice

  // Filters
  status = signal('Unpaid');
  month = signal('all');
  search = signal('');

  // Form for a new fee
  studentId = '';
  newMonth = thisMonth();
  amount: number | null = null;

  months = computed(() => [...new Set(this.fees().map((fee) => fee.month))]);

  shown = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.fees().filter(
      (fee) =>
        (this.status() === 'all' || fee.status === this.status()) &&
        (this.month() === 'all' || fee.month === this.month()) &&
        `${fee.student.name} ${fee.student.registrationNo}`.toLowerCase().includes(text)
    );
  });

  shownTotal = computed(() => this.shown().reduce((sum, fee) => sum + fee.amount, 0));

  failed = signal(false); // true when the data could not be loaded

  ngOnInit(): void {
    this.load();
    this.applicationService.getApplications().subscribe({
      next: (response) => this.residents.set(response.data.filter((item) => item.status === 'Checked In')),
      error: (err) => this.messages.error(err)
    });
  }

  load(): void {
    this.feeService.getFees().subscribe({
      next: (response) => {
        this.fees.set(response.data);
        this.loading.set(false);
        this.busy.set(false); // the list is fresh, buttons work again
      },
      error: (err) => {
        this.messages.error(err);
        this.failed.set(true);
        this.loading.set(false);
        this.busy.set(false); // the list is fresh, buttons work again
      }
    });
  }

  // Choosing a student fills in their room rent.
  chooseStudent(studentId: string): void {
    this.studentId = studentId;
    this.amount = this.residents().find((item) => item.student._id === studentId)?.room.monthlyRent ?? null;
  }

  add(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.feeService.createFee(this.studentId, this.newMonth, this.amount).subscribe({
      next: () => {
        this.messages.success('Fee added');
        this.studentId = '';
        this.amount = null;
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.messages.error(err);
      }
    });
  }

  markPaid(fee: Fee): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.feeService.markPaid(fee._id).subscribe({
      next: () => {
        this.messages.success(`${fee.student.name}: fee marked paid`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.messages.error(err);
      }
    });
  }

  async remove(fee: Fee): Promise<void> {
    const sure = await this.messages.ask(`Delete this fee for ${fee.student.name}?`, 'Delete fee');
    if (!sure) return;

    this.feeService.deleteFee(fee._id).subscribe({
      next: () => {
        this.messages.success('Fee deleted');
        this.load();
      },
      error: (err) => this.messages.error(err)
    });
  }
}
