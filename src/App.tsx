/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Hash, 
  Calendar, 
  Package, 
  MessageSquare, 
  Undo2,
  Download
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { extractClaimFromPdf, type ExtractedClaim } from './lib/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [result, setResult] = useState<ExtractedClaim | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    } else {
      setError('Proszę przesłać plik w formacie PDF.');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
  });

  const handleProcess = async () => {
    if (!file) return;

    setIsExtracting(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const data = await extractClaimFromPdf(base64, file.type);
          setResult(data);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Wystąpił błąd podczas analizy.');
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError('Nie udało się odczytać pliku.');
      setIsExtracting(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  const downloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reklamacja_${result.klient?.numer_zamowienia || 'ekstrakcja'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans selection:bg-[#141414] selection:text-white">
      {/* Navigation */}
      <nav className="border-b border-[#141414]/10 bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#141414] rounded-lg flex items-center justify-center text-white">
              <FileText size={18} />
            </div>
            <span className="font-semibold tracking-tight text-lg">ClaimScan AI</span>
          </div>
          <div className="text-xs uppercase tracking-widest opacity-50 font-medium">
            Analiza Dokumentów PDF
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Input Area */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl font-medium tracking-tighter leading-[0.9] text-[#141414]">
                Wyodrębnij dane <br />
                <span className="italic font-serif opacity-40">z Twoich reklamacji.</span>
              </h1>
              <p className="text-[#141414]/60 max-w-sm leading-relaxed">
                Prześlij dokument PDF z reklamacją, a nasza sztuczna inteligencja automatycznie wyciągnie kluczowe informacje.
              </p>
            </div>

            <div className="space-y-6">
              {!file ? (
                <div
                  {...getRootProps()}
                  className={cn(
                    "relative group cursor-pointer border-2 border-dashed border-[#141414]/20 rounded-3xl p-12 transition-all duration-300",
                    isDragActive ? "border-[#141414] bg-[#141414]/5" : "hover:border-[#141414]/40 hover:bg-white"
                  )}
                >
                  <input {...getInputProps()} />
                  <div className="flex flex-col items-center gap-4 text-center">
                    <div className="w-16 h-16 rounded-full bg-[#141414]/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload size={24} className="opacity-40" />
                    </div>
                    <div>
                      <p className="font-medium">Upuść plik PDF tutaj</p>
                      <p className="text-sm opacity-40">lub kliknij aby wybrać z dysku</p>
                    </div>
                  </div>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-[#141414]/10 rounded-3xl p-6 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-4 overflow-hidden">
                    <div className="w-12 h-12 bg-[#141414]/5 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FileText size={20} className="opacity-60" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-medium truncate">{file.name}</p>
                      <p className="text-xs opacity-40 uppercase tracking-tighter">
                        {(file.size / 1024 / 1024).toFixed(2)} MB • PDF
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={handleReset}
                    className="p-2 hover:bg-[#141414]/5 rounded-full transition-colors text-[#141414]/40 hover:text-[#141414]"
                  >
                    <Undo2 size={20} />
                  </button>
                </motion.div>
              )}

              {file && !result && (
                <button
                  onClick={handleProcess}
                  disabled={isExtracting}
                  className="w-full h-14 bg-[#141414] text-white rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-black transition-all hover:scale-[1.02] disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed group"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Analizowanie dokumentu...
                    </>
                  ) : (
                    <>
                      Uruchom Ekstrakcję
                      <CheckCircle2 size={18} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </>
                  )}
                </button>
              )}

              {error && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-center gap-3 border border-red-100"
                >
                  <AlertCircle size={18} />
                  <p className="text-sm font-medium">{error}</p>
                </motion.div>
              )}
            </div>

            {/* Micro-Features */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Wysoka Precyzja', icon: <CheckCircle2 size={14} /> },
                { label: 'Obsługa Języka Polskiego', icon: <MessageSquare size={14} /> },
                { label: 'Automatyczny OCR', icon: <FileText size={14} /> },
                { label: 'Eksport do JSON', icon: <Download size={14} /> }
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-2 text-xs font-medium opacity-40">
                  {feature.icon}
                  {feature.label}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Results / Preview Area */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-medium tracking-tight">Wyniki Ekstrakcji</h2>
                      <p className="text-sm opacity-40">Dane odnalezione w dokumencie</p>
                    </div>
                    <button 
                      onClick={downloadJson}
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-[#141414]/10 rounded-xl text-sm font-medium hover:bg-[#141414]/5 transition-colors"
                    >
                      <Download size={16} />
                      Export JSON
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ResultCard 
                      icon={<Calendar size={20} />} 
                      label="Data Zgłoszenia" 
                      value={result.data_zgloszenia} 
                      delay={0.1}
                    />
                    <ResultCard 
                      icon={<User size={20} />} 
                      label="Klient" 
                      value={result.klient?.imie_nazwisko} 
                      delay={0.2}
                    />
                    <ResultCard 
                      icon={<Hash size={20} />} 
                      label="Numer Zamówienia" 
                      value={result.klient?.numer_zamowienia} 
                      delay={0.3}
                    />
                    <ResultCard 
                      icon={<Package size={20} />} 
                      label="Produkt" 
                      value={result.produkt} 
                      delay={0.4}
                    />
                    <ResultCard 
                      icon={<Undo2 size={20} />} 
                      label="Żądanie Klienta" 
                      value={result.zadanie_klienta} 
                      delay={0.5}
                      fullWidth
                    />
                    <ResultCard 
                      icon={<MessageSquare size={20} />} 
                      label="Opis Wady" 
                      value={result.opis_wady} 
                      delay={0.6}
                      fullWidth
                    />
                  </div>

                  {/* Code Preview */}
                  <div className="mt-8 bg-[#141414] rounded-3xl p-6 overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Surowy JSON</p>
                      <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500/20" />
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20" />
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500/20" />
                      </div>
                    </div>
                    <pre className="text-xs font-mono text-white/70 overflow-x-auto p-4 bg-white/5 rounded-xl border border-white/5">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                  </div>
                </motion.div>
              ) : previewUrl ? (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[600px] bg-white border border-[#141414]/10 rounded-3xl overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="p-4 border-b border-[#141414]/10 flex items-center justify-between bg-[#141414]/2">
                    <p className="text-xs font-medium opacity-40 uppercase tracking-tighter">Podgląd PDF</p>
                    <p className="text-xs opacity-40">{file?.name}</p>
                  </div>
                  <iframe 
                    src={previewUrl} 
                    className="w-full h-full flex-grow border-none"
                    title="PDF Preview"
                  />
                </motion.div>
              ) : (
                <div className="h-full min-h-[600px] bg-[#141414]/5 rounded-3xl border-2 border-dashed border-[#141414]/10 flex flex-col items-center justify-center text-center p-12">
                  <div className="w-20 h-20 bg-white/50 rounded-full flex items-center justify-center mb-6">
                    <FileText size={32} className="opacity-20" />
                  </div>
                  <h3 className="text-xl font-medium opacity-60">Oczekiwanie na dokument</h3>
                  <p className="text-sm opacity-40 max-w-xs mt-2">
                    Prześlij plik po lewej stronie, aby rozpocząć proces automatycznej ekstrakcji danych.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-[#141414]/10">
        <div className="flex items-center justify-between opacity-30 text-[10px] uppercase font-bold tracking-widest leading-loose">
          <p>© 2026 ClaimScan AI. Powered by Gemini 1.5</p>
          <div className="flex gap-4">
            <span>Privact Policy</span>
            <span>Terms of Service</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ResultCard({ 
  icon, 
  label, 
  value, 
  delay = 0, 
  fullWidth = false 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string | null | undefined; 
  delay?: number;
  fullWidth?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={cn(
        "bg-white border border-[#141414]/5 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 group",
        fullWidth ? "md:col-span-2" : "col-span-1"
      )}
    >
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 bg-[#141414]/5 rounded-xl flex items-center justify-center text-[#141414]/40 group-hover:bg-[#141414] group-hover:text-white transition-all duration-300 flex-shrink-0">
          {icon}
        </div>
        <div className="space-y-1 w-full overflow-hidden">
          <p className="text-[10px] uppercase tracking-widest font-bold text-[#141414]/30">{label}</p>
          <p className={cn(
            "font-medium leading-tight break-words",
            !value ? "text-[#141414]/20 italic" : "text-[#141414]"
          )}>
            {value || "Nie odnaleziono"}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

