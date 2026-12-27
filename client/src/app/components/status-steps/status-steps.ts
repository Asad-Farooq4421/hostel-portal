// Part 3: Applications and allotment
// Shows how far an application has moved: Applied, Approved, Checked in, Checked out.
import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Application, ApplicationStatus } from '../../models/models';

const STEPS: { status: ApplicationStatus; label: string }[] = [
  { status: 'Pending', label: 'Applied' },
  { status: 'Approved', label: 'Approved' },
  { status: 'Checked In', label: 'Checked in' },
  { status: 'Checked Out', label: 'Checked out' }
];

@Component({
  selector: 'app-status-steps',
  imports: [DatePipe],
  templateUrl: './status-steps.html',
  styleUrl: './status-steps.css'
})
export class StatusSteps {
  application = input.required<Application>();

  // A step is done if the application's history has an entry for it.
  steps = computed(() =>
    STEPS.map((step) => ({
      label: step.label,
      doneAt: this.application().history.find((entry) => entry.status === step.status)?.at
    }))
  );
}
