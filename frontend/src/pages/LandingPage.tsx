import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  ArrowRight, 
  TrendingUp, 
  ShieldCheck, 
  Activity, 
  BarChart3, 
  Clock, 
  CheckCircle2
} from "lucide-react";
import MarketingLayout from "@/components/landing/MarketingLayout";

export default function LandingPage() {
  return (
    <MarketingLayout>
        {/* Hero Section */}
        <section className="pt-20 pb-20 md:pt-32 md:pb-32 bg-transparent">
          <div className="container flex flex-col items-center text-center">
            <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm font-medium text-primary mb-8 backdrop-blur-sm animate-fade-in-up">
              <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
              The Standard for Modern Poultry Farming
            </div>
            
            <h1 className="max-w-4xl text-5xl font-bold tracking-tight sm:text-7xl mb-6 text-foreground">
              Maximize Your <br />
              <span className="text-gradient-primary">
                Flock's Potential
              </span>
            </h1>
 
            <p className="max-w-2xl text-lg text-muted-foreground mb-10 leading-relaxed">
              Data-driven insights, biosecurity tracking, and automated accounting for modern farmers.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Link to="/pricing">
                <Button size="lg" className="w-full sm:w-auto h-12 px-8 text-base shadow-xl shadow-primary/20 hover:shadow-primary/30 transition-all font-semibold rounded-full">
                  Start Free Trial <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/features">
                <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 px-8 text-base bg-background/50 backdrop-blur-sm hover:bg-muted/50 rounded-full">
                  Explore Features
                </Button>
              </Link>
            </div>

            {/* Dashboard Preview (Mockup) */}
            <div className="mt-20 relative w-full max-w-5xl rounded-xl border border-border/50 bg-card/40 shadow-2xl shadow-primary/5 backdrop-blur-md overflow-hidden p-2">
               <div className="rounded-lg bg-muted/10 overflow-hidden border border-border/30 aspect-video relative flex items-center justify-center group">
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="text-center p-8 z-20">
                    <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-inner">
                      <BarChart3 className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">Dashboard Preview</h3>
                    <p className="text-sm text-muted-foreground">Your farm's data visualized in real-time.</p>
                  </div>
               </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-24 bg-transparent border-y border-border/10 relative overflow-hidden">
          <div className="container relative">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-display font-bold tracking-tight sm:text-4xl mb-4">Everything you need to grow</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Professional tools designed specifically for the unique challenges of poultry farming.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {[
                {
                  icon: BarChart3,
                  title: "Financial Analytics",
                  desc: "Gain deep insights into your farm's profitability per batch with automated accounting.",
                  color: "text-emerald-600 bg-emerald-100/50 dark:bg-emerald-900/20 dark:text-emerald-400"
                },
                {
                  icon: Activity,
                  title: "Flock Progress",
                  desc: "Log daily weights and mortality rates to stay ahead of your harvest targets.",
                  color: "text-rose-600 bg-rose-100/50 dark:bg-rose-900/20 dark:text-rose-400"
                },
                {
                  icon: TrendingUp,
                  title: "Optimize FCR",
                  desc: "Track feed consumption per batch and get cost-per-bird insights automatically.",
                  color: "text-blue-600 bg-blue-100/50 dark:bg-blue-900/20 dark:text-blue-400"
                },
                {
                  icon: ShieldCheck,
                  title: "Biosecurity Safety",
                  desc: "Maintain digital, tamper-proof records of all safety checks to ensure flock health.",
                  color: "text-indigo-600 bg-indigo-100/50 dark:bg-indigo-900/20 dark:text-indigo-400"
                },
                {
                  icon: Clock,
                  title: "Harvest Planning",
                  desc: "Predict optimal slaughter dates and estimated revenue before the cycle ends.",
                  color: "text-orange-600 bg-orange-100/50 dark:bg-orange-900/20 dark:text-orange-400"
                },
                {
                  icon: CheckCircle2,
                  title: "Smart Alerts",
                  desc: "React instantly to missed vaccinations or mortality triggers with real-time notifications.",
                  color: "text-violet-600 bg-violet-100/50 dark:bg-violet-900/20 dark:text-violet-400"
                }
              ].map((feature, i) => (
                <div key={i} className="card-premium group relative rounded-2xl p-8 flex flex-col items-start h-full">
                  <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.color} border border-white/10 shadow-sm transition-transform duration-300 group-hover:scale-110`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed text-sm flex-1">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-24">
          <div className="container">
            <div className="flex flex-col items-center text-center mb-16">
              <h2 className="text-3xl font-display font-bold tracking-tight sm:text-4xl mb-4">Trusted by modern farmers</h2>
              <p className="text-muted-foreground max-w-2xl">
                See what other poultry farmers are saying about how KukuFiti transformed their business.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3 md:gap-8">
              {[
                {
                  quote: "Before KukuFiti, I didn't know I was losing money on feed. Now my FCR is down to 1.5 and profits are up 30%.",
                  author: "John Kamau",
                  role: "Owner, Kuku Safi Farm",
                  avatar: "/placeholder.svg"
                },
                {
                  quote: "The mortality alerts saved my entire flock during the last cold season. The vet integration pays for itself.",
                  author: "Sarah Ochieng",
                  role: "Manager, Lake Poultry",
                  avatar: "/placeholder.svg"
                },
                {
                  quote: "Finally, a system that works on my phone. I can check on my farm while I'm at the market. Game changer.",
                  author: "David Maina",
                  role: "Director, Rift Valley Broilers",
                  avatar: "/placeholder.svg"
                }
              ].map((testimonial, i) => (
                <div key={i} className="card-premium h-full flex flex-col justify-between p-8 rounded-2xl bg-card border border-border shadow-sm">
                  <blockquote className="text-lg leading-relaxed text-foreground mb-6">
                    "{testimonial.quote}"
                  </blockquote>
                  <div className="flex items-center gap-4 mt-auto">
                    <img 
                      src={testimonial.avatar} 
                      alt={testimonial.author} 
                      className="h-12 w-12 rounded-full object-cover border-2 border-primary/20"
                    />
                    <div>
                      <div className="font-semibold">{testimonial.author}</div>
                      <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

    </MarketingLayout>
  );
}

