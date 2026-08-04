
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Features from "./pages/Features";
import Pricing from "./pages/Pricing";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Support from "./pages/Support";

import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import LandingPage from "./pages/LandingPage";

import AdminRoute from "@/components/AdminRoute";
import AdminLayout from "@/components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageResources from "./pages/admin/ManageResources";
import ManageUsers from "./pages/admin/ManageUsers";
import FinancialHub from "./pages/admin/FinancialHub";
import AuditLogs from "./pages/admin/AuditLogs";
import MarketPrices from "./pages/admin/MarketPrices";
import SystemSettings from "./pages/admin/SystemSettings";
import Roles from "./pages/admin/Roles";



import ErrorBoundary from "./components/ErrorBoundary";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
        <TooltipProvider>
        <Sonner />
        <ErrorBoundary>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/features" element={<Features />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/support" element={<Support />} />
            <Route path="/login" element={<Login />} />

            {/* Admin Routes */}
            <Route element={<AdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/resources" element={<ManageResources />} />
                <Route path="/admin/users" element={<ManageUsers />} />
                <Route path="/admin/billing" element={<FinancialHub />} />
                <Route path="/admin/logs" element={<AuditLogs />} />
                <Route path="/admin/market" element={<MarketPrices />} />
                <Route path="/admin/settings" element={<SystemSettings />} />
                <Route path="/admin/roles" element={<Roles />} />

              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />


          </Routes>
          </BrowserRouter>
        </ErrorBoundary>
      </TooltipProvider>
  </QueryClientProvider>
);

export default App;
