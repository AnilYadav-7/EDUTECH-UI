import { CommonModule, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router, RouterModule } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { NavigationService } from 'src/app/core/services/navigationservice/navigation.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule,
  ],
})
export class LoginComponent {
  hidePassword = true;
  isSubmitting = false;
  loginForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private tokenService: TokenService,
    private snackBar: MatSnackBar,
    private location: Location,
    private navigationService: NavigationService
  ) {
    this.loginForm = this.fb.group({
      identifier: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.snackBar.open('Please fill in all required fields correctly.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
      return;
    }

    const identifier = this.loginForm.get('identifier')?.value?.trim() ?? '';
    const password = this.loginForm.get('password')?.value ?? '';
    const credentials = this.buildLoginPayload(identifier, password);
    this.isSubmitting = true;

    this.authService
      .login(credentials)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response) => {
          const session = this.authService.extractAuthSession(response);
          if (!session.accessToken || !session.refreshToken) {
            this.snackBar.open('Login response is missing access/refresh tokens.', 'Close', {
              duration: 4000,
              panelClass: ['error-snackbar'],
            });
            return;
          }

          this.tokenService.storeTokens(session.accessToken, session.refreshToken);
          this.navigationService.navigateBasedOnRole();
        },
        error: (error: HttpErrorResponse) => this.handleLoginError(error),
      });
  }

  private buildLoginPayload(identifier: string, password: string): {
    username?: string;
    email?: string;
    mobileNo?: string;
    password: string;
  } {
    const value = identifier.trim();

    if (/^\d{10}$/.test(value)) {
      return { mobileNo: value, password };
    }

    if (value.includes('@')) {
      return { email: value, password };
    }

    return { username: value, password };
  }

  private handleLoginError(error: HttpErrorResponse): void {
    const message =
      error.error?.message || error.message || 'Unable to sign in right now. Please try again.';

    this.snackBar.open(message, 'Close', {
      duration: 3500,
      panelClass: ['error-snackbar'],
    });
  }

  ForgotPassword(): void {
    this.router.navigate(['/forgot-password']);
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  passwordLengthError(): boolean {
    const passwordControl = this.loginForm.get('password');
    return !!passwordControl && passwordControl.touched && passwordControl.hasError('minlength');
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateBack(): void {
    this.location.back();
  }
}
