import { useState } from "react";
import { FileImage, Download, Loader2 } from "lucide-react";
import { pdfjsLib } from "@/lib/pdfjs";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const PdfToPng = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [quality, setQuality] = useState<string>("high");
  const [transparent, setTransparent] = useState(false);
  const [images, setImages] = useState<string[]>([]);

  const qualitySettings = {
    low: { scale: 1 },
    medium: { scale: 1.5 },
    high: { scale: 2 },
  };

  const handleFilesChange = (newFiles: File[]) => {
    setFiles(newFiles);
    setImages([]);
  };

  const convertToPng = async () => {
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

        // Set background - transparent or white
        if (!transparent) {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;

        const imageUrl = canvas.toDataURL("image/png");
        convertedImages.push(imageUrl);
      }

      setImages(convertedImages);

      toast({
        title: "Conversion complete!",
        description: `Converted ${numPages} page${numPages > 1 ? "s" : ""} to PNG`,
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
    link.download = `${files[0]?.name.replace(".pdf", "")}_page_${index + 1}.png`;
    link.click();
  };

  const downloadAll = () => {
    images.forEach((img, index) => {
      setTimeout(() => downloadImage(img, index), index * 200);
    });
  };

  return (
    <ToolLayout
      title="PDF to PNG"
      description="Convert PDF pages to PNG images with transparency support"
      icon={FileImage}
      colorClass="text-tool-unlock"
      bgColorClass="bg-tool-unlock/10"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <FileDropzone
          files={files}
          onFilesChange={handleFilesChange}
          accept=".pdf"
          multiple={false}
        />

        {files.length > 0 && (
          <div className="bg-card rounded-xl p-6 border border-border/50 space-y-6">
            <div>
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

            <div className="flex items-center space-x-3">
              <Switch
                id="transparent"
                checked={transparent}
                onCheckedChange={setTransparent}
              />
              <Label htmlFor="transparent" className="text-foreground">
                Transparent background
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Enable to remove white background and keep transparency (useful for logos and graphics)
            </p>
          </div>
        )}

        <Button
          onClick={convertToPng}
          disabled={files.length === 0 || isProcessing}
          className="w-full py-6 text-lg bg-gradient-to-r from-tool-unlock to-tool-unlock/80 hover:from-tool-unlock/90 hover:to-tool-unlock/70"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Converting...
            </>
          ) : (
            <>
              <FileImage className="w-5 h-5 mr-2" />
              Convert to PNG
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
                  <div className={`rounded-lg border border-border/50 shadow-sm overflow-hidden ${transparent ? 'bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%3E%3Crect%20fill%3D%22%23ccc%22%20x%3D%220%22%20y%3D%220%22%20width%3D%228%22%20height%3D%228%22%2F%3E%3Crect%20fill%3D%22%23fff%22%20x%3D%228%22%20y%3D%220%22%20width%3D%228%22%20height%3D%228%22%2F%3E%3Crect%20fill%3D%22%23fff%22%20x%3D%220%22%20y%3D%228%22%20width%3D%228%22%20height%3D%228%22%2F%3E%3Crect%20fill%3D%22%23ccc%22%20x%3D%228%22%20y%3D%228%22%20width%3D%228%22%20height%3D%228%22%2F%3E%3C%2Fsvg%3E")]' : ''}`}>
                    <img
                      src={img}
                      alt={`Page ${index + 1}`}
                      className="w-full"
                    />
                  </div>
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

export default PdfToPng;
