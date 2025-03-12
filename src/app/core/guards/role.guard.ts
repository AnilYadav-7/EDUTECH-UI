import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { Role } from 'src/app/role/role.enum';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {

  constructor(private router: Router, private tokenService: TokenService) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const requiredRoles: Role[] = next.data['roles'] || [];
    const userRole: Role | null = this.tokenService.getUserRole(); 
 

    if (!userRole || !requiredRoles.includes(userRole)) {
      console.error('RoleGuard: Access denied. User role:', userRole, 'Required roles:', requiredRoles);
      this.router.navigate(['/access-denied']);
      return false;
    }

    return true;
  }
}
 