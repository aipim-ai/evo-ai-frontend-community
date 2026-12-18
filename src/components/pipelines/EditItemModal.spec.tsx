import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import EditItemModal from './EditItemModal';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key === 'common:close' ? 'Fechar' : key }),
}));
vi.mock('@/hooks/useAccountUsers', () => ({
  useAccountUsers: () => ({ users: [] }),
}));
vi.mock('@/services/pipelines/pipelineServiceDefinitionsService', () => ({
  default: { getServiceDefinitions: async () => [] },
}));

vi.mock('./PipelineItemCustomAttributes', () => ({ default: () => null }));
vi.mock('./tasks/PipelineTasksList', () => ({ default: () => null }));

it('shows a single localized close button beside the schedule action', async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  const onSchedule = vi.fn();
  render(
    <EditItemModal
      open
      onOpenChange={onOpenChange}
      onSchedule={onSchedule}
      onSubmit={vi.fn()}
      loading={false}
      stages={[]}
      item={{
        id: '9bebb922-62c4-4d7a-95d8-441ed5c881ab',
        item_id: 'contact-1',
        type: 'contact',
        contact: { id: 'contact-1', name: 'Gabriel Silva' },
        pipeline_id: 'pipeline-1',
        stage_id: 'stage-1',
        is_lead: true,
        created_at: 0,
        updated_at: 0,
        tasks_info: { pending_count: 0, overdue_count: 0, due_soon_count: 0, completed_count: 0, total_count: 0 },
      }}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'editItem.scheduleAction' }));
  expect(onSchedule).toHaveBeenCalledOnce();
  expect(onOpenChange).not.toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
