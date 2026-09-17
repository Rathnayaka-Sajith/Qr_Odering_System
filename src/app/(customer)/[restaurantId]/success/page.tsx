import Link from "next/link";
import { CheckCircle2, Gift, LogIn, ArrowLeft } from "lucide-react";

export default function SuccessPage() {
  return (
    <div className="min-h-full bg-[#f4effc] font-sans text-gray-900 flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-white p-8 rounded-3xl shadow-lg w-full max-w-sm flex flex-col items-center">
        
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-12 h-12 text-green-500" />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Sent!</h1>
        <p className="text-gray-500 text-sm mb-8">
          Your order #7548214 has been successfully placed and is being prepared by the kitchen.
        </p>

        <div className="w-full bg-[#f8f5fd] p-5 rounded-2xl border border-purple-100 mb-8">
          <div className="flex justify-center mb-3">
            <Gift className="w-8 h-8 text-[#49278a]" />
          </div>
          <h3 className="font-bold text-[#49278a] mb-2">Want exclusive offers?</h3>
          <p className="text-xs text-gray-600 mb-4">
            Sign in to earn loyalty points on this order and receive special discounts for your next visit!
          </p>
          <Link 
            href="/auth/signin" 
            className="w-full bg-[#49278a] hover:bg-[#3d2073] text-white font-medium py-3 rounded-full flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
        </div>

        <Link 
          href="/le-bistro/menu" 
          className="text-gray-500 font-medium text-sm flex items-center justify-center gap-1 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Menu
        </Link>
      </div>
    </div>
  );
}
