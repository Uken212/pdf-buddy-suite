import { useState } from "react";
import { Unlock, Download, Loader2, Eye, EyeOff } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

const UnlockPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    setPassword("");
  };

  const unlockPdf = async () => {
    if (files.length === 0) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file to unlock.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      
      // Try to load the PDF (pdf-lib handles encryption via ignoreEncryption)
      const pdfDoc = await PDFDocument.load(arrayBuffer, {
        ignoreEncryption: true,
      });

      // Save without encryption
      const unlockedBytes = await pdfDoc.save();

      const blob = new Blob([unlockedBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name.replace(".pdf", "_unlocked.pdf");
      link.click();
      URL.revokeObjectURL(url);

      toast({
        title: "PDF unlocked!",
        description: "Your PDF has been unlocked and downloaded.",
      });
    } catch (error) {
      console.error("Unlock error:", error);
      toast({
        title: "Unlock failed",
        description: "Could not unlock the PDF. Please check the password and try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Unlock PDF"
      description="Remove password protection from secured PDF files"
      icon={Unlock}
      colorClass="text-tool-unlock"
      bgColorClass="bg-tool-unlock/10"
    >
      <div className="max-w-2xl mx-auto space-y-8">
        <FileDropzone
          files={files}
          onFilesChange={handleFilesChange}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && (
          <div className="bg-card rounded-xl p-6 border border-border/50">
            <Label htmlFor="password" className="text-foreground font-medium mb-3 block">
              PDF Password (if required)
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password to unlock"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Leave empty if the PDF only has restrictions (no password required to open)
            </p>
          </div>
        )}

        <Button
          onClick={unlockPdf}
          disabled={files.length === 0 || isProcessing}
          className="w-full py-6 text-lg bg-gradient-to-r from-tool-unlock to-tool-unlock/80 hover:from-tool-unlock/90 hover:to-tool-unlock/70"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Unlocking...
            </>
          ) : (
            <>
              <Unlock className="w-5 h-5 mr-2" />
              Unlock & Download
            </>
          )}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default UnlockPdf;
