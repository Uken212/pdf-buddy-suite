import { useState } from "react";
import { FileType, Download, Loader2 } from "lucide-react";
import mammoth from "mammoth";
import html2pdf from "html2pdf.js";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const WordToPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [preview, setPreview] = useState<string>("");

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    setPreview("");
    
    // Generate preview when file is selected
    if (newFiles.length > 0) {
      generatePreview(newFiles[0]);
    }
  };

  const generatePreview = async (file: File) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setPreview(result.value);
    } catch (error) {
      console.error("Preview error:", error);
    }
  };

  const convertToPdf = async () => {
    if (files.length === 0) {
      toast({
        title: "No file selected",
        description: "Please select a Word document to convert.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      
      // Convert DOCX to HTML
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const html = result.value;

      // Create a container with proper styling
      const container = document.createElement("div");
      container.innerHTML = `
        <div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; padding: 40px; max-width: 800px;">
          ${html}
        </div>
      `;

      // Apply some basic styles for better PDF output
      const style = document.createElement("style");
      style.textContent = `
        p { margin: 0 0 10px 0; }
        h1 { font-size: 24pt; margin: 20px 0 10px 0; }
        h2 { font-size: 18pt; margin: 18px 0 8px 0; }
        h3 { font-size: 14pt; margin: 16px 0 6px 0; }
        ul, ol { margin: 10px 0; padding-left: 30px; }
        table { border-collapse: collapse; width: 100%; margin: 10px 0; }
        td, th { border: 1px solid #ddd; padding: 8px; }
        img { max-width: 100%; height: auto; }
      `;
      container.prepend(style);

      // Convert to PDF
      const opt = {
        margin: 10,
        filename: file.name.replace(/\.docx?$/i, ".pdf"),
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };

      await html2pdf().set(opt).from(container).save();

      toast({
        title: "Conversion complete!",
        description: "Your Word document has been converted to PDF.",
      });
    } catch (error) {
      console.error("Conversion error:", error);
      toast({
        title: "Conversion failed",
        description: "There was an error converting your document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Word to PDF"
      description="Convert Word documents to PDF format"
      icon={FileType}
      colorClass="text-tool-convert"
      bgColorClass="bg-tool-convert/10"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <FileDropzone
          files={files}
          onFilesChange={handleFilesChange}
          accept=".doc,.docx"
          multiple={false}
        />

        {preview && (
          <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
            <div className="bg-muted/50 px-4 py-2 border-b border-border/50">
              <span className="text-sm font-medium text-foreground">Preview</span>
            </div>
            <div 
              className="p-6 max-h-96 overflow-y-auto prose prose-sm dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: preview }}
            />
          </div>
        )}

        <div className="bg-muted/50 rounded-xl p-4 border border-border/50">
          <p className="text-sm text-muted-foreground">
            <strong>Note:</strong> This tool converts Word documents (.doc, .docx) to PDF. 
            Complex formatting, custom fonts, and some advanced features may appear differently in the output.
          </p>
        </div>

        <Button
          onClick={convertToPdf}
          disabled={files.length === 0 || isProcessing}
          className="w-full py-6 text-lg bg-gradient-to-r from-tool-convert to-tool-convert/80 hover:from-tool-convert/90 hover:to-tool-convert/70"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Converting...
            </>
          ) : (
            <>
              <Download className="w-5 h-5 mr-2" />
              Convert to PDF
            </>
          )}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default WordToPdf;
