// Pipes change how a value looks on the page, without changing the value.
import { Pipe, PipeTransform } from '@angular/core';

// 12000 | rupees   gives   Rs 12,000
@Pipe({ name: 'rupees' })
export class RupeesPipe implements PipeTransform {
  transform(amount: number): string {
    return `Rs ${amount.toLocaleString('en-PK')}`;
  }
}

// '2026-12' | monthName          gives   December 2026
// '2026-12' | monthName:'short'  gives   Dec
@Pipe({ name: 'monthName' })
export class MonthNamePipe implements PipeTransform {
  transform(month: string, size: 'long' | 'short' = 'long'): string {
    const [year, monthNumber] = month.split('-').map(Number);
    const date = new Date(year, monthNumber - 1, 1);
    return size === 'short'
      ? date.toLocaleDateString('en-GB', { month: 'short' })
      : date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
}
