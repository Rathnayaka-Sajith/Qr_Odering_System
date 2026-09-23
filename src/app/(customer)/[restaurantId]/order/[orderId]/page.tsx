"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ChefHat,
  UtensilsCrossed,
  Store,
  Loader2,
  AlertCircle
} from "lucide-react";

type OrderStatus = 'placed' | 'confirmed' | 'prepared' | 'served';

interface StatusTimelineItem {
  id: OrderStatus;
  label: string;
  icon: React.FC<any>;
  description: string;
}

const timeline: StatusTimelineItem[] = [
  { id: 'placed', label: 'Order Placed', icon: Clock, description: 'We have received your order.' },
  { id: 'confirmed', label: 'Confirmed', icon: CheckCircle2, description: 'Your order has been confirmed.' },
  { id: 'prepared', label: 'Prepared', icon: ChefHat, description: 'Your order has been prepared.' },
  { id: 'served', label: 'Served', icon: UtensilsCrossed, description: 'Enjoy your meal!' },
];

export interface OrderTrackingEvent {
  orderId: string;
  status: OrderStatus;
  timestamp: string;
}

const MobileWrapper = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-[#111111] sm:bg-[#0a0a0a] flex items-start sm:items-center justify-center sm:py-8 font-sans">
    <div className="w-full min-h-screen sm:min-h-0 sm:h-[850px] sm:w-[430px] sm:rounded-[40px] sm:overflow-hidden sm:shadow-2xl bg-[#111111] relative text-white sm:border border-[#222] flex flex-col">
      {/* Decorative background glow & pattern */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none opacity-30"
        style={{ 
          backgroundImage: 'url("https://images.unsplash.com/photo-1495195134817-a169d0dd1310?auto=format&fit=crop&w=1000&q=80")',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      <div className="absolute inset-0 bg-[#111111]/85 z-0 pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#eec777]/10 to-transparent pointer-events-none z-0" />
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\' fill-rule=\'evenodd\'%3E%3Ccircle cx=\'3\' cy=\'3\' r=\'1\'/%3E%3C/g%3E%3C/svg%3E")' }} />
      
      <div className="flex-1 flex flex-col relative z-10 h-full">
        {children}
      </div>
    </div>
  </div>
);

export default function OrderTrackingPage() {
  const params = useParams();
  const router = useRouter();

  // Real-time state prepared for WebSockets
  const [currentStatus, setCurrentStatus] = useState<OrderStatus>('placed');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Timestamps for each status (Mocked)
  const [timestamps, setTimestamps] = useState<Record<OrderStatus, Date | null>>({
    placed: new Date(),
    confirmed: null,
    prepared: null,
    served: null,
  });

  useEffect(() => {
    // TODO (Backend Integration):
    // 1. Fetch initial order status using params.orderId via REST API
    // 2. Initialize WebSocket connection to listen for order status updates
    // 3. Update `currentStatus` and `timestamps` upon receiving WS events

    let ws: WebSocket | null = null;
    let isMounted = true;

    const connectWebSocket = () => {
      // TODO (Backend Integration):
      // Uncomment and configure the WebSocket connection below when the backend is ready.

      /*
      try {
        ws = new WebSocket(`wss://api.qmenu.example.com/ws/orders/${params.orderId}`);
        
        ws.onopen = () => {
          if (isMounted) setIsLoading(false);
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const data: OrderTrackingEvent = JSON.parse(event.data);
            setCurrentStatus(data.status);
            setTimestamps(prev => ({ ...prev, [data.status]: new Date(data.timestamp) }));
          } catch (e) {
            console.error("Failed to parse websocket message", e);
          }
        };

        ws.onerror = () => {
          if (isMounted) {
            setError("Failed to connect to live tracking server. Please check your connection.");
            setIsLoading(false);
          }
        };

        ws.onclose = () => {
          // Implement reconnection logic here in a real app
        };
      } catch (e: any) {
        if (isMounted) {
          setError(e.message || "Failed to initialize WebSocket");
          setIsLoading(false);
        }
      }
      */

      // For now, since the WebSocket backend is not yet implemented,
      // simply disable the loading state so the static tracking UI renders normally.
      if (isMounted) {
        setIsLoading(false);
      }
    };

    // Simulate initial loading time, then attempt connection
    const loadingTimer = setTimeout(() => {
      connectWebSocket();
    }, 1000);

    return () => {
      isMounted = false;
      clearTimeout(loadingTimer);
      if (ws) {
        (ws as WebSocket).close();
      }
    };
  }, [params.orderId]);

  const getStatusIndex = (status: OrderStatus) => timeline.findIndex(item => item.id === status);
  const currentIndex = getStatusIndex(currentStatus);

  if (isLoading) {
    return (
      <MobileWrapper>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#eec777] mb-4" />
          <h2 className="text-xl font-bold">Loading Order...</h2>
          <p className="text-gray-400 mt-2">Retrieving real-time status.</p>
        </div>
      </MobileWrapper>
    );
  }

  if (error) {
    return (
      <MobileWrapper>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <h2 className="text-xl font-bold">Tracking Error</h2>
          <p className="text-red-400 mt-2 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#eec777] hover:bg-[#d5b062] text-black px-6 py-2.5 rounded-full font-bold transition-colors"
          >
            Retry
          </button>
        </div>
      </MobileWrapper>
    );
  }

  return (
    <MobileWrapper>
      <div className="flex-1 overflow-y-auto scrollbar-hide relative pb-12 flex flex-col">
        {/* Top Navigation */}
        <div className="px-4 py-4 flex items-center justify-between bg-[#111111]/80 backdrop-blur-md border-b border-[#333]/50 sticky top-0 z-20">
        <div className="flex items-center">
          <Link href={`/${params.restaurantId}/menu`} className="p-3 -m-3 mr-3 active:scale-95 transition-transform">
            <ArrowLeft className="w-6 h-6 text-gray-300" />
          </Link>
          <span className="font-bold text-lg">Order Status</span>
        </div>
        <div className="bg-[#eec777]/20 text-[#eec777] px-3 py-1 rounded-full text-sm font-medium">
          #{params.orderId}
        </div>
      </div>

      <div className="px-5 py-6 max-w-md mx-auto w-full flex-grow">
        {/* Status Hero */}
        <div className="mb-10 flex flex-col items-center text-center mt-2">
          <div className="relative mb-5">
            <div className="absolute inset-0 bg-[#eec777] blur-[25px] opacity-20 rounded-full" />
            <div className="w-20 h-20 bg-[#151515] border-[2px] border-[#eec777]/40 rounded-full flex items-center justify-center relative z-10 shadow-[0_0_15px_rgba(238,199,119,0.2)]">
              <CheckCircle2 className="w-10 h-10 text-[#eec777]" strokeWidth={1.5} />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
            {timeline[currentIndex].label}
          </h1>
          <p className="text-[15px] text-gray-400 max-w-[260px] leading-relaxed">
            {timeline[currentIndex].description}
          </p>
        </div>

        {/* Timeline Stepper */}
        <div className="bg-[#151515]/90 backdrop-blur-xl border border-[#2a2a2a] rounded-3xl p-6 relative shadow-2xl">
          <div className="space-y-8 relative z-10">
            {timeline.map((item, index) => {
              const isCompleted = index < currentIndex;
              const isCurrent = index === currentIndex;
              const isLast = index === timeline.length - 1;
              const Icon = item.icon;

              const timestamp = timestamps[item.id];
              const timeString = timestamp
                ? timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '--:--';

              return (
                <div key={item.id} className="relative flex items-start gap-4">
                  {/* Connecting Line */}
                  {!isLast && (
                    <div 
                      className={`absolute left-[19px] top-10 bottom-[calc(-2rem)] w-0.5 z-0 ${
                        isCompleted ? 'bg-[#eec777]' : 'border-l-[2px] border-dashed border-[#333] bg-transparent'
                      }`}
                    />
                  )}

                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center shrink-0 relative z-10 transition-all duration-500
                    ${isCompleted ? 'bg-[#eec777] text-black shadow-[0_0_10px_rgba(238,199,119,0.3)]' : ''}
                    ${isCurrent ? 'bg-[#111111] border-2 border-[#eec777] text-[#eec777] shadow-[0_0_15px_rgba(238,199,119,0.4)]' : ''}
                    ${!isCompleted && !isCurrent ? 'bg-[#1a1a1a] border border-[#333] text-gray-600' : ''}
                  `}>
                    <Icon className="w-4 h-4" />
                  </div>
                  
                  <div className="flex-1 pt-0.5 pb-2">
                    <h3 className={`font-bold text-[15px] tracking-wide ${isCurrent ? 'text-[#eec777]' : isCompleted ? 'text-white' : 'text-gray-500'}`}>
                      {item.label}
                    </h3>
                    <p className={`text-[13px] mt-0.5 ${isCurrent ? 'text-[#eec777] opacity-80' : isCompleted ? 'text-gray-400' : 'text-gray-600'}`}>
                      {item.description}
                    </p>
                  </div>
                  
                  <div className="pt-1.5 text-right shrink-0">
                    <span className={`text-[12px] font-medium ${isCompleted || isCurrent ? 'text-gray-400' : 'text-gray-600'}`}>
                      {timeString}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Message Card */}
        <div className="mt-8 bg-[#151515]/90 backdrop-blur-xl border border-[#2a2a2a] rounded-3xl p-5 flex items-center gap-4 shadow-xl mb-6">
          <div className="w-12 h-12 rounded-full bg-[#111111] border border-[#333] flex items-center justify-center shrink-0">
            <ChefHat className="w-6 h-6 text-[#eec777]" />
          </div>
          <div>
            <p className="text-white font-medium text-[15px] tracking-wide">Good food takes a little time.</p>
            <p className="text-gray-400 text-[13px] mt-0.5">Thank you for your patience! ❤️</p>
          </div>
        </div>

      </div>
      </div>
    </MobileWrapper>
  );
}
