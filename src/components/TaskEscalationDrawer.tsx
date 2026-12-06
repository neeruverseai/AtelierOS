import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Client,
  Order,
  ProductMaster,
  Role,
  TaskItem,
} from '../types/domain';
import {
  canViewTask,
  getActiveUserId,
  isBusinessDataMasked,
} from '../utils/rbac';
import { ProductIdentityStrip } from './ProductIdentityStrip';
import { SafetyRequest } from './TimedSafetyModal';

interface TaskEscalationDrawerProps {
  open: boolean;
  onClose: () => void;
  activeRole: Role;
  tasks: TaskItem[];
  orders: Order[];
  products: ProductMaster[];
  clients: Client[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

function formatCountdown(dueIso: string, nowMs: number): {
  label: string;
  isOverdue: boolean;
} {
  const diffSec = Math.floor((new Date(dueIso).getTime() - nowMs) / 1000);
  const absSec = Math.abs(diffSec);
  const mins = Math.floor(absSec / 60);
  const secs = absSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  if (diffSec < 0) {
    return { label: `OVERDUE +${formatted}`, isOverdue: true };
  }
  return { label: `${formatted} left`, isOverdue: false };
}

export const TaskEscalationDrawer: React.FC<TaskEscalationDrawerProps> = ({
  open,
  onClose,
  activeRole,
  tasks,
  orders,
  products,
  clients,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onRequestSafety,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [newTitle, setNewTitle] = useState('');
  const [newDuration, setNewDuration] = useState(30);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const visibleTasks = tasks.filter((t) => canViewTask(activeRole, t, nowMs));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const due = new Date(Date.now() + newDuration * 60 * 1000).toISOString();
    onAddTask({
      id: `tsk-${Date.now()}`,
      title: newTitle.trim(),
      assignedUserId: getActiveUserId(activeRole),
      assignedRole: activeRole,
      assignedToName: activeRole,
      dueAt: due,
      escalationDurationMinutes: newDuration,
      completed: false,
      priority: 'Normal',
    });
    setNewTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#022021]/40 backdrop-blur-[1px]">
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[#15586f]/25 bg-[#f6f6f6] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#022021]/12 px-6 py-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#15586f] uppercase">
              Strict Role-Scoped SLA Checklist
            </p>
            <h2 className="font-display text-2xl text-[#022021]">
              Daily Task Checklist
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#022021]/60 hover:text-[#022021] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Strict Isolation Policy Banner */}
        <div className="flex items-center justify-between border-b border-[#022021]/10 bg-[#f6f6f6] px-6 py-2.5 text-[13px] text-[#022021]/75">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-[#15586f]" />
            <span>
              Scoped to <strong>{activeRole}</strong> ({getActiveUserId(activeRole)})
            </span>
          </span>
          <span className="font-semibold text-[#15586f]">
            {visibleTasks.length} visible
          </span>
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#022021]/10 px-6 py-3">
          {visibleTasks.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#022021]/55">
              No tasks assigned to your login or escalation scope.
            </p>
          ) : (
            visibleTasks.map((task) => {
              const { label, isOverdue } = formatCountdown(task.dueAt, nowMs);
              const escalated = !task.completed && isOverdue;
              const ord = orders.find(
                (o) => o.id === task.orderId || o.orderCode === task.orderCode
              );
              const prod = products.find((p) => p.id === ord?.productId);
              const cli = clients.find((c) => c.id === ord?.clientId);

              return (
                <div
                  key={task.id}
                  className={`py-4 space-y-2 ${task.completed ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="mt-0.5 text-[#15803d] cursor-pointer"
                      aria-label="Toggle task completion"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#15803d]" />
                      ) : (
                        <Circle className="h-4 w-4 text-[#15586f]" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {escalated && (
                            <span className="tag tag-accent inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold">
                              <AlertTriangle className="h-3 w-3" />
                              ESCALATED TO SUPERVISOR
                            </span>
                          )}
                          <span className="text-xs text-[#022021]/60">
                            {task.assignedToName} ({task.assignedRole})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onRequestSafety({
                              mode: 'delete',
                              title: 'Delete SLA Task?',
                              description: `Permanently delete task "${task.title}"?`,
                              confirmLabel: 'Delete Task',
                              onConfirm: () => onDeleteTask(task.id),
                            })
                          }
                          title="Delete task"
                          className="text-[#dc2626] hover:text-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p
                        className={`mt-1 text-xs font-medium text-[#022021] ${
                          task.completed ? 'line-through' : ''
                        }`}
                      >
                        {isBusinessDataMasked(activeRole)
                          ? `***MASKED TASK (${task.assignedRole})***`
                          : task.title}
                      </p>

                      {ord && prod && (
                        <div className="mt-2">
                          <ProductIdentityStrip
                            product={prod}
                            shadeTone={ord.shadeTone}
                            shadeHex={ord.shadeHex}
                            clientName={cli?.name}
                            activeRole={activeRole}
                          />
                        </div>
                      )}

                      <div className="mt-2 flex items-center justify-between text-[13px]">
                        <span className="text-[#022021]/55">
                          SLA: {task.escalationDurationMinutes}m
                        </span>
                        {!task.completed && (
                          <span
                            className={`inline-flex items-center gap-1 tabular-nums font-semibold ${
                              escalated ? 'text-[#27859a]' : 'text-[#15586f]'
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Quick Add Task */}
        <form
          onSubmit={handleAdd}
          className="border-t border-[#022021]/12 bg-[#f6f6f6] p-4 space-y-2 text-xs"
        >
          <p className="font-semibold text-[#15586f] uppercase tracking-wider text-xs">
            Add Personal SLA Task
          </p>
          <input
            type="text"
            placeholder="Task description..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full rounded-xl border border-[#75b1bd] bg-[#f6f6f6] px-3 py-2 text-xs text-[#022021] focus:border-[#27859a] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[#022021]/75">
              <span>SLA (mins):</span>
              <input
                type="number"
                min={5}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                className="w-16 tabular-nums rounded-xl border border-[#75b1bd] bg-[#f6f6f6] px-2 py-1 text-[#022021]"
              />
            </label>
            <button
              type="submit"
              className="btn-primary inline-flex items-center gap-1 px-3 py-1.5 font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};
