import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TokenService } from '../tokenservice/token.service';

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
      // Temporary no-role mode: route every authenticated user to a shared entry dashboard.
      this.router.navigate(['/admin-layout/admin-dashboard']);
    } else {
      this.snackBar.open('Unauthorized access.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
      this.router.navigate(['/login']);
    }
  }
}
