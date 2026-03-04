import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Camera, Upload, Loader2, Sparkles, MapPin, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export function SmartLens() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [scanType, setScanType] = useState<'landmark' | 'menu' | 'allergen' | 'general'>('landmark');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (error) {
      console.error('Camera error:', error);
      toast.error('Failed to access camera');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageData);
        stopCamera();
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setCapturedImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!user || !capturedImage) {
      toast.error('Please sign in and capture an image');
      return;
    }

    setLoading(true);
    try {
      // Get user location if available
      let latitude = null;
      let longitude = null;
      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        }).catch(() => null);
        
        if (position) {
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        }
      }

      const { data, error } = await supabase.functions.invoke('smart-lens', {
        body: {
          imageData: capturedImage,
          scanType,
          userId: user.id,
          latitude,
          longitude
        }
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        throw new Error(errorMsg || error.message);
      }

      setAnalysis(data.analysis);
      toast.success('Image analyzed successfully!');
      loadRecentScans();
    } catch (error: any) {
      console.error('Smart lens error:', error);
      toast.error(error.message || 'Failed to analyze image');
    } finally {
      setLoading(false);
    }
  };

  const loadRecentScans = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('smart_lens_scans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentScans(data || []);
    } catch (error) {
      console.error('Failed to load scans:', error);
    }
  };

  React.useEffect(() => {
    loadRecentScans();
    return () => stopCamera();
  }, [user]);

  const getScanTypeIcon = (type: string) => {
    switch (type) {
      case 'landmark': return <MapPin className="h-4 w-4" />;
      case 'allergen': return <AlertTriangle className="h-4 w-4" />;
      default: return <Sparkles className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            Smart Lens - Visual Discovery
          </CardTitle>
          <CardDescription>
            Point your camera at landmarks, menus, or food items for instant AI-powered insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Scan Type Selection */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={scanType === 'landmark' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScanType('landmark')}
            >
              <MapPin className="h-4 w-4 mr-2" />
              Landmark
            </Button>
            <Button
              variant={scanType === 'menu' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScanType('menu')}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Menu
            </Button>
            <Button
              variant={scanType === 'allergen' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScanType('allergen')}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Allergen Check
            </Button>
          </div>

          {/* Camera/Upload Interface */}
          {!capturedImage ? (
            <div className="space-y-4">
              {cameraActive ? (
                <div className="relative">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full rounded-lg"
                  />
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                    <Button onClick={capturePhoto} size="lg">
                      <Camera className="h-5 w-5 mr-2" />
                      Capture
                    </Button>
                    <Button onClick={stopCamera} variant="outline" size="lg">
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <Button onClick={startCamera} size="lg" className="w-full">
                    <Camera className="h-5 w-5 mr-2" />
                    Open Camera
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-5 w-5 mr-2" />
                    Upload Image
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="w-full rounded-lg"
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => {
                    setCapturedImage(null);
                    setAnalysis(null);
                  }}
                >
                  Retake
                </Button>
              </div>

              {!analysis && (
                <Button
                  onClick={analyzeImage}
                  disabled={loading}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Analyze with AI
                    </>
                  )}
                </Button>
              )}

              {analysis && (
                <Card className="bg-muted/50">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-sm">{analysis}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Scans */}
      {recentScans.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Scans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentScans.map((scan) => (
                <div key={scan.id} className="flex items-start gap-3 p-3 border rounded-lg">
                  <img
                    src={scan.image_url}
                    alt="Scan"
                    className="w-20 h-20 object-cover rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="flex items-center gap-1">
                        {getScanTypeIcon(scan.scan_type)}
                        {scan.scan_type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(scan.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {scan.analysis_result?.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
