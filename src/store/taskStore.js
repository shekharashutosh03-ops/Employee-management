import { create } from 'zustand';
import { supabase } from '../lib/supabase';

const useTaskStore = create((set, get) => ({
  tasks: [],
  loading: false,
  error: null,
  realtimeSubscription: null,

  fetchTasks: async () => {
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, assigned_profile:assigned_to(id, full_name, email), owner_profile:owner_id(id, full_name, email)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      set({ tasks: data || [], loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },

  createTask: async (task) => {
    try {
      const { data, error } = await supabase.from('tasks').insert(task).select().single();
      if (error) throw error;
      await get().fetchTasks();
      // Log activity
      await supabase.from('activity_log').insert({
        user_id: task.owner_id,
        action: `Created task: ${task.title}`,
        task_id: data.id,
      });
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  updateTask: async (id, updates, userId) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      await get().fetchTasks();
      // Log activity
      if (userId) {
        await supabase.from('activity_log').insert({
          user_id: userId,
          action: `Updated task: ${updates.status ? `status to ${updates.status}` : 'details'}`,
          task_id: id,
        });
      }
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  deleteTask: async (id, userId) => {
    try {
      if (userId) {
        await supabase.from('activity_log').insert({
          user_id: userId,
          action: 'Deleted a task',
          task_id: id,
        });
      }
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
      await get().fetchTasks();
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  subscribeToRealtime: () => {
    const subscription = supabase
      .channel('tasks-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        get().fetchTasks();
      })
      .subscribe();
    set({ realtimeSubscription: subscription });
  },

  unsubscribeFromRealtime: () => {
    const { realtimeSubscription } = get();
    if (realtimeSubscription) {
      supabase.removeChannel(realtimeSubscription);
      set({ realtimeSubscription: null });
    }
  },
}));

export default useTaskStore;
