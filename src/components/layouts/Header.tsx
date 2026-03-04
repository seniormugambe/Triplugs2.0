import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { ModeToggle } from '@/components/ModeToggle';
import { 
  Menu, User, LogOut, LayoutDashboard, 
  Sparkles, Calendar, Map, ShoppingBag, Users, Plane,
  MapPin, UserCircle, Truck, Package
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const primaryNavItems = [
    { name: 'Events', path: '/events', icon: Calendar },
    { name: 'Trips', path: '/trip-planner', icon: Plane },
    { name: 'Marketplace', path: '/marketplace', icon: ShoppingBag },
    { name: 'Community', path: '/community', icon: Users },
  ];

  const exploreMenuItems = [
    { name: 'Explore Map', path: '/explore-map', icon: Map },
    { name: 'Venues', path: '/venues', icon: MapPin },
    { name: 'Tour Guides', path: '/tour-guides', icon: UserCircle },
    { name: 'Transportation', path: '/transportation', icon: Truck },
    { name: 'Equipment', path: '/equipment', icon: Package },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-xl gradient-text">Triplugs</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {/* Explore Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2">
                <Map className="h-4 w-4" />
                Explore
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {exploreMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.path} asChild>
                    <Link to={item.path} className="flex items-center gap-2 cursor-pointer">
                      <Icon className="h-4 w-4" />
                      {item.name}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Primary Nav Items */}
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.path}
                variant={isActive(item.path) ? 'default' : 'ghost'}
                asChild
                className="gap-2"
              >
                <Link to={item.path}>
                  <Icon className="h-4 w-4" />
                  {item.name}
                </Link>
              </Button>
            );
          })}

          {/* AI Companion - Special CTA */}
          <Button
            asChild
            className="ml-2 gap-2 bg-gradient-to-r from-primary via-primary to-secondary hover:from-primary/90 hover:via-primary/90 hover:to-secondary/90 shadow-lg hover:shadow-xl transition-all duration-300 animate-pulse-glow relative overflow-hidden group"
          >
            <Link to="/travel-companion">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span className="font-semibold">AI Companion</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            </Link>
          </Button>
        </nav>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          <ModeToggle />
          
          {user && profile ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hover:bg-accent transition-all duration-200 hover:scale-110">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="shadow-lg">
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span>{String(profile.username || 'User')}</span>
                    <span className="text-xs text-muted-foreground">{String(profile.role || 'user')}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer hover:bg-accent transition-colors duration-200">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/travel-account-book')} className="cursor-pointer hover:bg-accent transition-colors duration-200">
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Account Book
                </DropdownMenuItem>
                {profile.role === 'admin' && (
                  <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer hover:bg-accent transition-colors duration-200">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Admin Panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground transition-colors duration-200">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Button variant="ghost" onClick={() => navigate('/login')} className="hover:bg-accent transition-all duration-200">
                Sign In
              </Button>
              <Button onClick={() => navigate('/register')} className="shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105">
                Get Started
              </Button>
            </div>
          )}

          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon" className="hover:bg-accent transition-all duration-200">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 shadow-2xl">
              <div className="flex flex-col gap-4 mt-8">
                {/* AI Companion - Mobile */}
                <Button
                  asChild
                  className="w-full gap-2 bg-gradient-to-r from-primary via-primary to-secondary hover:from-primary/90 hover:via-primary/90 hover:to-secondary/90 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Link to="/travel-companion">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                    AI Companion
                  </Link>
                </Button>

                <div className="border-t pt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 px-2">EXPLORE</p>
                  {exploreMenuItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <Button
                        key={item.path}
                        variant={active ? 'default' : 'ghost'}
                        asChild
                        className={`w-full justify-start gap-2 transition-all duration-200 ${
                          !active ? 'hover:bg-accent hover:translate-x-1' : ''
                        }`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Link to={item.path}>
                          <Icon className="h-4 w-4" />
                          {item.name}
                        </Link>
                      </Button>
                    );
                  })}
                </div>

                <div className="border-t pt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 px-2">MAIN</p>
                  {primaryNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <Button
                        key={item.path}
                        variant={active ? 'default' : 'ghost'}
                        asChild
                        className={`w-full justify-start gap-2 transition-all duration-200 ${
                          !active ? 'hover:bg-accent hover:translate-x-1' : ''
                        }`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Link to={item.path}>
                          <Icon className="h-4 w-4" />
                          {item.name}
                        </Link>
                      </Button>
                    );
                  })}
                </div>

                {user && profile && (
                  <div className="border-t pt-4">
                    <p className="text-xs font-semibold text-muted-foreground mb-2 px-2">ACCOUNT</p>
                    <Button
                      variant="ghost"
                      asChild
                      className="w-full justify-start gap-2 hover:bg-accent hover:translate-x-1 transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link to="/dashboard">
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      asChild
                      className="w-full justify-start gap-2 hover:bg-accent hover:translate-x-1 transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link to="/travel-account-book">
                        <ShoppingBag className="h-4 w-4" />
                        Account Book
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 hover:bg-destructive hover:text-destructive-foreground transition-all duration-200"
                      onClick={() => {
                        handleSignOut();
                        setMobileMenuOpen(false);
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </Button>
                  </div>
                )}

                {!user && (
                  <div className="border-t pt-4">
                    <Button variant="ghost" onClick={() => navigate('/login')} className="w-full justify-start hover:bg-accent transition-all duration-200">
                      Sign In
                    </Button>
                    <Button onClick={() => navigate('/register')} className="w-full justify-start shadow-md hover:shadow-lg transition-all duration-200">
                      Get Started
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
