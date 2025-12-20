import { useState } from "react";
import { Presentation, Download } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import JSZip from "jszip";
import html2pdf from "html2pdf.js";

interface SlideContent {
  slideNumber: number;
  texts: string[];
}

const PptToPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [slides, setSlides] = useState<SlideContent[]>([]);
  const { toast } = useToast();

  const extractTextFromXml = (xmlString: string): string[] => {
    const texts: string[] = [];
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "application/xml");
    
    // Extract text from <a:t> elements (PowerPoint text elements)
    const textElements = xmlDoc.getElementsByTagName("a:t");
    for (let i = 0; i < textElements.length; i++) {
      const text = textElements[i].textContent?.trim();
      if (text) {
        texts.push(text);
      }
    }
    
    return texts;
  };

  const handleFilesChange = async (newFiles: File[]) => {
    setFiles(newFiles);
    setSlides([]);

    if (newFiles.length === 0) return;

    try {
      const file = newFiles[0];
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      
      const slideContents: SlideContent[] = [];
      
      // Find all slide XML files
      const slideFiles: string[] = [];
      zip.forEach((relativePath) => {
        if (relativePath.match(/ppt\/slides\/slide\d+\.xml$/)) {
          slideFiles.push(relativePath);
        }
      });
      
      // Sort slides by number
      slideFiles.sort((a, b) => {
        const numA = parseInt(a.match(/slide(\d+)\.xml$/)?.[1] || "0");
        const numB = parseInt(b.match(/slide(\d+)\.xml$/)?.[1] || "0");
        return numA - numB;
      });
      
      // Extract content from each slide
      for (let i = 0; i < slideFiles.length; i++) {
        const slideFile = zip.file(slideFiles[i]);
        if (slideFile) {
          const xmlContent = await slideFile.async("string");
          const texts = extractTextFromXml(xmlContent);
          slideContents.push({
            slideNumber: i + 1,
            texts,
          });
        }
      }
      
      setSlides(slideContents);
      
      if (slideContents.length === 0) {
        toast({
          title: "No slides found",
          description: "Could not extract slides from the PowerPoint file.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error reading PowerPoint file:", error);
      toast({
        title: "Error reading file",
        description: "Could not read the PowerPoint file. Please try another file.",
        variant: "destructive",
      });
    }
  };

  const generateHtml = (): string => {
    let html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif;">
        <style>
          .slide {
            page-break-after: always;
            min-height: 500px;
            padding: 40px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 8px;
            margin-bottom: 20px;
            display: flex;
            flex-direction: column;
          }
          .slide:last-child {
            page-break-after: avoid;
          }
          .slide-number {
            font-size: 14px;
            opacity: 0.7;
            margin-bottom: 20px;
          }
          .slide-title {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 24px;
          }
          .slide-content {
            font-size: 18px;
            line-height: 1.6;
          }
          .slide-content p {
            margin: 8px 0;
          }
        </style>
    `;

    slides.forEach((slide) => {
      const title = slide.texts[0] || `Slide ${slide.slideNumber}`;
      const content = slide.texts.slice(1);
      
      html += `
        <div class="slide">
          <div class="slide-number">Slide ${slide.slideNumber}</div>
          <div class="slide-title">${title}</div>
          <div class="slide-content">
            ${content.map(text => `<p>${text}</p>`).join("")}
          </div>
        </div>
      `;
    });

    html += "</div>";
    return html;
  };

  const convertToPdf = async () => {
    if (slides.length === 0) {
      toast({
        title: "No slides to convert",
        description: "Please upload a PowerPoint file first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const html = generateHtml();
      const container = document.createElement("div");
      container.innerHTML = html;
      document.body.appendChild(container);

      const options = {
        margin: 10,
        filename: `${files[0].name.replace(/\.pptx?$/i, "")}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "landscape" as const },
      };

      await html2pdf().set(options).from(container).save();
      
      document.body.removeChild(container);

      toast({
        title: "PDF created!",
        description: "Your PowerPoint has been converted to PDF.",
      });
    } catch (error) {
      console.error("Error converting to PDF:", error);
      toast({
        title: "Conversion failed",
        description: "Could not convert to PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="PowerPoint to PDF"
      description="Convert PowerPoint presentations to PDF documents"
      icon={Presentation}
      colorClass="text-orange-500"
      bgColorClass="bg-orange-500/10"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Upload PowerPoint File</h3>
          <FileDropzone
            files={files}
            onFilesChange={handleFilesChange}
            accept=".pptx,.ppt"
            multiple={false}
            maxFiles={1}
          />
        </Card>

        {slides.length > 0 && (
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Preview ({slides.length} slides)</h3>
            <div className="space-y-4 max-h-[400px] overflow-auto">
              {slides.map((slide) => (
                <div
                  key={slide.slideNumber}
                  className="p-4 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                >
                  <div className="text-sm opacity-70 mb-2">Slide {slide.slideNumber}</div>
                  {slide.texts[0] && (
                    <div className="text-xl font-bold mb-2">{slide.texts[0]}</div>
                  )}
                  {slide.texts.slice(1).length > 0 && (
                    <div className="text-sm space-y-1">
                      {slide.texts.slice(1).map((text, idx) => (
                        <p key={idx}>{text}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        <Button
          onClick={convertToPdf}
          disabled={slides.length === 0 || isProcessing}
          className="w-full gap-2"
          size="lg"
        >
          <Download className="w-5 h-5" />
          {isProcessing ? "Converting..." : "Convert to PDF"}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default PptToPdf;
