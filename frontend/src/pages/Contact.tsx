
import MarketingLayout from "@/components/landing/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, MapPin, Phone, MessageSquare } from "lucide-react";

export default function Contact() {
  return (
    <MarketingLayout>
      <section className="py-24 md:py-32 relative bg-transparent">

        <div className="container max-w-6xl relative z-10">
           <div className="text-center mb-16 animate-fade-in-up">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-6">
              Get in Touch
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Have questions? We'd love to hear from you. Send us a message and we'll respond within 24 hours.
            </p>
          </div>

          <div className="grid md:grid-cols-5 gap-12 lg:gap-24">
            <div className="md:col-span-2">
                 <div className="mb-10">
                     <h3 className="text-2xl font-bold mb-8">Contact Information</h3>
                     <div className="space-y-8">
                         <div className="flex items-start gap-4 group">
                             <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 transition-colors group-hover:bg-primary group-hover:text-white">
                                 <Mail className="h-6 w-6" />
                             </div>
                             <div>
                                 <h4 className="font-semibold mb-1 text-lg">Email</h4>
                                 <p className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">support@kukufiti.com</p>
                                 <p className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">sales@kukufiti.com</p>
                             </div>
                         </div>
                         <div className="flex items-start gap-4 group">
                             <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 transition-colors group-hover:bg-primary group-hover:text-white">
                                 <Phone className="h-6 w-6" />
                             </div>
                             <div>
                                 <h4 className="font-semibold mb-1 text-lg">Phone</h4>
                                 <p className="text-muted-foreground">+254 700 123 456</p>
                                 <p className="text-sm text-muted-foreground mt-1">Mon-Fri from 8am to 5pm</p>
                             </div>
                         </div>
                         <div className="flex items-start gap-4 group">
                             <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 transition-colors group-hover:bg-primary group-hover:text-white">
                                 <MapPin className="h-6 w-6" />
                             </div>
                             <div>
                                 <h4 className="font-semibold mb-1 text-lg">Office</h4>
                                 <p className="text-muted-foreground leading-relaxed shadow-sm">
                                     Nairobi Garage, The Promenade<br/>
                                     General Mathenge Drive, Westlands<br/>
                                     Nairobi, Kenya
                                 </p>
                             </div>
                         </div>
                     </div>
                 </div>

                 <div className="p-6 rounded-2xl bg-muted/50 border border-border">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Live Chat
                    </h4>
                    <p className="text-sm text-muted-foreground mb-4">
                        Need immediate assistance? Our support team is available for live chat during business hours.
                    </p>
                    <Button variant="outline" size="sm" className="w-full">Start Chat</Button>
                 </div>
            </div>

            <div className="md:col-span-3">
                <div className="card-premium rounded-2xl p-8 md:p-10">
                    <form className="space-y-6">
                        <div className="grid sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label htmlFor="first-name" className="text-sm font-medium">First name</label>
                                <Input id="first-name" placeholder="John" className="h-12 bg-background/50" />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="last-name" className="text-sm font-medium">Last name</label>
                                <Input id="last-name" placeholder="Doe" className="h-12 bg-background/50" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="email" className="text-sm font-medium">Email</label>
                            <Input id="email" type="email" placeholder="john@example.com" className="h-12 bg-background/50" />
                        </div>
                         <div className="space-y-2">
                            <label htmlFor="subject" className="text-sm font-medium">Subject</label>
                             <Input id="subject" placeholder="How can we help?" className="h-12 bg-background/50" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="message" className="text-sm font-medium">Message</label>
                            <Textarea id="message" placeholder="Tell us more about your inquiry..." className="min-h-[150px] resize-y bg-background/50" />
                        </div>
                        <Button type="submit" size="lg" className="w-full h-12 text-base shadow-lg shadow-primary/20">
                            Send Message
                        </Button>
                    </form>
                </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
