import { CartProvider } from "./CartContext";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="w-full h-full sm:h-[850px] sm:w-[400px] sm:rounded-[40px] sm:overflow-hidden shadow-2xl bg-white relative">
          <div className="h-full overflow-y-auto scrollbar-hide">
            {children}
          </div>
        </div>
      </div>
    </CartProvider>
  );
}
