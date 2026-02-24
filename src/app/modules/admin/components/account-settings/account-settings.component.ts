import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-account-settings',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
  ],
  templateUrl: './account-settings.component.html',
  styleUrls: ['./account-settings.component.scss']
})
export class AccountSettingsComponent {
  selectedOption: string = '';
  baseLayoutPath = '/admin-layout';

  constructor(private router: Router) {
    const currentUrl = this.router.url || '';
    if (currentUrl.startsWith('/instructor-layout')) {
      this.baseLayoutPath = '/instructor-layout';
    } else if (currentUrl.startsWith('/layout')) {
      this.baseLayoutPath = '/layout';
    }
  }

  selectOption(option: string) {
    this.selectedOption = option;
  }

  accountRoute(path: string): string {
    return `${this.baseLayoutPath}/account-settings/${path}`;
  }
}
