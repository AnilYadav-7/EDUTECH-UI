import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Component, EventEmitter, Optional, Output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { UserService } from 'src/app/core/services/userservice/user.service';

@Component({
  selector: 'app-forgot-password-popup',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    HttpClientModule,
    MatSnackBarModule
  ],
  templateUrl: './forgot-password-popup.component.html',
  styleUrls: ['./forgot-password-popup.component.scss'],
  providers: [UserService]
})
export class ForgotPasswordPopupComponent {
  @Output() close = new EventEmitter<void>();
  step: 1 | 2 | 3 = 1;
  isSendingOtp = false;
  isVerifyingOtp = false;
  isResettingPassword = false;

  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  otpForm = this.fb.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  passwordForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private snackBar: MatSnackBar,
    private router: Router,
    @Optional() private dialogRef?: MatDialogRef<ForgotPasswordPopupComponent>
  ) {}

  get emailValue(): string {
    return this.emailForm.get('email')?.value?.trim() || '';
  }

  sendOtp(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isSendingOtp = true;
    this.userService.sendForgotPasswordOtp(this.emailValue).subscribe({
      next: () => {
        this.isSendingOtp = false;
        this.step = 2;
        this.snackBar.open('OTP sent to your email.', 'Close', { duration: 3000 });
      },
      error: () => {
        this.isSendingOtp = false;
        this.snackBar.open('Failed to send OTP. Please try again.', 'Close', { duration: 3000 });
      },
    });
  }

  verifyOtp(): void {
    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.isVerifyingOtp = true;
    const otp = this.otpForm.get('otp')?.value || '';
    this.userService.verifyForgotPasswordOtp(this.emailValue, otp).subscribe({
      next: () => {
        this.isVerifyingOtp = false;
        this.step = 3;
        this.snackBar.open('OTP verified successfully.', 'Close', { duration: 3000 });
      },
      error: () => {
        this.isVerifyingOtp = false;
        this.snackBar.open('Invalid or expired OTP.', 'Close', { duration: 3000 });
      },
    });
  }

  resetPassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const newPassword = this.passwordForm.get('newPassword')?.value || '';
    const confirmPassword = this.passwordForm.get('confirmPassword')?.value || '';
    if (newPassword !== confirmPassword) {
      this.snackBar.open('New password and confirm password must match.', 'Close', {
        duration: 3000,
      });
      return;
    }

    this.isResettingPassword = true;
    this.userService.resetForgotPassword(this.emailValue, newPassword).subscribe({
      next: () => {
        this.isResettingPassword = false;
        this.snackBar.open('Password reset successful. Please log in.', 'Close', { duration: 3000 });
        this.closePopup(true);
      },
      error: () => {
        this.isResettingPassword = false;
        this.snackBar.open('Failed to reset password. Please try again.', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  moveToStep(step: 1 | 2): void {
    this.step = step;
  }

  closePopup(redirectToLogin = false) {
    if (this.dialogRef) {
      this.dialogRef.close();
      return;
    }

    if (redirectToLogin) {
      this.router.navigate(['/login']);
      return;
    }

    this.router.navigate(['/login']);
  }
}
