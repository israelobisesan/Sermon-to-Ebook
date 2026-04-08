import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, FileAudio, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const sermons = await prisma.sermon.findMany({
    where: { userId: (session.user as any).id },
    orderBy: { createdAt: 'desc' },
    include: {
      concepts: true,
      _count: { select: { concepts: true } },
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'uploading':
      case 'transcribing':
      case 'analyzing':
      case 'generating':
        return 'bg-blue-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'uploaded':
        return 'Ready to process';
      case 'transcribing':
        return 'Transcribing...';
      case 'transcribed':
        return 'Transcribed';
      case 'analyzing':
        return 'Analyzing...';
      case 'concepts_ready':
        return 'Concepts ready';
      case 'generating':
        return 'Generating eBooks...';
      case 'completed':
        return 'Completed';
      case 'error':
        return 'Error';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Sermons</h1>
            <p className="text-gray-600">Manage your sermon eBooks</p>
          </div>
          <Link href="/upload">
            <Button size="lg">
              <Plus className="mr-2 h-5 w-5" />
              Upload New Sermon
            </Button>
          </Link>
        </div>

        {sermons.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <FileAudio className="mx-auto h-16 w-16 text-gray-400 mb-4" />
              <h2 className="text-xl font-semibold mb-2">No sermons yet</h2>
              <p className="text-gray-600 mb-6">
                Upload your first sermon to get started
              </p>
              <Link href="/upload">
                <Button>Upload Sermon</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sermons.map((sermon) => (
              <Card key={sermon.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {sermon.title || 'Untitled Sermon'}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-2">
                        <Clock className="h-4 w-4" />
                        {formatDistanceToNow(new Date(sermon.createdAt), { addSuffix: true })}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(sermon.status)}>
                      {getStatusText(sermon.status)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {sermon.status === 'uploaded' && (
                      <Link href={`/processing/${sermon.id}`}>
                        <Button className="w-full">Start Processing</Button>
                      </Link>
                    )}
                    
                    {sermon.status === 'concepts_ready' && (
                      <Link href={`/concepts/${sermon.id}`}>
                        <Button className="w-full">Choose eBook Style</Button>
                      </Link>
                    )}
                    
                    {sermon.status === 'completed' && (
                      <Link href={`/download/${sermon.id}`}>
                        <Button className="w-full">Download eBooks</Button>
                      </Link>
                    )}

                    {['transcribing', 'analyzing', 'generating'].includes(sermon.status) && (
                      <Link href={`/processing/${sermon.id}`}>
                        <Button variant="outline" className="w-full">View Status</Button>
                      </Link>
                    )}
                  </div>

                  {sermon._count.concepts > 0 && (
                    <p className="text-sm text-gray-500 mt-3">
                      {sermon._count.concepts} concept{sermon._count.concepts !== 1 ? 's' : ''} generated
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}