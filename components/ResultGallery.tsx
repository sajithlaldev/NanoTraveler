import React from 'react';
import { GeneratedMemory } from '../types';
import { Download, Share2, MapPin } from 'lucide-react';

interface ResultGalleryProps {
  memories: GeneratedMemory[];
}

const ResultGallery: React.FC<ResultGalleryProps> = ({ memories }) => {
  if (memories.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
      {memories.map((memory) => (
        <div key={memory.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
          <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden">
             <img 
               src={memory.imageUrl} 
               alt={memory.landmark.name}
               className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
             />
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
               <button 
                 onClick={() => {
                   const link = document.createElement('a');
                   link.href = memory.imageUrl;
                   link.download = `nano-travel-${memory.landmark.name.replace(/\s+/g, '-').toLowerCase()}.png`;
                   link.click();
                 }}
                 className="self-end bg-white/20 backdrop-blur-md hover:bg-white/30 text-white p-2 rounded-full mb-2"
               >
                 <Download className="w-5 h-5" />
               </button>
             </div>
          </div>
          
          <div className="p-4 flex-1 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-slate-800 text-lg leading-tight">
                {memory.landmark.name}
              </h3>
            </div>
            
            <div className="flex items-center gap-1.5 text-slate-500 text-sm mb-3">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{memory.landmark.location}</span>
            </div>
            
            <p className="text-slate-600 text-sm line-clamp-3 mt-auto bg-slate-50 p-3 rounded-lg border border-slate-100 italic">
              "{memory.landmark.description}"
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ResultGallery;