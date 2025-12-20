import { useState } from "react";
import { RotateCw, Download, Loader2 } from "lucide-react";
import { PDFDocument, degrees } from "pdf-lib";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const RotatePdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [rotation, setRotation] = useState(90);

  const handleRotate = async () => {
    if (files.length === 0) {
      toast.error("Please select a PDF file");
      return;
    }

    setIsProcessing(true);
    try {
      const arrayBuffer = await files[0].arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const pages = pdf.getPages();

      pages.forEach((page) => {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees(currentRotation + rotation));
      });

      const pdfBytes = await pdf.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = `rotated_${rotation}deg.pdf`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success("PDF rotated successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to rotate PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Rotate PDF"
      description="Rotate all pages in your PDF to the correct orientation."
      icon={RotateCw}
      colorClass="text-tool-rotate"
      bgColorClass="bg-tool-rotate/10"
    >
      <div className="max-w-2xl mx-auto">
        <FileDropzone
          files={files}
          onFilesChange={setFiles}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex items-center justify-center gap-4">
              {[90, 180, 270].map((deg) => (
                <button
                  key={deg}
                  onClick={() => setRotation(deg)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    rotation === deg
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div
                    className="w-12 h-16 border-2 border-current rounded flex items-center justify-center transition-transform"
                    style={{ transform: `rotate(${deg}deg)` }}
                  >
                    <span className="text-xs">A</span>
                  </div>
                  <span className="text-sm font-medium">{deg}°</span>
                </button>
              ))}
            </div>

            <div className="text-center">
              <Button
                size="lg"
                onClick={handleRotate}
                disabled={isProcessing}
                className="gap-2 px-8"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Rotating...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Rotate & Download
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

export default RotatePdf;
