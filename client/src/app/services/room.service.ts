// Part 1: Rooms, fees and statistics
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Application, Room } from '../models/models';

export interface RoomForm {
  roomNumber: string;
  block: 'A' | 'B';
  floor: number;
  capacity: number;
  monthlyRent: number;
  hasAC: boolean;
}

@Injectable({ providedIn: 'root' })
export class RoomService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/rooms`;

  getRooms(): Observable<ApiResponse<Room[]>> {
    return this.http.get<ApiResponse<Room[]>>(this.url);
  }

  getResidents(roomId: string): Observable<ApiResponse<Application[]>> {
    return this.http.get<ApiResponse<Application[]>>(`${this.url}/${roomId}/residents`);
  }

  createRoom(form: RoomForm): Observable<ApiResponse<Room>> {
    return this.http.post<ApiResponse<Room>>(this.url, form);
  }

  updateRoom(id: string, form: RoomForm): Observable<ApiResponse<Room>> {
    return this.http.put<ApiResponse<Room>>(`${this.url}/${id}`, form);
  }

  deleteRoom(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }
}
