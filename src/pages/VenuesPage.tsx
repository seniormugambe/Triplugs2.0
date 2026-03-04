import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  MapPin, Users, DollarSign, Search, Filter, 
  Grid3x3, List, Building2, Home, Warehouse, TreePine 
} from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { RatingDisplay } from '@/components/reviews/RatingDisplay';

export default function VenuesPage() {
  const [venues, setVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [capacityFilter, setCapacityFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [ratings, setRatings] = useState<Record<string, any>>({});

  useEffect(() => {
    loadVenues();
  }, []);

  const loadVenues = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .order('name');

      if (error) throw error;
      setVenues(data || []);

      // Load ratings for all venues
      if (data && data.length > 0) {
        const ratingsData: Record<string, any> = {};
        await Promise.all(
          data.map(async (venue) => {
            const { data: ratingData } = await supabase.rpc('get_rating_stats', {
              p_item_id: venue.id,
              p_item_type: 'venue',
            });
            if (ratingData) {
              ratingsData[venue.id] = ratingData;
            }
          })
        );
        setRatings(ratingsData);
      }
    } catch (error) {
      console.error('Failed to load venues:', error);
      toast.error('Failed to load venues');
    } finally {
      setLoading(false);
    }
  };

  const filteredVenues = venues.filter((venue) => {
    // Search filter
    if (searchQuery && !venue.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !venue.location?.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Type filter
    if (typeFilter !== 'all' && venue.type !== typeFilter) {
      return false;
    }

    // Capacity filter
    if (capacityFilter !== 'all') {
      const capacity = venue.capacity || 0;
      if (capacityFilter === 'small' && capacity > 50) return false;
      if (capacityFilter === 'medium' && (capacity <= 50 || capacity > 200)) return false;
      if (capacityFilter === 'large' && capacity <= 200) return false;
    }

    // Price filter
    if (priceFilter !== 'all') {
      const price = venue.price_per_day || 0;
      if (priceFilter === 'budget' && price > 500) return false;
      if (priceFilter === 'mid' && (price <= 500 || price > 1500)) return false;
      if (priceFilter === 'premium' && price <= 1500) return false;
    }

    return true;
  });

  const getVenueIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'indoor': return Building2;
      case 'outdoor': return TreePine;
      case 'hall': return Warehouse;
      case 'resort': return Home;
      default: return MapPin;
    }
  };

  return (
    <MainLayout>
      <div className="container py-8 animate-slide-up">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Discover Venues</h1>
          <p className="text-muted-foreground text-lg">
            Find the perfect venue for your event across Africa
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search */}
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search venues or locations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Type Filter */}
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Venue Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="indoor">Indoor</SelectItem>
                  <SelectItem value="outdoor">Outdoor</SelectItem>
                  <SelectItem value="hall">Hall</SelectItem>
                  <SelectItem value="resort">Resort</SelectItem>
                </SelectContent>
              </Select>

              {/* Capacity Filter */}
              <Select value={capacityFilter} onValueChange={setCapacityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Capacity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sizes</SelectItem>
                  <SelectItem value="small">Small (1-50)</SelectItem>
                  <SelectItem value="medium">Medium (51-200)</SelectItem>
                  <SelectItem value="large">Large (200+)</SelectItem>
                </SelectContent>
              </Select>

              {/* Price Filter */}
              <Select value={priceFilter} onValueChange={setPriceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Price Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Prices</SelectItem>
                  <SelectItem value="budget">Budget ($0-500)</SelectItem>
                  <SelectItem value="mid">Mid-range ($500-1500)</SelectItem>
                  <SelectItem value="premium">Premium ($1500+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {filteredVenues.length} venue{filteredVenues.length !== 1 ? 's' : ''} found
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid3x3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Venues Grid/List */}
        {loading ? (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-4'}>
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-80 bg-muted" />
            ))}
          </div>
        ) : filteredVenues.length === 0 ? (
          <Card className="p-12 text-center">
            <MapPin className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No venues found</h3>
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
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVenues.map((venue) => {
              const Icon = getVenueIcon(venue.type);
              return (
                <Link key={venue.id} to={`/venues/${venue.id}`}>
                  <Card className="h-full card-hover-lift overflow-hidden border-2 hover:border-primary group">
                    {venue.image_url && (
                      <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                        <img
                          src={venue.image_url}
                          alt={venue.name}
                          className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                        />
                        {venue.type && (
                          <Badge className="absolute top-4 right-4 z-10" variant="secondary">
                            <Icon className="h-3 w-3 mr-1" />
                            {venue.type}
                          </Badge>
                        )}
                      </div>
                    )}
                    <CardContent className="p-6">
                      <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                        {venue.name}
                      </h3>
                      
                      {ratings[venue.id] && ratings[venue.id].total_reviews > 0 && (
                        <div className="mb-2">
                          <RatingDisplay
                            rating={ratings[venue.id].average_rating}
                            reviewCount={ratings[venue.id].total_reviews}
                            size="sm"
                          />
                        </div>
                      )}
                      
                      {venue.location && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                          <MapPin className="h-4 w-4" />
                          <span>{venue.location}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between mb-4">
                        {venue.capacity && (
                          <div className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4 text-primary" />
                            <span className="font-medium">{venue.capacity} guests</span>
                          </div>
                        )}
                        {venue.price_per_day && (
                          <div className="flex items-center gap-1 text-lg font-bold text-primary">
                            <DollarSign className="h-5 w-5" />
                            <span>{venue.price_per_day}</span>
                            <span className="text-xs text-muted-foreground font-normal">/day</span>
                          </div>
                        )}
                      </div>

                      {venue.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {venue.description}
                        </p>
                      )}

                      {venue.amenities && venue.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-4">
                          {venue.amenities.slice(0, 3).map((amenity: string, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {amenity}
                            </Badge>
                          ))}
                          {venue.amenities.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{venue.amenities.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVenues.map((venue) => {
              const Icon = getVenueIcon(venue.type);
              return (
                <Link key={venue.id} to={`/venues/${venue.id}`}>
                  <Card className="card-hover-lift border-2 hover:border-primary group">
                    <CardContent className="p-6">
                      <div className="flex gap-6">
                        {venue.image_url && (
                          <div className="w-48 h-32 flex-shrink-0 rounded-lg overflow-hidden">
                            <img
                              src={venue.image_url}
                              alt={venue.name}
                              className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="text-2xl font-bold mb-1 group-hover:text-primary transition-colors">
                                {venue.name}
                              </h3>
                              {venue.location && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <MapPin className="h-4 w-4" />
                                  <span>{venue.location}</span>
                                </div>
                              )}
                            </div>
                            {venue.type && (
                              <Badge variant="secondary">
                                <Icon className="h-3 w-3 mr-1" />
                                {venue.type}
                              </Badge>
                            )}
                          </div>

                          {venue.description && (
                            <p className="text-muted-foreground mb-4 line-clamp-2">
                              {venue.description}
                            </p>
                          )}

                          <div className="flex items-center gap-6">
                            {venue.capacity && (
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-primary" />
                                <span className="font-medium">{venue.capacity} guests</span>
                              </div>
                            )}
                            {venue.price_per_day && (
                              <div className="flex items-center gap-1 text-xl font-bold text-primary">
                                <DollarSign className="h-5 w-5" />
                                <span>{venue.price_per_day}</span>
                                <span className="text-sm text-muted-foreground font-normal">/day</span>
                              </div>
                            )}
                          </div>

                          {venue.amenities && venue.amenities.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-4">
                              {venue.amenities.map((amenity: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {amenity}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
