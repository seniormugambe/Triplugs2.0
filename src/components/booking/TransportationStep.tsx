import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Truck, MapPin, Users, Plus, Trash2, Calendar } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import type { Event } from '@/types';
import type { BookingData } from './AdvancedBookingDialog';

interface TransportationStepProps {
  event: Event;
  bookingData: BookingData;
  setBookingData: React.Dispatch<React.SetStateAction<BookingData>>;
}

export function TransportationStep({ event, bookingData, setBookingData }: TransportationStepProps) {
  const [transportation, setTransportation] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransport, setSelectedTransport] = useState<any>(null);
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState(event.location);
  const [passengerCount, setPassengerCount] = useState(bookingData.ticketQuantity);

  useEffect(() => {
    loadTransportation();
  }, []);

  const loadTransportation = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('transportation')
        .select('*')
        .order('name');

      if (error) throw error;
      setTransportation(data || []);
    } catch (error) {
      console.error('Failed to load transportation:', error);
      toast.error('Failed to load transportation options');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransportation = () => {
    if (!selectedTransport) {
      toast.error('Please select a transportation option');
      return;
    }

    if (!pickupLocation) {
      toast.error('Please enter pickup location');
      return;
    }

    const totalPrice = selectedTransport.price_per_person * passengerCount;

    const newTransport = {
      id: selectedTransport.id,
      name: selectedTransport.name,
      type: selectedTransport.type,
      pickupLocation,
      dropoffLocation,
      pickupDate: event.start_date,
      returnDate: event.end_date,
      passengerCount,
      pricePerPerson: selectedTransport.price_per_person,
      totalPrice,
    };

    setBookingData({
      ...bookingData,
      transportation: [...bookingData.transportation, newTransport],
    });

    // Reset form
    setSelectedTransport(null);
    setPickupLocation('');
    setPassengerCount(bookingData.ticketQuantity);
    toast.success('Transportation added');
  };

  const handleRemoveTransportation = (index: number) => {
    const updated = bookingData.transportation.filter((_, i) => i !== index);
    setBookingData({
      ...bookingData,
      transportation: updated,
    });
    toast.success('Transportation removed');
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Added Transportation */}
      {bookingData.transportation.length > 0 && (
        <Card className="border-2 border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              Selected Transportation ({bookingData.transportation.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookingData.transportation.map((transport, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 border rounded-lg bg-muted/30"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold">{transport.name}</h4>
                    <Badge variant="outline">{transport.type}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>From: {transport.pickupLocation}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>To: {transport.dropoffLocation}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>{transport.passengerCount} passengers</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-primary">
                        ${transport.totalPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveTransportation(index)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add Transportation */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            Add Transportation
          </CardTitle>
          <CardDescription>
            Select transportation for your event (optional)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full bg-muted" />
              ))}
            </div>
          ) : transportation.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No transportation options available
            </p>
          ) : (
            <>
              {/* Transportation Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {transportation.map((transport) => (
                  <Card
                    key={transport.id}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      selectedTransport?.id === transport.id
                        ? 'border-2 border-primary'
                        : 'border'
                    }`}
                    onClick={() => setSelectedTransport(transport)}
                  >
                    <CardContent className="p-4">
                      {transport.image_url && (
                        <div className="aspect-video relative overflow-hidden rounded-lg mb-3">
                          <img
                            src={transport.image_url}
                            alt={transport.name}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      )}
                      <h4 className="font-semibold mb-1">{transport.name}</h4>
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">{transport.type}</Badge>
                        <span className="text-sm font-semibold text-primary">
                          ${transport.price_per_person}/person
                        </span>
                      </div>
                      {transport.capacity && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Capacity: {transport.capacity} passengers
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Transportation Details Form */}
              {selectedTransport && (
                <div className="space-y-4 p-4 border rounded-lg bg-muted/30 animate-scale-in">
                  <h4 className="font-semibold">Transportation Details</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="pickup-location">Pickup Location *</Label>
                      <Input
                        id="pickup-location"
                        placeholder="Enter pickup address"
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="dropoff-location">Dropoff Location</Label>
                      <Input
                        id="dropoff-location"
                        value={dropoffLocation}
                        onChange={(e) => setDropoffLocation(e.target.value)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="passenger-count">Number of Passengers</Label>
                      <Input
                        id="passenger-count"
                        type="number"
                        min="1"
                        max={selectedTransport.capacity || 50}
                        value={passengerCount}
                        onChange={(e) => setPassengerCount(parseInt(e.target.value) || 1)}
                        className="mt-2"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="w-full">
                        <Label>Total Price</Label>
                        <div className="text-2xl font-bold text-primary mt-2">
                          ${(selectedTransport.price_per_person * passengerCount).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button onClick={handleAddTransportation} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Transportation
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
