export type FacilityType = 'Lab' | 'Library' | 'Study Hall' | 'Parking' | 'Service Center';
export type FacilityStatus = 'Available' | 'Busy' | 'Visited' | 'Ignored';

export class Facility {
    id: string;
    name: string;
    type: FacilityType;
    status: FacilityStatus;
    latitude: number;
    longitude: number;
    lastUpdated: Date;

    constructor(data: Partial<Facility> = {}) {
        this.id = data.id || '';
        this.name = data.name || '';
        this.type = data.type || 'Lab';
        this.status = data.status || 'Available';
        this.latitude = data.latitude || 0;
        this.longitude = data.longitude || 0;
        this.lastUpdated = data.lastUpdated ? new Date(data.lastUpdated) : new Date();
    }
}

// wellness-sync-pn5anb
