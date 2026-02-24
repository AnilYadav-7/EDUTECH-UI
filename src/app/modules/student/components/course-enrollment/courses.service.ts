import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
@Injectable({
  providedIn: 'root'
})
export class CoursesService {

  private apiUrl = environment.courseUrl;

  selectedCourse: any = null;

  constructor(private http: HttpClient, private tokenService: TokenService) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.tokenService.getAccessToken();
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  getCourses(): Observable<any> {
    return this.http.get<any>(this.apiUrl, { headers: this.getAuthHeaders() });
  }

  getCoursesByUserId(userId: number): Observable<any> {
    const params = new HttpParams().set('userId', String(userId));
    return this.http.get<any>(this.apiUrl, { params, headers: this.getAuthHeaders() });
  }

  getInstructorCourses(userId: number): Observable<any> {
    const params = new HttpParams().set('userId', String(userId));
    return this.http.get<any>(`${this.apiUrl}/instructor`, { params, headers: this.getAuthHeaders() });
  }

  getCourseById(courseId: number, userId?: number): Observable<any> {
    let params = new HttpParams();
    if (userId) {
      params = params.set('userId', String(userId));
    }
    return this.http.get<any>(`${this.apiUrl}/${courseId}`, { params, headers: this.getAuthHeaders() });
  }

  approveCourse(courseId: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${courseId}/approve`, {}, { headers: this.getAuthHeaders() });
  }

  rejectCourse(courseId: number, reason: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${courseId}/reject`, { reason }, { headers: this.getAuthHeaders() });
  }

  publishCourse(courseId: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${courseId}/publish`, {}, { headers: this.getAuthHeaders() });
  }

  getCourses1(): any {
    return this.selectedCourse;
  }

  setCourse(course: any): void {
    this.selectedCourse = course;
  }
}
