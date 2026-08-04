
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-border/10 bg-transparent py-16 relative z-10">
        <div className="container grid gap-12 md:grid-cols-4">
            <div className="col-span-1 md:col-span-2">
                <Link to="/" className="flex items-center gap-2 font-bold text-2xl mb-6 hover:opacity-80 transition-all group">
                  <div className="flex items-center justify-center rounded-xl bg-primary/10 p-1.5 border border-primary/20 shadow-sm group-hover:scale-110 transition-transform">
                      <img
                        src="/chicken_logo.jpeg"
                        alt="KukuFiti Logo"
                        className="object-cover w-7 h-7 rounded-lg"
                      />
                    </div>
                    <span>KukuFiti</span>
                </Link>
                <p className="text-muted-foreground max-w-xs mb-8">
                    Empowering farmers with data-driven tools for sustainable and profitable poultry production.
                </p>
            </div>
            <div>
                 <h4 className="font-semibold mb-4 text-foreground">Product</h4>
                 <ul className="space-y-2 text-muted-foreground text-sm">
                     <li><Link to="/features" className="hover:text-primary transition-colors">Features</Link></li>
                     <li><Link to="/pricing" className="hover:text-primary transition-colors">Pricing</Link></li>
                     <li><a href="#" className="hover:text-primary transition-colors">Case Studies</a></li>
                 </ul>
            </div>
            <div>
                 <h4 className="font-semibold mb-4 text-foreground">Company</h4>
                 <ul className="space-y-2 text-muted-foreground text-sm">
                     <li><Link to="/about" className="hover:text-primary transition-colors">About</Link></li>
                     <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
                     <li><Link to="/contact" className="hover:text-primary transition-colors">Contact</Link></li>
                 </ul>
            </div>
        </div>
        <div className="container mt-12 pt-8 border-t border-border text-center text-muted-foreground text-sm">
            © 2025 KukuFiti. All rights reserved.
        </div>
      </footer>
  );
}
