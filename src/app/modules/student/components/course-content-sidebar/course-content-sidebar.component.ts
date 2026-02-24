import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-course-content-sidebar',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './course-content-sidebar.component.html',
  styleUrl: './course-content-sidebar.component.scss',
})
export class CourseContentSidebarComponent implements OnChanges {
  @Input() course: any;
  @Output() lessonSelected = new EventEmitter<any>();

  isNavOpen = true;
  isLessonsVisible: { [key: number]: boolean } = {};

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['course']) return;
    const firstModule = this.course?.modules?.[0];
    if (firstModule) {
      const firstModuleKey = Number(firstModule.id || firstModule.moduleOrder || 1);
      this.isLessonsVisible[firstModuleKey] = true;
    }
  }

  toggleNav(): void {
    this.isNavOpen = !this.isNavOpen;
  }

  toggleLessons(moduleId: number): void {
    this.isLessonsVisible[moduleId] = !this.isLessonsVisible[moduleId];
  }

  selectLesson(lesson: any): void {
    this.lessonSelected.emit(lesson);
  }
}
