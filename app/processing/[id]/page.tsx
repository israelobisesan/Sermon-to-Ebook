'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { ProcessingStatus } from '@/components/processing-status';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface ProcessingStep {
  label: string;
  status: 'pending' | 'processing' | 'completed';
}

export default function ProcessingPage() {
  const router = useRouter();
  const params = useParams();
  const sermonId = params.id as string;

  const [steps, setSteps] = useState<ProcessingStep[]>([
    { label: 'Uploading audio file', status: 'completed' },
    { label: 'Transcribing sermon', status: 'pending' },
    { label: 'Analyzing content', status: 'pending' },
    { label: 'Generating eBook concepts', status: 'pending' },
  ]);

  const [currentStatus, setCurrentStatus] = useState('uploaded');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  
  const startProcessing = async () => {
    if (processing) return;
    setProcessing(true);

    try {
      // Step 1: Transcribe
      setSteps((prev) =>
        prev.map((step, i) =>
          i === 1 ? { ...step, status: 'processing' } : step
        )
      );

      const transcribeRes = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sermonId }),
      });

      if (!transcribeRes.ok) {
        throw new Error('Transcription failed');
      }

      setSteps((prev) =>
        prev.map((step, i) =>
          i === 1 ? { ...step, status: 'completed' } : step
        )
      );

      // Step 2: Analyze & Generate Concepts
      setSteps((prev) =>
        prev.map((step, i) =>
          i === 2 ? { ...step, status: 'processing' } : step
        )
      );

      await new Promise((resolve) => setTimeout(resolve, 1000));

      setSteps((prev) =>
        prev.map((step, i) =>
          i === 2 ? { ...step, status: 'completed' } : step
        )
      );

      setSteps((prev) =>
        prev.map((step, i) =>
          i === 3 ? { ...step, status: 'processing' } : step
        )
      );

      const conceptsRes = await fetch('/api/concepts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sermonId }),
      });

      if (!conceptsRes.ok) {
        throw new Error('Concept generation failed');
      }

      setSteps((prev) =>
        prev.map((step, i) =>
          i === 3 ? { ...step, status: 'completed' } : step
        )
      );

      // All done - redirect to concepts page
      setTimeout(() => {
        router.push(`/concepts/${sermonId}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Processing failed');
      setSteps((prev) =>
        prev.map((step) =>
          step.status === 'processing' ? { ...step, status: 'pending' } : step
        )
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Processing Your Sermon</h1>
            <p className="text-gray-600">
              This may take 5-15 minutes depending on sermon length
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {processing && <Loader2 className="h-5 w-5 animate-spin" />}
                Processing Status
              </CardTitle>
              <CardDescription>
                AI is transcribing and analyzing your sermon
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <ProcessingStatus steps={steps} />

              {!error && (
                <Button
                  onClick={startProcessing}
                  className="w-full"
                  disabled={processing}
                >
                  {processing ? "Processing..." : "Start Processing"}
                </Button>
              )}

              {error && (
                <Button
                  onClick={startProcessing}
                  className="w-full"
                  disabled={processing}
                >
                  Retry Processing
                </Button>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 rounded-lg bg-blue-50 p-4">
            <p className="text-sm text-blue-800">
              💡 <strong>Tip:</strong> You can close this page and check your dashboard later
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}