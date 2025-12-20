import { useState } from "react";
import { FileText, Download, Loader2 } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js`;

const PdfToWord = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    setProgress(0);
  };

  const convertToWord = async () => {
    if (files.length === 0) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file to convert.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      const paragraphs: Paragraph[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Group text items by their y-position to form lines
        const lines: Map<number, string[]> = new Map();
        
        for (const item of textContent.items) {
          if ('str' in item && item.str.trim()) {
            const y = Math.round((item as any).transform[5]);
            if (!lines.has(y)) {
              lines.set(y, []);
            }
            lines.get(y)!.push(item.str);
          }
        }

        // Sort by y-position (descending for proper reading order)
        const sortedLines = Array.from(lines.entries())
          .sort((a, b) => b[0] - a[0])
          .map(([_, texts]) => texts.join(' '));

        // Add page content
        for (const line of sortedLines) {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  size: 24, // 12pt
                }),
              ],
            })
          );
        }

        // Add page break between pages (except last)
        if (i < numPages) {
          paragraphs.push(
            new Paragraph({
              children: [new TextRun({ text: "", break: 1 })],
              pageBreakBefore: true,
            })
          );
        }

        setProgress(Math.round((i / numPages) * 100));
      }

      // Create Word document
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: paragraphs,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, file.name.replace(".pdf", ".docx"));

      toast({
        title: "Conversion complete!",
        description: `Successfully converted ${numPages} page${numPages > 1 ? "s" : ""} to Word`,
      });
    } catch (error) {
      console.error("Conversion error:", error);
      toast({
        title: "Conversion failed",
        description: "There was an error converting your PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="PDF to Word"
      description="Convert PDF documents to editable Word files"
      icon={FileText}
      colorClass="text-tool-convert"
      bgColorClass="bg-tool-convert/10"
    >
      <div className="max-w-2xl mx-auto space-y-8">
        <FileDropzone
          files={files}
          onFilesChange={handleFilesChange}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && isProcessing && (
          <div className="bg-card rounded-xl p-6 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">Converting...</span>
              <span className="text-sm text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        <div className="bg-muted/50 rounded-xl p-4 border border-border/50">
          <p className="text-sm text-muted-foreground">
            <strong>Note:</strong> This tool extracts text content from PDFs. Complex formatting, 
            images, and tables may not be preserved. For best results, use PDFs with mostly text content.
          </p>
        </div>

        <Button
          onClick={convertToWord}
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
              Convert to Word
            </>
          )}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default PdfToWord;
