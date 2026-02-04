import { Injectable } from '@angular/core';
import { Activity, ActivityType } from '../data/Activity';
import { ErrorWarning } from '../data/ErrorWarning';
import { DailySummary } from '../data/DailySummary';
import { FirebaseService } from '../m-framework/services/firebase.service';

@Injectable({
    providedIn: 'root'
})
export class ActivityService {
    private activities: Activity[] = [];
    private errorsWarnings: ErrorWarning[] = [];
    private subscribers: Function[] = [];
    private readonly ACTIVITIES_COLLECTION = 'activities';
    private readonly ERRORS_COLLECTION = 'errors_warnings';
    private readonly STORAGE_KEY = 'cen_activities';
    private readonly ERRORS_KEY = 'cen_errors';
    private readonly MAX_DURATION = 360;
    private isFirebaseEnabled = true;

    constructor(private firebaseService: FirebaseService) {
        this.initializeService();
    }

    private async initializeService(): Promise<void> {
        if (this.isFirebaseEnabled) {
            try {
                await this.loadFromFirebase();
            } catch (error) {
                this.isFirebaseEnabled = false;
                this.loadFromLocalStorage();
            }
        } else {
            this.loadFromLocalStorage();
        }
    }

    subscribe(callback: Function): void {
        this.subscribers.push(callback);
    }

    private notify(): void {
        this.subscribers.forEach(cb => cb(this.activities));
    }

    private async loadFromFirebase(): Promise<void> {
        const [activitiesData, errorsData] = await Promise.all([
            this.firebaseService.getAll(this.ACTIVITIES_COLLECTION),
            this.firebaseService.getAll(this.ERRORS_COLLECTION)
        ]);
        this.activities = activitiesData.map((item: any) => new Activity(item));
        this.errorsWarnings = errorsData.map((item: any) => new ErrorWarning(item));
        this.saveToLocalStorage();
    }

    private loadFromLocalStorage(): void {
        const data = localStorage.getItem(this.STORAGE_KEY);
        if (data) this.activities = JSON.parse(data).map((item: any) => new Activity(item));
        const errorsData = localStorage.getItem(this.ERRORS_KEY);
        if (errorsData) this.errorsWarnings = JSON.parse(errorsData).map((item: any) => new ErrorWarning(item));
    }

    private saveToLocalStorage(): void {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.activities));
        localStorage.setItem(this.ERRORS_KEY, JSON.stringify(this.errorsWarnings));
    }

    getAll(): Activity[] { return [...this.activities]; }
    getActivities(): Activity[] { return this.getAll(); }
    getErrorsWarnings(): ErrorWarning[] { return [...this.errorsWarnings]; }
    getActivityById(id: string): Activity | undefined { return this.activities.find(a => a.id === id); }

    private async checkForDuplicate(activity: Activity, excludeId?: string): Promise<boolean> {
        return this.activities.filter(a => a.id !== excludeId).some(a =>
            a.type === activity.type && a.date === activity.date && a.startTime === activity.startTime
        );
    }

    validateActivity(activity: Activity, excludeId?: string): ErrorWarning[] {
        const errors: ErrorWarning[] = [];
        const otherActivities = this.activities.filter(a => a.id !== excludeId);

        for (const other of otherActivities) {
            if (activity.overlaps(other)) {
                errors.push(new ErrorWarning({
                    id: `err_${Date.now()}_overlap`, type: 'Error', category: 'Time Conflict',
                    activityName: activity.type, activityId: activity.id,
                    dateTime: new Date().toLocaleString(),
                    description: `"${activity.type}" overlaps with "${other.type}" on ${activity.date}`
                }));
            }
            if (activity.isDuplicate(other)) {
                errors.push(new ErrorWarning({
                    id: `err_${Date.now()}_dup`, type: 'Error', category: 'Duplicate Entry',
                    activityName: activity.type, activityId: activity.id,
                    dateTime: new Date().toLocaleString(),
                    description: `Duplicate entry detected for "${activity.type}" on ${activity.date} at ${activity.startTime}`
                }));
            }
        }

        if (activity.duration > this.MAX_DURATION) {
            errors.push(new ErrorWarning({
                id: `warn_${Date.now()}_dur`, type: 'Warning', category: 'Excessive Duration',
                activityName: activity.type, activityId: activity.id,
                dateTime: new Date().toLocaleString(),
                description: `"${activity.type}" duration (${activity.duration} min) exceeds ${this.MAX_DURATION} min limit`
            }));
        }

        if (!activity.latitude || !activity.longitude) {
            errors.push(new ErrorWarning({
                id: `warn_${Date.now()}_loc`, type: 'Warning', category: 'Missing Location',
                activityName: activity.type, activityId: activity.id,
                dateTime: new Date().toLocaleString(),
                description: `"${activity.type}" recorded without location data`
            }));
        }

        return errors;
    }

    async create(activity: Activity): Promise<{ success: boolean; errors: ErrorWarning[] }> {
        activity.id = `act_${Date.now()}`;

        const isDuplicate = await this.checkForDuplicate(activity);
        if (isDuplicate) {
            const duplicateError = new ErrorWarning({
                id: `err_${Date.now()}_dup`, type: 'Error', category: 'Duplicate Entry',
                activityName: activity.type, activityId: activity.id,
                dateTime: new Date().toLocaleString(),
                description: `Cannot add duplicate activity: "${activity.type}" on ${activity.date} at ${activity.startTime}`
            });
            this.errorsWarnings = [...this.errorsWarnings, duplicateError];
            this.saveToLocalStorage();
            return { success: false, errors: [duplicateError] };
        }

        const errors = this.validateActivity(activity);
        const hasErrors = errors.some(e => e.type === 'Error');
        if (errors.length > 0) this.errorsWarnings = [...this.errorsWarnings, ...errors];

        if (!hasErrors) {
            this.activities = [...this.activities, activity];
            if (this.isFirebaseEnabled) {
                try { await this.firebaseService.createWithId(this.ACTIVITIES_COLLECTION, activity.id, activity); } catch (e) {}
            }
            this.saveToLocalStorage();
            this.notify();
            return { success: true, errors };
        }

        this.saveToLocalStorage();
        return { success: false, errors };
    }

    addActivity(activity: Activity): Promise<{ success: boolean; errors: ErrorWarning[] }> {
        return this.create(activity);
    }

    async update(activity: Activity): Promise<{ success: boolean; errors: ErrorWarning[] }> {
        const errors = this.validateActivity(activity, activity.id);
        const hasErrors = errors.some(e => e.type === 'Error');
        if (errors.length > 0) this.errorsWarnings = [...this.errorsWarnings, ...errors];

        if (!hasErrors) {
            const index = this.activities.findIndex(a => a.id === activity.id);
            if (index !== -1) {
                this.activities[index] = activity;
                this.activities = [...this.activities];
                if (this.isFirebaseEnabled) {
                    try { await this.firebaseService.update(this.ACTIVITIES_COLLECTION, activity.id, activity); } catch (e) {}
                }
                this.saveToLocalStorage();
                this.notify();
            }
            return { success: true, errors };
        }

        this.saveToLocalStorage();
        return { success: false, errors };
    }

    updateActivity(activity: Activity): Promise<{ success: boolean; errors: ErrorWarning[] }> {
        return this.update(activity);
    }

    async delete(id: string): Promise<boolean> {
        this.activities = this.activities.filter(a => a.id !== id);
        if (this.isFirebaseEnabled) {
            try { await this.firebaseService.delete(this.ACTIVITIES_COLLECTION, id); } catch (e) {}
        }
        this.saveToLocalStorage();
        this.notify();
        return true;
    }

    deleteActivity(id: string): Promise<boolean> { return this.delete(id); }

    getDailySummary(date: string): DailySummary {
        const dayActivities = this.activities.filter(a => a.date === date);
        const totalDuration = dayActivities.reduce((sum, a) => sum + a.duration, 0);
        return new DailySummary({ date, totalDuration, activityCount: dayActivities.length, status: DailySummary.calculateStatus(totalDuration) });
    }

    getWeeklySummary(endDate: string): DailySummary[] {
        const summaries: DailySummary[] = [];
        const end = new Date(endDate);
        for (let i = 6; i >= 0; i--) {
            const date = new Date(end);
            date.setDate(date.getDate() - i);
            summaries.push(this.getDailySummary(date.toISOString().split('T')[0]));
        }
        return summaries;
    }

    getActivitiesByDateRange(startDate: string, endDate: string): Activity[] {
        return this.activities.filter(a => a.date >= startDate && a.date <= endDate);
    }

    getActivityTypes(): ActivityType[] {
        return ['Study Session', 'Lab Work', 'Project Work', 'Field Task', 'Meeting', 'Research', 'Other'];
    }

    getActivityIcon(type: string): string {
        const icons: Record<string, string> = {
            'Study Session': 'S', 'Lab Work': 'L', 'Project Work': 'P',
            'Field Task': 'F', 'Meeting': 'M', 'Research': 'R', 'Other': 'O'
        };
        return icons[type] || 'O';
    }
}

// wellness-sync-hik3dd
