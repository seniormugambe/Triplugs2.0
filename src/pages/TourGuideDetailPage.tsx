import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getTourGuideById, createTourGuideBooking } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import type { TourGuide } from '@/types';
import { MapPin, Star, Languages, Award, Clock, Calendar, DollarSign, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function TourGuideDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [guide, setGuide] = useState<TourGuide | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingData, setBookingData] = useState({
    booking_date: '',
    start_time: '',
    end_time: '',
    duration_hours: 0,
    special_requests: '',
    meeting_point: '',
  });

  useEffect(() => {
    if (id) {
      loadGuide();
    }
  }, [id]);

  const loadGuide = async () => {
    try {
      setLoading(true);
      if (!id) return;
      const data = await getTourGuideById(id);
      setGuide(data);
    } catch (error) {
      console.error('Failed to load tour guide:', error);
      toast.error('Failed to load tour guide details');
    } finally {
      setLoading(false);
    }
  };

  const calculateDuration = () => {
    if (bookingData.start_time && bookingData.end_time) {
      const start = new Date(`2000-01-01T${bookingData.start_time}`);
      const end = new Date(`2000-01-01T${bookingData.end_time}`);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      setBookingData(prev => ({ ...prev, duration_hours: hours > 0 ? hours : 0 }));
    }
  };

  useEffect(() => {
    calculateDuration();
  }, [bookingData.start_time, bookingData.end_time]);

  const handleBooking = async () => {
    if (!user) {
      toast.error('Please login to book a tour guide');
      navigate('/login');
      return;
    }

    if (!guide) return;

    if (!bookingData.booking_date || !bookingData.start_time || !bookingData.end_time) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (bookingData.duration_hours <= 0) {
      toast.error('End time must be after start time');
      return;
    }

    try {
      const totalAmount = bookingData.duration_hours * guide.hourly_rate;
      
      await createTourGuideBooking({
        tour_guide_id: guide.id,
        user_id: user.id,
        ...bookingData,
        total_amount: totalAmount,
        status: 'pending',
      });

      toast.success('Booking request submitted successfully!');
      setBookingOpen(false);
      setBookingData({
        booking_date: '',
        start_time: '',
        end_time: '',
        duration_hours: 0,
        special_requests: '',
        meeting_point: '',
      });
    } catch (error) {
      console.error('Failed to create booking:', error);
      toast.error('Failed to submit booking request');
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="container py-8">
          <Skeleton className="h-64 w-full mb-6 bg-muted" />
          <Skeleton className="h-8 w-1/2 mb-4 bg-muted" />
          <Skeleton className="h-4 w-full mb-2 bg-muted" />
          <Skeleton className="h-4 w-3/4 bg-muted" />
        </div>
      </MainLayout>
    );
  }

  if (!guide) {
    return (
      <MainLayout>
        <div className="container py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Tour Guide Not Found</h1>
            <Button onClick={() => navigate('/tour-guides')}>Back to Tour Guides</Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const totalAmount = bookingData.duration_hours * guide.hourly_rate;

  return (
    <MainLayout>
      <div className="container py-8">
        <Button variant="ghost" onClick={() => navigate('/tour-guides')} className="mb-4">
          ← Back to Tour Guides
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {guide.image_url && (
              <img
                src={guide.image_url}
                alt="Tour guide"
                className="w-full h-96 object-cover rounded-lg"
              />
            )}

            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-3xl mb-2">Professional Tour Guide</CardTitle>
                    <CardDescription className="flex items-center gap-2 text-base">
                      <MapPin className="h-4 w-4" />
                      {guide.location || 'Location not specified'}
                    </CardDescription>
                  </div>
                  <Badge variant={guide.availability_status === 'available' ? 'default' : 'secondary'} className="text-sm">
                    {guide.availability_status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 fill-primary text-primary" />
                    <span className="text-xl font-semibold">{guide.rating.toFixed(1)}</span>
                    <span className="text-muted-foreground">({guide.total_reviews} reviews)</span>
                  </div>
                  <Separator orientation="vertical" className="h-6" />
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <span>{guide.total_tours} tours completed</span>
                  </div>
                </div>

                <Separator />

                {guide.bio && (
                  <div>
                    <h3 className="font-semibold mb-2">About</h3>
                    <p className="text-muted-foreground">{guide.bio}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Experience
                    </h3>
                    <p className="text-muted-foreground">{guide.experience_years} years</p>
                  </div>

                  {guide.languages.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Languages className="h-4 w-4" />
                        Languages
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {guide.languages.map((lang: string, idx: number) => (
                          <Badge key={idx} variant="outline">{lang}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {guide.specialties.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">Specialties</h3>
                      <div className="flex flex-wrap gap-2">
                        {guide.specialties.map((specialty: string, idx: number) => (
                          <Badge key={idx} variant="secondary">{specialty}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {guide.certifications.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Award className="h-4 w-4" />
                        Certifications
                      </h3>
                      <ul className="list-disc list-inside text-muted-foreground">
                        {guide.certifications.map((cert: string, idx: number) => (
                          <li key={idx}>{cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Booking Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Hourly Rate</span>
                    <span className="text-2xl font-bold text-primary">${guide.hourly_rate}/hr</span>
                  </div>
                  {guide.daily_rate && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Full Day Rate</span>
                      <span className="text-xl font-semibold">${guide.daily_rate}</span>
                    </div>
                  )}
                </div>

                <Separator />

                <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full" size="lg" disabled={guide.availability_status !== 'available'}>
                      <Calendar className="mr-2 h-4 w-4" />
                      Book This Guide
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Book Tour Guide</DialogTitle>
                      <DialogDescription>
                        Fill in the details to request a booking
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="booking_date">Date *</Label>
                        <Input
                          id="booking_date"
                          type="date"
                          value={bookingData.booking_date}
                          onChange={(e) => setBookingData({ ...bookingData, booking_date: e.target.value })}
                          min={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="start_time">Start Time *</Label>
                          <Input
                            id="start_time"
                            type="time"
                            value={bookingData.start_time}
                            onChange={(e) => setBookingData({ ...bookingData, start_time: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="end_time">End Time *</Label>
                          <Input
                            id="end_time"
                            type="time"
                            value={bookingData.end_time}
                            onChange={(e) => setBookingData({ ...bookingData, end_time: e.target.value })}
                          />
                        </div>
                      </div>
                      {bookingData.duration_hours > 0 && (
                        <div className="bg-muted p-3 rounded-md">
                          <div className="flex items-center justify-between text-sm">
                            <span>Duration:</span>
                            <span className="font-semibold">{bookingData.duration_hours.toFixed(1)} hours</span>
                          </div>
                          <div className="flex items-center justify-between text-sm mt-1">
                            <span>Total Amount:</span>
                            <span className="font-bold text-primary">${totalAmount.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      <div>
                        <Label htmlFor="meeting_point">Meeting Point</Label>
                        <Input
                          id="meeting_point"
                          placeholder="Where should the guide meet you?"
                          value={bookingData.meeting_point}
                          onChange={(e) => setBookingData({ ...bookingData, meeting_point: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="special_requests">Special Requests</Label>
                        <Textarea
                          id="special_requests"
                          placeholder="Any special requirements or preferences?"
                          value={bookingData.special_requests}
                          onChange={(e) => setBookingData({ ...bookingData, special_requests: e.target.value })}
                          rows={3}
                        />
                      </div>
                      <Button onClick={handleBooking} className="w-full">
                        <DollarSign className="mr-2 h-4 w-4" />
                        Submit Booking Request
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <p className="text-xs text-muted-foreground text-center">
                  Your booking request will be sent to the guide for confirmation
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
