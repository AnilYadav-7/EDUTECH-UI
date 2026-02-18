import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, interval } from 'rxjs';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';

@Injectable({
  providedIn: 'root'
})
export class VideoService {
  private baseUrl = 'http://localhost:8080/api';
  private watchInterval: any;

  constructor(private http: HttpClient, private tokenService: TokenService) {}

  private getHeaders(): HttpHeaders {
    const token = this.tokenService.getAccessToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  getLesson(lessonId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/lessons/${lessonId}`, { headers: this.getHeaders() });
  }

  updateWatchTime(lessonId: number, userId: number, watchedSeconds: number): Observable<any> {
    return this.http.post(
      `${this.baseUrl}/progress/lesson/${lessonId}/watch-time`,
      null,
      { params: { userId: userId.toString(), watchedSeconds: watchedSeconds.toString() }, headers: this.getHeaders() }
    );
  }

  markLessonComplete(lessonId: number, userId: number): Observable<any> {
    return this.http.post(
      `${this.baseUrl}/progress/lesson/${lessonId}/complete`,
      null,
      { params: { userId: userId.toString() }, headers: this.getHeaders() }
    );
  }

  getLessonProgress(lessonId: number, userId: number): Observable<any> {
    return this.http.get(
      `${this.baseUrl}/progress/lesson/${lessonId}`,
      { params: { userId: userId.toString() }, headers: this.getHeaders() }
    );
  }

  extractYouTubeId(url: string): string {
    const match = url.match(/[?&]v=([^&#]*)|youtu\.be\/([^&#]*)/);
    return match && (match[1] || match[2]) ? (match[1] || match[2]) : '';
  }

  getEmbedUrl(videoUrl: string): string {
    const videoId = this.extractYouTubeId(videoUrl);
    return `https://www.youtube.com/embed/${videoId}?enablejsapi=1`;
  }
}
