export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

export type { Profile, UserRole, Event, Venue, Transportation, Equipment, Product, Order, Booking, Review, BlogPost, TourGuide, TourGuideBooking } from './types';
