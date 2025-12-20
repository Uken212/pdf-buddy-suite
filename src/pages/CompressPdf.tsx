import { useState } from "react";
import { Minimize2, Download, Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const CompressPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [compressedSize, setCompressedSize] = useState<number>(0);

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    if (newFiles.length > 0) {
      setOriginalSize(newFiles[0].size);
      setCompressedSize(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const compressPdf = async () => {
    if (files.length === 0) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file to compress.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      
      // Load and re-save the PDF with optimization
      const pdfDoc = await PDFDocument.load(arrayBuffer, {
        ignoreEncryption: true,
      });

      // Remove metadata to reduce size
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setKeywords([]);
      pdfDoc.setProducer("");
      pdfDoc.setCreator("");

      const compressedBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      setCompressedSize(compressedBytes.length);

      const blob = new Blob([compressedBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name.replace(".pdf", "_compressed.pdf");
      link.click();
      URL.revokeObjectURL(url);

      const reduction = ((originalSize - compressedBytes.length) / originalSize * 100).toFixed(1);
      
      toast({
        title: "PDF compressed!",
        description: `File size reduced by ${reduction}%`,
      });
    } catch (error) {
      console.error("Compression error:", error);
      toast({
        title: "Compression failed",
        description: "There was an error compressing your PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size while maintaining quality"
      icon={Minimize2}
      colorClass="text-tool-compress"
      bgColorClass="bg-tool-compress/10"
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
            <h3 className="font-semibold text-foreground mb-4">File Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Original size:</span>
                <span className="font-medium text-foreground">{formatFileSize(originalSize)}</span>
              </div>
              {compressedSize > 0 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Compressed size:</span>
                    <span className="font-medium text-green-600">{formatFileSize(compressedSize)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reduction:</span>
                    <span className="font-medium text-green-600">
                      {((originalSize - compressedSize) / originalSize * 100).toFixed(1)}%
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <Button
          onClick={compressPdf}
          disabled={files.length === 0 || isProcessing}
          className="w-full py-6 text-lg bg-gradient-to-r from-tool-compress to-tool-compress/80 hover:from-tool-compress/90 hover:to-tool-compress/70"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Compressing...
            </>
          ) : (
            <>
              <Download className="w-5 h-5 mr-2" />
              Compress & Download
            </>
          )}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default CompressPdf;
