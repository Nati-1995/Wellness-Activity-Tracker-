import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { MCardComponent } from '../../m-framework/components/m-card/m-card.component';
import { MAnalogOutputComponent } from '../../m-framework/components/m-analog-output/m-analog-output.component';
import { MAhaComponent } from '../../m-framework/components/m-aha/m-aha.component';
import { SensorService } from '../../services/sensor.service';
import { ActivityService } from '../../services/activity.service';
import { Activity, ActivityType } from '../../data/Activity';

@Component({
    selector: 'app-sensors',
    standalone: true,
    imports: [CommonModule, FormsModule, MContainerComponent, MCardComponent, MAnalogOutputComponent, MAhaComponent],
    templateUrl: './sensors.component.html',
    styleUrl: './sensors.component.css'
})
export class SensorsComponent implements OnInit, OnDestroy {
    accelerometerData = { x: 0, y: 0, z: 9.8 };
    gpsLocation = { lat: 24.4539, lng: 54.3773 };
    isTracking = false;
    isAutoTracking = false;
    trackingDuration = 0;
    selectedActivityType: ActivityType = 'Study Session';
    activityTypes: ActivityType[] = ['Study Session', 'Lab Work', 'Project Work', 'Field Task', 'Meeting', 'Research', 'Other'];
    alertMessage = '';
    alertType: 'success' | 'error' | 'warning' = 'success';
    showAlert = false;
    capturedPhoto: string | null = null;
    motionThreshold = 1.5;
    utilizationThreshold = 240;
    motionLevel = 0;
    motionHistory: number[] = [];
    autoStartEnabled = true;
    thresholdExceeded = false;

    private trackingInterval: any = null;
    private sensorInterval: any = null;
    private motionDetectionInterval: any = null;
    private trackingStartTime: Date | null = null;

    constructor(private sensorService: SensorService, private activityService: ActivityService) {}

    async ngOnInit(): Promise<void> {
        this.startSensorSimulation();
        this.startMotionDetection();
        this.getCurrentLocation();
    }

    ngOnDestroy(): void {
        if (this.sensorInterval) clearInterval(this.sensorInterval);
        if (this.trackingInterval) clearInterval(this.trackingInterval);
        if (this.motionDetectionInterval) clearInterval(this.motionDetectionInterval);
    }

    private startSensorSimulation(): void {
        this.sensorInterval = setInterval(() => {
            if (this.isTracking) {
                const base = 0.8;
                this.accelerometerData = {
                    x: (Math.random() - 0.5) * 2 * base + Math.sin(Date.now() / 500) * 0.5,
                    y: (Math.random() - 0.5) * 2 * base + Math.cos(Date.now() / 500) * 0.5,
                    z: 9.8 + (Math.random() - 0.5) * 0.4
                };
                this.motionLevel = Math.sqrt(this.accelerometerData.x ** 2 + this.accelerometerData.y ** 2 + (this.accelerometerData.z - 9.8) ** 2);
                this.motionHistory.push(this.motionLevel);
                if (this.motionHistory.length > 10) this.motionHistory.shift();
            } else {
                this.accelerometerData = { x: 0, y: 0, z: 9.8 };
                this.motionLevel = 0;
            }
        }, 500);
    }

    private startMotionDetection(): void {
        this.motionDetectionInterval = setInterval(() => {
            if (!this.autoStartEnabled || this.isTracking) return;
            const avg = this.motionHistory.length > 0 ? this.motionHistory.reduce((a, b) => a + b, 0) / this.motionHistory.length : 0;
            if (avg > this.motionThreshold && this.motionHistory.length >= 5) this.startAutoTracking();
        }, 2000);
    }

    private getCurrentLocation(): void {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => { this.gpsLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude }; },
                () => { this.gpsLocation = { lat: 24.4539, lng: 54.3773 }; }
            );
        }
    }

    private sendNotification(title: string, body: string): void {
        try {
            if (typeof (window as any).LocalNotifications !== 'undefined') {
                (window as any).LocalNotifications.schedule({
                    notifications: [{ title, body, id: Date.now(), schedule: { at: new Date(Date.now() + 100) }, sound: undefined, attachments: undefined, actionTypeId: '', extra: null }]
                });
            }
        } catch (e) {}
        this.showAlertMessage(body, 'warning');
    }

    startAutoTracking(): void {
        if (this.isTracking) return;
        this.isTracking = true;
        this.isAutoTracking = true;
        this.trackingDuration = 0;
        this.trackingStartTime = new Date();
        this.thresholdExceeded = false;
        this.sensorService.startTracking(this.selectedActivityType);
        this.trackingInterval = setInterval(() => {
            this.trackingDuration++;
            if (this.trackingDuration >= this.utilizationThreshold && !this.thresholdExceeded) {
                this.thresholdExceeded = true;
                this.sendNotification('Utilization Threshold Exceeded', `Activity has exceeded ${this.utilizationThreshold} minutes.`);
            }
            if (this.trackingDuration % 5 === 0) this.getCurrentLocation();
        }, 60000);
        this.showAlertMessage('Auto-tracking started! Motion detected. Manual logging is now disabled.', 'success');
    }

    startManualTracking(): void {
        if (this.isTracking) return;
        this.isTracking = true;
        this.isAutoTracking = false;
        this.trackingDuration = 0;
        this.trackingStartTime = new Date();
        this.thresholdExceeded = false;
        this.sensorService.startTracking(this.selectedActivityType);
        this.trackingInterval = setInterval(() => {
            this.trackingDuration++;
            if (this.trackingDuration >= this.utilizationThreshold && !this.thresholdExceeded) {
                this.thresholdExceeded = true;
                this.sendNotification('Utilization Threshold Exceeded', `Activity has exceeded ${this.utilizationThreshold} minutes.`);
            }
            if (this.trackingDuration % 5 === 0) this.getCurrentLocation();
        }, 60000);
        this.showAlertMessage('Manual tracking started for ' + this.selectedActivityType, 'success');
    }

    async stopTracking(): Promise<void> {
        if (!this.isTracking) return;
        this.isTracking = false;
        const wasAutoTracking = this.isAutoTracking;
        this.isAutoTracking = false;
        if (this.trackingInterval) { clearInterval(this.trackingInterval); this.trackingInterval = null; }
        if (this.trackingDuration > 0 || this.trackingStartTime) {
            const activity = new Activity({
                type: this.selectedActivityType,
                date: new Date().toISOString().split('T')[0],
                startTime: this.trackingStartTime ? this.trackingStartTime.toTimeString().slice(0, 5) : new Date().toTimeString().slice(0, 5),
                duration: Math.max(1, this.trackingDuration),
                latitude: this.gpsLocation.lat,
                longitude: this.gpsLocation.lng,
                isAutoDetected: wasAutoTracking,
                photoUrl: this.capturedPhoto || '',
                notes: wasAutoTracking ? 'Auto-detected via motion sensor' : 'Manual entry'
            });
            const result = await this.activityService.addActivity(activity);
            if (result.success) {
                this.showAlertMessage(`Activity logged: ${Math.max(1, this.trackingDuration)} minutes of ${this.selectedActivityType}`, 'success');
            } else {
                this.showAlertMessage(result.errors?.[0]?.description || 'Failed to log activity', 'error');
            }
        }
        this.sensorService.stopTracking();
        this.trackingDuration = 0;
        this.trackingStartTime = null;
        this.capturedPhoto = null;
        this.thresholdExceeded = false;
    }

    capturePhoto(): void {
        this.capturedPhoto = 'data:image/svg+xml,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150">' +
            '<rect fill="#fef2f2" width="200" height="150"/>' +
            '<text x="100" y="70" text-anchor="middle" fill="#c41230" font-size="14">Photo Captured</text>' +
            '<text x="100" y="90" text-anchor="middle" fill="#9ca3af" font-size="10">' + new Date().toLocaleTimeString() + '</text></svg>'
        );
        this.showAlertMessage('Photo captured successfully', 'success');
    }

    private showAlertMessage(message: string, type: 'success' | 'error' | 'warning'): void {
        this.alertMessage = message; this.alertType = type; this.showAlert = true;
        setTimeout(() => this.showAlert = false, 4000);
    }

    getMotionLevelPercent(): number { return Math.min(100, this.motionLevel * 50); }

    getMotionStatusText(): string {
        if (this.motionLevel < 0.5) return 'Stationary';
        if (this.motionLevel < 1.0) return 'Light Movement';
        if (this.motionLevel < 2.0) return 'Moderate Activity';
        return 'High Activity';
    }

    getMotionStatusColor(): string {
        if (this.motionLevel < 0.5) return '#9ca3af';
        if (this.motionLevel < 1.0) return '#22c55e';
        if (this.motionLevel < 2.0) return '#f59e0b';
        return '#ef4444';
    }

    formatDuration(minutes: number): string {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    }

    toggleAutoStart(): void {
        this.autoStartEnabled = !this.autoStartEnabled;
        this.showAlertMessage(this.autoStartEnabled ? 'Auto-start enabled.' : 'Auto-start disabled.', this.autoStartEnabled ? 'success' : 'warning');
    }
}

// wellness-sync-6hwts9
