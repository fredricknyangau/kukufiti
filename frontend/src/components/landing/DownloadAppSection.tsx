import { Download, ShieldCheck, Smartphone, AlertTriangle } from "lucide-react";

const STABLE_APK_URL =
  "https://github.com/fredricknyangau/kukufiti/releases/latest/download/kukufiti.apk";
const STABLE_CHECKSUM_URL =
  "https://github.com/fredricknyangau/kukufiti/releases/latest/download/kukufiti.apk.sha256";
const ISSUES_URL = "https://github.com/fredricknyangau/kukufiti/issues";

export default function DownloadAppSection() {
  return (
    <section
      id="download-app"
      className="py-24 relative overflow-hidden bg-primary text-primary-foreground border-t border-white/10"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.08),transparent)]" />
      <div className="container relative z-10 px-4 max-w-4xl mx-auto">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-medium tracking-wide uppercase mb-5">
            <Smartphone className="h-3.5 w-3.5" />
            Android Pilot Build &middot; Not on Google Play Store
          </span>

          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl mb-5 font-display">
            Manage your flock from your pocket.
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-primary-foreground/90 mb-8 leading-relaxed">
            KukuFiti is currently rolling out as an Android pilot build for broiler
            farmers. Download the signed APK directly from GitHub Releases — requires
            Android 7.0 (API 24) or higher.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-10">
            <a
              href={STABLE_APK_URL}
              className="flex items-center justify-center gap-3 bg-black text-white px-7 py-3.5 rounded-xl hover:bg-black/80 transition-all border border-white/15 shadow-xl w-full sm:w-auto font-semibold"
            >
              <Download className="h-5 w-5" />
              <span>Download Android APK (Pilot Build)</span>
            </a>

            <a
              href={STABLE_CHECKSUM_URL}
              className="flex items-center justify-center gap-2 bg-white/10 text-primary-foreground px-5 py-3.5 rounded-xl hover:bg-white/20 transition-all border border-white/20 w-full sm:w-auto text-sm font-medium"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>SHA-256 Checksum</span>
            </a>
          </div>
        </div>

        <div className="rounded-2xl bg-black/20 border border-white/15 p-6 sm:p-8 text-left space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-white/90">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>How to install this pilot APK on Android</span>
          </div>

          <ol className="list-decimal list-inside space-y-2 text-sm text-primary-foreground/90 leading-relaxed">
            <li>
              <strong>Chrome download warning:</strong> Chrome may warn that APK files can
              be harmful. Tap <em>Download anyway</em> to save <code>kukufiti.apk</code>.
            </li>
            <li>
              <strong>Allow installs from this source:</strong> When opening the downloaded
              file, Android will ask to allow installing unknown apps from your browser or
              Files app. Enable <em>Allow from this source</em>.
            </li>
            <li>
              <strong>Play Protect warning:</strong> Google Play Protect may show a warning
              because this pilot build is installed outside the Play Store. Tap{" "}
              <em>More details</em> &rarr; <em>Install anyway</em>.
            </li>
            <li>
              <strong>Optional checksum verification:</strong> Download the SHA-256 file
              alongside the APK and run{" "}
              <code className="bg-black/30 px-1.5 py-0.5 rounded">
                sha256sum -c kukufiti.apk.sha256
              </code>
              .
            </li>
          </ol>

          <p className="text-xs text-primary-foreground/75 pt-2 border-t border-white/10">
            Minimum requirement: Android 7.0 (API 24)+. Experiencing an issue? Report it on{" "}
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-white"
            >
              GitHub Issues
            </a>{" "}
            or email{" "}
            <a
              href="mailto:support@kukufiti.com"
              className="underline hover:text-white"
            >
              support@kukufiti.com
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

