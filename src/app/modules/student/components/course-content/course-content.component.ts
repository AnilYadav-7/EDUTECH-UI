import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { CourseContentSidebarComponent } from '../course-content-sidebar/course-content-sidebar.component';
import { CoursesService } from '../course-enrollment/courses.service';
import { VideoService } from './video.service';
import { SafeUrlPipe } from 'src/app/shared/pipes/safe-url.pipe';

@Component({
  standalone: true,
  selector: 'app-course-content',
  templateUrl: './course-content.component.html',
  styleUrls: ['./course-content.component.scss'],
  imports: [CommonModule, CourseContentSidebarComponent, SafeUrlPipe],
})
export class CourseContentComponent implements OnInit, OnDestroy {
  courseId!: number;
  currentLessonId!: number;
  userId: number = 1;
  course: any;
  currentLesson: any;
  embedUrl: string = '';
  activeTab: string = 'overview';
  watchedSeconds: number = 0;
  watchProgress: number = 0;
  private watchInterval: any;

  constructor(
    private route: ActivatedRoute,
    private courseService: CoursesService,
    private videoService: VideoService
  ) {}

  ngOnInit() {
    this.course = this.courseService.getCourses1();
    
    this.route.params.subscribe((params) => {
      this.courseId = params['id'];
      if (this.course?.modules?.[0]?.lessons?.[0]) {
        this.loadLesson(this.course.modules[0].lessons[0]);
      }
    });
  }

  loadLesson(lesson: any) {
    this.currentLesson = lesson;
    this.currentLessonId = lesson.id;
    
    if (lesson.videoUrl) {
      this.embedUrl = this.videoService.getEmbedUrl(lesson.videoUrl);
      this.startWatchTracking();
    }
  }

  startWatchTracking() {
    if (this.watchInterval) clearInterval(this.watchInterval);
    
    this.watchInterval = setInterval(() => {
      this.watchedSeconds += 30;
      this.videoService.updateWatchTime(this.currentLessonId, this.userId, this.watchedSeconds)
        .subscribe();
    }, 30000);
  }

  onLessonSelect(lesson: any) {
    this.loadLesson(lesson);
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }

  ngOnDestroy() {
    if (this.watchInterval) clearInterval(this.watchInterval);
  }
}
