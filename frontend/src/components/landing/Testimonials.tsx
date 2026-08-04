import { Star } from "lucide-react";

export function Testimonials() {
  const testimonials = [
    {
      name: "John K.",
      role: "Farm Manager, Kiambu",
      content: "Since we started using KukuFiti, our mortality rates have dropped by 15% because we catch issues early. The alerts are a lifesaver.",
      stars: 5,
    },
    {
      name: "Sarah M.",
      role: "Small Scale Farmer",
      content: "The free tier is perfect for my small batch of 500 birds. Finally, I can track my expenses without using messy notebooks.",
      stars: 5,
    },
    {
      name: "David O.",
      role: "Operations Director",
      content: "The analytics reports help us present clear data to our investors. Professional, easy to use, and reliable.",
      stars: 5,
    }
  ];

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="container relative">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4">Trusted by Farmers</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Join hundreds of poultry farmers who are growing their business with KukuFiti.
          </p>
        </div>
 
        <div className="grid gap-8 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <div key={i} className="card-premium p-8 rounded-3xl border border-white/5 bg-card/30 backdrop-blur-md flex flex-col h-full shadow-lg group hover:scale-[1.02] transition-transform duration-300">
              <div className="flex gap-1 mb-6">
                {[...Array(t.stars)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                ))}
              </div>
              <p className="text-base leading-relaxed text-muted-foreground/90 italic mb-8 flex-1">
                "{t.content}"
              </p>
              <div className="flex items-center gap-4 mt-auto">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold border border-primary/20">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <div className="font-bold text-sm tracking-tight">{t.name}</div>
                  <div className="text-xs text-muted-foreground font-medium">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
