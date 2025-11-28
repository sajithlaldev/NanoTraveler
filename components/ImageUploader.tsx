import React, { useCallback } from 'react';
import { Upload, X, User } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

interface ImageUploaderProps {
  image: string | null;
  onImageChange: (base64: string | null) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ image, onImageChange }) => {

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onImageChange(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, [onImageChange]);

  const clearImage = () => onImageChange(null);

  return (
    <div className="w-full space-y-2">
      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
        Traveler Photo
      </label>
      
      {!image ? (
        <div className="relative group">
          <input 
            type="file" 
            accept="image/*" 
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            onChange={handleFileChange}
          />
          <Card className={cn(
            "border-dashed border-2 bg-muted/50 hover:bg-muted/80 transition-colors cursor-pointer",
            "flex flex-col items-center justify-center p-6 h-40"
          )}>
             <div className="p-3 bg-background rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
               <Upload className="w-5 h-5 text-primary" />
             </div>
             <p className="text-sm font-medium text-muted-foreground text-center">
               Upload your photo
             </p>
             <p className="text-xs text-muted-foreground/60 mt-1">
               Clear front-facing recommended
             </p>
          </Card>
        </div>
      ) : (
        <Card className="relative overflow-hidden group border-0 shadow-md">
          <img 
            src={image} 
            alt="User uploaded" 
            className="w-full h-48 object-cover opacity-95"
          />
          <Button
            variant="secondary"
            size="icon"
            onClick={clearImage}
            className="absolute top-2 right-2 h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 hover:bg-background"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
          <div className="absolute bottom-2 left-2">
             <Badge variant="secondary" className="backdrop-blur-md bg-background/70 shadow-sm gap-1.5 pl-1.5">
                <User className="w-3 h-3" />
                Ready
             </Badge>
          </div>
        </Card>
      )}
    </div>
  );
};

export default ImageUploader;