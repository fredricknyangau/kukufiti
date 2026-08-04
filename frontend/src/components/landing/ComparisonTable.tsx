import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Check, X, HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ComparisonTable() {
  const features = [
    {
      name: "Batch Limit",
      starter: "2 Active",
      pro: "Unlimited",
      enterprise: "Unlimited",
      info: "Number of active bird batches you can manage simultaneously."
    },
    {
      name: "Financial Tracking",
      starter: true,
      pro: true,
      enterprise: true,
      info: "Track expenses, sales, and profits."
    },
    {
      name: "Mortality Logs",
      starter: true,
      pro: true,
      enterprise: true,
      info: "Daily recording of bird mortality."
    },
    {
      name: "Advanced Analytics",
      starter: false,
      pro: true,
      enterprise: true,
      info: "Deep dive charts on FCR, growth rates, and profitability trends."
    },
    {
      name: "Export Reports",
      starter: false,
      pro: "PDF & CSV",
      enterprise: "Custom Formats",
      info: "Download your data for offline use."
    },
    {
      name: "Team Members",
      starter: "1 User",
      pro: "5 Users",
      enterprise: "Unlimited",
      info: "Collaborate with your farm staff."
    },
    {
      name: "Inventory Management",
      starter: false,
      pro: true,
      enterprise: true,
      info: "Track feed, medicine, and equipment stock."
    },
     {
      name: "Priority Support",
      starter: false,
      pro: "Email & Chat",
      enterprise: "24/7 Phone",
      info: "Get help when you need it."
    },
  ];

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-primary/5 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]" />
      <div className="container max-w-5xl relative">
         <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">Compare Features</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A transparent look at the tools you get to scale your poultry operations.
          </p>
        </div>
 
        <div className="rounded-3xl border border-white/10 bg-card/30 backdrop-blur-md shadow-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-white/5 h-16">
                <TableHead className="w-[30%] pl-8">Features</TableHead>
                <TableHead className="text-center w-[20%] text-base font-bold text-foreground">Starter</TableHead>
                <TableHead className="text-center w-[20%] text-base font-bold text-primary">Professional</TableHead>
                <TableHead className="text-center w-[20%] text-base font-bold text-foreground">Enterprise</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {features.map((feature, i) => (
                <TableRow key={i} className="hover:bg-primary/5 border-white/5 h-14 transition-colors">
                  <TableCell className="font-medium pl-8">
                    <div className="flex items-center gap-2 group cursor-help">
                      <span className="text-muted-foreground/90 group-hover:text-foreground transition-colors">{feature.name}</span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle className="h-4 w-4 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                          </TooltipTrigger>
                          <TooltipContent className="bg-popover/90 backdrop-blur-md border-white/10 shadow-xl">
                            <p className="max-w-xs text-xs font-medium">{feature.info}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <FeatureValue value={feature.starter} />
                  </TableCell>
                  <TableCell className="text-center bg-primary/5">
                    <FeatureValue value={feature.pro} />
                  </TableCell>
                  <TableCell className="text-center">
                    <FeatureValue value={feature.enterprise} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </section>
  );
}

function FeatureValue({ value }: { value: string | boolean }) {
  if (value === true) {
    return <div className="flex justify-center"><Check className="h-5 w-5 text-primary" /></div>;
  }
  if (value === false) {
    return <div className="flex justify-center"><X className="h-5 w-5 text-muted-foreground/30" /></div>;
  }
  return <span className="text-sm text-muted-foreground">{value}</span>;
}
