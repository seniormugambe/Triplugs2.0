import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Calendar, MapPin, Sparkles, TrendingUp, Users, Zap } from 'lucide-react';

export default function HomePage() {
  const features = [
    {
      icon: Sparkles,
      title: 'AI-Powered Planning',
      description: 'Let our AI create personalized itineraries based on your preferences and budget',
    },
    {
      icon: Calendar,
      title: 'Smart Event Discovery',
      description: 'Find events and experiences tailored to your interests with intelligent recommendations',
    },
    {
      icon: MapPin,
      title: 'Venue Matching',
      description: 'Discover perfect venues and accommodations with AI-optimized search',
    },
    {
      icon: TrendingUp,
      title: 'Dynamic Pricing',
      description: 'Get the best deals with AI-driven pricing optimization',
    },
    {
      icon: Users,
      title: 'Community Insights',
      description: 'Connect with travelers and get AI-curated recommendations from the community',
    },
    {
      icon: Zap,
      title: 'Instant Booking',
      description: 'Book events, venues, transport, and equipment seamlessly in one platform',
    },
  ];

  return (
    <MainLayout>
      {/* Hero Section with Enhanced Design */}
      <section className="relative py-24 md:py-40 overflow-hidden african-safari-bg">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-secondary/20" />
        
        {/* Animated background elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        
        <div className="container relative">
          <div className="max-w-5xl mx-auto text-center space-y-10 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-6 py-3 glass-card rounded-full mb-6 animate-bounce-subtle">
              <Sparkles className="h-5 w-5 text-primary animate-pulse" />
              <span className="text-sm font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                AI-Powered African Tourism Platform
              </span>
            </div>
            
            <h1 className="text-6xl md:text-8xl font-bold tracking-tight leading-tight">
              Your AI-Powered <br />
              <span className="gradient-text-animated">African Tourism</span> <br />
              Adventure Awaits
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Experience the magic of Africa with intelligent travel planning, real-time insights, 
              and personalized recommendations powered by cutting-edge AI technology
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
              <Button size="lg" className="text-lg px-10 py-7 btn-ripple shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105" asChild>
                <Link to="/trip-planner">
                  <Sparkles className="mr-2 h-6 w-6" />
                  Start Planning with AI
                </Link>
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg px-10 py-7 border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105" 
                asChild
              >
                <Link to="/events">Explore African Adventures</Link>
              </Button>
            </div>
            
            {/* Trust indicators */}
            <div className="flex flex-wrap items-center justify-center gap-8 pt-12 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="status-dot active" />
                <span>1000+ Active Travelers</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>AI-Powered Recommendations</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-secondary" />
                <span>500+ Local Guides</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section with Enhanced Cards */}
      <section className="section-spacing bg-muted/30 safari-pattern relative">
        <div className="container">
          <div className="text-center mb-20 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-5 py-2 glass-card rounded-full mb-6">
              <Zap className="h-4 w-4 text-secondary" />
              <span className="text-sm font-semibold text-secondary">Powered by AI</span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold mb-6 gradient-text">Intelligent Travel Features</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Experience Africa like never before with our AI-powered tourism ecosystem
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={feature.title} 
                className="border-2 card-hover-lift card-hover-glow group animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader className="space-y-6">
                  <div className="relative">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center group-hover:scale-110 transition-all duration-300 shadow-lg">
                      <feature.icon className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <div className="absolute -top-2 -right-2 h-6 w-6 bg-secondary rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse" />
                  </div>
                  <CardTitle className="text-2xl group-hover:text-primary transition-colors">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base leading-relaxed">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Experiences Section with Enhanced Cards */}
      <section className="section-spacing">
        <div className="container">
          <div className="text-center mb-16 animate-slide-up">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text">Discover African Experiences</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              From wildlife safaris to cultural festivals, explore everything Africa has to offer
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Link to="/events" className="group">
              <Card className="h-full card-hover-lift overflow-hidden border-2 hover:border-primary">
                <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                  <img
                    src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_68a640d0-49c5-4448-9a21-7a459208342b.jpg"
                    alt="Events & Experiences"
                    className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute bottom-4 left-4 right-4 z-10">
                    <h3 className="text-white font-bold text-xl mb-1">Events & Experiences</h3>
                    <p className="text-white/90 text-sm">Discover amazing adventures</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link to="/venues" className="group">
              <Card className="h-full card-hover-lift overflow-hidden border-2 hover:border-primary">
                <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                  <img
                    src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_5d82956c-30ab-4ced-a269-189253904dc5.jpg"
                    alt="Venues & Accommodation"
                    className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute bottom-4 left-4 right-4 z-10">
                    <h3 className="text-white font-bold text-xl mb-1">Venues & Stays</h3>
                    <p className="text-white/90 text-sm">Find perfect accommodations</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link to="/equipment" className="group">
              <Card className="h-full card-hover-lift overflow-hidden border-2 hover:border-primary">
                <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                  <img
                    src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_36ca23ad-c4e7-4754-b3a1-e82c5ec5cec6.jpg"
                    alt="Equipment Rental"
                    className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute bottom-4 left-4 right-4 z-10">
                    <h3 className="text-white font-bold text-xl mb-1">Equipment Rental</h3>
                    <p className="text-white/90 text-sm">Gear up for adventure</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link to="/marketplace" className="group">
              <Card className="h-full card-hover-lift overflow-hidden border-2 hover:border-primary">
                <div className="aspect-video relative overflow-hidden image-overlay-gradient">
                  <img
                    src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_2d81a864-b7c7-453f-9f07-3a47ef8ace80.jpg"
                    alt="Marketplace"
                    className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute bottom-4 left-4 right-4 z-10">
                    <h3 className="text-white font-bold text-xl mb-1">Local Marketplace</h3>
                    <p className="text-white/90 text-sm">Shop authentic African crafts</p>
                  </div>
                </div>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* Enhanced CTA Section */}
      <section className="section-spacing bg-gradient-to-br from-primary via-primary/90 to-secondary text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 safari-pattern opacity-10" />
        
        {/* Animated background elements */}
        <div className="absolute top-10 left-10 w-64 h-64 bg-white/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-white/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />
        
        <div className="container text-center relative animate-slide-up">
          <h2 className="text-5xl md:text-6xl font-bold mb-8">Ready to Explore Africa?</h2>
          <p className="text-xl md:text-2xl mb-12 opacity-95 max-w-3xl mx-auto leading-relaxed">
            Join thousands of travelers discovering the beauty of Africa with intelligent AI-powered planning
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Button 
              size="lg" 
              variant="secondary" 
              className="text-lg px-10 py-7 btn-ripple shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105" 
              asChild
            >
              <Link to="/register">
                <Users className="mr-2 h-5 w-5" />
                Get Started Free
              </Link>
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="text-lg px-10 py-7 border-2 border-primary-foreground hover:bg-primary-foreground hover:text-primary shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105" 
              asChild
            >
              <Link to="/trip-planner">
                <Sparkles className="mr-2 h-5 w-5" />
                Plan Your Trip
              </Link>
            </Button>
          </div>
          
          {/* Social proof */}
          <div className="mt-16 flex flex-wrap items-center justify-center gap-12 text-sm opacity-90">
            <div className="flex flex-col items-center">
              <div className="text-4xl font-bold mb-2">10K+</div>
              <div>Happy Travelers</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-4xl font-bold mb-2">500+</div>
              <div>Local Guides</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-4xl font-bold mb-2">50+</div>
              <div>Destinations</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-4xl font-bold mb-2">4.9★</div>
              <div>Average Rating</div>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
