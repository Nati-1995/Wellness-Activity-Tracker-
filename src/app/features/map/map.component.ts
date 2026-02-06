import { Component, OnInit, AfterViewInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MContainerComponent } from '../../m-framework/components/m-container/m-container.component';
import { MCardComponent } from '../../m-framework/components/m-card/m-card.component';
import { MAhaComponent } from '../../m-framework/components/m-aha/m-aha.component';
import { FacilityService } from '../../services/facility.service';
import { ActivityService } from '../../services/activity.service';
import { Facility, FacilityType, FacilityStatus } from '../../data/Facility';

declare var google: any;

@Component({
    selector: 'app-map',
    standalone: true,
    imports: [CommonModule, FormsModule, MContainerComponent, MCardComponent, MAhaComponent],
    templateUrl: './map.component.html',
    styleUrl: './map.component.css'
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy {
    facilities: Facility[] = [];
    nearbyFacilities: Facility[] = [];
    selectedFacility: Facility | null = null;
    showAddModal: boolean = false;
    showStatusModal: boolean = false;
    alertMessage: string = '';
    alertType: 'success' | 'error' | 'warning' = 'success';
    showAlert: boolean = false;
    newFacility: Partial<Facility> = { name: '', type: 'Lab' as FacilityType, latitude: 0, longitude: 0 };
    facilityTypes: FacilityType[] = ['Lab', 'Library', 'Study Hall', 'Parking', 'Service Center'];
    statusOptions: FacilityStatus[] = ['Available', 'Busy', 'Visited', 'Ignored'];
    mapCenter = { lat: 24.4539, lng: 54.3773 };
    currentLocation = { lat: 24.4539, lng: 54.3773 };
    private map: any = null;
    private markers: any[] = [];
    private searchMarkers: any[] = [];
    private currentLocationMarker: any = null;
    private placesService: any = null;

    searchRadius: number = 2000;
    searchResults: any[] = [];
    isSearching: boolean = false;
    showSearchResults: boolean = false;

    searchFilter: string = 'all';
    filterDropdownOpen: boolean = false;

    filterOptions: any[] = [
        { key: 'library', label: 'Library', icon: 'fas fa-book', color: '#7B1FA2' },
        { key: 'university', label: 'University', icon: 'fas fa-graduation-cap', color: '#1565C0' },
        { key: 'parking', label: 'Parking', icon: 'fas fa-parking', color: '#E65100' },
        { key: 'school', label: 'School', icon: 'fas fa-school', color: '#2E7D32' },
        { key: 'lab', label: 'Lab', icon: 'fas fa-flask', color: '#00838F' },
        { key: 'other', label: 'Other', icon: 'fas fa-building', color: '#666' }
    ];

    private typeIconMap: any = {
        library: 'fas fa-book',
        university: 'fas fa-graduation-cap',
        parking: 'fas fa-parking',
        school: 'fas fa-school',
        lab: 'fas fa-flask',
        other: 'fas fa-building'
    };

    private typeLabelMap: any = {
        library: 'Library',
        university: 'University',
        parking: 'Parking',
        school: 'School',
        lab: 'Lab',
        other: 'Other'
    };

    constructor(
        private facilityService: FacilityService,
        private activityService: ActivityService
    ) {}

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: Event) {
        const target = event.target as HTMLElement;
        if (!target.closest('.filter-dropdown-wrapper')) {
            this.filterDropdownOpen = false;
        }
    }

    get filteredSearchResults(): any[] {
        if (this.searchFilter === 'all') return this.searchResults;
        return this.searchResults.filter(p => this.classifyPlace(p) === this.searchFilter);
    }

    get activeFilterLabel(): string {
        if (this.searchFilter === 'all') return 'All Types';
        const opt = this.filterOptions.find(o => o.key === this.searchFilter);
        return opt ? opt.label : 'All Types';
    }

    get activeFilterIcon(): string {
        if (this.searchFilter === 'all') return 'fas fa-layer-group';
        const opt = this.filterOptions.find(o => o.key === this.searchFilter);
        return opt ? opt.icon : 'fas fa-layer-group';
    }

    getFilterCount(key: string): number {
        return this.searchResults.filter(p => this.classifyPlace(p) === key).length;
    }

    setSearchFilter(filter: string) {
        this.searchFilter = filter;
        this.filterDropdownOpen = false;
        this.updateSearchMarkerVisibility();
    }

    classifyPlace(place: any): string {
        const name = (place.name || '').toLowerCase();
        const types = (place.types || []).join(' ').toLowerCase();
        if (name.includes('library') || types.includes('library')) return 'library';
        if (name.includes('university') || types.includes('university')) return 'university';
        if (name.includes('parking') || types.includes('parking')) return 'parking';
        if (name.includes('school') || types.includes('school')) return 'school';
        if (name.includes('lab') || name.includes('laboratory')) return 'lab';
        return 'other';
    }

    getPlaceIcon(place: any): string {
        const category = this.classifyPlace(place);
        return this.typeIconMap[category] || 'fas fa-building';
    }

    getPlaceTypeLabel(place: any): string {
        const category = this.classifyPlace(place);
        return this.typeLabelMap[category] || 'Other';
    }

    private updateSearchMarkerVisibility(): void {
        this.searchMarkers.forEach((marker, index) => {
            if (index < this.searchResults.length) {
                const place = this.searchResults[index];
                const category = this.classifyPlace(place);
                const visible = this.searchFilter === 'all' || category === this.searchFilter;
                marker.setMap(visible ? this.map : null);
            }
        });
    }

    ngOnInit(): void {
        this.loadFacilities();
        this.facilityService.subscribe(() => this.loadFacilities());
        this.getCurrentLocation();
    }

    ngAfterViewInit(): void {
        setTimeout(() => this.initMap(), 500);
    }

    ngOnDestroy(): void {
        this.clearMarkers();
        this.clearSearchMarkers();
    }

    private getCurrentLocation(): void {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    this.mapCenter = this.currentLocation;
                    this.updateNearbyFacilities();
                    if (this.map) {
                        this.map.setCenter(this.currentLocation);
                        this.updateCurrentLocationMarker();
                    }
                },
                () => {
                    this.currentLocation = { lat: 24.4539, lng: 54.3773 };
                    this.updateNearbyFacilities();
                }
            );
        }
    }

    private loadFacilities(): void {
        this.facilities = this.facilityService.getAll();
        this.updateNearbyFacilities();
        if (this.map) this.refreshMarkers();
    }

    private updateNearbyFacilities(): void {
        this.nearbyFacilities = this.facilityService.getNearbyFacilities(
            this.currentLocation.lat, this.currentLocation.lng, 10
        );
    }

    private initMap(): void {
        const mapEl = document.getElementById('cen-map');
        if (!mapEl || typeof google === 'undefined') return;

        this.map = new google.maps.Map(mapEl, {
            center: this.mapCenter,
            zoom: 14,
            mapTypeControl: true,
            streetViewControl: false,
            fullscreenControl: true,
            styles: [
                { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
                { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'off' }] }
            ]
        });

        this.map.addListener('click', (e: any) => {
            this.newFacility.latitude = e.latLng.lat();
            this.newFacility.longitude = e.latLng.lng();
            this.showAddModal = true;
        });

        this.placesService = new google.maps.places.PlacesService(this.map);
        this.updateCurrentLocationMarker();
        this.refreshMarkers();
    }

    private updateCurrentLocationMarker(): void {
        if (!this.map) return;
        if (this.currentLocationMarker) this.currentLocationMarker.setMap(null);
        this.currentLocationMarker = new google.maps.Marker({
            position: this.currentLocation,
            map: this.map,
            title: 'Your Location',
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 12,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeWeight: 3,
                strokeColor: '#ffffff'
            },
            zIndex: 999
        });
    }

    private clearMarkers(): void {
        this.markers.forEach(m => m.setMap(null));
        this.markers = [];
    }

    private clearSearchMarkers(): void {
        this.searchMarkers.forEach(m => m.setMap(null));
        this.searchMarkers = [];
    }

    private refreshMarkers(): void {
        this.clearMarkers();
        this.facilities.forEach(facility => {
            const marker = new google.maps.Marker({
                position: { lat: facility.latitude, lng: facility.longitude },
                map: this.map,
                title: facility.name,
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 12,
                    fillColor: this.getMarkerColor(facility.status),
                    fillOpacity: 1,
                    strokeWeight: 2,
                    strokeColor: '#ffffff'
                }
            });

            const infoWindow = new google.maps.InfoWindow({
                content: `<div style="padding:8px;min-width:150px;">
                    <h4 style="margin:0 0 6px;color:#0c2340;">${facility.name}</h4>
                    <p style="margin:0 0 4px;color:#666;font-size:13px;"><b>Type:</b> ${facility.type}</p>
                    <p style="margin:0;color:${this.getMarkerColor(facility.status)};font-size:13px;"><b>Status:</b> ${facility.status}</p>
                </div>`
            });

            marker.addListener('click', () => {
                this.selectedFacility = facility;
                this.showStatusModal = true;
            });
            marker.addListener('mouseover', () => infoWindow.open(this.map, marker));
            marker.addListener('mouseout', () => infoWindow.close());
            this.markers.push(marker);
        });
    }

    searchNearby(): void {
        if (!this.placesService || !this.map) {
            this.showAlertMessage('Map not ready yet', 'error');
            return;
        }

        this.isSearching = true;
        this.searchResults = [];
        this.searchFilter = 'all';
        this.clearSearchMarkers();

        const types = ['library', 'university', 'parking', 'school'];
        let allResults: any[] = [];
        let completed = 0;
        const total = types.length + 1;

        const onComplete = () => {
            completed++;
            if (completed >= total) {
                const unique = this.deduplicateResults(allResults);
                this.searchResults = unique.slice(0, 20);
                this.isSearching = false;
                this.showSearchResults = true;

                this.searchResults.forEach(place => {
                    const marker = new google.maps.Marker({
                        position: place.geometry.location,
                        map: this.map,
                        title: place.name,
                        icon: {
                            path: google.maps.SymbolPath.CIRCLE,
                            scale: 10,
                            fillColor: '#c41230',
                            fillOpacity: 0.85,
                            strokeWeight: 2,
                            strokeColor: '#ffffff'
                        },
                        zIndex: 500
                    });

                    const infoW = new google.maps.InfoWindow({
                        content: `<div style="padding:6px;">
                            <b style="color:#c41230;">${place.name}</b><br>
                            <span style="font-size:12px;color:#666;">${place.vicinity || ''}</span><br>
                            <span style="font-size:12px;">Rating: ${place.rating || 'N/A'} ⭐</span>
                        </div>`
                    });
                    marker.addListener('mouseover', () => infoW.open(this.map, marker));
                    marker.addListener('mouseout', () => infoW.close());
                    marker.addListener('click', () => this.addSearchResult(place));
                    this.searchMarkers.push(marker);
                });

                if (this.searchResults.length > 0) {
                    this.showAlertMessage(`Found ${this.searchResults.length} nearby facilities`, 'success');
                } else {
                    this.showAlertMessage('No facilities found nearby. Try a larger radius.', 'warning');
                }
            }
        };

        types.forEach(type => {
            this.placesService.nearbySearch({
                location: this.currentLocation,
                radius: this.searchRadius,
                type: type
            }, (results: any[], status: any) => {
                if (status === google.maps.places.PlacesServiceStatus.OK && results) {
                    allResults = allResults.concat(results);
                }
                onComplete();
            });
        });

        this.placesService.nearbySearch({
            location: this.currentLocation,
            radius: this.searchRadius,
            keyword: 'lab study hall service center'
        }, (results: any[], status: any) => {
            if (status === google.maps.places.PlacesServiceStatus.OK && results) {
                allResults = allResults.concat(results);
            }
            onComplete();
        });
    }

    private deduplicateResults(results: any[]): any[] {
        const seen = new Set<string>();
        return results.filter(r => {
            const key = r.place_id;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    addSearchResult(place: any): void {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();

        if (this.facilityService.isDuplicate({ latitude: lat, longitude: lng } as Facility)) {
            this.showAlertMessage('This facility already exists in your list', 'warning');
            return;
        }

        const detectedType = this.detectFacilityType(place.name, place.types || []);
        this.newFacility = {
            name: place.name,
            type: detectedType,
            latitude: lat,
            longitude: lng
        };
        this.showAddModal = true;
    }

    private detectFacilityType(name: string, types: string[]): FacilityType {
        const n = name.toLowerCase();
        const t = types.join(' ').toLowerCase();
        if (n.includes('library') || t.includes('library')) return 'Library';
        if (n.includes('lab') || n.includes('laboratory')) return 'Lab';
        if (n.includes('parking') || t.includes('parking')) return 'Parking';
        if (n.includes('study') || n.includes('hall')) return 'Study Hall';
        return 'Service Center';
    }

    clearSearch(): void {
        this.searchResults = [];
        this.showSearchResults = false;
        this.searchFilter = 'all';
        this.clearSearchMarkers();
    }

    getMarkerColor(status: FacilityStatus): string {
        const colors: Record<FacilityStatus, string> = {
            'Available': '#22c55e', 'Busy': '#f59e0b', 'Visited': '#ef4444', 'Ignored': '#9ca3af'
        };
        return colors[status] || '#9ca3af';
    }

    async addFacility(): Promise<void> {
        if (!this.newFacility.name || !this.newFacility.type) {
            this.showAlertMessage('Please fill all fields', 'error');
            return;
        }

        if (this.facilityService.isDuplicate({
            latitude: this.newFacility.latitude || 0,
            longitude: this.newFacility.longitude || 0
        } as Facility)) {
            this.showAlertMessage('A facility already exists at this location.', 'error');
            return;
        }

        const facility = new Facility({
            name: this.newFacility.name,
            type: this.newFacility.type as FacilityType,
            latitude: this.newFacility.latitude || 0,
            longitude: this.newFacility.longitude || 0,
            status: 'Available'
        });

        const result = await this.facilityService.create(facility);
        if (result.success) {
            this.showAlertMessage('Facility added successfully', 'success');
            this.showAddModal = false;
            this.newFacility = { name: '', type: 'Lab' as FacilityType, latitude: 0, longitude: 0 };
        } else {
            this.showAlertMessage(result.message || 'Failed to add facility', 'error');
        }
    }

    async updateStatus(status: FacilityStatus): Promise<void> {
        if (!this.selectedFacility) return;

        if (status === 'Visited') {
            const activities = this.activityService.getActivities();
            const hasRelatedActivity = activities.some((a: any) =>
                a.latitude && a.longitude &&
                Math.abs(a.latitude - this.selectedFacility!.latitude) < 0.01 &&
                Math.abs(a.longitude - this.selectedFacility!.longitude) < 0.01
            );
            if (!hasRelatedActivity) {
                this.showAlertMessage('Cannot mark as "Visited" without a matching activity record at this location.', 'warning');
                return;
            }
        }

        const result = await this.facilityService.updateFacilityStatus(this.selectedFacility.id, status);
        if (result.success) {
            this.showAlertMessage('Status updated to ' + status, 'success');
            this.showStatusModal = false;
            this.refreshMarkers();
        } else {
            this.showAlertMessage(result.message || 'Failed to update status', 'error');
        }
    }

    async deleteFacility(): Promise<void> {
        if (!this.selectedFacility) return;
        await this.facilityService.delete(this.selectedFacility.id);
        this.showStatusModal = false;
        this.showAlertMessage('Facility deleted', 'success');
    }

    private showAlertMessage(message: string, type: 'success' | 'error' | 'warning'): void {
        this.alertMessage = message;
        this.alertType = type;
        this.showAlert = true;
        setTimeout(() => this.showAlert = false, 4000);
    }

    closeModals(): void {
        this.showAddModal = false;
        this.showStatusModal = false;
    }

    getStatusColor(status: FacilityStatus): string {
        return this.getMarkerColor(status);
    }

    selectFacility(facility: Facility): void {
        this.selectedFacility = facility;
        this.showStatusModal = true;
        if (this.map) {
            this.map.panTo({ lat: facility.latitude, lng: facility.longitude });
            this.map.setZoom(16);
        }
    }

    centerOnCurrentLocation(): void {
        this.getCurrentLocation();
    }

    getDistanceText(facility: Facility): string {
        const distance = this.calculateDistance(
            this.currentLocation.lat, this.currentLocation.lng,
            facility.latitude, facility.longitude
        );
        return distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km';
    }

    private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
// wellness-sync-99bl6
