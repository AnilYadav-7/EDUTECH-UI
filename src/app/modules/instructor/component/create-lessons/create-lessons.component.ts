import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from 'src/app/core/services/apiservice/api.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { CoursesService } from 'src/app/modules/student/components/course-enrollment/courses.service';
import { VideoService } from 'src/app/modules/student/components/course-content/video.service';
import { SafeUrlPipe } from 'src/app/shared/pipes/safe-url.pipe';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-create-lessons',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, SafeUrlPipe],
  templateUrl: './create-lessons.component.html',
  styleUrl: './create-lessons.component.scss',
})
export class CreateLessonsComponent {
  lessonForm: FormGroup;
  moduleId: number | null = null;
  userId: number | null = null;
  availableModules: any[] = [];
  isSaving = false;
  noModulesFound = false;
  loadingModules = false;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private router: Router,
    private videoService: VideoService,
    private authService: AuthService,
    private coursesService: CoursesService
  ) {
    this.lessonForm = this.fb.group({
      moduleId: [null, Validators.required],
      lessons: this.fb.array([]),
    });

    this.availableModules = this.apiService.getModulesData();
    this.moduleId = this.apiService.getModuleId();
    this.userId = Number(this.authService.getId());

    if (this.availableModules.length === 0) {
      this.hydrateModulesFromCourse();
    }

    if (this.availableModules.length > 0) {
      this.lessonForm.get('moduleId')?.setValue(this.availableModules[0].id);
    } else if (this.moduleId) {
      this.lessonForm.get('moduleId')?.setValue(this.moduleId);
    }
    if (!this.userId) {
      alert('User session not found. Please login again.');
      this.router.navigate(['/login']);
      return;
    }

    this.addLesson();
    this.updateModuleGateState();
  }

  submitForm(): void {
    if (this.noModulesFound) {
      alert('Create module first, then add lessons.');
      this.router.navigate(['/instructor-layout/create-module']);
      return;
    }

    if (this.lessonForm.valid && this.userId) {
      const moduleId = Number(this.lessonForm.get('moduleId')?.value);
      if (!moduleId) {
        alert('No module selected. Please create or load modules first.');
        return;
      }
      const payloads = this.lessons.controls.map((lessonControl) => {
        const lessonType = lessonControl.get('type')?.value;
        const rawVideoUrl = lessonControl.get('videoUrl')?.value || '';
        const normalizedVideoUrl = lessonType === 'VIDEO' ? this.normalizeYouTubeUrl(rawVideoUrl) : '';
        return {
          title: (lessonControl.get('title')?.value || '').trim(),
          lessonTitle: (lessonControl.get('title')?.value || '').trim(),
          content: lessonType === 'VIDEO' ? '' : (lessonControl.get('content')?.value || '').trim(),
          videoUrl: normalizedVideoUrl,
          youtubeUrl: normalizedVideoUrl,
          type: lessonType,
          lessonType: lessonType,
          lessonOrder: Number(lessonControl.get('lessonOrder')?.value),
          moduleId,
          courseModuleId: moduleId,
        };
      });

      this.isSaving = true;
      const requests = payloads.map((payload) => this.apiService.createLesson(payload, this.userId!));
      forkJoin(requests).subscribe({
        next: (responses) => {
          this.apiService.saveLessonData(responses[0]);
          this.apiService.saveLessonsData(responses);
          const addToAnotherModule = window.confirm('Lessons saved for this module. Do you want to add lessons to another module?');

          if (addToAnotherModule && this.availableModules.length > 1) {
            const currentModuleId = Number(this.lessonForm.get('moduleId')?.value);
            const currentIndex = this.availableModules.findIndex((module) => Number(module.id) === currentModuleId);
            const nextModule = this.availableModules[currentIndex + 1] || this.availableModules[0];
            this.lessonForm.get('moduleId')?.setValue(nextModule.id);
            this.resetLessons();
            return;
          }

          this.router.navigate(['/instructor-layout/my-courses']);
        },
        error: (error) => {
          console.error('Error creating lesson:', error);
          alert('Failed to create lesson. Please try again.');
        },
        complete: () => {
          this.isSaving = false;
        }
      });
    } else {
      this.lessonForm.markAllAsTouched();
      alert('Please fill in all required fields and ensure module is created.');
    }
  }

  onPrevious(): void {
    this.router.navigate(['/instructor-layout/create-module']);
  }

  get lessons(): FormArray {
    return this.lessonForm.get('lessons') as FormArray;
  }

  addLesson(): void {
    if (this.noModulesFound) {
      return;
    }

    const lessonGroup = this.fb.group({
      title: ['', Validators.required],
      type: ['VIDEO', Validators.required],
      content: [''],
      videoUrl: [''],
      lessonOrder: [this.lessons.length + 1, [Validators.required, Validators.min(1)]],
    });

    lessonGroup.get('type')?.valueChanges.subscribe((type: string | null) => {
      this.updateTypeValidators(lessonGroup, type ?? 'VIDEO');
    });
    this.updateTypeValidators(lessonGroup, 'VIDEO');
    this.lessons.push(lessonGroup);
  }

  removeLesson(index: number): void {
    if (this.lessons.length === 1) return;
    this.lessons.removeAt(index);
    this.lessons.controls.forEach((control, idx) => {
      control.get('lessonOrder')?.setValue(idx + 1);
    });
  }

  isVideoLesson(index: number): boolean {
    return this.lessons.at(index).get('type')?.value === 'VIDEO';
  }

  embedPreviewUrl(index: number): string {
    const videoUrl = this.lessons.at(index).get('videoUrl')?.value || '';
    return this.videoService.getEmbedUrl(videoUrl);
  }

  private updateTypeValidators(lessonGroup: FormGroup, type: string): void {
    const contentControl = lessonGroup.get('content');
    const videoUrlControl = lessonGroup.get('videoUrl');

    if (!contentControl || !videoUrlControl) return;

    if (type === 'VIDEO') {
      contentControl.clearValidators();
      videoUrlControl.setValidators([Validators.required]);
    } else {
      videoUrlControl.setValue('');
      videoUrlControl.clearValidators();
      contentControl.setValidators([Validators.required]);
    }

    contentControl.updateValueAndValidity();
    videoUrlControl.updateValueAndValidity();
  }

  private normalizeYouTubeUrl(url: string): string {
    if (!url) return '';
    const videoId = this.videoService.extractYouTubeId(url);
    return videoId ? `https://www.youtube.com/watch?v=${videoId}` : url.trim();
  }

  private resetLessons(): void {
    while (this.lessons.length > 0) {
      this.lessons.removeAt(0);
    }
    this.addLesson();
  }

  private hydrateModulesFromCourse(): void {
    const courseData = this.apiService.getCourseData();
    const courseId = Number(courseData?.id || this.apiService.getCourseId());
    if (!courseId) {
      this.updateModuleGateState();
      return;
    }

    const inlineModules = courseData?.modules || courseData?.courseModules || [];
    if (Array.isArray(inlineModules) && inlineModules.length > 0) {
      this.availableModules = inlineModules;
      this.apiService.saveModulesData(inlineModules);
      this.updateModuleGateState();
      return;
    }

    this.loadingModules = true;
    this.apiService
      .getCourseModules(courseId, this.userId || undefined)
      .pipe(catchError(() => of([])))
      .subscribe({
        next: (moduleResponse: any) => {
          const modules = this.extractModules(moduleResponse, courseId);
          if (modules.length > 0) {
            this.availableModules = modules;
            this.apiService.saveModulesData(modules);
            this.lessonForm.get('moduleId')?.setValue(modules[0].id);
            this.updateModuleGateState();
            return;
          }

          this.coursesService.getCourseById(courseId, this.userId || undefined).subscribe({
            next: (response) => {
              const rawCourse = response?.data ?? response;
              const fallbackModules = this.extractModules(rawCourse?.modules || rawCourse?.courseModules || [], courseId);
              if (fallbackModules.length > 0) {
                this.availableModules = fallbackModules;
                this.apiService.saveModulesData(fallbackModules);
                this.lessonForm.get('moduleId')?.setValue(fallbackModules[0].id);
              }
              this.updateModuleGateState();
            },
            error: () => {
              this.updateModuleGateState();
            },
            complete: () => {
              this.loadingModules = false;
            },
          });
        },
        error: () => {
          this.updateModuleGateState();
          this.loadingModules = false;
        },
        complete: () => {
          if (!this.loadingModules) return;
          this.loadingModules = false;
        },
      });
  }

  goToCreateModule(): void {
    this.router.navigate(['/instructor-layout/create-module']);
  }

  private updateModuleGateState(): void {
    this.noModulesFound = this.availableModules.length === 0;
    if (this.noModulesFound) {
      this.lessonForm.get('moduleId')?.setValue(null);
    }
  }

  private extractModules(response: any, courseId: number): any[] {
    const list = this.extractList(response);
    return list.filter((module: any) => {
      const moduleCourseId = Number(module?.courseId ?? module?.course?.id ?? module?.course?.courseId ?? 0);
      return moduleCourseId > 0 ? moduleCourseId === courseId : true;
    });
  }

  private extractList(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.courses)) return response.courses;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    return [];
  }
}
