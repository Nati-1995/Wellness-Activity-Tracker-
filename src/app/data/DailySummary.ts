export type UtilizationStatus = 'Low Utilization' | 'Normal' | 'Overloaded';

export class DailySummary {
    date: string;
    totalDuration: number;
    activityCount: number;
    status: UtilizationStatus;

    constructor(data: Partial<DailySummary> = {}) {
        this.date = data.date || new Date().toISOString().split('T')[0];
        this.totalDuration = data.totalDuration || 0;
        this.activityCount = data.activityCount || 0;
        this.status = data.status || DailySummary.calculateStatus(this.totalDuration);
    }

    static calculateStatus(totalMinutes: number): UtilizationStatus {
        if (totalMinutes < 60) return 'Low Utilization';
        if (totalMinutes <= 240) return 'Normal';
        return 'Overloaded';
    }

    static getStatusColor(status: UtilizationStatus): string {
        const colors: Record<UtilizationStatus, string> = {
            'Low Utilization': '#22c55e',
            'Normal': '#f59e0b',
            'Overloaded': '#ef4444'
        };
        return colors[status];
    }
}

// wellness-sync-djxm67
