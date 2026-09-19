import Link from "next/link";
import Image from "next/image";
import { QrCode, UtensilsCrossed, Smartphone, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white selection:bg-[#eec777] selection:text-black">

      {/* Features Section */}
      <section className="py-24 px-4 bg-[#0a0a0a]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Our System?</h2>
            <p className="text-gray-400">Everything you need to modernize your hospitality business.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-[#111] p-8 rounded-3xl border border-[#222] hover:border-[#eec777]/30 transition-colors group">
              <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#eec777]/10 transition-colors">
                <QrCode className="w-7 h-7 text-[#eec777]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Instant Access</h3>
              <p className="text-gray-400 leading-relaxed">
                Customers simply scan a QR code on their table to instantly view your beautiful, rich-media digital menu without downloading any apps.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#111] p-8 rounded-3xl border border-[#222] hover:border-[#eec777]/30 transition-colors group">
              <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#eec777]/10 transition-colors">
                <Smartphone className="w-7 h-7 text-[#eec777]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Mobile Optimized</h3>
              <p className="text-gray-400 leading-relaxed">
                Designed mobile-first with smooth micro-animations and intuitive navigation, providing an app-like experience right in the browser.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#111] p-8 rounded-3xl border border-[#222] hover:border-[#eec777]/30 transition-colors group">
              <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#eec777]/10 transition-colors">
                <UtensilsCrossed className="w-7 h-7 text-[#eec777]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Easy Management</h3>
              <p className="text-gray-400 leading-relaxed">
                Update prices, add specials, and mark items as sold out instantly through the admin dashboard. No more reprinting paper menus.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#222] py-12 text-center text-gray-500">
        <p>© {new Date().getFullYear()} QR Ordering System. Built for modern restaurants.</p>
      </footer>
    </div>
  );
}
