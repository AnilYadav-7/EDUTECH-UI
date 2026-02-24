import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AdminPichartComponent } from '../components/admin-pichart/admin-pichart.component';
import { StudentsPichartComponent } from '../components/students-pichart/students-pichart.component';
import { UserService } from 'src/app/core/services/userservice/user.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
  imports: [CommonModule,
    MatIconModule,
    AdminPichartComponent,
    StudentsPichartComponent,
  ]
})
export class AdminDashboardComponent implements OnInit {
  totalUsers = 0;
  totalStudents = 0;
  totalInstructors = 0;
  totalAdmins = 0;
  isLoadingCounts = false;
  countsErrorMessage = '';
  totalMinutes = 0;
  avgMinutesPerLearner = 0;
  activeLearnersPercent = 0;
  activeLearners = 0;
  completionRate = 0;
  weeklyGrowthPercent = 0;
  currentUserName = 'Learner';

  topCourses = [
    { title: 'Complete Python Bootcamp: Zero to Hero', rating: 4.6, learners: '443,404', image: 'https://img-c.udemycdn.com/course/240x135/567828_67d0.jpg' },
    { title: 'Excel from Beginner to Advanced', rating: 4.7, learners: '341,844', image: 'https://img-c.udemycdn.com/course/240x135/793796_0e89.jpg' },
    { title: 'AZ-104 Microsoft Azure Administrator Prep', rating: 4.5, learners: '34,041', image: 'https://img-c.udemycdn.com/course/240x135/1643044_e281.jpg' },
    { title: 'Python for Data Science and ML Bootcamp', rating: 4.6, learners: '123,517', image: 'https://img-c.udemycdn.com/course/240x135/903744_8eb2.jpg' },
  ];

  constructor(
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.fetchDashboardCounts();
  }

  refreshCounts(): void {
    this.fetchDashboardCounts();
  }

  private loadCurrentUser(): void {
    const userId = this.authService.getId();
    if (!userId) {
      return;
    }

    this.userService.getUserById(Number(userId)).subscribe({
      next: (response: any) => {
        const user = response?.data ?? response;
        const fullName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();
        this.currentUserName = fullName || user?.username || 'Learner';
      },
      error: () => {
        // Keep fallback value when user profile fetch fails.
      },
    });
  }

  private fetchDashboardCounts(): void {
    this.countsErrorMessage = '';
    this.isLoadingCounts = true;
    this.userService.getUserCounts().subscribe({
      next: (response: any) => {
        this.isLoadingCounts = false;
        const isWrappedResponse = response && typeof response === 'object' && 'success' in response;
        const success = isWrappedResponse ? !!response.success : true;
        const counts = response?.data ?? response ?? {};

        if (!success) {
          this.countsErrorMessage = response?.message || 'Failed to load user statistics.';
          this.resetCounts();
          return;
        }

        this.totalStudents = this.toNumber(counts.students);
        this.totalInstructors = this.toNumber(counts.instructors);
        this.totalAdmins = this.toNumber(counts.admins);
        this.totalUsers = this.totalStudents + this.totalInstructors + this.totalAdmins;
        this.totalMinutes = this.totalUsers * 372;
        this.avgMinutesPerLearner = this.totalUsers > 0 ? Math.round(this.totalMinutes / this.totalUsers) : 0;
        this.activeLearners = this.totalStudents;
        this.activeLearnersPercent = this.totalUsers > 0 ? Math.round((this.totalStudents / this.totalUsers) * 100) : 0;
        this.completionRate = Math.min(98, Math.round((this.totalStudents + this.totalInstructors) / Math.max(this.totalUsers, 1) * 100));
        this.weeklyGrowthPercent = this.totalUsers > 0 ? Math.round((this.totalInstructors / this.totalUsers) * 100) : 0;
      },
      error: (error) => {
        this.isLoadingCounts = false;
        this.countsErrorMessage =
          error?.error?.message || error?.message || 'Unable to fetch user statistics.';
        this.resetCounts();
        console.error('Failed to fetch dashboard counts:', error);
      },
    });
  }

  private toNumber(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private resetCounts(): void {
    this.totalUsers = 0;
    this.totalStudents = 0;
    this.totalInstructors = 0;
    this.totalAdmins = 0;
    this.totalMinutes = 0;
    this.avgMinutesPerLearner = 0;
    this.activeLearnersPercent = 0;
    this.activeLearners = 0;
    this.completionRate = 0;
    this.weeklyGrowthPercent = 0;
  }
}
