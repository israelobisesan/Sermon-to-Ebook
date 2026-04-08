// app/layout.tsx
// Root layout - wraps entire application

import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { SessionProvider } from '@/components/session-provider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Sermon to eBook - Transform Your Sermons into Study-Ready eBooks',
  description: 'Convert church sermons and audio messages into professional, downloadable eBooks with AI-powered transcription and content generation.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  )
}
