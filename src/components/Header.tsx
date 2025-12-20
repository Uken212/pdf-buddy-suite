import { FileText, Menu } from "lucide-react";
import { Button } from "./ui/button";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-lg border-b border-border/50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
            <FileText className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-xl text-foreground">One Page Tools</span>
        </a>
        
        <nav className="hidden md:flex items-center gap-8">
          <a href="#tools" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            All Tools
          </a>
          <a href="#convert" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            Convert
          </a>
          <a href="#optimize" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            Optimize
          </a>
          <a href="#organize" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            Organize
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
