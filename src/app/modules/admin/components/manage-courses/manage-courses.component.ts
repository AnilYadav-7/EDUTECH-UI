import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CoursesService } from 'src/app/modules/student/components/course-enrollment/courses.service';
import { Router } from '@angular/router';

type AdminStatusFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

@Component({
  selector: 'app-manage-courses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-courses.component.html',
  styleUrl: './manage-courses.component.scss',
})
export class ManageCoursesComponent implements OnInit {
  searchTerm = '';
  selectedStatus: AdminStatusFilter = 'PENDING';
  courses: any[] = [];
  filteredCourses: any[] = [];
  loading = false;
  infoMessage = '';
  errorMessage = '';

  constructor(private coursesService: CoursesService, private router: Router) {}

  ngOnInit(): void {
    this.loadCourses();
  }

  private loadCourses(): void {
    this.loading = true;
    this.errorMessage = '';
    this.infoMessage = '';
    this.coursesService.getCourses().subscribe({
      next: (response) => {
        const list = this.extractCourseList(response);
        this.courses = list;
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error?.error?.message || 'Error fetching courses for admin.';
      },
    });
  }

  setStatusFilter(status: AdminStatusFilter): void {
    this.selectedStatus = status;
    this.applyFilters();
  }

  getCount(status: AdminStatusFilter): number {
    if (status === 'ALL') {
      return this.courses.length;
    }
    return this.courses.filter((course) => this.mapStatusGroup(course?.status) === status).length;
  }

  onSearch(): void {
    this.applyFilters();
  }

  onView(courseId: number): void {
    const course = this.courses.find((item) => Number(item.id) === Number(courseId));
    if (!course) return;
    this.coursesService.setCourse(course);
    this.router.navigate(['/admin-layout/manage-courses', courseId]);
  }

  onApprove(course: any): void {
    this.clearMessages();
    this.coursesService.approveCourse(Number(course.id)).subscribe({
      next: (response) => {
        course.status = response?.data?.status || 'APPROVED';
        this.infoMessage = `Course "${course.name}" approved successfully.`;
        this.applyFilters();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to approve course.';
      },
    });
  }

  onReject(course: any): void {
    const reason = window.prompt('Enter rejection reason:', 'Quality issues');
    if (reason === null) return;

    this.clearMessages();
    this.coursesService.rejectCourse(Number(course.id), reason).subscribe({
      next: (response) => {
        course.status = response?.data?.status || 'REJECTED';
        this.infoMessage = `Course "${course.name}" rejected.`;
        this.applyFilters();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to reject course.';
      },
    });
  }

  onPublish(course: any): void {
    this.clearMessages();
    this.coursesService.publishCourse(Number(course.id)).subscribe({
      next: (response) => {
        course.status = response?.data?.status || 'PUBLISHED';
        this.infoMessage = `Course "${course.name}" published successfully.`;
        this.applyFilters();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to publish course.';
      },
    });
  }

  getThumbnail(course: any): string {
    return course?.thumbnailUrl || 'assets/edu.jpg';
  }

  getInstructor(course: any): string {
    return (
      course?.instructorName ||
      course?.instructor?.name ||
      'Instructor #' + (course?.instructorId || course?.instructor?.id || '-')
    );
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PUBLISHED':
      case 'APPROVED':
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

  canApproveOrReject(status: string): boolean {
    const normalized = (status || '').toUpperCase();
    return normalized === 'PENDING' || normalized === 'PENDING_APPROVAL';
  }

  canPublish(status: string): boolean {
    return (status || '').toUpperCase() === 'APPROVED';
  }

  private applyFilters(): void {
    const search = this.searchTerm.trim().toLowerCase();
    let result = [...this.courses];

    if (this.selectedStatus !== 'ALL') {
      result = result.filter(
        (course) => this.mapStatusGroup(course?.status) === this.selectedStatus
      );
    }

    if (search) {
      result = result.filter(
        (course) =>
          String(course?.id || '').includes(search) ||
          (course?.name || '').toLowerCase().includes(search) ||
          (course?.instructorName || '').toLowerCase().includes(search)
      );
    }

    this.filteredCourses = result;
  }

  private mapStatusGroup(status: string): AdminStatusFilter {
    const normalized = (status || '').toUpperCase();
    if (normalized === 'REJECTED') return 'REJECTED';
    if (normalized === 'APPROVED' || normalized === 'PUBLISHED') return 'APPROVED';
    if (normalized === 'PENDING' || normalized === 'PENDING_APPROVAL') return 'PENDING';
    return 'ALL';
  }

  private clearMessages(): void {
    this.infoMessage = '';
    this.errorMessage = '';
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
