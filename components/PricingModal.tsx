
import React, { useState, useEffect } from 'react';
import { LEMON_SQUEEZY_CONFIG } from '../constants';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPurchase: (amount: number) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose, onPurchase }) => {
  const [step, setStep] = useState<'plans' | 'checkout'>('plans');
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setStep('plans');
        setSelectedPlan(null);
        setIsRedirecting(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleSelectPlan = (plan: any) => {
    setSelectedPlan(plan);
    setStep('checkout');
  };

  const handleProceedToCheckout = () => {
    if (!selectedPlan) return;
    
    setIsRedirecting(true);
    
    // Redirect to Lemon Squeezy Payment Link
    const link = selectedPlan.paymentLink;
    
    // Real Redirect
    window.location.href = link;
  };

  if (!isOpen) return null;

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      price: '$9',
      period: '/month',
      credits: 50,
      features: ['50 Generations/mo', 'Standard Speed', 'Commercial Use'],
      recommended: false,
      gradient: 'from-blue-500 to-cyan-400',
      buttonColor: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
      paymentLink: LEMON_SQUEEZY_CONFIG.starterLink
    },
    {
      id: 'pro',
      name: 'Pro Creative',
      price: '$29',
      period: '/month',
      credits: 200,
      features: ['200 Generations/mo', 'Priority Processing', 'High Resolution', 'Premium Support'],
      recommended: true,
      gradient: 'from-indigo-600 to-violet-600',
      buttonColor: 'bg-white text-indigo-600 hover:bg-indigo-50',
      paymentLink: LEMON_SQUEEZY_CONFIG.proLink
    },
    {
      id: 'agency',
      name: 'Agency',
      price: '$99',
      period: '/month',
      credits: 1000,
      features: ['1000 Generations/mo', 'API Access', 'Custom Branding', 'Team Seats'],
      recommended: false,
      gradient: 'from-purple-600 to-fuchsia-500',
      buttonColor: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
      paymentLink: LEMON_SQUEEZY_CONFIG.agencyLink
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-fade-in-up">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
           <div className="flex items-center gap-2">
             {step === 'checkout' && (
               <button 
                 onClick={() => setStep('plans')}
                 className="text-slate-400 hover:text-slate-600 mr-2 transition-colors"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                   <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                 </svg>
               </button>
             )}
             <h2 className="text-xl font-bold text-slate-900">
               {step === 'plans' ? 'Unlock Limitless Creativity' : 'Secure Checkout'}
             </h2>
           </div>
           <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6 sm:p-8">
          {step === 'plans' ? (
            <div className="text-center">
              <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
                Choose a plan to continue generating professional marketing assets with BrandViz AI.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {plans.map((plan) => (
                  <div 
                    key={plan.name} 
                    className={`relative rounded-2xl p-1 flex flex-col h-full transform transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${plan.recommended ? 'shadow-indigo-200 shadow-lg scale-105 z-10' : 'shadow-sm'}`}
                  >
                    {plan.recommended && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-md">
                        Most Popular
                      </div>
                    )}
                    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${plan.gradient} opacity-10`}></div>
                    
                    <div className={`relative h-full bg-white rounded-xl p-6 flex flex-col border ${plan.recommended ? 'border-indigo-500' : 'border-slate-200'}`}>
                      <h3 className="text-lg font-bold text-slate-900 mb-2">{plan.name}</h3>
                      <div className="flex items-baseline justify-center my-4">
                        <span className="text-4xl font-extrabold text-slate-900">{plan.price}</span>
                        <span className="text-slate-500 ml-1">{plan.period}</span>
                      </div>
                      
                      <ul className="space-y-4 mb-8 flex-grow text-left">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start">
                            <svg className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-slate-600 text-sm">{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => handleSelectPlan(plan)}
                        className={`w-full py-3 px-6 rounded-lg font-semibold text-sm transition-colors ${
                          plan.recommended 
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' 
                            : plan.buttonColor
                        }`}
                      >
                        Select {plan.name}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-8 max-w-4xl mx-auto">
               {/* Order Summary */}
               <div className="w-full lg:w-1/2 order-2 lg:order-1 bg-slate-50 p-8 rounded-2xl border border-slate-200 h-fit">
                  <h3 className="font-semibold text-slate-900 mb-6 text-lg">Order Summary</h3>
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200">
                      <div>
                          <p className="font-bold text-slate-800 text-lg">{selectedPlan?.name} Plan</p>
                          <p className="text-slate-500">{selectedPlan?.credits} Credits / month</p>
                      </div>
                      <span className="font-bold text-slate-900 text-xl">{selectedPlan?.price}</span>
                  </div>
                  <div className="flex justify-between items-center text-xl font-bold text-slate-900 pt-2">
                      <span>Total Today</span>
                      <span>{selectedPlan?.price}</span>
                  </div>
                  <div className="mt-8 text-sm text-slate-500 bg-white p-4 rounded-lg border border-slate-200">
                    <p className="mb-2 flex items-center"><span className="text-green-500 mr-2">✓</span> Secure 256-bit SSL Encryption</p>
                    <p className="mb-2 flex items-center"><span className="text-green-500 mr-2">✓</span> Instant Credit Delivery</p>
                    <p className="flex items-center"><span className="text-green-500 mr-2">✓</span> Cancel Anytime</p>
                  </div>
               </div>

               {/* Redirect Action */}
               <div className="w-full lg:w-1/2 order-1 lg:order-2 flex flex-col justify-center">
                  <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-[#7047EB] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-200 transform -rotate-3">
                        {/* Lemon Squeezy / Cart Icon */}
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 text-white">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 5.607c.831 3.687-1.97 7.143-5.738 7.143H8.869c-3.768 0-6.569-3.456-5.738-7.143l1.263-5.607a2.25 2.25 0 012.185-1.75h8.636c1.043 0 1.948.718 2.185 1.75z" />
                        </svg>
                    </div>
                    <h3 className="font-bold text-2xl text-slate-900 mb-3">Pay with Lemon Squeezy</h3>
                    <p className="text-slate-600">
                        You will be redirected to Lemon Squeezy's secure checkout page to complete your purchase.
                    </p>
                  </div>
                  
                  <button 
                    onClick={handleProceedToCheckout}
                    disabled={isRedirecting}
                    className="w-full py-4 rounded-xl bg-[#7047EB] hover:bg-[#5f3cc9] text-white font-bold text-lg shadow-lg shadow-purple-200 transition-all transform hover:-translate-y-1 flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isRedirecting ? (
                        <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Redirecting...
                        </>
                    ) : (
                        `Proceed to Checkout`
                    )}
                  </button>
                  
                  <p className="text-xs text-center text-slate-400 mt-6">
                    By clicking above, you agree to our Terms of Service.
                  </p>
               </div>
            </div>
          )}
          
          <div className="mt-8 text-center border-t border-slate-100 pt-6">
             <div className="flex justify-center items-center space-x-4 opacity-50 grayscale hover:grayscale-0 transition-all">
                {/* Placeholder logos for cards */}
                <div className="h-6 w-10 bg-slate-200 rounded"></div>
                <div className="h-6 w-10 bg-slate-200 rounded"></div>
                <div className="h-6 w-10 bg-slate-200 rounded"></div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
