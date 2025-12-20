import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import MergePdf from "./pages/MergePdf";
import SplitPdf from "./pages/SplitPdf";
import RotatePdf from "./pages/RotatePdf";
import JpgToPdf from "./pages/JpgToPdf";
import CompressPdf from "./pages/CompressPdf";
import PdfToJpg from "./pages/PdfToJpg";
import PdfToWord from "./pages/PdfToWord";
import PdfToPng from "./pages/PdfToPng";
import UnlockPdf from "./pages/UnlockPdf";
import WordToPdf from "./pages/WordToPdf";
import SignPdf from "./pages/SignPdf";
import EditPdf from "./pages/EditPdf";
import ExcelToPdf from "./pages/ExcelToPdf";
import PptToPdf from "./pages/PptToPdf";
import WatermarkPdf from "./pages/WatermarkPdf";
import ReorderPdf from "./pages/ReorderPdf";
import DeletePages from "./pages/DeletePages";
import ProtectPdf from "./pages/ProtectPdf";
import ComingSoon from "./pages/ComingSoon";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/merge-pdf" element={<MergePdf />} />
          <Route path="/split-pdf" element={<SplitPdf />} />
          <Route path="/rotate-pdf" element={<RotatePdf />} />
          <Route path="/jpg-to-pdf" element={<JpgToPdf />} />
          <Route path="/compress-pdf" element={<CompressPdf />} />
          <Route path="/pdf-to-jpg" element={<PdfToJpg />} />
          <Route path="/pdf-to-word" element={<PdfToWord />} />
          <Route path="/pdf-to-png" element={<PdfToPng />} />
          <Route path="/unlock-pdf" element={<UnlockPdf />} />
          <Route path="/edit-pdf" element={<EditPdf />} />
          <Route path="/sign-pdf" element={<SignPdf />} />
          <Route path="/word-to-pdf" element={<WordToPdf />} />
          <Route path="/excel-to-pdf" element={<ExcelToPdf />} />
          <Route path="/ppt-to-pdf" element={<PptToPdf />} />
          <Route path="/watermark-pdf" element={<WatermarkPdf />} />
          <Route path="/reorder-pdf" element={<ReorderPdf />} />
          <Route path="/delete-pages" element={<DeletePages />} />
          <Route path="/protect-pdf" element={<ProtectPdf />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
