import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Users, FileText, LayoutDashboard, ArrowLeft, ShieldCheck, TrendingUp, Settings2, Lock, Gem, LogOut } from 'lucide-react';
import { Button } from "@/components/ui/button";
import PublicMeshBackground from './PublicMeshBackground';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex h-screen bg-transparent transition-colors duration-300 relative overflow-hidden font-sans">
      <PublicMeshBackground className="absolute inset-0 z-0" />
      
      {/* Admin Sidebar */}
      <aside className="hidden w-64 border-r border-white/5 bg-slate-950/80 backdrop-blur-xl text-slate-100 md:flex flex-col p-6 h-full overflow-y-auto scrollbar-hide z-20">
        <div className="flex items-center gap-3 mb-8 font-display font-bold text-xl tracking-tight">
          <div className="flex items-center justify-center rounded-xl bg-primary/20 p-1.5 border border-primary/30 shadow-lg shadow-primary/10">
             <img src="/chicken_logo.jpeg" alt="Logo" className="w-8 h-8 rounded-lg" />
          </div>
          <span className="text-white">Admin Hub</span>
        </div>

        <nav className="flex flex-col gap-1.5 flex-1">
          <Link 
            to="/admin" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <LayoutDashboard className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Dashboard
          </Link>
          <Link 
            to="/admin/resources" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/resources') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <FileText className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Manage Resources
          </Link>
          <Link 
            to="/admin/users" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/users') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Users className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Manage Users
          </Link>
          <Link 
            to="/admin/billing" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/billing') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Gem className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Financial Hub
          </Link>
          <Link 
            to="/admin/logs" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/logs') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <ShieldCheck className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Audit Logs
          </Link>
          <Link 
            to="/admin/market" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/market') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <TrendingUp className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Market Prices
          </Link>
          <Link 
            to="/admin/settings" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/settings') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Settings2 className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> System Settings
          </Link>
          <Link 
            to="/admin/roles" 
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 group ${
              isActive('/admin/roles') 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Lock className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110`} /> Roles & Governance
          </Link>
        </nav>

        <div className="border-t border-white/5 pt-4 flex flex-col gap-2">
            <Link to="/">
              <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-slate-400 hover:bg-white/5 hover:text-white rounded-xl">
                <ArrowLeft className="h-4 w-4" /> Back to Website
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              className="w-full justify-start gap-2 text-rose-500/70 hover:bg-rose-500/10 hover:text-rose-500 rounded-xl"
            >
              <LogOut className="h-4 w-4" /> Logout Admin
            </Button>
        </div>
      </aside>

      {/* Main Content Node */}
      <main className="flex-1 overflow-y-auto h-full relative z-10 bg-background/30 backdrop-blur-sm">
         <div className="p-8 h-full">
            <Outlet />
         </div>
      </main>
    </div>
  );
}

