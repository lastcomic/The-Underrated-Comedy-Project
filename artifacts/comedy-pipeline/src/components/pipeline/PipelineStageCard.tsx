import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronDown, ChevronUp, CheckCircle2, Circle, Loader2, AlertCircle } from "lucide-react";

interface PipelineStageCardProps {
  title: string;
  status: "pending" | "running" | "completed" | "failed";
  defaultOpen?: boolean;
  children?: React.ReactNode;
}

export function PipelineStageCard({ title, status, defaultOpen = false, children }: PipelineStageCardProps) {
  // If it's completed, collapse by default unless defaultOpen is explicitly true.
  // If it's running or pending, probably keep open or let user control.
  const [isOpen, setIsOpen] = useState(defaultOpen || status === "running" || status === "failed");

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className="w-full"
    >
      <Card className={`border-l-4 transition-colors ${
        status === "completed" ? "border-l-green-500" :
        status === "running" ? "border-l-blue-500" :
        status === "failed" ? "border-l-destructive" :
        "border-l-muted"
      }`}>
        <CollapsibleTrigger asChild>
          <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              {status === "completed" && <CheckCircle2 className="w-5 h-5 text-green-500" />}
              {status === "running" && <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />}
              {status === "failed" && <AlertCircle className="w-5 h-5 text-destructive" />}
              {status === "pending" && <Circle className="w-5 h-5 text-muted-foreground" />}
              
              <h3 className={`font-semibold font-serif ${status === "pending" ? "text-muted-foreground" : "text-foreground"}`}>
                {title}
              </h3>
            </div>
            
            <div className="flex items-center gap-4">
              <span className={`text-xs font-mono uppercase tracking-wider ${
                status === "completed" ? "text-green-500" :
                status === "running" ? "text-blue-500" :
                status === "failed" ? "text-destructive" :
                "text-muted-foreground"
              }`}>
                {status}
              </span>
              
              {isOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="border-t border-border">
            <CardContent className="p-4 pt-6 bg-muted/10">
              {children ? children : (
                <div className="text-sm text-muted-foreground italic font-mono">
                  {status === "pending" && "Waiting to start..."}
                  {status === "running" && "Processing data..."}
                  {status === "failed" && "Failed to process this stage."}
                  {status === "completed" && "No preview available."}
                </div>
              )}
            </CardContent>
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
