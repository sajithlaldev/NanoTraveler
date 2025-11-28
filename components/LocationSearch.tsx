import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { PlaceResult } from '../types';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

interface LocationSearchProps {
  label: string;
  placeholder: string;
  value: PlaceResult | null;
  onSelect: (place: PlaceResult | null) => void;
  isLoaded: boolean;
  className?: string;
  icon?: React.ReactNode;
}

const LocationSearch: React.FC<LocationSearchProps> = ({ 
  label, 
  placeholder, 
  value, 
  onSelect,
  isLoaded,
  className,
  icon
}) => {
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);

  // Initialize Services
  useEffect(() => {
    if (isLoaded && !autocompleteService.current) {
        autocompleteService.current = new google.maps.places.AutocompleteService();
        placesService.current = new google.maps.places.PlacesService(document.createElement('div'));
    }
  }, [isLoaded]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length >= 2 && isOpen && autocompleteService.current) {
        setIsLoading(true);
        autocompleteService.current.getPlacePredictions(
            { input: query, types: ['geocode', 'establishment'] },
            (predictions, status) => {
                setIsLoading(false);
                if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
                    setPredictions(predictions);
                } else {
                    setPredictions([]);
                }
            }
        );
      } else {
        setPredictions([]);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query, isOpen, isLoaded]);

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const clickedWrapper = wrapperRef.current && wrapperRef.current.contains(target);
      const clickedDropdown = dropdownRef.current && dropdownRef.current.contains(target);

      if (!clickedWrapper && !clickedDropdown) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (value && !displayName) {
        setDisplayName(value.name);
    } else if (!value) {
        setDisplayName('');
        setQuery('');
    }
  }, [value, displayName]);

  useEffect(() => {
    if (isOpen && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + 6,
        left: rect.left,
        width: rect.width
      });
    }
  }, [isOpen, predictions.length]);

  const handleSelect = (prediction: google.maps.places.AutocompletePrediction) => {
    if (!placesService.current) return;

    setIsLoading(true);
    placesService.current.getDetails(
        { placeId: prediction.place_id, fields: ['name', 'formatted_address', 'geometry'] },
        (place, status) => {
            setIsLoading(false);
            if (status === google.maps.places.PlacesServiceStatus.OK && place && place.geometry && place.geometry.location) {
                setDisplayName(place.name || prediction.description);
                setQuery(place.name || '');
                setIsOpen(false);
                
                onSelect({
                    name: place.name || prediction.description,
                    address: place.formatted_address || '',
                    coordinates: {
                        lat: place.geometry.location.lat(),
                        lng: place.geometry.location.lng()
                    },
                    placeId: prediction.place_id
                });
            } else {
                console.error("Failed to get place details");
            }
        }
    );
  };

  const handleClear = () => {
    setQuery('');
    setDisplayName('');
    onSelect(null);
  };

  return (
    <div className={cn("space-y-2", className)} ref={wrapperRef}>
      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2">
        {icon}
        {label}
      </label>
      
      <div className="relative">
        <Input
          type="text"
          value={isOpen ? query : displayName || query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
              setIsOpen(true);
              if (displayName && !query) setQuery(displayName);
          }}
          disabled={!isLoaded}
          placeholder={isLoaded ? placeholder : "Loading Maps..."}
          className="pr-10"
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
            {isLoading ? (
                <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
            ) : (displayName || query) ? (
                <button onClick={handleClear} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                </button>
            ) : (
                <Search className="w-4 h-4 text-muted-foreground" />
            )}
        </div>
      </div>

      {/* Portal Dropdown Results */}
      {isOpen && predictions.length > 0 && createPortal(
        <Card
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
            zIndex: 9999
          }}
          className="p-1 max-h-60 overflow-y-auto shadow-xl animate-in fade-in zoom-in-95 duration-100"
        >
          {predictions.map((item) => (
            <button
              key={item.place_id}
              onClick={() => handleSelect(item)}
              className="w-full text-left px-3 py-2.5 rounded-md hover:bg-accent hover:text-accent-foreground flex items-start gap-3 transition-colors"
            >
              <MapPin className="w-4 h-4 mt-1 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium leading-none mb-1">
                  {item.structured_formatting.main_text}
                </div>
                <div className="text-xs text-muted-foreground line-clamp-1">
                  {item.structured_formatting.secondary_text}
                </div>
              </div>
            </button>
          ))}
        </Card>,
        document.body
      )}
    </div>
  );
};

export default LocationSearch;