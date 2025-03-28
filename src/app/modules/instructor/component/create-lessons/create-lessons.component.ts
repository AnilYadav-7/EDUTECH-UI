import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from 'src/app/core/services/apiservice/api.service';

@Component({
  selector: 'app-create-lessons',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './create-lessons.component.html',
  styleUrl: './create-lessons.component.scss',
})
export class CreateLessonsComponent {
  lessonForm: FormGroup;
  moduleId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private router: Router
  ) {
    this.lessonForm = this.fb.group({
      title: ['', Validators.required],
      content: ['', Validators.required],
      videoUrl: [''],
      lessonOrder: [1, Validators.min(1)],
    });

    const savedData = this.apiService.getLessonData();
    if (savedData) {
      this.lessonForm.patchValue(savedData);
    }

    this.moduleId = this.apiService.getModuleId();
    if (!this.moduleId) {
      console.error('Module ID is missing. Cannot create lesson.');
      this.router.navigate(['/instructor-layout/create-module']);
    }
  }

  submitForm(): void {
    if (this.lessonForm.valid && this.moduleId) {
      const lessonData = {
        ...this.lessonForm.value,
        moduleId: this.moduleId,
      };

      this.apiService.createLesson(lessonData).subscribe(
        (response) => {
          console.log('Lesson Created: ', response);
          this.apiService.saveLessonData(response);
          // Confirmation dialog before navigating to summary
          const confirmSubmit = window.confirm('Do you want to submit the course?');
          if (confirmSubmit) {
            this.router.navigate(['/instructor-layout/course-summary']); // Navigate to summary component
          }
        },
        (error) => {
          console.error('Error creating lesson:', error);
          alert('Failed to create lesson. Please try again.');
        }
      );
    } else {
      alert('Please fill in all required fields and ensure module is created.');
    }
  }

  onPrevious(): void {
    this.router.navigate(['/instructor-layout/create-module']);
  }
}