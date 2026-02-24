import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TokenService } from '../tokenservice/token.service';
import { Role } from 'src/app/role/role.enum';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private tokenService: TokenService
  ) {}

  navigateBasedOnRole(): void {
    const hasToken = !!this.tokenService.getAccessToken();

    if (hasToken) {
      const role = this.tokenService.getUserRole();

      if (role === Role.Admin) {
        this.router.navigate(['/admin-layout/admin-dashboard']);
        return;
      }

      if (role === Role.Instructor) {
        this.router.navigate(['/instructor-layout']);
        return;
      }

      if (role === Role.User) {
        this.router.navigate(['/layout/dashboard']);
        return;
      }

      this.snackBar.open('Unable to determine user role. Please login again.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
      this.router.navigate(['/login']);
    } else {
      this.snackBar.open('Unauthorized access.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
      this.router.navigate(['/login']);
    }
  }
}
