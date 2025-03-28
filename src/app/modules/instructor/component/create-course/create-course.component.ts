import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from 'src/app/core/services/apiservice/api.service';

@Component({
  selector: 'app-create-course',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './create-course.component.html',
  styleUrl: './create-course.component.scss',
})
export class CreateCourseComponent {
  courseForm: FormGroup;

  constructor(private fb: FormBuilder, private router: Router, private apiService: ApiService) {
    this.courseForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      isFree: [false],
      price: [0, Validators.min(0)],
    });

    const saveData = this.apiService.getCourseData();
    if (saveData) {
      this.courseForm.patchValue(saveData);
    }
  }

  submitForm(): void {
    if (this.courseForm.valid) {
      this.apiService.createCourse(this.courseForm.value).subscribe(
        (response) => {
          console.log('Course created:', response);
          this.apiService.saveCourseData(response); 
          this.router.navigate(['/instructor-layout/create-module']);
        },
        (error) => {
          console.error('Error creating course:', error);
          alert('Failed to create course. Please try again.');
        }
      );
    } else {
      alert('Please fill in all required fields.');
    }
  }

  goBack(): void {
    this.router.navigate(['/instructor-layout']); 
  }
}