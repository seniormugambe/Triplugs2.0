import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Upload, Image as ImageIcon, Sparkles, MapPin, Calendar, DollarSign, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export function SocialInspiration() {
  const { user } = useAuth();
  const [imageUrl, setImageUrl] = useState('');
  const [sourcePlatform, setSourcePlatform] = useState('instagram');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showResults, setShowResults] = useState(false);

  const handleAnalyze = async () => {
    if (!user) {
      toast.error('Please sign in to use this feature');
      return;
    }

    if (!imageUrl) {
      toast.error('Please enter an image URL');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('social-inspiration', {
        body: {
          imageUrl,
          userId: user.id,
          sourcePlatform
        }
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        throw new Error(errorMsg || error.message);
      }

      setResult(data);
      setShowResults(true);
      toast.success(data.message || 'Successfully analyzed image!');
    } catch (error: any) {
      console.error('Social inspiration error:', error);
      toast.error(error.message || 'Failed to analyze image');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!user) {
      toast.error('Please sign in to upload images');
      return;
    }

    // Validate file size (max 1MB)
    if (file.size > 1024 * 1024) {
      toast.error('Image must be less than 1MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    try {
      setLoading(true);
      
      // Upload to Supabase Storage
      const fileName = `${user.id}/${Date.now()}_${file.name.replace(/[^a-z0-9.]/gi, '_').toLowerCase()}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('inspiration_images')
        .upload(fileName, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('inspiration_images')
        .getPublicUrl(fileName);

      setImageUrl(urlData.publicUrl);
      toast.success('Image uploaded successfully!');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card className="border-2 border-secondary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-secondary" />
            Social Media Inspiration
          </CardTitle>
          <CardDescription>
            Upload a screenshot from TikTok, Instagram, or Pinterest and let AI identify the location and create your itinerary
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="platform">Source Platform</Label>
            <Select value={sourcePlatform} onValueChange={setSourcePlatform}>
              <SelectTrigger id="platform">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="tiktok">TikTok</SelectItem>
                <SelectItem value="pinterest">Pinterest</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">Image URL or Upload</Label>
            <div className="flex gap-2">
              <Input
                id="imageUrl"
                placeholder="Paste image URL here..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1"
              />
              <Button variant="outline" asChild>
                <label className="cursor-pointer">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={loading}
                  />
                </label>
              </Button>
            </div>
          </div>

          {imageUrl && (
            <div className="relative aspect-video rounded-lg overflow-hidden border-2 border-border">
              <img
                src={imageUrl}
                alt="Inspiration"
                className="object-cover w-full h-full"
                onError={() => toast.error('Failed to load image')}
              />
            </div>
          )}

          <Button
            onClick={handleAnalyze}
            disabled={loading || !imageUrl}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing with AI...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze & Create Itinerary
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results Dialog */}
      <Dialog open={showResults} onOpenChange={setShowResults}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Your AI-Generated Itinerary
            </DialogTitle>
            <DialogDescription>
              Based on your social media inspiration
            </DialogDescription>
          </DialogHeader>

          {result && (
            <div className="space-y-6">
              {/* Location Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <MapPin className="h-5 w-5 text-primary" />
                    {result.inspiration?.identified_location || 'Identified Location'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {result.inspiration?.ai_analysis && (
                    <div className="space-y-2">
                      {result.inspiration.ai_analysis.place_type && (
                        <Badge variant="secondary">{result.inspiration.ai_analysis.place_type}</Badge>
                      )}
                      {result.inspiration.ai_analysis.features && (
                        <p className="text-sm text-muted-foreground">
                          <strong>Features:</strong> {result.inspiration.ai_analysis.features}
                        </p>
                      )}
                      {result.inspiration.ai_analysis.best_time && (
                        <p className="text-sm text-muted-foreground">
                          <strong>Best Time to Visit:</strong> {result.inspiration.ai_analysis.best_time}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Itinerary */}
              {result.itinerary && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Calendar className="h-5 w-5 text-secondary" />
                      {result.itinerary.duration_days}-Day Itinerary
                    </CardTitle>
                    <CardDescription>
                      Estimated Total Cost: ${result.itinerary.total_estimated_cost || 0}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {result.itinerary.itinerary_data?.days?.map((day: any, index: number) => (
                      <div key={index} className="border-l-4 border-primary pl-4 py-2">
                        <h4 className="font-semibold mb-2">Day {day.day}</h4>
                        {day.activities && (
                          <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                            {Array.isArray(day.activities) ? (
                              day.activities.map((activity: string, i: number) => (
                                <li key={i}>{activity}</li>
                              ))
                            ) : (
                              <li>{day.activities}</li>
                            )}
                          </ul>
                        )}
                        {day.estimated_cost > 0 && (
                          <p className="text-sm font-medium mt-2 flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            Estimated: ${day.estimated_cost}
                          </p>
                        )}
                      </div>
                    ))}

                    {result.itinerary.itinerary_data?.tips && (
                      <div className="pt-4 border-t">
                        <h4 className="font-semibold mb-2">Travel Tips</h4>
                        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                          {Array.isArray(result.itinerary.itinerary_data.tips) ? (
                            result.itinerary.itinerary_data.tips.map((tip: string, i: number) => (
                              <li key={i}>{tip}</li>
                            ))
                          ) : (
                            <li>{result.itinerary.itinerary_data.tips}</li>
                          )}
                        </ul>
                      </div>
                    )}

                    {result.itinerary.itinerary_data?.raw && (
                      <div className="pt-4 border-t">
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {result.itinerary.itinerary_data.raw}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Button className="w-full" onClick={() => setShowResults(false)}>
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
