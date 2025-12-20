import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const toolNames: Record<string, string> = {
  "/compress-pdf": "Compress PDF",
  "/pdf-to-word": "PDF to Word",
  "/unlock-pdf": "Unlock PDF",
  "/edit-pdf": "Edit PDF",
  "/sign-pdf": "Sign PDF",
  "/pdf-to-jpg": "PDF to JPG",
  "/word-to-pdf": "Word to PDF",
  "/excel-to-pdf": "Excel to PDF",
  "/ppt-to-pdf": "PPT to PDF",
  "/pdf-to-png": "PDF to PNG",
};

const ComingSoon = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toolName = toolNames[location.pathname] || "This Tool";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center px-4">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <Clock className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
          {toolName}
        </h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
          We're working hard to bring you this feature. Check back soon!
        </p>
        <Button onClick={() => navigate("/")} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Button>
      </div>
    </div>
  );
};

export default ComingSoon;
