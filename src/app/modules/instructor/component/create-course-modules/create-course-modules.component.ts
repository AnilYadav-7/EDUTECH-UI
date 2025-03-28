import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from 'src/app/core/services/apiservice/api.service';

@Component({
  selector: 'app-create-course-modules',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './create-course-modules.component.html',
  styleUrl: './create-course-modules.component.scss',
})
export class CreateCourseModulesComponent {
  moduleForm: FormGroup;
  courseId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private apiService: ApiService
  ) {
    this.moduleForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      moduleOrder: [1, Validators.min(1)],
    });

    const saveData = this.apiService.getModuleData();
    if (saveData) {
      this.moduleForm.patchValue(saveData);
    }
    console.log(saveData);

    this.courseId = this.apiService.getCourseId();
    if (!this.courseId) {
      console.error('Course ID is missing. Cannot create module.');
      this.router.navigate(['/instructor-layout/create-courses']);
    }
  }

  submitForm(): void {
    if (this.moduleForm.valid && this.courseId) {
      const moduleData = {
        ...this.moduleForm.value,
        courseId: this.courseId,
      };

      this.apiService.createCourseModule(moduleData).subscribe(
        (response) => {
          console.log('Module created:', response);
          this.apiService.saveModuleData(response);
          this.router.navigate(['/instructor-layout/create-course-lesson']);
        },
        (error) => {
          console.error('Error creating module:', error);
          alert('Failed to create module. Please try again.');
        }
      );
    } else {
      alert('Please fill in all required fields and ensure course is created.');
    }
  }

  onPrevious(): void {
    this.router.navigate(['/instructor-layout/create-courses']);
  }
}