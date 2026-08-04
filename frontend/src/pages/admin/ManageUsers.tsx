import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import api from '@/lib/api';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { UserCog, Search } from 'lucide-react';
import { useEffect } from 'react';

type UserRole = 'ADMIN' | 'MANAGER' | 'FARMER';
type PlanType = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
type SubscriptionStatus = 'ACTIVE' | 'PENDING' | 'CANCELLED' | 'EXPIRED';

interface AdminUser {
  id: string;
  email: string;
  role?: UserRole;
  is_active?: boolean;
}

interface UsersResponse {
  items: AdminUser[];
  total_pages: number;
}

interface UserUpdatePayload {
  role: UserRole;
  is_active: boolean;
}

interface UserSubscriptionPayload {
  plan_type: PlanType;
  end_date: string | null;
  amount: string;
  status: SubscriptionStatus;
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unknown error';

export default function ManageUsers() {
  const queryClient = useQueryClient();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPlanOpen, setIsPlanOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<UserRole>('FARMER');
  const [isActive, setIsActive] = useState(true);
  const [planType, setPlanType] = useState<PlanType>('STARTER');
  
  // Bulk State
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [isBulkPlanOpen, setIsBulkPlanOpen] = useState(false);
  const [isBulkSuspendOpen, setIsBulkSuspendOpen] = useState(false);
  const [bulkPlanType, setBulkPlanType] = useState<PlanType>('STARTER');
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [overrideAmount, setOverrideAmount] = useState('0');
  const [overrideStatus, setOverrideStatus] = useState<SubscriptionStatus>('ACTIVE');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // reset page on search change
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch users
  const { data: usersData, isLoading } = useQuery<UsersResponse>({
    queryKey: ['admin-users', page, debouncedSearch],
    queryFn: async () => {
      const res = await api.get(`/admin/users?limit=20&skip=${(page - 1) * 20}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`);
      return res.data;
    }
  });

  const users = usersData?.items || [];
  const totalPages = usersData?.total_pages || 1;

  // Update user Mutation
  const updateMutation = useMutation({
    mutationFn: async (payload: UserUpdatePayload) => api.put(`/admin/users/${selectedUser?.id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success("User updated successfully");
      setIsEditOpen(false);
    },
    onError: (error: unknown) => toast.error(`Error: ${getErrorMessage(error)}`)
  });

  // Assign plan Mutation
  const planMutation = useMutation({
    mutationFn: async (payload: UserSubscriptionPayload) => api.put(`/admin/users/${selectedUser?.id}/subscription`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success("Subscription updated with manual override");
      setIsPlanOpen(false);
    },
    onError: (error: unknown) => toast.error(`Error: ${getErrorMessage(error)}`)
  });

  const handleEditPrompt = (user: AdminUser) => {
    setSelectedUser(user);
    setRole(user.role || 'FARMER');
    setIsActive(user.is_active ?? true);
    setIsEditOpen(true);
  };

  const handlePlanPrompt = (user: AdminUser) => {
    setSelectedUser(user);
    // Try to find current active sub to pre-fill? Simple for now:
    setPlanType('STARTER');
    setExpiryDate('');
    setOverrideAmount('0');
    setOverrideStatus('ACTIVE');
    setIsPlanOpen(true);
  };

  const submitUpdate = () => {
    updateMutation.mutate({ role, is_active: isActive });
  };

  const submitPlan = () => {
    planMutation.mutate({ 
      plan_type: planType,
      end_date: expiryDate ? new Date(expiryDate).toISOString() : null,
      amount: overrideAmount,
      status: overrideStatus
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(new Set(users.map((u) => u.id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  const handleSelectUser = (id: string, checked: boolean) => {
    const newSet = new Set(selectedUsers);
    if (checked) newSet.add(id);
    else newSet.delete(id);
    setSelectedUsers(newSet);
  };

  const submitBulkPlan = async () => {
    setBulkUpdating(true);
    try {
      await Promise.all(
        Array.from(selectedUsers).map(id => api.put(`/admin/users/${id}/subscription`, { plan_type: bulkPlanType }))
      );
      toast.success(`Successfully assigned ${bulkPlanType} plan to ${selectedUsers.size} users.`);
      setIsBulkPlanOpen(false);
      setSelectedUsers(new Set());
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (error: unknown) {
      toast.error(`Bulk operation failed: ${getErrorMessage(error)}`);
    } finally {
      setBulkUpdating(false);
    }
  };

  const submitBulkSuspend = async () => {
    setBulkUpdating(true);
    try {
      await Promise.all(
        Array.from(selectedUsers).map(id => api.put(`/admin/users/${id}`, { is_active: false }))
      );
      toast.success(`Successfully suspended ${selectedUsers.size} accounts.`);
      setIsBulkSuspendOpen(false);
      setSelectedUsers(new Set());
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (error: unknown) {
      toast.error(`Bulk operation failed: ${getErrorMessage(error)}`);
    } finally {
      setBulkUpdating(false);
    }
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">User Management</h1>
          <p className="text-muted-foreground mt-1">Control access levels and monitor system participants.</p>
        </div>
        <div className="relative w-full md:w-80 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            type="search"
            placeholder="Search email or name..."
            className="pl-10 shadow-sm h-11 rounded-2xl bg-card/60 backdrop-blur-md border-white/10 focus-visible:ring-primary/20 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {selectedUsers.size > 0 && (
        <div className="flex items-center gap-4 bg-primary/10 backdrop-blur-md border border-primary/20 p-4 rounded-2xl mb-6 shadow-lg shadow-primary/5 animate-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary text-primary-foreground px-3 py-1 rounded-lg font-bold">{selectedUsers.size}</Badge>
            <span className="text-sm font-semibold text-primary">Farmers Selected</span>
          </div>
          <div className="flex-1"></div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="rounded-xl border-primary/20 hover:bg-primary/10 text-primary" onClick={() => setIsBulkPlanOpen(true)}>Assign Bulk Plan</Button>
            <Button size="sm" variant="destructive" className="rounded-xl shadow-lg shadow-destructive/10" onClick={() => setIsBulkSuspendOpen(true)}>Suspend Accounts</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="border-white/5">
                <TableHead className="w-[60px] pl-6">
                  <Checkbox 
                    checked={selectedUsers.size > 0 && selectedUsers.size === users.length}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all current users"
                    className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Email Identity</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Access Level</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Status</TableHead>
                <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Administrative Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} className={`${selectedUsers.has(user.id) ? 'bg-primary/5' : 'hover:bg-white/5'} border-white/5 transition-colors`}>
                  <TableCell className="pl-6">
                    <Checkbox 
                      checked={selectedUsers.has(user.id)}
                      onCheckedChange={(c) => handleSelectUser(user.id, c === true)}
                      className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                  </TableCell>
                  <TableCell className="font-semibold text-sm py-4">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`font-bold text-[10px] px-2 py-0.5 rounded-md border-none ${user.role === 'ADMIN' ? 'bg-violet-500/10 text-violet-500' : 'bg-slate-500/10 text-slate-500'}`}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.is_active ? (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 w-fit rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-bold">
                        <div className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
                        ACTIVE
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 w-fit rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-bold">
                        SUSPENDED
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right pr-6 space-x-1">
                    <Button variant="ghost" size="sm" className="h-8 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => handleEditPrompt(user)}>
                      <UserCog className="h-3.5 w-3.5 mr-1.5" /> Authority
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 rounded-lg hover:bg-blue-500/10 hover:text-blue-500 transition-colors" onClick={() => handlePlanPrompt(user)}>
                      Subscription
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-20 text-muted-foreground font-medium">No system users found matching your criteria.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      {users.length > 0 && !isLoading && (
        <Pagination className="mt-4 justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                href="#" 
                onClick={(e) => { e.preventDefault(); if(page > 1) setPage(page - 1); }}
                className={page <= 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            <PaginationItem>
              <span className="text-sm text-muted-foreground px-4">Page {page} of {totalPages}</span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext 
                href="#" 
                onClick={(e) => { e.preventDefault(); if(page < totalPages) setPage(page + 1); }}
                className={page >= totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Edit User Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold">Update Authority</DialogTitle>
            <DialogDescription className="text-muted-foreground">Adjust access levels and status for <span className="text-foreground font-semibold">{selectedUser?.email}</span>.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-6 font-sans">
            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-wider opacity-70">System Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                  <SelectItem value="ADMIN">System Administrator</SelectItem>
                  <SelectItem value="MANAGER">Operations Manager</SelectItem>
                  <SelectItem value="FARMER">Authorized Farmer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-wider opacity-70">Account Status</Label>
              <Select value={isActive ? 'true' : 'false'} onValueChange={(v) => setIsActive(v === 'true')}>
                <SelectTrigger className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                  <SelectItem value="true">Active & Verified</SelectItem>
                  <SelectItem value="false">Suspended / Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-3">
            <Button variant="ghost" onClick={() => setIsEditOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={submitUpdate} disabled={updateMutation.isPending} className="rounded-xl px-8 shadow-lg shadow-primary/20">
              {updateMutation.isPending ? "Updating..." : "Commit Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan Assignment Modal */}
      <Dialog open={isPlanOpen} onOpenChange={setIsPlanOpen}>
        <DialogContent className="bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold">Manual Subscription Override</DialogTitle>
            <DialogDescription className="text-muted-foreground mt-1">Directly modify user's commercial status and temporal access cluster.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4 font-sans">
             <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-[10px] font-bold uppercase tracking-widest opacity-60 ml-1">Assigned Tier</Label>
                 <Select value={planType} onValueChange={setPlanType}>
                   <SelectTrigger className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-bold">
                     <SelectValue />
                   </SelectTrigger>
                   <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                     <SelectItem value="STARTER">Starter Plan</SelectItem>
                     <SelectItem value="PROFESSIONAL">Professional Tier</SelectItem>
                     <SelectItem value="ENTERPRISE">Enterprise Solutions</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
               <div className="space-y-2">
                 <Label className="text-[10px] font-bold uppercase tracking-widest opacity-60 ml-1">Lifecycle Status</Label>
                 <Select value={overrideStatus} onValueChange={setOverrideStatus}>
                   <SelectTrigger className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-bold">
                     <SelectValue />
                   </SelectTrigger>
                   <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                     <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                     <SelectItem value="EXPIRED">EXPIRED</SelectItem>
                     <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-[10px] font-bold uppercase tracking-widest opacity-60 ml-1">Manual Expiry Date</Label>
                 <Input 
                   type="datetime-local" 
                   value={expiryDate} 
                   onChange={(e) => setExpiryDate(e.target.value)}
                   className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono text-xs"
                 />
               </div>
               <div className="space-y-2">
                 <Label className="text-[10px] font-bold uppercase tracking-widest opacity-60 ml-1">Fiscal Override (KSH)</Label>
                 <Input 
                    type="number"
                    value={overrideAmount}
                    onChange={(e) => setOverrideAmount(e.target.value)}
                    className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-mono"
                 />
               </div>
             </div>

             <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10">
               <p className="text-[10px] font-medium text-amber-500/80 leading-relaxed uppercase tracking-widest">
                 Caution: This operation bypasses fiscal processing and establishes direct state persistence. Manual overrides are indexed in security audit logs.
               </p>
             </div>
          </div>
          <DialogFooter className="gap-3">
            <Button variant="ghost" onClick={() => setIsPlanOpen(false)} className="rounded-xl px-6">Abort</Button>
            <Button onClick={submitPlan} disabled={planMutation.isPending} className="rounded-xl px-10 shadow-lg shadow-primary/20 font-bold uppercase tracking-widest text-[10px]">
               {planMutation.isPending ? "Syncing Logic..." : "Commit Override"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Plan Modal */}
      <Dialog open={isBulkPlanOpen} onOpenChange={setIsBulkPlanOpen}>
        <DialogContent className="bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold text-gradient-primary">Bulk Deployment</DialogTitle>
            <DialogDescription>Assigning a new subscription tier to <span className="text-primary font-bold">{selectedUsers.size}</span> selected identities.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-6 font-sans">
             <div className="space-y-3">
               <Label className="text-xs font-bold uppercase tracking-wider opacity-70">Target Tier</Label>
               <Select value={bulkPlanType} onValueChange={setBulkPlanType}>
                 <SelectTrigger className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all">
                   <SelectValue />
                 </SelectTrigger>
                 <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                   <SelectItem value="STARTER">Starter Plan</SelectItem>
                   <SelectItem value="PROFESSIONAL">Professional Tier</SelectItem>
                   <SelectItem value="ENTERPRISE">Enterprise Solutions</SelectItem>
                 </SelectContent>
               </Select>
             </div>
          </div>
          <DialogFooter className="gap-3">
            <Button variant="ghost" onClick={() => setIsBulkPlanOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={submitBulkPlan} disabled={bulkUpdating} className="rounded-xl px-8 shadow-lg shadow-primary/20">
               {bulkUpdating ? "Processing Network..." : "Apply Bulk Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Suspend Modal */}
      <Dialog open={isBulkSuspendOpen} onOpenChange={setIsBulkSuspendOpen}>
        <DialogContent className="bg-card/80 backdrop-blur-xl border-rose-500/20 rounded-3xl shadow-2xl shadow-rose-500/10">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold text-rose-500 underline decoration-rose-500/30 underline-offset-8">Critical Warning</DialogTitle>
          </DialogHeader>
          <div className="py-6">
            <p className="text-sm font-sans leading-relaxed text-muted-foreground">
              You are initiating a bulk suspension for <span className="text-rose-500 font-bold">{selectedUsers.size}</span> accounts. This action will immediately terminate all active sessions and block system access.
            </p>
            <div className="mt-6 p-4 bg-rose-500/5 rounded-2xl border border-rose-500/10 flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest">Action Requires Confirmation</span>
            </div>
          </div>
          <DialogFooter className="gap-3 sm:justify-between">
            <Button variant="outline" onClick={() => setIsBulkSuspendOpen(false)} className="rounded-xl border-white/5 bg-background/50">Keep Accounts Active</Button>
            <Button variant="destructive" onClick={submitBulkSuspend} disabled={bulkUpdating} className="rounded-xl shadow-lg shadow-destructive/20 px-8">
               {bulkUpdating ? "Suspending..." : "Confirm Mass Suspension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
