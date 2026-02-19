import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Brand Section */}
      <div className="w-full md:w-1/2 bg-primary p-12 flex flex-col justify-between text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1558904541-efa843a96f01?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-black/40"></div>
        
        <div className="relative z-10">
          <h1 className="text-4xl font-display font-bold mb-2">LandscapeBid</h1>
          <p className="text-primary-foreground/80 text-lg">Professional Estimating Software</p>
        </div>

        <div className="relative z-10 space-y-6">
          <blockquote className="text-2xl font-serif italic leading-relaxed">
            "The best way to predict the future is to create it. Start bidding smarter today."
          </blockquote>
        </div>
        
        <div className="relative z-10 text-sm text-primary-foreground/60">
          © 2024 LandscapeBid Inc.
        </div>
      </div>

      {/* Login Section */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8 text-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-display font-bold text-foreground">Welcome Back</h2>
            <p className="text-muted-foreground">Sign in to manage your projects and bids</p>
          </div>

          <div className="pt-8">
            <Button 
              size="lg" 
              className="w-full h-14 text-lg font-medium shadow-xl shadow-primary/20 hover:scale-[1.02] transition-transform"
              onClick={() => window.location.href = "/api/login"}
            >
              Sign In with Replit
            </Button>
            <p className="mt-4 text-xs text-muted-foreground">
              Secure authentication powered by Replit
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
