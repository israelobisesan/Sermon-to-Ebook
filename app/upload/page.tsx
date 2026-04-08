'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { UploadZone } from '@/components/upload-zone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2 } from 'lucide-react';

export default function UploadPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError('');
    setProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      setProgress(30);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      setProgress(70);

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Upload failed');
      }

      const data = await response.json();
      setProgress(100);

      // Redirect to processing page
      setTimeout(() => {
        router.push(`/processing/${data.sermonId}`);
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Upload failed. Please try again.');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Upload Sermon</h1>
            <p className="text-gray-600">
              Upload your sermon audio file to create professional eBooks
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Select Audio File</CardTitle>
              <CardDescription>
                Supports MP3, WAV, M4A, AAC files up to 500MB
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <UploadZone onFileSelected={setSelectedFile} />

              {error && (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {uploading && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm text-gray-600">Uploading...</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              <Button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full"
                size="lg"
              >
                {uploading ? 'Uploading...' : 'Upload & Process'}
              </Button>
            </CardContent>
          </Card>

          <div className="mt-8 space-y-4">
            <h3 className="font-semibold">What happens next?</h3>
            <ol className="space-y-2 text-sm text-gray-600">
              <li className="flex gap-2">
                <span className="font-semibold text-primary">1.</span>
                Your audio will be transcribed automatically
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-primary">2.</span>
                AI will analyze and generate 3 different eBook concepts
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-primary">3.</span>
                You'll choose which style(s) you want
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-primary">4.</span>
                Download your professional eBooks in .docx format
              </li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}