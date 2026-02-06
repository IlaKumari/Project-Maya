import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Search, ArrowLeft, ChevronRight } from 'lucide-react';
import { brands, Brand } from '../../data/mockData';

interface BrandSelectionScreenProps {
  onSelectBrand: (brand: Brand) => void;
  onBack: () => void;
}

export function BrandSelectionScreen({ onSelectBrand, onBack }: BrandSelectionScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBrands = brands.filter(brand =>
    brand.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0c] text-white">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 blur-[120px] rounded-full" />
      </div>
      <div className="relative z-10 flex items-center p-6 pb-4">
        <Button
          onClick={onBack}
          variant="ghost"
          size="sm"
          className="p-2 -ml-2 text-white/70 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="ml-2">
          <h1 className="text-xl font-bold tracking-tight">Luxury Brands</h1>
          <p className="text-xs text-white/50 uppercase tracking-widest font-medium">Curated for Your Fit</p>
        </div>
      </div>

      {/* Brand Grid */}
      <div className="relative z-10 flex-1 overflow-auto">
        <div className="p-6 grid grid-cols-2 gap-4">
          {filteredBrands.map((brand) => (
            <button
              key={brand.id}
              onClick={() => onSelectBrand(brand)}
              className="group relative flex flex-col items-center justify-center p-6 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] transition-all duration-300"
            >
              {/* Animated Glow on Hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-blue-600/0 group-hover:from-purple-600/10 group-hover:to-blue-600/10 rounded-2xl transition-all duration-300" />

              <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="relative pt-2">
                  <div className="absolute inset-0 bg-white/20 blur-xl rounded-full scale-150 group-hover:opacity-100 opacity-0 transition-opacity" />
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    className="w-16 h-16 rounded-2xl object-cover ring-1 ring-white/20 group-hover:ring-white/40 shadow-2xl transition-all"
                  />
                </div>
                <div className="text-center">
                  <p className="font-bold text-white text-base tracking-tight">{brand.name}</p>
                  <div className="flex items-center justify-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] text-purple-400 font-bold uppercase tracking-tighter">Explore</span>
                    <ChevronRight className="w-3 h-3 text-purple-400" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {filteredBrands.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-foreground">No brands found</p>
            <p className="text-sm text-muted-foreground mt-2">Try a different search term</p>
          </div>
        )}
      </div>
    </div>
  );
}