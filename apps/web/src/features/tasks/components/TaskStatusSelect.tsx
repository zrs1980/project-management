import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { TaskStatus } from '@repo/types';

interface TaskStatusSelectProps {
  value: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
}

const statusConfig: Record<TaskStatus, { label: string; color: string }> = {
  NotStarted: { label: 'Not Started', color: 'text-muted-foreground' },
  InProgress: { label: 'In Progress', color: 'text-blue-600' },
  Blocked: { label: 'Blocked', color: 'text-red-600' },
  InReview: { label: 'In Review', color: 'text-yellow-600' },
  Completed: { label: 'Completed', color: 'text-green-600' },
};

export function TaskStatusSelect({ value, onChange, disabled }: TaskStatusSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as TaskStatus)}
      disabled={disabled}
    >
      <SelectTrigger className="w-36 h-8 text-xs">
        <SelectValue>
          <span className={cn('font-medium', statusConfig[value].color)}>
            {statusConfig[value].label}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {(Object.entries(statusConfig) as [TaskStatus, { label: string; color: string }][]).map(
          ([key, config]) => (
            <SelectItem key={key} value={key}>
              <span className={cn('font-medium', config.color)}>{config.label}</span>
            </SelectItem>
          )
        )}
      </SelectContent>
    </Select>
  );
}
