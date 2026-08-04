import { useState } from "react";
import MarketingLayout from "@/components/landing/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { PricingFAQ } from "@/components/landing/PricingFAQ";
import { ComparisonTable } from "@/components/landing/ComparisonTable";
import { Testimonials } from "@/components/landing/Testimonials";
import { PaymentModal } from "@/components/billing/PaymentModal";
import api from "@/lib/api";
import { useEffect } from "react";
import { toast } from "sonner";

type BillingPeriod = "monthly" | "yearly";

interface PricingPlan {
  plan_type: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" | string;
  name: string;
  description?: string;
  monthly_price?: string;
  yearly_price?: string;
  popular?: boolean;
  show_discount?: boolean;
  features: string[];
}

interface CurrentSubscription {
  plan_type?: string;
}

export default function Pricing() {
  const [billPeriod, setBillPeriod] = useState<BillingPeriod>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{
    name: string; // plan_type
    displayName: string;
    price: string;
    billingPeriod: BillingPeriod;
  } | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [currentSubscription, setCurrentSubscription] = useState<CurrentSubscription | null>(null);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingPlans(true);
      try {
        // 1. Fetch Plans
        const plansRes = await api.get("/billing/plans");
        setPlans(plansRes.data);

        // 2. Fetch Subscription if logged in
        const token = localStorage.getItem("accessToken");
        if (token) {
          const subRes = await api.get("/billing/my-subscription");
          setCurrentSubscription(subRes.data);
        }
      } catch (e) {
        console.error("Failed to fetch pricing data", e);
      } finally {
        setLoadingPlans(false);
      }
    };
    fetchData();
  }, []);

  const handleSubscribe = (plan: PricingPlan, price: string) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      toast.error("Please log in to subscribe", {
        description: "If you don't have an account, please download the mobile app to get started."
      });
      setTimeout(() => {
        window.location.href = "/login?redirect=/pricing";
      }, 1500);
      return;
    }

    if (plan.plan_type === "STARTER") {
      window.location.href = "/dashboard";
      return;
    }
    if (plan.plan_type === "ENTERPRISE") {
      window.location.href = "/contact";
      return;
    }

    setSelectedPlan({
      name: plan.plan_type, // Use the plan_type (STARTER, PROFESSIONAL, etc.)
      displayName: plan.name, // The UI name
      price: price,
      billingPeriod: billPeriod
    });
    setShowPaymentModal(true);
  };

  return (
    <MarketingLayout>
      <section className="py-24 md:py-32">
        <div className="container">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-6">
              Simple, transparent pricing
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Choose the plan that fits your farm's size and needs. No hidden fees.
            </p>
          </div>

          <div className="flex items-center justify-center gap-4 mb-16">
            <span className={`text-sm font-medium ${billPeriod === "monthly" ? "text-foreground" : "text-muted-foreground"}`}>
              Monthly
            </span>
            <Switch
              checked={billPeriod === "yearly"}
              onCheckedChange={(checked) => setBillPeriod(checked ? "yearly" : "monthly")}
            />
            <span className={`text-sm font-medium ${billPeriod === "yearly" ? "text-foreground" : "text-muted-foreground"}`}>
              Yearly
              {plans.length > 0 && billPeriod === "monthly" && (() => {
                const profPlan = plans.find(p => p.plan_type === "PROFESSIONAL");
                if (profPlan && profPlan.show_discount && profPlan.monthly_price && profPlan.yearly_price) {
                  const mPrice = parseFloat(profPlan.monthly_price);
                  const yPrice = parseFloat(profPlan.yearly_price);
                  const discount = Math.round((1 - (yPrice / (mPrice * 12))) * 100);
                  return <span className="text-emerald-500 font-bold ml-1 italic">(Save {discount}%)</span>;
                }
                return null;
              })()}
            </span>
          </div>


          <div className="grid gap-8 md:grid-cols-3 max-w-6xl mx-auto">
            {loadingPlans ? (
              <div className="text-center col-span-3 py-12 text-muted-foreground">Loading plans...</div>
            ) : (
              plans
                .sort((a, b) => {
                  const order: Record<string, number> = { "STARTER": 0, "PROFESSIONAL": 1, "ENTERPRISE": 2 };
                  return (order[a.plan_type as string] ?? 99) - (order[b.plan_type as string] ?? 99);
                })
                .map((plan, i) => {
                  const priceValue = billPeriod === "monthly"
                    ? plan.monthly_price
                    : (plan.yearly_price || plan.monthly_price);

                  const isFree = priceValue === "0" || !priceValue;
                  const displayPrice = isFree ? "Free" : `Ksh ${Number(priceValue).toLocaleString()}`;
                  const periodSuffix = isFree ? "" : (billPeriod === "monthly" ? "/ mo" : "/ yr");

                  const ctaText = plan.plan_type === "ENTERPRISE" ? "Contact Sales" : (isFree ? "Get Started" : "Subscribe Now");

                  return (
                    <div key={i} className={`card-premium relative flex flex-col p-8 rounded-2xl border ${plan.popular ? 'border-primary ring-1 ring-primary shadow-2xl shadow-primary/10' : 'border-border bg-card/50'}`}>
                      {plan.popular && (
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium shadow-lg">
                          Most Popular
                        </div>
                      )}

                      <div className="mb-8">
                        <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">{plan.description}</p>
                      </div>

                      <div className="mb-8 flex items-baseline gap-1">
                        <span className="text-4xl font-bold tracking-tight">{displayPrice}</span>
                        <span className="text-muted-foreground text-sm font-medium">{periodSuffix}</span>
                      </div>

                      <ul className="space-y-4 mb-10 flex-1">
                        {plan.features.map((feature: string, j: number) => (
                          <li key={j} className="flex items-start gap-3">
                            <Check className="h-5 w-5 text-primary shrink-0" />
                            <span className="text-sm text-muted-foreground/90">{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <Button
                        className={`w-full h-12 font-bold rounded-xl transition-all ${plan.popular ? 'shadow-lg shadow-primary/20' : ''}`}
                        variant={plan.popular ? "default" : "outline"}
                        onClick={() => handleSubscribe(plan, priceValue)}
                        disabled={currentSubscription?.plan_type === plan.plan_type}
                      >
                        {currentSubscription?.plan_type === plan.plan_type ? "Current Plan" : ctaText}
                      </Button>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </section>

      <ComparisonTable />
      <Testimonials />
      <PricingFAQ />

      <PaymentModal
        open={showPaymentModal}
        onOpenChange={setShowPaymentModal}
        plan={selectedPlan}
      />
    </MarketingLayout>
  );
}
