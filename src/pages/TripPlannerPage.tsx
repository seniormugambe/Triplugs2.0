import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sparkles, MapPin, Calendar, DollarSign, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';

export default function TripPlannerPage() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    destination: '',
    duration: '',
    budget: '',
    interests: '',
    travelStyle: '',
  });
  const [itinerary, setItinerary] = useState('');

  const handleGenerate = async () => {
    if (!formData.destination || !formData.duration) {
      toast.error('Please provide at least destination and duration');
      return;
    }

    setLoading(true);
    setItinerary('');

    try {
      const prompt = `Create a detailed travel itinerary for:
Destination: ${formData.destination}
Duration: ${formData.duration} days
Budget: ${formData.budget || 'Moderate'}
Interests: ${formData.interests || 'General sightseeing'}
Travel Style: ${formData.travelStyle || 'Balanced'}

Please provide:
1. Day-by-day itinerary with activities
2. Recommended accommodations
3. Must-visit attractions
4. Local food recommendations
5. Transportation tips
6. Budget breakdown
7. Best time to visit

Format the response in a clear, organized manner with headings and bullet points.`;

      const systemPrompt = `You are an expert travel planner with extensive knowledge of destinations worldwide. Create personalized, practical, and exciting travel itineraries that balance popular attractions with hidden gems. Consider budget, interests, and travel style in your recommendations.`;

      const { data, error } = await supabase.functions.invoke('featherless-ai', {
        body: {
          prompt,
          systemPrompt,
          maxTokens: 2000,
        },
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        console.error('AI function error:', errorMsg || error?.message);
        throw new Error(errorMsg || error?.message || 'Failed to generate itinerary');
      }

      if (data?.response) {
        setItinerary(data.response);
        toast.success('AI itinerary generated successfully!');
      } else {
        throw new Error('No response from AI');
      }
    } catch (error) {
      console.error('Failed to generate itinerary:', error);
      toast.error('Failed to generate itinerary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <MainLayout>
      <div className="container py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 flex items-center justify-center gap-2">
              <Sparkles className="h-8 w-8 text-primary" />
              AI Trip Planner
            </h1>
            <p className="text-lg text-muted-foreground">
              Let our AI create a personalized itinerary based on your preferences
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tell us about your trip</CardTitle>
              <CardDescription>
                Provide details and our AI will generate the perfect itinerary
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="destination">Destination *</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="destination" 
                    placeholder="Where do you want to go?" 
                    className="pl-10"
                    value={formData.destination}
                    onChange={(e) => handleChange('destination', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (days) *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="duration" 
                      type="number" 
                      placeholder="How many days?" 
                      className="pl-10"
                      value={formData.duration}
                      onChange={(e) => handleChange('duration', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="budget">Budget</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="budget" 
                      placeholder="e.g., Budget, Moderate, Luxury" 
                      className="pl-10"
                      value={formData.budget}
                      onChange={(e) => handleChange('budget', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="interests">Interests & Preferences</Label>
                <Textarea
                  id="interests"
                  placeholder="What are you interested in? (e.g., history, food, adventure, beaches, culture)"
                  rows={3}
                  value={formData.interests}
                  onChange={(e) => handleChange('interests', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="travelStyle">Travel Style</Label>
                <Input 
                  id="travelStyle" 
                  placeholder="e.g., Relaxed, Fast-paced, Family-friendly, Solo adventure"
                  value={formData.travelStyle}
                  onChange={(e) => handleChange('travelStyle', e.target.value)}
                />
              </div>

              <Button 
                onClick={handleGenerate} 
                disabled={loading} 
                className="w-full" 
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Your Perfect Trip...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate AI Itinerary
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {itinerary && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Your AI-Generated Itinerary
                </CardTitle>
                <CardDescription>
                  Personalized travel plan powered by Featherless AI
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                    {itinerary}
                  </pre>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Smart Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  AI analyzes your preferences to suggest the best events, venues, and activities
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weather Integration</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Real-time weather data helps optimize your itinerary for the best experience
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Budget Optimization</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Get the most value from your budget with AI-powered price optimization
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
