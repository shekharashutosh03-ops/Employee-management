import { useNavigate, useLocation } from 'react-router-dom';
import { FiHome, FiUsers, FiCheckSquare, FiActivity, FiLogOut, FiSettings } from 'react-icons/fi';
import useAuthStore from '../store/authStore';

const navConfig = {
  admin: [
    { path: '/admin', icon: <FiHome />, label: 'Dashboard' },
    { path: '/admin/users', icon: <FiUsers />, label: 'All Users' },
    { path: '/admin/tasks', icon: <FiCheckSquare />, label: 'All Tasks' },
    { path: '/admin/activity', icon: <FiActivity />, label: 'Activity Log' },
  ],
  owner: [
    { path: '/owner', icon: <FiHome />, label: 'Dashboard' },
    { path: '/owner/employees', icon: <FiUsers />, label: 'Employees' },
    { path: '/owner/tasks', icon: <FiCheckSquare />, label: 'Tasks' },
  ],
  employee: [
    { path: '/employee', icon: <FiHome />, label: 'Dashboard' },
    { path: '/employee/tasks', icon: <FiCheckSquare />, label: 'My Tasks' },
  ],
};

export default function Sidebar() {
  const { profile, signOut } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  if (!profile) return null;
  const items = navConfig[profile.role] || [];
  const initials = profile.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">TM</div>
        <span>TaskMaster</span>
      </div>

      <nav className="sidebar-nav">
        {items.map(item => (
          <button
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-user">
        <div className="user-avatar">{initials}</div>
        <div className="user-info">
          <div className="user-name">{profile.full_name}</div>
          <div className="user-role">{profile.role}</div>
        </div>
        <button className="modal-close" onClick={() => { signOut(); navigate('/login'); }} title="Sign Out">
          <FiLogOut size={14} />
        </button>
      </div>
    </aside>
  );
}
