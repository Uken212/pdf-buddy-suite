import { useState } from "react";
import { Image, Download, Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const JpgToPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConvert = async () => {
    if (files.length === 0) {
      toast.error("Please select at least one image");
      return;
    }

    setIsProcessing(true);
    try {
      const pdf = await PDFDocument.create();

      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        
        let image;
        if (file.type === "image/png") {
          image = await pdf.embedPng(uint8Array);
        } else {
          image = await pdf.embedJpg(uint8Array);
        }

        const page = pdf.addPage([image.width, image.height]);
        page.drawImage(image, {
          x: 0,
          y: 0,
          width: image.width,
          height: image.height,
        });
      }

      const pdfBytes = await pdf.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = "images.pdf";
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success("Images converted to PDF successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to convert images. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="JPG to PDF"
      description="Convert JPG and PNG images into a PDF document."
      icon={Image}
      colorClass="text-tool-split"
      bgColorClass="bg-tool-split/10"
    >
      <div className="max-w-2xl mx-auto">
        <FileDropzone
          files={files}
          onFilesChange={setFiles}
          accept=".jpg,.jpeg,.png"
          multiple={true}
          reorderable={true}
        />

        {files.length > 0 && (
          <div className="mt-8 text-center">
            <Button
              size="lg"
              onClick={handleConvert}
              disabled={isProcessing}
              className="gap-2 px-8"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  Convert to PDF
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </ToolLayout>
  );
};

export default JpgToPdf;
