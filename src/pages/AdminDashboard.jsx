import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import useAuthStore from '../store/authStore';
import useTaskStore from '../store/taskStore';
import Sidebar from '../components/Sidebar';
import TaskCard from '../components/TaskCard';
import { FiUsers, FiCheckSquare, FiTrendingUp, FiShield, FiSearch, FiTrash2 } from 'react-icons/fi';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#94a3b8', '#3b82f6', '#10b981'];

export default function AdminDashboard() {
  const { profile } = useAuthStore();
  const { tasks, fetchTasks, subscribeToRealtime, unsubscribeFromRealtime } = useTaskStore();
  const [allProfiles, setAllProfiles] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchTasks();
    fetchProfiles();
    fetchActivity();
    subscribeToRealtime();
    return () => unsubscribeFromRealtime();
  }, []);

  const fetchProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setAllProfiles(data || []);
  };

  const fetchActivity = async () => {
    const { data } = await supabase
      .from('activity_log')
      .select('*, profile:user_id(full_name)')
      .order('created_at', { ascending: false })
      .limit(50);
    setActivityLog(data || []);
  };

  const deleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    await supabase.from('profiles').delete().eq('id', userId);
    fetchProfiles();
  };

  const owners = allProfiles.filter(p => p.role === 'owner');
  const employees = allProfiles.filter(p => p.role === 'employee');
  const completed = tasks.filter(t => t.status === 'completed').length;
  const rate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  const statusData = [
    { name: 'Not Started', value: tasks.filter(t => t.status === 'not_started').length },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'in_progress').length },
    { name: 'Completed', value: completed },
  ];

  const ownerData = owners.map(o => {
    const oTasks = tasks.filter(t => t.owner_id === o.id);
    return { name: o.full_name?.split(' ')[0] || 'N/A', total: oTasks.length, completed: oTasks.filter(t => t.status === 'completed').length };
  });

  const filteredTasks = tasks.filter(t => {
    if (filterStatus && t.status !== filterStatus) return false;
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredUsers = allProfiles.filter(p => {
    if (searchQuery && !p.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) && !p.email?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content animate-fade">
        <div className="page-header">
          <h1>Admin Dashboard</h1>
          <p>System-wide overview and management</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}><FiShield /></div>
            <div className="stat-value">{owners.length}</div>
            <div className="stat-label">Owners</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}><FiUsers /></div>
            <div className="stat-value">{employees.length}</div>
            <div className="stat-label">Employees</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(6,182,212,0.15)', color: '#22d3ee' }}><FiCheckSquare /></div>
            <div className="stat-value">{tasks.length}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}><FiTrendingUp /></div>
            <div className="stat-value">{rate}%</div>
            <div className="stat-label">Completion Rate</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 24, padding: 4, background: 'var(--bg-glass)', borderRadius: 'var(--radius)', width: 'fit-content' }}>
          {['overview', 'users', 'tasks', 'activity'].map(tab => (
            <button key={tab} className={`auth-tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab); setSearchQuery(''); }}
              style={{ minWidth: 90 }}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview */}
        {activeTab === 'overview' && (
          <div className="grid-2">
            <div className="glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Task Distribution</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}>
                    {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Owner Performance</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={ownerData}>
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
        )}

        {/* Users */}
        {activeTab === 'users' && (
          <>
            <div className="filters-bar">
              <div style={{ position: 'relative', flex: 1 }}>
                <FiSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input className="form-input" placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ paddingLeft: 36, width: '100%' }} />
              </div>
            </div>
            <div className="glass-card" style={{ overflow: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Joined</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                      <td><span className={`badge ${u.role === 'admin' ? 'badge-purple' : u.role === 'owner' ? 'badge-blue' : 'badge-green'}`}>{u.role}</span></td>
                      <td style={{ color: 'var(--text-muted)' }}>{u.department || '—'}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                      <td>
                        {u.id !== profile.id && (
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-rose)' }} onClick={() => deleteUser(u.id)}><FiTrash2 size={14} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Tasks */}
        {activeTab === 'tasks' && (
          <>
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
            </div>
            {filteredTasks.length === 0 ? (
              <div className="empty-state"><div className="empty-icon">📋</div><h3>No tasks found</h3></div>
            ) : (
              filteredTasks.map(task => <TaskCard key={task.id} task={task} showAssignee showOwner />)
            )}
          </>
        )}

        {/* Activity */}
        {activeTab === 'activity' && (
          <div className="glass-card" style={{ padding: 24 }}>
            <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Recent Activity</h3>
            {activityLog.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>No activity recorded yet</p>
            ) : (
              activityLog.map(log => (
                <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-glass)' }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{log.profile?.full_name || 'Unknown'}</span>
                    <span style={{ color: 'var(--text-secondary)', marginLeft: 8, fontSize: '0.85rem' }}>{log.action}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(log.created_at).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
