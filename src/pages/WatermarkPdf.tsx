import { useState, useEffect } from "react";
import { Droplets, Download, Type, Image } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { pdfjsLib } from "@/lib/pdfjs";

type Position = "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right" | "tile";

const WatermarkPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [watermarkType, setWatermarkType] = useState<"text" | "image">("text");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [fontSize, setFontSize] = useState(48);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(-45);
  const [position, setPosition] = useState<Position>("center");
  const [color, setColor] = useState("#ff0000");
  const [pdfPreview, setPdfPreview] = useState<string | null>(null);
  const { toast } = useToast();

  // Generate preview
  useEffect(() => {
    if (files.length === 0) {
      setPdfPreview(null);
      return;
    }

    const loadPreview = async () => {
      try {
        const file = files[0];
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
        const page = await pdf.getPage(1);
        const scale = 1;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;

        setPdfPreview(canvas.toDataURL("image/png"));
      } catch (error) {
        console.error("Error loading preview:", error);
      }
    };

    loadPreview();
  }, [files]);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16) / 255,
          g: parseInt(result[2], 16) / 255,
          b: parseInt(result[3], 16) / 255,
        }
      : { r: 1, g: 0, b: 0 };
  };

  const getPositions = (pageWidth: number, pageHeight: number, textWidth: number, textHeight: number): { x: number; y: number }[] => {
    const padding = 50;
    
    switch (position) {
      case "center":
        return [{ x: (pageWidth - textWidth) / 2, y: (pageHeight - textHeight) / 2 }];
      case "top-left":
        return [{ x: padding, y: pageHeight - padding - textHeight }];
      case "top-right":
        return [{ x: pageWidth - padding - textWidth, y: pageHeight - padding - textHeight }];
      case "bottom-left":
        return [{ x: padding, y: padding }];
      case "bottom-right":
        return [{ x: pageWidth - padding - textWidth, y: padding }];
      case "tile":
        const positions: { x: number; y: number }[] = [];
        const spacingX = 200;
        const spacingY = 150;
        for (let y = padding; y < pageHeight; y += spacingY) {
          for (let x = padding; x < pageWidth; x += spacingX) {
            positions.push({ x, y });
          }
        }
        return positions;
      default:
        return [{ x: (pageWidth - textWidth) / 2, y: (pageHeight - textHeight) / 2 }];
    }
  };

  const addWatermark = async () => {
    if (files.length === 0) {
      toast({
        title: "No PDF",
        description: "Please upload a PDF file first.",
        variant: "destructive",
      });
      return;
    }

    if (watermarkType === "image" && !imageFile) {
      toast({
        title: "No watermark image",
        description: "Please upload a watermark image.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const { r, g, b } = hexToRgb(color);

      if (watermarkType === "text") {
        const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
        const textHeight = fontSize;

        for (const page of pages) {
          const { width, height } = page.getSize();
          const positions = getPositions(width, height, textWidth, textHeight);

          for (const pos of positions) {
            page.drawText(watermarkText, {
              x: pos.x,
              y: pos.y,
              size: fontSize,
              font,
              color: rgb(r, g, b),
              opacity,
              rotate: degrees(rotation),
            });
          }
        }
      } else if (watermarkType === "image" && imageFile) {
        const imageBytes = await imageFile.arrayBuffer();
        let embeddedImage;
        
        if (imageFile.type === "image/png") {
          embeddedImage = await pdfDoc.embedPng(imageBytes);
        } else {
          embeddedImage = await pdfDoc.embedJpg(imageBytes);
        }

        const imgWidth = 150;
        const imgHeight = (embeddedImage.height / embeddedImage.width) * imgWidth;

        for (const page of pages) {
          const { width, height } = page.getSize();
          const positions = getPositions(width, height, imgWidth, imgHeight);

          for (const pos of positions) {
            page.drawImage(embeddedImage, {
              x: pos.x,
              y: pos.y,
              width: imgWidth,
              height: imgHeight,
              opacity,
              rotate: degrees(rotation),
            });
          }
        }
      }

      const watermarkedPdfBytes = await pdfDoc.save();
      const blob = new Blob([watermarkedPdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `watermarked_${file.name}`;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "Watermark added!",
        description: "Your watermarked PDF has been downloaded.",
      });
    } catch (error) {
      console.error("Error adding watermark:", error);
      toast({
        title: "Error",
        description: "Could not add watermark. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
    }
  };

  const colors = ["#ff0000", "#0000ff", "#000000", "#888888", "#ff6600", "#00aa00"];

  return (
    <ToolLayout
      title="Watermark PDF"
      description="Add text or image watermarks to your PDF documents"
      icon={Droplets}
      colorClass="text-cyan-500"
      bgColorClass="bg-cyan-500/10"
    >
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left: Settings */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">1. Upload PDF</h3>
            <FileDropzone
              files={files}
              onFilesChange={setFiles}
              accept=".pdf"
              multiple={false}
              maxFiles={1}
            />
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">2. Watermark Settings</h3>
            <Tabs value={watermarkType} onValueChange={(v) => setWatermarkType(v as "text" | "image")}>
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="text" className="gap-2">
                  <Type className="w-4 h-4" />
                  Text
                </TabsTrigger>
                <TabsTrigger value="image" className="gap-2">
                  <Image className="w-4 h-4" />
                  Image
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-4">
                <div className="space-y-2">
                  <Label>Watermark Text</Label>
                  <Input
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="Enter watermark text"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Font Size: {fontSize}px</Label>
                  <Slider
                    value={[fontSize]}
                    onValueChange={(v) => setFontSize(v[0])}
                    min={12}
                    max={120}
                    step={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex gap-2 flex-wrap">
                    {colors.map((c) => (
                      <button
                        key={c}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${
                          color === c ? "scale-110 border-foreground" : "border-border"
                        }`}
                        style={{ backgroundColor: c }}
                        onClick={() => setColor(c)}
                      />
                    ))}
                    <Input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-8 h-8 p-0 cursor-pointer"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="image" className="space-y-4">
                <div className="space-y-2">
                  <Label>Watermark Image</Label>
                  <Input
                    type="file"
                    accept=".png,.jpg,.jpeg"
                    onChange={handleImageUpload}
                  />
                  {imageFile && (
                    <p className="text-sm text-muted-foreground">Selected: {imageFile.name}</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="space-y-4 mt-6 pt-4 border-t">
              <div className="space-y-2">
                <Label>Opacity: {Math.round(opacity * 100)}%</Label>
                <Slider
                  value={[opacity]}
                  onValueChange={(v) => setOpacity(v[0])}
                  min={0.05}
                  max={1}
                  step={0.05}
                />
              </div>

              <div className="space-y-2">
                <Label>Rotation: {rotation}°</Label>
                <Slider
                  value={[rotation]}
                  onValueChange={(v) => setRotation(v[0])}
                  min={-90}
                  max={90}
                  step={5}
                />
              </div>

              <div className="space-y-2">
                <Label>Position</Label>
                <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="top-left">Top Left</SelectItem>
                    <SelectItem value="top-right">Top Right</SelectItem>
                    <SelectItem value="bottom-left">Bottom Left</SelectItem>
                    <SelectItem value="bottom-right">Bottom Right</SelectItem>
                    <SelectItem value="tile">Tile (Repeat)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Preview */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Preview</h3>
            <div className="relative border rounded-lg overflow-hidden bg-muted/50 min-h-[400px] flex items-center justify-center">
              {pdfPreview ? (
                <div className="relative">
                  <img src={pdfPreview} alt="PDF Preview" className="max-w-full" />
                  {/* Watermark overlay preview */}
                  <div 
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{
                      ...(position === "top-left" && { alignItems: "flex-start", justifyContent: "flex-start", padding: "20px" }),
                      ...(position === "top-right" && { alignItems: "flex-start", justifyContent: "flex-end", padding: "20px" }),
                      ...(position === "bottom-left" && { alignItems: "flex-end", justifyContent: "flex-start", padding: "20px" }),
                      ...(position === "bottom-right" && { alignItems: "flex-end", justifyContent: "flex-end", padding: "20px" }),
                    }}
                  >
                    {watermarkType === "text" ? (
                      <span
                        style={{
                          fontSize: `${fontSize / 3}px`,
                          color: color,
                          opacity: opacity,
                          transform: `rotate(${rotation}deg)`,
                          fontWeight: "bold",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {watermarkText}
                      </span>
                    ) : imageFile ? (
                      <img
                        src={URL.createObjectURL(imageFile)}
                        alt="Watermark"
                        style={{
                          maxWidth: "100px",
                          opacity: opacity,
                          transform: `rotate(${rotation}deg)`,
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Upload a PDF to preview</p>
              )}
            </div>

            <Button
              onClick={addWatermark}
              disabled={!files.length || isProcessing}
              className="w-full mt-4 gap-2"
              size="lg"
            >
              <Download className="w-5 h-5" />
              {isProcessing ? "Processing..." : "Add Watermark & Download"}
            </Button>
          </Card>
        </div>
      </div>
    </ToolLayout>
  );
};

export default WatermarkPdf;
