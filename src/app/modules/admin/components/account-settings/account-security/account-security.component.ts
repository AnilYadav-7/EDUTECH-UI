import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { UserService } from 'src/app/core/services/userservice/user.service';

@Component({
  selector: 'app-account-security',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './account-security.component.html',
  styleUrl: './account-security.component.scss'
})
export class AccountSecurityComponent implements OnInit, OnDestroy {
  userId: number | null = null;
  isLoadingUser = false;
  isSavingEmail = false;
  isSendingOtp = false;
  isVerifyingOtp = false;
  isResettingPassword = false;
  resendCooldownSeconds = 0;
  otpVerified = false;
  enteredOtp = '';
  currentUser: any = null;
  private resendTimerId: ReturnType<typeof setInterval> | null = null;

  user = {
    email: '',
    otp: '',
    password: '',
    confirmPassword: '',
  };

  constructor(
    private authService: AuthService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    const currentUserId = this.authService.getId();
    this.userId = currentUserId ? Number(currentUserId) : null;
    this.loadCurrentUser();
  }

  ngOnDestroy(): void {
    this.clearResendTimer();
  }

  get isResendCooldownActive(): boolean {
    return this.resendCooldownSeconds > 0;
  }

  get resendOtpButtonLabel(): string {
    if (this.isSendingOtp) {
      return 'Sending...';
    }

    if (this.isResendCooldownActive) {
      const mins = Math.floor(this.resendCooldownSeconds / 60);
      const secs = this.resendCooldownSeconds % 60;
      return `Resend ${mins}:${secs.toString().padStart(2, '0')}`;
    }

    return 'Send OTP';
  }

  private loadCurrentUser(): void {
    if (!this.userId) {
      alert('Unable to detect current user. Please login again.');
      return;
    }

    this.isLoadingUser = true;
    this.userService.getUserById(this.userId).subscribe({
      next: (user: any) => {
        this.isLoadingUser = false;
        this.currentUser = user;
        this.user.email = user?.email || '';
      },
      error: () => {
        this.isLoadingUser = false;
        alert('Unable to load account details.');
      },
    });
  }

  saveEmail(): void {
    const email = this.user.email.trim().toLowerCase();
    if (!email) {
      alert('Please enter an email address.');
      return;
    }

    if (!this.isValidEmail(email)) {
      alert('Please enter a valid email address.');
      return;
    }

    if (!this.userId) {
      alert('Unable to detect current user. Please login again.');
      return;
    }

    this.isSavingEmail = true;
    this.userService.updateEmail(this.userId, email).subscribe({
      next: () => {
        this.isSavingEmail = false;
        this.user.email = email;
        alert('Email updated successfully.');
      },
      error: (error) => {
        this.isSavingEmail = false;
        const message = error?.error?.message || 'Failed to update email. Please try again.';
        alert(message);
      },
    });
  }

  sendOtp(): void {
    if (this.isResendCooldownActive) {
      return;
    }

    const email = this.user.email.trim().toLowerCase();
    if (!email || !this.isValidEmail(email)) {
      alert('Add a valid email before requesting OTP.');
      return;
    }

    this.isSendingOtp = true;
    this.otpVerified = false;
    this.enteredOtp = '';
    this.userService.sendForgotPasswordOtp(email).subscribe({
      next: () => {
        this.isSendingOtp = false;
        this.user.email = email;
        this.startResendCooldown(60);
        alert('OTP sent to your email.');
      },
      error: (error) => {
        this.isSendingOtp = false;
        const message = error?.error?.message || 'Failed to send OTP.';
        alert(message);
      },
    });
  }

  verifyOtp(): void {
    const email = this.user.email.trim().toLowerCase();
    const otp = this.user.otp.trim();

    if (!email || !this.isValidEmail(email)) {
      alert('Please provide a valid email.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      alert('Please enter a valid 6-digit OTP.');
      return;
    }

    this.isVerifyingOtp = true;
    this.userService.verifyForgotPasswordOtp(email, otp).subscribe({
      next: () => {
        this.isVerifyingOtp = false;
        this.otpVerified = true;
        this.enteredOtp = otp;
        alert('OTP verified. You can now reset your password.');
      },
      error: (error) => {
        this.isVerifyingOtp = false;
        this.otpVerified = false;
        const message = error?.error?.message || 'Invalid or expired OTP.';
        alert(message);
      },
    });
  }

  onSave(): void {
    const email = this.user.email.trim().toLowerCase();
    if (!email || !this.isValidEmail(email)) {
      alert('Please add a valid email first.');
      return;
    }

    if (!this.otpVerified) {
      alert('Verify OTP before resetting password.');
      return;
    }

    if (!this.user.password || this.user.password.length < 8) {
      alert('New password must be at least 8 characters.');
      return;
    }

    if (this.user.password !== this.user.confirmPassword) {
      alert('Password and confirm password do not match.');
      return;
    }

    this.isResettingPassword = true;
    this.userService.resetForgotPassword(email, this.user.password).subscribe({
      next: () => {
        this.isResettingPassword = false;
        this.user.password = '';
        this.user.confirmPassword = '';
        this.user.otp = '';
        this.otpVerified = false;
        this.enteredOtp = '';
        alert('Password reset successful.');
      },
      error: (error) => {
        this.isResettingPassword = false;
        const message = error?.error?.message || 'Failed to reset password. Please try again.';
        alert(message);
      },
    });
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  private startResendCooldown(seconds: number): void {
    this.clearResendTimer();
    this.resendCooldownSeconds = seconds;
    this.resendTimerId = setInterval(() => {
      if (this.resendCooldownSeconds > 0) {
        this.resendCooldownSeconds -= 1;
      } else {
        this.clearResendTimer();
      }
    }, 1000);
  }

  private clearResendTimer(): void {
    if (this.resendTimerId) {
      clearInterval(this.resendTimerId);
      this.resendTimerId = null;
    }
  }
}

