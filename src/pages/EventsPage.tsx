import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Search, DollarSign, Plus, Navigation, Loader2 } from 'lucide-react';
import { getEvents } from '@/db/api';
import type { Event } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { getCurrentLocation, sortByDistance, formatDistance, type Coordinates } from '@/lib/geolocation';
import { toast } from 'sonner';
import { AgenticBookingButton } from '@/components/ai/AgenticBookingButton';
import { CrowdIndicator } from '@/components/ai/CrowdIndicator';
import { DynamicPriceDisplay } from '@/components/ai/DynamicPriceDisplay';

export default function EventsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  useEffect(() => {
    loadEvents();
  }, [categoryFilter]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const filters = categoryFilter && categoryFilter !== 'all' ? { category: categoryFilter } : undefined;
      const data = await getEvents(filters);
      setEvents(data);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFindNearMe = async () => {
    try {
      setLoadingLocation(true);
      const location = await getCurrentLocation();
      setUserLocation(location);
      
      const sortedEvents = sortByDistance(events, location);
      setEvents(sortedEvents);
      
      toast.success('Events sorted by distance from your location');
    } catch (error) {
      console.error('Failed to get location:', error);
      toast.error('Failed to get your location. Please enable location services.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const getEventDistance = (event: Event): number | null => {
    if (!userLocation || !event.latitude || !event.longitude) return null;
    
    const R = 6371; // Earth's radius in km
    const dLat = toRad(event.latitude - userLocation.latitude);
    const dLon = toRad(event.longitude - userLocation.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(userLocation.latitude)) *
        Math.cos(toRad(event.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  };

  const toRad = (degrees: number): number => degrees * (Math.PI / 180);

  const filteredEvents = events.filter(event =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = ['Music', 'Sports', 'Arts', 'Food', 'Adventure', 'Culture'];

  return (
    <MainLayout>
      <div className="container py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Events & Experiences</h1>
            <p className="text-lg text-muted-foreground">
              Discover amazing events powered by AI recommendations
            </p>
          </div>
          {user && (
            <Button onClick={() => navigate('/events/create')} size="lg">
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search events or locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            variant="outline" 
            onClick={handleFindNearMe}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="mr-2 h-4 w-4" />
            )}
            Near Me
          </Button>
          <AgenticBookingButton 
            type="event" 
            prefilledData={{
              category: categoryFilter !== 'all' ? categoryFilter : undefined
            }}
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <Skeleton className="aspect-video w-full bg-muted" />
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 bg-muted" />
                  <Skeleton className="h-4 w-1/2 bg-muted" />
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-muted-foreground">No events found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <Link key={event.id} to={`/events/${event.id}`}>
                <Card className="h-full card-hover-lift border-2 hover:border-primary/50 transition-all duration-300">
                  {event.image_url && (
                    <div className="aspect-video relative overflow-hidden rounded-t-lg">
                      <img
                        src={event.image_url}
                        alt={event.title}
                        className="object-cover w-full h-full hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="line-clamp-1 text-xl">{event.title}</CardTitle>
                    <CardDescription className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        <span className="text-sm">
                          {new Date(event.start_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-secondary" />
                        <span className="text-sm">{event.location}</span>
                      </div>
                      {userLocation && event.latitude && event.longitude && (
                        <Badge variant="outline" className="text-xs border-primary/30">
                          <Navigation className="h-3 w-3 mr-1" />
                          {formatDistance(getEventDistance(event) || 0)}
                        </Badge>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <CrowdIndicator 
                      locationType="event"
                      locationId={event.id}
                      locationName={event.title}
                      compact
                    />
                    <DynamicPriceDisplay 
                      basePrice={event.price}
                      itemType="event"
                      itemId={event.id}
                      showSavings={true}
                    />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
