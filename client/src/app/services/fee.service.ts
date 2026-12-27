// Part 1: Rooms, fees and statistics
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Fee } from '../models/models';

@Injectable({ providedIn: 'root' })
export class FeeService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/fees`;

  // The backend sends a student their own fees, and the warden everyone's.
  getFees(): Observable<ApiResponse<Fee[]>> {
    return this.http.get<ApiResponse<Fee[]>>(this.url);
  }

  createFee(studentId: string, month: string, amount: number | null): Observable<ApiResponse<Fee>> {
    return this.http.post<ApiResponse<Fee>>(this.url, { studentId, month, amount });
  }

  markPaid(id: string): Observable<ApiResponse<Fee>> {
    return this.http.put<ApiResponse<Fee>>(`${this.url}/${id}/pay`, {});
  }

  deleteFee(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }
}
