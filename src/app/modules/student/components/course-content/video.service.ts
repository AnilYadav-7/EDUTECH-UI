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
    if (!url) return '';

    const normalized = url.trim();
    const patterns = [
      /[?&]v=([^&#]{11})/,
      /youtu\.be\/([^?&#]{11})/,
      /youtube\.com\/embed\/([^?&#]{11})/,
      /youtube\.com\/shorts\/([^?&#]{11})/,
    ];

    for (const pattern of patterns) {
      const match = normalized.match(pattern);
      if (match?.[1]) {
        return match[1];
      }
    }

    return '';
  }

  getEmbedUrl(videoUrl: string): string {
    const videoId = this.extractYouTubeId(videoUrl);
    return videoId ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1` : '';
  }
}
