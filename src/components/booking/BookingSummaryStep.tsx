import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, MapPin, Users, Truck, ShoppingBag, 
  CreditCard, CheckCircle2, Loader2 
} from 'lucide-react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { Event } from '@/types';
import type { BookingData } from './AdvancedBookingDialog';

interface BookingSummaryStepProps {
  event: Event;
  bookingData: BookingData;
  onOpenChange: (open: boolean) => void;
}

export function BookingSummaryStep({ event, bookingData, onOpenChange }: BookingSummaryStepProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleConfirmBooking = async () => {
    if (!user) {
      toast.error('Please sign in to complete booking');
      return;
    }

    setLoading(true);
    try {
      // Generate booking number
      const { data: bookingNumberData, error: bookingNumberError } = await supabase
        .rpc('generate_booking_number');

      if (bookingNumberError) throw bookingNumberError;

      // Create main booking
      const { data: booking, error: bookingError } = await supabase
        .from('event_bookings')
        .insert({
          user_id: user.id,
          event_id: bookingData.eventId,
          booking_number: bookingNumberData,
          ticket_quantity: bookingData.ticketQuantity,
          ticket_price: bookingData.ticketPrice,
          event_start_date: bookingData.eventStartDate,
          event_end_date: bookingData.eventEndDate,
          subtotal: bookingData.subtotal,
          transportation_total: bookingData.transportationTotal,
          equipment_total: bookingData.equipmentTotal,
          tax: bookingData.tax,
          total_amount: bookingData.totalAmount,
          status: 'confirmed',
          payment_status: 'paid',
          special_requests: bookingData.specialRequests,
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // Add transportation items
      if (bookingData.transportation.length > 0) {
        const transportItems = bookingData.transportation.map((t) => ({
          booking_id: booking.id,
          transportation_id: t.id,
          pickup_location: t.pickupLocation,
          dropoff_location: t.dropoffLocation,
          pickup_date: t.pickupDate,
          return_date: t.returnDate,
          passenger_count: t.passengerCount,
          price_per_person: t.pricePerPerson,
          total_price: t.totalPrice,
          status: 'confirmed',
        }));

        const { error: transportError } = await supabase
          .from('booking_transportation')
          .insert(transportItems);

        if (transportError) throw transportError;
      }

      // Add equipment items
      if (bookingData.equipment.length > 0) {
        const equipmentItems = bookingData.equipment.map((e) => ({
          booking_id: booking.id,
          equipment_id: e.id,
          quantity: e.quantity,
          rental_start_date: e.rentalStartDate,
          rental_end_date: e.rentalEndDate,
          rental_days: e.rentalDays,
          price_per_day: e.pricePerDay,
          total_price: e.totalPrice,
          status: 'confirmed',
        }));

        const { error: equipmentError } = await supabase
          .from('booking_equipment')
          .insert(equipmentItems);

        if (equipmentError) throw equipmentError;
      }

      toast.success(`Booking confirmed! Booking number: ${bookingNumberData}`);
      onOpenChange(false);
      
      // Redirect to dashboard or booking details
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);
    } catch (error: any) {
      console.error('Booking error:', error);
      toast.error('Failed to complete booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Event Summary */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Event Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-lg">{event.title}</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <MapPin className="h-3 w-3" />
                <span>{event.location}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <Calendar className="h-3 w-3" />
                <span>
                  {new Date(event.start_date).toLocaleDateString()} -{' '}
                  {new Date(event.end_date).toLocaleDateString()}
                </span>
              </div>
            </div>
            {event.image_url && (
              <img
                src={event.image_url}
                alt={event.title}
                className="w-24 h-24 object-cover rounded-lg"
              />
            )}
          </div>
          
          <Separator />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Tickets: {bookingData.ticketQuantity}</span>
            </div>
            <span className="font-semibold">
              ${bookingData.subtotal.toFixed(2)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Transportation Summary */}
      {bookingData.transportation.length > 0 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              Transportation ({bookingData.transportation.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookingData.transportation.map((transport, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{transport.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {transport.pickupLocation} → {transport.dropoffLocation}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {transport.passengerCount} passengers
                  </p>
                </div>
                <span className="font-semibold">${transport.totalPrice.toFixed(2)}</span>
              </div>
            ))}
            <Separator />
            <div className="flex items-center justify-between font-semibold">
              <span>Transportation Total</span>
              <span className="text-primary">
                ${bookingData.transportationTotal.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Equipment Summary */}
      {bookingData.equipment.length > 0 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              Equipment ({bookingData.equipment.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookingData.equipment.map((equip, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{equip.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Qty: {equip.quantity} × {equip.rentalDays} days
                  </p>
                </div>
                <span className="font-semibold">${equip.totalPrice.toFixed(2)}</span>
              </div>
            ))}
            <Separator />
            <div className="flex items-center justify-between font-semibold">
              <span>Equipment Total</span>
              <span className="text-primary">
                ${bookingData.equipmentTotal.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Price Breakdown */}
      <Card className="border-2 border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            Price Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span>Event Tickets</span>
            <span>${bookingData.subtotal.toFixed(2)}</span>
          </div>
          {bookingData.transportationTotal > 0 && (
            <div className="flex items-center justify-between">
              <span>Transportation</span>
              <span>${bookingData.transportationTotal.toFixed(2)}</span>
            </div>
          )}
          {bookingData.equipmentTotal > 0 && (
            <div className="flex items-center justify-between">
              <span>Equipment Rental</span>
              <span>${bookingData.equipmentTotal.toFixed(2)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Tax (10%)</span>
            <span>${bookingData.tax.toFixed(2)}</span>
          </div>
          
          <Separator />
          
          <div className="flex items-center justify-between text-xl font-bold">
            <span>Total Amount</span>
            <span className="text-primary">${bookingData.totalAmount.toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Special Requests */}
      {bookingData.specialRequests && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Special Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{bookingData.specialRequests}</p>
          </CardContent>
        </Card>
      )}

      {/* Confirm Button */}
      <Button
        onClick={handleConfirmBooking}
        disabled={loading}
        size="lg"
        className="w-full text-lg py-6"
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <CheckCircle2 className="h-5 w-5 mr-2" />
            Confirm Booking & Pay ${bookingData.totalAmount.toFixed(2)}
          </>
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        By confirming, you agree to our terms and conditions. Your payment will be processed securely.
      </p>
    </div>
  );
}
