import { Routes } from '@angular/router';
import { homeRedirectGuard, roleGuard } from './core/role.guard';

/**
 * Les 20 pages de FoodGo. Chaque page est chargée à la demande (lazy loading)
 * et protégée par le rôle Keycloak qui y a droit.
 */
export const routes: Routes = [
  // ----- Client (et visiteur) -----
  { path: '', canActivate: [homeRedirectGuard], loadComponent: () => import('./pages/client/home').then((m) => m.Home), title: 'FoodGo' },
  { path: 'restaurants/:id', loadComponent: () => import('./pages/client/menu').then((m) => m.Menu), title: 'Menu · FoodGo' },
  { path: 'panier', loadComponent: () => import('./pages/client/cart').then((m) => m.CartPage), title: 'Panier · FoodGo' },
  { path: 'commandes', canActivate: [roleGuard('CLIENT')], loadComponent: () => import('./pages/client/orders').then((m) => m.Orders), title: 'Mes commandes · FoodGo' },
  { path: 'commandes/:id', canActivate: [roleGuard('CLIENT', 'ADMIN')], loadComponent: () => import('./pages/client/tracking').then((m) => m.Tracking), title: 'Suivi · FoodGo' },
  { path: 'support', canActivate: [roleGuard('CLIENT')], loadComponent: () => import('./pages/client/support').then((m) => m.Support), title: 'Support · FoodGo' },
  { path: 'rejoindre', loadComponent: () => import('./pages/client/join').then((m) => m.Join), title: 'Rejoindre FoodGo' },

  // ----- Restaurateur -----
  { path: 'resto', canActivate: [roleGuard('RESTAURANT_OWNER', 'ADMIN')], loadComponent: () => import('./pages/restaurant/kanban').then((m) => m.Kanban), title: 'Commandes · FoodGo resto' },
  { path: 'resto/plats', canActivate: [roleGuard('RESTAURANT_OWNER', 'ADMIN')], loadComponent: () => import('./pages/restaurant/dishes').then((m) => m.Dishes), title: 'Mes plats · FoodGo resto' },
  { path: 'resto/profil', canActivate: [roleGuard('RESTAURANT_OWNER', 'ADMIN')], loadComponent: () => import('./pages/restaurant/profile').then((m) => m.RestoProfile), title: 'Mon restaurant · FoodGo resto' },

  // ----- Livreur -----
  { path: 'livreur', canActivate: [roleGuard('COURIER')], loadComponent: () => import('./pages/courier/deliveries').then((m) => m.Deliveries), title: 'Livraisons · FoodGo' },
  { path: 'livreur/course/:id', canActivate: [roleGuard('COURIER')], loadComponent: () => import('./pages/courier/ride').then((m) => m.Ride), title: 'Course · FoodGo' },
  { path: 'livreur/gains', canActivate: [roleGuard('COURIER')], loadComponent: () => import('./pages/courier/earnings').then((m) => m.Earnings), title: 'Mes gains · FoodGo' },

  // ----- Admin -----
  { path: 'admin', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/dashboard').then((m) => m.Dashboard), title: 'Dashboard · FoodGo admin' },
  { path: 'admin/commandes', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/orders').then((m) => m.AdminOrders), title: 'Commandes · FoodGo admin' },
  { path: 'admin/restaurants', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/restaurants').then((m) => m.AdminRestaurants), title: 'Restaurants · FoodGo admin' },
  { path: 'admin/livreurs', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/couriers').then((m) => m.AdminCouriers), title: 'Livreurs · FoodGo admin' },
  { path: 'admin/reclamations', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/reclamations').then((m) => m.AdminReclamations), title: 'Réclamations · FoodGo admin' },
  { path: 'admin/recrutement', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/candidatures').then((m) => m.AdminCandidatures), title: 'Recrutement · FoodGo admin' },
  { path: 'admin/avis', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin/reviews').then((m) => m.AdminReviews), title: 'Avis · FoodGo admin' },

  { path: '**', redirectTo: '' },
];
