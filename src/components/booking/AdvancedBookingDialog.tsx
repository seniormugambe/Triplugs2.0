import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar, MapPin, Users, ShoppingBag, Truck, 
  ChevronRight, ChevronLeft, Check, CreditCard 
} from 'lucide-react';
import { EventDetailsStep } from './EventDetailsStep';
import { TransportationStep } from './TransportationStep';
import { EquipmentStep } from './EquipmentStep';
import { BookingSummaryStep } from './BookingSummaryStep';
import type { Event } from '@/types';

interface AdvancedBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: Event;
}

export interface BookingData {
  // Event details
  eventId: string;
  ticketQuantity: number;
  ticketPrice: number;
  eventStartDate: string;
  eventEndDate: string;
  
  // Transportation
  transportation: Array<{
    id: string;
    name: string;
    type: string;
    pickupLocation: string;
    dropoffLocation: string;
    pickupDate: string;
    returnDate?: string;
    passengerCount: number;
    pricePerPerson: number;
    totalPrice: number;
  }>;
  
  // Equipment
  equipment: Array<{
    id: string;
    name: string;
    category: string;
    quantity: number;
    rentalStartDate: string;
    rentalEndDate: string;
    rentalDays: number;
    pricePerDay: number;
    totalPrice: number;
  }>;
  
  // Pricing
  subtotal: number;
  transportationTotal: number;
  equipmentTotal: number;
  tax: number;
  totalAmount: number;
  
  // Additional
  notes?: string;
  specialRequests?: string;
}

const steps = [
  { id: 1, name: 'Event Details', icon: Calendar },
  { id: 2, name: 'Transportation', icon: Truck },
  { id: 3, name: 'Equipment', icon: ShoppingBag },
  { id: 4, name: 'Review & Pay', icon: CreditCard },
];

export function AdvancedBookingDialog({ open, onOpenChange, event }: AdvancedBookingDialogProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [bookingData, setBookingData] = useState<BookingData>({
    eventId: event.id,
    ticketQuantity: 1,
    ticketPrice: event.price,
    eventStartDate: event.start_date,
    eventEndDate: event.end_date,
    transportation: [],
    equipment: [],
    subtotal: event.price,
    transportationTotal: 0,
    equipmentTotal: 0,
    tax: 0,
    totalAmount: event.price,
  });

  // Calculate totals whenever data changes
  useEffect(() => {
    const subtotal = bookingData.ticketQuantity * bookingData.ticketPrice;
    const transportationTotal = bookingData.transportation.reduce((sum, t) => sum + t.totalPrice, 0);
    const equipmentTotal = bookingData.equipment.reduce((sum, e) => sum + e.totalPrice, 0);
    const tax = (subtotal + transportationTotal + equipmentTotal) * 0.1; // 10% tax
    const totalAmount = subtotal + transportationTotal + equipmentTotal + tax;

    setBookingData(prev => ({
      ...prev,
      subtotal,
      transportationTotal,
      equipmentTotal,
      tax,
      totalAmount,
    }));
  }, [
    bookingData.ticketQuantity,
    bookingData.ticketPrice,
    bookingData.transportation,
    bookingData.equipment,
  ]);

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const progress = (currentStep / steps.length) * 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Complete Your Booking</DialogTitle>
          <DialogDescription>
            Book your event with optional transportation and equipment
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <div className="space-y-4">
          <Progress value={progress} className="h-2" />
          
          {/* Step Indicators */}
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`h-12 w-12 rounded-full flex items-center justify-center border-2 transition-all ${
                        isActive
                          ? 'border-primary bg-primary text-primary-foreground'
                          : isCompleted
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-muted bg-muted text-muted-foreground'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-6 w-6" />
                      ) : (
                        <Icon className="h-6 w-6" />
                      )}
                    </div>
                    <span className={`text-xs mt-2 font-medium ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                      {step.name}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`h-0.5 w-16 mx-2 ${isCompleted ? 'bg-primary' : 'bg-muted'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Separator />

        {/* Step Content */}
        <div className="min-h-[400px]">
          {currentStep === 1 && (
            <EventDetailsStep
              event={event}
              bookingData={bookingData}
              setBookingData={setBookingData}
            />
          )}
          {currentStep === 2 && (
            <TransportationStep
              event={event}
              bookingData={bookingData}
              setBookingData={setBookingData}
            />
          )}
          {currentStep === 3 && (
            <EquipmentStep
              event={event}
              bookingData={bookingData}
              setBookingData={setBookingData}
            />
          )}
          {currentStep === 4 && (
            <BookingSummaryStep
              event={event}
              bookingData={bookingData}
              onOpenChange={onOpenChange}
            />
          )}
        </div>

        <Separator />

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <Button variant="outline" onClick={handleBack}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Price Summary */}
            <div className="text-right mr-4">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="text-2xl font-bold text-primary">
                ${bookingData.totalAmount.toFixed(2)}
              </p>
            </div>

            {currentStep < steps.length && currentStep > 1 && (
              <Button variant="ghost" onClick={handleSkip}>
                Skip
              </Button>
            )}
            
            {currentStep < steps.length ? (
              <Button onClick={handleNext}>
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
