import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowPathIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline"; 

// --- Kurumsal Renkler ---
const PRIMARY_BLUE = "#003B95"; // Ana mavi renk
// Tailwind'in JIT modu nedeniyle dinamik değerleri doğrudan sınıf adında kullanmak yerine,
// bu bileşenlerde sabit renk kodları kullanalım ve Tailwind'de tanımlı varsayalım.
// Örneğin: text-primary, bg-accent vb.

// Ortak Form Alanı Bileşeni (Responsive İyileştirmeler)
const FormField = ({ label, type = "text", value, onChange, isRequired = true, disabled = false }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type={type}
            value={value}
            onChange={onChange}
            required={isRequired}
            disabled={disabled}
            // Responsive input padding ve fokus
            className={`w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm
                        focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition duration-150 text-gray-800
                        ${disabled ? 'bg-gray-100 opacity-70 cursor-not-allowed' : 'bg-white'}`}
        />
    </div>
);

// Özel Modal Bileşeni (Responsive İyileştirmeler)
const ConfirmationModal = ({ isOpen, message, onConfirm, onCancel }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm transform transition-all duration-300 scale-100">
                <p className="text-lg font-semibold text-gray-800 mb-6">{message}</p>
                <div className="flex justify-end flex-col sm:flex-row gap-3">
                    <button
                        onClick={onCancel}
                        className="w-full sm:w-auto px-4 py-2 bg-gray-300 text-gray-800 font-medium rounded-lg hover:bg-gray-400 transition duration-150 order-2 sm:order-1"
                    >
                        İptal
                    </button>
                    <button
                        onClick={onConfirm}
                        className="w-full sm:w-auto px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition duration-150 order-1 sm:order-2"
                    >
                        Evet, Sil
                    </button>
                </div>
            </div>
        </div>
    );
};

const BranchDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [branch, setBranch] = useState(null);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });
    const [modalOpen, setModalOpen] = useState(false);
    const [modalAction, setModalAction] = useState({ type: null, data: null });

    const token = localStorage.getItem("access_token");

    const showStatus = (text, type = 'success') => {
        setStatusMessage({ text, type });
        setTimeout(() => {
            setStatusMessage({ text: '', type: '' }); 
        }, 5000); 
    };

    // Verileri çek
    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }

        setLoading(true);
        axios
            .get(`/api/branches/${id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((res) => {
                setBranch(res.data.branch);
                setStaff(res.data.staff);
                setFormData(res.data.branch);
            })
            .catch((err) => {
                console.error("❌ Şube detay alınamadı:", err.response?.data || err.message);
                showStatus("Şube detayları yüklenirken hata oluştu.", 'error');
            })
            .finally(() => setLoading(false));
    }, [id, navigate, token]);

    // Şube güncelleme
    const handleUpdate = (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setStatusMessage({ text: '', type: '' });

        axios
            .put(`/api/branches/${id}/`, formData, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((res) => {
                showStatus("Şube bilgileri başarıyla güncellendi!");
                setBranch(res.data);
                setEditMode(false);
            })
            .catch((err) => {
                console.error("❌ Güncelleme hatası:", err.response?.data || err.message);
                showStatus("Güncelleme başarısız oldu.", 'error');
            })
            .finally(() => {
                setIsSubmitting(false);
            });
    };

    // Şube silme modalını aç
    const confirmDeleteBranch = () => {
        setModalAction({ type: 'branch', data: null });
        setModalOpen(true);
    };

    // Personel silme modalını aç
    const confirmDeleteStaff = (staffId) => {
        setModalAction({ type: 'staff', data: staffId });
        setModalOpen(true);
    };

    // Modal Onay İşlemi
    const handleModalConfirm = () => {
        setModalOpen(false);
        if (modalAction.type === 'branch') {
            executeDeleteBranch();
        } else if (modalAction.type === 'staff') {
            executeDeleteStaff(modalAction.data);
        }
        setModalAction({ type: null, data: null });
    };

    // Şube silme (Gerçek API çağrısı)
    const executeDeleteBranch = () => {
        axios
            .delete(`/api/branches/${id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                showStatus("Şube başarıyla silindi.", 'success');
                navigate("/home");
            })
            .catch((err) => {
                console.error("❌ Şube silme hatası:", err.response?.data || err.message);
                showStatus("Şube silinirken hata oluştu.", 'error');
            });
    };

    // Personel silme (Gerçek API çağrısı)
    const executeDeleteStaff = (staffId) => {
        axios
            .delete(`/api/company-users/${staffId}/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                showStatus("Personel başarıyla şubeden kaldırıldı.", 'success');
                setStaff((prev) => prev.filter((s) => s.id !== staffId));
            })
            .catch((err) => {
                console.error("❌ Personel silinemedi:", err.response?.data || err.message);
                showStatus("Personel şubeden kaldırılırken hata oluştu.", 'error');
            });
    };

    // Loading State
    if (loading) return (
        <div className="flex justify-center items-center min-h-screen bg-gray-100">
            <div className="flex items-center space-x-2 text-lg font-medium text-gray-600 bg-white p-4 rounded-lg shadow-md">
                <ArrowPathIcon className="animate-spin h-6 w-6 text-primary" />
                <span>Yükleniyor...</span>
            </div>
        </div>
    );
    
    // Not Found State
    if (!branch) return (
        <div className="text-center mt-20 p-6 max-w-md mx-auto bg-white rounded-xl shadow-lg border border-red-200">
            <p className="text-xl font-bold text-red-600">404 - Şube Bulunamadı</p>
            <p className="text-gray-500 mt-2">Aradığınız şubenin detayları mevcut değil veya silinmiş.</p>
            <button
                onClick={() => navigate('/home')}
                className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition"
            >
                Ana Sayfaya Dön
            </button>
        </div>
    );

    // Durum mesajı için Tailwind sınıfları
    const messageClass = statusMessage.type === 'success'
        ? 'bg-green-100 border-green-400 text-green-700'
        : 'bg-red-100 border-red-400 text-red-700';

    const modalMessage = modalAction.type === 'branch'
        ? `${branch?.name} şubesini kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`
        : modalAction.type === 'staff'
            ? `Bu personeli şubeden kaldırmak istediğinizden emin misiniz?`
            : '';

    return (
        <div className="flex justify-center items-start min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8">
            <ConfirmationModal
                isOpen={modalOpen}
                message={modalMessage}
                onConfirm={handleModalConfirm}
                onCancel={() => setModalOpen(false)}
            />

            <div className="w-full max-w-4xl mt-4 sm:mt-8 p-6 md:p-10 bg-white border border-gray-200 rounded-2xl shadow-2xl transition duration-500">
                {/* Durum Mesajı (Toast) */}
                {statusMessage.text && (
                    <div className={`p-4 mb-6 border-l-4 rounded-lg ${messageClass} flex justify-between items-center`} role="alert">
                        <div>
                            <p className="font-semibold">{statusMessage.type === 'success' ? 'Başarılı' : 'Hata'}</p>
                            <p className="text-sm">{statusMessage.text}</p>
                        </div>
                    </div>
                )}

                {/* BAŞLIK VE BUTONLAR (Responsive) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-4 border-b-accent pb-4 mb-6 space-y-3 sm:space-y-0">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight">
                        {editMode ? 'Şube Bilgilerini Düzenle' : branch.name}
                    </h2>
                    
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                        {!editMode ? (
                            <>
                                <button
                                    onClick={() => { setEditMode(true); setStatusMessage({ text: '', type: '' }); }}
                                    className={`w-full sm:w-auto bg-primary hover:bg-blue-950 text-white px-5 py-2 rounded-lg font-medium shadow-md transition duration-200 flex items-center justify-center`}
                                >
                                    <PencilSquareIcon className="h-5 w-5 mr-2" /> Düzenle
                                </button>
                                <button
                                    onClick={confirmDeleteBranch}
                                    className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-medium shadow-md transition duration-200 flex items-center justify-center"
                                >
                                    <TrashIcon className="h-5 w-5 mr-2" /> Şubeyi Sil
                                </button>
                            </>
                        ) : (
                            // Düzenleme modundayken butonlar
                            <>
                                <button
                                    type="button"
                                    onClick={() => { setEditMode(false); setFormData(branch); setStatusMessage({ text: '', type: '' }); }} // İptal ederken veriyi geri yükle
                                    className="w-full sm:w-auto bg-gray-300 hover:bg-gray-400 text-gray-800 px-5 py-2 rounded-lg font-medium transition duration-200 order-2 sm:order-1"
                                >
                                    İptal
                                </button>
                                <button
                                    type="submit"
                                    onClick={handleUpdate}
                                    className={`w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg font-medium transition duration-200 flex items-center justify-center order-1 sm:order-2 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" /> : <svg className="h-5 w-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.172l-3.536-3.536-1.414 1.414L9 19 21 7l-1.414-1.414z"/></svg>}
                                    {isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* İçerik / Düzenleme Formu */}
                {editMode ? (
                    <form onSubmit={handleUpdate} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                            <FormField
                                label="Şube Adı"
                                value={formData.name || ""}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                            <FormField
                                label="Telefon"
                                type="tel"
                                value={formData.phone || ""}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                isRequired={false}
                            />
                            <FormField
                                label="Şehir"
                                value={formData.city || ""}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            />
                            <FormField
                                label="İlçe"
                                value={formData.district || ""}
                                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                            />
                            <div className="md:col-span-2"> {/* Adres alanı 2 sütunu kaplasın */}
                                <FormField
                                    label="Açık Adres"
                                    value={formData.address || ""}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                />
                            </div>
                        </div>
                    </form>
                ) : (
                    <>
                        {/* Şube Bilgileri Gösterimi */}
                        <div className="text-gray-700 space-y-4 p-5 border border-gray-100 rounded-lg bg-gray-50 shadow-inner">
                            <h3 className="text-xl font-bold text-primary mb-2 border-b border-gray-200 pb-2">Şube Detayları</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div><strong>Şube Adı:</strong> <span className="font-semibold text-gray-900">{branch.name}</span></div>
                                <div><strong>Telefon:</strong> {branch.phone || "Belirtilmemiş"}</div>
                                <div><strong>Konum:</strong> {branch.district}, {branch.city}</div>
                            </div>
                            <div className="pt-2 border-t border-gray-200">
                                <strong>Adres:</strong> <span className="break-words">{branch.address}</span>
                            </div>
                        </div>

                        {/* Personeller Kartı (Responsive Liste) */}
                        <div className="mt-8 p-6 border border-gray-100 rounded-lg bg-white shadow-lg">
                            <h3 className="text-xl font-bold text-primary mb-4 border-b border-gray-200 pb-2 flex justify-between items-center">
                                <span>Personel Listesi ({staff.length})</span>
                                <button
                                    onClick={() => navigate('/add-staff')} // Personel Ekle sayfasına yönlendir
                                    className="bg-accent text-white px-3 py-1 text-sm rounded-lg shadow-md hover:bg-primary transition"
                                >
                                    + Personel Ekle
                                </button>
                            </h3>

                            {staff.length > 0 ? (
                                <ul className="space-y-2">
                                    {staff.map((person) => (
                                        <li
                                            key={person.id}
                                            // Mobil cihazlarda dikey hizalama, tablet ve üstü yatayda kalır
                                            className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-3 px-3 hover:bg-gray-50 transition duration-150 rounded-lg border border-gray-50"
                                        >
                                            <span className="flex flex-col mb-2 sm:mb-0">
                                                <span className="font-semibold text-gray-800 text-lg">
                                                    {person.first_name} {person.last_name}
                                                </span>
                                                <span className="text-gray-500 text-sm">
                                                    {person.role || "Pozisyon Belirtilmemiş"}
                                                </span>
                                            </span>
                                            <button
                                                onClick={() => confirmDeleteStaff(person.id)}
                                                className="text-red-600 hover:text-red-700 p-2 rounded-full hover:bg-red-100 transition duration-150 flex items-center text-sm font-medium border border-transparent hover:border-red-300"
                                                title="Personeli Şubeden Kaldır"
                                            >
                                                <TrashIcon className="h-5 w-5 mr-1" /> Kaldır
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500 italic p-3 bg-gray-50 rounded-lg">Bu şubede kayıtlı personel bulunmamaktadır.</p>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default BranchDetail;