import React, { useState, useEffect } from "react";
import axios from "axios";
import { ArrowPathIcon, XMarkIcon } from "@heroicons/react/24/outline"; 

// --- Kurumsal Renkler ---
const PRIMARY_BLUE = "#003B95"; // Ana mavi renk
const ACCENT_ORANGE = "#F48220"; // Vurgu turuncu renk

// =========================================================
// 1. ORTAK FORM ALANI (Responsive)
// =========================================================
const FormField = ({ label, type = "text", value, onChange, placeholder, isRequired = true }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            required={isRequired}
            // Responsive input padding ve fokus stilleri
            className={`w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm
                       focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition duration-150 text-gray-800`}
            style={{ '--tw-ring-color': PRIMARY_BLUE, '--tw-border-color': PRIMARY_BLUE }}
        />
    </div>
);

// =========================================================
// 2. ORTAK SEÇİM ALANI (Responsive)
// =========================================================
const SelectField = ({ label, value, onChange, options, placeholder, isRequired = true, disabled = false }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <select
            value={value}
            onChange={onChange}
            required={isRequired}
            disabled={disabled}
            // Responsive select padding ve fokus stilleri
            className={`w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm appearance-none
                       focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition duration-150
                       ${!value || disabled ? 'text-gray-400 bg-gray-100 cursor-not-allowed' : 'text-gray-800 bg-white cursor-pointer'}`}
            style={{ '--tw-ring-color': PRIMARY_BLUE, '--tw-border-color': PRIMARY_BLUE, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%236B7280'%3E%3Cpath fill-rule='evenodd' d='M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z' clip-rule='evenodd' /%3E%3C/svg%3E")`, backgroundPosition: 'right 0.75rem center', backgroundSize: '1.5em 1.5em', backgroundRepeat: 'no-repeat'}}
        >
            <option value="" disabled={isRequired}>{placeholder}</option>
            {options}
        </select>
    </div>
);

// =========================================================
// 3. ADD STAFF COMPONENT (Main Logic)
// =========================================================
function AddStaff() {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("");
    const [branchId, setBranchId] = useState("");
    const [branches, setBranches] = useState([]);
    const [isLoading, setIsLoading] = useState(true); 
    const [isSubmitting, setIsSubmitting] = useState(false); 
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' }); 

    const token = localStorage.getItem("access_token");
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const companyId = user?.companyId; 
    
    const showStatus = (text, type = 'success') => {
        setStatusMessage({ text, type });
        setTimeout(() => {
            setStatusMessage({ text: '', type: '' });
        }, 5000); 
    };

    useEffect(() => {
        if (!token || !companyId) {
            setIsLoading(false);
            return;
        }

        const fetchBranches = async () => {
            try {
                const res = await axios.get(
                    `http://127.0.0.1:8000/api/branches/?company_id=${companyId}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                const data = Array.isArray(res.data)
                    ? res.data
                    : res.data.results || [];
                setBranches(data);
            } catch (err) {
                console.error("🚨 Şube çekme hatası:", err);
                showStatus("Şubeler yüklenirken hata oluştu.", 'error');
            } finally {
                setIsLoading(false);
            }
        };

        fetchBranches();
    }, [token, companyId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!companyId) {
            showStatus("Firma ID'si bulunamadı. Lütfen tekrar giriş yapın.", 'error');
            return;
        }

        setIsSubmitting(true);
        setStatusMessage({ text: '', type: '' });

        try {
            await axios.post(
                "http://127.0.0.1:8000/api/company-users/",
                {
                    first_name: firstName,
                    last_name: lastName,
                    email,
                    password, 
                    role,
                    branch: branchId ? parseInt(branchId) : null, 
                    company: companyId,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            showStatus("Personel başarıyla eklendi!");
            
            // Formu temizle
            setFirstName(""); setLastName(""); setEmail(""); setPassword(""); setRole(""); setBranchId("");

        } catch (err) {
            console.error("🚨 Personel ekleme hatası:", err.response?.data || err);
            
            let errorMessage = "Personel eklenirken bir hata oluştu. Lütfen bilgileri kontrol edin.";
            const errorData = err.response?.data;

            if (errorData) {
                const firstKey = Object.keys(errorData)[0];
                if (firstKey) {
                    const errorDetail = Array.isArray(errorData[firstKey]) ? errorData[firstKey][0] : errorData[firstKey];
                    errorMessage = `${firstKey.charAt(0).toUpperCase() + firstKey.slice(1).replace(/_/g, ' ')} Hatası: ${errorDetail}`;
                } else if (errorData.detail) {
                    errorMessage = errorData.detail;
                }
            }
            showStatus(errorMessage, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // Durum mesajı için Tailwind sınıfları
    const messageClass = statusMessage.type === 'success'
        ? 'bg-green-100 border-green-400 text-green-700'
        : 'bg-red-100 border-red-400 text-red-700';
    
    const roleOptions = [
        { value: "staff", label: "Personel" },
        { value: "manager", label: "Şube Müdürü" },
        { value: "admin", label: "Admin" },
    ];
    
    // Şubeler yüklenirken bekleme durumu
    if (isLoading) {
        return (
             <div className="flex justify-center items-center min-h-screen bg-gray-100">
                <div className="flex items-center space-x-2 text-primary font-medium text-lg">
                    <ArrowPathIcon className="animate-spin h-6 w-6 text-primary" />
                    <span>Şubeler yükleniyor...</span>
                </div>
            </div>
        );
    }

    return (
     
        <div className="flex justify-center items-start min-h-screen bg-gray-100 p-4 sm:p-8">
            <div className="w-full max-w-xl p-6 sm:p-8 bg-white border border-gray-200 rounded-2xl shadow-2xl transition duration-500 mt-4 sm:mt-10">
                
                {/* Başlık */}
                <h2 className="text-center text-2xl sm:text-3xl font-extrabold text-primary mb-2 tracking-tight">
                    Yeni Personel Kaydı
                </h2>
                <p className="text-center text-sm text-gray-500 mb-6 border-b pb-4">
                    Şirketiniz için yeni bir kullanıcı ve yetki tanımlayın.
                </p>

                {/* Durum Mesajı (Toast) */}
                {statusMessage.text && (
                    <div className={`p-4 mb-6 border-l-4 rounded-lg ${messageClass}`} role="alert">
                        <p className="font-semibold">{statusMessage.type === 'success' ? 'Başarılı' : 'Hata'}</p>
                        <p className="text-sm">{statusMessage.text}</p>
                    </div>
                )}
                
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    
                    {/* İSİM VE SOYİSİM GRUBU (Responsive Grid) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                            label="Adı"
                            placeholder="İsim"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                        />
                        <FormField
                            label="Soyadı"
                            placeholder="Soyisim"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                        />
                    </div>

                    <FormField
                        label="E-posta Adresi"
                        type="email"
                        placeholder="kullanici@firmaadi.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <FormField
                        label="Şifre"
                        type="password"
                        placeholder="Güçlü bir şifre girin"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    {/* ROL VE ŞUBE GRUBU (Responsive Grid) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField
                            label="Rol"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            placeholder="Bir Rol Seçin"
                            options={roleOptions.map(r => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                        />
                        <SelectField
                            label="Şube"
                            value={branchId}
                            onChange={(e) => setBranchId(e.target.value)}
                            placeholder={isLoading ? "Şubeler Yükleniyor..." : "Şube Seçin (Opsiyonel)"}
                            isRequired={false} 
                            disabled={isLoading || branches.length === 0}
                            options={branches.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name} ({b.city})
                                </option>
                            ))}
                        />
                    </div>
                    
                    {/* Kaydet Butonu - Accent Orange (#F48220) */}
                    <button
                        type="submit"
                        className={`mt-4 w-full py-3 text-lg font-semibold text-white rounded-lg shadow-xl
                                   ${isSubmitting 
                                        ? 'bg-accent/70 cursor-not-allowed'
                                        : 'bg-accent hover:bg-[#d4701c] transition duration-200'}
                                   focus:outline-none focus:ring-4 focus:ring-accent focus:ring-opacity-50`}
                        disabled={isSubmitting}
                        style={{'--tw-bg-opacity': isSubmitting ? '0.7' : '1', backgroundColor: ACCENT_ORANGE}}
                    >
                        {isSubmitting ? (
                            <span className="flex items-center justify-center">
                                <ArrowPathIcon className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                                Personel Ekleniyor...
                            </span>
                        ) : (
                            'Personeli Kaydet'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default AddStaff;