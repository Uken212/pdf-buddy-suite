import { useState } from "react";
import { Scissors, Download, Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const SplitPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pageRange, setPageRange] = useState("");
  const [totalPages, setTotalPages] = useState(0);

  const handleFileChange = async (newFiles: File[]) => {
    setFiles(newFiles);
    if (newFiles.length > 0) {
      try {
        const arrayBuffer = await newFiles[0].arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        setTotalPages(pdf.getPageCount());
      } catch {
        setTotalPages(0);
      }
    } else {
      setTotalPages(0);
    }
  };

  const parsePageRange = (range: string, max: number): number[] => {
    const pages: Set<number> = new Set();
    const parts = range.split(",").map(s => s.trim());
    
    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(n => parseInt(n.trim()));
        for (let i = Math.max(1, start); i <= Math.min(max, end); i++) {
          pages.add(i);
        }
      } else {
        const num = parseInt(part);
        if (num >= 1 && num <= max) {
          pages.add(num);
        }
      }
    }
    
    return Array.from(pages).sort((a, b) => a - b);
  };

  const handleSplit = async () => {
    if (files.length === 0) {
      toast.error("Please select a PDF file");
      return;
    }

    const pages = parsePageRange(pageRange, totalPages);
    if (pages.length === 0) {
      toast.error("Please enter valid page numbers");
      return;
    }

    setIsProcessing(true);
    try {
      const arrayBuffer = await files[0].arrayBuffer();
      const sourcePdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();

      const copiedPages = await newPdf.copyPages(
        sourcePdf,
        pages.map(p => p - 1)
      );
      copiedPages.forEach(page => newPdf.addPage(page));

      const pdfBytes = await newPdf.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = `split_pages_${pageRange.replace(/[^0-9,-]/g, "")}.pdf`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success("PDF split successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to split PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Split PDF"
      description="Extract specific pages from your PDF document."
      icon={Scissors}
      colorClass="text-tool-split"
      bgColorClass="bg-tool-split/10"
    >
      <div className="max-w-2xl mx-auto">
        <FileDropzone
          files={files}
          onFilesChange={handleFileChange}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && totalPages > 0 && (
          <div className="mt-8 space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">
                This PDF has <span className="font-semibold text-foreground">{totalPages} pages</span>
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="pageRange">Pages to extract</Label>
              <Input
                id="pageRange"
                placeholder="e.g., 1-3, 5, 7-10"
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Use commas to separate pages or ranges (e.g., 1-3, 5, 7-10)
              </p>
            </div>

            <div className="text-center pt-4">
              <Button
                size="lg"
                onClick={handleSplit}
                disabled={isProcessing || !pageRange}
                className="gap-2 px-8"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Splitting...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Split & Download
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
};

export default SplitPdf;
