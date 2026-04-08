import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/navbar';
import { BookOpen, Zap, Download, Shield } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <Navbar />
      
      <main className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-gray-900">
            Transform Your Sermons into
            <span className="text-primary"> Professional eBooks</span>
          </h1>
          <p className="mb-8 text-xl text-gray-600">
            Upload your sermon audio and let AI create study-ready eBooks with chapters,
            key points, discussion questions, and scripture references.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/auth/signup">
              <Button size="lg" className="text-lg">
                Get Started Free
              </Button>
            </Link>
            <Link href="/auth/signin">
              <Button size="lg" variant="outline" className="text-lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mx-auto mt-24 grid max-w-5xl gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-2 font-semibold">AI-Powered</h3>
            <p className="text-sm text-gray-600">
              Advanced AI transcribes and analyzes your sermons automatically
            </p>
          </div>

          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-2 font-semibold">Study-Ready</h3>
            <p className="text-sm text-gray-600">
              Complete with chapters, key points, and discussion questions
            </p>
          </div>

          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Download className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-2 font-semibold">Easy Export</h3>
            <p className="text-sm text-gray-600">
              Download in .docx format ready to share or publish
            </p>
          </div>

          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-2 font-semibold">100% Free</h3>
            <p className="text-sm text-gray-600">
              No hidden costs or subscription fees required
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="mx-auto mt-24 max-w-4xl">
          <h2 className="mb-12 text-center text-3xl font-bold">How It Works</h2>
          <div className="space-y-8">
            <div className="flex gap-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white font-bold">
                1
              </div>
              <div>
                <h3 className="mb-2 font-semibold">Upload Your Sermon</h3>
                <p className="text-gray-600">
                  Drag and drop your audio file (MP3, WAV, M4A, or AAC)
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white font-bold">
                2
              </div>
              <div>
                <h3 className="mb-2 font-semibold">AI Processes Your Content</h3>
                <p className="text-gray-600">
                  Our AI transcribes and analyzes your sermon, generating 3 unique eBook concepts
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white font-bold">
                3
              </div>
              <div>
                <h3 className="mb-2 font-semibold">Choose Your eBook Style</h3>
                <p className="text-gray-600">
                  Select from theological, practical, or devotional perspectives
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white font-bold">
                4
              </div>
              <div>
                <h3 className="mb-2 font-semibold">Download & Share</h3>
                <p className="text-gray-600">
                  Get your professional eBook in .docx format, ready to use
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t bg-gray-50 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600">
          <p>© 2026 Sermon to eBook. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}