import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import CreateEventPage from './pages/CreateEventPage';
import VenuesPage from './pages/VenuesPage';
import EquipmentPage from './pages/EquipmentPage';
import MarketplacePage from './pages/MarketplacePage';
import CommunityPage from './pages/CommunityPage';
import TransportationPage from './pages/TransportationPage';
import TripPlannerPage from './pages/TripPlannerPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import TourGuidesPage from './pages/TourGuidesPage';
import TourGuideDetailPage from './pages/TourGuideDetailPage';
import ExploreMapPage from './pages/ExploreMapPage';
import TravelCompanionPage from './pages/TravelCompanionPage';
import TravelAccountBookPage from './pages/TravelAccountBookPage';
import NotFound from './pages/NotFound';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Home',
    path: '/',
    element: <HomePage />
  },
  {
    name: 'Login',
    path: '/login',
    element: <LoginPage />
  },
  {
    name: 'Register',
    path: '/register',
    element: <RegisterPage />
  },
  {
    name: 'Events',
    path: '/events',
    element: <EventsPage />
  },
  {
    name: 'Event Detail',
    path: '/events/:id',
    element: <EventDetailPage />
  },
  {
    name: 'Create Event',
    path: '/events/create',
    element: <CreateEventPage />
  },
  {
    name: 'Venues',
    path: '/venues',
    element: <VenuesPage />
  },
  {
    name: 'Equipment',
    path: '/equipment',
    element: <EquipmentPage />
  },
  {
    name: 'Marketplace',
    path: '/marketplace',
    element: <MarketplacePage />
  },
  {
    name: 'Community',
    path: '/community',
    element: <CommunityPage />
  },
  {
    name: 'Transportation',
    path: '/transportation',
    element: <TransportationPage />
  },
  {
    name: 'Trip Planner',
    path: '/trip-planner',
    element: <TripPlannerPage />
  },
  {
    name: 'Explore Map',
    path: '/explore-map',
    element: <ExploreMapPage />
  },
  {
    name: 'Dashboard',
    path: '/dashboard',
    element: <DashboardPage />
  },
  {
    name: 'Admin',
    path: '/admin',
    element: <AdminPage />
  },
  {
    name: 'Payment Success',
    path: '/payment-success',
    element: <PaymentSuccessPage />
  },
  {
    name: 'Tour Guides',
    path: '/tour-guides',
    element: <TourGuidesPage />
  },
  {
    name: 'Tour Guide Detail',
    path: '/tour-guides/:id',
    element: <TourGuideDetailPage />
  },
  {
    name: 'Travel Companion',
    path: '/travel-companion',
    element: <TravelCompanionPage />
  },
  {
    name: 'Travel Account Book',
    path: '/account-book',
    element: <TravelAccountBookPage />
  },
  {
    name: 'Not Found',
    path: '*',
    element: <NotFound />
  }
];

export default routes;
