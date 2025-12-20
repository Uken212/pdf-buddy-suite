import { useState, useEffect } from "react";
import { ArrowUpDown, Download, GripVertical } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PDFDocument } from "pdf-lib";
import { pdfjsLib } from "@/lib/pdfjs";

interface PageInfo {
  index: number;
  thumbnail: string;
}

const ReorderPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const { toast } = useToast();

  // Load PDF and generate thumbnails
  useEffect(() => {
    if (files.length === 0) {
      setPages([]);
      return;
    }

    const loadPages = async () => {
      setIsLoading(true);
      try {
        const file = files[0];
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
        
        const pageInfos: PageInfo[] = [];
        
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const scale = 0.3;
          const viewport = page.getViewport({ scale });
          
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d")!;
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          await page.render({
            canvasContext: context,
            viewport: viewport,
          }).promise;
          
          pageInfos.push({
            index: i - 1,
            thumbnail: canvas.toDataURL("image/jpeg", 0.7),
          });
        }
        
        setPages(pageInfos);
      } catch (error) {
        console.error("Error loading PDF:", error);
        toast({
          title: "Error loading PDF",
          description: "Could not load the PDF file.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadPages();
  }, [files]);

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newPages = [...pages];
    const [draggedPage] = newPages.splice(draggedIndex, 1);
    newPages.splice(dropIndex, 0, draggedPage);
    
    setPages(newPages);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const movePageUp = (index: number) => {
    if (index === 0) return;
    const newPages = [...pages];
    [newPages[index - 1], newPages[index]] = [newPages[index], newPages[index - 1]];
    setPages(newPages);
  };

  const movePageDown = (index: number) => {
    if (index === pages.length - 1) return;
    const newPages = [...pages];
    [newPages[index], newPages[index + 1]] = [newPages[index + 1], newPages[index]];
    setPages(newPages);
  };

  const saveReorderedPdf = async () => {
    if (files.length === 0 || pages.length === 0) {
      toast({
        title: "No PDF loaded",
        description: "Please upload a PDF first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(arrayBuffer);
      const newDoc = await PDFDocument.create();

      // Copy pages in new order
      for (const pageInfo of pages) {
        const [copiedPage] = await newDoc.copyPages(srcDoc, [pageInfo.index]);
        newDoc.addPage(copiedPage);
      }

      const pdfBytes = await newDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `reordered_${file.name}`;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "PDF saved!",
        description: "Your reordered PDF has been downloaded.",
      });
    } catch (error) {
      console.error("Error saving PDF:", error);
      toast({
        title: "Error",
        description: "Could not save the PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetOrder = async () => {
    if (files.length === 0) return;
    
    // Reload original order
    const sortedPages = [...pages].sort((a, b) => a.index - b.index);
    setPages(sortedPages);
  };

  return (
    <ToolLayout
      title="Reorder PDF Pages"
      description="Drag and drop to rearrange pages in your PDF"
      icon={ArrowUpDown}
      colorClass="text-indigo-500"
      bgColorClass="bg-indigo-500/10"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Upload PDF</h3>
          <FileDropzone
            files={files}
            onFilesChange={setFiles}
            accept=".pdf"
            multiple={false}
            maxFiles={1}
          />
        </Card>

        {isLoading && (
          <Card className="p-12">
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-muted-foreground">Loading pages...</p>
            </div>
          </Card>
        )}

        {pages.length > 0 && !isLoading && (
          <>
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Arrange Pages ({pages.length} pages)</h3>
                <Button variant="outline" size="sm" onClick={resetOrder}>
                  Reset Order
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Drag and drop pages to reorder them, or use the arrow buttons.
              </p>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {pages.map((page, index) => (
                  <div
                    key={`${page.index}-${index}`}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`relative group cursor-grab active:cursor-grabbing rounded-lg border-2 transition-all ${
                      draggedIndex === index
                        ? "opacity-50 border-primary"
                        : dragOverIndex === index
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {/* Page number badge */}
                    <div className="absolute top-2 left-2 z-10 bg-foreground text-background text-xs font-bold px-2 py-1 rounded">
                      {index + 1}
                    </div>
                    
                    {/* Original page indicator */}
                    {page.index !== index && (
                      <div className="absolute top-2 right-2 z-10 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
                        was {page.index + 1}
                      </div>
                    )}
                    
                    {/* Drag handle */}
                    <div className="absolute inset-x-0 top-0 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-b from-black/20 to-transparent rounded-t-lg">
                      <GripVertical className="w-5 h-5 text-white" />
                    </div>
                    
                    {/* Thumbnail */}
                    <img
                      src={page.thumbnail}
                      alt={`Page ${index + 1}`}
                      className="w-full rounded-lg"
                      draggable={false}
                    />
                    
                    {/* Move buttons */}
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          movePageUp(index);
                        }}
                        disabled={index === 0}
                      >
                        ←
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          movePageDown(index);
                        }}
                        disabled={index === pages.length - 1}
                      >
                        →
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Button
              onClick={saveReorderedPdf}
              disabled={isProcessing}
              className="w-full gap-2"
              size="lg"
            >
              <Download className="w-5 h-5" />
              {isProcessing ? "Processing..." : "Save Reordered PDF"}
            </Button>
          </>
        )}
      </div>
    </ToolLayout>
  );
};

export default ReorderPdf;
