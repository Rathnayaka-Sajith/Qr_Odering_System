import Link from "next/link";
import { CheckCircle2, Gift, LogIn, ArrowLeft } from "lucide-react";

export default function SuccessPage() {
  return (
    <div className="min-h-full bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-[#1e1e1e] border border-[#333] p-8 rounded-3xl shadow-2xl w-full max-w-sm flex flex-col items-center">
        
        <div className="w-20 h-20 bg-[#eec777]/20 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-12 h-12 text-[#eec777]" />
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-2">Order Sent!</h1>
        <p className="text-gray-400 text-sm mb-8">
          Your order #7548214 has been successfully placed and is being prepared by the kitchen.
        </p>

        <div className="w-full bg-[#111111] p-5 rounded-2xl border border-[#333] mb-8">
          <div className="flex justify-center mb-3">
            <Gift className="w-8 h-8 text-[#eec777]" />
          </div>
          <h3 className="font-bold text-white mb-2">Want exclusive offers?</h3>
          <p className="text-xs text-gray-400 mb-4">
            Sign in to earn loyalty points on this order and receive special discounts for your next visit!
          </p>
          <Link 
            href="/auth/signin" 
            className="w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-medium py-3 rounded-full flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
        </div>

        <Link 
          href="/le-bistro/menu" 
          className="text-gray-400 font-medium text-sm flex items-center justify-center gap-1 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Menu
        </Link>
      </div>
    </div>
  );
}
