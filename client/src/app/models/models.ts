// The shape of the data we get from the backend.
// TypeScript uses these to warn us about typing mistakes.

export type Role = 'student' | 'warden';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  registrationNo?: string;
}

export interface Room {
  _id: string;
  roomNumber: string;
  block: 'A' | 'B';
  floor: number;
  capacity: number;
  occupied: number;
  freeBeds: number;
  monthlyRent: number;
  hasAC: boolean;
}

export interface StudentInfo {
  _id: string;
  name: string;
  registrationNo: string;
  phone?: string;
}

export type ApplicationStatus = 'Pending' | 'Approved' | 'Checked In' | 'Checked Out' | 'Rejected';

export interface Application {
  _id: string;
  student: StudentInfo;
  room: Room;
  status: ApplicationStatus;
  isActive: boolean;
  note: string;
  wardenRemark: string;
  history: { status: ApplicationStatus; at: string }[];
  createdAt: string;
}

export interface Fee {
  _id: string;
  student: StudentInfo;
  room: { _id: string; roomNumber: string };
  month: string; // "2026-12"
  amount: number;
  status: 'Unpaid' | 'Paid';
  paidAt: string | null;
}

export interface Stats {
  bedsByBlock: { block: string; rooms: number; beds: number; occupied: number }[];
  applicationsByStatus: { status: ApplicationStatus; count: number }[];
  feesByMonth: { month: string; paid: number; unpaid: number }[];
  totalUnpaid: number;
  topUnpaid: { name: string; registrationNo: string; owed: number; months: number }[];
}

// Every reply from the backend is wrapped like this.
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}
