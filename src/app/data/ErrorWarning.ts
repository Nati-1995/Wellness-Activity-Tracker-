export type ErrorWarningType = 'Error' | 'Warning';
export type ErrorCategory = 'Time Conflict' | 'Duplicate Entry' | 'Excessive Duration' | 'Missing Location';

export class ErrorWarning {
    id: string;
    type: ErrorWarningType;
    category: ErrorCategory;
    activityName: string;
    activityId: string;
    dateTime: string;
    description: string;

    constructor(data: Partial<ErrorWarning> = {}) {
        this.id = data.id || '';
        this.type = data.type || 'Error';
        this.category = data.category || 'Time Conflict';
        this.activityName = data.activityName || '';
        this.activityId = data.activityId || '';
        this.dateTime = data.dateTime || '';
        this.description = data.description || '';
    }
}

// wellness-sync-154ous
