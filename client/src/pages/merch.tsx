import { ShoppingBag, Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Merch() {
  return (
    <div className="flex-1">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 blur-in" data-testid="text-merch-heading">HomeLab Merch</h1>
          <p className="text-muted-foreground blur-in-delay-1" data-testid="text-merch-description">
            Rep the homelab life. Shirts, hoodies, and sweatshirts for tech enthusiasts.
          </p>
        </div>

        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="rounded-full bg-primary/10 p-4 mb-6">
              <Construction className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-3" data-testid="text-coming-soon">Coming Soon</h2>
            <p className="text-muted-foreground max-w-md mb-4" data-testid="text-coming-soon-description">
              We're putting together a collection of tees, hoodies, and sweatshirts made for homelabbers. The merch store will be launching soon!
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShoppingBag className="h-4 w-4" />
              <span>Stay tuned for updates</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
