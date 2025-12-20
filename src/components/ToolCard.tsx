import { forwardRef } from "react";
import { LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ToolCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  colorClass: string;
  bgColorClass: string;
  delay?: number;
  toolPath: string;
}

const ToolCard = forwardRef<HTMLDivElement, ToolCardProps>(
  ({ icon: Icon, title, description, colorClass, bgColorClass, delay = 0, toolPath }, ref) => {
    const navigate = useNavigate();

    const handleClick = () => {
      navigate(toolPath);
    };

    return (
      <div 
        ref={ref}
        onClick={handleClick}
        className="group relative bg-card rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 cursor-pointer border border-border/50 animate-fade-up"
        style={{ animationDelay: `${delay}ms` }}
      >
        <div className={`w-14 h-14 rounded-xl ${bgColorClass} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
          <Icon className={`w-7 h-7 ${colorClass}`} strokeWidth={2} />
        </div>
        <h3 className="font-semibold text-lg text-foreground mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
        
        {/* Hover gradient overlay */}
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-transparent to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>
    );
  }
);

ToolCard.displayName = "ToolCard";

export default ToolCard;
