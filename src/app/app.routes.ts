import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ActivitiesComponent } from './features/activities/activities.component';
import { MapComponent } from './features/map/map.component';
import { SensorsComponent } from './features/sensors/sensors.component';
import { HistoryComponent } from './features/history/history.component';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'home', redirectTo: '', pathMatch: 'full' },
    { path: 'dashboard', component: DashboardComponent },
    { path: 'activities', component: ActivitiesComponent },
    { path: 'map', component: MapComponent },
    { path: 'sensors', component: SensorsComponent },
    { path: 'history', component: HistoryComponent },
    { path: '**', redirectTo: '' }
];

// wellness-sync-tzf2z
