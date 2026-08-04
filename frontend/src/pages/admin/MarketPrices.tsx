import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import api from '@/lib/api';
import { toast } from 'sonner';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, Pencil, Coins, Search } from 'lucide-react';

interface MarketPriceItem {
  id: string;
  price_date: string;
  county: string;
  town?: string;
  price_per_kg: number | string;
  price_per_bird?: number | string | null;
  source?: string;
  notes?: string;
}

interface MarketPriceFormData {
  price_date: string;
  county: string;
  town: string;
  price_per_kg: string;
  price_per_bird: string;
  source: string;
  notes: string;
}

interface MarketPricePayload {
  price_date: string;
  county: string;
  town: string;
  price_per_kg: number;
  price_per_bird: number | null;
  source: string;
  notes: string;
}

const createDefaultFormData = (): MarketPriceFormData => ({
  price_date: new Date().toISOString().split('T')[0],
  county: '',
  town: '',
  price_per_kg: '',
  price_per_bird: '',
  source: '',
  notes: '',
});

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unknown error';

export default function MarketPrices() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<MarketPriceItem | null>(null);
  const [formData, setFormData] = useState<MarketPriceFormData>(createDefaultFormData());
  const [searchQuery, setSearchQuery] = useState("");

  const { data: prices = [], isLoading } = useQuery<MarketPriceItem[]>({
    queryKey: ['admin-market-prices'],
    queryFn: async () => {
      const res = await api.get('/market/prices');
      return res.data;
    }
  });

  const mutation = useMutation({
    mutationFn: async (payload: MarketPricePayload) => {
      if (editingPrice) {
        return api.put(`/market/prices/${editingPrice.id}`, payload);
      }
      return api.post('/market/prices', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-market-prices'] });
      toast.success(editingPrice ? "Price updated" : "Price recorded successfully");
      setIsOpen(false);
      resetForm();
    },
    onError: (error: unknown) => toast.error(`Operation failed: ${getErrorMessage(error)}`)
  });

  const resetForm = () => {
    setFormData(createDefaultFormData());
    setEditingPrice(null);
  };

  const handleEdit = (price: MarketPriceItem) => {
    setEditingPrice(price);
    setFormData({
      price_date: price.price_date,
      county: price.county,
      town: price.town || '',
      price_per_kg: price.price_per_kg.toString(),
      price_per_bird: price.price_per_bird ? price.price_per_bird.toString() : '',
      source: price.source || '',
      notes: price.notes || ''
    });
    setIsOpen(true);
  };

  const filteredPrices = prices.filter((p) => 
    p.county.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (p.town || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: MarketPricePayload = {
      ...formData,
      price_per_kg: parseFloat(formData.price_per_kg),
      price_per_bird: formData.price_per_bird ? parseFloat(formData.price_per_bird) : null
    };
    mutation.mutate(payload);
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Market Price Index</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Log and maintain absolute market benchmarks per county nodes.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-72 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input 
              placeholder="Search by county/town..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
            />
          </div>
          <Button onClick={() => { resetForm(); setIsOpen(true); }} className="gap-2 rounded-xl shadow-lg shadow-primary/20 h-11 px-6 w-full md:w-auto font-bold uppercase tracking-widest text-[10px]">
            <Plus className="h-4 w-4" /> Log Market Rate
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
          <Table>
            <TableHeader className="bg-muted/10">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Temporal Node</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Geographic Center</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70 text-right">Yield Index (KES/KG)</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70 text-right">Unit Liquidity (KES/BIRD)</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Source Genesis</TableHead>
                <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Operations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPrices.map((price, index) => (
                <TableRow key={price.id} className="group border-white/5 hover:bg-white/5 transition-colors">
                  <TableCell className="pl-6 py-4">
                    <div className="flex items-center gap-2">
                       <div className={`h-2 w-2 rounded-full transition-colors ${index === 0 ? 'animate-pulse bg-primary' : 'bg-primary/40 group-hover:bg-primary'}`} />
                       <span className="text-xs font-mono font-bold text-muted-foreground">
                        {new Date(price.price_date).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-bold text-sm tracking-tight">
                    {price.county}{price.town ? <span className="text-muted-foreground font-medium text-xs ml-1">· {price.town}</span> : ''}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5 font-mono text-sm font-bold text-primary">
                      {parseFloat(price.price_per_kg).toLocaleString()}
                      <Coins className="h-3 w-3 opacity-50" />
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-sm font-mono font-bold text-muted-foreground/60 tracking-tight">
                      {price.price_per_bird ? `${parseFloat(price.price_per_bird).toLocaleString()}` : '—'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-wider bg-primary/5 border-primary/10 text-primary/80 px-2 py-0.5 rounded-md">
                      {price.source || 'Standard'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(price)} className="h-9 w-9 p-0 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredPrices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20 text-muted-foreground font-medium italic opacity-50">
                    No discrete market rates matching the criteria available.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-0 overflow-hidden">
          <div className="p-8">
            <DialogHeader className="mb-8">
              <DialogTitle className="text-2xl font-display font-bold">{editingPrice ? "Update Market Node" : "Market Data Ingestion"}</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1">Submit discrete price aggregates addressing regional supply variances.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <Label htmlFor="price_date" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Observation Date</Label>
                  <Input type="date" id="price_date" required value={formData.price_date} onChange={e => setFormData({ ...formData, price_date: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all" />
                </div>
                <div className="space-y-2.5">
                  <Label htmlFor="county" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Target County</Label>
                  <Input id="county" placeholder="Nairobi" required value={formData.county} onChange={e => setFormData({ ...formData, county: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium" />
                </div>
              </div>
              
              <div className="space-y-2.5">
                <Label htmlFor="town" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Specific Locale (Optional)</Label>
                <Input id="town" placeholder="Westlands Markets" value={formData.town} onChange={e => setFormData({ ...formData, town: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <Label htmlFor="price_per_kg" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">KES Per KG</Label>
                  <div className="relative">
                    <Input type="number" step="0.01" id="price_per_kg" required value={formData.price_per_kg} onChange={e => setFormData({ ...formData, price_per_kg: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono" />
                  </div>
                </div>
                <div className="space-y-2.5">
                  <Label htmlFor="price_per_bird" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">KES Per Bird (Opt)</Label>
                  <Input type="number" step="0.01" id="price_per_bird" value={formData.price_per_bird} onChange={e => setFormData({ ...formData, price_per_bird: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono" />
                </div>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="source" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Intelligence Source</Label>
                <Input id="source" placeholder="E.g. Dagoretti Corner Market Survey" value={formData.source} onChange={e => setFormData({ ...formData, source: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium text-xs opacity-70" />
              </div>

              <div className="pt-4 flex gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} className="rounded-xl flex-1">Discard</Button>
                <Button type="submit" disabled={mutation.isPending} className="flex-[2] rounded-xl shadow-lg shadow-primary/20">
                  {mutation.isPending ? "Syncing..." : (editingPrice ? "Update Records" : "Commit to Index")}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
