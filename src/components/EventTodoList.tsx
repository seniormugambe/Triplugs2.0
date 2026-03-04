import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle2, Circle, Plus, Trash2, Edit, Calendar, 
  AlertCircle, Clock, ListTodo, Filter
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface EventTodoListProps {
  eventId: string;
}

export function EventTodoList({ eventId }: EventTodoListProps) {
  const { user } = useAuth();
  const [todos, setTodos] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTodo, setEditingTodo] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');

  const [newTodo, setNewTodo] = useState({
    title: '',
    description: '',
    priority: 'medium',
    due_date: ''
  });

  useEffect(() => {
    loadTodos();
    loadStats();
  }, [eventId]);

  const loadTodos = async () => {
    try {
      const { data, error } = await supabase
        .from('event_todos')
        .select('*')
        .eq('event_id', eventId)
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('priority', { ascending: false });

      if (error) throw error;
      setTodos(data || []);
    } catch (error) {
      console.error('Failed to load todos:', error);
    }
  };

  const loadStats = async () => {
    try {
      const { data, error } = await supabase.rpc('get_event_todo_stats', {
        p_event_id: eventId
      } as any);

      if (error) throw error;
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const addTodo = async () => {
    if (!user || !newTodo.title) {
      toast.error('Please enter a task title');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('event_todos')
        .insert([{
          event_id: eventId,
          user_id: user.id,
          title: newTodo.title,
          description: newTodo.description,
          priority: newTodo.priority,
          due_date: newTodo.due_date || null,
          status: 'pending'
        }] as any);

      if (error) throw error;

      toast.success('Task added successfully');
      setShowAddDialog(false);
      setNewTodo({
        title: '',
        description: '',
        priority: 'medium',
        due_date: ''
      });
      loadTodos();
      loadStats();
    } catch (error: any) {
      console.error('Add todo error:', error);
      toast.error('Failed to add task');
    } finally {
      setLoading(false);
    }
  };

  const updateTodo = async (todoId: string, updates: Record<string, any>) => {
    try {
      // Direct update without using this function - see toggleComplete
      console.log('Update todo:', todoId, updates);
    } catch (error: any) {
      console.error('Update todo error:', error);
      toast.error('Failed to update task');
    }
  };

  const toggleComplete = async (todo: any) => {
    const updates: Record<string, any> = {
      status: todo.status === 'completed' ? 'pending' : 'completed',
      completed_at: todo.status === 'completed' ? null : new Date().toISOString()
    };
    
    try {
      const { error } = await supabase
        .from('event_todos')
        .update(updates)
        .eq('id', todo.id);

      if (error) throw error;

      loadTodos();
      loadStats();
    } catch (error: any) {
      console.error('Toggle complete error:', error);
      toast.error('Failed to update task');
    }
  };

  const deleteTodo = async (todoId: string) => {
    try {
      const { error } = await supabase
        .from('event_todos')
        .delete()
        .eq('id', todoId);

      if (error) throw error;

      toast.success('Task deleted');
      loadTodos();
      loadStats();
    } catch (error: any) {
      console.error('Delete todo error:', error);
      toast.error('Failed to delete task');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500 bg-red-50 dark:bg-red-950';
      case 'medium': return 'text-orange-500 bg-orange-50 dark:bg-orange-950';
      case 'low': return 'text-blue-500 bg-blue-50 dark:bg-blue-950';
      default: return 'text-gray-500 bg-gray-50 dark:bg-gray-950';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return '🔴';
      case 'medium': return '🟡';
      case 'low': return '🔵';
      default: return '⚪';
    }
  };

  const isOverdue = (dueDate: string) => {
    return dueDate && new Date(dueDate) < new Date();
  };

  const filteredTodos = todos.filter(todo => {
    if (filterStatus !== 'all' && todo.status !== filterStatus) return false;
    if (filterPriority !== 'all' && todo.priority !== filterPriority) return false;
    return true;
  });

  return (
    <Card className="border-2 card-hover-glow animate-slide-up">
      <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <ListTodo className="h-5 w-5 text-primary-foreground" />
              </div>
              Event To-Do List
            </CardTitle>
            <CardDescription className="mt-2">
              Manage tasks and preparations for this event
            </CardDescription>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="btn-ripple shadow-md hover:shadow-lg transition-all">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Task</DialogTitle>
                <DialogDescription>
                  Create a task for this event
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="task-title">Task Title *</Label>
                  <Input
                    id="task-title"
                    placeholder="e.g., Book tickets"
                    value={newTodo.title}
                    onChange={(e) => setNewTodo({ ...newTodo, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="task-description">Description</Label>
                  <Textarea
                    id="task-description"
                    placeholder="Additional details..."
                    value={newTodo.description}
                    onChange={(e) => setNewTodo({ ...newTodo, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="task-priority">Priority</Label>
                    <Select
                      value={newTodo.priority}
                      onValueChange={(value) => setNewTodo({ ...newTodo, priority: value })}
                    >
                      <SelectTrigger id="task-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">🔵 Low</SelectItem>
                        <SelectItem value="medium">🟡 Medium</SelectItem>
                        <SelectItem value="high">🔴 High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="task-due-date">Due Date</Label>
                    <Input
                      id="task-due-date"
                      type="datetime-local"
                      value={newTodo.due_date}
                      onChange={(e) => setNewTodo({ ...newTodo, due_date: e.target.value })}
                    />
                  </div>
                </div>
                <Button onClick={addTodo} disabled={loading} className="w-full">
                  {loading ? 'Adding...' : 'Add Task'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Statistics with Enhanced Design */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-scale-in">
            <div className="p-4 glass-card rounded-xl border-2 hover:border-primary/30 transition-all">
              <p className="text-sm text-muted-foreground mb-1">Total Tasks</p>
              <p className="text-3xl font-bold text-primary">{stats.total}</p>
            </div>
            <div className="p-4 glass-card rounded-xl border-2 border-green-200 dark:border-green-800 hover:border-green-400 transition-all">
              <p className="text-sm text-green-700 dark:text-green-300 mb-1">Completed</p>
              <p className="text-3xl font-bold text-green-700 dark:text-green-300">{stats.completed}</p>
            </div>
            <div className="p-4 glass-card rounded-xl border-2 border-orange-200 dark:border-orange-800 hover:border-orange-400 transition-all">
              <p className="text-sm text-orange-700 dark:text-orange-300 mb-1">Pending</p>
              <p className="text-3xl font-bold text-orange-700 dark:text-orange-300">{stats.pending}</p>
            </div>
            <div className="p-4 glass-card rounded-xl border-2 border-red-200 dark:border-red-800 hover:border-red-400 transition-all">
              <p className="text-sm text-red-700 dark:text-red-300 mb-1">Overdue</p>
              <p className="text-3xl font-bold text-red-700 dark:text-red-300">{stats.overdue}</p>
            </div>
          </div>
        )}

        {/* Enhanced Progress Bar */}
        {stats && stats.total > 0 && (
          <div className="p-4 glass-card rounded-xl border-2">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Overall Progress
              </span>
              <span className="text-lg font-bold text-primary">
                {stats.completion_rate.toFixed(0)}%
              </span>
            </div>
            <Progress value={stats.completion_rate} className="h-3" />
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Todo List */}
        <div className="space-y-2">
          {filteredTodos.length === 0 ? (
            <div className="text-center py-8">
              <ListTodo className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-muted-foreground">
                {todos.length === 0 ? 'No tasks yet. Add your first task!' : 'No tasks match the filters'}
              </p>
            </div>
          ) : (
            filteredTodos.map((todo) => (
              <div
                key={todo.id}
                className={`flex items-start gap-3 p-3 border rounded-lg transition-all ${
                  todo.status === 'completed' ? 'opacity-60 bg-muted/50' : ''
                }`}
              >
                <Checkbox
                  checked={todo.status === 'completed'}
                  onCheckedChange={() => toggleComplete(todo)}
                  className="mt-1"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h4 className={`font-medium ${todo.status === 'completed' ? 'line-through' : ''}`}>
                        {todo.title}
                      </h4>
                      {todo.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {todo.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="outline" className={getPriorityColor(todo.priority)}>
                          {getPriorityIcon(todo.priority)} {todo.priority}
                        </Badge>
                        {todo.due_date && (
                          <Badge 
                            variant="outline" 
                            className={isOverdue(todo.due_date) && todo.status !== 'completed' ? 'text-red-500 border-red-500' : ''}
                          >
                            <Calendar className="h-3 w-3 mr-1" />
                            {new Date(todo.due_date).toLocaleDateString()}
                            {isOverdue(todo.due_date) && todo.status !== 'completed' && (
                              <AlertCircle className="h-3 w-3 ml-1" />
                            )}
                          </Badge>
                        )}
                        {todo.status === 'completed' && (
                          <Badge variant="outline" className="text-green-500 border-green-500">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteTodo(todo.id)}
                      className="shrink-0"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
