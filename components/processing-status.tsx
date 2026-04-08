'use client';

import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProcessingStep {
  label: string;
  status: 'pending' | 'processing' | 'completed';
}

interface ProcessingStatusProps {
  steps: ProcessingStep[];
}

export function ProcessingStatus({ steps }: ProcessingStatusProps) {
  const completedCount = steps.filter(s => s.status === 'completed').length;
  const progress = (completedCount / steps.length) * 100;

  return (
    <div className="w-full space-y-6">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Processing Progress</span>
          <span className="text-sm text-gray-500">
            {completedCount} of {steps.length} completed
          </span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center gap-3">
            {step.status === 'completed' ? (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            ) : step.status === 'processing' ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
            )}
            <span
              className={cn(
                'text-sm font-medium',
                step.status === 'completed' && 'text-green-600',
                step.status === 'processing' && 'text-primary',
                step.status === 'pending' && 'text-gray-400'
              )}
            >
              {step.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}