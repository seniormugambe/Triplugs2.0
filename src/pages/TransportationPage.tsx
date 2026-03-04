import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Truck, Users, DollarSign, Search, Filter, 
  Bus, Car, Bike, Ship, MapPin
} from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { RatingDisplay } from '@/components/reviews/RatingDisplay';

export default function TransportationPage() {
  const [transportation, setTransportation] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [capacityFilter, setCapacityFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [ratings, setRatings] = useState<Record<string, any>>({});

  useEffect(() => {
    loadTransportation();
  }, []);

  const loadTransportation = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('transportation')
        .select('*')
        .order('name');

      if (error) throw error;
      setTransportation(data || []);

      // Load ratings for all transportation
      if (data && data.length > 0) {
        const ratingsData: Record<string, any> = {};
        await Promise.all(
          data.map(async (transport) => {
            const { data: ratingData } = await supabase.rpc('get_rating_stats', {
              p_item_id: transport.id,
              p_item_type: 'transportation',
            });
            if (ratingData) {
              ratingsData[transport.id] = ratingData;
            }
          })
        );
        setRatings(ratingsData);
      }
    } catch (error) {
      console.error('Failed to load transportation:', error);
      toast.error('Failed to load transportation options');
    } finally {
      setLoading(false);
    }
  };

  const filteredTransportation = transportation.filter((transport) => {
    // Search filter
    if (searchQuery && !transport.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !transport.type?.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Type filter
    if (typeFilter !== 'all' && transport.type !== typeFilter) {
      return false;
    }

    // Capacity filter
    if (capacityFilter !== 'all') {
      const capacity = transport.capacity || 0;
      if (capacityFilter === 'small' && capacity > 4) return false;
      if (capacityFilter === 'medium' && (capacity <= 4 || capacity > 15)) return false;
      if (capacityFilter === 'large' && capacity <= 15) return false;
    }

    // Price filter
    if (priceFilter !== 'all') {
      const price = transport.price_per_person || 0;
      if (priceFilter === 'budget' && price > 20) return false;
      if (priceFilter === 'mid' && (price <= 20 || price > 50)) return false;
      if (priceFilter === 'premium' && price <= 50) return false;
    }

    return true;
  });

  const getTransportIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'bus': return Bus;
      case 'car': return Car;
      case 'van': return Truck;
      case 'bike': return Bike;
      case 'boat': return Ship;
      default: return Truck;
    }
  };

  return (
    <MainLayout>
      <div className="container py-8 animate-slide-up">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Transportation Services</h1>
          <p className="text-muted-foreground text-lg">
            Reliable and comfortable transportation across Africa
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-8 border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search */}
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search transportation..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Type Filter */}
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Vehicle Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="bus">Bus</SelectItem>
                  <SelectItem value="van">Van</SelectItem>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="bike">Bike</SelectItem>
                  <SelectItem value="boat">Boat</SelectItem>
                </SelectContent>
              </Select>

              {/* Capacity Filter */}
              <Select value={capacityFilter} onValueChange={setCapacityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Capacity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sizes</SelectItem>
                  <SelectItem value="small">Small (1-4)</SelectItem>
                  <SelectItem value="medium">Medium (5-15)</SelectItem>
                  <SelectItem value="large">Large (15+)</SelectItem>
                </SelectContent>
              </Select>

              {/* Price Filter */}
              <Select value={priceFilter} onValueChange={setPriceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Price Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Prices</SelectItem>
                  <SelectItem value="budget">Budget ($0-20)</SelectItem>
                  <SelectItem value="mid">Mid-range ($20-50)</SelectItem>
                  <SelectItem value="premium">Premium ($50+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {filteredTransportation.length} option{filteredTransportation.length !== 1 ? 's' : ''} found
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Transportation List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-80 bg-muted" />
            ))}
          </div>
        ) : filteredTransportation.length === 0 ? (
          <Card className="p-12 text-center">
            <Truck className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No transportation found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your filters or search query
            </p>
            <Button onClick={() => {
              setSearchQuery('');
              setTypeFilter('all');
              setCapacityFilter('all');
              setPriceFilter('all');
            }}>
              Clear Filters
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTransportation.map((transport) => {
              const Icon = getTransportIcon(transport.type);
              return (
                <Card key={transport.id} className="card-hover-lift overflow-hidden border-2 hover:border-primary group">
                  {transport.image_url && (
                    <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                      <img
                        src={transport.image_url}
                        alt={transport.name}
                        className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                      />
                      {transport.type && (
                        <Badge className="absolute top-4 right-4 z-10" variant="secondary">
                          <Icon className="h-3 w-3 mr-1" />
                          {transport.type}
                        </Badge>
                      )}
                    </div>
                  )}
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                      {transport.name}
                    </h3>

                    {ratings[transport.id] && ratings[transport.id].total_reviews > 0 && (
                      <div className="mb-3">
                        <RatingDisplay
                          rating={ratings[transport.id].average_rating}
                          reviewCount={ratings[transport.id].total_reviews}
                          size="sm"
                        />
                      </div>
                    )}

                    {transport.description && (
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {transport.description}
                      </p>
                    )}

                    <div className="space-y-3">
                      {transport.capacity && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4 text-primary" />
                            <span className="font-medium">Capacity</span>
                          </div>
                          <span className="font-semibold">{transport.capacity} passengers</span>
                        </div>
                      )}

                      {transport.price_per_person && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm">
                            <DollarSign className="h-4 w-4 text-primary" />
                            <span className="font-medium">Price</span>
                          </div>
                          <span className="text-lg font-bold text-primary">
                            ${transport.price_per_person}/person
                          </span>
                        </div>
                      )}

                      {transport.route && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span className="line-clamp-1">{transport.route}</span>
                        </div>
                      )}
                    </div>

                    {transport.features && transport.features.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        {transport.features.slice(0, 3).map((feature: string, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {feature}
                          </Badge>
                        ))}
                        {transport.features.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{transport.features.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}

                    <Button className="w-full mt-4" variant="default">
                      Book Now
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
