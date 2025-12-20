import { ReactNode } from "react";
import { ArrowLeft, LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";

interface ToolLayoutProps {
  title: string;
  description: string;
  icon: LucideIcon;
  colorClass: string;
  bgColorClass: string;
  children: ReactNode;
}

const ToolLayout = ({ title, description, icon: Icon, colorClass, bgColorClass, children }: ToolLayoutProps) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <Button 
            variant="ghost" 
            onClick={() => navigate("/")}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tools
          </Button>
        </div>
      </header>

      {/* Tool Header */}
      <div className="bg-gradient-to-b from-muted/50 to-background py-12 md:py-16">
        <div className="container mx-auto px-4 text-center">
          <div className={`w-20 h-20 rounded-2xl ${bgColorClass} flex items-center justify-center mx-auto mb-6`}>
            <Icon className={`w-10 h-10 ${colorClass}`} strokeWidth={2} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">{title}</h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">{description}</p>
        </div>
      </div>

      {/* Tool Content */}
      <div className="container mx-auto px-4 py-12">
        {children}
      </div>
    </div>
  );
};

export default ToolLayout;
