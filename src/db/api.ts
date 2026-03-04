import { supabase } from './supabase';
import type { Event, Venue, Transportation, Equipment, Product, Order, Booking, Review, BlogPost, TourGuide, TourGuideBooking } from '@/types';

// Events API
export async function getEvents(filters?: { category?: string; location?: string }) {
  let query = supabase.from('events').select('*').order('start_date', { ascending: true });
  
  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  if (filters?.location) {
    query = query.ilike('location', `%${filters.location}%`);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getEventById(id: string) {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

export async function createEvent(event: Partial<Event>) {
  const { data, error } = await supabase
    .from('events')
    .insert(event)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Venues API
export async function getVenues(filters?: { type?: string; location?: string }) {
  let query = supabase.from('venues').select('*').order('created_at', { ascending: false });
  
  if (filters?.type) {
    query = query.eq('type', filters.type);
  }
  if (filters?.location) {
    query = query.ilike('location', `%${filters.location}%`);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getVenueById(id: string) {
  const { data, error } = await supabase
    .from('venues')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Transportation API
export async function getTransportation() {
  const { data, error } = await supabase
    .from('transportation')
    .select('*')
    .eq('available', true)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// Equipment API
export async function getEquipment(filters?: { category?: string }) {
  let query = supabase.from('equipment').select('*').order('created_at', { ascending: false });
  
  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getEquipmentById(id: string) {
  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Products API
export async function getProducts(filters?: { category?: string }) {
  let query = supabase.from('products').select('*').order('created_at', { ascending: false });
  
  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getProductById(id: string) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Orders API
export async function getUserOrders(userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getOrderById(id: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Bookings API
export async function getUserBookings(userId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// Reviews API
export async function getReviews(referenceType: string, referenceId: string) {
  const { data, error } = await supabase
    .from('reviews')
    .select('*, profiles:user_id(username, avatar_url)')
    .eq('reference_type', referenceType)
    .eq('reference_id', referenceId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function createReview(review: Partial<Review>) {
  const { data, error } = await supabase
    .from('reviews')
    .insert(review)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Blog Posts API
export async function getBlogPosts() {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*, profiles:author_id(username, avatar_url)')
    .eq('published', true)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getBlogPostById(id: string) {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*, profiles:author_id(username, avatar_url)')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Tour Guides
export async function getTourGuides(filters?: { specialties?: string; languages?: string; location?: string }) {
  let query = supabase.from('tour_guides').select('*').order('rating', { ascending: false });
  
  if (filters?.specialties) {
    query = query.contains('specialties', [filters.specialties]);
  }
  
  if (filters?.languages) {
    query = query.contains('languages', [filters.languages]);
  }
  
  if (filters?.location) {
    query = query.ilike('location', `%${filters.location}%`);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getTourGuideById(id: string) {
  const { data, error } = await supabase
    .from('tour_guides')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

export async function createTourGuide(tourGuide: Partial<TourGuide>) {
  const { data, error } = await supabase
    .from('tour_guides')
    .insert(tourGuide)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

export async function updateTourGuide(id: string, updates: Partial<TourGuide>) {
  const { data, error } = await supabase
    .from('tour_guides')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

export async function createTourGuideBooking(booking: Partial<TourGuideBooking>) {
  const { data, error } = await supabase
    .from('tour_guide_bookings')
    .insert(booking)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

export async function getTourGuideBookings(userId: string) {
  const { data, error } = await supabase
    .from('tour_guide_bookings')
    .select('*, tour_guides(*)')
    .eq('user_id', userId)
    .order('booking_date', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// Weather API
export async function getWeather(lat: number, lon: number, units = 'metric') {
  const { data, error } = await supabase.functions.invoke(`get_weather?lat=${lat}&lon=${lon}&units=${units}`, {
    method: 'GET',
  });
  
  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("Edge function error in get_weather:", errorMsg || error?.message);
    throw error;
  }
  
  return data;
}

// Exchange Rate API
export async function getExchangeRate(baseCurrency = 'USD') {
  const { data, error } = await supabase.functions.invoke(`get_exchange_rate?base=${baseCurrency}`, {
    method: 'GET',
  });
  
  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("Edge function error in get_exchange_rate:", errorMsg || error?.message);
    throw error;
  }
  
  return data;
}

// Payment API
export async function createCheckoutSession(items: any[], currency = 'usd') {
  const { data, error } = await supabase.functions.invoke('create_stripe_checkout', {
    body: { items, currency },
  });
  
  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("Edge function error in create_stripe_checkout:", errorMsg || error?.message);
    throw error;
  }
  
  return data;
}

export async function verifyPayment(sessionId: string) {
  const { data, error } = await supabase.functions.invoke('verify_stripe_payment', {
    body: { sessionId },
  });
  
  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("Edge function error in verify_stripe_payment:", errorMsg || error?.message);
    throw error;
  }
  
  return data;
}
