import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { ApiService } from 'src/app/core/services/apiservice/api.service';
import { CoursesService } from 'src/app/modules/student/components/course-enrollment/courses.service';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-my-courses',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './my-courses.component.html',
  styleUrl: './my-courses.component.scss',
})
export class MyCoursesComponent implements OnInit {
  courses: any[] = [];
  filteredCourses: any[] = [];
  selectedStatus: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' = 'ALL';
  searchTerm = '';
  loading = true;
  errorMessage = '';

  constructor(
    private coursesService: CoursesService,
    private authService: AuthService,
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    const userId = Number(this.authService.getId());
    if (!userId) {
      this.errorMessage = 'Session expired. Please login again.';
      this.loading = false;
      return;
    }

    this.coursesService.getInstructorCourses(userId).subscribe({
      next: (response) => {
        const list = this.extractCourseList(response);
        this.courses = list;
        this.applyStatusFilter();
        this.loading = false;
      },
      error: () => {
        this.coursesService.getCoursesByUserId(userId).subscribe({
          next: (userIdResponse) => {
            const list = this.extractCourseList(userIdResponse);
            if (list.length > 0) {
              this.courses = list;
              this.loading = false;
              return;
            }

            this.coursesService.getCourses().subscribe({
              next: (fallbackResponse) => {
                const allCourses = this.extractCourseList(fallbackResponse);
              this.courses = allCourses.filter((course: any) => this.extractInstructorId(course) === userId);
              this.applyStatusFilter();
              this.loading = false;
            },
              error: () => {
                this.errorMessage = 'Unable to load your courses.';
                this.loading = false;
              },
            });
          },
          error: () => {
            this.coursesService.getCourses().subscribe({
              next: (fallbackResponse) => {
                const allCourses = this.extractCourseList(fallbackResponse);
                this.courses = allCourses.filter((course: any) => this.extractInstructorId(course) === userId);
                this.applyStatusFilter();
                this.loading = false;
              },
              error: () => {
                this.errorMessage = 'Unable to load your courses.';
                this.loading = false;
              },
            });
          },
        });
      },
    });
  }

  openCourse(course: any): void {
    this.coursesService.setCourse(course);
    this.router.navigate(['/layout/courses', course.id]);
  }

  setStatusFilter(status: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'): void {
    this.selectedStatus = status;
    this.applyCombinedFilters();
  }

  getCount(status: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'): number {
    if (status === 'ALL') {
      return this.courses.length;
    }
    return this.courses.filter((course) => this.mapStatusGroup(course?.status) === status).length;
  }

  onSearch(): void {
    this.applyCombinedFilters();
  }

  manageLessons(course: any, event: Event): void {
    event.stopPropagation();
    this.apiService.saveCourseData(course);
    const inlineModules = course?.modules || course?.courseModules || [];
    if (Array.isArray(inlineModules) && inlineModules.length > 0) {
      this.apiService.saveModulesData(inlineModules);
      this.router.navigate(['/instructor-layout/create-course-lesson']);
      return;
    }

    this.apiService.getCourseModules(Number(course.id), Number(this.authService.getId()) || undefined)
      .pipe(catchError(() => of([])))
      .subscribe((response: any) => {
        const modules = this.extractCourseModules(response, Number(course.id));
        if (modules.length > 0) {
          this.apiService.saveModulesData(modules);
          this.router.navigate(['/instructor-layout/create-course-lesson']);
          return;
        }

        alert('Please create at least one module before adding lessons.');
        this.router.navigate(['/instructor-layout/create-module']);
      });
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PUBLISHED':
      case 'APPROVED':
        return 'status-approved';
      case 'PENDING_APPROVAL':
      case 'PENDING':
        return 'status-pending';
      case 'REJECTED':
        return 'status-rejected';
      default:
        return 'status-default';
    }
  }

  private applyStatusFilter(): void {
    this.applyCombinedFilters();
  }

  private applyCombinedFilters(): void {
    const search = this.searchTerm.trim().toLowerCase();
    let result = [...this.courses];

    if (this.selectedStatus !== 'ALL') {
      result = result.filter((course) => this.mapStatusGroup(course?.status) === this.selectedStatus);
    }

    if (search) {
      result = result.filter(
        (course) =>
          String(course?.id || '').includes(search) ||
          (course?.name || '').toLowerCase().includes(search) ||
          (course?.shortDescription || course?.description || '').toLowerCase().includes(search)
      );
    }

    this.filteredCourses = result;
  }

  private mapStatusGroup(status: string): 'PENDING' | 'APPROVED' | 'REJECTED' {
    const normalized = (status || '').toUpperCase();
    if (normalized === 'REJECTED') return 'REJECTED';
    if (normalized === 'APPROVED' || normalized === 'PUBLISHED') return 'APPROVED';
    return 'PENDING';
  }

  private extractCourseList(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.courses)) return response.courses;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    return [];
  }

  private extractInstructorId(course: any): number {
    const id = course?.instructorId ?? course?.instructor?.id ?? course?.instructor?.userId ?? null;
    return Number(id);
  }

  private extractCourseModules(response: any, courseId: number): any[] {
    const list = this.extractCourseList(response);
    return list.filter((module: any) => {
      const moduleCourseId = Number(module?.courseId ?? module?.course?.id ?? module?.course?.courseId ?? 0);
      return moduleCourseId > 0 ? moduleCourseId === courseId : true;
    });
  }
}
