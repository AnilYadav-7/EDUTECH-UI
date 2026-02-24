import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { CourseContentSidebarComponent } from '../course-content-sidebar/course-content-sidebar.component';
import { CoursesService } from '../course-enrollment/courses.service';
import { VideoService } from './video.service';
import { SafeUrlPipe } from 'src/app/shared/pipes/safe-url.pipe';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { ApiService } from 'src/app/core/services/apiservice/api.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  standalone: true,
  selector: 'app-course-content',
  templateUrl: './course-content.component.html',
  styleUrls: ['./course-content.component.scss'],
  imports: [CommonModule, CourseContentSidebarComponent, SafeUrlPipe],
})
export class CourseContentComponent implements OnInit, OnDestroy {
  courseId!: number;
  currentLessonId!: number;
  userId: number = 0;
  course: any;
  currentLesson: any;
  embedUrl: string = '';
  activeTab: string = 'overview';
  watchedSeconds: number = 0;
  watchProgress: number = 0;
  private watchInterval: any;

  constructor(
    private route: ActivatedRoute,
    private courseService: CoursesService,
    private videoService: VideoService,
    private authService: AuthService,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.userId = Number(this.authService.getId()) || 0;
    this.route.params.subscribe((params) => {
      this.courseId = Number(params['id']);
      this.loadCourseDetails(this.courseId);
    });
  }

  loadLesson(lesson: any) {
    this.currentLesson = lesson;
    this.currentLessonId = lesson.id;
    this.embedUrl = '';

    const lessonType = (lesson?.type || '').toUpperCase();
    const videoUrl = lesson?.videoUrl || lesson?.youtubeUrl || lesson?.video_link || '';
    if (lessonType === 'VIDEO' && videoUrl) {
      this.embedUrl = this.videoService.getEmbedUrl(videoUrl);
      this.startWatchTracking();
    }
  }

  startWatchTracking() {
    if (this.watchInterval) clearInterval(this.watchInterval);
    if (!this.currentLessonId || !this.userId) return;
    
    this.watchInterval = setInterval(() => {
      this.watchedSeconds += 30;
      this.videoService.updateWatchTime(this.currentLessonId, this.userId, this.watchedSeconds)
        .subscribe();
    }, 30000);
  }

  onLessonSelect(lesson: any) {
    this.loadLesson(lesson);
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }

  ngOnDestroy() {
    if (this.watchInterval) clearInterval(this.watchInterval);
  }

  private loadCourseDetails(courseId: number): void {
    const fallbackCourse = this.courseService.getCourses1();
    const userId = Number(this.authService.getId());

    this.courseService.getCourseById(courseId, userId || undefined).subscribe({
      next: (response) => {
        const rawCourse = response?.data ?? response;
        const normalized = this.normalizeCourse(rawCourse || fallbackCourse);
        if (normalized?.modules?.length > 0) {
          this.course = normalized;
          this.loadFirstLesson();
          return;
        }

        // Some APIs return course without modules for role/user filters; retry without userId.
        this.loadCourseDetailsWithoutUser(courseId, fallbackCourse);
      },
      error: () => {
        this.loadCourseDetailsWithoutUser(courseId, fallbackCourse);
      },
    });
  }

  private loadCourseDetailsWithoutUser(courseId: number, fallbackCourse: any): void {
    this.courseService.getCourseById(courseId).subscribe({
      next: (response) => {
        const rawCourse = response?.data ?? response;
        const normalized = this.normalizeCourse(rawCourse || fallbackCourse);
        if (normalized?.modules?.length > 0) {
          this.course = normalized;
          this.loadFirstLesson();
          return;
        }

        this.loadModulesAndLessonsFromSeparateApis(normalized || fallbackCourse);
      },
      error: () => {
        this.loadModulesAndLessonsFromSeparateApis(this.normalizeCourse(fallbackCourse));
      },
    });
  }

  private normalizeCourse(rawCourse: any): any {
    if (!rawCourse) return null;
    const modules =
      rawCourse.modules ||
      rawCourse.courseModules ||
      rawCourse.moduleDtos ||
      rawCourse.moduleList ||
      [];

    const rootLessons = this.extractRootLevelLessons(rawCourse);
    const normalizedModules = Array.isArray(modules)
      ? modules.map((module: any, index: number) => {
          const moduleId = Number(module.id ?? module.moduleId ?? module.courseModuleId ?? 0);
          const lessons =
            module.lessons ||
            module.lessonList ||
            module.lessonDtos ||
            module.lessonsDto ||
            module.courseLessons ||
            [];

          const rootMappedLessons = rootLessons.filter((lesson: any) => {
            const linkedModuleId = Number(
              lesson?.moduleId ?? lesson?.courseModuleId ?? lesson?.module?.id ?? lesson?.courseModule?.id ?? 0
            );
            return moduleId > 0 && linkedModuleId > 0 && linkedModuleId === moduleId;
          });

          const normalizedLessons = Array.isArray(lessons)
            ? lessons
                .map((lesson: any, lessonIndex: number) => this.normalizeLesson(lesson, lessonIndex))
                .sort((a: any, b: any) => (a.lessonOrder || 0) - (b.lessonOrder || 0))
            : [];

          if (normalizedLessons.length === 0 && rootMappedLessons.length > 0) {
            rootMappedLessons.forEach((lesson: any, lessonIndex: number) => {
              normalizedLessons.push(this.normalizeLesson(lesson, lessonIndex));
            });
          }

          return {
            ...module,
            id: module.id ?? module.moduleId ?? module.moduleOrder ?? index + 1,
            moduleOrder: Number(module.moduleOrder ?? module.order ?? index + 1),
            moduleName: module.moduleName || module.title || module.name || `Module ${index + 1}`,
            lessons: normalizedLessons,
          };
        })
        .sort((a: any, b: any) => (a.moduleOrder || 0) - (b.moduleOrder || 0))
      : [];

    // Fallback: if backend returns flat lessons list at course level
    if (normalizedModules.length === 0 && rootLessons.length > 0) {
      normalizedModules.push({
        id: 1,
        moduleOrder: 1,
        moduleName: 'Course Lessons',
        lessons: rootLessons
          .map((lesson: any, index: number) => this.normalizeLesson(lesson, index))
          .sort((a: any, b: any) => (a.lessonOrder || 0) - (b.lessonOrder || 0)),
      });
    }

    return {
      ...rawCourse,
      modules: normalizedModules,
    };
  }

  private loadFirstLesson(): void {
    const firstModuleWithLessons = (this.course?.modules || []).find(
      (module: any) => Array.isArray(module?.lessons) && module.lessons.length > 0
    );
    const firstLesson = firstModuleWithLessons?.lessons?.[0];
    if (firstLesson) {
      this.loadLesson(firstLesson);
    }
  }

  private normalizeLesson(lesson: any, lessonIndex: number): any {
    const resolvedType = (
      lesson?.type ||
      lesson?.lessonType ||
      (lesson?.videoUrl || lesson?.youtubeUrl || lesson?.video_link ? 'VIDEO' : 'NOTES')
    )
      .toString()
      .toUpperCase();
    return {
      ...lesson,
      id: lesson?.id ?? lesson?.lessonId ?? lessonIndex + 1,
      title: lesson?.title || lesson?.lessonTitle || `Lesson ${lessonIndex + 1}`,
      description: lesson?.description || lesson?.content || '',
      content: lesson?.content || lesson?.description || '',
      type: resolvedType,
      lessonOrder: Number(lesson?.lessonOrder ?? lesson?.order ?? lessonIndex + 1),
      videoUrl: lesson?.videoUrl || lesson?.youtubeUrl || lesson?.video_link || lesson?.videoLink || '',
    };
  }

  private extractRootLevelLessons(rawCourse: any): any[] {
    if (!rawCourse) return [];
    const candidates = [
      rawCourse.lessons,
      rawCourse.lessonDtos,
      rawCourse.lessonsDto,
      rawCourse.data?.lessons,
      rawCourse.data?.lessonDtos,
    ];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate;
      }
    }
    return [];
  }

  private getWorkflowFallbackCourse(baseCourse: any): any {
    const workflowCourseId = Number(this.apiService.getCourseId() || this.apiService.getCourseData()?.id || 0);
    if (!workflowCourseId || workflowCourseId !== this.courseId) {
      return baseCourse;
    }

    const workflowModules = this.apiService.getModulesData() || [];
    if (!Array.isArray(workflowModules) || workflowModules.length === 0) {
      return baseCourse;
    }

    const workflowLessons = this.apiService.getLessonsData() || [];
    const modules = workflowModules
      .map((module: any, index: number) => {
        const moduleId = Number(module?.id ?? module?.moduleId ?? index + 1);
        const mappedLessons = workflowLessons
          .filter((lesson: any) => Number(lesson?.moduleId ?? lesson?.courseModuleId ?? 0) === moduleId)
          .map((lesson: any, lessonIndex: number) => this.normalizeLesson(lesson, lessonIndex));

        return {
          ...module,
          id: moduleId,
          moduleOrder: Number(module?.moduleOrder ?? module?.order ?? index + 1),
          moduleName: module?.moduleName || module?.title || module?.name || `Module ${index + 1}`,
          lessons: mappedLessons,
        };
      })
      .sort((a: any, b: any) => (a.moduleOrder || 0) - (b.moduleOrder || 0));

    return {
      ...(baseCourse || {}),
      id: this.courseId,
      modules,
    };
  }

  private loadModulesAndLessonsFromSeparateApis(baseCourse: any): void {
    const userId = this.userId || undefined;
    this.apiService.getCourseModules(this.courseId, userId).pipe(
      catchError(() => this.apiService.getAllCourseModules(userId)),
      catchError(() => of([]))
    ).subscribe({
      next: (moduleResponse: any) => {
        const allModules = this.extractList(moduleResponse);
        const modules = allModules.filter((module: any) => this.belongsToCourse(module, this.courseId));

        if (!modules.length) {
          this.course = this.getWorkflowFallbackCourse(baseCourse);
          this.loadFirstLesson();
          return;
        }

        const lessonRequests = modules.map((module: any) =>
          this.apiService.getLessonsByModuleId(Number(module.id ?? module.moduleId), userId).pipe(
            catchError(() => of([]))
          )
        );

        forkJoin(lessonRequests).subscribe({
          next: (lessonResponses: any[]) => {
            const stitchedCourse = {
              ...(baseCourse || {}),
              id: this.courseId,
              modules: modules.map((module: any, index: number) => {
                const lessons = this.extractList(lessonResponses[index]);
                return {
                  ...module,
                  id: module?.id ?? module?.moduleId ?? index + 1,
                  moduleOrder: Number(module?.moduleOrder ?? module?.order ?? index + 1),
                  moduleName: module?.moduleName || module?.title || module?.name || `Module ${index + 1}`,
                  lessons: lessons.map((lesson: any, lessonIndex: number) => this.normalizeLesson(lesson, lessonIndex)),
                };
              }),
            };

            this.course = this.normalizeCourse(stitchedCourse);
            this.loadFirstLesson();
          },
          error: () => {
            this.course = this.getWorkflowFallbackCourse(baseCourse);
            this.loadFirstLesson();
          },
        });
      },
      error: () => {
        this.course = this.getWorkflowFallbackCourse(baseCourse);
        this.loadFirstLesson();
      },
    });
  }

  private extractList(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    return [];
  }

  private belongsToCourse(module: any, courseId: number): boolean {
    const moduleCourseId = Number(
      module?.courseId ?? module?.course?.id ?? module?.course?.courseId ?? module?.courseID ?? 0
    );
    return moduleCourseId > 0 ? moduleCourseId === courseId : true;
  }
}
