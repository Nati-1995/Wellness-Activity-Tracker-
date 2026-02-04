export type ActivityType = 'Study Session' | 'Lab Work' | 'Project Work' | 'Field Task' | 'Meeting' | 'Research' | 'Other';

export class Activity {
    id: string;
    type: ActivityType;
    startTime: string;
    date: string;
    duration: number;
    notes: string;
    photoUrl: string;
    latitude: number;
    longitude: number;
    isAutoDetected: boolean;

    constructor(data: Partial<Activity> = {}) {
        this.id = data.id || '';
        this.type = data.type || 'Study Session';
        this.startTime = data.startTime || '08:00';
        this.date = data.date || new Date().toISOString().split('T')[0];
        this.duration = data.duration || 30;
        this.notes = data.notes || '';
        this.photoUrl = data.photoUrl || '';
        this.latitude = data.latitude || 0;
        this.longitude = data.longitude || 0;
        this.isAutoDetected = data.isAutoDetected || false;
    }

    getEndTime(): string {
        const [hours, minutes] = this.startTime.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes + this.duration;
        const endHours = Math.floor(totalMinutes / 60) % 24;
        const endMinutes = totalMinutes % 60;
        return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    }

    getStartMinutes(): number {
        const [hours, minutes] = this.startTime.split(':').map(Number);
        return hours * 60 + minutes;
    }

    getEndMinutes(): number {
        return this.getStartMinutes() + this.duration;
    }

    overlaps(other: Activity): boolean {
        if (this.date !== other.date) return false;
        if (this.id === other.id) return false;
        const thisStart = this.getStartMinutes();
        const thisEnd = this.getEndMinutes();
        const otherStart = other.getStartMinutes();
        const otherEnd = other.getEndMinutes();
        return thisStart < otherEnd && thisEnd > otherStart;
    }

    isDuplicate(other: Activity): boolean {
        if (this.id === other.id) return false;
        return this.type === other.type &&
               this.date === other.date &&
               this.startTime === other.startTime &&
               this.duration === other.duration;
    }
}

// wellness-sync-mhtr5s
