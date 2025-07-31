import "./globals.css";

export const metadata = {
  title: "GetApp Workflow Dashboard",
  description: "Modern workflow management dashboard for GetApp projects",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="dark bg-dark-background text-white font-sans antialiased">
        <div className="min-h-screen bg-gradient-to-br from-dark-background to-dark-surface">
          {children}
        </div>
      </body>
    </html>
  );
} 