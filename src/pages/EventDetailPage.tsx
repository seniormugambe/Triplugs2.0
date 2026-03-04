import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, MapPin, Users, DollarSign, ArrowLeft, Navigation } from 'lucide-react';
import { getEventById } from '@/db/api';
import type { Event } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { MapEmbed, DirectionsLink } from '@/components/MapEmbed';
import { ShareInvite } from '@/components/ShareInvite';
import { CrowdIndicator } from '@/components/ai/CrowdIndicator';
import { DynamicPriceDisplay } from '@/components/ai/DynamicPriceDisplay';
import { EventTodoList } from '@/components/EventTodoList';
import { AdvancedBookingDialog } from '@/components/booking/AdvancedBookingDialog';

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBookingDialog, setShowBookingDialog] = useState(false);

  useEffect(() => {
    if (id) {
      loadEvent();
    }
  }, [id]);

  const loadEvent = async () => {
    try {
      setLoading(true);
      const data = await getEventById(id!);
      setEvent(data);
    } catch (error) {
      console.error('Failed to load event:', error);
      toast.error('Failed to load event details');
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setShowBookingDialog(true);
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="container py-8">
          <Skeleton className="h-8 w-32 mb-6 bg-muted" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Skeleton className="aspect-video w-full mb-6 bg-muted" />
              <Skeleton className="h-10 w-3/4 mb-4 bg-muted" />
              <Skeleton className="h-32 w-full bg-muted" />
            </div>
            <div>
              <Skeleton className="h-64 w-full bg-muted" />
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!event) {
    return (
      <MainLayout>
        <div className="container py-8 text-center">
          <p className="text-lg text-muted-foreground">Event not found</p>
          <Button onClick={() => navigate('/events')} className="mt-4">
            Back to Events
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container py-8">
        <Button variant="ghost" onClick={() => navigate('/events')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {event.image_url && (
              <div className="aspect-video relative overflow-hidden rounded-lg mb-6">
                <img
                  src={event.image_url}
                  alt={event.title}
                  className="object-cover w-full h-full"
                />
              </div>
            )}

            <h1 className="text-4xl font-bold mb-4">{event.title}</h1>

            <div className="flex flex-wrap gap-4 mb-6 items-center">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-5 w-5" />
                <span>
                  {new Date(event.start_date).toLocaleDateString()} - {new Date(event.end_date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-5 w-5" />
                <span>{event.location}</span>
              </div>
              {event.capacity && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="h-5 w-5" />
                  <span>Capacity: {event.capacity}</span>
                </div>
              )}
              <ShareInvite
                title={event.title}
                description={event.description || ''}
                url={`/events/${event.id}`}
                type="event"
                imageUrl={event.image_url}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>About This Event</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {event.description || 'No description available.'}
                </p>
                
                <div className="pt-4 border-t">
                  <h4 className="font-semibold mb-3">Real-Time Information</h4>
                  <CrowdIndicator 
                    locationType="event"
                    locationId={event.id}
                    locationName={event.title}
                    showDetails={true}
                  />
                </div>
              </CardContent>
            </Card>

            {event.latitude && event.longitude && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Location</CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {event.location}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MapEmbed
                    latitude={event.latitude}
                    longitude={event.longitude}
                    label={event.title}
                    zoom={14}
                    className="h-[400px] rounded-lg overflow-hidden"
                  />
                  <div className="mt-4">
                    <Button variant="outline" className="w-full" asChild>
                      <DirectionsLink
                        latitude={event.latitude}
                        longitude={event.longitude}
                      >
                        <Navigation className="h-4 w-4 mr-2" />
                        Get Directions
                      </DirectionsLink>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Event To-Do List */}
            {user && (
              <div className="mt-6">
                <EventTodoList eventId={event.id} />
              </div>
            )}
          </div>

          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Book Your Spot</CardTitle>
                <CardDescription>Secure your place at this event</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <DynamicPriceDisplay 
                  basePrice={event.price}
                  itemType="event"
                  itemId={event.id}
                  showSavings={true}
                />
                <Button className="w-full" size="lg" onClick={handleBooking}>
                  Book Now
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Add transportation & equipment in checkout
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Advanced Booking Dialog */}
        {showBookingDialog && (
          <AdvancedBookingDialog
            open={showBookingDialog}
            onOpenChange={setShowBookingDialog}
            event={event}
          />
        )}
      </div>
    </MainLayout>
  );
}
