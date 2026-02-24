import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from 'src/app/core/services/apiservice/api.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { Role } from 'src/app/role/role.enum';

@Component({
  selector: 'app-create-course',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './create-course.component.html',
  styleUrl: './create-course.component.scss',
})
export class CreateCourseComponent {
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  courseForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    shortDescription: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    description: ['', [Validators.required, Validators.minLength(50), Validators.maxLength(5000)]],
    level: ['BEGINNER', Validators.required],
    durationHours: [1, [Validators.required, Validators.min(0.1)]],
    pricingType: ['PAID', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    thumbnailUrl: [
      '',
      [Validators.pattern(/^(https?:\/\/).+/i)],
    ],
    launchDate: ['', Validators.required],
    whatYouLearn: this.fb.array([this.createStringControl(true)]),
    requirements: this.fb.array([this.createStringControl(false)]),
  });

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private apiService: ApiService,
    private authService: AuthService,
    private tokenService: TokenService
  ) {
    this.courseForm.get('pricingType')?.valueChanges.subscribe((pricingType: string) => {
      const priceControl = this.courseForm.get('price');
      if (!priceControl) {
        return;
      }

      if (pricingType === 'FREE') {
        priceControl.setValue(0);
        priceControl.clearValidators();
      } else {
        priceControl.setValidators([Validators.required, Validators.min(0)]);
      }
      priceControl.updateValueAndValidity();
    });

    const savedCourse = this.apiService.getCourseData();
    if (savedCourse && Object.keys(savedCourse).length > 0) {
      this.patchSavedCourse(savedCourse);
    }
  }

  get isFreeCourse(): boolean {
    return this.courseForm.get('pricingType')?.value === 'FREE';
  }

  get whatYouLearnControls(): FormArray {
    return this.courseForm.get('whatYouLearn') as FormArray;
  }

  get requirementsControls(): FormArray {
    return this.courseForm.get('requirements') as FormArray;
  }

  addLearningPoint(): void {
    this.whatYouLearnControls.push(this.createStringControl(false));
  }

  removeLearningPoint(index: number): void {
    if (this.whatYouLearnControls.length > 1) {
      this.whatYouLearnControls.removeAt(index);
    }
  }

  addRequirement(): void {
    this.requirementsControls.push(this.createStringControl(false));
  }

  removeRequirement(index: number): void {
    if (this.requirementsControls.length > 1) {
      this.requirementsControls.removeAt(index);
    }
  }

  submitForm(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const role = this.tokenService.getUserRole();
    if (role !== Role.Instructor) {
      this.errorMessage = 'Only instructors can create courses.';
      return;
    }

    if (this.courseForm.invalid) {
      this.courseForm.markAllAsTouched();
      this.whatYouLearnControls.controls.forEach((ctrl) => ctrl.markAsTouched());
      this.requirementsControls.controls.forEach((ctrl) => ctrl.markAsTouched());
      return;
    }

    const userId = Number(this.authService.getId());
    if (!userId) {
      this.errorMessage = 'User session not found. Please login again.';
      return;
    }

    const payload = this.buildPayload();
    this.isSubmitting = true;
    this.apiService.createCourse(payload, userId).subscribe({
      next: (response: any) => {
        this.isSubmitting = false;
        this.successMessage = 'Course created successfully. Status: Pending Approval.';
        this.apiService.saveCourseData(response);
        this.router.navigate(['/instructor-layout/create-module']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        if (error.status === 403) {
          this.errorMessage = error.error?.message || 'Only instructors can create courses.';
          return;
        }
        if (error.status === 409) {
          this.errorMessage = error.error?.message || 'You already have a course with this name.';
          return;
        }
        this.errorMessage = error.error?.message || 'Failed to create course. Please try again.';
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/instructor-layout']);
  }

  private buildPayload(): any {
    const formValue = this.courseForm.getRawValue();
    return {
      name: formValue.name.trim(),
      shortDescription: formValue.shortDescription.trim(),
      description: formValue.description.trim(),
      isFree: this.isFreeCourse,
      price: this.isFreeCourse ? 0 : Number(formValue.price),
      level: formValue.level,
      durationHours: Number(formValue.durationHours),
      thumbnailUrl: formValue.thumbnailUrl?.trim() || null,
      launchDate: formValue.launchDate,
      whatYouLearn: (formValue.whatYouLearn || [])
        .map((item: string) => item.trim())
        .filter((item: string) => item.length > 0),
      requirements: (formValue.requirements || [])
        .map((item: string) => item.trim())
        .filter((item: string) => item.length > 0),
    };
  }

  private patchSavedCourse(savedCourse: any): void {
    this.courseForm.patchValue({
      name: savedCourse?.name ?? '',
      shortDescription: savedCourse?.shortDescription ?? '',
      description: savedCourse?.description ?? '',
      level: savedCourse?.level ?? 'BEGINNER',
      durationHours: savedCourse?.durationHours ?? 1,
      pricingType: savedCourse?.isFree ? 'FREE' : 'PAID',
      price: savedCourse?.price ?? 0,
      thumbnailUrl: savedCourse?.thumbnailUrl ?? '',
      launchDate: savedCourse?.launchDate ?? '',
    });

    this.patchFormArray(
      this.whatYouLearnControls,
      Array.isArray(savedCourse?.whatYouLearn) ? savedCourse.whatYouLearn : []
    );
    this.patchFormArray(
      this.requirementsControls,
      Array.isArray(savedCourse?.requirements) ? savedCourse.requirements : []
    );
  }

  private patchFormArray(formArray: FormArray, values: string[]): void {
    formArray.clear();
    if (!values.length) {
      formArray.push(this.createStringControl(true));
      return;
    }

    values.forEach((value, index) => {
      formArray.push(
        this.fb.control(
          value,
          index === 0 ? [Validators.required, Validators.maxLength(220)] : [Validators.maxLength(220)]
        )
      );
    });
  }

  private createStringControl(required: boolean) {
    return this.fb.control('', required ? [Validators.required, Validators.maxLength(220)] : [Validators.maxLength(220)]);
  }
}
