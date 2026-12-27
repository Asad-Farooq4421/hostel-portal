// Which page opens for which address.
// loadComponent downloads a page only when it is opened (lazy loading).
import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './guards/role.guard';

export const routes: Routes = [
  // Part 2: Login and roles
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./pages/register/register').then((m) => m.Register) },

  // Student pages
  {
    path: 'student',
    canActivate: [roleGuard('student')],
    children: [
      { path: 'my-room', loadComponent: () => import('./pages/my-room/my-room').then((m) => m.MyRoom) }, // Part 3
      { path: 'find-room', loadComponent: () => import('./pages/find-room/find-room').then((m) => m.FindRoom) }, // Part 3
      { path: 'fees', loadComponent: () => import('./pages/my-fees/my-fees').then((m) => m.MyFees) }, // Part 1
      { path: '', pathMatch: 'full', redirectTo: 'my-room' }
    ]
  },

  // Warden pages
  {
    path: 'warden',
    canActivate: [roleGuard('warden')],
    children: [
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard) }, // Part 1
      { path: 'applications', loadComponent: () => import('./pages/manage-applications/manage-applications').then((m) => m.ManageApplications) }, // Part 3
      { path: 'rooms', loadComponent: () => import('./pages/manage-rooms/manage-rooms').then((m) => m.ManageRooms) }, // Part 1
      { path: 'fees', loadComponent: () => import('./pages/manage-fees/manage-fees').then((m) => m.ManageFees) }, // Part 1
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
