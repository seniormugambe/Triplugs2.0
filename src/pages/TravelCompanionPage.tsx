import React, { useState } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Camera, Mic, Bell, Sparkles } from 'lucide-react';
import { SmartLens } from '@/components/SmartLens';
import { VoiceAssistant } from '@/components/VoiceAssistant';

export default function TravelCompanionPage() {
  return (
    <MainLayout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
            <Sparkles className="h-10 w-10 text-primary" />
            AI Travel Companion
          </h1>
          <p className="text-xl text-muted-foreground">
            Your real-time multi-modal travel guide powered by advanced AI
          </p>
        </div>

        <Tabs defaultValue="smart-lens" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="smart-lens" className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              <span className="hidden sm:inline">Smart Lens</span>
            </TabsTrigger>
            <TabsTrigger value="voice" className="flex items-center gap-2">
              <Mic className="h-4 w-4" />
              <span className="hidden sm:inline">Voice Assistant</span>
            </TabsTrigger>
            <TabsTrigger value="disruptions" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Travel Alerts</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="smart-lens">
            <SmartLens />
          </TabsContent>

          <TabsContent value="voice">
            <VoiceAssistant />
          </TabsContent>

          <TabsContent value="disruptions">
            <Card className="border-2 border-orange-500/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-orange-500" />
                  Real-Time Travel Disruption Monitoring
                </CardTitle>
                <CardDescription>
                  AI monitors your bookings and proactively handles disruptions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="font-semibold text-green-900 dark:text-green-100">
                        All Systems Operational
                      </span>
                    </div>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      No disruptions detected. Your travel plans are on track!
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold">What We Monitor:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        {
                          title: 'Flight Delays & Cancellations',
                          description: 'Automatic rebooking suggestions and notifications'
                        },
                        {
                          title: 'Weather Disruptions',
                          description: 'Alternative activity recommendations'
                        },
                        {
                          title: 'Venue Closures',
                          description: 'Similar venue suggestions nearby'
                        },
                        {
                          title: 'Transportation Issues',
                          description: 'Alternative route planning'
                        }
                      ].map((item, i) => (
                        <div key={i} className="p-3 border rounded-lg">
                          <h5 className="font-medium text-sm mb-1">{item.title}</h5>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-semibold mb-2">How It Works:</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                      <li>AI continuously monitors your bookings and travel plans</li>
                      <li>Detects disruptions in real-time from multiple sources</li>
                      <li>Automatically generates alternative solutions</li>
                      <li>Sends instant notifications with actionable options</li>
                      <li>Can auto-rebook with your approval</li>
                    </ol>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Camera className="h-5 w-5 text-primary" />
                Visual Discovery
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Point your camera at landmarks for instant historical context, scan menus for translations, 
                and check food items for allergens - all powered by advanced AI vision.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mic className="h-5 w-5 text-secondary" />
                Voice-First Interface
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Natural, hands-free assistance while exploring. Ask questions naturally and get 
                spoken responses - perfect for walking tours and on-the-go guidance.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="h-5 w-5 text-orange-500" />
                Proactive Monitoring
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                AI monitors your travel plans 24/7, automatically handling disruptions like flight 
                delays with rebooking suggestions and hotel notifications.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
