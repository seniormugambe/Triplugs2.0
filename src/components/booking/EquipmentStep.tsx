import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBag, Plus, Trash2, Calendar, Package } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import type { Event } from '@/types';
import type { BookingData } from './AdvancedBookingDialog';

interface EquipmentStepProps {
  event: Event;
  bookingData: BookingData;
  setBookingData: React.Dispatch<React.SetStateAction<BookingData>>;
}

export function EquipmentStep({ event, bookingData, setBookingData }: EquipmentStepProps) {
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEquipment, setSelectedEquipment] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    loadEquipment();
  }, []);

  const loadEquipment = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('equipment')
        .select('*')
        .eq('mode', 'rental')
        .order('name');

      if (error) throw error;
      setEquipment(data || []);
    } catch (error) {
      console.error('Failed to load equipment:', error);
      toast.error('Failed to load equipment options');
    } finally {
      setLoading(false);
    }
  };

  const calculateRentalDays = () => {
    const start = new Date(event.start_date);
    const end = new Date(event.end_date);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const handleAddEquipment = () => {
    if (!selectedEquipment) {
      toast.error('Please select equipment');
      return;
    }

    const rentalDays = calculateRentalDays();
    const pricePerDay = selectedEquipment.price_per_day || selectedEquipment.price;
    const totalPrice = pricePerDay * quantity * rentalDays;

    const newEquipment = {
      id: selectedEquipment.id,
      name: selectedEquipment.name,
      category: selectedEquipment.category,
      quantity,
      rentalStartDate: event.start_date,
      rentalEndDate: event.end_date,
      rentalDays,
      pricePerDay,
      totalPrice,
    };

    setBookingData({
      ...bookingData,
      equipment: [...bookingData.equipment, newEquipment],
    });

    // Reset form
    setSelectedEquipment(null);
    setQuantity(1);
    toast.success('Equipment added');
  };

  const handleRemoveEquipment = (index: number) => {
    const updated = bookingData.equipment.filter((_, i) => i !== index);
    setBookingData({
      ...bookingData,
      equipment: updated,
    });
    toast.success('Equipment removed');
  };

  const rentalDays = calculateRentalDays();

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Added Equipment */}
      {bookingData.equipment.length > 0 && (
        <Card className="border-2 border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              Selected Equipment ({bookingData.equipment.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookingData.equipment.map((equip, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 border rounded-lg bg-muted/30"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold">{equip.name}</h4>
                    <Badge variant="outline">{equip.category}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      <span>Quantity: {equip.quantity}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{equip.rentalDays} days</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>${equip.pricePerDay.toFixed(2)}/day</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-primary">
                        ${equip.totalPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveEquipment(index)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add Equipment */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Add Equipment
          </CardTitle>
          <CardDescription>
            Rent equipment for your event (optional)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-sm">
              <span className="font-semibold">Rental Period:</span> {rentalDays} day{rentalDays > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              From {new Date(event.start_date).toLocaleDateString()} to{' '}
              {new Date(event.end_date).toLocaleDateString()}
            </p>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full bg-muted" />
              ))}
            </div>
          ) : equipment.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No equipment available for rental
            </p>
          ) : (
            <>
              {/* Equipment Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {equipment.map((equip) => (
                  <Card
                    key={equip.id}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      selectedEquipment?.id === equip.id
                        ? 'border-2 border-primary'
                        : 'border'
                    }`}
                    onClick={() => setSelectedEquipment(equip)}
                  >
                    <CardContent className="p-4">
                      {equip.image_url && (
                        <div className="aspect-square relative overflow-hidden rounded-lg mb-3">
                          <img
                            src={equip.image_url}
                            alt={equip.name}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      )}
                      <h4 className="font-semibold mb-1 line-clamp-1">{equip.name}</h4>
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs">
                          {equip.category}
                        </Badge>
                        <span className="text-sm font-semibold text-primary">
                          ${(equip.price_per_day || equip.price).toFixed(2)}/day
                        </span>
                      </div>
                      {equip.stock && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Available: {equip.stock}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Equipment Details Form */}
              {selectedEquipment && (
                <div className="space-y-4 p-4 border rounded-lg bg-muted/30 animate-scale-in">
                  <h4 className="font-semibold">Equipment Details</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="equipment-quantity">Quantity</Label>
                      <Input
                        id="equipment-quantity"
                        type="number"
                        min="1"
                        max={selectedEquipment.stock || 10}
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Available: {selectedEquipment.stock || 'Unlimited'}
                      </p>
                    </div>
                    <div className="flex items-end">
                      <div className="w-full">
                        <Label>Total Price</Label>
                        <div className="text-2xl font-bold text-primary mt-2">
                          ${((selectedEquipment.price_per_day || selectedEquipment.price) * quantity * rentalDays).toFixed(2)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          ${(selectedEquipment.price_per_day || selectedEquipment.price).toFixed(2)}/day × {quantity} × {rentalDays} days
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button onClick={handleAddEquipment} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Equipment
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
