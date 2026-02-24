import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { CoursesService } from 'src/app/modules/student/components/course-enrollment/courses.service';
import { CardsComponent } from './cards/cards.component';

@Component({
  selector: 'app-instructor-dashboard',
  standalone: true,
  imports: [CommonModule, CardsComponent, RouterModule],
  templateUrl: './instructor-dashboard.component.html',
  styleUrl: './instructor-dashboard.component.scss',
})
export class InstructorDashboardComponent implements OnInit {
  loading = true;
  errorMessage = '';
  courses: any[] = [];
  pendingCourses: any[] = [];
  approvedCourses: any[] = [];
  rejectedCourses: any[] = [];

  cards = [
    {
      title: 'Create an Engaging Course',
      description:
        "Whether you've been teaching for years or are teaching for the first time, you can make an engaging course.We've compiled resources and best practices to help you get to the next level, no matter where you're starting.",
      image:
        'https://cdni.iconscout.com/illustration/premium/thumb/boy-doing-exam-preparation-illustration-download-in-svg-png-gif-file-formats--young-man-reading-book-student-happy-studying-pack-school-education-illustrations-6676302.png',
      linkText: 'Get Started',
    },
    {
      title: 'Build Your Audience',
      description: 'Set your course up for success by building your audience.',
      image:
        'https://cdni.iconscout.com/illustration/premium/thumb/boy-doing-exam-preparation-illustration-download-in-svg-png-gif-file-formats--young-man-reading-book-student-happy-studying-pack-school-education-illustrations-6676302.png',
      linkText: 'Get Started',
    },
  ];

  constructor(
    private coursesService: CoursesService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadInstructorCourses();
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
      case 'PUBLISHED':
        return 'status-approved';
      case 'PENDING':
      case 'PENDING_APPROVAL':
        return 'status-pending';
      case 'REJECTED':
        return 'status-rejected';
      default:
        return 'status-default';
    }
  }

  private loadInstructorCourses(): void {
    const userId = Number(this.authService.getId());
    if (!userId) {
      this.loading = false;
      this.errorMessage = 'Session expired. Please login again.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.coursesService.getInstructorCourses(userId).subscribe({
      next: (response) => {
        this.loading = false;
        this.courses = this.extractCourseList(response);
        this.mapStatusBuckets();
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load your course statuses.';
      },
    });
  }

  private mapStatusBuckets(): void {
    this.pendingCourses = this.courses.filter((course) =>
      ['PENDING', 'PENDING_APPROVAL'].includes((course?.status || '').toUpperCase())
    );
    this.approvedCourses = this.courses.filter((course) =>
      ['APPROVED', 'PUBLISHED'].includes((course?.status || '').toUpperCase())
    );
    this.rejectedCourses = this.courses.filter(
      (course) => (course?.status || '').toUpperCase() === 'REJECTED'
    );
  }

  private extractCourseList(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.courses)) return response.courses;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    return [];
  }
}
