import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { UserService } from 'src/app/core/services/userservice/user.service';

interface User {
  id: number;
  firstName?: string;
  lastName?: string;
  username: string;
  email: string;
  mobile_no?: string;
  roles: string[] | { id?: number; roleName?: string; name?: string }[];
}
@Component({
  selector: 'app-manage-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-users.component.html',
  styleUrls: ['./manage-users.component.scss']
})
export class ManageUsersComponent implements OnInit {
  searchFilter: string = 'All';
  searchPlaceholder: string = 'Get All User Data';
  searchTerm: string = '';
  roleFilter: string = 'all';
  users: User[] = [];
  filteredUsers: User[] = [];
  selectedUser: User | null = null;
  isLoading = false;
  isDetailsLoading = false;
  deletingUserId: number | null = null;

  constructor(
    private userService: UserService,
    private route: ActivatedRoute,
  ) {
    this.filteredUsers = [...this.users];
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.roleFilter = params['role'] || 'all';
      this.fetchUsers();
    });
  }

  fetchUsers(): void {
    this.isLoading = true;
    this.userService.getAllUsers().subscribe({
      next: (response: any) => {
        this.isLoading = false;
        const users = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : [];

        this.users = users;
        this.filterUsers();
      },
      error: (error) => {
        this.isLoading = false;
        this.handleErrorFromHttp(error);
      },
    });
  }

  private handleError(message: string): void {
    alert(message);
  }

  private handleErrorFromHttp(error: any): void {
    console.error('Error fetching users:', error);
    if (error.status === 401) {
      this.handleError('Unauthorized access. Please log in again.');
    } else if (error.status === 500) {
      this.handleError('Server error. Please try again later.');
    } else {
      this.handleError('Failed to fetch users. Please try again later.');
    }
  }
  

  filterUsers() {
    if (this.roleFilter === 'all') {
      this.filteredUsers = [...this.users];
    } else {
      this.filteredUsers = this.users.filter(user =>
        this.getRoleNames(user).includes(`ROLE_${this.roleFilter.toUpperCase()}`)
      );
    }
  }

  updatePlaceholder() {
    switch (this.searchFilter) {
      case 'All':
        this.searchPlaceholder = 'Get All User Data';
        break;
      case 'name':
        this.searchPlaceholder = 'Search by Name';
        break;
      case 'id':
        this.searchPlaceholder = 'Search by ID';
        break;
      case 'username':
        this.searchPlaceholder = 'Search by Username';
        break;
      case 'email':
        this.searchPlaceholder = 'Search by Email';
        break;
      case 'mobile':
        this.searchPlaceholder = 'Search by Mobile';
        break;
      default:
        this.searchPlaceholder = '';
    }
  }

  onSearch(): void {
    const searchTermLower = this.searchTerm.toLowerCase();
    switch (this.searchFilter) {
      case 'All':
        this.filteredUsers = [...this.users];
        break;
      case 'name':
        this.filteredUsers = this.users.filter(user =>
          `${user.firstName ?? ''} ${user.lastName ?? ''} ${user.username}`.toLowerCase().includes(searchTermLower)
        );
        break;
      case 'id':
        this.filteredUsers = this.users.filter(user =>
          user.id.toString().includes(this.searchTerm)
        );
        break;
      case 'username':
        this.filteredUsers = this.users.filter(user =>
          user.username.toLowerCase().includes(searchTermLower)
        );
        break;
      case 'email':
        this.filteredUsers = this.users.filter(user=>
          user.email.toLowerCase().includes(searchTermLower)
        );
        break;
      case 'mobile':
        this.filteredUsers = this.users.filter(user =>
          (user.mobile_no ?? '').toLowerCase().includes(searchTermLower)
        );
        break;
      default:
        this.filteredUsers = [...this.users];
    }
    if (this.filteredUsers.length === 0) {
      alert('User not found');
      this.filteredUsers = [...this.users];
    }
  }

  onView(userId: number): void {
    this.isDetailsLoading = true;
    this.userService.getUserById(userId).subscribe({
      next: (response: any) => {
        this.isDetailsLoading = false;
        this.selectedUser = response?.data ?? response;
      },
      error: (error) => {
        this.isDetailsLoading = false;
        console.error('Error fetching user details:', error);
        alert('Failed to fetch user details. Please try again.');
      },
    });
  }

  onDelete(userId: number): void {
    const confirmed = window.confirm('Delete this user permanently?');
    if (!confirmed) {
      return;
    }

    this.deletingUserId = userId;
    this.userService.deleteUser(userId).subscribe({
      next: () => {
        this.deletingUserId = null;
        this.users = this.users.filter(user => user.id !== userId);
        this.filterUsers();
        if (this.selectedUser?.id === userId) {
          this.selectedUser = null;
        }
        alert('User successfully deleted!');
      },
      error: (error) => {
        this.deletingUserId = null;
        console.error('Error deleting user:', error);
        alert('Failed to delete user. Please try again later.');
      }
    });
  }

  clearSelectedUser(): void {
    this.selectedUser = null;
  }

  getRoleNames(user: User): string[] {
    if (!Array.isArray(user.roles)) {
      return [];
    }

    return user.roles.map((role: any) => {
      if (typeof role === 'string') {
        return role;
      }
      return role?.roleName ?? role?.name ?? '';
    }).filter((roleName: string) => roleName.length > 0);
  }
}
