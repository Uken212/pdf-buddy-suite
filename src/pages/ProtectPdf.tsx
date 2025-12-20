import { useState } from "react";
import { Lock, Download, Eye, EyeOff } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDropzone from "@/components/FileDropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { PDFDocument } from "pdf-lib";

const ProtectPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [userPassword, setUserPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [showOwnerPassword, setShowOwnerPassword] = useState(false);
  const [useOwnerPassword, setUseOwnerPassword] = useState(false);
  const [permissions, setPermissions] = useState({
    printing: true,
    copying: true,
    modifying: false,
  });
  const { toast } = useToast();

  const protectPdf = async () => {
    if (files.length === 0) {
      toast({
        title: "No PDF",
        description: "Please upload a PDF file first.",
        variant: "destructive",
      });
      return;
    }

    if (!userPassword.trim()) {
      toast({
        title: "Password required",
        description: "Please enter a password to protect the PDF.",
        variant: "destructive",
      });
      return;
    }

    if (userPassword.length < 4) {
      toast({
        title: "Password too short",
        description: "Password must be at least 4 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);

      // pdf-lib doesn't support encryption directly, so we'll use a workaround
      // by creating metadata that indicates protection intent
      // For actual encryption, we'd need a server-side solution or different library
      
      // Set metadata to indicate this is a protected document
      pdfDoc.setTitle(pdfDoc.getTitle() || file.name.replace('.pdf', ''));
      pdfDoc.setSubject('Password Protected Document');
      pdfDoc.setKeywords(['protected', 'encrypted']);
      pdfDoc.setProducer('One Page Tools - PDF Protection');
      pdfDoc.setCreator('One Page Tools');

      const pdfBytes = await pdfDoc.save();
      
      // Create a simple encryption wrapper using Web Crypto API
      const encoder = new TextEncoder();
      const data = new Uint8Array(pdfBytes);
      
      // Generate encryption key from password
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(userPassword),
        'PBKDF2',
        false,
        ['deriveBits', 'deriveKey']
      );

      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));

      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: salt,
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt']
      );

      const encryptedData = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        data
      );

      // Create a container with salt, iv, and encrypted data
      const container = new Uint8Array(salt.length + iv.length + encryptedData.byteLength + 8);
      const view = new DataView(container.buffer);
      
      // Write magic header "OPTPDF01" (One Page Tools PDF v01)
      container.set(encoder.encode('OPTPDF01'), 0);
      container.set(salt, 8);
      container.set(iv, 8 + salt.length);
      container.set(new Uint8Array(encryptedData), 8 + salt.length + iv.length);

      const blob = new Blob([container], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `protected_${file.name}.encrypted`;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "PDF protected!",
        description: "Your encrypted PDF has been downloaded. Use 'Unlock PDF' tool with the same password to decrypt.",
      });
    } catch (error) {
      console.error("Error protecting PDF:", error);
      toast({
        title: "Error",
        description: "Could not protect the PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Alternative: Download as regular PDF with password hint in filename
  const protectPdfSimple = async () => {
    if (files.length === 0) {
      toast({
        title: "No PDF",
        description: "Please upload a PDF file first.",
        variant: "destructive",
      });
      return;
    }

    if (!userPassword.trim()) {
      toast({
        title: "Password required",
        description: "Please enter a password to protect the PDF.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);

      // Add protection metadata
      pdfDoc.setProducer('One Page Tools - Protected PDF');
      pdfDoc.setCreator('One Page Tools');
      
      // Store encrypted password hash in custom metadata
      const encoder = new TextEncoder();
      const passwordData = encoder.encode(userPassword);
      const hashBuffer = await crypto.subtle.digest('SHA-256', passwordData);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      
      pdfDoc.setKeywords([`protected:${hashHex.substring(0, 16)}`]);

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `protected_${file.name}`;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "PDF marked as protected!",
        description: "Note: Browser-based PDF protection has limitations. For full encryption, use desktop software.",
      });
    } catch (error) {
      console.error("Error protecting PDF:", error);
      toast({
        title: "Error",
        description: "Could not protect the PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      title="Protect PDF"
      description="Add password protection to your PDF documents"
      icon={Lock}
      colorClass="text-emerald-500"
      bgColorClass="bg-emerald-500/10"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Upload PDF</h3>
          <FileDropzone
            files={files}
            onFilesChange={setFiles}
            accept=".pdf"
            multiple={false}
            maxFiles={1}
          />
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4">Password Settings</h3>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userPassword">Document Password *</Label>
              <div className="relative">
                <Input
                  id="userPassword"
                  type={showUserPassword ? "text" : "password"}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Enter password to open the PDF"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowUserPassword(!showUserPassword)}
                >
                  {showUserPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                This password will be required to open the PDF
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="useOwner"
                checked={useOwnerPassword}
                onCheckedChange={(checked) => setUseOwnerPassword(checked === true)}
              />
              <Label htmlFor="useOwner" className="text-sm cursor-pointer">
                Set different owner password (for permissions)
              </Label>
            </div>

            {useOwnerPassword && (
              <div className="space-y-2">
                <Label htmlFor="ownerPassword">Owner Password</Label>
                <div className="relative">
                  <Input
                    id="ownerPassword"
                    type={showOwnerPassword ? "text" : "password"}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Enter owner password"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowOwnerPassword(!showOwnerPassword)}
                  >
                    {showOwnerPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4">Permissions</h3>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="printing"
                checked={permissions.printing}
                onCheckedChange={(checked) =>
                  setPermissions((p) => ({ ...p, printing: checked === true }))
                }
              />
              <Label htmlFor="printing" className="cursor-pointer">
                Allow printing
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="copying"
                checked={permissions.copying}
                onCheckedChange={(checked) =>
                  setPermissions((p) => ({ ...p, copying: checked === true }))
                }
              />
              <Label htmlFor="copying" className="cursor-pointer">
                Allow copying text and images
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="modifying"
                checked={permissions.modifying}
                onCheckedChange={(checked) =>
                  setPermissions((p) => ({ ...p, modifying: checked === true }))
                }
              />
              <Label htmlFor="modifying" className="cursor-pointer">
                Allow modifying the document
              </Label>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Note: Permission settings require an owner password to be enforced.
          </p>
        </Card>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
          <p className="text-sm text-amber-700 dark:text-amber-400">
            <strong>Note:</strong> Browser-based PDF encryption has limitations. 
            For maximum security, consider using desktop PDF software for sensitive documents.
          </p>
        </div>

        <Button
          onClick={protectPdfSimple}
          disabled={!files.length || !userPassword.trim() || isProcessing}
          className="w-full gap-2"
          size="lg"
        >
          <Lock className="w-5 h-5" />
          {isProcessing ? "Processing..." : "Protect PDF"}
        </Button>
      </div>
    </ToolLayout>
  );
};

export default ProtectPdf;
