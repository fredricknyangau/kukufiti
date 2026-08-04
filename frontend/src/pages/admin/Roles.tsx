import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import api from '@/lib/api';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, ShieldAlert, Trash2, Key, Search } from 'lucide-react';

interface PermissionEntry {
  key: string;
  value: boolean;
}

interface RoleRecord {
  id: string;
  name: string;
  description?: string;
  permissions?: Record<string, boolean>;
  created_at: string;
}

interface RolePayload {
  name: string;
  description: string;
  permissions: Record<string, boolean>;
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unknown error';

export default function Roles() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<PermissionEntry[]>([
    { key: 'manage_users', value: false },
    { key: 'manage_resources', value: false },
    { key: 'view_audit', value: false },
    { key: 'manage_prices', value: false }
  ]);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: roles = [], isLoading } = useQuery<RoleRecord[]>({
    queryKey: ['admin-roles'],
    queryFn: async () => {
      const res = await api.get('/admin/roles');
      return res.data;
    }
  });

  const mutation = useMutation({
    mutationFn: async (payload: RolePayload) => api.post('/admin/roles', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.success("Custom role created successfully");
      setIsOpen(false);
      resetForm();
    },
    onError: (error: unknown) => toast.error(`Operation failed: ${getErrorMessage(error)}`)
  });

  const resetForm = () => {
    setRoleName('');
    setDescription('');
    setPermissions([
      { key: 'manage_users', value: false },
      { key: 'manage_resources', value: false },
      { key: 'view_audit', value: false },
      { key: 'manage_prices', value: false }
    ]);
  };

  const handleTogglePermission = (index: number) => {
    setPermissions(prev => prev.map((p, i) => i === index ? { ...p, value: !p.value } : p));
  };

  const handleAddCustomPermission = () => {
    setPermissions([...permissions, { key: '', value: true }]);
  };

  const handleCustomKeyChange = (index: number, newKey: string) => {
    setPermissions(prev => prev.map((p, i) => i === index ? { ...p, key: newKey } : p));
  };

  const handleRemovePermission = (index: number) => {
    setPermissions(prev => prev.filter((_, i) => i !== index));
  };

  const filteredRoles = roles.filter((r) => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (r.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName) return toast.error("Role name is required");

    // Convert array back to Dictionary Dict[str, bool]
    const permissionDict: { [key: string]: boolean } = {};
    permissions.forEach(p => {
      if (p.key.trim()) permissionDict[p.key.trim()] = p.value;
    });

    mutation.mutate({
      name: roleName.toUpperCase().replace(/\s+/g, '_'),
      description,
      permissions: permissionDict
    });
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Roles & Governance</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Define authorization bounds and mapping access matrices securely across the platform.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-72 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input 
              placeholder="Search roles..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
            />
          </div>
          <Button onClick={() => { resetForm(); setIsOpen(true); }} className="gap-2 rounded-xl shadow-lg shadow-primary/20 h-11 px-6 w-full md:w-auto font-bold uppercase tracking-widest text-[10px]">
            <Plus className="h-4 w-4" /> Define Access Tier
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoles.map((role) => (
            <Card key={role.id} className="group overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md hover:bg-card/70 transition-all duration-300 shadow-xl hover:shadow-primary/5 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <CardHeader className="pb-4 border-b border-white/5 bg-white/5 transition-colors group-hover:bg-primary/5">
                <div className="flex justify-between items-start">
                  <div className="space-y-1.5">
                    <CardTitle className="flex items-center gap-2 text-lg font-display font-bold tracking-tight">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                        <ShieldAlert className="h-4.5 w-4.5" />
                      </div>
                      {role.name}
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-muted-foreground/70 leading-relaxed">
                      {role.description || "No specific duty scope defined for this authority node."}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="space-y-2.5">
                  <Label className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-[0.2em] ml-1">
                    Entitlement Matrix
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(role.permissions || {}).map(([key, val]) => (
                      <div 
                        key={key} 
                        className={`flex items-center px-2 py-0.5 rounded-md border text-[9px] font-mono font-bold tracking-tighter uppercase ${
                          val 
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                            : 'bg-muted/10 text-muted-foreground/30 border-white/5'
                        }`}
                      >
                         {val && <div className="h-1 w-1 rounded-full bg-emerald-500 mr-1.5" />}
                         {key}
                      </div>
                    ))}
                    {Object.keys(role.permissions || {}).length === 0 && (
                      <span className="text-xs text-muted-foreground italic font-medium opacity-50 ml-1">No discrete permissions mapped.</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground/40 font-bold uppercase tracking-widest pt-3 border-t border-white/5">
                  <span>Genesis Log</span>
                  <span>{new Date(role.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredRoles.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-50">
              <div className="h-16 w-16 rounded-full bg-muted/20 flex items-center justify-center">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-muted-foreground font-display font-bold text-lg">No Results Found</p>
                <p className="text-xs text-muted-foreground/70 mt-1 max-w-[200px] font-medium">No roles matching your criteria were found in the index.</p>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-0 overflow-hidden">
          <div className="p-8">
            <DialogHeader className="mb-8">
              <DialogTitle className="text-2xl font-display font-bold">Forge Access Tier</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1">Structure new privilege bounds targeting back-office operational frames.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div className="space-y-2.5">
                <Label htmlFor="role_name" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Authority Identifer</Label>
                <Input id="role_name" placeholder="E.G. REGIONAL_MODERATOR" required value={roleName} onChange={e => setRoleName(e.target.value)} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono font-bold uppercase" />
              </div>
              
              <div className="space-y-2.5">
                <Label htmlFor="desc" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Duty Description</Label>
                <Input id="desc" placeholder="Operational overseer with analytics scope" value={description} onChange={e => setDescription(e.target.value)} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium" />
              </div>

              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex justify-between items-center px-1">
                  <Label className="text-[10px] uppercase font-extrabold text-muted-foreground/50 tracking-[0.15em]">Entitlement Matrix</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={handleAddCustomPermission} className="h-7 text-[10px] font-bold uppercase tracking-wider gap-1.5 hover:bg-primary/10 hover:text-primary transition-colors">
                    <Plus className="h-3 w-3" /> Append Node
                  </Button>
                </div>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                  {permissions.map((p, index) => (
                    <div key={index} className="group flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                      {index < 4 ? (
                        <div className="flex-1 font-mono text-[11px] font-bold pl-2 opacity-70 uppercase tracking-tighter">{p.key}</div>
                      ) : (
                        <Input 
                          value={p.key} 
                          onChange={e => handleCustomKeyChange(index, e.target.value)} 
                          placeholder="unique_key" 
                          className="h-8 text-[11px] flex-1 font-mono bg-transparent border-none focus-visible:ring-0 p-0 pl-2 placeholder:opacity-30"
                        />
                      )}
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleTogglePermission(index)}
                        className={`h-7 px-3 text-[10px] font-extrabold rounded-lg transition-all ${p.value ? 'bg-primary/20 text-primary border-primary/30' : 'bg-background/20 text-muted-foreground/40 border-white/5'}`}
                      >
                        {p.value ? "ACTIVE" : "VOID"}
                      </Button>
                      {index >= 4 && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleRemovePermission(index)} className="h-7 w-7 p-0 text-rose-500/50 hover:text-rose-500 hover:bg-rose-500/10 transition-colors">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                 <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} className="rounded-xl flex-1">Abort</Button>
                 <Button type="submit" disabled={mutation.isPending} className="flex-[2] rounded-xl shadow-lg shadow-primary/20 gap-2">
                  <Key className="h-4 w-4" />
                  <span className="font-bold">{mutation.isPending ? "Constructing..." : "Forge Authority Tier"}</span>
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
