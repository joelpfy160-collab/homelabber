import { MessageSquare, Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Forum() {
  return (
    <div className="flex-1">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 blur-in" data-testid="text-forum-heading">Community Forum</h1>
          <p className="text-muted-foreground blur-in-delay-1" data-testid="text-forum-description">
            Ask questions, share your setup, and learn from fellow homelabbers.
          </p>
        </div>

        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="rounded-full bg-primary/10 p-4 mb-6">
              <Construction className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-3" data-testid="text-coming-soon">Coming Soon</h2>
            <p className="text-muted-foreground max-w-md mb-4" data-testid="text-coming-soon-description">
              We're building a place for homelabbers to connect, ask questions, and share their setups. The forum will be launching soon!
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MessageSquare className="h-4 w-4" />
              <span>Stay tuned for updates</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
