'use client';

import { useState, useCallback, useEffect } from 'react';
import { analyzeIncident, updateStep } from '@/lib/api/analysis';
import { isMockMode } from '@/lib/api/client';
import { mockInvestigation } from '@/lib/mock';
import { getMockIncidents, persistMockIncidents } from '@/lib/mock/incidents';

import type { Investigation, InvestigationStep, Timeline_Entry } from '@/types';
import { ApiError } from '@/types';

interface UseInvestigationResult {
  investigation: Investigation | null;
  analyzing: boolean;
  error: ApiError | null;
  analyze: () => Promise<void>;
  updateStepStatus: (
    stepId: string,
    status: InvestigationStep['status'],
    notes?: string,
  ) => Promise<void>;
  setInvestigation: React.Dispatch<React.SetStateAction<Investigation | null>>;
}

export function useInvestigation(
  incidentId: string,
  initialInvestigation?: Investigation,
): UseInvestigationResult {
  const [investigation, setInvestigation] = useState<Investigation | null>(
    initialInvestigation ?? null,
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // Sync investigation whenever parent finishes loading incident details
  useEffect(() => {
    if (initialInvestigation) {
      setInvestigation(initialInvestigation);
    }
  }, [initialInvestigation]);

  const analyze = useCallback(async () => {
    setAnalyzing(true);
    setError(null);
    const mock = isMockMode();

    if (mock) {
      const result = { ...mockInvestigation, incidentId };
      try {
        const incident = getMockIncidents().find((item) => item.id === incidentId);
        if (incident) {
          incident.investigation = result;
          incident.hasInvestigation = true;
          persistMockIncidents();
          window.dispatchEvent(new Event('opsmind:incident_updated'));
        }
        setInvestigation(result);
      } catch (err) {
        setError(new ApiError(0, err instanceof Error ? err.message : 'Unable to save demo analysis.', `/incidents/${incidentId}/analyze`));
      } finally {
        setAnalyzing(false);
      }
      return;
    }

    try {
      const result = await analyzeIncident(incidentId);
      setInvestigation(result);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('opsmind:incident_updated'));
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError(0, 'Unable to analyze this incident.', `/incidents/${incidentId}/analyze`),
      );
    } finally {
      setAnalyzing(false);
    }
  }, [incidentId]);

  const updateStepStatus = useCallback(
    async (
      stepId: string,
      status: InvestigationStep['status'],
      notes?: string,
    ) => {
      if (!investigation) return;
      const mock = isMockMode();

      const previousSteps = investigation.steps;
      const previousTimeline = investigation.timeline;
      const targetStep = investigation.steps.find((s) => s.id === stepId);
      const actionName = targetStep?.action ?? 'Investigation step';
      const statusLabel =
        status === 'done' ? 'done' : status === 'skipped' ? 'skipped' : 'in progress';

      const newTimelineEntry: Timeline_Entry = {
        id: `tl-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: 'user',
        event: `${actionName} (${statusLabel})`,
        detail: notes || undefined,
      };

      const updatedInvestigation: Investigation = {
        ...investigation,
        steps: investigation.steps.map((step) =>
          step.id === stepId ? { ...step, status, notes: notes ?? step.notes } : step,
        ),
        timeline: [...investigation.timeline, newTimelineEntry],
      };
      setInvestigation(updatedInvestigation);

      if (mock) {
        try {
          const incident = getMockIncidents().find((item) => item.id === incidentId);
          if (incident) {
            incident.investigation = updatedInvestigation;
            incident.hasInvestigation = true;
            persistMockIncidents();
            window.dispatchEvent(new Event('opsmind:incident_updated'));
          }
        } catch (err) {
          setInvestigation({ ...investigation, steps: previousSteps, timeline: previousTimeline });
          setError(new ApiError(0, err instanceof Error ? err.message : 'Unable to save demo investigation step.', `/incidents/${incidentId}/steps`));
        }
        return;
      }

      try {
        await updateStep(incidentId, { stepId, status, notes });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('opsmind:incident_updated'));
        }
      } catch (err) {
        // Revert on failure
        setInvestigation((inv) =>
          inv ? { ...inv, steps: previousSteps, timeline: previousTimeline } : inv,
        );
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(0, 'Unable to save investigation step.', `/incidents/${incidentId}/steps`),
        );
      }
    },
    [incidentId, investigation],
  );

  return { investigation, analyzing, error, analyze, updateStepStatus, setInvestigation };
}
