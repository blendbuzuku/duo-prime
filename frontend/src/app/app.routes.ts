import { Routes } from '@angular/router';
import { adminGuard } from './core/auth.service';

export const routes: Routes = [
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login').then((m) => m.AdminLogin),
    title: 'Admin · DUO PRIME',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', loadComponent: () => import('./admin/dashboard').then((m) => m.AdminDashboard), title: 'Paneli · DUO PRIME' },
      { path: 'prona', loadComponent: () => import('./admin/property-list').then((m) => m.AdminPropertyList), title: 'Pronat · DUO PRIME' },
      { path: 'prona/e-re', loadComponent: () => import('./admin/property-edit').then((m) => m.AdminPropertyEdit), title: 'Pronë e re · DUO PRIME' },
      { path: 'prona/:id', loadComponent: () => import('./admin/property-edit').then((m) => m.AdminPropertyEdit), title: 'Ndrysho pronën · DUO PRIME' },
      { path: 'kerkesat', loadComponent: () => import('./admin/inquiries').then((m) => m.AdminInquiries), title: 'Kërkesat · DUO PRIME' },
      { path: 'llogaria', loadComponent: () => import('./admin/account').then((m) => m.AdminAccount), title: 'Llogaria · DUO PRIME' },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./pages/public-layout').then((m) => m.PublicLayout),
    children: [
      { path: '', loadComponent: () => import('./pages/home').then((m) => m.HomePage), title: 'DUO PRIME · Pronat në Kosovë' },
      { path: 'kerko', loadComponent: () => import('./pages/search').then((m) => m.SearchPage), title: 'Kërko prona · DUO PRIME' },
      { path: 'prona/:slug', loadComponent: () => import('./pages/property').then((m) => m.PropertyPage) },
      { path: 'rreth-nesh', loadComponent: () => import('./pages/about').then((m) => m.AboutPage), title: 'Rreth nesh · DUO PRIME' },
      { path: 'te-ruajturat', loadComponent: () => import('./pages/saved').then((m) => m.SavedPage), title: 'Të ruajturat · DUO PRIME' },
      { path: 'kontakt', loadComponent: () => import('./pages/contact').then((m) => m.ContactPage), title: 'Kontakt · DUO PRIME' },
      { path: '**', redirectTo: '' },
    ],
  },
];
