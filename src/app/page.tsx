import Link from "next/link";
import Image from "next/image";
import { QrCode, UtensilsCrossed, Smartphone, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white selection:bg-[#eec777] selection:text-black">
      {/* Hero Section */}
      <header className="relative overflow-hidden h-[90vh] flex flex-col justify-center items-center px-4 text-center">
        {/* Background elements */}
        <div className="absolute inset-0 z-0 opacity-20">
          <Image 
            src="https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=2000&auto=format&fit=crop"
            alt="Restaurant Background"
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#111111]/10 via-[#111111]/80 to-[#111111]"></div>
        </div>

        <div className="relative z-10 max-w-3xl flex flex-col items-center">
          <div className="w-20 h-20 bg-[#eec777] rounded-full flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(238,199,119,0.3)]">
            <UtensilsCrossed className="w-10 h-10 text-black" />
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
            The Future of <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#eec777] to-[#d5b062]">
              Dining is Here.
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-xl font-light">
            Empower your restaurant with seamless, contact-free QR ordering. Beautiful menus, instant updates, and happier customers.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link 
              href="/le-bistro/menu"
              className="bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-4 px-8 rounded-full flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-[#eec777]/20"
            >
              <QrCode className="w-5 h-5" />
              View Demo Menu
            </Link>
            <Link 
              href="/auth/signin"
              className="bg-transparent border border-[#333] hover:border-[#555] text-white font-medium py-4 px-8 rounded-full flex items-center justify-center gap-2 transition-all hover:bg-[#1a1a1a]"
            >
              Restaurant Login <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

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
