import { useState, useEffect } from "react";
import { Image, Download, Loader2 } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Set worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js`;

const PdfToJpg = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [quality, setQuality] = useState<string>("high");
  const [images, setImages] = useState<string[]>([]);

  const qualitySettings = {
    low: { scale: 1, quality: 0.6 },
    medium: { scale: 1.5, quality: 0.8 },
    high: { scale: 2, quality: 0.92 },
  };

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    setImages([]);
  };

  const convertToJpg = async () => {
    if (files.length === 0) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file to convert.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setImages([]);

    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      const settings = qualitySettings[quality as keyof typeof qualitySettings];
      const convertedImages: string[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: settings.scale });
        
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;

        const imageUrl = canvas.toDataURL("image/jpeg", settings.quality);
        convertedImages.push(imageUrl);
      }

      setImages(convertedImages);

      toast({
        title: "Conversion complete!",
        description: `Converted ${numPages} page${numPages > 1 ? "s" : ""} to JPG`,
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

  const downloadImage = (imageUrl: string, index: number) => {
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `${files[0]?.name.replace(".pdf", "")}_page_${index + 1}.jpg`;
    link.click();
  };

  const downloadAll = () => {
    images.forEach((img, index) => {
      setTimeout(() => downloadImage(img, index), index * 200);
    });
  };

  return (
    <ToolLayout
      title="PDF to JPG"
      description="Convert PDF pages to high-quality JPG images"
      icon={Image}
      colorClass="text-tool-convert"
      bgColorClass="bg-tool-convert/10"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <FileDropzone
          files={files}
          onFilesChange={handleFilesChange}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && (
          <div className="bg-card rounded-xl p-6 border border-border/50">
            <h3 className="font-semibold text-foreground mb-4">Output Quality</h3>
            <Select value={quality} onValueChange={setQuality}>
              <SelectTrigger className="w-full max-w-xs">
                <SelectValue placeholder="Select quality" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low (faster, smaller files)</SelectItem>
                <SelectItem value="medium">Medium (balanced)</SelectItem>
                <SelectItem value="high">High (best quality)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <Button
          onClick={convertToJpg}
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
              <Image className="w-5 h-5 mr-2" />
              Convert to JPG
            </>
          )}
        </Button>

        {images.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Converted Images ({images.length})</h3>
              <Button onClick={downloadAll} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download All
              </Button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((img, index) => (
                <div key={index} className="relative group">
                  <img
                    src={img}
                    alt={`Page ${index + 1}`}
                    className="w-full rounded-lg border border-border/50 shadow-sm"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => downloadImage(img, index)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Page {index + 1}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
};

export default PdfToJpg;
