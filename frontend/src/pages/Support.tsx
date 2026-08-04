import MarketingLayout from "@/components/landing/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageSquare, Mail, ShieldCheck, Cpu, CloudLightning } from "lucide-react";

export default function Support() {
  const categories = [
    {
      title: "Community Support",
      description: "Join our active user base to ask questions and share insights.",
      icon: MessageSquare,
      items: ["Discord Server", "WhatsApp Group"],
      cta: "Join Community",
      variant: "secondary" as const
    },
    {
      title: "Email & Chat Support",
      description: "Standard support for setting up your farm analytics and fixes.",
      icon: Mail,
      items: ["Response within 24hr", "Ticket tracking"],
      cta: "Open Ticket",
      variant: "default" as const
    },
    {
      title: "Dedicated Account Manager",
      description: "Personalized onboarding and absolute prioritized support channel.",
      icon: ShieldCheck,
      items: ["24/7 Telephone Access", "Direct Consultant"],
      cta: "Contact Enterprise",
      variant: "outline" as const
    },
    {
      title: "API Access & Integrations",
      description: "Integrate your farm sensors, ERPs, and automated workflows.",
      icon: Cpu,
      items: ["Documentation Hub", "API Keys Manager"],
      cta: "View Docs",
      variant: "outline" as const
    }
  ];

  return (
    <MarketingLayout>
      <section className="py-24 md:py-32 relative bg-transparent">

        <div className="container max-w-6xl relative z-10">
           <div className="text-center mb-16 animate-fade-in-up">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-6">
              Help & Support Center
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We are here to help you coordinate your farm operations flawlessly. Select your tier tier channel below.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {categories.map((cat, index) => (
              <Card key={index} className="p-8 backdrop-blur-sm bg-card/40 border-border/50 shadow-xl flex flex-col justify-between hover:scale-[1.02] transition-transform">
                <div>
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                    <cat.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">{cat.title}</h3>
                  <p className="text-muted-foreground mb-6 text-sm">{cat.description}</p>
                  <ul className="space-y-2 mb-8">
                    {cat.items.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-foreground/80">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <Button size="lg" variant={cat.variant} className="w-full">
                  {cat.cta}
                </Button>
              </Card>
            ))}
          </div>

          <div className="mt-16 text-center border-t pt-10">
            <p className="text-muted-foreground text-sm flex items-center justify-center gap-2">
              <CloudLightning className="h-4 w-4 text-amber-500" /> Looking for custom on-premise deployments? <a href="/contact" className="text-primary hover:underline">Contact Sales</a>
            </p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
