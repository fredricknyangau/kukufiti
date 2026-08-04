import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "react-router-dom";
import api from "@/lib/api";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email: formData.username,
        password: formData.password
      });

      const { access_token } = response.data;
      localStorage.setItem("accessToken", access_token);
      
      toast.success("Logged in successfully");
      navigate("/admin");
    } catch (error) {
      console.error(error);
      toast.error("Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-12 bg-background">
      {/* Left Side Cover - Admin / Management Pitch */}
      <div className="hidden md:flex md:col-span-4 bg-primary p-12 text-primary-foreground flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.1),transparent)]" />
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl tracking-tight z-10 hover:opacity-90 transition-opacity">
          <div className="flex items-center justify-center rounded-lg bg-white text-primary p-1">
            <img src="/chicken_logo.jpeg" alt="Logo" className="w-8 h-8 rounded-md" />
          </div>
          <span className="text-white">KukuFiti</span>
        </Link>
        
        <div className="z-10">
          <h2 className="text-4xl font-bold font-display tracking-tight leading-none mb-4">
            The Hub for <span className="text-white/80">Growth Engineering</span>.
          </h2>
          <p className="text-base text-primary-foreground/80 leading-relaxed max-w-sm">
            Sign in to access your administrative dashboard, manage system resources, and track global subscriptions.
          </p>
        </div>
        
        <p className="text-xs text-primary-foreground/50 z-10">© 2025 KukuFiti. All rights reserved.</p>
      </div>

      {/* Right Side Form */}
      <div className="col-span-1 md:col-span-8 flex items-center justify-center p-6 bg-muted/10">
        <Card className="w-full max-w-md shadow-2xl border-border/50 backdrop-blur-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">Sign in</CardTitle>
            <CardDescription>
              Enter your administrator credentials below to access your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-500 p-3 rounded-xl text-xs flex items-start gap-2 mb-4 leading-relaxed">
               <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
               <span>Notice: This login portal is strictly reserved for **System Administrators**. Farmers should manage operations via the mobile app.</span>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Email</Label>
                <Input
                  id="username"
                  name="username"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={formData.username}
                  onChange={handleChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
