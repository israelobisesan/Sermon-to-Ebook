import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, FileText, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default async function DownloadPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const sermon = await prisma.sermon.findFirst({
    where: {
      id: params.id,
      userId: (session.user as any).id,
    },
  });

  if (!sermon) {
    redirect('/dashboard');
  }

  // ✅ NEW: Fetch ebooks directly
  const ebooks = await prisma.ebook.findMany({
    where: {
      sermonId: params.id,
      userId: (session.user as any).id,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold">Your eBooks Are Ready! 🎉</h1>
            <p className="text-gray-600">
              Download your professional eBooks and transcription
            </p>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Generated eBooks</CardTitle>
              <CardDescription>
                Click to download your .docx files
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {/* ✅ HANDLE EMPTY STATE */}
              {ebooks.length === 0 && (
                <p className="text-sm text-gray-500 text-center">
                  No eBooks generated yet.
                </p>
              )}

              {ebooks.map((ebook) => (
                <a
                  key={ebook.id}
                  href={ebook.fileUrl}
                  download
                  className="flex items-center justify-between rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{ebook.fileName}</p>
                      <p className="text-sm text-gray-500">
                        {ebook.chapterCount || 0} chapters • .docx format
                      </p>
                    </div>
                  </div>
                  <Download className="h-5 w-5 text-gray-400" />
                </a>
              ))}

              {sermon.transcription && (
                <a
                  href={`/api/download/transcription?sermonId=${sermon.id}`}
                  download
                  className="flex items-center justify-between rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-gray-600" />
                    <div>
                      <p className="font-medium">Sermon Transcription</p>
                      <p className="text-sm text-gray-500">
                        Full text transcription • .docx format
                      </p>
                    </div>
                  </div>
                  <Download className="h-5 w-5 text-gray-400" />
                </a>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Link href="/dashboard">
              <Button variant="outline" className="w-full">
                Back to Dashboard
              </Button>
            </Link>

            <Link href="/upload">
              <Button className="w-full">Upload Another Sermon</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}