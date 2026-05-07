import React, { useState, useEffect, useCallback } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, Trash2, CheckCircle2, Calendar, AlertCircle, 
  Search, Edit2, X, LayoutDashboard,
  Clock, CheckCircle, ListTodo, ShieldCheck, User as UserIcon,
  ChevronRight, CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { twMerge } from 'tailwind-merge';
import TaskChart from '../components/TaskChart';

const Dashboard = () => {

  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState({
    task_name: '',
    priority: 'Medium',
    due_date: ''
  });

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get('/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const formatDate = (dateString) => {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.task_name.trim()) return showNotification('Task name is required', 'error');

    try {
      if (editingId) {
        const res = await API.put(`/tasks/${editingId}`, formData);
        setTasks(tasks.map(t => t.id === editingId ? res.data : t));
        showNotification('Task successfully updated');
      } else {
        const res = await API.post('/tasks', formData);
        setTasks([res.data, ...tasks]);
        showNotification('Task successfully added');
      }
      resetForm();
    } catch (err) {
      showNotification(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const toggleTask = async (task) => {
    try {
      const res = await API.put(`/tasks/${task.id}`, { 
        completed: !task.completed
      });
      setTasks(tasks.map(t => t.id === task.id ? res.data : t));
      showNotification(task.completed ? 'Task marked as pending' : 'Task marked as completed');
    } catch (err) {
      showNotification('Toggle failed', 'error');
    }
  };

  const deleteTask = async (task) => {
    if (user.role !== 'admin' && user.role !== 'superadmin' && !task.completed) {
      return showNotification('Only completed tasks can be deleted', 'error');
    }

    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
      await API.delete(`/tasks/${task.id}`);
      setTasks(tasks.filter(t => t.id !== task.id));
      showNotification('Task deleted successfully');
    } catch (err) {
      showNotification('Delete failed', 'error');
    }
  };

  const resetForm = () => {
    setFormData({ task_name: '', priority: 'Medium', due_date: '' });
    setShowForm(false);
    setEditingId(null);
  };

  const filteredTasks = tasks.filter(t => {
    const nameMatch = t.task_name ? t.task_name.toLowerCase().includes(search.toLowerCase()) : false;
    const matchesStatus = statusFilter === 'All' || 
                         (statusFilter === 'Completed' ? t.completed : !t.completed);
    return nameMatch && matchesStatus;
  });

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.completed).length,
    pending: tasks.filter(t => !t.completed).length
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-10">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-extrabold font-['Outfit'] text-white tracking-tight">
              My Workspace
            </h1>
          </div>
          <p className="text-slate-400 text-lg">
            Welcome back, <span className="text-white font-semibold">{user?.username || 'Guest'}</span>. Here's your agenda.
          </p>
        </div>
        <div className="flex w-full md:w-auto gap-4">
          <button 
            onClick={() => setShowForm(!showForm)}
            className="flex-1 md:flex-none bg-primary-600 hover:bg-primary-500 text-white px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-primary-600/20 hover:scale-105 active:scale-95"
          >
            {showForm ? <X size={20} /> : <Plus size={20} />}
            <span>{showForm ? 'Close' : 'Add Task'}</span>
          </button>
        </div>
      </header>

      {/* Stats Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {[
          { label: 'Total Projects', value: stats.total, icon: ListTodo, color: 'text-primary-400', bg: 'bg-primary-500/10' },
          { label: 'In Progress', value: stats.pending, icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10' },
        ].map((stat, i) => (
          <motion.div 
            key={i} 
            whileHover={{ y: -5 }}
            className="glass group relative overflow-hidden p-8 rounded-3xl"
          >
            <div className={twMerge("absolute top-0 right-0 w-32 h-32 -mr-16 -mt-16 rounded-full opacity-10 transition-transform group-hover:scale-150", stat.bg)}></div>
            <div className="flex items-center gap-6 relative z-10">
              <div className={twMerge("p-4 rounded-2xl shadow-inner", stat.bg, stat.color)}>
                <stat.icon size={30} />
              </div>
              <div>
                <p className="text-slate-500 text-sm font-bold uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-4xl font-black text-white mt-1">{stat.value}</h3>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Operations Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          {/* Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div 
                initial={{ height: 0, opacity: 0, scale: 0.95 }}
                animate={{ height: 'auto', opacity: 1, scale: 1 }}
                exit={{ height: 0, opacity: 0, scale: 0.95 }}
                className="glass p-8 rounded-3xl overflow-hidden border-2 border-primary-500/30 shadow-2xl shadow-primary-500/10"
              >
                <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                  <div className="w-2 h-8 bg-primary-500 rounded-full"></div>
                  {editingId ? 'Edit Task' : 'Add New Task'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-black uppercase ml-1">Task Title <span className="text-red-500">*</span></label>
                    <input 
                      type="text" placeholder="e.g. Design System Update" className="glass-input w-full text-base font-medium"
                      value={formData.task_name} onChange={e => setFormData({...formData, task_name: e.target.value})} required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs text-slate-500 font-black uppercase ml-1">Priority Level <span className="text-red-500">*</span></label>
                      <div className="grid grid-cols-3 gap-2">
                        {['Low', 'Medium', 'High'].map(p => (
                          <button
                            key={p} type="button"
                            onClick={() => setFormData({...formData, priority: p})}
                            className={twMerge(
                              "py-2.5 rounded-xl text-xs font-bold border transition-all",
                              formData.priority === p 
                                ? p === 'High' ? "bg-red-500/20 border-red-500 text-red-500 shadow-lg shadow-red-500/10" :
                                  p === 'Medium' ? "bg-yellow-500/20 border-yellow-500 text-yellow-500 shadow-lg shadow-yellow-500/10" :
                                  "bg-green-500/20 border-green-500 text-green-500 shadow-lg shadow-green-500/10"
                                : "bg-white/5 border-white/5 text-slate-500 hover:bg-white/10"
                            )}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs text-slate-500 font-black uppercase ml-1">Timeline</label>
                      <div className="relative">
                        <CalendarDays className="absolute left-4 top-3.5 text-slate-500" size={18} />
                        <input 
                          type="date" className="glass-input w-full pl-12 text-sm"
                          value={formData.due_date} onChange={e => setFormData({...formData, due_date: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 pt-2">
                    <button type="button" onClick={resetForm} className="flex-1 bg-white/5 hover:bg-white/10 text-slate-400 font-bold py-4 rounded-2xl transition-all">
                      Cancel
                    </button>
                    <button type="submit" className="flex-[2] bg-primary-600 hover:bg-primary-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-primary-500/20">
                      {editingId ? 'Save Changes' : 'Add to List'}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search & Filters */}
          <div className="glass p-8 rounded-3xl space-y-8 shadow-xl">
            <div className="space-y-4">
              <h4 className="font-black text-xs uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Search size={16} /> Search Tasks
              </h4>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Type to filter..." 
                  className="glass-input w-full pr-10"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                <ChevronRight className="absolute right-4 top-2.5 text-slate-700" size={20} />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-black text-xs uppercase tracking-widest text-slate-500">Filter by Status</h4>
              <div className="grid grid-cols-3 gap-2">
                {['All', 'Pending', 'Completed'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={twMerge(
                      "px-3 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all border",
                      statusFilter === f 
                        ? "bg-white text-slate-950 border-white shadow-lg" 
                        : "bg-white/5 text-slate-500 border-white/5 hover:bg-white/10"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visualization Section */}
          <div className="glass p-8 rounded-3xl space-y-6 shadow-xl">
            <h4 className="font-black text-xs uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <LayoutDashboard size={16} /> Progress Overview
            </h4>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <TaskChart tasks={tasks} />
            </div>
          </div>
        </div>


        {/* Task Feed */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {loading ? (
            <div className="glass p-20 rounded-[3rem] flex flex-col items-center justify-center gap-6">
              <div className="w-12 h-12 border-[6px] border-primary-500/20 border-t-primary-500 rounded-full animate-spin"></div>
              <p className="font-black text-xs uppercase tracking-[0.2em] text-slate-600">Synchronizing Tasks...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }}
               className="glass p-20 rounded-[3rem] text-center border-dashed border-2 border-white/5"
            >
              <div className="bg-white/5 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-700">
                <LayoutDashboard size={48} />
              </div>
              <h3 className="text-2xl font-black text-white mb-2 tracking-tight">Board Empty</h3>
              <p className="text-slate-500 max-w-xs mx-auto">Tasks you add will appear here. Start your productivity journey today!</p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredTasks.map(task => (
                <motion.div 
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={twMerge(
                    "glass p-6 rounded-[2rem] group relative hover:border-white/20 transition-all duration-500",
                    task.completed && "opacity-50"
                  )}
                >
                  <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                    {/* Toggle Button */}
                    <button 
                      onClick={() => toggleTask(task)}
                      className={twMerge(
                        "flex-none w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-500",
                        task.completed 
                          ? "bg-green-500 text-white shadow-lg shadow-green-500/20" 
                          : "bg-white/5 text-slate-700 hover:bg-white/10 border border-white/5 hover:border-primary-500/50"
                      )}
                    >
                      {task.completed ? <CheckCircle2 size={24} /> : <div className="w-5 h-5 rounded-md border-2 border-slate-700"></div>}
                    </button>
                    
                    {/* Content */}
                    <div className="flex-1 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h4 className={twMerge(
                          "text-xl font-bold tracking-tight transition-all duration-500",
                          task.completed ? "line-through text-slate-600" : "text-white"
                        )}>
                          {task.task_name}
                        </h4>
                        
                        <div className="flex items-center gap-2">
                          <span className={twMerge(
                            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                            task.priority === 'High' ? "bg-red-500/10 text-red-500" :
                            task.priority === 'Medium' ? "bg-yellow-500/10 text-yellow-500" : "bg-green-500/10 text-green-500"
                          )}>
                             {task.priority} Priority
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-5 text-slate-500">
                        <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/5">
                           <Calendar size={14} className="text-primary-500" />
                           <span className="text-xs font-bold">{formatDate(task.due_date)}</span>
                        </div>
                        <span className={twMerge(
                          "text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border border-white/5",
                          task.completed ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                        )}>
                          {task.completed ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex sm:flex-col gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                      <button 
                        onClick={() => {
                          setEditingId(task.id);
                          setFormData({
                            task_name: task.task_name,
                            priority: task.priority || 'Medium',
                            due_date: task.due_date || ''
                          });
                          setShowForm(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="flex-1 p-3 bg-white/5 hover:bg-primary-500/10 hover:text-primary-500 text-slate-400 rounded-xl transition-all border border-white/5"
                      >
                        <Edit2 size={18} className="mx-auto" />
                      </button>
                      <button 
                        onClick={() => deleteTask(task)}
                        className={twMerge(
                          "flex-1 p-3 rounded-xl transition-all border border-white/5",
                          user?.role === 'admin' || user?.role === 'superadmin' || task.completed 
                            ? "bg-white/5 hover:bg-red-500/10 hover:text-red-500 text-slate-400" 
                            : "bg-transparent text-slate-900 cursor-not-allowed border-transparent"
                        )}
                      >
                        <Trash2 size={18} className="mx-auto" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Modern Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={twMerge(
              "fixed bottom-10 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-4 font-bold z-50 border border-white/10",
              notification.type === 'error' ? "bg-red-600 text-white" : "bg-emerald-600 text-white"
            )}
          >
            <div className="bg-white/20 p-2 rounded-xl">
              {notification.type === 'error' ? <AlertCircle size={22} /> : <CheckCircle2 size={22} />}
            </div>
            <span className="tracking-tight text-lg">{notification.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
