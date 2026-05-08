import { FiCalendar, FiUser, FiFlag } from 'react-icons/fi';

const priorityLabels = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };
const statusLabels = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };

function isOverdue(dueDate, status) {
  if (!dueDate || status === 'completed') return false;
  return new Date(dueDate) < new Date();
}

export default function TaskCard({ task, onStatusChange, onEdit, onDelete, showAssignee = true, showOwner = false }) {
  const overdue = isOverdue(task.due_date, task.status);

  return (
    <div className={`glass-card animate-fade`} style={{ padding: '20px', marginBottom: '12px', borderLeft: overdue ? '3px solid var(--accent-rose)' : 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '4px' }}>{task.title}</h3>
          {task.description && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{task.description}</p>}
        </div>
        <span className={`status-pill status-${task.status}`}>{statusLabels[task.status]}</span>
      </div>

      <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        <span className={`priority-${task.priority}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <FiFlag size={13} /> {priorityLabels[task.priority]}
        </span>
        {task.due_date && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: overdue ? 'var(--accent-rose)' : undefined }}>
            <FiCalendar size={13} />
            {new Date(task.due_date).toLocaleDateString()}
            {overdue && <span className="badge badge-rose" style={{ marginLeft: 4 }}>Overdue</span>}
          </span>
        )}
        {showAssignee && task.assigned_profile && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <FiUser size={13} /> {task.assigned_profile.full_name}
          </span>
        )}
        {showOwner && task.owner_profile && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <FiUser size={13} /> Owner: {task.owner_profile.full_name}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
        {onStatusChange && task.status !== 'completed' && (
          <button className="btn btn-success btn-sm" onClick={() => onStatusChange(task.id, task.status === 'not_started' ? 'in_progress' : 'completed')}>
            {task.status === 'not_started' ? 'Start' : 'Complete'}
          </button>
        )}
        {onEdit && <button className="btn btn-ghost btn-sm" onClick={() => onEdit(task)}>Edit</button>}
        {onDelete && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-rose)' }} onClick={() => onDelete(task.id)}>Delete</button>}
      </div>
    </div>
  );
}
