import React, { useState, useEffect } from 'react';
import { Compass, Loader2, Sparkles, RotateCcw, ChevronLeft, ImagePlus, Navigation, MapPin } from 'lucide-react';
import MapSelector from './components/MapSelector';
import ImageUploader from './components/ImageUploader';
import LocationSearch from './components/LocationSearch';
import BottomGallery from './components/BottomGallery';
import { TripRoute, PlaceResult, AppStatus, GeneratedMemory, GenerationProgress, Landmark } from './types';
import { findLandmarks, generateTravelPhoto } from './services/geminiService';

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './components/ui/card';
import { Button } from './components/ui/button';
import { Progress } from './components/ui/progress';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';
import { cn } from './lib/utils';

const App: React.FC = () => {
  const [route, setRoute] = useState<TripRoute>({ source: null, destination: null });
  const [userImage, setUserImage] = useState<string | null>(null);
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  const [memories, setMemories] = useState<GeneratedMemory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [focusedMemoryId, setFocusedMemoryId] = useState<string | null>(null);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);

  // Google Maps Loader
  useEffect(() => {
    if (window.google?.maps) {
        setIsGoogleMapsLoaded(true);
        return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsGoogleMapsLoaded(true);
    script.onerror = () => setError("Failed to load Google Maps. Check your API Key.");
    document.body.appendChild(script);
  }, []);

  const resetAll = () => {
    setRoute({ source: null, destination: null });
    setStatus(AppStatus.IDLE);
    setMemories([]);
    setError(null);
    setProgress(null);
    setFocusedMemoryId(null);
  };

  const handleSourceSelect = (place: PlaceResult | null) => {
    setRoute(prev => ({ ...prev, source: place }));
  };

  const handleDestSelect = (place: PlaceResult | null) => {
    setRoute(prev => ({ ...prev, destination: place }));
  };

  const resolveLandmarkLocation = async (landmark: Landmark): Promise<Landmark> => {
    return new Promise((resolve, reject) => {
        if (!window.google?.maps?.places) {
            reject("Google Places not loaded");
            return;
        }
        const service = new google.maps.places.PlacesService(document.createElement('div'));
        service.textSearch(
            { query: `${landmark.name} in ${landmark.location}` },
            (results, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
                    const place = results[0];
                    if (place.geometry?.location) {
                        resolve({
                            ...landmark,
                            coordinates: {
                                lat: place.geometry.location.lat(),
                                lng: place.geometry.location.lng()
                            },
                            placeId: place.place_id,
                            name: place.name || landmark.name 
                        });
                        return;
                    }
                }
                console.warn(`Could not find location for ${landmark.name}`);
                reject(`Location not found for ${landmark.name}`);
            }
        );
    });
  };

  const startJourney = async () => {
    if (!route.source || !route.destination || !userImage) return;

    try {
      setStatus(AppStatus.PLANNING);
      setError(null);
      setMemories([]);
      
      setProgress({ 
        currentStep: 1, 
        totalSteps: 5, 
        message: "AI analyzing route for top landmarks..." 
      });

      const potentialLandmarks = await findLandmarks(route.source, route.destination);
      
      if (potentialLandmarks.length === 0) {
        throw new Error("No landmarks found for this route.");
      }

      setStatus(AppStatus.RESOLVING);
      setProgress({
        currentStep: 2,
        totalSteps: 5,
        message: "Verifying locations on Google Maps..."
      });

      const validatedLandmarks: Landmark[] = [];
      for (const lm of potentialLandmarks) {
        try {
            const resolved = await resolveLandmarkLocation(lm);
            validatedLandmarks.push(resolved);
        } catch (e) {
            console.warn("Skipping invalid landmark", e);
        }
      }

      if (validatedLandmarks.length === 0) {
        throw new Error("Could not locate any of the suggested landmarks.");
      }

      setStatus(AppStatus.GENERATING);
      const generatedMemories: GeneratedMemory[] = [];

      for (let i = 0; i < validatedLandmarks.length; i++) {
        const landmark = validatedLandmarks[i];
        
        setProgress({
          currentStep: i + 3,
          totalSteps: validatedLandmarks.length + 3,
          message: `Generating photo at ${landmark.name}...`
        });

        await new Promise(r => setTimeout(r, 500)); 

        try {
          const imageUrl = await generateTravelPhoto(userImage, landmark);
          generatedMemories.push({
            id: window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now().toString() + i,
            landmark: landmark,
            imageUrl,
            timestamp: Date.now()
          });
          setMemories([...generatedMemories]);
        } catch (e) {
          console.error(`Skipping ${landmark.name}`, e);
        }
      }

      setStatus(AppStatus.COMPLETE);
      setProgress(null);
      setIsSidebarOpen(false); 

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Journey failed.");
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-background font-sans">
      
      {/* Background Map */}
      <div className="absolute inset-0 z-0">
        <MapSelector 
          route={route} 
          memories={memories}
          isLoaded={isGoogleMapsLoaded}
          className="w-full h-full"
          focusedMemoryId={focusedMemoryId}
        />
      </div>

      {/* Floating Sidebar */}
      <div 
        className={cn(
            "absolute top-4 left-4 z-[500] transition-all duration-300 ease-in-out flex flex-col",
            isSidebarOpen ? "w-[380px] max-h-[calc(100vh-2rem)]" : "w-auto h-auto"
        )}
      >
        {!isSidebarOpen ? (
          <Button 
            size="icon" 
            className="rounded-full h-12 w-12 shadow-lg" 
            onClick={() => setIsSidebarOpen(true)}
          >
            <Compass className="w-6 h-6" />
          </Button>
        ) : (
            <Card className="flex flex-col shadow-xl border-border/50 h-full overflow-hidden backdrop-blur-sm bg-background/95">
                <CardHeader className="flex flex-row items-center justify-between pb-4 border-b space-y-0 sticky top-0 bg-background/95 z-10 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Compass className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-xl">NanoTraveler</CardTitle>
                            <CardDescription className="text-xs">AI Journey Visualizer</CardDescription>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setIsSidebarOpen(false)}>
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                </CardHeader>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Status Section */}
                    {status !== AppStatus.IDLE && status !== AppStatus.COMPLETE && status !== AppStatus.ERROR && (
                        <Card className="bg-muted/50 border-primary/20">
                            <CardContent className="p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline" className="bg-background border-primary/30 text-primary">
                                        {status === AppStatus.PLANNING ? 'Phase 1: Planning' : 
                                         status === AppStatus.RESOLVING ? 'Phase 2: Mapping' :
                                         'Phase 3: Visualizing'}
                                    </Badge>
                                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                                </div>
                                {progress && (
                                    <div className="space-y-2">
                                        <p className="text-xs font-medium text-muted-foreground">{progress.message}</p>
                                        <Progress value={(progress.currentStep / progress.totalSteps) * 100} className="h-2" />
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Inputs */}
                    <div className="space-y-6">
                        <ImageUploader image={userImage} onImageChange={setUserImage} />
                        
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-medium">Route Details</h3>
                                {route.source && route.destination && (
                                    <Badge variant="secondary" className="text-[10px]">Ready</Badge>
                                )}
                            </div>
                            
                            <div className="relative space-y-4">
                                <LocationSearch 
                                    label="Start Point"
                                    placeholder="Search starting city..."
                                    value={route.source}
                                    onSelect={handleSourceSelect}
                                    isLoaded={isGoogleMapsLoaded}
                                    icon={<Navigation className="w-3.5 h-3.5 text-emerald-500" />}
                                />

                                <div className="absolute left-[0.95rem] top-[3.5rem] bottom-[3.5rem] w-0.5 border-l border-dashed border-muted-foreground/30 -z-10" />

                                <LocationSearch 
                                    label="Destination"
                                    placeholder="Search destination city..."
                                    value={route.destination}
                                    onSelect={handleDestSelect}
                                    isLoaded={isGoogleMapsLoaded}
                                    icon={<MapPin className="w-3.5 h-3.5 text-rose-500" />}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Error Display */}
                    {error && (
                        <Card className="border-destructive/50 bg-destructive/5">
                            <CardContent className="p-3 flex items-start gap-3">
                                <div className="bg-destructive/10 p-1.5 rounded-full mt-0.5">
                                    <span className="text-destructive text-sm font-bold">!</span>
                                </div>
                                <p className="text-sm text-destructive font-medium leading-relaxed">{error}</p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <CardFooter className="p-4 border-t bg-muted/20">
                    {status === AppStatus.IDLE || status === AppStatus.COMPLETE || status === AppStatus.ERROR ? (
                        <div className="flex w-full gap-3">
                             {status !== AppStatus.IDLE && (
                                <Button 
                                    variant="outline" 
                                    size="icon"
                                    onClick={resetAll}
                                    className="shrink-0"
                                    title="Reset"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </Button>
                            )}
                            <Button 
                                onClick={startJourney}
                                disabled={!userImage || !route.source || !route.destination || !isGoogleMapsLoaded}
                                className="flex-1 gap-2 shadow-md shadow-primary/20"
                                size="lg"
                            >
                                <Sparkles className="w-4 h-4" />
                                {status === AppStatus.COMPLETE ? 'Plan New Trip' : 'Start Journey'}
                            </Button>
                        </div>
                    ) : (
                        <Button disabled className="w-full" size="lg">
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Processing Trip...
                        </Button>
                    )}
                </CardFooter>
            </Card>
        )}
      </div>

      {/* Intro Overlay */}
      {status === AppStatus.IDLE && !route.source && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[400] text-center w-full max-w-sm px-4">
            <Card className="pointer-events-auto backdrop-blur-xl bg-background/80 shadow-2xl border-primary/20 animate-in fade-in zoom-in duration-500">
                <CardContent className="p-8 flex flex-col items-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mb-6 text-primary shadow-inner">
                         <ImagePlus className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight mb-3">NanoTraveler</h2>
                    <p className="text-muted-foreground text-center mb-6 leading-relaxed">
                        Upload your photo, set a route, and let Gemini Nano generate realistic travel memories at landmarks along the way.
                    </p>
                    {!isGoogleMapsLoaded && !error && (
                        <div className="flex items-center gap-2 text-xs text-primary bg-primary/5 px-3 py-1.5 rounded-full">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Initializing Google Maps...
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      )}

      <BottomGallery 
        memories={memories} 
        onMemoryClick={(m) => setFocusedMemoryId(m.id)}
        isGenerating={status === AppStatus.GENERATING}
        selectedId={focusedMemoryId}
      />

    </div>
  );
};

export default App;