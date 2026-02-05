import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { MCardComponent } from '../../m-framework/components/m-card/m-card.component';
import { MSearchButtonComponent } from '../../m-framework/components/m-search-button/m-search-button.component';
import { MAhaComponent } from '../../m-framework/components/m-aha/m-aha.component';
import { ActivityService } from '../../services/activity.service';
import { Activity } from '../../data/Activity';
import { ErrorWarning } from '../../data/ErrorWarning';

@Component({
    selector: 'app-history',
    standalone: true,
    imports: [CommonModule, FormsModule, MContainerComponent, MCardComponent, MSearchButtonComponent, MAhaComponent],
    templateUrl: './history.component.html',
    styleUrl: './history.component.css'
})
export class HistoryComponent implements OnInit {
    activeTab = 'activities';
    activities: Activity[] = [];
    filteredActivities: Activity[] = [];
    errorsWarnings: ErrorWarning[] = [];
    searchQuery = '';
    startDate = '';
    endDate = '';
    summary = { totalActivities: 0, totalDuration: 0, avgDuration: 0, mostCommon: '', errorCount: 0, warningCount: 0 };
    alertMessage = '';
    alertType: 'success' | 'error' | 'warning' = 'success';
    showAlert = false;

    constructor(private activityService: ActivityService) { }

    ngOnInit(): void {
        const today = new Date();
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
        this.endDate = today.toISOString().split('T')[0];
        this.startDate = lastMonth.toISOString().split('T')[0];
        this.loadData();
        this.activityService.subscribe(() => this.loadData());
    }

    private loadData(): void {
        this.activities = this.activityService.getActivities();
        this.errorsWarnings = this.activityService.getErrorsWarnings();
        this.filterActivities();
        this.calculateSummary();
    }

    filterActivities(): void {
        this.filteredActivities = this.activities.filter(a => {
            const dateMatch = (!this.startDate || a.date >= this.startDate) && (!this.endDate || a.date <= this.endDate);
            const searchMatch = !this.searchQuery || a.type.toLowerCase().includes(this.searchQuery.toLowerCase()) || (a.notes && a.notes.toLowerCase().includes(this.searchQuery.toLowerCase()));
            return dateMatch && searchMatch;
        });
    }

    onSearch(query: string): void { this.searchQuery = query; this.filterActivities(); }

    private calculateSummary(): void {
        const f = this.filteredActivities;
        this.summary.totalActivities = f.length;
        this.summary.totalDuration = f.reduce((sum, a) => sum + a.duration, 0);
        this.summary.avgDuration = f.length > 0 ? Math.round(this.summary.totalDuration / f.length) : 0;
        const tc: Record<string, number> = {};
        f.forEach(a => { tc[a.type] = (tc[a.type] || 0) + 1; });
        this.summary.mostCommon = Object.entries(tc).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
        this.summary.errorCount = this.errorsWarnings.filter(e => e.type === 'Error').length;
        this.summary.warningCount = this.errorsWarnings.filter(e => e.type === 'Warning').length;
    }

    deleteActivity(id: string): void {
        if (confirm('Delete this activity?')) { this.activityService.deleteActivity(id); this.showAlertMessage('Activity deleted', 'success'); }
    }

    exportData(): void {
        const data = { activities: this.filteredActivities, errorsWarnings: this.errorsWarnings, summary: this.summary, exportDate: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'infrastructure-history-' + new Date().toISOString().split('T')[0] + '.json';
        a.click();
        URL.revokeObjectURL(url);
        this.showAlertMessage('Data exported', 'success');
    }

    private showAlertMessage(message: string, type: 'success' | 'error' | 'warning'): void {
        this.alertMessage = message; this.alertType = type; this.showAlert = true;
        setTimeout(() => this.showAlert = false, 3000);
    }

    getActivityIcon(type: string): string { return this.activityService.getActivityIcon(type); }
    getErrorTypeColor(type: string): string { return type === 'Error' ? '#ef4444' : '#f59e0b'; }
}

// wellness-sync-i3jk3k
