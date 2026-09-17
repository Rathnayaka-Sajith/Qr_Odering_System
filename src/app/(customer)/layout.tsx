import { CartProvider } from "./CartContext";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-full h-full sm:h-[850px] sm:w-[400px] sm:rounded-[40px] sm:overflow-hidden shadow-2xl bg-[#111111] relative text-white border border-[#222]">
          <div className="h-full overflow-y-auto scrollbar-hide">
            {children}
          </div>
        </div>
      </div>
    </CartProvider>
  );
}
