import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Star } from 'lucide-react';

interface RatingBreakdownProps {
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  totalReviews: number;
}

export function RatingBreakdown({ distribution, totalReviews }: RatingBreakdownProps) {
  const ratings = [5, 4, 3, 2, 1];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Rating Breakdown</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {ratings.map((rating) => {
          const count = distribution[rating as keyof typeof distribution] || 0;
          const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;

          return (
            <div key={rating} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-12">
                <span className="text-sm font-medium">{rating}</span>
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              </div>
              <Progress value={percentage} className="flex-1 h-2" />
              <span className="text-sm text-muted-foreground w-12 text-right">
                {count}
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
