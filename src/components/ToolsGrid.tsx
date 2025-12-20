import { 
  Layers, 
  Scissors, 
  FileDown, 
  RefreshCw, 
  RotateCw, 
  Unlock, 
  PenTool, 
  FileSignature,
  FileImage,
  FileType,
  FileSpreadsheet,
  Presentation,
  Image,
  FileText
} from "lucide-react";
import ToolCard from "./ToolCard";

const popularTools = [
  {
    icon: Layers,
    title: "Merge PDF",
    description: "Combine multiple PDF files into one document quickly and easily.",
    colorClass: "text-tool-merge",
    bgColorClass: "bg-tool-merge/10",
  },
  {
    icon: Scissors,
    title: "Split PDF",
    description: "Separate one PDF into multiple files or extract specific pages.",
    colorClass: "text-tool-split",
    bgColorClass: "bg-tool-split/10",
  },
  {
    icon: FileDown,
    title: "Compress PDF",
    description: "Reduce file size while maintaining document quality.",
    colorClass: "text-tool-compress",
    bgColorClass: "bg-tool-compress/10",
  },
  {
    icon: RefreshCw,
    title: "PDF to Word",
    description: "Convert PDF documents to editable Word files.",
    colorClass: "text-tool-convert",
    bgColorClass: "bg-tool-convert/10",
  },
  {
    icon: RotateCw,
    title: "Rotate PDF",
    description: "Rotate pages in your PDF to the correct orientation.",
    colorClass: "text-tool-rotate",
    bgColorClass: "bg-tool-rotate/10",
  },
  {
    icon: Unlock,
    title: "Unlock PDF",
    description: "Remove password protection from secured PDF files.",
    colorClass: "text-tool-unlock",
    bgColorClass: "bg-tool-unlock/10",
  },
  {
    icon: PenTool,
    title: "Edit PDF",
    description: "Add text, images, shapes, and annotations to your PDF.",
    colorClass: "text-tool-edit",
    bgColorClass: "bg-tool-edit/10",
  },
  {
    icon: FileSignature,
    title: "Sign PDF",
    description: "Add your signature to PDF documents electronically.",
    colorClass: "text-tool-sign",
    bgColorClass: "bg-tool-sign/10",
  },
];

const convertTools = [
  {
    icon: FileImage,
    title: "PDF to JPG",
    description: "Convert PDF pages to high-quality JPG images.",
    colorClass: "text-tool-merge",
    bgColorClass: "bg-tool-merge/10",
  },
  {
    icon: Image,
    title: "JPG to PDF",
    description: "Transform JPG images into PDF documents.",
    colorClass: "text-tool-split",
    bgColorClass: "bg-tool-split/10",
  },
  {
    icon: FileType,
    title: "Word to PDF",
    description: "Convert Word documents to PDF format instantly.",
    colorClass: "text-tool-convert",
    bgColorClass: "bg-tool-convert/10",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel to PDF",
    description: "Transform Excel spreadsheets into PDF files.",
    colorClass: "text-tool-edit",
    bgColorClass: "bg-tool-edit/10",
  },
  {
    icon: Presentation,
    title: "PPT to PDF",
    description: "Convert PowerPoint presentations to PDF.",
    colorClass: "text-tool-rotate",
    bgColorClass: "bg-tool-rotate/10",
  },
  {
    icon: FileText,
    title: "PDF to PNG",
    description: "Extract PDF pages as PNG images with transparency.",
    colorClass: "text-tool-unlock",
    bgColorClass: "bg-tool-unlock/10",
  },
];

const ToolsGrid = () => {
  return (
    <section id="tools" className="py-20 md:py-28">
      <div className="container mx-auto px-4">
        {/* Popular Tools */}
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium mb-4">
            Most Popular
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Essential PDF Tools
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Our most-used tools to handle all your PDF needs efficiently and securely.
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {popularTools.map((tool, index) => (
            <ToolCard key={tool.title} {...tool} delay={index * 50} />
          ))}
        </div>

        {/* Convert Tools */}
        <div id="convert" className="text-center mb-12 scroll-mt-20">
          <span className="inline-block px-4 py-1.5 bg-secondary/10 text-secondary rounded-full text-sm font-medium mb-4">
            Convert
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Convert From & To PDF
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Transform your files between PDF and other popular formats seamlessly.
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {convertTools.map((tool, index) => (
            <ToolCard key={tool.title} {...tool} delay={index * 50} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ToolsGrid;
