import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Navigation, Calendar, Building2, User, Loader2 } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { getCurrentLocation, calculateDistance, formatDistance, type Coordinates } from '@/lib/geolocation';
import { MapEmbed, DirectionsLink } from '@/components/MapEmbed';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

interface Place {
  id: string;
  title: string;
  location: string;
  latitude: number;
  longitude: number;
  type: 'event' | 'venue' | 'guide';
  image_url?: string;
  description?: string;
  distance?: number;
}

export default function ExploreMapPage() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'events' | 'venues' | 'guides'>('all');

  useEffect(() => {
    loadPlaces();
  }, []);

  const loadPlaces = async () => {
    try {
      setLoading(true);
      const [eventsRes, venuesRes, guidesRes] = await Promise.all([
        supabase.from('events').select('id, title, location, latitude, longitude, image_url, description').limit(50),
        supabase.from('venues').select('id, name, location, latitude, longitude, image_url, description').limit(50),
        supabase.from('tour_guides').select('id, full_name, location, latitude, longitude, profile_image_url, bio').limit(50),
      ]);

      const allPlaces: Place[] = [
        ...(eventsRes.data || []).map((e: any) => ({
          id: e.id,
          title: e.title,
          location: e.location,
          latitude: e.latitude,
          longitude: e.longitude,
          type: 'event' as const,
          image_url: e.image_url,
          description: e.description,
        })),
        ...(venuesRes.data || []).map((v: any) => ({
          id: v.id,
          title: v.name,
          location: v.location,
          latitude: v.latitude,
          longitude: v.longitude,
          type: 'venue' as const,
          image_url: v.image_url,
          description: v.description,
        })),
        ...(guidesRes.data || []).map((g: any) => ({
          id: g.id,
          title: g.full_name,
          location: g.location,
          latitude: g.latitude,
          longitude: g.longitude,
          type: 'guide' as const,
          image_url: g.profile_image_url,
          description: g.bio,
        })),
      ].filter((p) => p.latitude != null && p.longitude != null);

      setPlaces(allPlaces);
      if (allPlaces.length > 0) {
        setSelectedPlace(allPlaces[0]);
      }
    } catch (error) {
      console.error('Failed to load places:', error);
      toast.error('Failed to load places');
    } finally {
      setLoading(false);
    }
  };

  const handleFindNearMe = async () => {
    try {
      setLoadingLocation(true);
      const location = await getCurrentLocation();
      setUserLocation(location);

      // Calculate distances and sort
      const placesWithDistance = places.map((place) => ({
        ...place,
        distance: calculateDistance(location, {
          latitude: place.latitude,
          longitude: place.longitude,
        }),
      }));

      placesWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
      setPlaces(placesWithDistance);

      if (placesWithDistance.length > 0) {
        setSelectedPlace(placesWithDistance[0]);
      }

      toast.success('Location found! Places sorted by distance');
    } catch (error) {
      console.error('Failed to get location:', error);
      toast.error('Failed to get your location. Please enable location services.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const filteredPlaces = places.filter((place) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'events') return place.type === 'event';
    if (activeTab === 'venues') return place.type === 'venue';
    if (activeTab === 'guides') return place.type === 'guide';
    return true;
  });

  const getPlaceLink = (place: Place) => {
    if (place.type === 'event') return `/events/${place.id}`;
    if (place.type === 'venue') return `/venues/${place.id}`;
    if (place.type === 'guide') return `/tour-guides/${place.id}`;
    return '#';
  };

  const getPlaceIcon = (type: string) => {
    if (type === 'event') return <Calendar className="h-4 w-4" />;
    if (type === 'venue') return <Building2 className="h-4 w-4" />;
    if (type === 'guide') return <User className="h-4 w-4" />;
    return <MapPin className="h-4 w-4" />;
  };

  return (
    <MainLayout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
            <MapPin className="h-8 w-8 text-primary" />
            Explore Map
          </h1>
          <p className="text-lg text-muted-foreground">
            Discover tourism places near you
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Places List */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Places</CardTitle>
                  <Button
                    size="sm"
                    onClick={handleFindNearMe}
                    disabled={loadingLocation}
                  >
                    {loadingLocation ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                    <span className="ml-2">Near Me</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="events">Events</TabsTrigger>
                    <TabsTrigger value="venues">Venues</TabsTrigger>
                    <TabsTrigger value="guides">Guides</TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="mt-4 space-y-2 max-h-[600px] overflow-y-auto">
                  {loading ? (
                    <>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-20 w-full bg-muted" />
                      ))}
                    </>
                  ) : filteredPlaces.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No places found
                    </p>
                  ) : (
                    filteredPlaces.map((place) => (
                      <Card
                        key={place.id}
                        className={`cursor-pointer transition-colors hover:bg-accent ${
                          selectedPlace?.id === place.id ? 'border-primary' : ''
                        }`}
                        onClick={() => setSelectedPlace(place)}
                      >
                        <CardContent className="p-3">
                          <div className="flex items-start gap-3">
                            {place.image_url && (
                              <img
                                src={place.image_url}
                                alt={place.title}
                                className="w-16 h-16 object-cover rounded"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="secondary" className="text-xs">
                                  {getPlaceIcon(place.type)}
                                  <span className="ml-1 capitalize">{place.type}</span>
                                </Badge>
                              </div>
                              <h3 className="font-semibold text-sm truncate">
                                {place.title}
                              </h3>
                              <p className="text-xs text-muted-foreground truncate">
                                {place.location}
                              </p>
                              {place.distance != null && (
                                <p className="text-xs text-primary font-medium mt-1">
                                  {formatDistance(place.distance)}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Map and Details */}
          <div className="lg:col-span-2 space-y-4">
            {selectedPlace ? (
              <>
                <Card>
                  <CardContent className="p-0">
                    <MapEmbed
                      latitude={selectedPlace.latitude}
                      longitude={selectedPlace.longitude}
                      label={selectedPlace.title}
                      zoom={15}
                      className="h-[400px]"
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">
                            {getPlaceIcon(selectedPlace.type)}
                            <span className="ml-1 capitalize">{selectedPlace.type}</span>
                          </Badge>
                          {selectedPlace.distance != null && (
                            <Badge variant="outline">
                              {formatDistance(selectedPlace.distance)}
                            </Badge>
                          )}
                        </div>
                        <CardTitle>{selectedPlace.title}</CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" />
                          {selectedPlace.location}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {selectedPlace.description && (
                      <p className="text-sm text-muted-foreground mb-4">
                        {selectedPlace.description.slice(0, 200)}
                        {selectedPlace.description.length > 200 ? '...' : ''}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button asChild>
                        <Link to={getPlaceLink(selectedPlace)}>View Details</Link>
                      </Button>
                      <Button variant="outline" asChild>
                        <DirectionsLink
                          latitude={selectedPlace.latitude}
                          longitude={selectedPlace.longitude}
                        />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Select a place from the list to view on map
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
