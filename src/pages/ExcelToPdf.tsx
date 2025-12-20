import { useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";
import html2pdf from "html2pdf.js";

const ExcelToPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const { toast } = useToast();

  const handleFilesChange = async (newFiles: File[]) => {
    setFiles(newFiles);
    setPreviewHtml(null);
    setSheetNames([]);
    setSelectedSheet("");
    setWorkbook(null);

    if (newFiles.length === 0) return;

    try {
      const file = newFiles[0];
      const arrayBuffer = await file.arrayBuffer();
      const wb = XLSX.read(arrayBuffer, { type: "array" });
      
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      
      if (wb.SheetNames.length > 0) {
        setSelectedSheet(wb.SheetNames[0]);
        generatePreview(wb, wb.SheetNames[0]);
      }
    } catch (error) {
      console.error("Error reading Excel file:", error);
      toast({
        title: "Error reading file",
        description: "Could not read the Excel file. Please try another file.",
        variant: "destructive",
      });
    }
  };

  const generatePreview = (wb: XLSX.WorkBook, sheetName: string) => {
    const worksheet = wb.Sheets[sheetName];
    const html = XLSX.utils.sheet_to_html(worksheet, { editable: false });
    
    // Wrap with styling
    const styledHtml = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <style>
          table { 
            border-collapse: collapse; 
            width: 100%; 
            margin: 0 auto;
            font-size: 12px;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 8px 12px; 
            text-align: left;
          }
          th { 
            background-color: #f5f5f5; 
            font-weight: bold;
          }
          tr:nth-child(even) { 
            background-color: #fafafa; 
          }
          tr:hover { 
            background-color: #f0f0f0; 
          }
        </style>
        ${html}
      </div>
    `;
    
    setPreviewHtml(styledHtml);
  };

  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (workbook) {
      generatePreview(workbook, sheetName);
    }
  };

  const convertToPdf = async () => {
    if (!previewHtml || files.length === 0) {
      toast({
        title: "No file loaded",
        description: "Please upload an Excel file first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const container = document.createElement("div");
      container.innerHTML = previewHtml;
      document.body.appendChild(container);

      const options = {
        margin: 10,
        filename: `${files[0].name.replace(/\.(xlsx?|csv)$/i, "")}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "landscape" as const },
      };

      await html2pdf().set(options).from(container).save();
      
      document.body.removeChild(container);

      toast({
        title: "PDF created!",
        description: "Your Excel file has been converted to PDF.",
      });
    } catch (error) {
      console.error("Error converting to PDF:", error);
      toast({
        title: "Conversion failed",
        description: "Could not convert the file to PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Excel to PDF"
      description="Convert Excel spreadsheets to PDF documents"
      icon={FileSpreadsheet}
      colorClass="text-green-500"
      bgColorClass="bg-green-500/10"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Upload Excel File</h3>
          <FileDropzone
            files={files}
            onFilesChange={handleFilesChange}
            accept=".xlsx,.xls,.csv"
            multiple={false}
            maxFiles={1}
          />
        </Card>

        {sheetNames.length > 1 && (
          <Card className="p-6">
            <div className="space-y-2">
              <Label>Select Sheet</Label>
              <Select value={selectedSheet} onValueChange={handleSheetChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a sheet" />
                </SelectTrigger>
                <SelectContent>
                  {sheetNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>
        )}

        {previewHtml && (
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Preview</h3>
            <div 
              className="overflow-auto max-h-[400px] border rounded-lg bg-white"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </Card>
        )}

        <Button
          onClick={convertToPdf}
          disabled={!files.length || isProcessing}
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

export default ExcelToPdf;
