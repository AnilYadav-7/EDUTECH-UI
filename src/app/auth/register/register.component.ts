import { CommonModule, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { NavigationService } from 'src/app/core/services/navigationservice/navigation.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { passwordMatchValidator } from './password-match.validator';

@Component({
  selector: 'app-register',
  standalone: true,
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
})
export class RegisterComponent {
  registerForm: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;
  passwordStrength = 0;
  isSubmitting = false;

  readonly roleOptions = [
    { label: 'Student', value: 'ROLE_USER' },
    { label: 'Instructor', value: 'ROLE_INSTRUCTOR' },
  ];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private location: Location,
    private authService: AuthService,
    private tokenService: TokenService,
    private navigationService: NavigationService,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group(
      {
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        username: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', [Validators.required, Validators.email]],
        mobileNo: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
        role: ['ROLE_USER'],
        password: [
          '',
          [
            Validators.required,
            Validators.minLength(8),
            Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).*$/),
          ],
        ],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordMatchValidator }
    );
  }

  onRegister(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.snackBar.open('Please correct the highlighted fields.', 'Close', {
        duration: 3200,
        panelClass: ['error-snackbar'],
      });
      return;
    }

    const formValue = this.registerForm.getRawValue();
    const payload = {
      firstName: formValue.firstName.trim(),
      lastName: formValue.lastName.trim(),
      username: formValue.username.trim(),
      email: formValue.email.trim(),
      mobileNo: formValue.mobileNo.trim(),
      password: formValue.password,
      role: [formValue.role],
    };

    console.log('Sending payload:', JSON.stringify(payload));

    this.isSubmitting = true;
    this.authService
      .register(payload)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response: any) => {
          const session = this.authService.extractAuthSession(response);
          const successMessage = response?.message || 'Registration successful.';

          if (session.accessToken && session.refreshToken) {
            this.tokenService.storeTokens(session.accessToken, session.refreshToken);
            this.snackBar.open(successMessage, 'Close', { duration: 2500 });
            this.navigationService.navigateBasedOnRole();
            return;
          }

          this.snackBar.open(`${successMessage} Please sign in to continue.`, 'Close', {
            duration: 3200,
          });
          this.router.navigate(['/login']);
        },
        error: (error: HttpErrorResponse) => {
          const message =
            error.error?.message || error.message || 'Registration failed. Please try again.';
          this.snackBar.open(message, 'Close', {
            duration: 3600,
            panelClass: ['error-snackbar'],
          });
        },
      });
  }

  onPasswordChange(): void {
    const password = this.registerForm.get('password')?.value ?? '';
    this.calculatePasswordStrength(password);
  }

  private calculatePasswordStrength(password: string): number {
    if (!password) {
      this.passwordStrength = 0;
      return 0;
    }

    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    if (/[a-z]/.test(password)) strength += 20;
    if (/\d/.test(password)) strength += 15;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 15;

    this.passwordStrength = strength;
    return strength;
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  passwordLengthError(): boolean {
    const passwordControl = this.registerForm.get('password');
    return !!passwordControl && passwordControl.touched && passwordControl.hasError('minlength');
  }

  passwordAlphanumericError(): boolean {
    const passwordControl = this.registerForm.get('password');
    return !!passwordControl && passwordControl.touched && passwordControl.hasError('pattern');
  }

  mismatchError(): boolean {
    const confirmControl = this.registerForm.get('confirmPassword');
    return (
      !!confirmControl &&
      confirmControl.touched &&
      this.registerForm.hasError('passwordMismatch')
    );
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }

  navigateBack(): void {
    this.location.back();
  }
}
