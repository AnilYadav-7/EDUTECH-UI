import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-course-content-sidebar',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './course-content-sidebar.component.html',
  styleUrl: './course-content-sidebar.component.scss'
})
export class CourseContentSidebarComponent {
  @Input() course: any;
  @Output() lessonSelected = new EventEmitter<any>();

  isNavOpen = false;
  isLessonsVisible: { [key: number]: boolean } = {};

  toggleNav() {
    this.isNavOpen = !this.isNavOpen;
  }

  toggleLessons(moduleId: number) {
    this.isLessonsVisible[moduleId] = !this.isLessonsVisible[moduleId];
  }

  selectLesson(lesson: any) {
    this.lessonSelected.emit(lesson);
  }
}
