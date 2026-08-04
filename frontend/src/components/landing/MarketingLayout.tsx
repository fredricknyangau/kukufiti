
import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";
import DownloadAppSection from "./DownloadAppSection";

import PublicMeshBackground from "../PublicMeshBackground";

interface MarketingLayoutProps {
    children: ReactNode;
}

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <PublicMeshBackground>
      <Header />

      <main className="relative z-10 pt-16">
        {children}
      </main>

      <DownloadAppSection />
      <Footer />
    </PublicMeshBackground>
  );
}

