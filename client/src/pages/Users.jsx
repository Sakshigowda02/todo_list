import React, { useState, useEffect, useCallback } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Users as UsersIcon, 
  Search, 
  ChevronRight, 
  User as UserIcon, 
  Calendar,
  LayoutDashboard,
  CheckCircle2,
  Clock,
  ListTodo,
  ShieldCheck,
  UserPlus,
  Trash2,
  Edit2,
  AlertCircle,
  X,
  CalendarDays,
  ShieldOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { twMerge } from 'tailwind-merge';

const Users = () => {
  const [users, setUsers] = useState([]);
  const { user: currentUser } = useAuth();
  const [selectedUser, setSelectedUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [promotingId, setPromotingId] = useState(null);
  const [promotingUser, setPromotingUser] = useState(null);
  const [promotionPassword, setPromotionPassword] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [verifyingAction, setVerifyingAction] = useState(null); // 'promote', 'demote', 'delete'
  const [editingTask, setEditingTask] = useState(null);
  const [notification, setNotification] = useState(null);
  const [formData, setFormData] = useState({
    task_name: '',
    priority: 'Medium',
    due_date: '',
    completed: false
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get('/auth/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePromote = (e, user) => {
    e.stopPropagation();
    setPromotingUser(user);
    setVerifyingAction('promote');
    setPromotionPassword('');
    setAdminUsername(currentUser?.username || '');
    setAdminPassword('');
  };

  const handlePromotionSubmit = async (e) => {
    e.preventDefault();
    
    setPromotingId(promotingUser.id);
    try {
      if (verifyingAction === 'promote') {
        if (!promotionPassword) return alert('New password is required');
        await API.put(`/auth/promote/${promotingUser.id}`, { 
          newPassword: promotionPassword,
          adminUsername,
          adminPassword
        });
        showNotification('User promoted and password updated!');
      } else if (verifyingAction === 'demote') {
        await API.put(`/auth/demote/${promotingUser.id}`, { 
          adminUsername,
          adminPassword
        });
        showNotification(`${promotingUser.username} has been demoted to User`);
      } else if (verifyingAction === 'delete') {
        await API.delete(`/auth/user/${promotingUser.id}`, { 
          data: { adminUsername, adminPassword }
        });
        showNotification(`${promotingUser.username} deleted successfully`);
        if (selectedUser?.id === promotingUser.id) setSelectedUser(null);
      }
      
      fetchUsers();
      setPromotingUser(null);
      setVerifyingAction(null);
    } catch (err) {
      showNotification(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setPromotingId(null);
    }
  };


  const handleDemote = (e, user) => {
    e.stopPropagation();
    setPromotingUser(user);
    setVerifyingAction('demote');
    setAdminUsername(currentUser?.username || '');
    setAdminPassword('');
  };
  
  const handleDeleteUser = (e, user) => {
    e.stopPropagation();
    setPromotingUser(user);
    setVerifyingAction('delete');
    setAdminUsername(currentUser?.username || '');
    setAdminPassword('');
  };

  const fetchUserTasks = async (user) => {
    setTasksLoading(true);
    setSelectedUser(user);
    try {
      const res = await API.get(`/tasks/user/${user.id}`);
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setTasksLoading(false);
    }
  };

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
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

  const handleDeleteTask = async (task) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await API.delete(`/tasks/${task.id}`);
      setTasks(tasks.filter(t => t.id !== task.id));
      showNotification('Task deleted successfully');
    } catch (err) {
      showNotification('Delete failed', 'error');
    }
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      task_name: task.task_name,
      priority: task.priority || 'Medium',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
      completed: task.completed
    });
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    try {
      const res = await API.put(`/tasks/${editingTask.id}`, formData);
      setTasks(tasks.map(t => t.id === editingTask.id ? res.data : t));
      showNotification('Task updated successfully');
      setEditingTask(null);
    } catch (err) {
      showNotification('Update failed', 'error');
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (dateString) => {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.completed).length,
    pending: tasks.filter(t => !t.completed).length
  };

  return (
    <div className="h-full flex flex-col">
      <header className="p-8 pb-4">
        <h1 className="text-3xl font-extrabold font-['Outfit'] text-white tracking-tight flex items-center gap-4">
          <UsersIcon className="text-primary-500" size={32} />
          Organization Directory
        </h1>
        <p className="text-slate-400 mt-2">Manage and monitor user productivity flows.</p>
      </header>

      <div className="flex-1 flex overflow-hidden p-8 pt-4 gap-8">
        {/* Left Panel: User List */}
        <div className="w-80 lg:w-96 flex flex-col gap-6">
          <div className="relative">
            <Search className="absolute left-4 top-3 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search users..." 
              className="glass-input w-full pl-12"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
            {loading ? (
              [1, 2, 3].map(i => <div key={i} className="h-24 glass animate-pulse rounded-2xl"></div>)
            ) : (
              filteredUsers.map(u => (
                <motion.div
                  key={u.id}
                  whileHover={{ x: 5 }}
                  onClick={() => fetchUserTasks(u)}
                  className={twMerge(
                    "glass p-5 rounded-2xl cursor-pointer transition-all border-2",
                    selectedUser?.id === u.id ? "border-primary-500/50 bg-primary-500/5" : "border-transparent hover:bg-white/5"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={twMerge(
                      "w-12 h-12 rounded-xl flex items-center justify-center",
                      u.role === 'superadmin' ? "bg-red-500/10 text-red-500" :
                      u.role === 'admin' ? "bg-amber-500/10 text-amber-500" : "bg-primary-500/10 text-primary-500"
                    )}>
                      <UserIcon size={24} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <h4 className="font-bold text-white truncate">{u.username}</h4>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{u.role}</p>
                    </div>
                    
                    <ChevronRight size={18} className="text-slate-700" />

                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel: Split Task Layout */}
        <div className="flex-1 glass rounded-[2.5rem] flex flex-col overflow-hidden border-white/5 shadow-2xl">
          {!selectedUser ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center opacity-50">
              <div className="bg-white/5 p-8 rounded-full mb-6">
                <LayoutDashboard size={64} className="text-slate-700" />
              </div>
              <h3 className="text-2xl font-bold mb-2">No User Selected</h3>
              <p className="max-w-xs text-slate-500">Pick a user from the directory to inspect their active tasks and productivity.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Split Header */}
              <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-primary-500 shadow-inner">
                    <UserIcon size={32} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white">{selectedUser.username}</h2>
                    <p className="text-slate-500 text-sm font-medium">Monitoring {stats.total} total tasks</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  {currentUser?.role === 'superadmin' && selectedUser.id !== currentUser.id && selectedUser.role !== 'superadmin' && (
                    <div className="flex items-center gap-2 pr-4 mr-4 border-r border-white/10">
                      {selectedUser.role === 'user' ? (
                        <button
                          onClick={(e) => handlePromote(e, selectedUser)}
                          disabled={promotingId === selectedUser.id}
                          className="px-4 py-2 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white rounded-xl transition-all border border-amber-500/20 font-bold text-xs flex items-center gap-2"
                        >
                          <ShieldCheck size={16} className={twMerge(promotingId === selectedUser.id && "animate-spin")} />
                          Promote to Admin
                        </button>
                      ) : (
                        <button
                          onClick={(e) => handleDemote(e, selectedUser)}
                          className="px-4 py-2 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white rounded-xl transition-all border border-amber-500/20 font-bold text-xs flex items-center gap-2"
                        >
                          <ShieldOff size={16} />
                          Demote to User
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDeleteUser(e, selectedUser)}
                        className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all border border-red-500/20 font-bold text-xs flex items-center gap-2"
                      >
                        <Trash2 size={16} />
                        Delete Account
                      </button>
                    </div>
                  )}

                  {[
                    { val: stats.pending, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                    { val: stats.completed, icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10' },
                  ].map((s, i) => (
                    <div key={i} className={twMerge("px-4 py-2 rounded-xl flex items-center gap-3", s.bg)}>
                      <s.icon size={18} className={s.color} />
                      <span className="font-black text-xl">{s.val}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task Grid */}
              <div className="flex-1 overflow-y-auto p-8 space-y-4">
                {tasksLoading ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="w-10 h-10 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin"></div>
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Fetching Workspace...</p>
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="text-center py-20 opacity-30">
                    <ListTodo size={48} className="mx-auto mb-4" />
                    <p className="font-bold uppercase tracking-widest text-xs">This workspace is empty</p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {tasks.map(task => (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-light p-6 rounded-2xl flex items-center gap-6 group hover:bg-white/[0.04] transition-all"
                      >
                        <button 
                          onClick={() => toggleTask(task)}
                          className={twMerge(
                          "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                          task.completed ? "bg-green-500 text-white" : "bg-white/5 text-slate-600 hover:text-primary-500"
                        )}>
                          {task.completed ? <CheckCircle2 size={20} /> : <div className="w-4 h-4 rounded border-2 border-current"></div>}
                        </button>
                        <div className="flex-1">
                          <h5 className={twMerge(
                            "font-bold text-lg",
                            task.completed ? "line-through text-slate-600" : "text-white"
                          )}>
                            {task.task_name}
                          </h5>
                          <div className="flex items-center gap-4 mt-1">
                             <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                               <Calendar size={14} />
                               <span>{formatDate(task.due_date)}</span>
                             </div>
                             <span className={twMerge(
                                "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
                                task.priority === 'High' ? "bg-red-500/10 text-red-500" :
                                task.priority === 'Medium' ? "bg-yellow-500/10 text-yellow-500" : "bg-green-500/10 text-green-500"
                             )}>
                                {task.priority}
                             </span>
                          </div>
                        </div>

                        {/* Task Actions */}
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditModal(task)}
                            className="p-2 bg-white/5 hover:bg-primary-500/10 text-slate-400 hover:text-primary-500 rounded-lg transition-all border border-white/5"
                            title="Edit Task"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => handleDeleteTask(task)}
                            className="p-2 bg-white/5 hover:bg-red-500/10 text-slate-400 hover:text-red-500 rounded-lg transition-all border border-white/5"
                            title="Delete Task"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Task Modal */}
      <AnimatePresence>
        {editingTask && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingTask(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg glass p-8 rounded-[2.5rem] border-2 border-primary-500/30 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-white flex items-center gap-3">
                  <div className="w-2 h-8 bg-primary-500 rounded-full"></div>
                  Edit Task
                </h3>
                <button 
                  onClick={() => setEditingTask(null)}
                  className="p-2 hover:bg-white/10 rounded-full text-slate-500 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateTask} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs text-slate-500 font-black uppercase ml-1">Task Title</label>
                  <input 
                    type="text" 
                    className="glass-input w-full"
                    value={formData.task_name}
                    onChange={e => setFormData({...formData, task_name: e.target.value})}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-black uppercase ml-1">Priority</label>
                    <select 
                      className="glass-input w-full appearance-none"
                      value={formData.priority}
                      onChange={e => setFormData({...formData, priority: e.target.value})}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-black uppercase ml-1">Due Date</label>
                    <div className="relative">
                      <CalendarDays className="absolute left-4 top-3 text-slate-500" size={18} />
                      <input 
                        type="date" 
                        className="glass-input w-full pl-12"
                        value={formData.due_date}
                        onChange={e => setFormData({...formData, due_date: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, completed: !formData.completed})}
                    className={twMerge(
                      "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                      formData.completed ? "bg-green-500 text-white" : "bg-white/10 text-slate-500"
                    )}
                  >
                    {formData.completed ? <CheckCircle2 size={20} /> : <div className="w-4 h-4 rounded border-2 border-current"></div>}
                  </button>
                  <div>
                    <p className="font-bold text-white">Status</p>
                    <p className="text-xs text-slate-500 uppercase font-black tracking-widest">
                      {formData.completed ? 'Completed' : 'Pending'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setEditingTask(null)}
                    className="flex-1 py-4 glass-light hover:bg-white/10 text-slate-400 font-bold rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-[2] py-4 bg-primary-600 hover:bg-primary-500 text-white font-bold rounded-2xl transition-all shadow-xl shadow-primary-600/20"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Promotion Modal */}
      <AnimatePresence>
        {promotingUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPromotingUser(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass p-8 rounded-[2.5rem] border-2 border-amber-500/30 shadow-2xl shadow-amber-500/10"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                   <div className={twMerge(
                     "w-12 h-12 rounded-2xl flex items-center justify-center",
                     verifyingAction === 'delete' ? "bg-red-500/10 text-red-500" : "bg-amber-500/10 text-amber-500"
                   )}>
                      {verifyingAction === 'promote' ? <ShieldCheck size={28} /> : 
                       verifyingAction === 'demote' ? <ShieldOff size={28} /> : <Trash2 size={28} />}
                   </div>
                   <div>
                      <h3 className="text-2xl font-black text-white">
                        {verifyingAction === 'promote' ? 'Promote Admin' : 
                         verifyingAction === 'demote' ? 'Remove Admin' : 'Delete Account'}
                      </h3>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">{promotingUser.username}</p>
                   </div>
                </div>
                <button 
                  onClick={() => { setPromotingUser(null); setVerifyingAction(null); }}
                  className="p-2 hover:bg-white/10 rounded-full text-slate-500 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handlePromotionSubmit} className="space-y-4">
                <div className="p-4 bg-amber-500/5 rounded-2xl border border-amber-500/10 mb-4 text-center">
                   <p className="text-amber-200/70 text-[11px] leading-relaxed font-bold uppercase tracking-widest">
                     Verification Required
                   </p>
                </div>

                <div className="space-y-4 bg-white/5 p-6 rounded-[1.5rem] border border-white/5 mb-2">
                   <div className="space-y-2">
                     <label className="text-[10px] text-slate-500 font-black uppercase ml-1">Your Admin Username</label>
                     <input 
                       type="text" 
                       className="glass-input w-full text-sm py-3"
                       value={adminUsername}
                       onChange={e => setAdminUsername(e.target.value)}
                       required
                     />
                   </div>
                   <div className="space-y-2">
                     <label className="text-[10px] text-slate-500 font-black uppercase ml-1">Your Admin Password</label>
                     <input 
                       type="password" 
                       className="glass-input w-full text-sm py-3"
                       value={adminPassword}
                       onChange={e => setAdminPassword(e.target.value)}
                       required
                     />
                   </div>
                </div>

                <div className="h-px bg-white/10 mx-4 my-2"></div>

                {verifyingAction === 'promote' && (
                  <div className="space-y-2">
                    <label className="text-[10px] text-amber-500 font-black uppercase ml-1">New User Password</label>
                    <input 
                      type="password" 
                      placeholder="Set account password..."
                      className="glass-input w-full border-amber-500/20 focus:border-amber-500/50 py-3 text-sm"
                      value={promotionPassword}
                      onChange={e => setPromotionPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button" 
                    onClick={() => { setPromotingUser(null); setVerifyingAction(null); }}
                    className="flex-1 py-4 glass-light hover:bg-white/10 text-slate-400 font-bold rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={promotingId === promotingUser.id}
                    className={twMerge(
                      "flex-[2] py-4 text-white font-bold rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2",
                      verifyingAction === 'delete' ? "bg-red-600 hover:bg-red-500 shadow-red-600/20" : "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20"
                    )}
                  >
                    {promotingId === promotingUser.id ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        {verifyingAction === 'promote' ? <ShieldCheck size={20} /> : 
                         verifyingAction === 'demote' ? <ShieldOff size={20} /> : <Trash2 size={20} />}
                        Confirm {verifyingAction.charAt(0).toUpperCase() + verifyingAction.slice(1)}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={twMerge(
              "fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 rounded-3xl shadow-2xl flex items-center gap-4 font-bold z-[200] border border-white/10",
              notification.type === 'error' ? "bg-red-600 text-white" : "bg-emerald-600 text-white"
            )}
          >
            <div className="bg-white/20 p-2 rounded-xl">
              {notification.type === 'error' ? <AlertCircle size={22} /> : <CheckCircle2 size={22} />}
            </div>
            <span className="tracking-tight">{notification.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Users;
