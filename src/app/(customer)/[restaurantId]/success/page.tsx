import Link from "next/link";
import { CheckCircle2, Gift, LogIn, ArrowLeft } from "lucide-react";

export default function SuccessPage() {
  return (
    <div className="min-h-full bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-[#1e1e1e]/80 backdrop-blur-2xl border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-sm flex flex-col items-center">
        
        <div className="w-20 h-20 bg-[#eec777]/20 rounded-full flex items-center justify-center mb-6 border border-[#eec777]/30 shadow-[0_0_20px_rgba(238,199,119,0.2)]">
          <CheckCircle2 className="w-12 h-12 text-[#eec777]" />
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-2">Order Sent!</h1>
        <p className="text-gray-400 text-sm mb-8">
          Your order #7548214 has been successfully placed and is being prepared by the kitchen.
        </p>

        <div className="w-full bg-white/[0.04] backdrop-blur-md p-5 rounded-2xl border border-white/10 mb-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex justify-center mb-3">
            <Gift className="w-8 h-8 text-[#eec777]" />
          </div>
          <h3 className="font-bold text-white mb-2">Want exclusive offers?</h3>
          <p className="text-xs text-gray-400 mb-4">
            Sign in to earn loyalty points on this order and receive special discounts for your next visit!
          </p>
          <Link 
            href="/auth/signin" 
            className="glass-btn-primary w-full font-bold py-3 rounded-full flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
        </div>

        <Link 
          href="/le-bistro/menu" 
          className="glass-btn-secondary text-sm font-medium px-5 py-2.5 rounded-full inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Menu
        </Link>
      </div>
    </div>
  );
}
