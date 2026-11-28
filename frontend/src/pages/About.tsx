import MarketingLayout from "@/components/landing/MarketingLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function About() {
  const team = [
    {
      name: "David Kimani",
      role: "Co-Founder & CEO",
      image: "/placeholder.svg",
      bio: "Former commercial poultry farmer turned tech entrepreneur. David understands the struggles."
    },
    {
      name: "Sarah Wanjiku",
      role: "Head of Agronomy",
      image: "/placeholder.svg",
      bio: "Veterinary surgeon with 10+ years specializing in avian health."
    },
    {
      name: "Michael Omondi",
      role: "Lead Engineer",
      image: "/placeholder.svg",
      bio: "Full-stack wizard building robust systems keeping your data safe and accessible 24/7."
    },
    {
      name: "Grace Nyambura",
      role: "Customer Success",
      image: "/placeholder.svg",
      bio: "Dedicated to ensuring every farmer gets the most out of KukuFiti daily."
    }
  ];

  return (
    <MarketingLayout>
      <section className="py-24 md:py-32 relative overflow-hidden bg-transparent">
        <div className="container max-w-5xl relative z-10">
           <div className="text-center mb-20 animate-fade-in-up">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-6">
              Empowering the <span className="text-gradient-primary">Modern Farmer</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
              We are on a mission to democratize access to professional-grade tools for poultry farmers across Africa.
            </p>
          </div>

          <div className="prose dark:prose-invert prose-lg max-w-none mb-24">
            <div className="grid md:grid-cols-2 gap-12 items-center not-prose">
                <div>
                     <img 
                        src="/placeholder.svg" 
                        alt="Happy farmer with tablet" 
                        className="rounded-2xl shadow-2xl rotate-2 hover:rotate-0 transition-transform duration-500"
                     />
                </div>
                <div>
                    <h2 className="text-3xl font-bold mb-6">Our Story</h2>
                    <p className="text-lg text-muted-foreground mb-6">
                    Founded in 2025, KukuFiti was born out of a simple observation: poultry farming is huge business, but small and medium-sized farmers often lack the tools to complete with large integrators.
                    </p>
                    <p className="text-lg text-muted-foreground">
                    We saw farmers tracking thousands of birds with notebook and pen, often realizing too late that their feed conversion was off or mortality was creeping up. We built KukuFiti to change that-putting the power of data into every farmer's pocket.
                    </p>
                </div>
            </div>
          </div>

          <div className="mb-24">
            <h2 className="text-3xl font-bold text-center mb-12">Our Core Values</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { title: "Farmer First", desc: "We build for muddy boots, not inside boardrooms." },
                    { title: "Data Integrity", desc: "Precision is our promise. Your data is accurate." },
                    { title: "Simplicity", desc: "Complex tech, simple interface. No manual required." },
                    { title: "Sustainability", desc: "Profitable farms are sustainable farms." }
                ].map((value, i) => (
                    <div key={i} className="card-premium p-6 rounded-xl bg-card">
                        <h3 className="text-xl font-bold mb-3 text-primary">{value.title}</h3>
                        <p className="text-muted-foreground text-sm">{value.desc}</p>
                    </div>
                ))}
            </div>
          </div>

          <div>
             <h2 className="text-3xl font-bold text-center mb-12">Meet the Team</h2>
             <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                 {team.map((member, i) => (
                     <div key={i} className="text-center group">
                         <div className="mb-6 relative mx-auto w-32 h-32 rounded-full overflow-hidden border-4 border-background shadow-xl">
                            <Avatar className="w-full h-full">
                                <AvatarImage src={member.image} className="object-cover transition-transform duration-500 group-hover:scale-110" />
                                <AvatarFallback>{member.name[0]}</AvatarFallback>
                            </Avatar>
                         </div>
                         <h3 className="text-lg font-bold">{member.name}</h3>
                         <p className="text-primary text-sm font-medium mb-3">{member.role}</p>
                         <p className="text-sm text-muted-foreground">{member.bio}</p>
                     </div>
                 ))}
             </div>
          </div>

        </div>
      </section>
    </MarketingLayout>
  );
}
