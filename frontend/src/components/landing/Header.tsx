
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { name: "Features", path: "/features" },
    { name: "Pricing", path: "/pricing" },
    { name: "Support", path: "/support" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <header className="fixed top-0 z-50 w-full bg-background/60 backdrop-blur-xl border-b border-white/5 transition-all duration-300">
      <div className="container flex h-20 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-2xl tracking-tight hover:opacity-80 transition-all group">
          <div className="flex items-center justify-center rounded-xl bg-primary/10 p-1.5 border border-primary/20 shadow-sm group-hover:scale-110 transition-transform">
            <img
              src="/chicken_logo.jpeg"
              alt="KukuFiti Logo"
              className="object-cover w-7 h-7 rounded-lg"
            />
          </div>
          <span className="text-foreground bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text">
            KukuFiti
          </span>
        </Link>
        
        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-8 items-center">
             {navItems.map((item) => (
               <Link 
                key={item.path}
                to={item.path} 
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors hover:scale-105 transform duration-200"
               >
                 {item.name}
               </Link>
             ))}
        </nav>

        <div className="hidden md:flex">
          <Link to="/login">
            <Button className="font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">Admin Login</Button>
          </Link>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden flex items-center">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="md:hidden">
                        <Menu className="h-6 w-6" />
                        <span className="sr-only">Toggle menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                    <SheetDescription className="sr-only">Quick access to site features and admin login</SheetDescription>
                    <div className="flex flex-col gap-6 mt-6">
                         <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl tracking-tight mb-4" onClick={() => setIsOpen(false)}>
                            <div className="flex items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                <img
                                src="/chicken_logo.jpeg"
                                alt="KukuFiti Logo"
                                className="object-cover w-8 h-8 rounded-lg"
                                />
                            </div>
                            <span className="text-foreground">KukuFiti</span>
                        </Link>
                        <nav className="flex flex-col gap-4">
                            {navItems.map((item) => (
                                <Link 
                                    key={item.path} 
                                    to={item.path} 
                                    className="text-lg font-medium text-muted-foreground hover:text-primary transition-colors"
                                    onClick={() => setIsOpen(false)}
                                >
                                    {item.name}
                                </Link>
                            ))}
                        </nav>
                        <div className="flex flex-col gap-4 mt-4">
                            <Link to="/login" onClick={() => setIsOpen(false)}>
                                <Button className="w-full shadow-lg shadow-primary/20">Admin Login</Button>
                            </Link>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
      </div>
    </header>
  );
}
