'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { PlusCircle, Target } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { Enter } from '@/components/shared/motion';
import type { Goal } from '@/lib/definitions';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalDialog } from '@/components/goals/GoalDialog';
import { useData } from '@/context/DataContext';
import { PageSkeleton } from '@/components/shared/PageSkeleton';
import { sortGoalsByTargetDate } from '@/lib/goals';

export default function GoalsPage() {
  const { goals, isLoading } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | undefined>(undefined);

  const handleAddGoal = () => {
    setSelectedGoal(undefined);
    setDialogOpen(true);
  };

  const handleEditGoal = (goal: Goal) => {
    setSelectedGoal(goal);
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedGoal(undefined);
  };

  if (isLoading) {
    return <PageSkeleton title="Minhas Metas" />;
  }

  const sortedGoals = sortGoalsByTargetDate(goals || []);

  return (
    <div className="animate-fluxo-enter flex flex-col gap-8">
      <PageHeader title="Minhas Metas">
        <Button onClick={handleAddGoal}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Adicionar Meta
        </Button>
      </PageHeader>
      
      {sortedGoals && sortedGoals.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {sortedGoals.map((goal, index) => (
            <Enter key={goal.id} delay={Math.min(index * 70, 350)} className="h-full">
              <GoalCard goal={goal} onEdit={handleEditGoal} />
            </Enter>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Target className="h-7 w-7" />}
          title="Nenhuma meta encontrada"
          description="Comece a planejar seu futuro financeiro adicionando uma nova meta."
          action={
            <Button onClick={handleAddGoal}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Criar Primeira Meta
            </Button>
          }
        />
      )}

      <GoalDialog
        isOpen={dialogOpen}
        onOpenChange={handleDialogClose}
        goal={selectedGoal}
      />
    </div>
  );
}
