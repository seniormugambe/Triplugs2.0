import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Bot, Sparkles, TrendingUp, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface AgenticBookingButtonProps {
  type: 'event' | 'venue' | 'tour_guide' | 'equipment' | 'transportation';
  prefilledData?: {
    category?: string;
    location?: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

export function AgenticBookingButton({ type, prefilledData }: AgenticBookingButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    budgetMin: '',
    budgetMax: '',
    dateFrom: prefilledData?.dateFrom || '',
    dateTo: prefilledData?.dateTo || '',
    preferences: {
      category: prefilledData?.category || '',
      location: prefilledData?.location || '',
      interests: [] as string[],
      groupSize: 1,
    }
  });

  const handleSearch = async () => {
    if (!user) {
      toast.error('Please sign in to use AI booking assistant');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('agentic-booking', {
        body: {
          userId: user.id,
          requestType: type,
          preferences: formData.preferences,
          budgetMin: parseFloat(formData.budgetMin) || 0,
          budgetMax: parseFloat(formData.budgetMax) || 10000,
          dateFrom: formData.dateFrom || null,
          dateTo: formData.dateTo || null,
        }
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        throw new Error(errorMsg || error.message);
      }

      setRecommendations(data.recommendations || []);
      toast.success(data.message || 'Found personalized recommendations!');
    } catch (error: any) {
      console.error('AI booking error:', error);
      toast.error(error.message || 'Failed to get recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getTypeLabel = () => {
    const labels = {
      event: 'Events',
      venue: 'Venues',
      tour_guide: 'Tour Guides',
      equipment: 'Equipment',
      transportation: 'Transportation'
    };
    return labels[type];
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Bot className="h-4 w-4" />
          AI Assistant
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Booking Assistant - {getTypeLabel()}
          </DialogTitle>
          <DialogDescription>
            Let our AI find the perfect {getTypeLabel().toLowerCase()} for you based on your preferences
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="budgetMin">Min Budget ($)</Label>
              <Input
                id="budgetMin"
                type="number"
                placeholder="0"
                value={formData.budgetMin}
                onChange={(e) => setFormData({ ...formData, budgetMin: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="budgetMax">Max Budget ($)</Label>
              <Input
                id="budgetMax"
                type="number"
                placeholder="1000"
                value={formData.budgetMax}
                onChange={(e) => setFormData({ ...formData, budgetMax: e.target.value })}
              />
            </div>
          </div>

          {(type === 'event' || type === 'venue') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dateFrom">From Date</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={formData.dateFrom}
                  onChange={(e) => setFormData({ ...formData, dateFrom: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="dateTo">To Date</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={formData.dateTo}
                  onChange={(e) => setFormData({ ...formData, dateTo: e.target.value })}
                />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="groupSize">Group Size</Label>
            <Input
              id="groupSize"
              type="number"
              min="1"
              placeholder="1"
              value={formData.preferences.groupSize}
              onChange={(e) => setFormData({
                ...formData,
                preferences: { ...formData.preferences, groupSize: parseInt(e.target.value) || 1 }
              })}
            />
          </div>

          <Button onClick={handleSearch} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                AI is searching...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Find Best Matches
              </>
            )}
          </Button>

          {recommendations.length > 0 && (
            <div className="space-y-3 mt-6">
              <h3 className="font-semibold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                AI Recommendations (Top {recommendations.length})
              </h3>
              {recommendations.map((item, index) => (
                <Card key={index} className="border-2 border-primary/20">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold">
                          {item.title || item.name || `Option ${index + 1}`}
                        </h4>
                        <p className="text-sm text-muted-foreground">{item.matchReason}</p>
                      </div>
                      <Badge variant="secondary">
                        Score: {item.score}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <span className="text-sm text-muted-foreground line-through">
                          ${item.price || item.hourly_rate || item.price_per_night}
                        </span>
                        <span className="text-lg font-bold text-primary ml-2">
                          ${item.dynamicPrice?.toFixed(2)}
                        </span>
                        <span className="text-xs text-green-600 ml-1">
                          (Your Price)
                        </span>
                      </div>
                      <Button size="sm" onClick={() => {
                        window.location.href = `/${type === 'tour_guide' ? 'tour-guides' : type + 's'}/${item.id}`;
                      }}>
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
