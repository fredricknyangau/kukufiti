import React from "react";
import { cn } from "@/lib/utils";

interface PublicMeshBackgroundProps {
  children?: React.ReactNode;
  className?: string;
}

const PublicMeshBackground: React.FC<PublicMeshBackgroundProps> = ({
  children,
  className,
}) => {
  return (
    <div className={cn("relative min-h-screen w-full overflow-hidden bg-background", className)}>
      {/* --- BACKGROUND ADAPTIVE MESH --- */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {/* Soft Glowing Primary Sphere at Top Right */}
        <div 
          className="absolute -right-20 -top-20 h-[500px] w-[500px] animate-drift rounded-full bg-primary/10 blur-[100px] dark:bg-primary/20"
        />
        
        {/* Soft Glowing Orange/Amber Sphere at Center Left */}
        <div 
          className="absolute -left-40 top-[20%] h-[600px] w-[600px] animate-drift-reverse rounded-full bg-orange-500/5 blur-[120px] dark:bg-orange-500/10"
        />

        {/* Gradient Overlay for Depth */}
        <div 
          className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background"
        />
      </div>

      {/* Content */}
      {children && (
        <div className="relative z-10">
          {children}
        </div>
      )}
    </div>
  );
};

export default PublicMeshBackground;
