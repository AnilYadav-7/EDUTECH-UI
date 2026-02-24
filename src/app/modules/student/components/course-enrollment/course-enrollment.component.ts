import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router'; // Import RouterModule
import { CoursesService } from './courses.service';

// Define an interface for the course object
@Component({
  standalone: true,
  selector: 'app-course-page',
  templateUrl: './course-enrollment.component.html',
  styleUrls: ['./course-enrollment.component.scss'],
  imports: [CommonModule, RouterModule], // Include RouterModule in the imports array
})
export class CourseEnrollmentComponent implements OnInit {
  selectedTab: string = 'all';
  courses: any[] = [];
  filteredCourses: any[] = [];

  constructor(private courseService :CoursesService) {}

  ngOnInit() {

    this.loadCourses();
       
  }

  onTabClick(tab: string) {
    this.selectedTab = tab;
    this.filterCourses();
  }
  loadCourses():void{
    this.courseService.getCourses()
    .subscribe({
      next:(data)=>{
        this.courses = this.extractCourseList(data).filter((course) => this.isVisibleForStudents(course));
        this.filterCourses();
      },
      error:(error)=>{
        console.log('Error fetching courses',error);
      }
  })
  }
  private filterCourses() {
    this.filteredCourses = this.courses; // No category filtering, show all courses
  }

    goToCourseContent(course:any){
      this.courseService.setCourse(course);
    }

  getThumbnail(course: any): string {
    return course?.thumbnailUrl || 'assets/edu.jpg';
  }

  getInstructorName(course: any): string {
    return course?.instructorName || course?.instructor?.name || 'Instructor';
  }

  private extractCourseList(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.courses)) return response.courses;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    return [];
  }

  private isVisibleForStudents(course: any): boolean {
    const status = (course?.status || '').toUpperCase();
    return status === 'APPROVED' || status === 'PUBLISHED';
  }
 
}
