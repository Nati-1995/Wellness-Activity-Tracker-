import { Injectable } from '@angular/core';
import { Facility, FacilityType, FacilityStatus } from '../data/Facility';
import { ActivityService } from './activity.service';
import { FirebaseService } from '../m-framework/services/firebase.service';

@Injectable({
    providedIn: 'root'
})
export class FacilityService {
    private facilities: Facility[] = [];
    private subscribers: Function[] = [];
    private readonly FACILITIES_COLLECTION = 'facilities';
    private readonly STORAGE_KEY = 'cen_facilities';
    private isFirebaseEnabled = true;

    constructor(private activityService: ActivityService, private firebaseService: FirebaseService) {
        this.initializeService();
    }

    private async initializeService(): Promise<void> {
        if (this.isFirebaseEnabled) {
            try { await this.loadFromFirebase(); } catch (e) { this.isFirebaseEnabled = false; this.loadFromLocalStorage(); }
        } else { this.loadFromLocalStorage(); }
    }

    subscribe(callback: Function): void { this.subscribers.push(callback); }
    private notify(): void { this.subscribers.forEach(cb => cb(this.facilities)); }

    private async loadFromFirebase(): Promise<void> {
        const data = await this.firebaseService.getAll(this.FACILITIES_COLLECTION);
        this.facilities = data.map((item: any) => new Facility(item));
        this.saveToLocalStorage();
    }

    private loadFromLocalStorage(): void {
        const data = localStorage.getItem(this.STORAGE_KEY);
        if (data) this.facilities = JSON.parse(data).map((item: any) => new Facility(item));
    }

    private saveToLocalStorage(): void {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.facilities));
    }

    getAll(): Facility[] { return [...this.facilities]; }
    getFacilities(): Facility[] { return this.getAll(); }
    getFacilityById(id: string): Facility | undefined { return this.facilities.find(f => f.id === id); }

    isDuplicate(facility: Facility, excludeId?: string): boolean {
        return this.facilities.some(f =>
            f.id !== excludeId &&
            Math.abs(f.latitude - facility.latitude) < 0.0001 &&
            Math.abs(f.longitude - facility.longitude) < 0.0001
        );
    }

    async create(facility: Facility): Promise<{ success: boolean; message: string }> {
        if (this.isDuplicate(facility)) return { success: false, message: 'Duplicate facility at this location.' };
        facility.id = `fac_${Date.now()}`;
        this.facilities = [...this.facilities, facility];
        if (this.isFirebaseEnabled) {
            try { await this.firebaseService.createWithId(this.FACILITIES_COLLECTION, facility.id, facility); } catch (e) {}
        }
        this.saveToLocalStorage();
        this.notify();
        return { success: true, message: 'Facility added successfully' };
    }

    addFacility(facility: Facility): Promise<{ success: boolean; message: string }> { return this.create(facility); }

    async updateFacilityStatus(id: string, status: FacilityStatus): Promise<{ success: boolean; message: string }> {
        const facility = this.getFacilityById(id);
        if (!facility) return { success: false, message: 'Facility not found' };

        if (status === 'Visited') {
            const activities = this.activityService.getActivities();
            const hasRelatedActivity = activities.some((a: any) =>
                Math.abs(a.latitude - facility.latitude) < 0.01 &&
                Math.abs(a.longitude - facility.longitude) < 0.01
            );
            if (!hasRelatedActivity) return { success: false, message: 'Cannot mark as Visited without a related activity record' };
        }

        facility.status = status;
        const index = this.facilities.findIndex(f => f.id === id);
        if (index !== -1) {
            this.facilities[index] = facility;
            this.facilities = [...this.facilities];
            if (this.isFirebaseEnabled) {
                try { await this.firebaseService.update(this.FACILITIES_COLLECTION, id, facility); } catch (e) {}
            }
            this.saveToLocalStorage();
            this.notify();
        }
        return { success: true, message: 'Status updated successfully' };
    }

    async delete(id: string): Promise<boolean> {
        this.facilities = this.facilities.filter(f => f.id !== id);
        if (this.isFirebaseEnabled) {
            try { await this.firebaseService.delete(this.FACILITIES_COLLECTION, id); } catch (e) {}
        }
        this.saveToLocalStorage();
        this.notify();
        return true;
    }

    deleteFacility(id: string): Promise<boolean> { return this.delete(id); }
    getFacilityTypes(): FacilityType[] { return ['Lab', 'Library', 'Study Hall', 'Parking', 'Service Center']; }

    getNearbyFacilities(lat: number, lng: number, radiusKm: number = 5): Facility[] {
        return this.facilities.filter(f => this.calculateDistance(lat, lng, f.latitude, f.longitude) <= radiusKm)
            .sort((a, b) => this.calculateDistance(lat, lng, a.latitude, a.longitude) - this.calculateDistance(lat, lng, b.latitude, b.longitude));
    }

    private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    getMarkerColor(status: FacilityStatus): string {
        const colors = { 'Available': '#22c55e', 'Busy': '#f59e0b', 'Visited': '#ef4444', 'Ignored': '#9ca3af' };
        return colors[status] || '#9ca3af';
    }
}

// wellness-sync-0nzs2n
