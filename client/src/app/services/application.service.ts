// Part 3: Applications and allotment
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Application, ApplicationStatus } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApplicationService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/applications`;

  // The backend sends a student their own applications, and the warden everyone's.
  getApplications(): Observable<ApiResponse<Application[]>> {
    return this.http.get<ApiResponse<Application[]>>(this.url);
  }

  apply(roomId: string, note: string): Observable<ApiResponse<Application>> {
    return this.http.post<ApiResponse<Application>>(this.url, { roomId, note });
  }

  cancel(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }

  // roomId is only needed when the warden allots a different room.
  changeStatus(
    id: string,
    status: ApplicationStatus,
    extra: { roomId?: string; remark?: string } = {}
  ): Observable<ApiResponse<Application>> {
    return this.http.put<ApiResponse<Application>>(`${this.url}/${id}/status`, { status, ...extra });
  }
}
