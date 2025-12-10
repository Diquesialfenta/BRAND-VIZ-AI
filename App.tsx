
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { Spinner } from './components/Spinner';
import { Auth } from './components/Auth';
import { MARKETING_PRESETS, MAX_GENERATION_HISTORY, UserProfile, ASPECT_RATIO_OPTIONS } from './constants';
import { generateMarketingAsset } from './services/geminiService';
import { supabase, getUserProfile, updateUserCredits } from './services/supabaseClient';
import { GeneratedImage, PresetScenario } from './types';
import { v4 as uuidv4 } from 'uuid';
import { Session } from '@supabase/supabase-js';

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string; delay: string }> = ({ icon, title, description, delay }) => (
  <div className={`bg-white/60 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-white/50 hover:shadow-lg hover:border-indigo-100 transition-all duration-500 animate-fade-in-up ${delay} hover:-translate-y-1`}>
    <div className="w-12 h-12 bg-indigo-50/80 rounded-xl flex items-center justify-center text-indigo-600 mb-4 shadow-sm">
      {icon}
    </div>
    <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
    <p className="text-slate-500 text-sm leading-relaxed">{description}</p>
  </div>
);

// Example Images Data - EXACTLY 3 IMAGES as requested
// NOTE: Replace 'url' with your own hosted image links if you want the exact specific photos you uploaded.
const EXAMPLE_GALLERY = [
  {
    url: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=800&q=80",
    prompt: "Adidas Samba sneaker on a marble pedestal, christmas lights bokeh background, professional product photography",
    category: "Product Shot",
  },
  {
    url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
    prompt: "Young man in streetwear standing in neon city street, cyberpunk vibe, night photography",
    category: "Urban Fashion",
  },
  {
    url: "https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=800&q=80", 
    prompt: "Santa Claus sitting in a modern armchair wearing sneakers, cozy christmas atmosphere",
    category: "Creative Campaign",
  }
];

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [customAspectRatio, setCustomAspectRatio] = useState<string>('1:1');
  const [error, setError] = useState<string | null>(null);
  
  // Modals State
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);

  // 1. Auth Session Check
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Fetch User Profile when session exists
  useEffect(() => {
    if (session?.user) {
      fetchProfileData(session.user.id);
      setIsAuthOpen(false); // Close modal if open on login
    } else {
      setUserProfile(null);
    }
  }, [session]);

  const fetchProfileData = async (userId: string) => {
    try {
      const profile = await getUserProfile(userId);
      if (profile) {
        setUserProfile(profile);
      }
    } catch (err) {
      console.error("Failed to fetch profile", err);
    }
  };

  useEffect(() => {
    if (galleryRef.current && generatedImages.length > 0) {
        galleryRef.current.scrollTop = 0;
    }
  }, [generatedImages.length]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    // FORCE AUTHENTICATION ON UPLOAD
    if (!session) {
      setIsAuthOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
      return;
    }

    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif'];
    if (!validTypes.includes(file.type)) {
      setError("Please upload a supported image (PNG, JPEG, WEBP, HEIC).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size too large. Please upload an image under 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setSourceImage(e.target.result as string);
        setError(null);
        setGeneratedImages([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    // FORCE AUTHENTICATION ON UPLOAD
    if (!session) {
      setIsAuthOpen(true);
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleGenerate = async (promptText: string, aspectRatioOverride?: string) => {
    const targetAspectRatio = aspectRatioOverride || customAspectRatio;

    if (!sourceImage || isLoading || !session?.user || !userProfile) return;

    if (userProfile.credits <= 0) {
      setError("You have used all your free credits.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const mimeMatch = sourceImage.match(/^data:(image\/[a-zA-Z]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';

      const resultBase64 = await generateMarketingAsset(sourceImage, mimeType, promptText, targetAspectRatio);

      const newImage: GeneratedImage = {
        id: uuidv4(),
        url: resultBase64,
        prompt: promptText,
        timestamp: Date.now(),
      };

      setGeneratedImages(prev => [newImage, ...prev].slice(0, MAX_GENERATION_HISTORY));
      
      const newCredits = userProfile.credits - 1;
      await updateUserCredits(session.user.id, newCredits);
      setUserProfile({ ...userProfile, credits: newCredits });

      if (customPrompt === promptText) {
        setCustomPrompt('');
      }

    } catch (err: any) {
      // Improved Error Handling for Netlify/Deployment issues
      if (err.message && (err.message.includes("403") || err.message.includes("Permission Denied"))) {
          setError("Access Denied (403). If you are running this on Netlify/Vercel, please check your Google Cloud API Key settings. You may need to add this domain to your 'Website restrictions' or remove restrictions.");
      } else {
          setError(err.message || "An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const downloadImage = (url: string, id: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `brandviz-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const removeImage = (id: string) => {
    setGeneratedImages(prev => prev.filter(img => img.id !== id));
  };

  const resetApp = () => {
    setSourceImage(null);
    setGeneratedImages([]);
    setError(null);
    setCustomPrompt('');
    setCustomAspectRatio('1:1');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-inter relative overflow-hidden">
      {/* Background Animated Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-purple-200/40 rounded-full blur-[100px] animate-blob"></div>
        <div className="absolute top-[20%] -right-[10%] w-[50%] h-[50%] bg-indigo-200/40 rounded-full blur-[100px] animate-blob animation-delay-200"></div>
        <div className="absolute -bottom-[20%] left-[20%] w-[50%] h-[50%] bg-blue-200/40 rounded-full blur-[100px] animate-blob animation-delay-400"></div>
      </div>

      <Header 
        resetApp={resetApp} 
        credits={userProfile?.credits || 0}
        onOpenAuth={() => setIsAuthOpen(true)}
        userProfile={userProfile}
      />
      
      <Auth 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 relative z-10">

        {error && (
          <div className="mb-6 p-4 bg-red-50/90 backdrop-blur border border-red-200 rounded-xl flex items-start animate-fade-in shadow-sm">
            <svg className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-grow">
               <p className="text-red-700 text-sm font-medium">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
          </div>
        )}

        {!sourceImage ? (
          // Landing / Upload State
          <div className="flex flex-col items-center justify-center py-10 sm:py-16">
            
            {/* Hero Section */}
            <div className="text-center max-w-3xl mx-auto mb-16 animate-fade-in-up">
              <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/60 backdrop-blur border border-indigo-100 text-indigo-700 text-xs font-semibold mb-8 shadow-sm animate-float">
                <span className="flex h-2 w-2 rounded-full bg-indigo-500 mr-2 animate-pulse"></span>
                Powered by Gemini 2.5 Flash
              </div>
              <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-8 leading-[1.1]">
                Reimagine Your Product <br className="hidden sm:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600">
                  In Any Environment
                </span>
              </h1>
              <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto font-light">
                Transform simple product photos into professional marketing assets instantly. 
                Visualize your merchandise on billboards, mugs, and more with generative AI.
              </p>
              
              {!session && (
                 <div className="mt-10">
                     <button 
                        onClick={() => setIsAuthOpen(true)}
                        className="group relative px-8 py-4 bg-slate-900 text-white font-semibold rounded-full shadow-xl shadow-slate-900/20 hover:bg-slate-800 transition-all hover:-translate-y-1 overflow-hidden"
                     >
                        <span className="relative z-10">Get Started for Free</span>
                        <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer"></div>
                     </button>
                 </div>
              )}
            </div>

            {/* Upload Component */}
            <div className="w-full max-w-2xl mb-24 animate-fade-in-up animation-delay-100 relative z-10">
               <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-3xl blur-xl opacity-20 transition duration-1000 group-hover:opacity-40 animate-pulse"></div>
               <div 
                className={`relative border-2 border-dashed rounded-3xl p-10 sm:p-16 text-center transition-all duration-300 ease-in-out cursor-pointer bg-white/80 backdrop-blur-xl
                  ${isDragging 
                    ? 'border-indigo-500 bg-indigo-50/90 scale-[1.02] shadow-2xl' 
                    : 'border-slate-200/60 hover:border-indigo-400 hover:shadow-2xl hover:shadow-indigo-500/10'
                  }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-24 h-24 bg-gradient-to-br from-indigo-50 to-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border border-indigo-50">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-indigo-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-slate-800 mb-4 tracking-tight">Upload Product Image</h2>
                <p className="text-slate-500 mb-10 max-w-sm mx-auto text-lg">
                  Drag & drop your file here or click to browse. 
                  <br/><span className="text-sm text-slate-400 mt-2 block font-medium">Supports PNG, JPG, WEBP (Max 10MB)</span>
                </p>
                <button className="inline-flex items-center px-8 py-4 border border-transparent text-base font-semibold rounded-full shadow-lg text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 focus:outline-none transition-all transform hover:-translate-y-1 hover:shadow-indigo-500/30">
                  Select Photo
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/png, image/jpeg, image/webp, image/heic" 
                  onChange={handleFileSelect} 
                />
              </div>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl w-full px-4 mb-32">
              <FeatureCard 
                delay="animation-delay-200"
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                  </svg>
                }
                title="AI-Powered Editing"
                description="Edit your product images using simple text prompts. Remove backgrounds, add filters, or change the scenery with ease."
              />
              <FeatureCard 
                delay="animation-delay-300"
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                }
                title="Instant Mockups"
                description="Visualize your design on mugs, t-shirts, and billboards. See how your product looks in the real world instantly."
              />
              <FeatureCard 
                 delay="animation-delay-300"
                 icon={
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                 }
                 title="High Fidelity"
                 description="Powered by Google's Gemini 2.5 Flash model, ensuring professional-grade resolution and detail."
              />
            </div>

            {/* Aesthetic Gallery Section - EXACTLY 3 ITEMS */}
            <div className="w-full max-w-7xl px-4 animate-fade-in-up animation-delay-300">
               <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-slate-900 mb-4">Made with BrandViz AI</h2>
                  <p className="text-slate-500 text-lg">Explore what others are creating in seconds</p>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {EXAMPLE_GALLERY.map((img, idx) => (
                    <div key={idx} className="group rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-500 cursor-default bg-white aspect-[3/4] relative ring-1 ring-slate-100">
                       <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 flex flex-col justify-end p-8 translate-y-4 group-hover:translate-y-0">
                          <span className="text-xs text-indigo-300 font-bold uppercase tracking-wider mb-2 drop-shadow-md">{img.category}</span>
                          <p className="text-white text-lg font-medium leading-relaxed drop-shadow-md">"{img.prompt}"</p>
                       </div>
                       <img 
                          src={img.url} 
                          alt={img.prompt} 
                          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-1000 ease-out"
                       />
                    </div>
                  ))}
               </div>
            </div>

          </div>
        ) : (
          // Workspace State
          <div className="flex flex-col lg:flex-row gap-8 h-full animate-fade-in">
            
            {/* Left Column: Controls & Source */}
            <div className="w-full lg:w-1/3 flex flex-col gap-6">
              
              {/* Source Image Card */}
              <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-sm border border-white/50 p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Source</h3>
                  <button onClick={resetApp} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center bg-indigo-50 px-2 py-1 rounded-md transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 mr-1">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                    Change Image
                  </button>
                </div>
                <div className="aspect-square rounded-xl overflow-hidden bg-slate-100/50 border border-slate-200 relative group shadow-inner">
                   <img src={sourceImage} alt="Source" className="w-full h-full object-contain" />
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl shadow-slate-200/50 border border-white/60 p-6 flex-grow relative overflow-hidden ring-1 ring-slate-100">
                {isLoading && (
                    <div className="absolute inset-0 bg-white/80 z-20 flex items-center justify-center backdrop-blur-sm rounded-2xl animate-fade-in">
                        <div className="flex flex-col items-center">
                            <div className="w-12 h-12 text-indigo-600 mb-3">
                                <Spinner />
                            </div>
                            <p className="text-sm font-semibold text-indigo-900 animate-pulse bg-indigo-50 px-4 py-1.5 rounded-full">Designing with Gemini 2.5 Flash...</p>
                        </div>
                    </div>
                )}

                {/* Global Aspect Ratio Selector */}
                <div className="mb-8">
                    <label className="text-xs font-bold text-slate-400 mb-2 block uppercase tracking-wider">Output Format</label>
                    <div className="grid grid-cols-2 gap-2.5">
                        {ASPECT_RATIO_OPTIONS.map((ratio) => (
                            <button
                                key={ratio.id}
                                onClick={() => setCustomAspectRatio(ratio.value)}
                                className={`text-left p-2.5 rounded-xl border transition-all duration-200 flex items-start gap-3 ${customAspectRatio === ratio.value ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500 shadow-sm' : 'border-slate-200 hover:border-indigo-300 hover:bg-white bg-slate-50/50'}`}
                            >
                                <div className={`w-5 h-5 mt-0.5 flex items-center justify-center rounded-md border ${customAspectRatio === ratio.value ? 'border-indigo-500 bg-white' : 'border-slate-400'}`}>
                                    <div className={`w-2.5 h-2.5 rounded-sm ${customAspectRatio === ratio.value ? 'bg-indigo-500' : 'bg-transparent'}`}></div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className={`text-xs font-bold truncate ${customAspectRatio === ratio.value ? 'text-indigo-900' : 'text-slate-700'}`}>{ratio.label}</div>
                                    <div className="text-[10px] text-slate-500 leading-tight mt-0.5 truncate">{ratio.description}</div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Marketing Scenarios</h3>
                <div className="grid grid-cols-2 gap-3 mb-8">
                  {MARKETING_PRESETS.map((preset: PresetScenario) => (
                    <button
                      key={preset.id}
                      onClick={() => handleGenerate(preset.prompt, customAspectRatio)}
                      disabled={isLoading || !userProfile || userProfile.credits <= 0}
                      className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/80 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group text-center hover:shadow-md bg-white"
                    >
                      <span className="text-3xl mb-2 group-hover:scale-110 transition-transform filter drop-shadow-sm">{preset.icon}</span>
                      <span className="text-xs font-semibold text-slate-700 group-hover:text-indigo-700">{preset.label}</span>
                    </button>
                  ))}
                </div>

                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Custom Edit</h3>
                <div className="relative">
                  <div className="relative">
                    <textarea
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        disabled={isLoading || !userProfile || userProfile.credits <= 0}
                        placeholder={userProfile && userProfile.credits > 0 ? "Describe your edit... e.g., 'Place this product on a marble countertop'" : "Out of credits."}
                        className="w-full rounded-xl border-slate-300 border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm min-h-[100px] p-4 resize-none disabled:bg-slate-50 disabled:text-slate-400 transition-all focus:shadow-md"
                        onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleGenerate(customPrompt, customAspectRatio);
                        }
                        }}
                    />
                    <div className="absolute bottom-3 right-3 text-xs text-slate-300 pointer-events-none">
                        ↵ Enter
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-1 rounded">
                       Cost: 1 Credit
                    </span>
                    <button 
                      onClick={() => handleGenerate(customPrompt, customAspectRatio)}
                      disabled={!customPrompt.trim() || isLoading || !userProfile || userProfile.credits <= 0}
                      className="inline-flex items-center px-6 py-2.5 border border-transparent text-sm font-bold rounded-lg shadow-lg text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-slate-300 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all hover:-translate-y-0.5 hover:shadow-indigo-500/30"
                    >
                      {isLoading ? 'Generating...' : 'Generate'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Results Gallery */}
            <div className="w-full lg:w-2/3 bg-slate-100/50 backdrop-blur-sm rounded-2xl border border-slate-200/60 p-6 min-h-[500px] flex flex-col relative overflow-hidden shadow-inner">
              {/* Background Pattern */}
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

              <div className="flex justify-between items-center mb-6 relative z-10">
                 <h3 className="text-xl font-bold text-slate-800 tracking-tight">Generated Assets</h3>
                 <span className="text-xs font-bold px-3 py-1 bg-white rounded-full text-indigo-600 border border-indigo-100 shadow-sm">{generatedImages.length} items</span>
              </div>

              {generatedImages.length === 0 ? (
                <div className="flex-grow flex flex-col items-center justify-center text-slate-400 relative z-10">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm border border-slate-200 animate-float">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-indigo-300">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                    </svg>
                  </div>
                  <p className="font-semibold text-slate-500 text-lg">Ready to create</p>
                  <p className="text-sm text-slate-400 mt-2">Select a scenario or type a custom prompt</p>
                </div>
              ) : (
                <div className="flex-grow overflow-y-auto pr-2 relative z-10" ref={galleryRef}>
                  <div className="space-y-8 pb-10">
                    {generatedImages.map((img) => (
                      <div key={img.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group animate-fade-in-up transition-all hover:shadow-md">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50/30">
                            <div>
                                <p className="text-sm font-semibold text-slate-900 line-clamp-1">"{img.prompt}"</p>
                                <p className="text-xs text-slate-400 mt-1 font-medium">{new Date(img.timestamp).toLocaleTimeString()}</p>
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => downloadImage(img.url, img.id)}
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors"
                                    title="Download"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 12.75l-3.25-3.25m0 0L5.25 12m3.5-3.5L12 21m0-18l3.25 3.25m0 0L18.75 12" />
                                    </svg>
                                </button>
                                <button 
                                    onClick={() => removeImage(img.id)}
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    title="Delete"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div className="w-full bg-slate-50/50 flex items-center justify-center p-4">
                             <img src={img.url} alt={img.prompt} className="max-h-[600px] w-full object-contain rounded-lg shadow-sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
