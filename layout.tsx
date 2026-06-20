import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'محلل بروفايل LinkedIn الذكي',
  description: 'تحليل وتحسين بروفايل LinkedIn باستخدام الذكاء الاصطناعي — تحليل ثلاثي، SSI، SWOT، وخطة عمل 30 يوماً',
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='18' fill='%230A66C2'/><path d='M20 35h16v45H20zM28 15a9 9 0 110 18 9 9 0 010-18zM44 35h15v6h1c2-4 8-8 17-8 18 0 21 12 21 27v25H83V63c0-7-1-15-10-15s-12 8-12 15v17H44z' fill='white'/></svg>",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css" />
      </head>
      <body>{children}</body>
    </html>
  )
}
