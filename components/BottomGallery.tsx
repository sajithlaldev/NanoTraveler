import React, { useState } from 'react';
import { GeneratedMemory } from '../types';
import { MapPin, Download, Loader2 } from 'lucide-react';
import { Card, CardContent, CardFooter } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { cn } from '../lib/utils';

interface BottomGalleryProps {
  memories: GeneratedMemory[];
  onMemoryClick: (memory: GeneratedMemory) => void;
  isGenerating?: boolean;
  selectedId?: string | null;
}

const BottomGallery: React.FC<BottomGalleryProps> = ({ memories, onMemoryClick, isGenerating = false, selectedId }) => {
  if (memories.length === 0 && !isGenerating) return null;

  return (
    <div className="absolute bottom-6 left-0 right-0 z-[400] flex justify-center pointer-events-none">
      <div className="bg-background/80 backdrop-blur-md p-2 rounded-2xl shadow-2xl border border-border max-w-[95vw] pointer-events-auto">
        <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x px-2 py-1">
          {memories.map((memory) => (
            <GalleryItem 
                key={memory.id} 
                memory={memory} 
                onClick={() => onMemoryClick(memory)}
                isSelected={selectedId === memory.id}
            />
          ))}
          
          {isGenerating && (
             <Card className="snap-center shrink-0 w-64 overflow-hidden border-dashed bg-muted/30">
                <div className="relative h-32 w-full flex items-center justify-center bg-muted/50">
                    <Loader2 className="w-8 h-8 text-primary animate-spin opacity-50" />
                </div>
                <CardContent className="p-3 pb-2 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex gap-2">
                        <Skeleton className="h-3 w-4 rounded-full" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                </CardContent>
                <CardFooter className="p-3 pt-0">
                    <Skeleton className="h-7 w-full rounded-md" />
                </CardFooter>
             </Card>
          )}
        </div>
      </div>
    </div>
  );
};

const GalleryItem: React.FC<{ memory: GeneratedMemory, onClick: () => void, isSelected: boolean }> = ({ memory, onClick, isSelected }) => {
    const [isLoaded, setIsLoaded] = useState(false);

    return (
        <Card 
            onClick={onClick}
            className={cn(
                "snap-center shrink-0 w-64 overflow-hidden group cursor-pointer transition-all transform duration-300",
                isSelected ? "ring-2 ring-primary scale-[1.02] shadow-lg" : "hover:ring-2 hover:ring-primary/50 hover:-translate-y-1"
            )}
        >
            <div className="relative h-32 overflow-hidden bg-muted">
                {!isLoaded && (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                        <Skeleton className="w-full h-full" />
                    </div>
                )}
                <img 
                    src={memory.imageUrl} 
                    alt={memory.landmark.name}
                    loading="lazy"
                    onLoad={() => setIsLoaded(true)}
                    className={cn(
                        "w-full h-full object-cover transition-all duration-700 group-hover:scale-105",
                        isLoaded ? "opacity-100" : "opacity-0"
                    )}
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                <Badge variant="secondary" className="absolute top-2 right-2 backdrop-blur-md bg-white/70 text-black shadow-sm text-[10px] px-1.5 h-5">
                    {new Date(memory.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Badge>
            </div>
            <CardContent className="p-3 pb-2">
                <h4 className="font-semibold text-sm truncate leading-none mb-1.5">{memory.landmark.name}</h4>
                <div className="flex items-center gap-1 text-muted-foreground text-xs">
                    <MapPin className="w-3 h-3" />
                    <span className="truncate">{memory.landmark.location}</span>
                </div>
            </CardContent>
            <CardFooter className="p-3 pt-0">
                <Button
                    variant={isSelected ? "default" : "secondary"}
                    size="sm"
                    className="w-full h-7 text-xs"
                    onClick={(e) => {
                        e.stopPropagation();
                        const link = document.createElement('a');
                        link.href = memory.imageUrl;
                        link.download = `nano-travel-${memory.landmark.name.replace(/\s+/g, '-').toLowerCase()}.png`;
                        link.click();
                    }}
                >
                    <Download className="w-3 h-3 mr-1.5" />
                    Download
                </Button>
            </CardFooter>
        </Card>
    );
};

export default BottomGallery;