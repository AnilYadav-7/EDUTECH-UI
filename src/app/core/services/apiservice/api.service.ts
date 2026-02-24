import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TokenService } from '../tokenservice/token.service';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private courseData: any = {};
  private moduleData: any = {};
  private modulesData: any[] = [];
  private lessonData: any = {};
  private lessonsData: any[] = [];
  private currentCourseId: number | null = null;
  private currentModuleId: number | null = null;

  constructor(private http: HttpClient, private tokenService: TokenService) {}

  saveCourseData(data: any): void {
    this.courseData = data;
    this.currentCourseId = data.id;
  }

  getCourseData(): any {
    return this.courseData;
  }

  saveModuleData(data: any): void {
    this.moduleData = data;
    this.currentModuleId = data.id;
  }

  saveModulesData(data: any[]): void {
    this.modulesData = (data ?? []).map((module: any, index: number) => ({
      ...module,
      id: module?.id ?? module?.moduleId ?? index + 1,
      moduleOrder: module?.moduleOrder ?? module?.order ?? index + 1,
      title: module?.title ?? module?.moduleName ?? `Module ${index + 1}`,
    }));
    if (this.modulesData.length > 0) {
      this.saveModuleData(this.modulesData[0]);
    }
  }

  getModuleData(): any {
    return this.moduleData;
  }

  getModulesData(): any[] {
    return this.modulesData;
  }

  saveLessonData(data: any): void {
    this.lessonData = data;
  }

  saveLessonsData(data: any[]): void {
    this.lessonsData = (data ?? []).map((lesson: any, index: number) => ({
      ...lesson,
      id: lesson?.id ?? lesson?.lessonId ?? index + 1,
      moduleId: lesson?.moduleId ?? lesson?.courseModuleId ?? lesson?.module?.id ?? null,
      lessonOrder: lesson?.lessonOrder ?? lesson?.order ?? index + 1,
      title: lesson?.title ?? lesson?.lessonTitle ?? `Lesson ${index + 1}`,
      type: (lesson?.type ?? lesson?.lessonType ?? 'VIDEO').toString().toUpperCase(),
      videoUrl: lesson?.videoUrl ?? lesson?.youtubeUrl ?? lesson?.videoLink ?? '',
    }));
  }

  getLessonData(): any {
    return this.lessonData;
  }

  getLessonsData(): any[] {
    return this.lessonsData;
  }

  getCourseId(): number | null {
    return this.currentCourseId;
  }

  getModuleId(): number | null {
    return this.currentModuleId;
  }

  clearWorkflowData(): void {
    this.courseData = {};
    this.moduleData = {};
    this.modulesData = [];
    this.lessonData = {};
    this.lessonsData = [];
    this.currentCourseId = null;
    this.currentModuleId = null;
  }

  private getHeaders(): HttpHeaders {
    const token = this.tokenService.getAccessToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
  }

  createCourse(course: any, userId: number): Observable<any> {
    return this.http.post(`${environment.courseUrl}?userId=${userId}`, course, { headers: this.getHeaders() });
  }

  createCourseModule(courseModule: any, userId: number): Observable<any> {
    return this.http.post(`${environment.courseModuleUrl}?userId=${userId}`, courseModule, { headers: this.getHeaders() });
  }

  createLesson(lesson: any, userId: number): Observable<any> {
    return this.http.post(`${environment.lessonUrl}?userId=${userId}`, lesson, { headers: this.getHeaders() });
  }

  getCourseModules(courseId: number, userId?: number): Observable<any> {
    let params = new HttpParams().set('courseId', String(courseId));
    if (userId) {
      params = params.set('userId', String(userId));
    }
    return this.http.get(environment.courseModuleUrl, { headers: this.getHeaders(), params });
  }

  getAllCourseModules(userId?: number): Observable<any> {
    let params = new HttpParams();
    if (userId) {
      params = params.set('userId', String(userId));
    }
    return this.http.get(environment.courseModuleUrl, { headers: this.getHeaders(), params });
  }

  getLessonsByModuleId(moduleId: number, userId?: number): Observable<any> {
    let params = new HttpParams().set('moduleId', String(moduleId));
    if (userId) {
      params = params.set('userId', String(userId));
    }
    return this.http.get(environment.lessonUrl, { headers: this.getHeaders(), params });
  }
}
