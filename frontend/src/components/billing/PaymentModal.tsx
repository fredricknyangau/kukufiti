import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import api from "@/lib/api"; 
import { toast } from "sonner"; 

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: {
    name: string; // plan_type
    displayName: string; // UI name
    price: string;
    billingPeriod: "monthly" | "yearly";
  } | null;
}

export function PaymentModal({ open, onOpenChange, plan }: PaymentModalProps) {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"input" | "waiting">("input");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;

    setLoading(true);
    try {
      // Assuming api service is correctly set up
      await api.post("/billing/subscribe", {
        plan_type: plan.name,
        billing_period: plan.billingPeriod,
        phone_number: phone
      });

      setStep("waiting");
      toast.success("M-Pesa Prompt Sent!", {
        description: "Please check your phone to complete the payment."
      });

      /*
      // DEV ONLY: Simulate successful payment
      if (import.meta.env.DEV && response.data.mpesa_reference) {
        setTimeout(async () => {
             try {
                await api.post(`/billing/simulate-callback?mpesa_reference=${response.data.mpesa_reference}`);
                toast.success("DEV: Payment Auto-Completed");
                onOpenChange(false);
                // Optionally reload or callback to update state
                window.location.reload(); 
             } catch (err) {
                 console.error("Simulation failed", err);
             }
        }, 3000);
      }
      */
    } catch (error) {
        console.error(error);
      toast.error("Payment Failed", {
        description: "Could not initiate transaction. Please try again."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Subscribe to {plan?.displayName}</DialogTitle>
          <DialogDescription>
            Pay {plan?.price} via M-Pesa to activate your subscription.
          </DialogDescription>
        </DialogHeader>

        {step === "input" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">M-Pesa Phone Number</Label>
              <Input
                id="phone"
                placeholder="2547XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Pay Now
            </Button>
          </form>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-20"></div>
              <div className="bg-green-100 p-4 rounded-full">
                <Loader2 className="h-8 w-8 text-green-600 animate-spin" />
              </div>
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-lg">Check your phone</h3>
              <p className="text-muted-foreground text-sm">
                We've sent an M-Pesa prompt to {phone}.<br />
                Enter your PIN to complete the transaction.
              </p>
            </div>
            <Button variant="outline" onClick={() => setStep("input")} className="mt-4">
              Cancel or change number
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
