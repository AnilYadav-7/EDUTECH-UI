import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from 'src/app/core/services/apiservice/api.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';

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
  userId: number | null = null;
  isSaving = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private apiService: ApiService,
    private authService: AuthService
  ) {
    this.moduleForm = this.fb.group({
      modules: this.fb.array([]),
    });

    const courseData = this.apiService.getCourseData();
    this.courseId = this.apiService.getCourseId();
    this.userId = Number(courseData?.instructorId ?? this.authService.getId());
    if (!this.courseId) {
      console.error('Course ID is missing. Cannot create module.');
      this.router.navigate(['/instructor-layout/create-courses']);
      return;
    }
    if (!this.userId) {
      console.error('User ID is missing. Please login again.');
      this.router.navigate(['/login']);
      return;
    }
    if (courseData?.instructorId && Number(courseData.instructorId) !== this.userId) {
      alert('Course owner mismatch detected. Please create a new course with the current instructor account.');
      this.apiService.clearWorkflowData();
      this.router.navigate(['/instructor-layout/create-courses']);
      return;
    }

    const savedModules = this.apiService.getModulesData();
    if (savedModules.length > 0) {
      savedModules.forEach((module: any, index: number) => {
        this.modules.push(
          this.createModuleGroup({
            title: module.title || '',
            description: module.description || '',
            moduleOrder: module.moduleOrder || index + 1,
          })
        );
      });
    } else {
      this.addModule();
    }
  }

  get modules(): FormArray {
    return this.moduleForm.get('modules') as FormArray;
  }

  private createModuleGroup(module?: any): FormGroup {
    return this.fb.group({
      title: [module?.title ?? '', Validators.required],
      description: [module?.description ?? '', Validators.required],
      moduleOrder: [module?.moduleOrder ?? this.modules.length + 1, [Validators.required, Validators.min(1)]],
    });
  }

  addModule(): void {
    this.modules.push(this.createModuleGroup({ moduleOrder: this.modules.length + 1 }));
  }

  removeModule(index: number): void {
    if (this.modules.length === 1) return;
    this.modules.removeAt(index);
    this.modules.controls.forEach((control, idx) => {
      control.get('moduleOrder')?.setValue(idx + 1);
    });
  }

  submitForm(): void {
    if (this.moduleForm.valid && this.courseId && this.userId) {
      const courseData = this.apiService.getCourseData();
      if (courseData?.instructorId && Number(courseData.instructorId) !== this.userId) {
        alert('You are not the owner of this course. Please create modules from the same instructor account.');
        return;
      }

      const modulePayloads = this.modules.controls.map((control) => ({
        title: control.get('title')?.value,
        moduleName: control.get('title')?.value,
        description: control.get('description')?.value,
        moduleOrder: Number(control.get('moduleOrder')?.value),
        order: Number(control.get('moduleOrder')?.value),
        courseId: this.courseId,
        course_id: this.courseId,
      }));

      this.isSaving = true;
      const requests = modulePayloads.map((payload) => this.apiService.createCourseModule(payload, this.userId!));

      forkJoin(requests).subscribe({
        next: (responses) => {
          const sortedModules = [...responses].sort((a: any, b: any) => (a.moduleOrder || 0) - (b.moduleOrder || 0));
          this.apiService.saveModulesData(sortedModules);
          this.router.navigate(['/instructor-layout/create-course-lesson']);
        },
        error: (error) => {
          console.error('Error creating modules:', error);
          if (error?.status === 403) {
            alert('You are not authorized to add modules to this course. Please create the course with the same instructor account and try again.');
            return;
          }
          alert('Failed to create one or more modules. Please try again.');
        },
        complete: () => {
          this.isSaving = false;
        },
      });
    } else {
      this.moduleForm.markAllAsTouched();
      alert('Please fill all module fields correctly.');
    }
  }

  onPrevious(): void {
    this.router.navigate(['/instructor-layout/create-courses']);
  }
}
