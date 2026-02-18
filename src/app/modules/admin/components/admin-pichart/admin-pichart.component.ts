import { Component } from '@angular/core';
import { ChartData, ChartType } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { UserService } from 'src/app/core/services/userservice/user.service';

@Component({
  selector: 'app-admin-pichart',
  standalone: true,
  imports: [BaseChartDirective],
  templateUrl: './admin-pichart.component.html', 
  styleUrl: './admin-pichart.component.scss'
})
export class AdminPichartComponent {
  public pieChartType: ChartType = 'pie';
  public pieChartData: ChartData<'pie', number[], string | string[]> = {
    labels: ['Students', 'Admins', 'Instructors'],
    datasets: [{
      data: [0, 0, 0]
    }]
  };
  isLoading: boolean = true;
  constructor(private userService: UserService) {} 

  ngOnInit() {
    this.fetchUserCounts();
  }

  fetchUserCounts(): void {
    this.userService.getUserCounts()
      .subscribe((response) => {
        if (response && response.data) {
          const userCounts = response.data;
          this.updateChartData(userCounts.students, userCounts.admins, userCounts.instructors);
          this.isLoading = false;
        }
      }, (error) => {
        console.error('Error fetching user counts:', error);
        this.isLoading = false;
      });
  }
  updateChartData(students: number, admins: number, instructors: number) {
    this.pieChartData.datasets[0].data = [students, admins, instructors];
    this.pieChartData = { ...this.pieChartData };
  }
}
