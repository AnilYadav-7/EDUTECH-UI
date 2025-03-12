import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { environment } from 'src/environments/environment';
import { CommonModule, Location } from '@angular/common';
import { passwordMatchValidator } from './password-match.validator';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    CommonModule,
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  registerForm: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;
  passwordStrength = 0;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private location: Location,
    private tokenService: TokenService
  ) {
    this.registerForm = this.fb.group(
      {
        firstName: ['', [Validators.required]],
        lastName: ['', [Validators.required]],
        username: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', [Validators.required, Validators.email]],
        mobile_no: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
        password: [
          '',
          [
            Validators.required,
            Validators.minLength(8),
            Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).*$/),
          ],
        ],
        confirmPassword: ['', [Validators.required, Validators.minLength(8)]],
      },
      { validators: passwordMatchValidator }
    );
  }

  onRegister() {
    if (this.registerForm.valid && !this.registerForm.hasError('passwordMismatch')) {
      const userData = this.registerForm.value;

      this.http.post(`${environment.apiUrl}/register`, userData).subscribe(
        (response: any) => {
          alert('User registered successfully');
          console.log('User registered successfully', response);
          this.tokenService.storeTokens(response.accessToken, response.refreshToken);
          this.router.navigate(['/dashboard']);
        },
        (error) => {
          alert('Registration failed. Please try again.');
          console.error('Error registering user', error);
        }
      );
    } else {
      this.registerForm.markAllAsTouched();
    }
  }

  onPasswordChange() {
    const password = this.registerForm.get('password')?.value;
    this.calculatePasswordStrength(password);
  }

  private calculatePasswordStrength(password: string): number {
    let strength = 0;

    if (password.length >= 8) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    if (/[a-z]/.test(password)) strength += 25;
    if (/\d/.test(password)) strength += 15;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 10;

    this.passwordStrength = strength;
    return strength;
  }

  togglePasswordVisibility() {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility() {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  passwordLengthError() {
    return this.registerForm.get('password')?.hasError('minlength');
  }

  passwordAlphanumericError() {
    return this.registerForm.get('password')?.hasError('pattern');
  }

  mismatchError() {
    return this.registerForm.hasError('passwordMismatch');
  }

  navigateToLogin() {
    this.router.navigate(['/login']);
  }

  navigateBack() {
    this.location.back();
  }
}