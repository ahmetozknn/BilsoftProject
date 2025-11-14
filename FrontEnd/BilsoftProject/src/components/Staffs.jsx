import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowPathIcon, PencilSquareIcon, TrashIcon, CheckIcon, XMarkIcon as CloseIcon } from "@heroicons/react/24/outline";

// --- Kurumsal Renkler ---
const PRIMARY_BLUE = "#003B95"; // Ana mavi renk
const ACCENT_ORANGE = "#F48220"; // Vurgu turuncu renk

// =========================================================
// 1. CONFIRMATION MODAL (Responsive)
// =========================================================
const ConfirmationModal = ({ isOpen, message, onConfirm, onCancel, confirmText = "Evet, Onayla" }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm">
        <p className="text-lg font-semibold text-gray-800 mb-6 whitespace-pre-wrap">{message}</p>
        <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2 bg-gray-300 text-gray-800 font-medium rounded-lg transition duration-150 active:scale-95 order-2 sm:order-1"
          >
            İptal
          </button>
          <button
            onClick={onConfirm}
            className={`w-full sm:w-auto px-4 py-2 text-white font-medium rounded-lg transition duration-150 active:scale-95 order-1 sm:order-2 ${
              confirmText.includes("Sil")
                ? "bg-red-600 hover:bg-red-700"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// =========================================================
// 2. STAFF CARD (Mobile View Component)
// =========================================================
const StaffCard = ({ staff, branches, isEditing, editingStaff, handleEditClick, handleUpdate, confirmDelete, setEditingStaff, loading }) => {
    
    // Rol rengi belirleme
    const getRoleClass = (role) => {
        if (role === "admin") return "bg-red-100 text-red-800";
        if (role === "manager") return "bg-orange-100 text-orange-800";
        return "bg-green-100 text-green-800";
    };

    const getRoleText = (role) => {
        if (role === "admin") return "Admin";
        if (role === "manager") return "Şube Müdürü";
        return "Personel";
    };

    const currentStaff = isEditing && editingStaff?.id === staff.id ? editingStaff : staff;

    return (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 transform hover:shadow-xl transition duration-300">
            <div className="flex justify-between items-start border-b pb-2 mb-3">
                <h3 className="text-lg font-bold text-gray-900">
                    {staff.first_name} {staff.last_name}
                </h3>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getRoleClass(staff.role)}`}>
                    {getRoleText(staff.role)}
                </span>
            </div>
            
            <div className="grid grid-cols-2 gap-y-3 text-sm">
                
                <div className="font-semibold text-gray-700">Email:</div>
                <div className="text-right text-gray-600 truncate">{staff.email || "-"}</div>
                
                <div className="font-semibold text-gray-700">Rol:</div>
                <div className="text-right">
                    {isEditing && editingStaff?.id === staff.id ? (
                        <select
                            value={currentStaff.role}
                            onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value })}
                            className="p-1 border border-gray-300 rounded focus:outline-none w-full text-right"
                        >
                            <option value="admin">Admin</option>
                            <option value="manager">Şube Müdürü</option>
                            <option value="staff">Personel</option>
                        </select>
                    ) : (
                        <span className="text-gray-600">{getRoleText(staff.role)}</span>
                    )}
                </div>

                <div className="font-semibold text-gray-700">Şube:</div>
                <div className="text-right">
                    {isEditing && editingStaff?.id === staff.id ? (
                        <select
                            value={currentStaff.branch || ""}
                            onChange={(e) => setEditingStaff({ ...editingStaff, branch: e.target.value })}
                            className="p-1 border border-gray-300 rounded focus:outline-none w-full text-right"
                        >
                            <option value="">Genel</option>
                            {branches.map((b) => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                    ) : (
                        <span className="text-gray-600">{staff.branch_name || "Genel"}</span>
                    )}
                </div>
            </div>
            
            {/* Aksiyon Butonları (Mobil Tam Genişlik) */}
            <div className="flex flex-col gap-2 mt-4 border-t pt-3">
                {isEditing && editingStaff?.id === staff.id ? (
                    <>
                        <button
                            onClick={handleUpdate}
                            disabled={loading}
                            className="w-full bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center justify-center transition hover:bg-green-700"
                        >
                            {loading ? <ArrowPathIcon className="animate-spin h-4 w-4 mr-1" /> : <CheckIcon className="h-4 w-4 mr-1" />}
                            {loading ? 'Kaydediliyor' : 'Kaydet'}
                        </button>
                        <button
                            onClick={() => setEditingStaff(null)}
                            className="w-full bg-gray-300 text-gray-800 px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center justify-center transition hover:bg-gray-400"
                        >
                            <CloseIcon className="h-4 w-4 mr-1" /> İptal
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            onClick={() => handleEditClick(staff)}
                            className="w-full bg-primary text-white px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center justify-center transition hover:opacity-90"
                        >
                            <PencilSquareIcon className="h-4 w-4 mr-1" /> Düzenle
                        </button>
                        <button
                            onClick={() => confirmDelete(staff.id)}
                            className="w-full bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center justify-center transition hover:bg-red-700"
                        >
                            <TrashIcon className="h-4 w-4 mr-1" /> Sil
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

// =========================================================
// 3. STAFFS COMPONENT (Main Logic)
// =========================================================
function Staffs() {
    const [staffs, setStaffs] = useState([]);
    const [branches, setBranches] = useState([]);
    const [editingStaff, setEditingStaff] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [statusMessage, setStatusMessage] = useState({ text: "", type: "" });
    const [modalOpen, setModalOpen] = useState(false);
    const [modalAction, setModalAction] = useState({ type: null, data: null, message: "" });

    const token = localStorage.getItem("access_token");
    const API_BASE_URL = "http://127.0.0.1:8000/api";

    useEffect(() => {
        if (!token) return;
        fetchStaffs();
        fetchBranches();
    }, [token]);

    const fetchStaffs = () => {
        setLoading(true);
        axios
            .get(`${API_BASE_URL}/company-users/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((res) => {
                setStaffs(res.data);
                setLoading(false);
            })
            .catch(() => {
                setError("Personeller yüklenirken bir hata oluştu.");
                setLoading(false);
            });
    };

    const fetchBranches = () => {
        axios
            .get(`${API_BASE_URL}/branches/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((res) => setBranches(res.data))
            .catch((err) => console.error("Şube yükleme hatası:", err.message));
    };

    const handleEditClick = (staff) => {
        setEditingStaff({ ...staff, branch: staff.branch === null ? "" : staff.branch });
    };

    const handleUpdate = async () => {
        if (!editingStaff) return;
        setLoading(true); 
        
        try {
            const branchValue = editingStaff.branch === "" ? null : parseInt(editingStaff.branch); 

            await axios.put(
                `${API_BASE_URL}/company-users/${editingStaff.id}/`,
                {
                    role: editingStaff.role,
                    branch: branchValue,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            fetchStaffs();
            setEditingStaff(null);
            setStatusMessage({ text: "Personel başarıyla güncellendi.", type: "success" });
        } catch (error) {
            console.error("❌ Güncelleme hatası:", error.response?.data || error.message);
            setStatusMessage({
                text: "Personel bilgileri güncellenemedi. Lütfen rol/şube bilgisi formatını kontrol edin.",
                type: "error",
            });
        } finally {
            setLoading(false);
            setTimeout(() => setStatusMessage({ text: "", type: "" }), 5000);
        }
    };

    const confirmDelete = (staffId) => {
        const staff = staffs.find((s) => s.id === staffId);
        setModalAction({
            type: "delete",
            data: staffId,
            message: `${staff.first_name} ${staff.last_name} adlı personeli silmek istediğinizden emin misiniz?`,
        });
        setModalOpen(true);
    };

    const executeDelete = (staffId) => {
        axios
            .delete(`${API_BASE_URL}/company-users/${staffId}/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                fetchStaffs();
                setStatusMessage({ text: "Personel başarıyla silindi.", type: "success" });
            })
            .catch(() =>
                setStatusMessage({
                    text: "Silme işlemi sırasında bir hata oluştu. Lütfen tekrar deneyin.",
                    type: "error",
                })
            );
    };

    const handleModalConfirm = () => {
        setModalOpen(false);
        if (modalAction.type === "delete") executeDelete(modalAction.data);
    };

    const handleModalCancel = () => setModalOpen(false);

    // -----------------------------------------------------------

    if (loading && staffs.length === 0)
        return (
            <div className="flex justify-center items-center min-h-screen bg-gray-50">
                <div className="flex items-center space-x-2 text-primary font-medium text-lg">
                    <ArrowPathIcon className="animate-spin h-6 w-6" />
                    <span>Yükleniyor...</span>
                </div>
            </div>
        );

    if (error)
        return (
            <div className="p-6 text-center text-red-700 text-lg font-semibold bg-red-100 rounded-xl shadow-lg m-10 border border-red-400">
                {error}
            </div>
        );
    
    const getRoleClass = (role) => {
        if (role === "admin") return "bg-red-100 text-red-800";
        if (role === "manager") return "bg-orange-100 text-orange-800";
        return "bg-green-100 text-green-800";
    };

    const getRoleText = (role) => {
        if (role === "admin") return "Admin";
        if (role === "manager") return "Şube Müdürü";
        return "Personel";
    };

    return (
        <div className="p-4 md:p-10 min-h-screen bg-gray-50">
            <ConfirmationModal
                isOpen={modalOpen}
                message={modalAction.message}
                onConfirm={handleModalConfirm}
                onCancel={handleModalCancel}
                confirmText={modalAction.type === "delete" ? "Evet, Sil" : "Kapat"}
            />

            <h2
                className="text-2xl sm:text-3xl font-extrabold mb-8 tracking-tight border-b-4 pb-2 text-primary"
                style={{ borderColor: ACCENT_ORANGE }}
            >
                Tüm Personel Listesi
            </h2>

            {statusMessage.text && (
                <div
                    className={`p-4 mb-6 border-l-4 rounded-lg shadow-md ${
                        statusMessage.type === "success"
                            ? "bg-green-100 border-green-400 text-green-700"
                            : "bg-red-100 border-red-400 text-red-700"
                    }`}
                >
                    {statusMessage.text}
                </div>
            )}
            
            {/* BÜYÜK EKRANLAR İÇİN TABLO (md ve üzeri - hidden md:block) */}
            <div className="hidden md:block overflow-x-auto bg-white rounded-xl shadow-2xl border border-gray-200">
                <table className="min-w-full text-sm text-left text-gray-700">
                    <thead className="text-white" style={{ backgroundColor: PRIMARY_BLUE }}>
                        <tr>
                            <th className="py-3 px-4 font-semibold w-[5%]">#</th>
                            <th className="py-3 px-4 font-semibold w-[25%]">Ad Soyad</th>
                            <th className="py-3 px-4 font-semibold w-[30%]">Email</th>
                            <th className="py-3 px-4 font-semibold w-[15%]">Rol</th>
                            <th className="py-3 px-4 font-semibold w-[15%]">Şube</th>
                            <th className="py-3 px-4 font-semibold w-[10%]">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {staffs.length > 0 ? (
                            staffs.map((staff, idx) => {
                                const isEditingRow = editingStaff?.id === staff.id;
                                return (
                                    <tr key={staff.id} className="border-t border-gray-100 hover:bg-gray-50 transition duration-150">
                                        <td className="py-3 px-4">{idx + 1}</td>
                                        <td className="py-3 px-4 font-semibold text-gray-900">{staff.first_name} {staff.last_name}</td>
                                        <td className="py-3 px-4">{staff.email || "-"}</td>
                                        
                                        {/* Rol Alanı */}
                                        <td className="py-3 px-4">
                                            {isEditingRow ? (
                                                <select
                                                    value={editingStaff.role}
                                                    onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value })}
                                                    className="p-1 border border-gray-300 rounded focus:outline-none w-32 text-sm"
                                                >
                                                    <option value="admin">Admin</option>
                                                    <option value="manager">Şube Müdürü</option>
                                                    <option value="staff">Personel</option>
                                                </select>
                                            ) : (
                                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRoleClass(staff.role)}`}>
                                                    {getRoleText(staff.role)}
                                                </span>
                                            )}
                                        </td>

                                        {/* Şube Alanı */}
                                        <td className="py-3 px-4">
                                            {isEditingRow ? (
                                                <select
                                                    value={editingStaff.branch || ""}
                                                    onChange={(e) => setEditingStaff({ ...editingStaff, branch: e.target.value })}
                                                    className="p-1 border border-gray-300 rounded focus:outline-none w-40 text-sm"
                                                >
                                                    <option value="">Genel</option>
                                                    {branches.map((b) => (
                                                        <option key={b.id} value={b.id}>{b.name}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                staff.branch_name || <span className="text-gray-400 italic">Genel</span>
                                            )}
                                        </td>

                                        {/* İşlemler */}
                                        <td className="py-3 px-4">
                                            {isEditingRow ? (
                                                <div className="flex gap-2">
                                                    <button onClick={handleUpdate} className="bg-green-600 text-white px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-green-700 transition duration-150">Kaydet</button>
                                                    <button onClick={() => setEditingStaff(null)} className="bg-gray-300 text-gray-800 px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-gray-400 transition duration-150">İptal</button>
                                                </div>
                                            ) : (
                                                <div className="flex gap-2">
                                                    <button onClick={() => handleEditClick(staff)} className="bg-primary text-white px-3 py-1.5 rounded-md text-xs font-semibold hover:opacity-90 transition duration-150">Düzenle</button>
                                                    <button onClick={() => confirmDelete(staff.id)} className="bg-red-500 text-white px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-red-600 transition duration-150">Sil</button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan="6" className="py-6 text-center text-gray-500 italic text-md">
                                    Sistemde kayıtlı personel bulunmamaktadır.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* KÜÇÜK EKRANLAR İÇİN KART LİSTESİ (md altı - md:hidden) */}
            <div className="md:hidden grid grid-cols-1 gap-4 mt-4">
                {staffs.length > 0 ? (
                    staffs.map((staff) => (
                        <StaffCard
                            key={staff.id}
                            staff={staff}
                            branches={branches}
                            isEditing={editingStaff?.id === staff.id}
                            editingStaff={editingStaff}
                            handleEditClick={handleEditClick}
                            handleUpdate={handleUpdate}
                            confirmDelete={confirmDelete}
                            setEditingStaff={setEditingStaff}
                            loading={loading}
                        />
                    ))
                ) : (
                    <p className="p-6 text-center text-gray-500 italic text-md bg-white rounded-xl shadow-md">
                        Sistemde kayıtlı personel bulunmamaktadır.
                    </p>
                )}
            </div>
        </div>
    );
}

export default Staffs;