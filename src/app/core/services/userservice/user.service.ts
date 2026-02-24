import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { User } from 'src/app/models/user.model';
import { AuthService } from '../authservice/auth.service';
import { TokenService } from '../tokenservice/token.service';

@Injectable({
  providedIn: 'root'
})
export class UserService { 
  private apiUrl = 'http://localhost:8080/api/v1/users'; 

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private tokenService: TokenService
  ) {}

  private getAuthHeaders(isJson = true): HttpHeaders {
    const token = this.tokenService.getAccessToken();
    let headers = new HttpHeaders();

    if (isJson) {
      headers = headers.set('Content-Type', 'application/json');
    }

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  // Method to fetch all users
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  // Method to fetch a user by ID
  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  // Method to delete a user
  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  updateEmail(id: number, email: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/email`, { email }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  requestPasswordReset(email: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/request-password-reset`, { email }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  sendForgotPasswordOtp(email: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/forgot-password/send-otp`, { email }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  verifyForgotPasswordOtp(email: string, otp: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/forgot-password/verify-otp`, { email, otp }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  resetForgotPassword(email: string, newPassword: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/forgot-password/reset`, { email, newPassword }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  resetPassword(token: string, newPassword: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/reset-password`, { token, newPassword }, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  getUserCounts(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/user-counts`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  uploadProfileImage(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<any>(`${this.apiUrl}/upload-image/${id}`, formData, {
      headers: this.getAuthHeaders(false)
    }).pipe(
      catchError(this.authService.handleError)
    );
  }

  getProfileImage(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/profile-image/${id}`, {
      headers: this.getAuthHeaders(false),
      responseType: 'blob'
    }).pipe(
      catchError(this.authService.handleError)
    );
  }
}
