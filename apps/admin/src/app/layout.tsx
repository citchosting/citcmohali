// apps/admin/src/app/layout.tsx
export const metadata = {
  title: 'CITC Admin',
  description: 'CITC Sapphire Admin Panel',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

