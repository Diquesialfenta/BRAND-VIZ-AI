
import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { UserProfile } from '../constants';

interface HeaderProps {
  resetApp: () => void;
  credits: number;
  onOpenAuth: () => void;
  userProfile?: UserProfile | null;
}

export const Header: React.FC<HeaderProps> = ({ resetApp, credits, onOpenAuth, userProfile }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    resetApp(); // Limpia el estado visualmente para volver al inicio sin recargar
  };

  const displayName = userProfile?.full_name || userProfile?.email?.split('@')[0] || 'Creator';
  const isLoggedIn = !!userProfile;

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-50 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center cursor-pointer" onClick={resetApp}>
          <div className="h-9 w-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center mr-3 shadow-indigo-500/30 shadow-lg transition-transform hover:scale-105">
            {/* NEW LOGO: The BrandViz Core */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white animate-shimmer">
              <path fillRule="evenodd" d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" clipRule="evenodd" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight hidden sm:block">BrandViz <span className="text-indigo-600">AI</span></h1>
        </div>
        
        <div className="flex items-center space-x-4 relative">
          
          {isLoggedIn ? (
            <>
              {/* Credits Badge for Logged In Users */}
              <div className="hidden sm:flex items-center bg-slate-50/50 rounded-full px-3 py-1 border border-slate-200">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={`w-4 h-4 mr-2 ${credits > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                  <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
                </svg>
                <span className={`text-sm font-semibold ${credits > 0 ? 'text-slate-700' : 'text-red-500'}`}>
                  {credits} <span className="hidden lg:inline">Credits</span>
                </span>
              </div>

              {/* User Profile Dropdown */}
              <div className="relative">
                <button 
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-slate-600 font-bold border border-slate-200"
                >
                    {displayName.charAt(0).toUpperCase()}
                </button>

                {isProfileOpen && (
                    <div className="absolute right-0 mt-2 w-72 bg-white/90 backdrop-blur-xl rounded-xl shadow-2xl border border-slate-200/60 py-2 animate-fade-in z-50">
                        <div className="px-4 py-3 border-b border-slate-100">
                            <p className="text-sm font-semibold text-slate-900 truncate">{userProfile?.full_name}</p>
                            <p className="text-xs text-slate-500 truncate">{userProfile?.email}</p>
                        </div>
                        <div className="px-4 py-3 space-y-2">
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-500">Plan</span>
                                <span className="font-medium text-indigo-600 uppercase bg-indigo-50 px-2 py-0.5 rounded">FREE</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-500">Credits</span>
                                <span className="font-medium text-slate-900">{userProfile?.credits}</span>
                            </div>
                        </div>
                        <div className="border-t border-slate-100 mt-2 pt-2 px-2">
                            <button 
                              onClick={handleSignOut}
                              className="w-full text-left px-2 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 mr-2">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                              </svg>
                              Sign Out
                            </button>
                        </div>
                    </div>
                )}
                {isProfileOpen && (
                    <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)}></div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Guest View */}
              <button 
                onClick={onOpenAuth}
                className="text-slate-600 hover:text-indigo-600 font-medium text-sm hidden sm:block transition-colors"
              >
                Sign In
              </button>
              <button 
                onClick={onOpenAuth}
                className="inline-flex items-center px-5 py-2.5 border border-transparent text-sm font-medium rounded-full text-white bg-slate-900 hover:bg-indigo-600 shadow-md transition-all hover:-translate-y-0.5"
              >
                Get Started
              </button>
            </>
          )}

        </div>
      </div>
    </header>
  );
};
