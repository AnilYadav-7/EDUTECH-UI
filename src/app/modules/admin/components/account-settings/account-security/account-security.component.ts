import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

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
export class AccountSecurityComponent {
  onSave() {
    alert('Change password endpoint is not exposed in UserController yet. Use Forgot Password flow for now.');
  }
  user = {
    email : '',
    currentPassword: '',
    password: '',
    confirmPassword: ''
  };
}
