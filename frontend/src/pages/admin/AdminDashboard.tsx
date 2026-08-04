import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from '@/lib/api';
import { Users, FileText, DollarSign, Gem, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

interface DashboardStats {
  total_users?: number;
  users_growth_percent?: number;
  active_users?: number;
  total_flocks?: number;
  active_flocks?: number;
  active_subs?: number;
  mrr?: number;
  users_by_plan?: Record<string, number>;
}

interface DashboardTransaction {
  id: string;
  date: string;
  amount?: number | string;
  status?: string;
  user_email?: string;
  plan?: string;
}

interface RevenueChartPoint {
  name: string;
  revenue: number;
}

interface AggregateChartPoint {
  date: string;
  total_revenue?: number;
  total_expenses?: number;
}

interface DashboardPlan {
  id: string;
  plan_type: string;
  name: string;
  monthly_price?: string;
  description?: string;
  features: string[];
}



export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({});
  const [transactions, setTransactions] = useState<DashboardTransaction[]>([]);
  const [chartData, setChartData] = useState<RevenueChartPoint[]>([]);
  const [aggregateData, setAggregateData] = useState<AggregateChartPoint[]>([]);
  const [plans, setPlans] = useState<DashboardPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, transRes, aggRes, plansRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/transactions?limit=100'),
          api.get('/admin/analytics/aggregate'),
          api.get('/admin/plans')
        ]);
        setStats(statsRes.data);
        setAggregateData(aggRes.data || []);
        setPlans(plansRes.data || []);
        const txArray: DashboardTransaction[] = transRes.data.items || transRes.data;
        setTransactions(txArray);
        
        // Aggregate Chart Data
        const aggregated = txArray.reduce<Record<string, number>>((acc, tx) => {
          const date = new Date(tx.date).toLocaleDateString('en-KE', { day: '2-digit', month: 'short' });
          acc[date] = (acc[date] || 0) + Number(tx.amount || 0);
          return acc;
        }, {});
        
        const formatted: RevenueChartPoint[] = Object.entries(aggregated).map(([name, value]) => ({ name, revenue: value }));
        setChartData(formatted);

      } catch (error) {
        console.error("Dashboard Load Error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);


  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading dashboards...</div>;
  }

  return (
    <div className="bg-transparent animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1">Real-time snapshots of the KukuFiti ecosystem.</p>
        </div>
        <div className="flex items-center gap-3 bg-card/40 backdrop-blur-md border border-white/10 p-2 rounded-2xl">
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-bold border border-emerald-500/20">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            API: ONLINE
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-bold border border-emerald-500/20">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            DB: ACTIVE
          </div>
        </div>
      </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="card-premium border-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Total Users</CardTitle>
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                <Users className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div className="text-3xl font-bold">{stats.total_users ?? 0}</div>
                {stats.users_growth_percent !== undefined && (
                  <Badge variant="outline" className={`text-[10px] h-5 px-1 ${stats.users_growth_percent >= 0 ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'}`}>
                    {stats.users_growth_percent >= 0 ? '+' : ''}{stats.users_growth_percent}%
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2 font-medium">{stats.active_users ?? 0} currently active</p>
            </CardContent>
          </Card>

          <Card className="card-premium border-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Inventory Flocks</CardTitle>
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                <FileText className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.total_flocks ?? 0}</div>
              <p className="text-xs text-muted-foreground mt-2 font-medium">{stats.active_flocks ?? 0} active cycles</p>
            </CardContent>
          </Card>

          <Card className="card-premium border-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Active Subs</CardTitle>
              <div className="h-8 w-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-500 border border-violet-500/20">
                <Gem className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.active_subs ?? 0}</div>
              <p className="text-xs text-muted-foreground mt-2 font-medium">Monthly recurring base</p>
            </CardContent>
          </Card>

          <Card className="card-premium border-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Est. MRR</CardTitle>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                <DollarSign className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(stats.mrr || 0))}
              </div>
              <p className="text-xs text-muted-foreground mt-2 font-medium">Projected monthly yield</p>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Charts Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7 mb-8">
          <Card className="lg:col-span-4 card-premium border-none">
          <CardHeader>
            <CardTitle className="text-xl font-bold">Revenue Trends</CardTitle>
            <CardDescription>Aggregate subscription performance over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] pt-4">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22C55E" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="currentColor" className="text-muted-foreground/40" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="currentColor" className="text-muted-foreground/40" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(value) => `Ksh ${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(8px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    formatter={(value) => [`Ksh ${value}`, 'Revenue']} 
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#22C55E" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No data for display trends.</div>
            )}
          </CardContent>
        </Card>

        {/* Plan Distribution Chart */}
        <Card className="lg:col-span-3 card-premium border-none">
          <CardHeader>
            <CardTitle className="text-xl font-bold">Subscribers by Plan</CardTitle>
            <CardDescription>Market share per subscription tier</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {Object.keys(stats.users_by_plan || {}).length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={Object.entries(stats.users_by_plan || {}).map(([name, value]) => ({ name, value }))}
                    cx="50%" cy="50%" innerRadius={70} outerRadius={90} paddingAngle={5} dataKey="value"
                  >
                    {Object.entries(stats.users_by_plan || {}).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={['#22C55E', '#3b82f6', '#8b5cf6', '#F59E0B'][index % 4]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(8px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.2)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No plan data available.</div>
            )}
          </CardContent>
        </Card>
      </div>

        {/* Subscription Plans Overview */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          {plans.map((plan) => (
            <Card key={plan.id} className="card-premium border-none bg-card/60 backdrop-blur-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-none font-bold uppercase text-[10px] tracking-widest">{plan.plan_type}</Badge>
                </div>
                <CardTitle className="text-xl font-bold tracking-tight">{plan.name}</CardTitle>
                <div className="text-2xl font-bold text-foreground mt-1">
                  Ksh {plan.monthly_price} <span className="text-sm font-normal text-muted-foreground">/ mo</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{plan.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {plan.features.slice(0, 5).map((f: string) => (
                      <div key={f} className="text-[10px] font-semibold py-0.5 px-2 bg-muted/50 rounded-md border border-border/50 capitalize text-muted-foreground">
                        {f.replace('_', ' ')}
                      </div>
                    ))}
                    {plan.features.length > 5 && (
                      <span className="text-[10px] text-primary font-bold">+{plan.features.length - 5}</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Global Farm Analytics */}
        <Card className="mb-10 card-premium border-none">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-bold">Global Farm Intelligence</CardTitle>
                <CardDescription>Cumulative yields, expenses, and growth patterns across the network.</CardDescription>
              </div>
              <div className="h-10 w-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500 border border-orange-500/20">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="h-[350px] pt-6">
            {aggregateData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={aggregateData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenueAgg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22C55E" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpenseAgg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="currentColor" className="text-muted-foreground/30" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="currentColor" className="text-muted-foreground/30" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(8px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.2)' }}
                  />
                  <Legend verticalAlign="top" height={40} align="right" iconType="circle" />
                  <Area type="monotone" dataKey="total_revenue" name="Network Revenue" stroke="#22C55E" fillOpacity={1} fill="url(#colorRevenueAgg)" strokeWidth={3} />
                  <Area type="monotone" dataKey="total_expenses" name="Network Expenses" stroke="#EF4444" fillOpacity={1} fill="url(#colorExpenseAgg)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground font-medium">No aggregate data streams available for benchmarking.</div>
            )}
          </CardContent>
        </Card>

        {/* Transactions Table */}

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold font-display tracking-tight">Recent Transactions</h2>
          <Link to="/admin/billing">
            <Button variant="outline" size="sm" className="rounded-xl bg-card/60 backdrop-blur-md border-white/10">View All</Button>
          </Link>
        </div>
        <Card className="p-0 overflow-hidden card-premium border-none bg-card/60 backdrop-blur-md">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="border-white/5">
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">User</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Plan</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Amount</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest font-bold opacity-70">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((trx) => {
                const isCompleted = ['COMPLETED', 'SUCCESS', 'ACTIVE'].includes(trx.status?.toUpperCase());
                return (
                  <TableRow key={trx.id} className="hover:bg-white/5 border-white/5 transition-colors">
                    <TableCell className="font-semibold text-sm">{trx.user_email || 'Unknown'}</TableCell>
                    <TableCell>
                       <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <span className="text-xs font-medium">{trx.plan || 'Base Plan'}</span>
                       </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">KES {trx.amount || '0'}</TableCell>
                    <TableCell>
                      <Badge variant={isCompleted ? "default" : "secondary"} className={`text-[10px] font-bold rounded-md px-1.5 py-0 ${isCompleted ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                        {trx.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {transactions.length === 0 && (
                 <TableRow><TableCell colSpan={4} className="text-center py-10 text-muted-foreground font-medium">No recent transactions recorded.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
  );
}
