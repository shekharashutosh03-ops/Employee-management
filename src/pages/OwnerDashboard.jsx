import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import useAuthStore from '../store/authStore';
import useTaskStore from '../store/taskStore';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import TaskCard from '../components/TaskCard';
import { FiPlus, FiUsers, FiCheckSquare, FiClock, FiAlertTriangle, FiSearch } from 'react-icons/fi';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#94a3b8', '#3b82f6', '#10b981'];

export default function OwnerDashboard() {
  const { profile } = useAuthStore();
  const { tasks, fetchTasks, createTask, updateTask, deleteTask, subscribeToRealtime, unsubscribeFromRealtime } = useTaskStore();
  const [employees, setEmployees] = useState([]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', due_date: '', assigned_to: '' });
  const [empForm, setEmpForm] = useState({ full_name: '', email: '', password: '', department: '' });
  const [formError, setFormError] = useState('');
  const [activeView, setActiveView] = useState('dashboard');

  useEffect(() => {
    fetchTasks();
    fetchEmployees();
    subscribeToRealtime();
    return () => unsubscribeFromRealtime();
  }, []);

  const fetchEmployees = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('owner_id', profile.id);
    setEmployees(data || []);
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const { data, error } = await supabase.auth.signUp({ email: empForm.email, password: empForm.password });
      if (error) throw error;
      const { error: profileErr } = await supabase.from('profiles').insert({
        id: data.user.id, email: empForm.email, full_name: empForm.full_name,
        role: 'employee', owner_id: profile.id, department: empForm.department,
      });
      if (profileErr) throw profileErr;
      setShowEmpModal(false);
      setEmpForm({ full_name: '', email: '', password: '', department: '' });
      fetchEmployees();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (editingTask) {
        const { error } = await updateTask(editingTask.id, taskForm, profile.id);
        if (error) throw error;
      } else {
        const { error } = await createTask({ ...taskForm, owner_id: profile.id });
        if (error) throw error;
      }
      setShowTaskModal(false);
      setEditingTask(null);
      setTaskForm({ title: '', description: '', priority: 'medium', due_date: '', assigned_to: '' });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({ title: task.title, description: task.description || '', priority: task.priority, due_date: task.due_date || '', assigned_to: task.assigned_to || '' });
    setShowTaskModal(true);
  };

  const filtered = tasks.filter(t => {
    if (filterStatus && t.status !== filterStatus) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    if (filterEmployee && t.assigned_to !== filterEmployee) return false;
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalTasks = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const overdue = tasks.filter(t => t.due_date && t.status !== 'completed' && new Date(t.due_date) < new Date()).length;

  const statusData = [
    { name: 'Not Started', value: tasks.filter(t => t.status === 'not_started').length },
    { name: 'In Progress', value: inProgress },
    { name: 'Completed', value: completed },
  ];

  const empProgress = employees.map(emp => {
    const empTasks = tasks.filter(t => t.assigned_to === emp.id);
    return {
      name: emp.full_name?.split(' ')[0] || 'N/A',
      total: empTasks.length,
      completed: empTasks.filter(t => t.status === 'completed').length,
    };
  });

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content animate-fade">
        <div className="page-header">
          <h1>Owner Dashboard</h1>
          <p>Manage your team and track task progress</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}><FiUsers /></div>
            <div className="stat-value">{employees.length}</div>
            <div className="stat-label">Employees</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}><FiCheckSquare /></div>
            <div className="stat-value">{totalTasks}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}><FiClock /></div>
            <div className="stat-value">{completed}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(244,63,94,0.15)', color: '#fb7185' }}><FiAlertTriangle /></div>
            <div className="stat-value">{overdue}</div>
            <div className="stat-label">Overdue</div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid-2" style={{ marginBottom: 28 }}>
          <div className="glass-card" style={{ padding: 24 }}>
            <h3 style={{ marginBottom: 16, fontSize: '1rem', fontWeight: 700 }}>Task Status</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card" style={{ padding: 24 }}>
            <h3 style={{ marginBottom: 16, fontSize: '1rem', fontWeight: 700 }}>Employee Progress</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={empProgress}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9' }} />
                <Legend />
                <Bar dataKey="total" fill="#3b82f6" radius={[4,4,0,0]} name="Total" />
                <Bar dataKey="completed" fill="#10b981" radius={[4,4,0,0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <button className="btn btn-primary" onClick={() => { setEditingTask(null); setTaskForm({ title: '', description: '', priority: 'medium', due_date: '', assigned_to: '' }); setShowTaskModal(true); }}>
            <FiPlus /> New Task
          </button>
          <button className="btn btn-success" onClick={() => setShowEmpModal(true)}>
            <FiPlus /> Add Employee
          </button>
        </div>

        {/* Filters */}
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: 1 }}>
            <FiSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" placeholder="Search tasks..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ paddingLeft: 36, width: '100%' }} />
          </div>
          <select className="form-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <select className="form-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All Priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select className="form-select" value={filterEmployee} onChange={e => setFilterEmployee(e.target.value)}>
            <option value="">All Employees</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
        </div>

        {/* Task List */}
        {filtered.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📋</div><h3>No tasks found</h3><p>Create your first task to get started</p></div>
        ) : (
          filtered.map(task => (
            <TaskCard key={task.id} task={task} onEdit={openEditTask} onDelete={(id) => deleteTask(id, profile.id)} onStatusChange={(id, status) => updateTask(id, { status }, profile.id)} />
          ))
        )}

        {/* Task Modal */}
        <Modal isOpen={showTaskModal} onClose={() => { setShowTaskModal(false); setEditingTask(null); setFormError(''); }} title={editingTask ? 'Edit Task' : 'Create Task'}>
          {formError && <div className="auth-error">{formError}</div>}
          <form onSubmit={handleTaskSubmit}>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={taskForm.due_date} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select className="form-select" value={taskForm.assigned_to} onChange={e => setTaskForm({ ...taskForm, assigned_to: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}>{editingTask ? 'Update Task' : 'Create Task'}</button>
          </form>
        </Modal>

        {/* Employee Modal */}
        <Modal isOpen={showEmpModal} onClose={() => { setShowEmpModal(false); setFormError(''); }} title="Add Employee">
          {formError && <div className="auth-error">{formError}</div>}
          <form onSubmit={handleCreateEmployee}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={empForm.full_name} onChange={e => setEmpForm({ ...empForm, full_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={empForm.password} onChange={e => setEmpForm({ ...empForm, password: e.target.value })} required minLength={6} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input className="form-input" value={empForm.department} onChange={e => setEmpForm({ ...empForm, department: e.target.value })} />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}>Create Employee</button>
          </form>
        </Modal>
      </main>
    </div>
  );
}
