import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Sparkles, X, Search } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface AttributeFilter {
  type: string;
  name: string;
  value: string;
  label: string;
}

interface AttributeSearchProps {
  onResults: (results: any[]) => void;
}

export function AttributeSearch({ onResults }: AttributeSearchProps) {
  const [selectedAttributes, setSelectedAttributes] = useState<AttributeFilter[]>([]);
  const [location, setLocation] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [loading, setLoading] = useState(false);

  const availableAttributes = {
    floor_level: [
      { name: 'floor_range', value: 'ground_to_5', label: 'Ground to 5th floor' },
      { name: 'floor_range', value: '6_to_10', label: '6th to 10th floor' },
      { name: 'floor_range', value: 'above_10', label: 'Above 10th floor' },
    ],
    view_type: [
      { name: 'view', value: 'ocean_view', label: 'Ocean View' },
      { name: 'view', value: 'mountain_view', label: 'Mountain View' },
      { name: 'view', value: 'city_view', label: 'City View' },
      { name: 'view', value: 'garden_view', label: 'Garden View' },
      { name: 'view', value: 'sunset_view', label: 'Sunset View' },
    ],
    amenity: [
      { name: 'workspace', value: 'desk_and_chair', label: 'Desk for Remote Work' },
      { name: 'balcony', value: 'private_balcony', label: 'Private Balcony' },
      { name: 'bathtub', value: 'soaking_tub', label: 'Soaking Bathtub' },
      { name: 'kitchen', value: 'full_kitchen', label: 'Full Kitchen' },
      { name: 'parking', value: 'free_parking', label: 'Free Parking' },
    ],
    room_feature: [
      { name: 'bed_type', value: 'king_bed', label: 'King Bed' },
      { name: 'bed_type', value: 'twin_beds', label: 'Twin Beds' },
      { name: 'bed_type', value: 'sofa_bed', label: 'Sofa Bed' },
      { name: 'room_size', value: 'spacious', label: 'Spacious Room' },
    ],
    technology: [
      { name: 'wifi', value: 'high_speed_wifi', label: 'High-Speed WiFi' },
      { name: 'tv', value: 'smart_tv', label: 'Smart TV' },
      { name: 'charging', value: 'usb_ports', label: 'USB Charging Ports' },
    ],
  };

  const toggleAttribute = (type: string, attr: { name: string; value: string; label: string }) => {
    const filter: AttributeFilter = { type, name: attr.name, value: attr.value, label: attr.label };
    const exists = selectedAttributes.some(
      a => a.type === type && a.name === attr.name && a.value === attr.value
    );

    if (exists) {
      setSelectedAttributes(selectedAttributes.filter(
        a => !(a.type === type && a.name === attr.name && a.value === attr.value)
      ));
    } else {
      setSelectedAttributes([...selectedAttributes, filter]);
    }
  };

  const isSelected = (type: string, attr: { name: string; value: string }) => {
    return selectedAttributes.some(
      a => a.type === type && a.name === attr.name && a.value === attr.value
    );
  };

  const handleSearch = async () => {
    if (selectedAttributes.length === 0) {
      toast.error('Please select at least one attribute');
      return;
    }

    setLoading(true);
    try {
      const attributesJson = selectedAttributes.map(a => ({
        type: a.type,
        name: a.name,
        value: a.value
      }));

      const { data, error } = await supabase.rpc('search_venues_by_attributes', {
        p_attributes: attributesJson,
        p_location: location || null,
        p_min_price: parseFloat(minPrice) || 0,
        p_max_price: parseFloat(maxPrice) || 10000
      } as any);

      if (error) throw error;

      const results: any[] = data || [];
      onResults(results);
      toast.success(`Found ${results.length} matching venues`);
    } catch (error: any) {
      console.error('Attribute search error:', error);
      toast.error('Failed to search venues');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Hyper-Personalized Search
        </CardTitle>
        <CardDescription>
          Find your perfect stay by specific features, not just room types
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Selected Attributes */}
        {selectedAttributes.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 bg-muted rounded-lg">
            {selectedAttributes.map((attr, index) => (
              <Badge key={index} variant="secondary" className="gap-1">
                {attr.label}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSelectedAttributes(selectedAttributes.filter((_, i) => i !== index))}
                />
              </Badge>
            ))}
          </div>
        )}

        {/* Floor Level */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Floor Level</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {availableAttributes.floor_level.map((attr) => (
              <div key={attr.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`floor-${attr.value}`}
                  checked={isSelected('floor_level', attr)}
                  onCheckedChange={() => toggleAttribute('floor_level', attr)}
                />
                <label
                  htmlFor={`floor-${attr.value}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {attr.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* View Type */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">View Type</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {availableAttributes.view_type.map((attr) => (
              <div key={attr.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`view-${attr.value}`}
                  checked={isSelected('view_type', attr)}
                  onCheckedChange={() => toggleAttribute('view_type', attr)}
                />
                <label
                  htmlFor={`view-${attr.value}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {attr.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Amenities */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Amenities</Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {availableAttributes.amenity.map((attr) => (
              <div key={attr.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`amenity-${attr.value}`}
                  checked={isSelected('amenity', attr)}
                  onCheckedChange={() => toggleAttribute('amenity', attr)}
                />
                <label
                  htmlFor={`amenity-${attr.value}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {attr.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Room Features */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Room Features</Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {availableAttributes.room_feature.map((attr) => (
              <div key={attr.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`room-${attr.value}`}
                  checked={isSelected('room_feature', attr)}
                  onCheckedChange={() => toggleAttribute('room_feature', attr)}
                />
                <label
                  htmlFor={`room-${attr.value}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {attr.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Technology */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Technology</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {availableAttributes.technology.map((attr) => (
              <div key={attr.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`tech-${attr.value}`}
                  checked={isSelected('technology', attr)}
                  onCheckedChange={() => toggleAttribute('technology', attr)}
                />
                <label
                  htmlFor={`tech-${attr.value}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {attr.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Location and Price Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
          <div>
            <Label htmlFor="location">Location (Optional)</Label>
            <Input
              id="location"
              placeholder="e.g., Nairobi"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="minPrice">Min Price ($)</Label>
            <Input
              id="minPrice"
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="maxPrice">Max Price ($)</Label>
            <Input
              id="maxPrice"
              type="number"
              placeholder="1000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
        </div>

        <Button onClick={handleSearch} disabled={loading} className="w-full" size="lg">
          {loading ? (
            <>Searching...</>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Find Perfect Venues
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
