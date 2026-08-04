import { useQuery } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import api from '@/lib/api';
import { toast } from 'sonner';
import { Download, Terminal, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface AuditLog {
  timestamp: string;
  action: string;
  user_email?: string;
  resource_type?: string;
  ip_address?: string;
  details?: unknown;
}

interface AuditLogsResponse {
  items: AuditLog[];
  total_pages: number;
}

export default function AuditLogs() {
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: logsData, isLoading } = useQuery<AuditLogsResponse>({
    queryKey: ['admin-audit-logs', page, debouncedSearch],
    queryFn: async () => {
      const res = await api.get(`/admin/audit-logs?limit=50&skip=${(page - 1) * 50}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`);
      return res.data;
    }
  });

  const logs = logsData?.items || [];
  const totalPages = logsData?.total_pages || 1;

  const handleExport = () => {
    setExporting(true);
    try {
      if (logs.length === 0) {
        toast.warning("No logs to export");
        return;
      }
      
      const headers = ['Timestamp', 'Action', 'User Email', 'Resource', 'IP Address', 'Details'];
      const csvContent = [
        headers.join(','),
        ...logs.map((log) => [
          log.timestamp,
          log.action,
          log.user_email || 'System',
          log.resource_type || '',
          log.ip_address || 'N/A',
          `"${(log.details ? JSON.stringify(log.details) : '').replace(/"/g, '""')}"`
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success("Audit logs exported successfully");
    } catch {
      toast.error("Failed to export logs");
    } finally {
      setExporting(false);
    }
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes('DELETE')) return 'bg-red-500/10 text-red-600 border-red-500/20';
    if (action.includes('UPDATE')) return 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400';
    if (action.includes('CREATE')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400';
    return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  };

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">System Audit Logs</h1>
          <p className="text-muted-foreground mt-1 text-sm">Review system-wide continuous state modifications and security events.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative group min-w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              type="search"
              placeholder="Search user, action, resource..."
              className="pl-9 h-11 rounded-xl bg-card/40 backdrop-blur-md border-white/5 focus:ring-primary/20 transition-all text-sm font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button 
            variant="outline" 
            onClick={handleExport} 
            disabled={exporting || logs.length === 0}
            className="rounded-2xl h-11 px-6 border-white/10 bg-card/40 backdrop-blur-md hover:bg-white/5 transition-all gap-2 shadow-lg shadow-black/5"
          >
            <Download className="h-4 w-4" />
            <span className="font-bold text-xs uppercase tracking-widest">{exporting ? "Syncing..." : "Export CSV"}</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md">
          <Table>
            <TableHeader className="bg-muted/10">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="w-[180px] pl-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Temporal Node</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Action Scope</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Subject Identity</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Resource Cluster</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Network Origin</TableHead>
                <TableHead className="pr-6 text-[10px] uppercase tracking-widest font-bold opacity-70">Operation Manifest</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log, index: number) => (
                <TableRow key={index} className="group border-white/5 hover:bg-white/5 transition-colors">
                  <TableCell className="pl-6 py-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-mono font-bold text-muted-foreground">
                        {new Date(log.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground opacity-50 uppercase">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className={`px-2 py-0.5 rounded-md border text-[9px] font-mono font-bold w-fit uppercase tracking-tighter ${getActionBadgeColor(log.action)}`}>
                      {log.action}
                    </div>
                  </TableCell>
                  <TableCell className="font-bold text-sm tracking-tight">
                    {log.user_email || "SYSTEM_DAEMON"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 border border-primary/20 rounded-lg w-fit">
                      <Terminal className="h-3.5 w-3.5 text-primary" />
                      <span className="text-[10px] font-bold text-primary/80 truncate max-w-[120px] uppercase tracking-tight">{log.resource_type}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-[10px] text-muted-foreground opacity-70">
                    {log.ip_address || "LOCAL_EXEC"}
                  </TableCell>
                  <TableCell className="pr-6 max-w-[300px] truncate text-[11px] font-medium text-muted-foreground/80 leading-relaxed" title={log.details ? JSON.stringify(log.details) : ''}>
                    {log.details ? JSON.stringify(log.details) : "VOID_PARAMS"}
                  </TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20 text-muted-foreground font-medium">
                    No discrete audit signatures detected.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      {logs.length > 0 && !isLoading && (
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

    </div>
  );
}
