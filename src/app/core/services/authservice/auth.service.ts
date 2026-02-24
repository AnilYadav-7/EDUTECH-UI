import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { Router } from '@angular/router';
import { TokenService } from '../tokenservice/token.service';
import { jwtDecode } from 'jwt-decode';
import { ApiService } from '../apiservice/api.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private courseUrl = environment.courseUrl;

  constructor(
    private http: HttpClient,
    private router: Router,
    private tokenService: TokenService,
    private apiService: ApiService
  ) {}

  postData(data: { name: string; description: string }): Observable<any> {
    const token = this.tokenService.getAccessToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
    return this.http.post(this.courseUrl, data, { headers });
  }

  public extractAuthSession(
    response: any,
    fallbackRefreshToken: string | null = null
  ): {
    accessToken: string | null;
    refreshToken: string | null;
    userId: string | number | null;
    role: string | string[] | null;
  } {
    const payload = response?.data ?? response ?? {};
    const accessToken = payload.accessToken ?? payload.token ?? response?.accessToken ?? response?.token ?? null;
    const refreshToken = payload.refreshToken ?? response?.refreshToken ?? fallbackRefreshToken;
    const userId = payload.userId ?? payload.id ?? response?.userId ?? response?.id ?? null;
    const role = payload.role ?? payload.roles ?? response?.role ?? response?.roles ?? null;

    return {
      accessToken: typeof accessToken === 'string' && accessToken.length > 0 ? accessToken : null,
      refreshToken: typeof refreshToken === 'string' && refreshToken.length > 0 ? refreshToken : null,
      userId: userId ?? null,
      role: role ?? null,
    };
  }

  /**
   * Retrieves the user ID from the access token.
   * @returns The user ID or null if token is invalid or not found.
   */
  getId(): string | null {
    const token = this.tokenService.getAccessToken();
    if (token) {
      try {
        const decodedToken: any = jwtDecode(token);
        return decodedToken.id || null;
      } catch (error) {
        console.error('Error decoding token:', error);
        return null;
      }
    }
    console.warn('No token found in cookies');
    return null;
  }
  /**
   * Registers a new user and stores the tokens.
   * @param user - User object containing username, email, password, etc.
   * @returns Observable of response with tokens (access token and refresh token).
   */
  register(user: {
    firstName?: string;
    lastName?: string;
    username: string;
    email: string;
    mobileNo: string;
    password: string;
    role?: string | string[];
  }): Observable<any> {
    return this.http
      .post<any>(`${this.apiUrl}/register`, user, {
        headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
      })
      .pipe(catchError(this.handleError));
  }

  /**
   * Logs in the user, stores the tokens, and returns the server response.
   * @param user - User credentials (email and password).
   * @returns Observable of response with tokens.
   */ 
  login(credentials: {
    username?: string;
    email?: string;
    mobileNo?: string;
    password: string;
  }): Observable<any> {
    return this.http
      .post(`${this.apiUrl}/login`, credentials, {
        headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
      })
      .pipe(catchError(this.handleError));
  }

  /**
   * Refreshes the access token using the stored refresh token.
   * @returns Observable of new access token response.
   */
  refreshAccessToken(): Observable<any> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken) {
      this.logout();
      return throwError(() => new Error('Refresh token is missing.'));
    }

    return this.http
      .post<any>(
        `${this.apiUrl}/refresh-token`,
        { refreshToken },
        {
          headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
        }
      )
      .pipe(
        map((response) => {
          const session = this.extractAuthSession(response, refreshToken);
          if (!session.accessToken || !session.refreshToken) {
            throw new Error('Invalid token response shape from refresh-token endpoint.');
          }
          this.tokenService.storeTokens(session.accessToken, session.refreshToken);
          return response;
        }),
        catchError((error: HttpErrorResponse | Error) => {
          this.logout();
          if (error instanceof HttpErrorResponse) {
            return this.handleError(error);
          }
          return throwError(() => error);
        })
      );
  }

  /**
   * Retrieves the access token from TokenService.
   * @returns The access token string or null if not found.
   */
  getAccessToken(): string | null {
    const token = this.tokenService.getAccessToken();
    if (token) {
      try {
        const decodedToken: any = jwtDecode(token);
        const currentTime = Math.floor(Date.now() / 1000);
        if (decodedToken.exp < currentTime) {
          console.error('Access token has expired');
          this.tokenService.clearTokens();
          return null;
        }
      } catch (error) {
        console.error('Error decoding token:', error);
        return null;
      }
    }
    return token;
  }
  /**
   * Refreshes the access token using the refresh token.
   * @returns Observable with the new tokens.
   */
  refreshToken(): Observable<any> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('Refresh token is missing.'));
    }

    return this.http
      .post(`${this.apiUrl}/refresh-token`, { refreshToken }, {
        headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
      })
      .pipe(catchError(this.handleError));
  }
  /**
   * Checks if a refresh token exists in cookies.
   * @returns True if refresh token exists, otherwise false.
   */
  hasRefreshToken(): boolean {
    return !!this.tokenService.getRefreshToken();
  }
    /**
   * Checks if the user is authenticated based on the presence of a valid access token.
   * @returns True if the user is authenticated, otherwise false.
   */

  isAuthenticated(): boolean {
    return !!this.tokenService.getAccessToken();
  }

  /**
   * Logs out the user by clearing tokens and redirecting to the login page.
   */
  logout(): void {
    this.tokenService.clearTokens();
    this.apiService.clearWorkflowData();
    this.router.navigate(['/login']);
  }

  /**
   * Handles HTTP errors gracefully and provides user-friendly messages.
   * @param error - The error from the HTTP request.
   * @returns Observable that throws an error with a user-friendly message.
   */
  public handleError(error: HttpErrorResponse): Observable<never> {
    console.error('HTTP Error:', error);
    let errorMessage = 'An unknown error occurred';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Client-side Error: ${error.error.message}`;
    } else {
      if (typeof error.error === 'string' && error.error.trim().length > 0) {
        errorMessage = error.error;
      } else if (error.error?.message) {
        errorMessage = `${error.error.message}`;
      } else if (error.status === 500) {
        errorMessage = 'Server error occurred. Please try again later.';
      } else {
        errorMessage = `Server-side Error: ${error.status} - ${error.message}`;
      }
    }
    return throwError(() => new Error(errorMessage));
  }
  /**
   * Handles Google login, stores the tokens, and returns the server response.
   * @param googleToken - The Google ID token.
   * @returns Observable of response with tokens.
   */
  googleLogin(googleToken: string): Observable<any> {
    return this.http
      .post<any>(
        `${this.apiUrl}/google`,
        { googleToken },
        {
          headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
        }
      )
      .pipe(catchError(this.handleError));
  }
}
