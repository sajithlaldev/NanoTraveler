export interface Coordinates {
  lat: number;
  lng: number;
}

export interface TripRoute {
  source: PlaceResult | null;
  destination: PlaceResult | null;
}

export interface PlaceResult {
  name: string;
  address: string;
  coordinates: Coordinates;
  placeId?: string;
}

export interface Landmark {
  name: string;
  location: string;
  description: string;
  coordinates?: Coordinates; // Optional initially, populated by Places API
  placeId?: string;
}

export interface GeneratedMemory {
  id: string;
  landmark: Landmark;
  imageUrl: string;
  timestamp: number;
}

export enum AppStatus {
  IDLE = 'IDLE',
  PLANNING = 'PLANNING', // Finding landmarks
  RESOLVING = 'RESOLVING', // Google Places API lookup
  GENERATING = 'GENERATING', // Generating images
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface GenerationProgress {
  currentStep: number;
  totalSteps: number;
  message: string;
}

// Global declaration for Google Maps to fix "Cannot find namespace 'google'" errors
declare global {
  interface Window {
    google: any;
  }

  namespace google {
    namespace maps {
      class Map {
        constructor(mapDiv: Element | null, opts?: any);
        panTo(latLng: any): void;
        setZoom(zoom: number): void;
        getZoom(): number;
        setCenter(latLng: any): void;
      }
      class Marker {
        constructor(opts?: any);
        setMap(map: Map | null): void;
        addListener(eventName: string, handler: Function): void;
        setAnimation(animation: any): void;
        getTitle(): string | undefined;
      }
      class InfoWindow {
        constructor(opts?: any);
        setContent(content: string): void;
        open(map: Map, anchor?: Marker): void;
      }
      class DirectionsRenderer {
        constructor(opts?: any);
        setDirections(result: any): void;
      }
      class DirectionsService {
        route(request: any, callback: (result: any, status: any) => void): void;
      }
      class Size {
        constructor(width: number, height: number, widthUnit?: string, heightUnit?: string);
      }
      class Point {
        constructor(x: number, y: number);
      }
      namespace places {
        class PlacesService {
          constructor(attrContainer: HTMLDivElement | Map);
          textSearch(request: any, callback: (results: any[], status: any) => void): void;
          getDetails(request: any, callback: (place: any, status: any) => void): void;
        }
        class AutocompleteService {
          getPlacePredictions(request: any, callback: (predictions: AutocompletePrediction[], status: any) => void): void;
        }
        interface AutocompletePrediction {
          description: string;
          place_id: string;
          structured_formatting: {
            main_text: string;
            secondary_text: string;
          };
        }
        enum PlacesServiceStatus {
          OK = 'OK'
        }
      }
      enum TravelMode {
        DRIVING = 'DRIVING'
      }
      enum DirectionsStatus {
        OK = 'OK'
      }
      enum Animation {
        DROP = 1,
        BOUNCE = 2
      }
      enum ControlPosition {
        RIGHT_CENTER = 8
      }
      namespace event {
        function trigger(instance: any, eventName: string): void;
      }
    }
  }
}