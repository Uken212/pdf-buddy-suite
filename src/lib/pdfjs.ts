import * as pdfjsLib from "pdfjs-dist";

// Use unpkg CDN with the legacy build for better compatibility
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs`;

export { pdfjsLib };
