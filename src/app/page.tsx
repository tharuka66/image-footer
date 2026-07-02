"use client";

import React, { useState, useEffect, useCallback, useRef, createRef } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { UploadCloud, Download, Image as ImageIcon, Trash2, Layers as LayersIcon, Type, Plus, AlignLeft, PaintBucket, Type as TypeIcon, ImagePlus, Bold, ArrowUp, ArrowDown } from "lucide-react";
import Draggable from "react-draggable";

interface ProcessedImage {
  id: string;
  originalFile: File;
  originalUrl: string;
}

type FooterMode = "image" | "custom";

interface BannerLayer {
  id: string;
  type: "text" | "image" | "shape";
  x: number; // percentage of full image width
  y: number; // percentage of full image height
  
  // Text
  text?: string;
  color?: string;
  fontSize?: number;
  fontWeight?: "normal" | "bold";
  fontFamily?: string;
  
  // Image
  src?: string;
  scale?: number;
  
  // Shape
  shapeType?: "rect" | "circle";
  width?: number; // percentage
  height?: number; // percentage
  opacity?: number;
}

// Helper for Hex to RGBA
function hexToRgba(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const FONT_FAMILIES = [
  { name: 'Sans-Serif (Modern)', value: 'sans-serif' },
  { name: 'Serif (Classic)', value: 'serif' },
  { name: 'Monospace (Code)', value: 'monospace' },
  { name: 'Impact (Header)', value: 'Impact, fantasy' },
  { name: 'Trebuchet', value: '"Trebuchet MS", sans-serif' },
  { name: 'Courier New', value: '"Courier New", Courier, monospace' }
];

export default function Home() {
  // General State
  const [mainImages, setMainImages] = useState<ProcessedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

  // Mode Selection
  const [footerMode, setFooterMode] = useState<FooterMode>("custom");
  const [footerPosition, setFooterPosition] = useState<"top" | "bottom">("bottom");
  const [footerHeightPercent, setFooterHeightPercent] = useState<number>(20);

  // --- IMAGE MODE STATE ---
  const [footerFile, setFooterFile] = useState<File | null>(null);
  const [footerUrl, setFooterUrl] = useState<string>(""); 
  const [footerOverlayOpacity, setFooterOverlayOpacity] = useState<number>(100);

  // --- CUSTOM BANNER MODE STATE ---
  const [footerBgColor, setFooterBgColor] = useState<string>("#111827");
  const [footerOpacity, setFooterOpacity] = useState<number>(100);
  
  const [layers, setLayers] = useState<BannerLayer[]>([
    { id: "layer-1", type: "text", x: 5, y: 50, text: "+1 234 567 890", color: "#ffffff", fontSize: 24, fontWeight: "bold" }
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string | null>("layer-1");

  // References for resizing
  const containerRef = useRef<HTMLDivElement>(null);
  const mainImageRef = useRef<HTMLImageElement>(null);
  const [imageDims, setImageDims] = useState({ w: 800, h: 600 });
  const nodeRefs = useRef<Record<string, React.RefObject<HTMLDivElement | null>>>({});

  // Ensure refs are available immediately on render for Draggable
  layers.forEach(layer => {
    if (!nodeRefs.current[layer.id]) {
      nodeRefs.current[layer.id] = createRef<HTMLDivElement>();
    }
  });

  useEffect(() => {
    const updateDims = () => {
      if (mainImageRef.current) {
        setImageDims({
          w: mainImageRef.current.clientWidth || 800,
          h: mainImageRef.current.clientHeight || 600
        });
      }
    };
    setTimeout(updateDims, 100);
    window.addEventListener('resize', updateDims);
    return () => window.removeEventListener('resize', updateDims);
  }, [selectedImageId]);

  useEffect(() => {
    if (footerFile) {
      const url = URL.createObjectURL(footerFile);
      setFooterUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [footerFile]);

  // --- Layer Management ---
  const addTextLayer = () => {
    const newLayer: BannerLayer = {
      id: `text-${Date.now()}`,
      type: "text", x: 40, y: 40,
      text: "New Text", color: "#ffffff", fontSize: 24, fontWeight: "normal", fontFamily: "sans-serif"
    };
    setLayers([...layers, newLayer]);
    setActiveLayerId(newLayer.id);
  };

  const addShapeLayer = (shape: "rect" | "circle") => {
    const newLayer: BannerLayer = {
      id: `shape-${Date.now()}`,
      type: "shape", x: 40, y: 40,
      shapeType: shape, color: "#6366f1", width: 20, height: 10, opacity: 50
    };
    setLayers([...layers, newLayer]);
    setActiveLayerId(newLayer.id);
  };

  const addImageLayer = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const url = event.target?.result as string;
        const newLayer: BannerLayer = {
          id: `img-${Date.now()}`,
          type: "image", x: 40, y: 40, src: url, scale: 30
        };
        setLayers([...layers, newLayer]);
        setActiveLayerId(newLayer.id);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const exportPreset = () => {
    const preset = {
      layers, footerPosition, footerHeightPercent, footerBgColor, footerOpacity
    };
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: "application/json" });
    saveAs(blob, "banner-preset.json");
  };

  const importPreset = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          if (data.layers) setLayers(data.layers);
          if (data.footerPosition) setFooterPosition(data.footerPosition);
          if (data.footerHeightPercent) setFooterHeightPercent(data.footerHeightPercent);
          if (data.footerBgColor) setFooterBgColor(data.footerBgColor);
          if (data.footerOpacity !== undefined) setFooterOpacity(data.footerOpacity);
        } catch(err) {
          alert("Invalid preset file. Ensure it is a valid BannerGenie JSON file.");
        }
      };
      reader.readAsText(e.target.files[0]);
    }
  };

  const updateLayer = (id: string, updates: Partial<BannerLayer>) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const removeLayer = (id: string) => {
    setLayers(prev => prev.filter(l => l.id !== id));
    if (activeLayerId === id) setActiveLayerId(null);
  };

  // --- Processing ---
  const generateCanvasResult = useCallback(async (fileUrl: string): Promise<string> => {
    return new Promise(async (resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      
      const layerImages = await Promise.all(
        layers.filter(l => l.type === "image" && l.src).map(l => 
          new Promise<{id: string, img: HTMLImageElement}>((res) => {
            const lImg = new Image();
            lImg.crossOrigin = "anonymous";
            lImg.onload = () => res({ id: l.id, img: lImg });
            lImg.onerror = () => res({ id: l.id, img: lImg });
            lImg.src = l.src!;
          })
        )
      );

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(fileUrl);
        
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const footerHeight = (img.height * footerHeightPercent) / 100;
        const footerY = footerPosition === "bottom" ? img.height - footerHeight : 0;

        if (footerMode === "image") {
          // IMAGE Overlay MODE
          if (footerUrl) {
            const fImg = new Image();
            fImg.onload = () => {
              ctx.globalAlpha = footerOverlayOpacity / 100;
              ctx.drawImage(fImg, 0, footerY, img.width, footerHeight);
              ctx.globalAlpha = 1.0;
              
              // Still render global layers on top of footer if needed
              renderLayers(ctx, img, footerY, footerHeight);
              resolve(canvas.toDataURL("image/jpeg", 0.95));
            };
            fImg.onerror = () => {
              renderLayers(ctx, img, footerY, footerHeight);
              resolve(canvas.toDataURL("image/jpeg", 0.95));
            };
            fImg.src = footerUrl;
          } else {
            renderLayers(ctx, img, footerY, footerHeight);
            resolve(canvas.toDataURL("image/jpeg", 0.95));
          }
        } else {
          // CUSTOM BANNER MODE
          ctx.fillStyle = hexToRgba(footerBgColor, footerOpacity / 100);
          ctx.fillRect(0, footerY, img.width, footerHeight);
          
          renderLayers(ctx, img, footerY, footerHeight);
          resolve(canvas.toDataURL("image/jpeg", 0.95));
        }
      };

      const renderLayers = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, footerY: number, footerHeight: number) => {
          // Scaling factor for elements based on canvas width
          const scale = img.width / Math.max(imageDims.w, 1);
          
          layers.forEach(layer => {
            const xPos = (layer.x / 100) * img.width;
            const yPos = (layer.y / 100) * img.height;

            if (layer.type === "text" && layer.text) {
              ctx.fillStyle = layer.color || "#ffffff";
              ctx.textAlign = "left";
              ctx.textBaseline = "top";
              const weight = layer.fontWeight === "bold" ? "bold" : "normal";
              const baseSize = layer.fontSize || 24;
              const family = layer.fontFamily || "sans-serif";
              ctx.font = `${weight} ${Math.max(12, baseSize * scale)}px ${family}`;
              ctx.fillText(layer.text, xPos, yPos);
            } else if (layer.type === "image" && layer.src) {
              const loaded = layerImages.find(l => l.id === layer.id);
              if (loaded && loaded.img.width > 0) {
                 const targetHeight = img.height * ((layer.scale || 30) / 100);
                 const aspect = loaded.img.width / loaded.img.height;
                 const targetWidth = targetHeight * aspect;
                 ctx.drawImage(loaded.img, xPos, yPos, targetWidth, targetHeight);
              }
            } else if (layer.type === "shape") {
              ctx.fillStyle = layer.color || "#indigo-500";
              ctx.globalAlpha = (layer.opacity || 50) / 100;
              const w = (layer.width || 20) / 100 * img.width;
              const h = (layer.height || 10) / 100 * img.height;
              
              if (layer.shapeType === "circle") {
                ctx.beginPath();
                ctx.ellipse(xPos + w/2, yPos + h/2, w/2, h/2, 0, 0, 2 * Math.PI);
                ctx.fill();
              } else {
                ctx.fillRect(xPos, yPos, w, h);
              }
              ctx.globalAlpha = 1.0;
            }
          });
      };
      
      img.onerror = () => resolve(fileUrl);
      img.src = fileUrl;
    });
  }, [footerMode, footerPosition, footerHeightPercent, footerUrl, footerOverlayOpacity, footerBgColor, footerOpacity, layers, imageDims.w, imageDims.h]);

  // Only calculate canvas values lazily upon export


  // --- Handlers ---
  const handleMainImageDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesAdded(Array.from(e.dataTransfer.files));
    }
  };

  const handleFilesAdded = async (files: File[]) => {
    const imageFiles = files.filter(f => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;
    
    const newItems: ProcessedImage[] = imageFiles.map((f) => {
        const originalUrl = URL.createObjectURL(f);
        return {
          id: Math.random().toString(36).substring(7),
          originalFile: f,
          originalUrl
        };
    });
    
    setMainImages(prev => {
      const next = [...prev, ...newItems];
      if (!selectedImageId && next.length > 0) setSelectedImageId(next[0].id);
      return next;
    });
  };

  const removeImage = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setMainImages(prev => {
      const next = prev.filter(img => img.id !== id);
      if (selectedImageId === id) setSelectedImageId(next.length > 0 ? next[0].id : null);
      return next;
    });
  };

  const downloadZIP = async () => {
    if (mainImages.length === 0) return;
    setIsProcessing(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("Banners");
      if (folder) {
        const results = await Promise.all(
          mainImages.map(async (img) => {
            return { name: img.originalFile.name, dataUrl: await generateCanvasResult(img.originalUrl) };
          })
        );
        
        results.forEach((res) => {
          const base64Data = res.dataUrl.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
          folder.file(`banner-${res.name}`, base64Data, { base64: true });
        });
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, "Banners.zip");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedImage = mainImages.find(img => img.id === selectedImageId);
  const activeLayer = layers.find(l => l.id === activeLayerId);

  return (
    <div className="min-h-screen bg-[#060608] text-white font-sans selection:bg-indigo-500/30">
      <nav className="border-b border-white/5 bg-white/5 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center">
              <LayersIcon size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white/90">
              Banner<span className="text-indigo-400">Genie</span>
            </h1>
          </div>
          {mainImages.length > 0 && (
            <button onClick={downloadZIP} disabled={isProcessing} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-full transition-all flex items-center gap-2 disabled:opacity-50">
              <Download size={16} />
              {isProcessing ? "Processing..." : `Download All (${mainImages.length}) Banners`}
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-64px)]">
        
        {/* Left Sidebar */}
        <div className="lg:col-span-3 space-y-5 overflow-y-auto pr-2 pb-20 custom-scrollbar flex flex-col h-full">

          <div className="flex justify-between items-center px-1">
             <h2 className="text-sm font-bold text-white/90">Settings</h2>
             <div className="flex gap-3 text-white/40">
               <button onClick={exportPreset} className="hover:text-indigo-400 transition-colors flex items-center gap-1.5 text-xs font-semibold" title="Save Preset to JSON File"><Download size={14}/> Save</button>
               <label className="hover:text-indigo-400 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer" title="Load Preset from JSON File">
                  <UploadCloud size={14}/> Load
                  <input type="file" accept=".json" className="hidden" onChange={importPreset} />
               </label>
             </div>
          </div>
          
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-2 flex">
            <button onClick={() => setFooterMode("custom")} className={`flex-1 py-1.5 text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition-all ${footerMode === "custom" ? "bg-white/10 shadow text-white" : "text-white/40 hover:text-white/80"}`}><AlignLeft size={14} /> Custom Footer</button>
            <button onClick={() => setFooterMode("image")} className={`flex-1 py-1.5 text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition-all ${footerMode === "image" ? "bg-white/10 shadow text-white" : "text-white/40 hover:text-white/80"}`}><ImageIcon size={14} /> Image Footer</button>
          </div>

          <div className="space-y-4 flex-1">
            <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-4 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                 <label className="text-xs text-white/60 mb-2 block">Position</label>
                 <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
                    <button onClick={() => setFooterPosition("top")} className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all ${footerPosition === "top" ? "bg-indigo-500/20 text-indigo-300" : "text-white/40 hover:text-white"}`}><ArrowUp size={12}/> Top</button>
                    <button onClick={() => setFooterPosition("bottom")} className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all ${footerPosition === "bottom" ? "bg-indigo-500/20 text-indigo-300" : "text-white/40 hover:text-white"}`}><ArrowDown size={12}/> Bottom</button>
                 </div>
              </div>
              <div className="col-span-2 mt-2">
                 <label className="text-xs text-white/60 flex justify-between mb-2">Height <span>{footerHeightPercent}%</span></label>
                 <input type="range" min="5" max="50" value={footerHeightPercent} onChange={(e) => setFooterHeightPercent(Number(e.target.value))} className="w-full accent-indigo-500" />
              </div>
            </div>

            {footerMode === "image" ? (
              <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-4 space-y-4">
                <h3 className="text-sm font-medium text-white/80">Overlay Image</h3>
                <div className="relative group rounded-xl overflow-hidden border border-dashed border-white/20 bg-white/[0.01] hover:bg-white/[0.03] transition-colors p-6 text-center">
                  <input type="file" accept="image/*" onChange={(e) => e.target.files && setFooterFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                  <UploadCloud className="mx-auto h-6 w-6 text-white/40 group-hover:text-indigo-400 mb-2" />
                  <p className="text-xs text-white/60">Upload footer (png)</p>
                </div>
                <div>
                  <label className="text-xs text-white/60 flex justify-between mb-2">Opacity <span>{footerOverlayOpacity}%</span></label>
                  <input type="range" min="10" max="100" value={footerOverlayOpacity} onChange={(e) => setFooterOverlayOpacity(Number(e.target.value))} className="w-full accent-indigo-500" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Background Styling */}
                <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-4 space-y-4">
                  <h3 className="text-sm font-medium text-white/80">Background Style</h3>
                  <div className="flex bg-black/40 rounded-lg p-2 border border-white/10 items-center justify-between">
                     <span className="text-xs text-white/60 flex items-center gap-2"><PaintBucket size={12}/> Color</span>
                     <div className="flex items-center gap-2">
                       <span className="text-xs font-mono text-white/40">{footerBgColor}</span>
                       <input type="color" value={footerBgColor} onChange={e => setFooterBgColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-none bg-transparent" />
                     </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/60 flex justify-between mb-2">Opacity <span>{footerOpacity}%</span></label>
                    <input type="range" min="0" max="100" value={footerOpacity} onChange={(e) => setFooterOpacity(Number(e.target.value))} className="w-full accent-indigo-500" />
                  </div>
                </div>

                {/* Elements Manager */}
                <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-4 space-y-4">
                   <div className="flex justify-between items-center">
                      <h3 className="text-sm font-medium text-white/80 flex items-center gap-2"><LayersIcon size={14}/> Elements</h3>
                   </div>
                   <div className="grid grid-cols-2 gap-2">
                     <button onClick={addTextLayer} className="py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-medium rounded-lg flex justify-center items-center gap-1.5 transition-colors border border-indigo-500/20"><TypeIcon size={12}/> Add Text</button>
                     <div className="relative py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 text-xs font-medium rounded-lg flex justify-center items-center gap-1.5 transition-colors border border-purple-500/20 cursor-pointer">
                        <input type="file" accept="image/*" onChange={addImageLayer} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                        <ImagePlus size={12}/> Add Image
                     </div>
                     <button onClick={() => addShapeLayer("rect")} className="py-2 bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 text-xs font-medium rounded-lg flex justify-center items-center gap-1.5 transition-colors border border-pink-500/20">■ Rectangle</button>
                     <button onClick={() => addShapeLayer("circle")} className="py-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 text-xs font-medium rounded-lg flex justify-center items-center gap-1.5 transition-colors border border-orange-500/20">● Circle</button>
                   </div>

                   {/* Active Layer Editor */}
                   {activeLayer && (
                     <div className="mt-4 pt-4 border-t border-white/10 space-y-4 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center text-xs text-white/50 mb-1">
                           <span className="uppercase font-bold tracking-wider">{activeLayer.type} Options</span>
                           <button onClick={() => removeLayer(activeLayer.id)} className="text-red-400 hover:text-red-300 flex items-center gap-1 bg-red-400/10 px-2 py-1 rounded"><Trash2 size={10}/> Delete</button>
                        </div>
                        
                        {activeLayer.type === "text" && (
                          <div className="space-y-3">
                             <input type="text" value={activeLayer.text || ""} onChange={e => updateLayer(activeLayer.id, { text: e.target.value })} className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 outline-none" placeholder="Enter text..." />
                             
                             <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                   <label className="text-[10px] text-white/40 uppercase font-semibold">Color</label>
                                   <div className="flex bg-black/40 rounded-lg p-1.5 border border-white/10 h-8">
                                     <input type="color" value={activeLayer.color} onChange={e => updateLayer(activeLayer.id, { color: e.target.value })} className="w-full h-full rounded cursor-pointer p-0 border-none bg-transparent" />
                                   </div>
                                </div>
                                <div className="space-y-1.5">
                                   <label className="text-[10px] text-white/40 uppercase font-semibold">Weight</label>
                                   <button onClick={() => updateLayer(activeLayer.id, { fontWeight: activeLayer.fontWeight === "bold" ? "normal" : "bold" })} className={`w-full h-8 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all outline-none ${activeLayer.fontWeight === "bold" ? "bg-indigo-500 text-white" : "bg-white/5 text-white/60 hover:bg-white/10"}`}><Bold size={12}/> Bold</button>
                                </div>
                             </div>

                             <div className="space-y-2">
                               <label className="text-[10px] text-white/40 uppercase font-semibold flex justify-between">Size <span>{activeLayer.fontSize}px</span></label>
                               <input type="range" min="10" max="100" value={activeLayer.fontSize || 24} onChange={e => updateLayer(activeLayer.id, { fontSize: Number(e.target.value) })} className="w-full accent-indigo-500" />
                             </div>

                             <div className="space-y-1.5 pt-1">
                                <label className="text-[10px] text-white/40 uppercase font-semibold">Font Family</label>
                                <select 
                                   value={activeLayer.fontFamily || "sans-serif"}
                                   onChange={e => updateLayer(activeLayer.id, { fontFamily: e.target.value })}
                                   className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                                >
                                   {FONT_FAMILIES.map(font => <option key={font.value} value={font.value} className="bg-[#0a0a0c]">{font.name}</option>)}
                                </select>
                             </div>
                          </div>
                        )}

                        {activeLayer.type === "image" && (
                           <div className="space-y-3">
                              <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black/40 h-20 flex items-center justify-center p-2">
                                 {activeLayer.src && <img src={activeLayer.src} className="max-h-full max-w-full object-contain drop-shadow-md" alt="Layer" />}
                              </div>
                              <div className="space-y-2 pt-2">
                               <label className="text-[10px] text-white/40 uppercase font-semibold flex justify-between">Image Scale <span>{activeLayer.scale}%</span></label>
                               <input type="range" min="5" max="200" value={activeLayer.scale || 30} onChange={e => updateLayer(activeLayer.id, { scale: Number(e.target.value) })} className="w-full accent-purple-500" />
                             </div>
                           </div>
                        )}

                        {activeLayer.type === "shape" && (
                           <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                   <label className="text-[10px] text-white/40 uppercase font-semibold">Color</label>
                                   <div className="flex bg-black/40 rounded-lg p-1.5 border border-white/10 h-8">
                                     <input type="color" value={activeLayer.color || "#6366f1"} onChange={e => updateLayer(activeLayer.id, { color: e.target.value })} className="w-full h-full rounded cursor-pointer p-0 border-none bg-transparent" />
                                   </div>
                                </div>
                                <div className="space-y-1.5">
                                   <label className="text-[10px] text-white/40 uppercase font-semibold">Opacity</label>
                                   <div className="flex bg-black/40 rounded-lg px-2 items-center border border-white/10 h-8">
                                      <input type="range" min="0" max="100" value={activeLayer.opacity || 50} onChange={e => updateLayer(activeLayer.id, { opacity: Number(e.target.value) })} className="w-full h-2 accent-indigo-500" />
                                   </div>
                                </div>
                              </div>
                              <div className="space-y-3">
                                 <div className="space-y-1.5">
                                    <label className="text-[10px] text-white/40 uppercase font-semibold flex justify-between">Width <span>{activeLayer.width}%</span></label>
                                    <input type="range" min="1" max="100" value={activeLayer.width || 20} onChange={e => updateLayer(activeLayer.id, { width: Number(e.target.value) })} className="w-full accent-indigo-500" />
                                 </div>
                                 <div className="space-y-1.5">
                                    <label className="text-[10px] text-white/40 uppercase font-semibold flex justify-between">Height <span>{activeLayer.height}%</span></label>
                                    <input type="range" min="1" max="100" value={activeLayer.height || 10} onChange={e => updateLayer(activeLayer.id, { height: Number(e.target.value) })} className="w-full accent-indigo-500" />
                                 </div>
                              </div>
                           </div>
                        )}
                     </div>
                   )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Canvas */}
        <div className="lg:col-span-9 flex flex-col gap-4 h-full min-h-[600px]">
          {mainImages.length === 0 ? (
            <div onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleMainImageDrop} className={`flex-1 rounded-3xl border-2 border-dashed transition-all duration-300 flex flex-col items-center justify-center bg-white/[0.01] relative ${isDragging ? "border-indigo-500 bg-indigo-500/5" : "border-white/10 hover:border-white/20"}`}>
               <input type="file" multiple accept="image/*" onChange={(e) => { if (e.target.files) handleFilesAdded(Array.from(e.target.files)); }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-6 border border-white/5"><ImageIcon size={32} className="text-white/40" /></div>
              <h3 className="text-2xl font-bold text-white/90 mb-2">Upload base images</h3>
              <p className="text-white/40 text-sm max-w-md text-center">Drag and drop the images you want to turn into banners.</p>
            </div>
          ) : (
            <>
              <div className="flex-1 bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden relative flex flex-col shadow-2xl">
                <div className="p-3 border-b border-white/10 flex justify-between items-center bg-[#0a0a0c]">
                  <span className="text-sm font-medium text-white/70 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Visual Editor</span>
                  {selectedImage && <button onClick={async () => { setIsProcessing(true); saveAs(await generateCanvasResult(selectedImage.originalUrl), "banner.jpg"); setIsProcessing(false); }} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"><Download size={14} /> Download Image</button>}
                </div>
                
                <div className="flex-[1_0_0] relative bg-[#0a0a0c] lg:p-8 flex items-center justify-center overflow-auto custom-scrollbar" onClick={() => setActiveLayerId(null)}>
                  {selectedImage && (
                      <div className="relative inline-flex max-w-full max-h-full shrink-0 flex-col select-none shadow-[0_0_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10 justify-center overflow-hidden">
                        <img 
                          ref={mainImageRef}
                          src={selectedImage.originalUrl} 
                          alt="Original" 
                          onLoad={() => {
                            window.dispatchEvent(new Event('resize'));
                            setTimeout(() => {
                              if (mainImageRef.current) {
                                setImageDims({
                                  w: mainImageRef.current.clientWidth,
                                  h: mainImageRef.current.clientHeight
                                });
                              }
                            }, 100);
                          }}
                          className="w-auto h-auto object-contain pointer-events-none drop-shadow-md"
                          style={{ maxHeight: `calc(100vh - 300px)` }}
                        />
                        
                        {/* Interactive Footer Background Strip */}
                        <div 
                           className={`absolute left-0 w-full overflow-hidden ${footerPosition === "top" ? "top-0" : "bottom-0"}`} 
                           style={{ 
                              height: footerMode === "image" && !footerUrl ? '15%' : `${footerHeightPercent}%`,
                              backgroundColor: footerMode === "custom" ? hexToRgba(footerBgColor, footerOpacity/100) : "transparent",
                              zIndex: 5
                           }}
                        >
                           {footerMode === "image" && footerUrl && (
                             <img src={footerUrl} className="w-full h-full object-cover" style={{ opacity: footerOverlayOpacity/100 }} alt="Footer" />
                           )}
                           {footerMode === "image" && !footerUrl && (
                             <div className="w-full h-full flex items-center justify-center bg-black/40 backdrop-blur-md border-y border-dashed border-white/20 text-white/50 text-xs">Upload footer image</div>
                           )}
                        </div>

                        {/* Global Dynamic Layers */}
                        {layers.map(layer => {
                          const isSelected = activeLayerId === layer.id;
                          return (
                            <Draggable
                              key={layer.id}
                              nodeRef={nodeRefs.current[layer.id]}
                              bounds="parent"
                              position={{ x: (layer.x / 100) * imageDims.w, y: (layer.y / 100) * imageDims.h }}
                              onStart={() => setActiveLayerId(layer.id)}
                              onStop={(e, data) => updateLayer(layer.id, { x: (data.x / imageDims.w)*100, y: (data.y / imageDims.h)*100 })}
                            >
                              <div 
                                ref={nodeRefs.current[layer.id] as any} 
                                className={`absolute cursor-move transition-colors z-[100] ${isSelected ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : 'hover:ring-1 hover:ring-white/30'}`} 
                                onClick={(e) => { e.stopPropagation(); setActiveLayerId(layer.id); }}
                              >
                                 {layer.type === "text" && (
                                    <span className="whitespace-nowrap leading-none block px-2 py-1" style={{ 
                                       color: layer.color || "#ffffff",
                                       fontWeight: layer.fontWeight || "normal",
                                       fontFamily: layer.fontFamily || "sans-serif",
                                       fontSize: `${Math.max(10, (layer.fontSize || 24) * (imageDims.w / 800))}px` 
                                    }}>
                                      {layer.text}
                                    </span>
                                 )}
                                 {layer.type === "image" && layer.src && (
                                    <img 
                                       src={layer.src} 
                                       draggable="false" 
                                       style={{ height: `${imageDims.h * ((layer.scale || 30) / 100)}px`, width: 'auto' }} 
                                    />
                                 )}
                                 {layer.type === "shape" && (
                                    <div 
                                      style={{ 
                                        width: `${(layer.width || 20) / 100 * imageDims.w}px`,
                                        height: `${(layer.height || 10) / 100 * imageDims.h}px`,
                                        backgroundColor: layer.color || "#6366f1",
                                        opacity: (layer.opacity || 50) / 100,
                                        borderRadius: layer.shapeType === "circle" ? "50%" : "0"
                                      }}
                                    />
                                 )}
                              </div>
                            </Draggable>
                          )
                        })}
                      </div>
                  )}
                  
                  {isProcessing && (
                     <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-50">
                       <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                     </div>
                  )}
                </div>
              </div>

              {/* Thumbnails Row */}
              <div className="h-28 bg-white/[0.02] border border-white/10 rounded-2xl p-3 overflow-x-auto flex gap-3 custom-scrollbar items-center">
                <div className="shrink-0 h-full aspect-square relative rounded-xl border border-dashed border-white/20 bg-white/[0.01] hover:bg-white/[0.05] transition-colors flex flex-col items-center justify-center cursor-pointer group">
                  <input type="file" multiple accept="image/*" onChange={(e) => { if (e.target.files) handleFilesAdded(Array.from(e.target.files)); }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                  <Plus size={24} className="text-white/40 group-hover:text-white transition-colors mb-1" />
                </div>
                {mainImages.map((img) => (
                  <div key={img.id} onClick={() => setSelectedImageId(img.id)} className={`shrink-0 h-full aspect-square relative rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${selectedImageId === img.id ? "border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)] scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}>
                    <img src={img.originalUrl} className="w-full h-full object-cover pointer-events-none" />
                    <button onClick={(e) => removeImage(e, img.id)} className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-red-500 backdrop-blur-md rounded text-white/80 transition-colors z-20"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
