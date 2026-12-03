import { Inter } from 'next/font/google';
import './globals.css';
import Sidebar from '../components/Sidebar';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'PaperPilot | AI Past Paper Study Platform',
  description:
    '7th Semester FYP Web Portal featuring Recorded Lectures, AI Study Assistant, AI Quiz Generator, Past Paper Analysis, and Weakness Detection.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-50 text-slate-900 antialiased`}>
        <Sidebar />
        <main className="lg:pl-68 pt-16 lg:pt-0 min-h-screen relative overflow-x-hidden">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </body>
    </html>
  );
}