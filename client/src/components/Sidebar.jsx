import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  LogOut, 
  ShieldCheck, 
  User as UserIcon,
  CheckSquare,
  ChevronLeft,
  Settings
} from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    ...(user?.role === 'admin' || user?.role === 'superadmin' ? [{ name: 'Users', path: '/users', icon: Users }] : []),
  ];

  return (
    <aside className="w-20 lg:w-64 h-screen glass border-r border-white/10 flex flex-col transition-all duration-300">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/30">
          <CheckSquare className="text-white" size={24} />
        </div>
        <span className="hidden lg:block font-black text-xl tracking-tight text-white font-['Outfit']">
          TaskFlow
        </span>
      </div>

      <nav className="flex-1 px-4 py-8 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => twMerge(
              "flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all group",
              isActive 
                ? "bg-primary-600/20 text-primary-400 border border-primary-600/20 shadow-xl shadow-primary-600/5" 
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <item.icon size={22} className="flex-none transition-transform group-hover:scale-110" />
            <span className="hidden lg:block font-bold">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 mt-auto space-y-4">
        <div className="hidden lg:block p-4 rounded-2xl bg-white/5 border border-white/5">
          <div className="flex items-center gap-3 mb-1">
            <div className={twMerge(
              "w-2 h-2 rounded-full",
              user?.role === 'superadmin' ? "bg-red-500" :
              user?.role === 'admin' ? "bg-amber-400" : "bg-primary-400"
            )}></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              {user?.role} Role
            </span>
          </div>
          <p className="text-sm font-bold text-white truncate">{user?.username}</p>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all group"
        >
          <LogOut size={22} className="flex-none group-hover:-translate-x-1" />
          <span className="hidden lg:block font-bold">Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
