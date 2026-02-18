import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, NgZone } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { NavigationService } from 'src/app/core/services/navigationservice/navigation.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { LoginToDiffAccPopupComponent } from './login-to-diff-acc-popup/login-to-diff-acc-popup.component';

@Component({
  selector: 'app-login-main',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    MatButtonModule,
    MatSnackBarModule,
  ],
  templateUrl: './login-main.component.html',
  styleUrl: './login-main.component.scss',
})
export class LoginMainComponent implements AfterViewInit {
  private latestGoogleToken: string | null = null;

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private ngZone: NgZone,
    private tokenService: TokenService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private navigationService: NavigationService
  ) {}

  ngAfterViewInit(): void {
    this.initializeGoogleButton();
  }

  private initializeGoogleButton(): void {
    if (!google?.accounts?.id) {
      return;
    }

    google.accounts.id.initialize({
      client_id: '282387866257-nkoqplsvhptndjn1e8spi3aaio7vkr3g.apps.googleusercontent.com',
      callback: this.handleCredentialResponse.bind(this),
    });

    google.accounts.id.renderButton(
      document.getElementById('google-signin-button'),
      { theme: 'outline', size: 'large', width: 320 }
    );
  }

  private resolveErrorMessage(error: any): string {
    return error?.error?.message || error?.message || 'Request failed.';
  }

  handleCredentialResponse(response: any): void {
    this.latestGoogleToken = response?.credential || null;
    if (!this.latestGoogleToken) {
      this.snackBar.open('Google token was not received. Please try again.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
      return;
    }
    this.sendGoogleTokenToBackend(this.latestGoogleToken);
  }

  sendGoogleTokenToBackend(token: string): void {
    this.authService.googleLogin(token).subscribe({
      next: (response: any) => {
        const session = this.authService.extractAuthSession(response);

        if (!session.accessToken || !session.refreshToken) {
          this.snackBar.open('Google login succeeded but token payload is incomplete.', 'Close', {
            duration: 3800,
            panelClass: ['error-snackbar'],
          });
          return;
        }

        this.tokenService.storeTokens(session.accessToken, session.refreshToken);
        this.snackBar.open(response?.message || 'Google login successful.', 'Close', {
          duration: 2600,
        });
        this.ngZone.run(() => this.navigationService.navigateBasedOnRole());
      },
      error: (error: HttpErrorResponse) => {
        this.snackBar.open(this.resolveErrorMessage(error), 'Close', {
          duration: 3600,
          panelClass: ['error-snackbar'],
        });
      },
    });
  }

  LogInToDifferentAccount(): void {
    this.dialog.open(LoginToDiffAccPopupComponent);
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }
}
