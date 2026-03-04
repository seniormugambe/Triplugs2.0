import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Users, DollarSign } from 'lucide-react';
import type { Event } from '@/types';
import type { BookingData } from './AdvancedBookingDialog';

interface EventDetailsStepProps {
  event: Event;
  bookingData: BookingData;
  setBookingData: React.Dispatch<React.SetStateAction<BookingData>>;
}

export function EventDetailsStep({ event, bookingData, setBookingData }: EventDetailsStepProps) {
  return (
    <div className="space-y-6 animate-slide-up">
      {/* Event Information */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Event Information
          </CardTitle>
          <CardDescription>Review the event details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {event.image_url && (
            <div className="aspect-video relative overflow-hidden rounded-lg">
              <img
                src={event.image_url}
                alt={event.title}
                className="object-cover w-full h-full"
              />
            </div>
          )}
          
          <div>
            <h3 className="text-2xl font-bold mb-2">{event.title}</h3>
            <p className="text-muted-foreground">{event.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium">Start Date</p>
                <p className="text-muted-foreground">
                  {new Date(event.start_date).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium">End Date</p>
                <p className="text-muted-foreground">
                  {new Date(event.end_date).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-secondary" />
              <div>
                <p className="font-medium">Location</p>
                <p className="text-muted-foreground">{event.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="h-4 w-4 text-green-600" />
              <div>
                <p className="font-medium">Price per Ticket</p>
                <p className="text-muted-foreground">${event.price.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {event.category && (
            <div>
              <Badge variant="secondary">{event.category}</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ticket Selection */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Ticket Selection
          </CardTitle>
          <CardDescription>Choose the number of tickets</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="ticket-quantity">Number of Tickets</Label>
            <Input
              id="ticket-quantity"
              type="number"
              min="1"
              max="10"
              value={bookingData.ticketQuantity}
              onChange={(e) =>
                setBookingData({
                  ...bookingData,
                  ticketQuantity: parseInt(e.target.value) || 1,
                })
              }
              className="mt-2"
            />
            <p className="text-sm text-muted-foreground mt-2">
              ${event.price.toFixed(2)} × {bookingData.ticketQuantity} = $
              {(event.price * bookingData.ticketQuantity).toFixed(2)}
            </p>
          </div>

          <div>
            <Label htmlFor="special-requests">Special Requests (Optional)</Label>
            <Textarea
              id="special-requests"
              placeholder="Any special requirements or requests..."
              value={bookingData.specialRequests || ''}
              onChange={(e) =>
                setBookingData({
                  ...bookingData,
                  specialRequests: e.target.value,
                })
              }
              rows={3}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
