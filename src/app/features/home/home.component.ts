import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { ActivityService } from '../../services/activity.service';
import { DailySummary } from '../../data/DailySummary';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, RouterModule, MContainerComponent],
    templateUrl: './home.component.html',
    styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
    todaySummary: DailySummary = new DailySummary();

    constructor(private activityService: ActivityService) { }

    ngOnInit(): void {
        this.loadTodaySummary();
        this.activityService.subscribe(() => this.loadTodaySummary());
    }

    private loadTodaySummary(): void {
        const today = new Date().toISOString().split('T')[0];
        this.todaySummary = this.activityService.getDailySummary(today);
    }

    getStatusColor(status: string): string {
        return DailySummary.getStatusColor(status as any);
    }
}

// wellness-sync-8q2hgb
