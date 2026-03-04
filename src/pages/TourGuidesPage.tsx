import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { getTourGuides } from '@/db/api';
import type { TourGuide } from '@/types';
import { Search, MapPin, Star, Languages, Award, Clock } from 'lucide-react';
import { ShareInvite } from '@/components/ShareInvite';

export default function TourGuidesPage() {
  const navigate = useNavigate();
  const [guides, setGuides] = useState<TourGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');

  const specialties = ['Cultural Tours', 'Adventure Tours', 'Historical Tours', 'Nature Tours', 'Food Tours', 'City Tours'];
  const languages = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Arabic', 'Portuguese'];

  useEffect(() => {
    loadGuides();
  }, [specialtyFilter, languageFilter]);

  const loadGuides = async () => {
    try {
      setLoading(true);
      const filters: { specialties?: string; languages?: string } = {};
      
      if (specialtyFilter && specialtyFilter !== 'all') {
        filters.specialties = specialtyFilter;
      }
      
      if (languageFilter && languageFilter !== 'all') {
        filters.languages = languageFilter;
      }
      
      const data = await getTourGuides(filters);
      setGuides(data);
    } catch (error) {
      console.error('Failed to load tour guides:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredGuides = guides.filter(guide =>
    guide.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guide.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guide.specialties.some((s: string) => s.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <MainLayout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Tour Guides</h1>
          <p className="text-lg text-muted-foreground">
            Connect with experienced local tour guides for unforgettable experiences
          </p>
        </div>

        <div className="mb-6 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by location, specialty, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="All Specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Specialties</SelectItem>
              {specialties.map((specialty) => (
                <SelectItem key={specialty} value={specialty}>
                  {specialty}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={languageFilter} onValueChange={setLanguageFilter}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="All Languages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Languages</SelectItem>
              {languages.map((language) => (
                <SelectItem key={language} value={language}>
                  {language}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-48 w-full bg-muted" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-6 w-3/4 mb-2 bg-muted" />
                  <Skeleton className="h-4 w-full bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredGuides.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-muted-foreground">No tour guides found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGuides.map((guide) => (
              <Card key={guide.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  {guide.image_url && (
                    <img
                      src={guide.image_url}
                      alt={`Tour guide`}
                      className="w-full h-48 object-cover rounded-md mb-4"
                    />
                  )}
                  <CardTitle className="flex items-center justify-between">
                    <span>Professional Guide</span>
                    <Badge variant={guide.availability_status === 'available' ? 'default' : 'secondary'}>
                      {guide.availability_status}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {guide.location || 'Location not specified'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-primary text-primary" />
                    <span className="font-semibold">{guide.rating.toFixed(1)}</span>
                    <span className="text-sm text-muted-foreground">
                      ({guide.total_reviews} reviews)
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{guide.experience_years} years experience</span>
                  </div>

                  {guide.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {guide.specialties.slice(0, 3).map((specialty: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {guide.languages.length > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <Languages className="h-4 w-4 text-muted-foreground" />
                      <span>{guide.languages.join(', ')}</span>
                    </div>
                  )}

                  {guide.certifications.length > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <Award className="h-4 w-4 text-muted-foreground" />
                      <span>{guide.certifications.length} certifications</span>
                    </div>
                  )}

                  <div className="pt-2 border-t">
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <p className="text-sm text-muted-foreground">From</p>
                        <p className="text-xl font-bold text-primary">
                          ${guide.hourly_rate}/hr
                        </p>
                      </div>
                      {guide.daily_rate && (
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Full Day</p>
                          <p className="text-lg font-semibold">
                            ${guide.daily_rate}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2">
                  <Button 
                    className="flex-1" 
                    onClick={() => navigate(`/tour-guides/${guide.id}`)}
                  >
                    View Profile
                  </Button>
                  <ShareInvite
                    title={`Tour Guide in ${guide.location}`}
                    description={guide.bio || `Professional tour guide with ${guide.experience_years} years experience`}
                    url={`/tour-guides/${guide.id}`}
                    type="guide"
                    imageUrl={guide.image_url}
                  />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
