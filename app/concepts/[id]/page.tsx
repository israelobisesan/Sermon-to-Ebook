'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { ConceptCard } from '@/components/concept-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

interface Concept {
  id: string;
  title: string;
  description: string;
  targetAudience: string;
  conceptNumber: number;
}

export default function ConceptsPage() {
  const router = useRouter();
  const params = useParams();
  const sermonId = params.id as string;

  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [selectedConcepts, setSelectedConcepts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchConcepts();
  }, []);

  const fetchConcepts = async () => {
    try {
      const response = await fetch(`/api/concepts?sermonId=${sermonId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch concepts');
      }

      const data = await response.json();
      setConcepts(data.concepts);
    } catch (err: any) {
      setError(err.message || 'Failed to load concepts');
    } finally {
      setLoading(false);
    }
  };

  const toggleConcept = (conceptId: string) => {
    setSelectedConcepts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(conceptId)) {
        newSet.delete(conceptId);
      } else {
        newSet.add(conceptId);
      }
      return newSet;
    });
  };

  const handleGenerate = async () => {
    if (selectedConcepts.size === 0) {
      setError('Please select at least one concept');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptIds: Array.from(selectedConcepts),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Generation failed');
      }

      const data = await response.json();
      
      // Redirect to download page
      router.push(`/download/${sermonId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to generate eBooks');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Choose Your eBook Style</h1>
            <p className="text-gray-600">
              Select one or more concepts to generate. Each offers a unique perspective.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="mb-8 grid gap-6 md:grid-cols-3">
            {concepts.map((concept) => (
              <ConceptCard
                key={concept.id}
                concept={concept}
                selected={selectedConcepts.has(concept.id)}
                onToggle={toggleConcept}
              />
            ))}
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {selectedConcepts.size} concept{selectedConcepts.size !== 1 ? 's' : ''} selected
                  </p>
                  <p className="text-sm text-gray-600">
                    Click cards to select/deselect
                  </p>
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={selectedConcepts.size === 0 || generating}
                  size="lg"
                >
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating eBooks...
                    </>
                  ) : (
                    `Generate ${selectedConcepts.size} eBook${selectedConcepts.size !== 1 ? 's' : ''}`
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="mt-6 rounded-lg bg-blue-50 p-4">
            <p className="text-sm text-blue-800">
              💡 <strong>Tip:</strong> You can select multiple concepts to generate different eBook styles from the same sermon!
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}