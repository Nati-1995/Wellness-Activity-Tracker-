import { Injectable } from '@angular/core';
import { Activity, ActivityType } from '../data/Activity';
import { ActivityService } from './activity.service';

export type SensorStatus = 'idle' | 'detecting' | 'tracking';

@Injectable({
    providedIn: 'root'
})
export class SensorService {
    private status: SensorStatus = 'idle';
    private currentActivityType: ActivityType = 'Study Session';
    private trackingStartTime: Date | null = null;
    private currentLocation = { lat: 24.4539, lng: 54.3773 };
    private motionData = { x: 0, y: 0, z: 9.8 };
    private subscribers: Function[] = [];

    constructor(private activityService: ActivityService) {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => { this.currentLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude }; this.notify(); },
                () => {}
            );
        }
    }

    subscribe(callback: Function): void { this.subscribers.push(callback); }

    private notify(): void {
        this.subscribers.forEach(cb => cb({
            status: this.status, motionData: this.motionData, location: this.currentLocation,
            trackingDuration: this.getTrackingDuration()
        }));
    }

    getStatus(): SensorStatus { return this.status; }
    getMotionData() { return { ...this.motionData }; }
    getLocation() { return { ...this.currentLocation }; }
    isTracking(): boolean { return this.status === 'tracking'; }

    getTrackingDuration(): number {
        if (!this.trackingStartTime) return 0;
        return Math.floor((Date.now() - this.trackingStartTime.getTime()) / 60000);
    }

    startTracking(activityType: ActivityType): void {
        this.currentActivityType = activityType;
        this.status = 'tracking';
        this.trackingStartTime = new Date();
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => { this.currentLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude }; }, () => {}
            );
        }
        this.notify();
    }

    async stopTracking(): Promise<{ success: boolean; thresholdExceeded: boolean; activity?: Activity }> {
        if (this.status !== 'tracking' || !this.trackingStartTime) return { success: false, thresholdExceeded: false };
        const duration = this.getTrackingDuration();
        const activity = new Activity({
            type: this.currentActivityType,
            startTime: this.trackingStartTime.toTimeString().slice(0, 5),
            date: this.trackingStartTime.toISOString().split('T')[0],
            duration: Math.max(1, duration),
            latitude: this.currentLocation.lat,
            longitude: this.currentLocation.lng,
            isAutoDetected: true,
            notes: 'Auto-tracked activity'
        });
        const result = await this.activityService.addActivity(activity);
        this.status = 'idle';
        this.trackingStartTime = null;
        this.notify();
        return { success: result.success, thresholdExceeded: duration >= 240, activity: result.success ? activity : undefined };
    }

    updateMotionData(data: { x: number; y: number; z: number }): void { this.motionData = data; this.notify(); }
    updateLocation(lat: number, lng: number): void { this.currentLocation = { lat, lng }; this.notify(); }
}

// wellness-sync-433lhg
