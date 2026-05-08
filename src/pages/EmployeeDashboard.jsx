import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import useAuthStore from '../store/authStore';
import useTaskStore from '../store/taskStore';
import Sidebar from '../components/Sidebar';
import TaskCard from '../components/TaskCard';
import Modal from '../components/Modal';
import { FiCheckSquare, FiClock, FiAlertTriangle, FiTrendingUp } from 'react-icons/fi';

export default function EmployeeDashboard() {
  const { profile } = useAuthStore();
  const { tasks, fetchTasks, updateTask, subscribeToRealtime, unsubscribeFromRealtime } = useTaskStore();
  const [commentModal, setCommentModal] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    fetchTasks();
    subscribeToRealtime();
    return () => unsubscribeFromRealtime();
  }, []);

  const myTasks = tasks.filter(t => t.assigned_to === profile?.id);
  const completed = myTasks.filter(t => t.status === 'completed').length;
  const inProgress = myTasks.filter(t => t.status === 'in_progress').length;
  const overdue = myTasks.filter(t => t.due_date && t.status !== 'completed' && new Date(t.due_date) < new Date()).length;
  const rate = myTasks.length ? Math.round((completed / myTasks.length) * 100) : 0;

  const handleStatusChange = async (id, newStatus) => {
    await updateTask(id, { status: newStatus }, profile.id);
  };

  const openComments = async (task) => {
    setCommentModal(task);
    const { data } = await supabase
      .from('comments')
      .select('*, profile:user_id(full_name)')
      .eq('task_id', task.id)
      .order('created_at', { ascending: true });
    setComments(data || []);
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    await supabase.from('comments').insert({
      task_id: commentModal.id,
      user_id: profile.id,
      message: newComment,
    });
    setNewComment('');
    openComments(commentModal);
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content animate-fade">
        <div className="page-header">
          <h1>Welcome, {profile?.full_name?.split(' ')[0]} 👋</h1>
          <p>Here are your assigned tasks</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}><FiCheckSquare /></div>
            <div className="stat-value">{myTasks.length}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}><FiClock /></div>
            <div className="stat-value">{inProgress}</div>
            <div className="stat-label">In Progress</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}><FiTrendingUp /></div>
            <div className="stat-value">{rate}%</div>
            <div className="stat-label">Completion Rate</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(244,63,94,0.15)', color: '#fb7185' }}><FiAlertTriangle /></div>
            <div className="stat-value">{overdue}</div>
            <div className="stat-label">Overdue</div>
          </div>
        </div>

        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 16 }}>My Tasks</h2>

        {myTasks.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🎉</div><h3>No tasks assigned</h3><p>You're all caught up!</p></div>
        ) : (
          myTasks.map(task => (
            <div key={task.id}>
              <TaskCard
                task={task}
                showAssignee={false}
                showOwner={true}
                onStatusChange={handleStatusChange}
                onEdit={() => openComments(task)}
              />
            </div>
          ))
        )}

        {/* Comments Modal */}
        <Modal isOpen={!!commentModal} onClose={() => setCommentModal(null)} title={`Comments: ${commentModal?.title || ''}`}>
          <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 16 }}>
            {comments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>No comments yet</p>
            ) : (
              comments.map(c => (
                <div key={c.id} className="comment-item">
                  <div className="comment-meta">
                    <span className="comment-author">{c.profile?.full_name || 'Unknown'}</span>
                    <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
                  </div>
                  <p className="comment-text">{c.message}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={addComment} style={{ display: 'flex', gap: 8 }}>
            <input className="form-input" placeholder="Add a comment..." value={newComment} onChange={e => setNewComment(e.target.value)} style={{ flex: 1 }} />
            <button className="btn btn-primary" type="submit">Send</button>
          </form>
        </Modal>
      </main>
    </div>
  );
}
