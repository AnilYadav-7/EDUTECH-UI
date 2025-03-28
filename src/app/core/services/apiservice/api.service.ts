import { HttpClient, HttpHeaders } from '@angular/common/http';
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
  private lessonData: any = {};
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

  getModuleData(): any {
    return this.moduleData;
  }

  saveLessonData(data: any): void {
    this.lessonData = data;
  }

  getLessonData(): any {
    return this.lessonData;
  }

  getCourseId(): number | null {
    return this.currentCourseId;
  }

  getModuleId(): number | null {
    return this.currentModuleId;
  }

  private getHeaders(): HttpHeaders {
    const token = this.tokenService.getAccessToken();
    console.log(token);

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
  }

  createCourse(course: any): Observable<any> {
    return this.http.post(`${environment.courseUrl}`, course, { headers: this.getHeaders() });
  }

  createCourseModule(courseModule: any): Observable<any> {
    return this.http.post(`${environment.courseModuleUrl}`, courseModule, { headers: this.getHeaders() });
  }

  createLesson(lesson: any): Observable<any> {
    return this.http.post(`${environment.lessonUrl}`, lesson, { headers: this.getHeaders() });
  }
}