import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { MSearchButtonComponent } from '../../m-framework/components/m-search-button/m-search-button.component';
import { MAhaComponent } from '../../m-framework/components/m-aha/m-aha.component';
import { ActivityService } from '../../services/activity.service';
import { SensorService } from '../../services/sensor.service';
import { Activity, ActivityType } from '../../data/Activity';
import { ErrorWarning } from '../../data/ErrorWarning';

@Component({
    selector: 'app-activities',
    standalone: true,
    imports: [CommonModule, FormsModule, MContainerComponent, MSearchButtonComponent, MAhaComponent],
    templateUrl: './activities.component.html',
    styleUrl: './activities.component.css'
})
export class ActivitiesComponent implements OnInit {
    activities: Activity[] = [];
    filteredActivities: Activity[] = [];
    errorsWarnings: ErrorWarning[] = [];
    showModal: boolean = false;
    editMode: boolean = false;
    currentActivity: Activity = new Activity();
    activityTypes: ActivityType[] = ['Study Session', 'Lab Work', 'Project Work', 'Field Task', 'Meeting', 'Research', 'Other'];
    alertMessage: string = '';
    alertType: 'success' | 'error' | 'warning' = 'success';
    showAlert: boolean = false;
    isAutoTracking: boolean = false;
    showErrorsWarnings: boolean = true;

    constructor(private activityService: ActivityService, private sensorService: SensorService) { }

    ngOnInit(): void {
        this.loadActivities();
        this.loadErrorsWarnings();
        this.activityService.subscribe(() => { this.loadActivities(); this.loadErrorsWarnings(); });
        this.sensorService.subscribe((data: any) => { this.isAutoTracking = data.status === 'tracking'; });
    }

    private loadActivities(): void { this.activities = this.activityService.getActivities(); this.filteredActivities = [...this.activities]; }
    private loadErrorsWarnings(): void { this.errorsWarnings = this.activityService.getErrorsWarnings(); }
    getErrorCount(): number { return this.errorsWarnings.filter(ew => ew.type === 'Error').length; }
    getWarningCount(): number { return this.errorsWarnings.filter(ew => ew.type === 'Warning').length; }
    getErrorWarningClass(type: string): string { return type === 'Error' ? 'badge-error' : 'badge-warning'; }
    toggleErrorsWarnings(): void { this.showErrorsWarnings = !this.showErrorsWarnings; }
    clearErrorsWarnings(): void { this.errorsWarnings = []; this.showAlertMessage('Errors and warnings cleared', 'success'); }

    onSearch(query: string): void {
        if (!query) { this.filteredActivities = [...this.activities]; return; }
        const lower = query.toLowerCase();
        this.filteredActivities = this.activities.filter(a =>
            a.type.toLowerCase().includes(lower) || (a.notes && a.notes.toLowerCase().includes(lower))
        );
    }

    openAddModal(): void {
        if (this.isAutoTracking) { this.showAlertMessage('Manual entry disabled during auto-tracking', 'warning'); return; }
        this.editMode = false;
        this.currentActivity = new Activity();
        this.currentActivity.date = new Date().toISOString().split('T')[0];
        this.currentActivity.startTime = new Date().toTimeString().slice(0, 5);
        this.currentActivity.latitude = 24.4539;
        this.currentActivity.longitude = 54.3773;
        this.showModal = true;
    }

    openEditModal(activity: Activity): void {
        if (this.isAutoTracking) { this.showAlertMessage('Manual entry disabled during auto-tracking', 'warning'); return; }
        this.editMode = true;
        this.currentActivity = new Activity(activity);
        this.showModal = true;
    }

    async saveActivity(): Promise<void> {
        if (!this.currentActivity.type || !this.currentActivity.date || !this.currentActivity.startTime || !this.currentActivity.duration) {
            this.showAlertMessage('Please fill all required fields', 'error'); return;
        }
        let result;
        if (this.editMode) { result = await this.activityService.updateActivity(this.currentActivity); }
        else { result = await this.activityService.addActivity(this.currentActivity); }
        if (result.errors && result.errors.length > 0) {
            const hasErrors = result.errors.some(e => e.type === 'Error');
            if (hasErrors) {
                this.showAlertMessage(`Cannot save: ${result.errors.filter(e => e.type === 'Error').map(e => e.description).join(', ')}`, 'error');
                this.loadErrorsWarnings(); return;
            } else {
                this.showAlertMessage(`Activity saved with warnings: ${result.errors.filter(e => e.type === 'Warning').map(e => e.description).join(', ')}`, 'warning');
            }
        }
        if (result.success) {
            this.showAlertMessage(this.editMode ? 'Activity updated' : 'Activity created', 'success');
            this.showModal = false;
            this.loadActivities(); this.loadErrorsWarnings();
        }
    }

    async deleteActivity(activity: Activity): Promise<void> {
        if (!confirm(`Delete "${activity.type}" activity?`)) return;
        const success = await this.activityService.deleteActivity(activity.id);
        if (success) { this.showAlertMessage('Activity deleted', 'success'); this.loadActivities(); this.loadErrorsWarnings(); }
    }

    closeModal(): void { this.showModal = false; }

    formatDate(dateStr: string): string {
        return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    }

    getActivityIcon(type: ActivityType): string {
        const icons: Record<string, string> = {
            'Study Session': '📚', 'Lab Work': '🔬', 'Project Work': '💼',
            'Field Task': '🏃', 'Meeting': '👥', 'Research': '🔍', 'Other': '📝'
        };
        return icons[type] || '📝';
    }

    private showAlertMessage(message: string, type: 'success' | 'error' | 'warning'): void {
        this.alertMessage = message; this.alertType = type; this.showAlert = true;
        setTimeout(() => { this.showAlert = false; }, 5000);
    }
}

// wellness-sync-jiz1oc
