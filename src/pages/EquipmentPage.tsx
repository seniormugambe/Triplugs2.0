import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ShoppingBag, Search, Filter, Star, 
  Package, Tent, Backpack, Compass, Camera, Utensils
} from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { RatingDisplay } from '@/components/reviews/RatingDisplay';

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'rental' | 'purchase'>('rental');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [ratings, setRatings] = useState<Record<string, any>>({});

  useEffect(() => {
    loadEquipment();
  }, [mode]);

  const loadEquipment = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('equipment')
        .select('*')
        .eq('mode', mode)
        .order('name');

      if (error) throw error;
      setEquipment(data || []);

      // Load ratings for all equipment
      if (data && data.length > 0) {
        const ratingsData: Record<string, any> = {};
        await Promise.all(
          data.map(async (item) => {
            const { data: ratingData } = await supabase.rpc('get_rating_stats', {
              p_item_id: item.id,
              p_item_type: 'equipment',
            });
            if (ratingData) {
              ratingsData[item.id] = ratingData;
            }
          })
        );
        setRatings(ratingsData);
      }
    } catch (error) {
      console.error('Failed to load equipment:', error);
      toast.error('Failed to load equipment');
    } finally {
      setLoading(false);
    }
  };

  const filteredEquipment = equipment.filter((item) => {
    // Search filter
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.category?.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Category filter
    if (categoryFilter !== 'all' && item.category !== categoryFilter) {
      return false;
    }

    // Price filter
    if (priceFilter !== 'all') {
      const price = mode === 'rental' ? (item.price_per_day || 0) : (item.price || 0);
      if (priceFilter === 'budget' && price > 50) return false;
      if (priceFilter === 'mid' && (price <= 50 || price > 150)) return false;
      if (priceFilter === 'premium' && price <= 150) return false;
    }

    return true;
  });

  const getCategoryIcon = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'tent': return Tent;
      case 'backpack': return Backpack;
      case 'navigation': return Compass;
      case 'camera': return Camera;
      case 'cooking': return Utensils;
      default: return Package;
    }
  };

  return (
    <MainLayout>
      <div className="container py-8 animate-slide-up">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Equipment & Gear</h1>
          <p className="text-muted-foreground text-lg">
            Quality camping and adventure equipment for your journey
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex justify-center mb-8">
          <Tabs value={mode} onValueChange={(value) => setMode(value as 'rental' | 'purchase')} className="w-full max-w-md">
            <TabsList className="grid w-full grid-cols-2 h-12">
              <TabsTrigger value="rental" className="text-base">
                <Package className="h-4 w-4 mr-2" />
                Rental
              </TabsTrigger>
              <TabsTrigger value="purchase" className="text-base">
                <ShoppingBag className="h-4 w-4 mr-2" />
                Purchase
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Filters */}
        <Card className="mb-8 border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              Filters
            </CardTitle>
            <CardDescription>
              {mode === 'rental' ? 'Find equipment to rent for your adventure' : 'Browse equipment available for purchase'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search equipment..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="tent">Tents</SelectItem>
                  <SelectItem value="backpack">Backpacks</SelectItem>
                  <SelectItem value="sleeping">Sleeping Gear</SelectItem>
                  <SelectItem value="cooking">Cooking Equipment</SelectItem>
                  <SelectItem value="navigation">Navigation</SelectItem>
                  <SelectItem value="camera">Cameras</SelectItem>
                  <SelectItem value="clothing">Clothing</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>

              {/* Price Filter */}
              <Select value={priceFilter} onValueChange={setPriceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Price Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Prices</SelectItem>
                  <SelectItem value="budget">Budget ($0-50)</SelectItem>
                  <SelectItem value="mid">Mid-range ($50-150)</SelectItem>
                  <SelectItem value="premium">Premium ($150+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {filteredEquipment.length} item{filteredEquipment.length !== 1 ? 's' : ''} found
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Equipment Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-96 bg-muted" />
            ))}
          </div>
        ) : filteredEquipment.length === 0 ? (
          <Card className="p-12 text-center">
            <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No equipment found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your filters or search query
            </p>
            <Button onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
              setPriceFilter('all');
            }}>
              Clear Filters
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredEquipment.map((item) => {
              const Icon = getCategoryIcon(item.category);
              const price = mode === 'rental' ? item.price_per_day : item.price;
              
              return (
                <Card key={item.id} className="card-hover-lift overflow-hidden border-2 hover:border-primary group">
                  {item.image_url && (
                    <div className="aspect-square relative overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                      />
                      {item.category && (
                        <Badge className="absolute top-3 right-3 z-10" variant="secondary">
                          <Icon className="h-3 w-3 mr-1" />
                          {item.category}
                        </Badge>
                      )}
                      {item.stock !== undefined && item.stock <= 5 && item.stock > 0 && (
                        <Badge className="absolute top-3 left-3 z-10" variant="destructive">
                          Only {item.stock} left
                        </Badge>
                      )}
                      {item.stock === 0 && (
                        <Badge className="absolute top-3 left-3 z-10" variant="destructive">
                          Out of Stock
                        </Badge>
                      )}
                    </div>
                  )}
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                        {item.description}
                      </p>
                    )}

                    {/* Rating */}
                    {ratings[item.id] && ratings[item.id].total_reviews > 0 && (
                      <div className="mb-3">
                        <RatingDisplay
                          rating={ratings[item.id].average_rating}
                          reviewCount={ratings[item.id].total_reviews}
                          size="sm"
                        />
                      </div>
                    )}

                    {/* Price */}
                    <div className="mb-3">
                      <div className="text-2xl font-bold text-primary">
                        ${price}
                        {mode === 'rental' && (
                          <span className="text-sm text-muted-foreground font-normal">/day</span>
                        )}
                      </div>
                    </div>

                    {/* Stock */}
                    {item.stock !== undefined && (
                      <p className="text-xs text-muted-foreground mb-3">
                        {item.stock > 0 ? `${item.stock} available` : 'Out of stock'}
                      </p>
                    )}

                    <Button 
                      className="w-full" 
                      variant="default"
                      disabled={item.stock === 0}
                    >
                      {mode === 'rental' ? 'Rent Now' : 'Add to Cart'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
