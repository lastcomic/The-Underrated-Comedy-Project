import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground text-center p-4">
      <div className="max-w-md space-y-6">
        <h1 className="text-8xl font-serif font-bold text-muted-foreground/30">404</h1>
        <h2 className="text-2xl font-serif font-bold">Page not found</h2>
        <p className="text-muted-foreground">
          The requested page does not exist or has been moved.
        </p>
        <div className="pt-8">
          <Link href="/">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
