import { useState } from 'react';
import type { ComponentType } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Search, BookOpen, Syringe, AlertTriangle, Wheat, GraduationCap } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type ResourceCategory = 'General' | 'Health' | 'Nutrition' | 'Management';
type ResourceIcon = 'bookOpen' | 'syringe' | 'alertTriangle' | 'wheat' | 'graduationCap';

interface ResourceItem {
  id: string;
  title: string;
  description?: string;
  content: string;
  category: ResourceCategory;
  icon?: ResourceIcon;
}

interface ResourceFormData {
  title: string;
  description: string;
  content: string;
  category: ResourceCategory;
  icon: ResourceIcon;
}

const DEFAULT_FORM_DATA: ResourceFormData = {
  title: '',
  description: '',
  content: '',
  category: 'General',
  icon: 'bookOpen',
};

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unknown error';

export default function ManageResources() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceItem | null>(null);
  const [formData, setFormData] = useState<ResourceFormData>(DEFAULT_FORM_DATA);
  const [searchQuery, setSearchQuery] = useState("");

  const ICON_MAP: Record<ResourceIcon, ComponentType<{ className?: string }>> = {
    bookOpen: BookOpen,
    syringe: Syringe,
    alertTriangle: AlertTriangle,
    wheat: Wheat,
    graduationCap: GraduationCap
  };

  const CATEGORY_STYLES: Record<string, string> = {
    General: "bg-slate-500/10 text-slate-500 border-slate-500/20",
    Health: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    Nutrition: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    Management: "bg-primary/10 text-primary border-primary/20",
  };

  // Fetch
  const { data: resources = [], isLoading } = useQuery<ResourceItem[]>({
    queryKey: ['resources'],
    queryFn: async () => {
      const res = await api.get('/resources');
      return res.data;
    },
    refetchInterval: 10000, // Sync timer
  });


  // Create/Update Mutation
  const mutation = useMutation({
    mutationFn: async (payload: ResourceFormData) => {
      if (selectedResource) {
        return api.put(`/resources/${selectedResource.id}`, payload);
      }
      return api.post('/resources', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      toast.success(selectedResource ? "Resource updated" : "Resource created");
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: unknown) => toast.error(`Error: ${getErrorMessage(error)}`)
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/resources/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      toast.success("Resource deleted");
      setIsDeleteOpen(false);
    }
  });

  const resetForm = () => {
    setFormData(DEFAULT_FORM_DATA);
    setSelectedResource(null);
  };

  const handleEdit = (resource: ResourceItem) => {
    setSelectedResource(resource);
    setFormData({
      title: resource.title || '',
      description: resource.description || '',
      content: resource.content || '',
      category: resource.category || 'General',
      icon: resource.icon || 'bookOpen'
    });
    setIsDialogOpen(true);
  };

  const handleDeletePrompt = (resource: ResourceItem) => {
    setSelectedResource(resource);
    setIsDeleteOpen(true);
  };

  const filteredResources = resources.filter((res) => 
    res.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (res.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Guides & Resources</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Curate educational content and operational guides for the ecosystem.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-72 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input 
              placeholder="Search guides..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
            />
          </div>
          <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2 rounded-xl shadow-lg shadow-primary/20 h-11 px-6 w-full md:w-auto font-bold uppercase tracking-widest text-[10px]">
            <Plus className="h-4 w-4" /> Genesis Node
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
                <TableHead className="pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Knowledge Asset</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Taxonomy</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Executive Summary</TableHead>
                <TableHead className="text-right pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Operations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResources.map((res) => {
                const Icon = ICON_MAP[res.icon] || BookOpen;
                return (
                  <TableRow key={res.id} className="group border-white/5 hover:bg-white/5 transition-colors">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/5">
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <div className="font-bold text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">
                          {res.title}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={`px-2.5 py-0.5 rounded-lg border text-[9px] font-bold w-fit uppercase tracking-wider ${CATEGORY_STYLES[res.category] || CATEGORY_STYLES.General}`}>
                        {res.category}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md truncate text-xs text-muted-foreground/80 font-medium leading-relaxed">
                      {res.description || <span className="opacity-30 italic">No summary provided</span>}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all translate-x-1 group-hover:translate-x-0">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(res)} className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary transition-all">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-rose-500/50 hover:text-rose-500 hover:bg-rose-500/10 transition-all" onClick={() => handleDeletePrompt(res)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filteredResources.length === 0 && (
                 <TableRow>
                   <TableCell colSpan={4} className="text-center py-20 text-muted-foreground font-medium italic opacity-50">
                     No educational resources matching the criteria were found in this cluster.
                   </TableCell>
                 </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl bg-card/80 backdrop-blur-xl border-white/10 rounded-3xl shadow-2xl p-0 overflow-hidden">
          <div className="p-8">
            <DialogHeader className="mb-8">
              <DialogTitle className="text-2xl font-display font-bold">
                {selectedResource ? 'Refine Resource Node' : 'Genesis Resource'}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1">Structure new educational guides or modify existing knowledge assets.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <Label htmlFor="title" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Asset Title</Label>
                  <Input id="title" placeholder="E.G. ND Vaccination Protocol" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-bold" />
                </div>
                <div className="space-y-2.5">
                  <Label htmlFor="description" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Executive Summary</Label>
                  <Input id="description" placeholder="Brief overview for the card list..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="h-11 rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all font-medium" />
                </div>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="content" className="text-xs font-bold uppercase tracking-wider opacity-70 ml-1">Knowledge Content (Markdown Compatible)</Label>
                <Textarea id="content" placeholder="Detailed instructions and data cluster information..." value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} required rows={6} className="rounded-xl bg-background/50 border-white/5 focus:ring-primary/20 transition-all resize-none font-medium leading-relaxed" />
              </div>

              <div className="grid grid-cols-2 gap-6 p-4 rounded-2xl bg-white/5 border border-white/5">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-50 ml-1">Classification Cluster</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger className="h-10 rounded-xl bg-background/40 border-white/10 font-bold text-xs uppercase tracking-tighter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                      <SelectItem value="General">General</SelectItem>
                      <SelectItem value="Health">Health</SelectItem>
                      <SelectItem value="Nutrition">Nutrition</SelectItem>
                      <SelectItem value="Management">Management</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-50 ml-1">Visual Signifier</Label>
                  <Select value={formData.icon} onValueChange={(v) => setFormData({ ...formData, icon: v })}>
                    <SelectTrigger className="h-10 rounded-xl bg-background/40 border-white/10 font-bold text-xs uppercase tracking-tighter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card/90 backdrop-blur-xl border-white/10 rounded-xl">
                      <SelectItem value="bookOpen">Core Curriculum</SelectItem>
                      <SelectItem value="syringe">Biosecurity/Medical</SelectItem>
                      <SelectItem value="alertTriangle">Security Protocol</SelectItem>
                      <SelectItem value="wheat">Nutrition/Feed</SelectItem>
                      <SelectItem value="graduationCap">Operational Mastery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                 <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)} className="rounded-xl flex-1">Abort</Button>
                 <Button type="submit" disabled={mutation.isPending} className="flex-[2] rounded-xl shadow-lg shadow-primary/20 gap-2 font-bold uppercase tracking-widest text-xs h-11">
                  <Plus className="h-4 w-4" />
                  {mutation.isPending ? "Syncing..." : (selectedResource ? "Commit Updates" : "Genesis Resource")}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="max-w-md bg-card/80 backdrop-blur-xl border-rose-500/20 rounded-3xl shadow-2xl p-0 overflow-hidden font-sans">
          <div className="p-8">
            <DialogHeader className="mb-6">
              <div className="h-12 w-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-4 scale-110">
                <Trash2 className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-display font-bold text-rose-500">Purge Resource Asset?</DialogTitle>
              <DialogDescription className="text-muted-foreground/70 font-medium">
                This operation will permanently decommission the resource node: <span className="text-foreground font-bold italic underline">{selectedResource?.title}</span>. This state modification is irreversible.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={() => setIsDeleteOpen(false)} className="rounded-xl flex-1 font-bold">Abort</Button>
              <Button variant="destructive" onClick={() => deleteMutation.mutate(selectedResource.id)} disabled={deleteMutation.isPending} className="rounded-xl flex-1 shadow-lg shadow-rose-500/20 font-bold uppercase tracking-widest text-[10px] h-11">
                {deleteMutation.isPending ? "Purging..." : "Confirm Purge"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
