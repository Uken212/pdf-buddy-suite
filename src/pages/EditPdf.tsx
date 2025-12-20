import { useState, useRef, useEffect } from "react";
import { Edit3, Type, Highlighter, Square, Circle, Minus, Trash2, Download } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { PDFDocument, rgb } from "pdf-lib";
import { Canvas as FabricCanvas, Rect, Circle as FabricCircle, IText, Line, FabricObject, FabricImage } from "fabric";
import { pdfjsLib } from "@/lib/pdfjs";

type Tool = "select" | "text" | "highlight" | "rectangle" | "circle" | "line";

const EditPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [activeColor, setActiveColor] = useState("#ff0000");
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [pdfArrayBuffer, setPdfArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 600, height: 800 });
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Store annotations per page
  const annotationsRef = useRef<Map<number, FabricObject[]>>(new Map());

  // Initialize fabric canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: canvasSize.width,
      height: canvasSize.height,
      backgroundColor: "#ffffff",
      selection: activeTool === "select",
    });

    fabricCanvasRef.current = canvas;

    return () => {
      canvas.dispose();
    };
  }, []);

  // Update canvas selection mode based on tool
  useEffect(() => {
    if (!fabricCanvasRef.current) return;
    fabricCanvasRef.current.selection = activeTool === "select";
    fabricCanvasRef.current.forEachObject((obj) => {
      obj.selectable = activeTool === "select";
      obj.evented = activeTool === "select";
    });
    fabricCanvasRef.current.renderAll();
  }, [activeTool]);

  // Load PDF and render page
  useEffect(() => {
    if (files.length === 0) {
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.clear();
        fabricCanvasRef.current.backgroundColor = "#ffffff";
        fabricCanvasRef.current.renderAll();
      }
      return;
    }

    const loadPdf = async () => {
      try {
        const file = files[0];
        const arrayBuffer = await file.arrayBuffer();
        setPdfArrayBuffer(arrayBuffer);
        
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setTotalPages(pdf.numPages);
        
        await renderPage(pdf, currentPage);
      } catch (error) {
        console.error("Error loading PDF:", error);
        toast({
          title: "Error loading PDF",
          description: "Could not load the PDF file.",
          variant: "destructive",
        });
      }
    };

    loadPdf();
  }, [files]);

  // Re-render when page changes
  useEffect(() => {
    if (!pdfArrayBuffer) return;

    const changePage = async () => {
      const pdf = await pdfjsLib.getDocument({ data: pdfArrayBuffer }).promise;
      await renderPage(pdf, currentPage);
    };

    changePage();
  }, [currentPage, pdfArrayBuffer]);

  const saveCurrentPageAnnotations = () => {
    if (!fabricCanvasRef.current) return;
    
    const objects = fabricCanvasRef.current.getObjects().filter(obj => {
      // Filter out the background image
      return obj.type !== "image";
    });
    annotationsRef.current.set(currentPage, objects);
  };

  const renderPage = async (pdf: any, pageNum: number) => {
    if (!fabricCanvasRef.current) return;

    // Save current annotations before switching
    saveCurrentPageAnnotations();

    const page = await pdf.getPage(pageNum);
    const scale = 1.5;
    const viewport = page.getViewport({ scale });

    // Create off-screen canvas for PDF rendering
    const tempCanvas = document.createElement("canvas");
    const context = tempCanvas.getContext("2d")!;
    tempCanvas.width = viewport.width;
    tempCanvas.height = viewport.height;

    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;

    // Update canvas size
    setCanvasSize({ width: viewport.width, height: viewport.height });
    fabricCanvasRef.current.setDimensions({
      width: viewport.width,
      height: viewport.height,
    });

    // Clear and set background
    fabricCanvasRef.current.clear();
    
    const dataUrl = tempCanvas.toDataURL("image/png");
    
    // Load background image
    const bgImage = await FabricImage.fromURL(dataUrl);
    bgImage.set({
      selectable: false,
      evented: false,
    });
    fabricCanvasRef.current.add(bgImage);
    fabricCanvasRef.current.sendObjectToBack(bgImage);
    // Restore annotations for this page
    const savedAnnotations = annotationsRef.current.get(pageNum);
    if (savedAnnotations) {
      savedAnnotations.forEach(obj => {
        fabricCanvasRef.current?.add(obj);
      });
    }

    fabricCanvasRef.current.renderAll();
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!fabricCanvasRef.current || activeTool === "select") return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let newObject: FabricObject | null = null;

    switch (activeTool) {
      case "text":
        newObject = new IText("Edit text", {
          left: x,
          top: y,
          fontSize: 20,
          fill: activeColor,
          fontFamily: "Arial",
        });
        break;

      case "highlight":
        newObject = new Rect({
          left: x - 50,
          top: y - 10,
          width: 100,
          height: 24,
          fill: activeColor,
          opacity: 0.3,
          rx: 2,
          ry: 2,
        });
        break;

      case "rectangle":
        newObject = new Rect({
          left: x - 40,
          top: y - 30,
          width: 80,
          height: 60,
          fill: "transparent",
          stroke: activeColor,
          strokeWidth: strokeWidth,
        });
        break;

      case "circle":
        newObject = new FabricCircle({
          left: x - 30,
          top: y - 30,
          radius: 30,
          fill: "transparent",
          stroke: activeColor,
          strokeWidth: strokeWidth,
        });
        break;

      case "line":
        newObject = new Line([x, y, x + 100, y], {
          stroke: activeColor,
          strokeWidth: strokeWidth,
        });
        break;
    }

    if (newObject) {
      fabricCanvasRef.current.add(newObject);
      fabricCanvasRef.current.setActiveObject(newObject);
      fabricCanvasRef.current.renderAll();
      setActiveTool("select");
    }
  };

  const deleteSelected = () => {
    if (!fabricCanvasRef.current) return;
    
    const activeObjects = fabricCanvasRef.current.getActiveObjects();
    if (activeObjects.length === 0) {
      toast({
        title: "No selection",
        description: "Select an annotation to delete.",
        variant: "destructive",
      });
      return;
    }

    activeObjects.forEach(obj => {
      fabricCanvasRef.current?.remove(obj);
    });
    fabricCanvasRef.current.discardActiveObject();
    fabricCanvasRef.current.renderAll();
  };

  const downloadEditedPdf = async () => {
    if (!pdfArrayBuffer || !fabricCanvasRef.current) {
      toast({
        title: "No PDF loaded",
        description: "Please upload a PDF first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Save current page annotations
      saveCurrentPageAnnotations();

      const pdfDoc = await PDFDocument.load(pdfArrayBuffer);
      
      // Process each page with annotations
      for (const [pageNum, annotations] of annotationsRef.current.entries()) {
        if (annotations.length === 0) continue;

        const page = pdfDoc.getPage(pageNum - 1);
        const { width, height } = page.getSize();
        const scale = 1.5; // Match the render scale

        for (const obj of annotations) {
          const objLeft = (obj.left || 0) / scale;
          const objTop = (obj.top || 0) / scale;
          const pdfY = height - objTop;

          // Parse color
          const colorStr = (obj.stroke || obj.fill || "#000000") as string;
          const hexColor = colorStr.replace("#", "");
          const r = parseInt(hexColor.slice(0, 2), 16) / 255;
          const g = parseInt(hexColor.slice(2, 4), 16) / 255;
          const b = parseInt(hexColor.slice(4, 6), 16) / 255;

          if (obj.type === "i-text") {
            const textObj = obj as IText;
            page.drawText(textObj.text || "", {
              x: objLeft,
              y: pdfY - (textObj.fontSize || 20) / scale,
              size: (textObj.fontSize || 20) / scale,
              color: rgb(r, g, b),
            });
          } else if (obj.type === "rect") {
            const rectObj = obj as Rect;
            const rectWidth = (rectObj.width || 0) / scale;
            const rectHeight = (rectObj.height || 0) / scale;
            
            if (rectObj.fill && rectObj.fill !== "transparent") {
              // Highlight
              page.drawRectangle({
                x: objLeft,
                y: pdfY - rectHeight,
                width: rectWidth,
                height: rectHeight,
                color: rgb(r, g, b),
                opacity: rectObj.opacity || 0.3,
              });
            } else {
              // Rectangle outline
              page.drawRectangle({
                x: objLeft,
                y: pdfY - rectHeight,
                width: rectWidth,
                height: rectHeight,
                borderColor: rgb(r, g, b),
                borderWidth: (rectObj.strokeWidth || 2) / scale,
              });
            }
          } else if (obj.type === "circle") {
            const circleObj = obj as FabricCircle;
            const radius = (circleObj.radius || 0) / scale;
            page.drawCircle({
              x: objLeft + radius,
              y: pdfY - radius,
              size: radius,
              borderColor: rgb(r, g, b),
              borderWidth: (circleObj.strokeWidth || 2) / scale,
            });
          } else if (obj.type === "line") {
            const lineObj = obj as Line;
            const x1 = (lineObj.x1 || 0) / scale;
            const y1 = height - (lineObj.y1 || 0) / scale;
            const x2 = (lineObj.x2 || 0) / scale;
            const y2 = height - (lineObj.y2 || 0) / scale;
            page.drawLine({
              start: { x: x1, y: y1 },
              end: { x: x2, y: y2 },
              color: rgb(r, g, b),
              thickness: (lineObj.strokeWidth || 2) / scale,
            });
          }
        }
      }

      const editedPdfBytes = await pdfDoc.save();
      const blob = new Blob([editedPdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = `edited_${files[0].name}`;
      link.click();
      
      URL.revokeObjectURL(url);

      toast({
        title: "PDF saved!",
        description: "Your edited PDF has been downloaded.",
      });
    } catch (error) {
      console.error("Error saving PDF:", error);
      toast({
        title: "Error saving PDF",
        description: "Could not save the edited PDF.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const tools = [
    { id: "select" as Tool, icon: Edit3, label: "Select" },
    { id: "text" as Tool, icon: Type, label: "Text" },
    { id: "highlight" as Tool, icon: Highlighter, label: "Highlight" },
    { id: "rectangle" as Tool, icon: Square, label: "Rectangle" },
    { id: "circle" as Tool, icon: Circle, label: "Circle" },
    { id: "line" as Tool, icon: Minus, label: "Line" },
  ];

  const colors = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#000000", "#ffffff"];

  return (
    <ToolLayout
      title="Edit PDF"
      description="Add text annotations, highlights, and shapes to your PDF"
      icon={Edit3}
      colorClass="text-purple-500"
      bgColorClass="bg-purple-500/10"
    >
      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-3">Upload PDF</h3>
            <FileDropzone
              files={files}
              onFilesChange={setFiles}
              accept=".pdf"
              multiple={false}
              maxFiles={1}
            />
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3">Tools</h3>
            <div className="grid grid-cols-3 gap-2">
              {tools.map((tool) => (
                <Button
                  key={tool.id}
                  variant={activeTool === tool.id ? "default" : "outline"}
                  size="sm"
                  className="flex flex-col h-auto py-2 gap-1"
                  onClick={() => setActiveTool(tool.id)}
                >
                  <tool.icon className="w-4 h-4" />
                  <span className="text-xs">{tool.label}</span>
                </Button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3">Color</h3>
            <div className="grid grid-cols-4 gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    activeColor === color ? "scale-110 border-foreground" : "border-border"
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setActiveColor(color)}
                />
              ))}
            </div>
            <div className="mt-3">
              <Label htmlFor="customColor" className="text-sm">Custom</Label>
              <Input
                id="customColor"
                type="color"
                value={activeColor}
                onChange={(e) => setActiveColor(e.target.value)}
                className="w-full h-8 p-1 cursor-pointer"
              />
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3">Stroke Width</h3>
            <Slider
              value={[strokeWidth]}
              onValueChange={(v) => setStrokeWidth(v[0])}
              min={1}
              max={10}
              step={1}
            />
            <p className="text-sm text-muted-foreground mt-2">{strokeWidth}px</p>
          </Card>

          <Card className="p-4 space-y-2">
            <Button
              variant="destructive"
              size="sm"
              className="w-full gap-2"
              onClick={deleteSelected}
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected
            </Button>
            <Button
              size="sm"
              className="w-full gap-2"
              onClick={downloadEditedPdf}
              disabled={!files.length || isProcessing}
            >
              <Download className="w-4 h-4" />
              {isProcessing ? "Saving..." : "Download PDF"}
            </Button>
          </Card>
        </div>

        {/* Canvas Area */}
        <Card className="p-4">
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm">
                Page {currentPage} of {totalPages}
              </span>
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
          
          <div 
            ref={containerRef}
            className="overflow-auto border rounded-lg bg-muted/50 flex justify-center p-4"
            style={{ maxHeight: "70vh" }}
          >
            {files.length > 0 ? (
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="shadow-lg cursor-crosshair"
              />
            ) : (
              <div className="aspect-[3/4] w-full max-w-md bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
                Upload a PDF to start editing
              </div>
            )}
          </div>
        </Card>
      </div>
    </ToolLayout>
  );
};

export default EditPdf;
