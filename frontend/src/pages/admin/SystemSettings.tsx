import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import api from '@/lib/api';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Plus, Eye, EyeOff, Lock, ServerCrash, UserPlus, Megaphone, Search } from 'lucide-react';
import { useEffect } from 'react';

interface SystemConfig {
  id: string;
  key: string;
  value: string;
  category: string;
  is_encrypted: boolean;
}

interface ConfigPayload {
  key: string;
  value: string;
  category: string;
  is_encrypted: boolean;
}

interface BroadcastPayload {
  title: string;
  message: string;
  severity: string;
}

interface ApiKeyResponse {
  raw_key: string;
}

interface ApiKeyMutationResponse {
  data: ApiKeyResponse;
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unknown error';

export default function SystemSettings() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [showValues, setShowValues] = useState<{ [key: string]: boolean }>({});
  const [formData, setFormData] = useState({
    key: '',
    value: '',
    category: 'general',
    is_encrypted: false
  });
  
  const [bannerText, setBannerText] = useState('');
  
  // Enterprise States
  const [apiKeyName, setApiKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcSeverity] = useState('info');
  const [searchQuery, setSearchQuery] = useState("");

  const { data: configs = [], isLoading } = useQuery<SystemConfig[]>({
    queryKey: ['admin-system-configs'],
    queryFn: async () => {
      const res = await api.get('/admin/config');
      return res.data;
    }
  });

  const mutation = useMutation({
    mutationFn: async (payload: ConfigPayload) => api.post('/admin/config', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-system-configs'] });
      toast.success("System configuration saved");
      setIsOpen(false);
      resetForm();
    },
    onError: (error: unknown) => toast.error(`Operation failed: ${getErrorMessage(error)}`)
  });

  const bcMutation = useMutation({
    mutationFn: async (payload: BroadcastPayload) => api.post('/alerts/broadcast', payload),
    onSuccess: () => {
      toast.success("Broadcast message sent successfully!");
      setBcTitle('');
      setBcMessage('');
    },
    onError: (error: unknown) => toast.error(`Broadcast failed: ${getErrorMessage(error)}`)
  });

  const apiKeyMutation = useMutation({
    mutationFn: async (name: string) => api.post('/api-keys', { name }),
    onSuccess: (res: ApiKeyMutationResponse) => {
      setGeneratedKey(res.data.raw_key);
      toast.success("API Key generated!");
    },
    onError: (error: unknown) => toast.error(`Key generation failed: ${getErrorMessage(error)}`)
  });

  useEffect(() => {
    if (configs) {
      const bannerConfig = configs.find((c) => c.key === 'GLOBAL_BANNER');
      if (bannerConfig) setBannerText(bannerConfig.value);
    }
  }, [configs]);

  const updateConfig = (key: string, value: string, category: string) => {
    mutation.mutate({
      key,
      value,
      category,
      is_encrypted: false
    });
  };

  const maintenanceMode = configs.find((c) => c.key === 'MAINTENANCE_MODE')?.value === 'true';
  const registrationOpen = configs.find((c) => c.key === 'REGISTRATION_OPEN')?.value === 'true';

  const resetForm = () => {
    setFormData({
      key: '',
      value: '',
      category: 'general',
      is_encrypted: false
    });
  };

  const handleToggleValue = (keyId: string) => {
    setShowValues(prev => ({ ...prev, [keyId]: !prev[keyId] }));
  };

  const filteredConfigs = configs.filter((c) => 
    c.key.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">System Configurations</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Manage global constants, categories and support nodes parameters across the ecosystem.</p>
        </div>
        <Button onClick={() => { resetForm(); setIsOpen(true); }} className="gap-2 rounded-xl shadow-lg shadow-primary/20 h-11 px-6 font-bold uppercase tracking-widest text-[10px]">
          <Plus className="h-4 w-4" /> Set Parameter
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 card-premium border-none bg-card/60 backdrop-blur-md flex flex-col justify-between group hover:bg-card/70 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="space-y-1.5">
              <h3 className="font-display font-bold text-sm tracking-tight flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500">
                  <ServerCrash className="h-4 w-4" />
                </div>
                Maintenance Mode
              </h3>
              <p className="text-xs text-muted-foreground/70 leading-relaxed">Suspend user access globally. Admins bypass security curtains.</p>
            </div>
            <Switch 
              checked={maintenanceMode} 
              onCheckedChange={(checked) => updateConfig("MAINTENANCE_MODE", checked ? "true" : "false", "system")} 
              disabled={mutation.isPending}
              className="data-[state=checked]:bg-rose-500"
            />
          </div>
        </Card>
        
        <Card className="p-6 card-premium border-none bg-card/60 backdrop-blur-md flex flex-col justify-between group hover:bg-card/70 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="space-y-1.5">
              <h3 className="font-display font-bold text-sm tracking-tight flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
                  <UserPlus className="h-4 w-4" />
                </div>
                Registration Open
              </h3>
              <p className="text-xs text-muted-foreground/70 leading-relaxed">Allow new nodes to join the ecosystem independently.</p>
            </div>
            <Switch 
              checked={registrationOpen} 
              onCheckedChange={(checked) => updateConfig("REGISTRATION_OPEN", checked ? "true" : "false", "system")} 
              disabled={mutation.isPending}
              className="data-[state=checked]:bg-emerald-500"
            />
          </div>
        </Card>

        <Card className="p-6 card-premium border-none bg-card/60 backdrop-blur-md flex flex-col justify-between group hover:bg-card/70 transition-all">
          <div className="flex flex-col gap-3 h-full justify-between">
            <h3 className="font-display font-bold text-sm tracking-tight flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Megaphone className="h-4 w-4" />
              </div>
              Global Banner
            </h3>
            <div className="flex gap-2">
              <Input 
                value={bannerText} 
                onChange={e => setBannerText(e.target.value)} 
                placeholder="System maintenance at 2 AM..." 
                className="h-9 text-xs rounded-xl bg-background/40 border-white/5 focus:ring-primary/20 transition-all"
              />
              <Button 
                size="sm" 
                className="h-9 px-4 rounded-xl shadow-lg shadow-primary/10"
                onClick={() => updateConfig("GLOBAL_BANNER", bannerText, "system")}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "..." : "Set"}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {/* Custom Broadcast */}
        <Card className="p-6 card-premium border-none bg-primary/5 backdrop-blur-md border border-primary/10 shadow-lg shadow-primary/5">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
               <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20">
                <Megaphone className="h-5 w-5" />
               </div>
               <div>
                  <h3 className="font-display font-bold text-base tracking-tight text-primary">Push Broadcast</h3>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider opacity-70">Global Communications Node</p>
               </div>
            </div>
            <p className="text-xs text-muted-foreground/80 font-medium">Dispatch high-priority state notifications to all active user clients.</p>
            <div className="space-y-2.5">
              <Input value={bcTitle} onChange={e => setBcTitle(e.target.value)} placeholder="Announcement Headline" className="h-10 text-xs rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-bold" />
              <Input value={bcMessage} onChange={e => setBcMessage(e.target.value)} placeholder="Transmission content..." className="h-10 text-xs rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all" />
            </div>
            <Button size="sm" className="h-11 w-full rounded-xl shadow-lg shadow-primary/20 font-bold uppercase tracking-widest text-xs" disabled={bcMutation.isPending} onClick={() => bcMutation.mutate({ title: bcTitle, message: bcMessage, severity: bcSeverity })}>
              {bcMutation.isPending ? 'Syncing...' : 'Initiate Broadcast'}
            </Button>
          </div>
        </Card>

        {/* API Access Key Generator */}
        <Card className="p-6 card-premium border-none bg-amber-500/5 backdrop-blur-md border border-amber-500/10 shadow-lg shadow-amber-500/5">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
               <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-500 border border-amber-500/20">
                <Lock className="h-5 w-5" />
               </div>
               <div>
                  <h3 className="font-display font-bold text-base tracking-tight text-amber-500">Enterprise Access</h3>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider opacity-70">Developer Identity Genesis</p>
               </div>
            </div>
            <p className="text-xs text-muted-foreground/80 font-medium">Generate distinct developer access points strictly for Enterprise integrations.</p>
            <div className="flex gap-2">
              <Input value={apiKeyName} onChange={e => setApiKeyName(e.target.value)} placeholder="E.G. External ERP App" className="h-10 text-xs rounded-xl bg-background/50 border-white/5 focus:ring-amber-500/20 transition-all font-bold" />
              <Button size="sm" className="h-10 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 shadow-lg shadow-amber-600/20 font-bold" disabled={apiKeyMutation.isPending} onClick={() => apiKeyMutation.mutate(apiKeyName)}>
                Forge
              </Button>
            </div>
            {generatedKey && (
              <div className="mt-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[10px] font-mono break-all text-amber-700 animate-in zoom-in-95">
                <p className="font-extrabold uppercase tracking-widest mb-1 opacity-70">Secure Hash (Visible Once):</p>
                <code className="bg-black/5 px-2 py-1 rounded select-all">{generatedKey}</code>
              </div>
            )}
          </div>
        </Card>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="relative w-full md:w-72 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input 
                placeholder="Search keys or categories..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
              />
            </div>
          </div>

          <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Configuration Key</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Internal Value</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Category</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Security State</TableHead>
                  <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredConfigs.map((config) => (
                  <TableRow key={config.id} className="group border-white/5 hover:bg-white/5 transition-colors">
                    <TableCell className="pl-6 py-4 font-mono text-xs font-bold text-primary italic tracking-tight uppercase">
                      {config.key}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate group-hover:max-w-none transition-all">
                      {config.is_encrypted ? (
                        <div className="flex items-center gap-2">
                          <Lock className="h-3 w-3 text-amber-500 opacity-50" />
                          <span className="font-mono text-[10px] text-muted-foreground tracking-tighter">
                            {showValues[config.id] ? config.value : '••••••••••••'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-foreground/80">{config.value || <span className="opacity-30 italic">VOID</span>}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize text-[9px] font-bold bg-muted/30 border-white/5 px-2 py-0.5 rounded-md text-muted-foreground">
                        {config.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {config.is_encrypted ? (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-lg w-fit text-[9px] font-bold text-amber-500 uppercase tracking-tighter">
                          <Lock className="h-2.5 w-2.5" />
                          ENCRYPTED
                        </div>
                      ) : (
                        <div className="text-[10px] font-bold text-muted-foreground/30 uppercase tracking-widest pl-2">PLAINTEXT</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      {config.is_encrypted && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleToggleValue(config.id)} 
                          className="h-8 w-8 p-0 rounded-lg hover:bg-white/5 opacity-40 group-hover:opacity-100 transition-opacity"
                        >
                          {showValues[config.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredConfigs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-muted-foreground font-medium italic opacity-50">
                      No discrete system configurations matching the criteria available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-0 overflow-hidden">
          <div className="p-8">
            <DialogHeader className="mb-8">
              <DialogTitle className="text-2xl font-display font-bold">Set Parameter</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1">Create or update global configuration key-values securely.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div className="space-y-2.5">
                <Label htmlFor="key" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Config Key</Label>
                <Input id="key" placeholder="E.G. SUPPORT_EMAIL" required value={formData.key} onChange={e => setFormData({ ...formData, key: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono font-bold" />
              </div>
              
              <div className="space-y-2.5">
                <Label htmlFor="value" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Parameter Value</Label>
                <Input id="value" placeholder="admin@kukufiti.com" required value={formData.value} onChange={e => setFormData({ ...formData, value: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium" />
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="category" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Module Category</Label>
                <Input id="category" placeholder="general" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium text-xs opacity-70" />
              </div>

              <div className="flex items-center space-x-3 p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                <Checkbox id="is_encrypted" checked={formData.is_encrypted} onCheckedChange={(checked) => setFormData({ ...formData, is_encrypted: !!checked })} className="border-amber-500/30 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500" />
                <Label htmlFor="is_encrypted" className="text-xs font-bold text-amber-600/80 leading-snug cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Encrypt this value (mask on display nodes)
                </Label>
              </div>

              <div className="pt-4 flex gap-3">
                 <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} className="rounded-xl flex-1">Abort</Button>
                 <Button type="submit" disabled={mutation.isPending} className="flex-[2] rounded-xl shadow-lg shadow-primary/20 gap-2 font-bold">
                  <Settings2 className="h-4 w-4" />
                  {mutation.isPending ? "Syncing..." : "Commit Change"}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
