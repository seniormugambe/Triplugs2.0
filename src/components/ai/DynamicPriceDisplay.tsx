import React, { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Award } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { Skeleton } from '@/components/ui/skeleton';

interface DynamicPriceDisplayProps {
  basePrice: number;
  itemType: 'event' | 'venue' | 'tour_guide' | 'equipment' | 'product' | 'transportation';
  itemId: string;
  groupSize?: number;
  showSavings?: boolean;
}

export function DynamicPriceDisplay({ 
  basePrice, 
  itemType, 
  itemId,
  groupSize = 1,
  showSavings = true 
}: DynamicPriceDisplayProps) {
  const { user } = useAuth();
  const [dynamicPrice, setDynamicPrice] = useState<number | null>(null);
  const [userTier, setUserTier] = useState('standard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDynamicPrice();
    } else {
      setDynamicPrice(basePrice);
      setLoading(false);
    }
  }, [user, basePrice, itemId, groupSize]);

  const loadDynamicPrice = async () => {
    if (!user) return;

    try {
      // Get user preferences for loyalty tier
      const { data: prefs } = await supabase
        .from('user_preferences')
        .select('loyalty_tier')
        .eq('user_id', user.id)
        .maybeSingle();

      const tier = (prefs as any)?.loyalty_tier || 'standard';
      setUserTier(tier);

      // Calculate dynamic price
      const { data, error } = await supabase.rpc('calculate_dynamic_price', {
        p_item_type: itemType,
        p_item_id: itemId,
        p_user_id: user.id,
        p_group_size: groupSize
      } as any);

      if (error) {
        console.error('Failed to calculate dynamic price:', error);
        setDynamicPrice(basePrice);
      } else {
        setDynamicPrice(data || basePrice);
      }
    } catch (error) {
      console.error('Error loading dynamic price:', error);
      setDynamicPrice(basePrice);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: string) => {
    const colors = {
      standard: 'bg-gray-100 text-gray-800',
      silver: 'bg-gray-300 text-gray-900',
      gold: 'bg-yellow-100 text-yellow-900',
      platinum: 'bg-purple-100 text-purple-900'
    };
    return colors[tier as keyof typeof colors] || colors.standard;
  };

  const getDiscount = () => {
    if (!dynamicPrice || dynamicPrice >= basePrice) return 0;
    return Math.round(((basePrice - dynamicPrice) / basePrice) * 100);
  };

  if (loading) {
    return <Skeleton className="h-8 w-24 bg-muted" />;
  }

  const discount = getDiscount();
  const hasSavings = discount > 0;

  return (
    <div className="space-y-1">
      <div className="flex items-baseline gap-2">
        {hasSavings && showSavings && (
          <span className="text-sm text-muted-foreground line-through">
            ${basePrice.toFixed(2)}
          </span>
        )}
        <span className="text-2xl font-bold text-primary">
          ${(dynamicPrice || basePrice).toFixed(2)}
        </span>
      </div>
      
      {user && hasSavings && showSavings && (
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={`${getTierColor(userTier)} flex items-center gap-1`}>
            <Award className="h-3 w-3" />
            {userTier.toUpperCase()}
          </Badge>
          <Badge variant="secondary" className="bg-green-100 text-green-800 flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Save {discount}%
          </Badge>
        </div>
      )}
      
      {!user && showSavings && (
        <p className="text-xs text-muted-foreground">
          Sign in for personalized pricing
        </p>
      )}
    </div>
  );
}
