import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { MCardComponent } from '../../m-framework/components/m-card/m-card.component';
import { MResultBoxComponent } from '../../m-framework/components/m-result-box/m-result-box.component';
import { ActivityService } from '../../services/activity.service';
import { Activity, ActivityType } from '../../data/Activity';
import { DailySummary, UtilizationStatus } from '../../data/DailySummary';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, MContainerComponent, MCardComponent, MResultBoxComponent],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
    todaySummary: DailySummary = new DailySummary();
    todayActivities: Activity[] = [];
    weeklyData: { date: string; duration: number; status: UtilizationStatus }[] = [];

    constructor(private activityService: ActivityService) { }

    ngOnInit(): void {
        this.loadData();
        this.activityService.subscribe(() => this.loadData());
    }

    private loadData(): void {
        const today = new Date().toISOString().split('T')[0];
        this.todaySummary = this.activityService.getDailySummary(today);
        this.todayActivities = this.activityService.getActivities().filter(a => a.date === today);
        this.loadWeeklyData();
    }

    private loadWeeklyData(): void {
        this.weeklyData = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            const summary = this.activityService.getDailySummary(dateStr);
            this.weeklyData.push({ date: dateStr, duration: summary.totalDuration, status: summary.status });
        }
    }

    getStatusColor(status: string): string { return DailySummary.getStatusColor(status as UtilizationStatus); }
    getActivityIcon(type: ActivityType): string { return this.activityService.getActivityIcon(type); }
    getDayName(dateStr: string): string { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(dateStr).getDay()]; }
    getBarHeight(duration: number): number { return Math.min(100, (duration / 240) * 100); }
    getProgressWidth(): number { return Math.min(100, (this.todaySummary.totalDuration / 240) * 100); }
}

// wellness-sync-yq51li
