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
  isSubmitting = false;

  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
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

  requestResetLink(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.userService.requestPasswordReset(this.emailValue).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.snackBar.open(response?.message || 'Password reset link sent to your email.', 'Close', {
          duration: 3200,
        });
        this.router.navigate(['/login']);
      },
      error: (error) => {
        this.isSubmitting = false;
        const message =
          error?.error?.message ||
          error?.message ||
          'Error sending password reset link. Please try again.';
        this.snackBar.open(message, 'Close', { duration: 3400 });
      },
    });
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
