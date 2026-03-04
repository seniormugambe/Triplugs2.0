export type UserRole = 'user' | 'event_organizer' | 'transport_provider' | 'equipment_vendor' | 'marketplace_vendor' | 'venue_owner' | 'tour_guide' | 'admin';
export type OrderStatus = 'pending' | 'completed' | 'cancelled' | 'refunded';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Profile {
  id: string;
  username: string;
  email?: string;
  phone?: string;
  role: UserRole;
  avatar_url?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  organizer_id: string;
  title: string;
  description?: string;
  category: string;
  location: string;
  latitude?: number;
  longitude?: number;
  start_date: string;
  end_date: string;
  price: number;
  capacity?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Venue {
  id: string;
  owner_id: string;
  name: string;
  description?: string;
  type: string;
  location: string;
  latitude?: number;
  longitude?: number;
  capacity?: number;
  price_per_night?: number;
  amenities?: string[];
  image_url?: string;
  is_indoor: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transportation {
  id: string;
  provider_id: string;
  vehicle_type: string;
  capacity: number;
  price_per_km?: number;
  available: boolean;
  location?: string;
  created_at: string;
  updated_at: string;
}

export interface Equipment {
  id: string;
  vendor_id: string;
  name: string;
  description?: string;
  category: string;
  purchase_price?: number;
  rental_price_per_day?: number;
  stock_quantity: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  vendor_id: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  stock_quantity: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  user_id: string;
  booking_type: string;
  reference_id: string;
  status: BookingStatus;
  booking_date: string;
  quantity: number;
  total_amount: number;
  stripe_session_id?: string;
  stripe_payment_intent_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id?: string;
  items: OrderItem[];
  total_amount: number;
  currency: string;
  status: OrderStatus;
  stripe_session_id?: string;
  stripe_payment_intent_id?: string;
  customer_email?: string;
  customer_name?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
  image_url?: string;
}

export interface Review {
  id: string;
  user_id: string;
  reference_type: string;
  reference_id: string;
  rating: number;
  comment?: string;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  author_id: string;
  title: string;
  content: string;
  category?: string;
  image_url?: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface TourGuide {
  id: string;
  user_id: string;
  bio?: string;
  specialties: string[];
  languages: string[];
  hourly_rate: number;
  daily_rate?: number;
  experience_years: number;
  certifications: string[];
  availability_status: 'available' | 'busy' | 'unavailable';
  rating: number;
  total_reviews: number;
  total_tours: number;
  image_url?: string;
  location?: string;
  created_at: string;
  updated_at: string;
}

export interface TourGuideBooking {
  id: string;
  tour_guide_id: string;
  user_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  total_amount: number;
  status: BookingStatus;
  special_requests?: string;
  meeting_point?: string;
  created_at: string;
  updated_at: string;
}

export interface WeatherData {
  current: {
    dt: number;
    temp: number;
    feels_like: number;
    pressure: number;
    humidity: number;
    weather: Array<{
      id: number;
      main: string;
      description: string;
      icon: string;
    }>;
    wind_speed: number;
  };
  daily: Array<{
    dt: number;
    temp: {
      min: number;
      max: number;
    };
    weather: Array<{
      id: number;
      main: string;
      description: string;
      icon: string;
    }>;
  }>;
}

export interface ExchangeRateData {
  result: string;
  base_code: string;
  conversion_rates: Record<string, number>;
}
