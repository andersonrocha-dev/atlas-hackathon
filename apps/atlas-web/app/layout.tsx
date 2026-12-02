import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@xyflow/react/dist/style.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Atlas — Change Impact Analyzer',
  description: 'Read-only investigation workspace for proposed changes to a fictional system.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ink font-sans text-text antialiased">{children}</body>
    </html>
  );
}
