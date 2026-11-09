// apps/web/src/app/layout.tsx
// Root layout — in later phases, this will inject theme CSS, fonts, etc.

export const metadata = {
  title: 'CITC – The Hub of IT',
  description: 'Professional IT services company',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

