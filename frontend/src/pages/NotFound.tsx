import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPinOff } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center max-w-md">
        <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <MapPinOff className="h-10 w-10" />
        </div>
        <h1 className="mb-2 text-4xl font-bold font-display leading-none">404</h1>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Page Not Found</h2>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          The page you are looking for doesn't exist or has been moved to our unified mobile app dashboard.
        </p>
        <Link to="/">
          <Button className="gap-2 shadow-lg shadow-primary/20">
             <ArrowLeft className="h-4 w-4" />
             Return to Home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;

