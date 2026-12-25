import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/literata";
import "./globals.css";

export const metadata = {
  title: "CBR Dashboard: Comprehensive Book Rating",
  description: "Search a book and see its quality, review engagement and author authority as one score out of 100.",
};

export const viewport = { themeColor: "#141627", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
