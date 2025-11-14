import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

// =========================================================
// TASKCARD COMPONENT
// =========================================================
const TaskCard = React.memo(({ task, toggleComplete }) => {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && !task.is_completed;
  const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 space-y-2 hover:shadow-xl transition duration-300">
      <div className="flex justify-between items-start border-b pb-2">
        <h3 className={`font-bold text-lg ${task.is_completed ? 'line-through text-gray-500' : 'text-primary'}`}>
          {task.title}
        </h3>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
          task.is_completed ? 'bg-green-100 text-green-700' :
          isOverdue ? 'bg-red-100 text-red-700' :
          'bg-orange-100 text-orange-700'
        }`}>
          {task.is_completed ? 'TAMAMLANDI' : isOverdue ? 'SÜRESİ GEÇTİ' : 'BEKLİYOR'}
        </span>
      </div>

      <p className="text-sm text-gray-700">
        <span className="font-semibold">Atanan Kişi:</span> {task.assigned_to_name || "-"}
      </p>
      <p className="text-sm text-gray-700">
        <span className="font-semibold">Atayan Kişi:</span> {task.assigned_by_name || "-"}
      </p>
      <p className="text-sm text-gray-600">
        <span className="font-semibold">Öncelik:</span> {capitalize(task.priority)}
      </p>
      <p className="text-sm text-gray-600 line-clamp-2">
        <span className="font-semibold">Açıklama:</span> {task.description || "Yok"}
      </p>

      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
        <span className={`text-xs ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
          Bitiş: {task.due_date ? new Date(task.due_date).toLocaleDateString() : "-"}
        </span>
        <button
          onClick={() => toggleComplete(task.id, task.is_completed)}
          className={`py-1 px-3 rounded-lg text-white text-xs transition duration-150 ease-in-out ${task.is_completed ? "bg-gray-500 hover:bg-gray-600" : "bg-green-600 hover:bg-green-700"}`}
        >
          {task.is_completed ? "Geri Al" : "Tamamla"}
        </button>
      </div>
    </div>
  );
});

// =========================================================
// TASKS COMPONENT
// =========================================================
const Tasks = ({ user }) => {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assigned_to: "",
    due_date: "",
    priority: "medium",
  });

  const axiosInstance = useMemo(() => {
    const token = localStorage.getItem("access_token");
    return axios.create({
      baseURL: "http://127.0.0.1:8000/api/",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    });
  }, [user.userId]);

  // ========================
  // Fetch Tasks
  // ========================
  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await axiosInstance.get("tasks/");
      console.log("All tasks raw:", res.data);
      setTasks(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Görevler alınamadı!");
    } finally { setIsLoading(false); }
  }, [axiosInstance]);

  // ========================
  // Fetch Assignable Users
  // ========================
  const fetchAssignableUsers = useCallback(async (companyId) => {
    if (!companyId) return;
    try {
      const roleToAssign = user.type === "firma" ? "manager" : "staff";
      const res = await axiosInstance.get(`users/assignable/?role=${roleToAssign}&company_id=${companyId}`);
      setUsers(res.data.map(u => ({ ...u, fullName: `${u.first_name} ${u.last_name} (${u.role || "?"})` })));
    } catch (err) {
      console.error(err);
      toast.error("Atanabilir kullanıcılar alınamadı!");
    }
  }, [user.type, axiosInstance]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);
  useEffect(() => {
    let companyId = user.companyId || tasks[0]?.assigned_to_company_id;
    if (companyId) fetchAssignableUsers(companyId);
  }, [user.companyId, tasks.length, fetchAssignableUsers]);

  // ========================
  // Toggle Complete
  // ========================
  const toggleComplete = useCallback(async (id, currentStatus) => {
    try {
      await axiosInstance.patch(`tasks/${id}/`, { is_completed: !currentStatus });
      setTasks(prev => prev.map(task => task.id === id ? { ...task, is_completed: !currentStatus } : task));
      toast.success(`Görev durumu güncellendi: ${!currentStatus ? "Tamamlandı" : "Geri Alındı"}`);
    } catch (err) {
      console.error(err);
      toast.error("Durum güncellenemedi!");
    }
  }, [axiosInstance]);

  // ========================
  // Form Handlers
  // ========================
  const handleChange = e => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleSubmit = async e => {
    e.preventDefault();
    if (!formData.assigned_to) return toast.warn("Lütfen görev atayacağınız kişiyi seçin!");
    setIsSubmitting(true);
    try {
      const payload = { ...formData, assigned_to: parseInt(formData.assigned_to) };
      console.log("Gönderilen veri:", payload);
      await axiosInstance.post("tasks/", payload);
      toast.success("Görev başarıyla eklendi!");
      setFormData({ title: "", description: "", assigned_to: "", due_date: "", priority: "medium" });
      fetchTasks();
    } catch (err) {
      console.error("Add task error:", err.response?.data || err.message || err);
      toast.error("Görev eklenemedi! " + JSON.stringify(err.response?.data));
    } finally { setIsSubmitting(false); }
  };

  // ========================
  // Filter Tasks Based on User
  // ========================
  const { myTasks, assignedTasks } = useMemo(() => {
    console.log("All tasks raw:", tasks);

    if (user.type === "firma") {
      // Firma: sadece şube müdürlerine verilen görevler
      const filtered = tasks.filter(t => t.assigned_to_name); 
      console.log("🔹 Firma assignedTasks:", filtered);
      return { myTasks: [], assignedTasks: filtered };
    }

    if (user.type === "companyUser" && user.userId) {
      // Şube Müdürü:
      // myTasks → bana atananlar
      const myTasks = tasks.filter(t => t.assigned_to_id === user.userId);

      // assignedTasks → personellere verdiği görevler + firma tarafından atananlar
      const assignedTasks = tasks.filter(t => {
        // Firma tarafından atandıysa assigned_by null → company id üzerinden kontrol
        if (!t.assigned_by_id && t.company_id === user.companyId) return true;
        // Şube müdürü tarafından atanmış
        return t.assigned_by_id === user.userId;
      });

      console.log("🔹 Manager myTasks:", myTasks);
      console.log("🔹 Manager assignedTasks:", assignedTasks);

      return { myTasks, assignedTasks };
    }

    return { myTasks: [], assignedTasks: tasks };
  }, [tasks, user]);

  const canAssign = user.type === "firma" || (user.type === "companyUser" && user.userId);

  // ========================
  // Loading
  // ========================
  if (isLoading) return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <ArrowPathIcon className="animate-spin h-8 w-8 text-primary" />
      <p className="ml-3 text-lg text-primary">Görevler Yükleniyor...</p>
    </div>
  );

  // ========================
  // Render
  // ========================
  return (
    <div className="p-6 container mx-auto max-w-7xl">
      <ToastContainer position="top-right" autoClose={3000} />

      <h1 className="text-3xl font-extrabold text-gray-800 mb-6 border-b pb-2">Görev Yönetimi</h1>

      {canAssign && (
        <div className="bg-white rounded-xl shadow-2xl p-6 mb-8 border-t-4 border-primary">
          <h2 className="text-2xl font-bold text-primary mb-5">Yeni Görev Atama</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input name="title" placeholder="Görev başlığı" value={formData.title} onChange={handleChange} className="border p-3 rounded" required />
            <select name="assigned_to" value={formData.assigned_to} onChange={handleChange} className="border p-3 rounded" required>
              <option value="" disabled>Atanacak Kişi Seç</option>
              {users.map(u => (<option value={u.id} key={u.id}>{u.fullName}</option>))}
            </select>
            <select name="priority" value={formData.priority} onChange={handleChange} className="border p-3 rounded">
              <option value="low">Düşük Öncelik</option>
              <option value="medium">Orta Öncelik</option>
              <option value="high">Yüksek Öncelik</option>
            </select>
            <textarea name="description" placeholder="Açıklama" value={formData.description} onChange={handleChange} className="border p-3 rounded md:col-span-2" />
            <input type="date" name="due_date" value={formData.due_date} onChange={handleChange} className="border p-3 rounded" />
            <button disabled={isSubmitting} className="bg-primary md:col-span-3 text-white p-3 rounded-lg font-semibold">{isSubmitting ? "Görev Ekleniyor..." : "Görev Ekle"}</button>
          </form>
        </div>
      )}

      {(user.type === "companyUser" && myTasks.length > 0) && (
        <div className="bg-gray-50 rounded-xl shadow-lg p-6 mb-8 border border-primary/20">
          <h2 className="text-2xl font-bold text-primary mb-4">✅ GÖREVLERİM (Bana Atananlar)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myTasks.map(task => <TaskCard key={task.id} task={task} toggleComplete={toggleComplete} />)}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg p-6 border-t-4 border-gray-200">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">
          {user.type === "companyUser" ? '📋 GÖREV LİSTESİ (Personellere Atadıklarım)' : '📋 TÜM GÖREVLER'}
        </h2>
        {assignedTasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {assignedTasks.map(task => <TaskCard key={task.id} task={task} toggleComplete={toggleComplete} />)}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">Gösterilecek görev yok.</p>
        )}
      </div>
    </div>
  );
};

export default Tasks;
