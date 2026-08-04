
import MarketingLayout from "@/components/landing/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  BarChart3, 
  Activity, 
  TrendingUp, 
  ShieldCheck, 
  Clock, 
  CheckCircle2,
  Users,
  Smartphone,
  Cloud
} from "lucide-react";

export default function Features() {
  const features = [
    {
      icon: BarChart3,
      title: "Financial Analytics",
      description: "Gain deep insights into your farm's profitability per batch.",
      color: "text-emerald-500 bg-emerald-500/10"
    },
    {
      icon: Activity,
      title: "Mortality Monitoring",
      description: "Log daily mortality trends and receive automated threshold alerts.",
      color: "text-rose-500 bg-rose-500/10"
    },
    {
      icon: TrendingUp,
      title: "Conversion Optimize",
      description: "Monitor FCR (Feed Conversion Ratio) in real-time to save feed.",
      color: "text-blue-500 bg-blue-500/10"
    },
    {
      icon: ShieldCheck,
      title: "Biosecurity Logs",
      description: "Maintain tamper-proof records of critical safety biosecurity logs.",
      color: "text-indigo-500 bg-indigo-500/10"
    },
    {
      icon: CheckCircle2,
      title: "Task Scheduling",
      description: "Schedule vaccinations and routine tasks with integrated reminders.",
      color: "text-violet-500 bg-violet-500/10"
    },
    {
      icon: Users,
      title: "Team Collaboration",
      description: "Assign roles and permissions to staff and farm managers.",
      color: "text-amber-500 bg-amber-500/10"
    },
    {
      icon: Smartphone,
      title: "Mobile-First Design",
      description: "Manage your farm from field using optimized responsive setup.",
      color: "text-cyan-500 bg-cyan-500/10"
    },
    {
      icon: Cloud,
      title: "Cloud Backup",
      description: "Automatic cloud backups and enterprise-grade security safety.",
      color: "text-slate-500 bg-slate-500/10"
    },
    {
      icon: Clock,
      title: "Real-time Alerts",
      description: "React instantly to missed vaccinations or mortality triggers.",
      color: "text-orange-500 bg-orange-500/10"
    }

  ];

  return (
    <MarketingLayout>
      <section className="py-24 md:py-32 relative overflow-hidden bg-transparent">

        <div className="container relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20 animate-fade-in-up">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-6">
              Everything to run a <span className="text-gradient-primary">profitable farm</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Modular endpoints built for scalable commercial poultry operations.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <div key={i} className="card-premium group p-8 rounded-2xl bg-card">
                <div className={`mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl ${feature.color} transition-transform duration-300 group-hover:scale-110`}>
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-primary/5 border-t border-primary/10">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to scale your poultry business?</h2>
          <p className="text-muted-foreground mb-10 max-w-xl mx-auto">
            Join thousands of modern farmers using KukuFiti to maximize their flock's potential.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/pricing">
              <Button size="lg" className="h-12 px-8 font-bold rounded-full shadow-xl shadow-primary/20">
                View Pricing & Plans
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="h-12 px-8 font-bold rounded-full bg-background/50 backdrop-blur-sm">
                Speak to Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
