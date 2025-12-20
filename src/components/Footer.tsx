import { FileText, Heart } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer id="organize" className="bg-foreground text-background py-16 scroll-mt-20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl">One Page Tools</span>
            </Link>
            <p className="text-background/70 text-sm leading-relaxed">
              The ultimate suite of free online PDF tools. Work smarter, not harder.
            </p>
          </div>

          {/* PDF Tools */}
          <div>
            <h4 className="font-semibold text-lg mb-4">PDF Tools</h4>
            <ul className="space-y-3">
              <li><Link to="/merge-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Merge PDF</Link></li>
              <li><Link to="/split-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Split PDF</Link></li>
              <li><Link to="/compress-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Compress PDF</Link></li>
              <li><Link to="/edit-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Edit PDF</Link></li>
              <li><Link to="/sign-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Sign PDF</Link></li>
            </ul>
          </div>

          {/* Convert */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Convert</h4>
            <ul className="space-y-3">
              <li><Link to="/pdf-to-word" className="text-background/70 hover:text-background transition-colors text-sm">PDF to Word</Link></li>
              <li><Link to="/pdf-to-jpg" className="text-background/70 hover:text-background transition-colors text-sm">PDF to JPG</Link></li>
              <li><Link to="/word-to-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Word to PDF</Link></li>
              <li><Link to="/jpg-to-pdf" className="text-background/70 hover:text-background transition-colors text-sm">JPG to PDF</Link></li>
              <li><Link to="/excel-to-pdf" className="text-background/70 hover:text-background transition-colors text-sm">Excel to PDF</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Company</h4>
            <ul className="space-y-3">
              <li><a href="#" className="text-background/70 hover:text-background transition-colors text-sm">About Us</a></li>
              <li><a href="#" className="text-background/70 hover:text-background transition-colors text-sm">Privacy Policy</a></li>
              <li><a href="#" className="text-background/70 hover:text-background transition-colors text-sm">Terms of Service</a></li>
              <li><a href="#" className="text-background/70 hover:text-background transition-colors text-sm">Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-background/10 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-background/60 text-sm">
              © 2024 One Page Tools. All rights reserved.
            </p>
            <p className="text-background/60 text-sm flex items-center gap-1">
              Made with <Heart className="w-4 h-4 text-primary fill-primary" /> for productivity
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
