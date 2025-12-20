import { useState, useRef, useEffect } from "react";
import { FileSignature } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { PDFDocument } from "pdf-lib";
import { Canvas as FabricCanvas, PencilBrush } from "fabric";
import { pdfjsLib } from "@/lib/pdfjs";

const SignPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [typedName, setTypedName] = useState("");
  const [pdfPreview, setPdfPreview] = useState<string | null>(null);
  const [signaturePosition, setSignaturePosition] = useState({ x: 50, y: 50 });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Initialize signature canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 400,
      height: 150,
      backgroundColor: "#ffffff",
      isDrawingMode: true,
    });

    canvas.freeDrawingBrush = new PencilBrush(canvas);
    canvas.freeDrawingBrush.color = "#000000";
    canvas.freeDrawingBrush.width = 2;

    fabricCanvasRef.current = canvas;

    return () => {
      canvas.dispose();
    };
  }, []);

  // Load PDF preview
  useEffect(() => {
    if (files.length === 0) {
      setPdfPreview(null);
      return;
    }

    const loadPreview = async () => {
      try {
        const file = files[0];
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setTotalPages(pdf.numPages);
        
        const page = await pdf.getPage(currentPage);
        const scale = 1.5;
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
        console.error("Error loading PDF preview:", error);
      }
    };

    loadPreview();
  }, [files, currentPage]);

  const clearSignature = () => {
    if (fabricCanvasRef.current) {
      fabricCanvasRef.current.clear();
      fabricCanvasRef.current.backgroundColor = "#ffffff";
      fabricCanvasRef.current.renderAll();
    }
    setSignatureDataUrl(null);
  };

  const saveDrawnSignature = () => {
    if (!fabricCanvasRef.current) return;
    
    const objects = fabricCanvasRef.current.getObjects();
    if (objects.length === 0) {
      toast({
        title: "No signature",
        description: "Please draw your signature first.",
        variant: "destructive",
      });
      return;
    }

    const dataUrl = fabricCanvasRef.current.toDataURL({
      format: "png",
      multiplier: 2,
    });
    setSignatureDataUrl(dataUrl);
    toast({
      title: "Signature saved",
      description: "Your signature has been saved. Now place it on the PDF.",
    });
  };

  const generateTypedSignature = () => {
    if (!typedName.trim()) {
      toast({
        title: "No name",
        description: "Please type your name first.",
        variant: "destructive",
      });
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 100;
    const ctx = canvas.getContext("2d")!;
    
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.font = "italic 48px 'Brush Script MT', cursive, serif";
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);
    
    setSignatureDataUrl(canvas.toDataURL("image/png"));
    toast({
      title: "Signature generated",
      description: "Your typed signature has been created. Now place it on the PDF.",
    });
  };

  const handlePreviewMouseDown = (e: React.MouseEvent) => {
    if (!signatureDataUrl || !previewContainerRef.current) return;
    setIsDragging(true);
    updateSignaturePosition(e);
  };

  const handlePreviewMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !previewContainerRef.current) return;
    updateSignaturePosition(e);
  };

  const handlePreviewMouseUp = () => {
    setIsDragging(false);
  };

  const updateSignaturePosition = (e: React.MouseEvent) => {
    if (!previewContainerRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSignaturePosition({
      x: Math.max(0, Math.min(80, x)),
      y: Math.max(0, Math.min(85, y)),
    });
  };

  const signPdf = async () => {
    if (files.length === 0 || !signatureDataUrl) {
      toast({
        title: "Missing requirements",
        description: "Please upload a PDF and create a signature.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      
      // Convert signature to PNG bytes
      const signatureResponse = await fetch(signatureDataUrl);
      const signatureBytes = await signatureResponse.arrayBuffer();
      const signatureImage = await pdfDoc.embedPng(signatureBytes);
      
      const page = pdfDoc.getPage(currentPage - 1);
      const { width, height } = page.getSize();
      
      // Calculate signature dimensions (max 150px wide, maintain aspect ratio)
      const sigWidth = 150;
      const sigHeight = (signatureImage.height / signatureImage.width) * sigWidth;
      
      // Position based on percentage
      const xPos = (signaturePosition.x / 100) * width;
      const yPos = height - ((signaturePosition.y / 100) * height) - sigHeight;
      
      page.drawImage(signatureImage, {
        x: xPos,
        y: yPos,
        width: sigWidth,
        height: sigHeight,
      });
      
      const signedPdfBytes = await pdfDoc.save();
      const blob = new Blob([signedPdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = `signed_${file.name}`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      toast({
        title: "PDF signed successfully!",
        description: "Your signed PDF has been downloaded.",
      });
    } catch (error) {
      console.error("Error signing PDF:", error);
      toast({
        title: "Signing failed",
        description: "There was an error signing the PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Sign PDF"
      description="Add your electronic signature to PDF documents"
      icon={FileSignature}
      colorClass="text-pink-500"
      bgColorClass="bg-pink-500/10"
    >
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left: Upload and Signature */}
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
            <h3 className="font-semibold mb-4">2. Create Signature</h3>
            <Tabs defaultValue="draw" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="draw">Draw</TabsTrigger>
                <TabsTrigger value="type">Type</TabsTrigger>
              </TabsList>
              
              <TabsContent value="draw" className="space-y-4">
                <div className="border rounded-lg overflow-hidden bg-white">
                  <canvas ref={canvasRef} className="w-full" />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={clearSignature} className="flex-1">
                    Clear
                  </Button>
                  <Button onClick={saveDrawnSignature} className="flex-1">
                    Save Signature
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="type" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="typedName">Type your name</Label>
                  <Input
                    id="typedName"
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="John Doe"
                    className="text-lg"
                  />
                </div>
                {typedName && (
                  <div className="border rounded-lg p-4 bg-white text-center">
                    <span className="text-3xl italic font-serif text-black">{typedName}</span>
                  </div>
                )}
                <Button onClick={generateTypedSignature} className="w-full">
                  Use This Signature
                </Button>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        {/* Right: Preview and Sign */}
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">3. Place Signature & Sign</h3>
              {totalPages > 1 && (
                <div className="flex items-center gap-2 text-sm">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Prev
                  </Button>
                  <span>Page {currentPage} of {totalPages}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
            
            {pdfPreview ? (
              <div
                ref={previewContainerRef}
                className="relative border rounded-lg overflow-hidden cursor-crosshair select-none"
                onMouseDown={handlePreviewMouseDown}
                onMouseMove={handlePreviewMouseMove}
                onMouseUp={handlePreviewMouseUp}
                onMouseLeave={handlePreviewMouseUp}
              >
                <img src={pdfPreview} alt="PDF Preview" className="w-full" />
                {signatureDataUrl && (
                  <img
                    src={signatureDataUrl}
                    alt="Signature"
                    className="absolute pointer-events-none max-w-[150px] border-2 border-dashed border-pink-500"
                    style={{
                      left: `${signaturePosition.x}%`,
                      top: `${signaturePosition.y}%`,
                    }}
                  />
                )}
                {signatureDataUrl && (
                  <p className="absolute bottom-2 left-2 right-2 text-center text-xs bg-background/80 rounded px-2 py-1">
                    Click or drag to position your signature
                  </p>
                )}
              </div>
            ) : (
              <div className="aspect-[3/4] bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
                Upload a PDF to preview
              </div>
            )}
            
            <Button
              onClick={signPdf}
              disabled={!files.length || !signatureDataUrl || isProcessing}
              className="w-full mt-4"
              size="lg"
            >
              {isProcessing ? "Signing..." : "Sign & Download PDF"}
            </Button>
          </Card>
        </div>
      </div>
    </ToolLayout>
  );
};

export default SignPdf;
