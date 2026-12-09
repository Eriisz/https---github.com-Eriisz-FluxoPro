
'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MonthYearPickerProps {
  date: Date;
  onDateChange: (newDate: Date) => void;
}

export function MonthYearPicker({ date, onDateChange }: MonthYearPickerProps) {
  const handlePrevMonth = () => {
    onDateChange(subMonths(date, 1));
  };

  const handleNextMonth = () => {
    onDateChange(addMonths(date, 1));
  };

  return (
    <div className="flex items-center justify-center gap-2">
      <Button variant="outline" size="icon" onClick={handlePrevMonth} className="transition-transform active:scale-95" aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span key={format(date, 'yyyy-MM')} className="animate-fluxo-fade-in text-lg font-semibold text-center w-36">
        {format(date, 'MMMM yyyy', { locale: ptBR })}
      </span>
      <Button variant="outline" size="icon" onClick={handleNextMonth} className="transition-transform active:scale-95" aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
