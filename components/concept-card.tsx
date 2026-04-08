'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConceptCardProps {
  concept: {
    id: string;
    title: string;
    description: string;
    targetAudience: string;
    conceptNumber: number;
  };
  selected: boolean;
  onToggle: (id: string) => void;
}

export function ConceptCard({ concept, selected, onToggle }: ConceptCardProps) {
  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:shadow-md',
        selected && 'border-primary ring-2 ring-primary ring-offset-2'
      )}
      onClick={() => onToggle(concept.id)}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="outline">Concept {concept.conceptNumber}</Badge>
              {selected ? (
                <CheckCircle2 className="h-5 w-5 text-primary" />
              ) : (
                <Circle className="h-5 w-5 text-gray-300" />
              )}
            </div>
            <CardTitle className="text-lg">{concept.title}</CardTitle>
          </div>
        </div>
        <CardDescription className="mt-2">{concept.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md bg-gray-50 p-3">
          <p className="text-sm font-medium text-gray-700">Best for:</p>
          <p className="text-sm text-gray-600">{concept.targetAudience}</p>
        </div>
      </CardContent>
    </Card>
  );
}