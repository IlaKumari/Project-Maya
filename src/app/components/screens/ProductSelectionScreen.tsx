import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Search, ChevronRight, ArrowLeft } from 'lucide-react';
import { products, Brand, Product, formatPrice, UserMeasurements } from '../../data/mockData';

interface ProductSelectionScreenProps {
  brand: Brand;
  userMeasurements: UserMeasurements;
  onSelectProduct: (product: Product) => void;
  onBack: () => void;
}

export function ProductSelectionScreen({
  brand,
  userMeasurements,
  onSelectProduct,
  onBack
}: ProductSelectionScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products
    .filter(p => p.brand === brand.name)
    // Filter by gender: show gender-specific + unisex products
    .filter(p => {
      if (p.gender === 'unisex') return true;
      // Map 'other' to show all products
      if (userMeasurements.gender === 'other') return true;
      return p.gender === userMeasurements.gender;
    })
    .filter(product =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0c] text-white">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/10 blur-[120px] rounded-full" />
      </div>

      {/* Header */}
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
          <h1 className="text-xl font-bold tracking-tight">{brand.name} Collection</h1>
          <p className="text-[10px] text-purple-400 uppercase tracking-widest font-bold">Selected for Your SMPL-X Profile</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative z-10 px-6 pb-4">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-purple-400 transition-colors" />
          <Input
            type="text"
            placeholder="Search collection..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/10 focus:border-purple-500/50 text-white placeholder:text-white/20 rounded-xl h-11"
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className="relative z-10 flex-1 overflow-auto">
        <div className="p-6 grid grid-cols-2 gap-4">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => onSelectProduct(product)}
              className="group flex flex-col bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-300"
            >
              <div className="aspect-[3/4] bg-neutral-900 overflow-hidden relative">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />

                {/* Gender indicator badge */}
                <div className="absolute top-2 right-2">
                  <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md border border-white/20 ${product.gender === 'male'
                      ? 'bg-blue-500/20 text-blue-200'
                      : product.gender === 'female'
                        ? 'bg-pink-500/20 text-pink-200'
                        : 'bg-white/10 text-white/70'
                    }`}>
                    {product.gender === 'male' ? 'MEN' : product.gender === 'female' ? 'WOMEN' : 'UNISEX'}
                  </div>
                </div>
              </div>

              <div className="p-3 text-left">
                <p className="text-[10px] text-purple-400 font-bold uppercase tracking-wider mb-1">{product.category}</p>
                <p className="text-xs font-medium line-clamp-2 text-white/90 group-hover:text-white transition-colors h-8 leading-tight">{product.name}</p>
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5">
                  <p className="text-sm font-bold text-white">
                    {formatPrice(product.price)}
                  </p>
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-foreground">No products found</p>
            <p className="text-sm text-muted-foreground mt-2">Try a different search term</p>
          </div>
        )}
      </div>
    </div>
  );
}