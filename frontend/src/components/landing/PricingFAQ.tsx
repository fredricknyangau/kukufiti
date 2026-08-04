import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function PricingFAQ() {
  const faqs = [
    {
      question: "Can I manage multiple farms?",
      answer: "Yes, the Enterprise plan supports multi-farm management from a single dashboard. The Starter and Professional plans are designed for single-farm operations."
    },
    {
      question: "What happens after my trial ends?",
      answer: "If you don't upgrade to a paid plan after your 14-day trial, your account will automatically be switched to the Free Starter plan. You won't lose access to your data, but some advanced features will be locked."
    },
    {
        question: "Is my data secure?",
        answer: "Absolutely. We use enterprise-grade encryption for all data storage and transfer. Your farm records are automatically backed up daily to secure cloud servers."
    },
    {
      question: "Can I upgrade or downgrade later?",
      answer: "Yes, you can change your plan at any time. If you upgrade, the new features are available immediately. If you downgrade, the changes will take effect at the start of the next billing cycle."
    },
    {
        question: "Do you offer refunds?",
        answer: "We offer a 30-day money-back guarantee for all annual subscriptions. Monthly subscriptions can be cancelled at any time but are non-refundable for the current month."
    }
  ];

  return (
    <section className="py-24 relative">
      <div className="container max-w-4xl relative">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4">Frequently Asked Questions</h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Everything you need to know about the platform and how to get started.
          </p>
        </div>
 
        <div className="card-premium rounded-3xl p-4 md:p-8 border border-white/5 bg-card/30 backdrop-blur-md">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-white/5 last:border-0">
                <AccordionTrigger className="text-left text-base font-semibold py-6 hover:text-primary transition-colors">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed text-sm pb-6">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
