import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { UserService } from 'src/app/core/services/userservice/user.service';

@Component({
  selector: 'app-photo',
  standalone: true,
  imports :[
    CommonModule,
    FormsModule,
    RouterModule,
  ],
  templateUrl: './photo.component.html',
  styleUrls: ['./photo.component.scss']
})
export class PhotoComponent implements OnInit, OnDestroy {
  selectedFile: File | null = null;
  previewImageUrl: string = 'https://img-c.udemycdn.com/user/200_H/anonymous_3.png';
  userId: number | null = null;

  constructor(
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const currentUserId = this.authService.getId();
    this.userId = currentUserId ? Number(currentUserId) : null;
    this.loadProfileImage();
  }

  ngOnDestroy(): void {
    if (this.previewImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.previewImageUrl);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      if (this.previewImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(this.previewImageUrl);
      }
      this.previewImageUrl = URL.createObjectURL(this.selectedFile);
    }
  }

  uploadImage(): void {
    if (!this.userId) {
      alert('Unable to detect current user. Please log in again.');
      return;
    }

    if (!this.selectedFile) {
      alert('Please select a file to upload.');
      return;
    }

    this.userService.uploadProfileImage(this.userId, this.selectedFile).subscribe({
      next: () => {
        alert('Profile image uploaded successfully.');
        this.loadProfileImage();
      },
      error: () => {
        alert('Failed to upload profile image.');
      },
    });
  }

  loadProfileImage(): void {
    if (!this.userId) {
      return;
    }

    this.userService.getProfileImage(this.userId).subscribe({
      next: (imageBlob: Blob) => {
        if (this.previewImageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(this.previewImageUrl);
        }
        this.previewImageUrl = URL.createObjectURL(imageBlob);
      },
      error: () => {
        // Keep default placeholder when profile image is missing.
      },
    });
  }
}
