import React, { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Users, TrendingDown, TrendingUp } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { Skeleton } from '@/components/ui/skeleton';

interface CrowdIndicatorProps {
  locationType: 'event' | 'venue' | 'attraction';
  locationId: string;
  locationName: string;
  showDetails?: boolean;
  compact?: boolean;
}

export function CrowdIndicator({ 
  locationType, 
  locationId, 
  locationName,
  showDetails = false,
  compact = false 
}: CrowdIndicatorProps) {
  const [crowdData, setCrowdData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCrowdData();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`crowd-${locationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'crowd_data',
          filter: `location_id=eq.${locationId}`
        },
        (payload) => {
          console.log('Crowd data updated:', payload);
          if (payload.new) {
            setCrowdData(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [locationId]);

  const loadCrowdData = async () => {
    try {
      const { data, error } = await supabase
        .from('crowd_data')
        .select('*')
        .eq('location_type', locationType)
        .eq('location_id', locationId)
        .order('timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setCrowdData(data);
    } catch (error) {
      console.error('Failed to load crowd data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCrowdColor = (level: string) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'full': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCrowdIcon = (level: string) => {
    if (level === 'low' || level === 'moderate') {
      return <TrendingDown className="h-3 w-3" />;
    }
    return <TrendingUp className="h-3 w-3" />;
  };

  if (loading) {
    return <Skeleton className="h-6 w-20 bg-muted" />;
  }

  if (!crowdData) {
    return null;
  }

  const percentage = (crowdData.current_capacity / crowdData.max_capacity) * 100;

  if (compact) {
    return (
      <Badge className={`${getCrowdColor(crowdData.crowd_level)} flex items-center gap-1`}>
        <Users className="h-3 w-3" />
        {crowdData.crowd_level}
      </Badge>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Live Crowd Status</span>
        </div>
        <Badge className={`${getCrowdColor(crowdData.crowd_level)} flex items-center gap-1`}>
          {getCrowdIcon(crowdData.crowd_level)}
          {crowdData.crowd_level.toUpperCase()}
        </Badge>
      </div>
      
      {showDetails && (
        <>
          <Progress value={percentage} className="h-2" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{crowdData.current_capacity} people</span>
            <span>Capacity: {crowdData.max_capacity}</span>
          </div>
          {crowdData.crowd_level === 'high' || crowdData.crowd_level === 'full' ? (
            <p className="text-xs text-orange-600">
              ⚠️ Consider visiting at off-peak hours for a better experience
            </p>
          ) : (
            <p className="text-xs text-green-600">
              ✓ Great time to visit - not crowded!
            </p>
          )}
        </>
      )}
    </div>
  );
}
