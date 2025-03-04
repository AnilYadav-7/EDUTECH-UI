import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { LoginToDiffAccPopupComponent } from './login-to-diff-acc-popup/login-to-diff-acc-popup.component';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-login-main',
  standalone: true,
  imports: [
    MatIconModule,
    MatDialogModule,
  ],
  templateUrl: './login-main.component.html',
  styleUrl: './login-main.component.scss'
})
export class LoginMainComponent implements OnInit{
  user: any;
  loggedIn: boolean | undefined;
  constructor(
    private router: Router,
    private dialog: MatDialog,
    private http: HttpClient
  ){}
  ngOnInit(): void {
    window.onload = () => {
      google.accounts.id.initialize({
        client_id: '282387866257-nkoqplsvhptndjn1e8spi3aaio7vkr3g.apps.googleusercontent.com',
        callback: this.handleCredentialResponse.bind(this)
      });
      google.accounts.id.renderButton(
        document.getElementById('google-signin-button'),
        { theme: 'outline', size: 'large' }
      );
    };
  }
  handleCredentialResponse(response: any): void {
    console.log('Encoded JWT ID token: ' + response.credential);
    this.sendGoogleTokenToBackend(response.credential);
  }

  sendGoogleTokenToBackend(idToken: string): void {
    this.http.post('http://localhost:8080/auth/google', { token: idToken })
      .subscribe(response => {
        console.log(response);
      });
  }
  LogInToDifferentAccount(): void{
    this.dialog.open(LoginToDiffAccPopupComponent);
  }

  navigateToRegister(){
    this.router.navigate(['/register']);
  }
  navigateToLogin(){
    this.router.navigate(['/login']);
  }
}
