import React, { useEffect, useRef, useState } from 'react';
import { TripRoute, GeneratedMemory, Landmark } from '../types';
import { Download, ExternalLink } from 'lucide-react';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '../constants';

interface MapSelectorProps {
  route: TripRoute;
  memories: GeneratedMemory[];
  isLoaded: boolean;
  className?: string;
  focusedMemoryId?: string | null;
}

const MapSelector: React.FC<MapSelectorProps> = ({ 
  route, 
  memories, 
  isLoaded,
  className,
  focusedMemoryId
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  // Initialize Map
  useEffect(() => {
    if (isLoaded && mapRef.current && !mapInstanceRef.current) {
      mapInstanceRef.current = new google.maps.Map(mapRef.current, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false,
        zoomControl: true, // Enabled zoom control for better usability
        zoomControlOptions: {
            position: google.maps.ControlPosition.RIGHT_CENTER
        },
        styles: [
            {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }] 
            }
        ]
      });

      directionsRendererRef.current = new google.maps.DirectionsRenderer({
        map: mapInstanceRef.current,
        suppressMarkers: false,
        polylineOptions: {
          strokeColor: "#3b82f6",
          strokeWeight: 6,
          strokeOpacity: 0.8
        }
      });

      infoWindowRef.current = new google.maps.InfoWindow({
        pixelOffset: new google.maps.Size(0, -30)
      });
    }
  }, [isLoaded]);

  // Handle Directions
  useEffect(() => {
    if (!isLoaded || !route.source || !route.destination || !directionsRendererRef.current || !mapInstanceRef.current) {
        if (directionsRendererRef.current) {
            directionsRendererRef.current.setDirections({ routes: [] });
        }
        return;
    }

    const directionsService = new google.maps.DirectionsService();

    directionsService.route(
      {
        origin: route.source.coordinates,
        destination: route.destination.coordinates,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result) {
          directionsRendererRef.current?.setDirections(result);
        } else {
          console.error(`Directions request failed: ${status}`);
        }
      }
    );
  }, [isLoaded, route.source, route.destination]);

  // Handle Markers (Memories)
  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Create custom icon
    const createMarkerIcon = () => {
        return {
            path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
            fillColor: "#ef4444",
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            scale: 1.5,
            anchor: new google.maps.Point(12, 24)
        };
    };

    memories.forEach(memory => {
        if (!memory.landmark.coordinates) return;

        const marker = new google.maps.Marker({
            position: memory.landmark.coordinates,
            map: mapInstanceRef.current,
            title: memory.landmark.name,
            icon: createMarkerIcon(),
            animation: google.maps.Animation.DROP
        });

        // Add Hover Animation
        marker.addListener('mouseover', () => {
            marker.setAnimation(google.maps.Animation.BOUNCE);
            setTimeout(() => marker.setAnimation(null), 750); // Stop after one bounce cycle
        });

        // Add Click Listener
        marker.addListener('click', () => {
            const contentString = `
                <div style="width: 260px; font-family: sans-serif;">
                    <div style="position: relative; width: 100%; aspect-ratio: 1/1; background-color: #f1f5f9; overflow: hidden;">
                        <img src="${memory.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
                    </div>
                    <div style="padding: 12px;">
                        <h3 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 700; color: #1e293b;">${memory.landmark.name}</h3>
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 8px;">${memory.landmark.location}</div>
                        <p style="font-size: 12px; color: #475569; font-style: italic; margin: 0 0 12px 0;">"${memory.landmark.description}"</p>
                        <div style="display: flex; gap: 8px;">
                             <a href="${memory.imageUrl}" download="nano-travel.png" style="flex: 1; display: flex; align-items: center; justify-content: center; background: #2563eb; color: white; text-decoration: none; padding: 6px; border-radius: 4px; font-size: 12px; font-weight: 500;">
                                Download
                             </a>
                             <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(memory.landmark.name + ' ' + memory.landmark.location)}" target="_blank" style="display: flex; align-items: center; justify-content: center; background: #fff; border: 1px solid #e2e8f0; color: #475569; text-decoration: none; padding: 6px 10px; border-radius: 4px; font-size: 12px;">
                                Map
                             </a>
                        </div>
                    </div>
                </div>
            `;
            
            infoWindowRef.current?.setContent(contentString);
            infoWindowRef.current?.open(mapInstanceRef.current, marker);
        });

        markersRef.current.push(marker);
    });

  }, [memories, isLoaded]);

  // Focus specific memory with smooth transitions
  useEffect(() => {
    if (focusedMemoryId && isLoaded && mapInstanceRef.current) {
        const memory = memories.find(m => m.id === focusedMemoryId);
        if (memory && memory.landmark.coordinates) {
             const map = mapInstanceRef.current;
             
             // Smooth pan to location
             map.panTo(memory.landmark.coordinates);
             
             // Intelligently zoom: if we are too far out, zoom in. 
             // If we are already zoomed in comfortably (>=12), stay there to preserve context.
             const currentZoom = map.getZoom();
             if (currentZoom !== undefined && currentZoom < 12) {
                 map.setZoom(13);
             }

             // Trigger marker interaction
             const marker = markersRef.current.find(m => m.getTitle() === memory.landmark.name);
             if (marker) {
                 // Delay the popup slightly to allow the pan animation to start/settle
                 // This prevents the "jerky" feeling of simultaneous pan + popup open
                 setTimeout(() => {
                    google.maps.event.trigger(marker, 'click');
                    marker.setAnimation(google.maps.Animation.BOUNCE);
                    setTimeout(() => marker.setAnimation(null), 1400); // 2 bounces
                 }, 400);
             }
        }
    }
  }, [focusedMemoryId, memories, isLoaded]);

  return (
    <div ref={mapRef} className={`w-full h-full bg-slate-100 ${className}`} />
  );
};

export default MapSelector;