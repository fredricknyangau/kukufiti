export default function DownloadAppSection() {
  return (
    <section id="download-app" className="py-24 relative overflow-hidden bg-primary text-primary-foreground border-t border-white/10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.08),transparent)]" />
      <div className="container relative text-center z-10 px-4">
        <h2 className="text-3xl font-bold tracking-tight sm:text-5xl mb-6 font-display">
          Manage your flock from your pocket.
        </h2>
        <p className="mx-auto max-w-2xl text-lg text-primary-foreground/90 mb-10 leading-relaxed">
          Join thousands of modern poultry farmers maximizing profit in real-time on our unified dashboard. Download the official KukuFiti mobile app today.
        </p>
        
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 max-w-xs mx-auto sm:max-w-none">
          {/* App Store Button */}
          <a 
            href="#download" 
            className="flex items-center gap-3 bg-black text-white px-6 py-3 rounded-xl hover:bg-black/80 transition-all border border-white/10 shadow-xl w-full sm:w-auto justify-center"
          >
             <div className="text-left flex flex-col items-start leading-none gap-1">
               <span className="text-[10px] text-white/50 tracking-wider">Download on the</span>
               <span className="text-lg font-bold font-display tracking-tight">App Store</span>
             </div>
          </a>
          
          {/* Google Play Button */}
          <a 
            href="#download" 
            className="flex items-center gap-3 bg-black text-white px-6 py-3 rounded-xl hover:bg-black/80 transition-all border border-white/10 shadow-xl w-full sm:w-auto justify-center"
          >
             <div className="text-left flex flex-col items-start leading-none gap-1">
               <span className="text-[10px] text-white/50 tracking-wider">GET IT ON</span>
               <span className="text-lg font-bold font-display tracking-tight">Google Play</span>
             </div>
          </a>
        </div>
      </div>
    </section>
  );
}
