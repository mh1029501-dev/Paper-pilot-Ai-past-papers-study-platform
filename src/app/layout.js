import { Inter } from 'next/font/google';
import './globals.css';
import AppShell from '../components/appshell';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'PaperPilot AI | Class 9th–12th Past Paper Study Platform',
  description:
    'AI Past Paper Study Platform featuring Recorded Lectures, AI Study Assistant, AI Quiz Generator, Past Paper Analysis, and Weakness Detection.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-50 text-slate-900 antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}