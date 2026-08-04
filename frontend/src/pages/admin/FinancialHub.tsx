import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import api from '@/lib/api';
import { toast } from 'sonner';
import { CreditCard, Ban, Search, Plus, Pencil, Gem, Activity, History, Settings2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

// --- Interfaces ---
interface SubscriptionPlan {
  id: string;
  name: string;
  monthly_price: string;
  yearly_price: string;
  features: string[];
  is_active: boolean;
  show_discount: boolean;
}

interface PlanFormState {
  name: string;
  monthly_price: string;
  yearly_price: string;
  features: string;
  show_discount: boolean;
}

interface PlanPayload {
  name: string;
  monthly_price: string;
  yearly_price: string;
  features: string[];
  show_discount: boolean;
  is_active: boolean;
}

interface UserSubscription {
  id: string;
  user_email: string;
  plan_name: string;
  status: string;
  start_date: string;
  end_date: string;
  mpesa_reference: string;
}

interface TransactionRecord {
  id: string;
  user_email: string;
  plan: string;
  amount: string;
  mpesa_ref: string | null;
  status: string;
}

interface PaginatedResponse<T> {
  items: T[];
  total_pages: number;
}

export default function FinancialHub() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'subscribers' | 'revenue' | 'plans'>('subscribers');
  
  // Shared States
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  
  // Plan States
  const [isPlanDialogOpen, setIsPlanDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [planForm, setPlanForm] = useState<PlanFormState>({ name: '', monthly_price: '', yearly_price: '', features: '', show_discount: true });

  // Transaction States
  const [terminatingSubId, setTerminatingSubId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // --- Queries ---

  // 1. Subscription Plans
  const { data: plans = [] } = useQuery<SubscriptionPlan[]>({
    queryKey: ['admin-subscription-plans'],
    queryFn: async () => {
      const res = await api.get('/admin/plans');
      return res.data;
    }
  });

  // 2. User Subscriptions (Monitoring)
  const { data: subData, isLoading: isSubsLoading } = useQuery<PaginatedResponse<UserSubscription>>({
    queryKey: ['admin-user-subscriptions', page, debouncedSearch],
    queryFn: async () => {
      const res = await api.get(`/admin/subscriptions/all?limit=15&skip=${(page - 1) * 15}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`);
      return res.data;
    },
    enabled: activeTab === 'subscribers'
  });

  // 3. Transactions (Revenue Logs)
  const { data: txData, isLoading: isTxLoading } = useQuery<PaginatedResponse<TransactionRecord>>({
    queryKey: ['admin-transactions', page, debouncedSearch],
    queryFn: async () => {
      const res = await api.get(`/admin/transactions?limit=20&skip=${(page - 1) * 20}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`);
      return res.data;
    },
    enabled: activeTab === 'revenue'
  });

  // --- Mutations ---

  const planMutation = useMutation({
    mutationFn: async (payload: PlanPayload) => {
      if (selectedPlan) {
        return api.patch(`/admin/plans/${selectedPlan.id}`, payload);
      }
      return api.post('/admin/plans', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] });
      toast.success(selectedPlan ? "Plan updated" : "Plan created");
      setIsPlanDialogOpen(false);
      resetPlanForm();
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (subId: string) => api.post(`/admin/subscriptions/${subId}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      toast.success("Subscription terminated successfully");
    }
  });

  // --- Handlers ---

  const resetPlanForm = () => {
    setPlanForm({ name: '', monthly_price: '', yearly_price: '', features: '', show_discount: true });
    setSelectedPlan(null);
  };

  const handleEditPlan = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setPlanForm({
      name: plan.name,
      monthly_price: plan.monthly_price.toString(),
      yearly_price: plan.yearly_price.toString(),
      features: plan.features.join('\n'),
      show_discount: plan.show_discount
    });
    setIsPlanDialogOpen(true);
  };

  const handleCancelSub = (subId: string) => {
    setTerminatingSubId(subId);
  };

  const confirmCancel = () => {
    if (terminatingSubId) {
      cancelMutation.mutate(terminatingSubId);
      setTerminatingSubId(null);
    }
  };

  const truncateRef = (ref: string | null) => {
    if (!ref) return "N/A";
    return ref.length > 10 ? `${ref.substring(0, 10)}...` : ref;
  };

  const subscribers: UserSubscription[] = subData?.items || [];
  const transactions: TransactionRecord[] = txData?.items || [];
  const totalPages = activeTab === 'subscribers' ? (subData?.total_pages || 1) : (txData?.total_pages || 1);

  return (
    <div className="bg-transparent animate-fade-in-up">
      {/* Header Hub */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground flex items-center gap-2">
            <Gem className="h-8 w-8 text-primary" /> Financial Hub
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Consolidated monitoring of subscriptions, revenue throughput, and plan governance.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-72 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              type="search"
              placeholder={`Search ${activeTab}...`}
              className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {activeTab === 'plans' && (
            <Button onClick={() => { resetPlanForm(); setIsPlanDialogOpen(true); }} className="gap-2 rounded-xl shadow-lg shadow-primary/20 h-11 px-6 w-full md:w-auto font-bold uppercase tracking-widest text-[10px]">
              <Plus className="h-4 w-4" /> New Plan Tier
            </Button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-1 p-1 bg-slate-950/20 backdrop-blur-md border border-white/5 rounded-2xl w-fit mb-8 shadow-inner">
        <button
          onClick={() => { setActiveTab('subscribers'); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'subscribers' ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'text-muted-foreground hover:bg-white/5 hover:text-white'}`}
        >
          <Activity className="h-4 w-4" /> Active Subscribers
        </button>
        <button
          onClick={() => { setActiveTab('revenue'); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'revenue' ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'text-muted-foreground hover:bg-white/5 hover:text-white'}`}
        >
          <History className="h-4 w-4" /> Revenue Logs
        </button>
        <button
          onClick={() => { setActiveTab('plans'); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'plans' ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'text-muted-foreground hover:bg-white/5 hover:text-white'}`}
        >
          <Settings2 className="h-4 w-4" /> Plan Tiers
        </button>
      </div>

      {/* Tab Content Cluster */}
      {isSubsLoading || isTxLoading ? (
        <div className="flex items-center justify-center py-24">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          {activeTab === 'subscribers' && (
            <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow className="border-white/5 hover:bg-transparent">
                    <TableHead className="w-[240px] pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Client Identity</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Target Tier</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Deployment State</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Temporal Bounds</TableHead>
                    <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Audit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscribers.map((sub: UserSubscription) => (
                    <TableRow key={sub.id} className="group border-white/5 hover:bg-white/5 transition-colors">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px] border border-primary/20 uppercase">
                            {sub.user_email[0]}
                          </div>
                          <span className="font-bold text-sm tracking-tight text-foreground/90">{sub.user_email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`font-extrabold text-[9px] px-2 py-0.5 rounded-md border-none tracking-widest ${sub.plan_name === 'PROFESSIONAL' || sub.plan_name === 'ENTERPRISE' ? 'bg-violet-500/10 text-violet-500' : 'bg-slate-500/10 text-slate-500'}`}>
                          {sub.plan_name}
                        </Badge>
                      </TableCell>
                      <TableCell>
                         <div className={`flex items-center gap-1.5 px-2.5 py-0.5 w-fit rounded-lg text-[9px] font-bold border-none ${
                            sub.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                          }`}>
                            {sub.status === 'ACTIVE' && <div className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />}
                            {sub.status}
                         </div>
                      </TableCell>
                      <TableCell className="text-[10px] font-bold text-muted-foreground opacity-60 uppercase">
                        {new Date(sub.start_date).toLocaleDateString([], { month: 'short', day: 'numeric' })} – {new Date(sub.end_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <span className="font-mono text-[9px] text-muted-foreground/40">{truncateRef(sub.mpesa_reference)}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {subscribers.length === 0 && (
                     <TableRow>
                       <TableCell colSpan={5} className="text-center py-20 text-muted-foreground font-medium italic opacity-50">
                         No active subscription nodes detected.
                       </TableCell>
                     </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          )}

          {activeTab === 'revenue' && (
            <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow className="border-white/5 hover:bg-transparent">
                    <TableHead className="w-[240px] pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Client Identity</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Tier</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Yield (KES)</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">M-Pesa Reference</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Operational State</TableHead>
                    <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Governance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id} className="group border-white/5 hover:bg-white/5 transition-colors">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px] border border-primary/20 uppercase">
                            {tx.user_email[0]}
                          </div>
                          <span className="font-bold text-sm tracking-tight text-foreground/90">{tx.user_email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`font-extrabold text-[9px] px-2 py-0.5 rounded-md border-none tracking-widest ${tx.plan === 'PROFESSIONAL' || tx.plan === 'ENTERPRISE' ? 'bg-violet-500/10 text-violet-500' : 'bg-slate-500/10 text-slate-500'}`}>
                          {tx.plan}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-500/80">
                          <CreditCard className="h-3 w-3 opacity-50" />
                          {parseFloat(tx.amount).toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-[10px] text-muted-foreground/60 select-all tracking-wider uppercase">
                        {truncateRef(tx.mpesa_ref)}
                      </TableCell>
                      <TableCell>
                        <div className={`flex items-center gap-1.5 px-2.5 py-0.5 w-fit rounded-lg text-[9px] font-bold border-none ${
                          tx.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {tx.status}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        {tx.status === 'ACTIVE' && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-rose-500/50 hover:bg-rose-500/10 hover:text-rose-500 h-8 rounded-xl transition-all opacity-0 group-hover:opacity-100 uppercase tracking-widest text-[9px] font-bold"
                            onClick={() => handleCancelSub(tx.id)}
                            disabled={cancelMutation.isPending}
                          >
                            <Ban className="h-3 w-3 mr-1.5" /> Terminate
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {transactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20 text-muted-foreground font-medium italic opacity-50">
                        No discrete revenue logs detected.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          )}

          {activeTab === 'plans' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
               {plans.map((plan: SubscriptionPlan) => (
                 <Card key={plan.id} className="group p-6 card-premium border-none bg-card/60 backdrop-blur-md flex flex-col justify-between hover:bg-card/70 transition-all shadow-xl">
                   <div className="space-y-4">
                     <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h3 className="font-display font-bold text-lg tracking-tight text-foreground">{plan.name}</h3>
                          <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Subscription Tier</p>
                        </div>
                        <Badge variant={plan.is_active ? "default" : "secondary"} className="h-6 rounded-lg text-[9px] font-bold uppercase tracking-widest border-none">
                          {plan.is_active ? "Live" : "Inactive"}
                        </Badge>
                     </div>
                     <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-white/5 font-mono">
                        <div>
                          <p className="text-[9px] uppercase font-bold text-muted-foreground/60 mb-1">Monthly</p>
                          <p className="text-xl font-bold text-foreground tracking-tighter">KES {parseFloat(plan.monthly_price || "0").toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase font-bold text-muted-foreground/60 mb-1">Yearly</p>
                          <p className="text-xl font-bold text-foreground tracking-tighter">KES {parseFloat(plan.yearly_price || "0").toLocaleString()}</p>
                        </div>
                     </div>
                     <div className="space-y-2">
                        <p className="text-[9px] uppercase font-bold text-muted-foreground/60 tracking-widest">Included Capabilities</p>
                        <div className="flex flex-wrap gap-1.5">
                          {plan.features.map((f, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md bg-primary/5 border border-primary/10 text-[9px] font-bold text-primary/80 uppercase">
                              {f}
                            </span>
                          ))}
                        </div>
                     </div>
                   </div>
                   <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleEditPlan(plan)}
                    className="mt-6 w-full rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-bold uppercase tracking-widest text-[9px] h-10 transition-all"
                   >
                     <Pencil className="h-3.5 w-3.5 mr-2" /> Modify Tier Parameters
                   </Button>
                 </Card>
               ))}
            </div>
          )}

          {activeTab !== 'plans' && totalPages > 1 && (
            <Pagination className="mt-8 justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); setPage(p => Math.max(1, p - 1)); }}
                    className={page === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                <PaginationItem>
                  <span className="text-sm font-bold px-4 text-muted-foreground">Node {page} of {totalPages}</span>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); setPage(p => Math.min(totalPages, p + 1)); }}
                    className={page === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}

      {/* Plan Management Dialog */}
      <Dialog open={isPlanDialogOpen} onOpenChange={setIsPlanDialogOpen}>
        <DialogContent className="max-w-md bg-card/90 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-0 overflow-hidden font-sans">
          <div className="p-8">
            <DialogHeader className="mb-8 text-center">
              <DialogTitle className="text-2xl font-display font-bold">
                {selectedPlan ? 'Modify Tier Node' : 'Genesis Subscription Tier'}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1 font-medium">Structure discrete subscription bounds and value clusters.</DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                planMutation.mutate({
                  ...planForm,
                  features: planForm.features.split('\n').filter((feature) => feature.trim()),
                  is_active: true,
                });
              }}
              className="space-y-5"
            >
              <div className="space-y-2">
                <Label htmlFor="plan_name" className="text-xs font-bold uppercase tracking-widest opacity-60 ml-1">Tier Identity</Label>
                <Input id="plan_name" value={planForm.name} onChange={e => setPlanForm({ ...planForm, name: e.target.value })} required className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 font-bold uppercase tracking-widest" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="m_price" className="text-xs font-bold uppercase tracking-widest opacity-60 ml-1">Monthly Yield (KES)</Label>
                  <Input type="text" id="m_price" value={planForm.monthly_price} onChange={e => setPlanForm({ ...planForm, monthly_price: e.target.value })} required className="h-11 rounded-xl bg-background/50 border-white/5 font-mono font-bold" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="y_price" className="text-xs font-bold uppercase tracking-widest opacity-60 ml-1">Yearly Yield (KES)</Label>
                  <Input type="text" id="y_price" value={planForm.yearly_price} onChange={e => setPlanForm({ ...planForm, yearly_price: e.target.value })} required className="h-11 rounded-xl bg-background/50 border-white/5 font-mono font-bold" />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                <div className="space-y-0.5">
                  <Label className="text-sm font-bold">Marketing Discount</Label>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Display 'Save %' badge on pricing</p>
                </div>
                <Switch 
                  checked={planForm.show_discount} 
                  onCheckedChange={(checked: boolean) => setPlanForm({ ...planForm, show_discount: checked })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="features" className="text-xs font-bold uppercase tracking-widest opacity-60 ml-1">Capability Matrix (Newline Separated)</Label>
                <Textarea id="features" value={planForm.features} onChange={e => setPlanForm({ ...planForm, features: e.target.value })} rows={4} className="rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 text-xs font-medium leading-relaxed" />
              </div>
              <div className="pt-4 flex gap-3">
                 <Button type="button" variant="ghost" onClick={() => setIsPlanDialogOpen(false)} className="rounded-xl flex-1 font-bold">Abort</Button>
                 <Button type="submit" disabled={planMutation.isPending} className="flex-[2] rounded-xl shadow-lg shadow-primary/20 font-bold uppercase tracking-widest text-[10px] h-11">
                  {planMutation.isPending ? "Syncing..." : "Commit Tier"}
                 </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Decommission Dialog */}
      <Dialog open={!!terminatingSubId} onOpenChange={() => setTerminatingSubId(null)}>
        <DialogContent className="max-w-md bg-card/90 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-8 font-sans">
          <DialogHeader>
            <div className="h-14 w-14 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500 border border-rose-500/20 mb-4 mx-auto scale-110">
              <Ban className="h-8 w-8" />
            </div>
            <DialogTitle className="text-2xl font-display font-bold text-center">Terminate Service?</DialogTitle>
            <DialogDescription className="text-center text-muted-foreground/80 font-medium">
              This will immediately revoke the user's access to premium modules. This operation is recorded in the system audit logs. Are you sure?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 mt-8">
            <Button 
              variant="destructive" 
              className="h-12 rounded-xl text-sm font-bold shadow-lg shadow-rose-500/20 uppercase tracking-widest text-[10px]"
              onClick={confirmCancel}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? "Terminating..." : "Confirm Termination"}
            </Button>
            <Button 
              variant="ghost" 
              className="h-12 rounded-xl text-sm font-bold opacity-60 hover:opacity-100"
              onClick={() => setTerminatingSubId(null)}
            >
              Abort Operation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
