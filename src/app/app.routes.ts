import { Routes } from '@angular/router';
import { ShortenComponent } from './shorten/shorten.component';

export const routes: Routes = [
  { path: '', component: ShortenComponent },
  { path: '**', redirectTo: '' }
];
