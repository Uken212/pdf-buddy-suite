import { useState, useEffect } from "react";
import { Trash2, Download, X } from "lucide-react";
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
  selected: boolean;
}

const DeletePages = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const selectedCount = pages.filter((p) => p.selected).length;
  const remainingCount = pages.length - selectedCount;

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
            selected: false,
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

  const togglePageSelection = (index: number) => {
    setPages((prev) =>
      prev.map((page, i) =>
        i === index ? { ...page, selected: !page.selected } : page
      )
    );
  };

  const selectAll = () => {
    // Select all except one (can't delete all pages)
    setPages((prev) =>
      prev.map((page, i) => ({ ...page, selected: i < prev.length - 1 }))
    );
  };

  const deselectAll = () => {
    setPages((prev) => prev.map((page) => ({ ...page, selected: false })));
  };

  const saveWithDeletedPages = async () => {
    if (files.length === 0 || pages.length === 0) {
      toast({
        title: "No PDF loaded",
        description: "Please upload a PDF first.",
        variant: "destructive",
      });
      return;
    }

    if (selectedCount === 0) {
      toast({
        title: "No pages selected",
        description: "Please select pages to delete.",
        variant: "destructive",
      });
      return;
    }

    if (remainingCount === 0) {
      toast({
        title: "Cannot delete all pages",
        description: "At least one page must remain in the PDF.",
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

      // Copy only non-selected pages
      const pagesToKeep = pages
        .filter((p) => !p.selected)
        .map((p) => p.index);

      const copiedPages = await newDoc.copyPages(srcDoc, pagesToKeep);
      copiedPages.forEach((page) => newDoc.addPage(page));

      const pdfBytes = await newDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `edited_${file.name}`;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "PDF saved!",
        description: `Removed ${selectedCount} page${selectedCount > 1 ? "s" : ""}. Your PDF has been downloaded.`,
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

  return (
    <ToolLayout
      title="Delete PDF Pages"
      description="Select and remove pages from your PDF document"
      icon={Trash2}
      colorClass="text-red-500"
      bgColorClass="bg-red-500/10"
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
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-semibold">Select Pages to Delete</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedCount} of {pages.length} pages selected for deletion
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAll}>
                    Select All
                  </Button>
                  <Button variant="outline" size="sm" onClick={deselectAll}>
                    Deselect All
                  </Button>
                </div>
              </div>

              {selectedCount > 0 && (
                <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive font-medium">
                    {selectedCount} page{selectedCount > 1 ? "s" : ""} will be deleted. 
                    {remainingCount} page{remainingCount > 1 ? "s" : ""} will remain.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {pages.map((page, index) => (
                  <div
                    key={page.index}
                    onClick={() => togglePageSelection(index)}
                    className={`relative cursor-pointer rounded-lg border-2 transition-all ${
                      page.selected
                        ? "border-destructive bg-destructive/5 opacity-60"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {/* Page number badge */}
                    <div
                      className={`absolute top-2 left-2 z-10 text-xs font-bold px-2 py-1 rounded ${
                        page.selected
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-foreground text-background"
                      }`}
                    >
                      {index + 1}
                    </div>

                    {/* Delete indicator */}
                    {page.selected && (
                      <div className="absolute inset-0 flex items-center justify-center z-10">
                        <div className="bg-destructive text-destructive-foreground rounded-full p-3">
                          <X className="w-6 h-6" />
                        </div>
                      </div>
                    )}

                    {/* Thumbnail */}
                    <img
                      src={page.thumbnail}
                      alt={`Page ${index + 1}`}
                      className="w-full rounded-lg"
                      draggable={false}
                    />

                    {/* Selection checkbox visual */}
                    <div
                      className={`absolute top-2 right-2 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                        page.selected
                          ? "bg-destructive border-destructive"
                          : "bg-background border-muted-foreground/50"
                      }`}
                    >
                      {page.selected && <X className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Button
              onClick={saveWithDeletedPages}
              disabled={isProcessing || selectedCount === 0 || remainingCount === 0}
              className="w-full gap-2"
              size="lg"
              variant={selectedCount > 0 ? "destructive" : "default"}
            >
              <Download className="w-5 h-5" />
              {isProcessing
                ? "Processing..."
                : selectedCount === 0
                ? "Select pages to delete"
                : `Delete ${selectedCount} Page${selectedCount > 1 ? "s" : ""} & Download`}
            </Button>
          </>
        )}
      </div>
    </ToolLayout>
  );
};

export default DeletePages;
