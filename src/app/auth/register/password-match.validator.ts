import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Custom validator to check if the password and confirm password match,
 * and also if the password meets certain strength requirements.
 */
export function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  // Password Strength Checks (at least 8 characters, one uppercase, one lowercase, one number, one symbol)
  const passwordStrengthValid = password && 
    password.length >= 8 &&
    /[A-Z]/.test(password) && // At least one uppercase letter
    /[a-z]/.test(password) && // At least one lowercase letter
    /\d/.test(password) && // At least one number
    /[!@#$%^&*(),.?":{}|<>]/.test(password); // At least one symbol

  // Check if passwords match
  const passwordsMatch = password && confirmPassword && password === confirmPassword;

  if (!passwordsMatch) {
    return { passwordMismatch: true };
  }

  if (!passwordStrengthValid) {
    return { weakPassword: true }; // You can customize the error name as you want
  }

  return null; // No errors
}
