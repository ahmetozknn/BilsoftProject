import React, { useState, useEffect } from "react";
import axios from "axios";
import { auth } from "../firebase";
import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth";
import { ArrowPathIcon } from "@heroicons/react/24/outline"; // Loading ikonu için

// Form alanları için ortak bir bileşen kullanarak kodu temizliyoruz.
const FormField = ({ label, type = "text", value, onChange, placeholder, isRequired = true }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            required={isRequired}
            // Responsive input padding (py-3) ve fokus stilleri
            className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm 
                       focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-150 text-gray-800"
        />
    </div>
);

// Seçim alanları için ortak bileşen (Responsive)
const SelectField = ({ label, value, onChange, options, placeholder, isRequired = true, disabled = false }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <select
            value={value}
            onChange={onChange}
            required={isRequired}
            disabled={disabled}
            // Responsive select padding (py-3) ve fokus stilleri
            className={`w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm appearance-none
                       focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition duration-150 text-gray-800
                       ${!value || disabled ? 'text-gray-400 bg-gray-100' : 'text-gray-800'} bg-white cursor-pointer`}
        >
            <option value="" disabled={isRequired}>{placeholder}</option>
            {options}
        </select>
    </div>
);


function Register() {
    const [isCompanyMode, setIsCompanyMode] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [companies, setCompanies] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        email: "",
        password: "",
        confirmPassword: "",
        companyName: "",
        taxId: "",
        company: "",
    });

    // Hata/Başarı Mesajlarını göstermek için tek fonksiyon
    const showStatus = (text, type = 'error') => {
        if (type === 'success') {
            setSuccessMessage(text);
            setErrorMessage("");
        } else {
            setErrorMessage(text);
            setSuccessMessage("");
        }
        setTimeout(() => {
            setErrorMessage("");
            setSuccessMessage("");
        }, 8000);
    };

    useEffect(() => {
        axios
            .get("http://127.0.0.1:8000/api/companies/")
            .then((res) => setCompanies(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error("Firma listesi alınamadı:", err));
    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setErrorMessage("");
        setSuccessMessage("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        if (formData.password !== formData.confirmPassword) {
            showStatus("Şifreler eşleşmiyor! Lütfen kontrol edin.", 'error');
            setIsSubmitting(false);
            return;
        }

        if (!formData.email && !isCompanyMode) { // Kurumsal kayıt için email zorunlu değil (API'ye göre)
            showStatus("Lütfen bir e-posta adresi girin!", 'error');
            setIsSubmitting(false);
            return;
        }
        
        const emailToUse = isCompanyMode ? `${formData.companyName.toLowerCase().replace(/\s/g, '_')}@temp.${Math.random().toString(36).substring(2, 7)}.com` : formData.email;
        

        try {
            // 🔹 Firebase kullanıcı oluştur
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                emailToUse, // Firebase'e email veya geçici email gönder
                formData.password
            );

            // 🔹 Firebase doğrulama maili gönder (Sadece Bireysel için mantıklı)
            if (!isCompanyMode) {
                await sendEmailVerification(userCredential.user);
            }

            // 🔹 Django tarafında kullanıcıyı kaydet
            const url = isCompanyMode
                ? "http://127.0.0.1:8000/api/company-register/"
                : "http://127.0.0.1:8000/api/register/";

            const payload = isCompanyMode
                ? {
                    username: formData.companyName.toLowerCase().replace(/\s/g, '_'),
                    name: formData.companyName,
                    tax_number: formData.taxId,
                    password: formData.password,
                  }
                : {
                    email: formData.email,
                    password: formData.password,
                    company: formData.company || null,
                  };

            await axios.post(url, payload);

            showStatus(
                "Kayıt başarılı! Lütfen e-posta adresinize gönderilen doğrulama linkine tıklayın.", 'success'
            );
            
            // Formu temizle
            setFormData({
                email: "",
                password: "",
                confirmPassword: "",
                companyName: "",
                taxId: "",
                company: "",
            });

        } catch (error) {
            console.error(error);
            let msg = "Kayıt sırasında bir hata oluştu.";

            if (error.code === "auth/email-already-in-use") {
                msg = "Bu e-posta adresi zaten kayıtlı.";
            } else if (error.code === "auth/invalid-email") {
                msg = "Geçersiz e-posta adresi.";
            } else if (error.code === "auth/weak-password") {
                msg = "Şifre en az 6 karakter olmalı.";
            } else if (error.response && error.response.data?.error) {
                msg = error.response.data.error;
            }
            showStatus(msg, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4 sm:p-8">
            <div className="w-full max-w-md p-6 sm:p-8 bg-white shadow-2xl rounded-2xl border-t-8 border-accent transition duration-500">
                <h2 className="text-primary text-3xl font-extrabold text-center mb-6 tracking-tight">
                    {isCompanyMode ? "Kurumsal Kayıt" : "Bireysel Kayıt"}
                </h2>

                {/* Mod seçimi (Responsive Buton Grubu) */}
                <div className="flex flex-col sm:flex-row justify-center gap-3 mb-6">
                    <button
                        type="button"
                        onClick={() => {
                            setIsCompanyMode(false);
                            showStatus("", 'error');
                        }}
                        className={`flex-1 px-4 py-2 font-semibold rounded-lg transition duration-150 text-sm ${
                            !isCompanyMode
                                ? "bg-primary text-white shadow-md"
                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                            }`}
                    >
                        Bireysel
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setIsCompanyMode(true);
                            showStatus("", 'error');
                        }}
                        className={`flex-1 px-4 py-2 font-semibold rounded-lg transition duration-150 text-sm ${
                            isCompanyMode
                                ? "bg-primary text-white shadow-md"
                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                            }`}
                    >
                        Kurumsal (Firma)
                    </button>
                </div>

                {/* Hata/Başarı Mesajları */}
                {(errorMessage || successMessage) && (
                    <div className={`p-3 mb-4 border-l-4 rounded-lg shadow-sm ${
                            errorMessage ? 'bg-red-100 border-red-400 text-red-700' : 'bg-green-100 border-green-400 text-green-700'
                        } font-medium text-sm`}>
                        {errorMessage || successMessage}
                    </div>
                )}


                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* BİREYSEL KAYIT FORMU */}
                    {!isCompanyMode && (
                        <>
                            <FormField
                                label="E-posta Adresi"
                                type="email"
                                name="email"
                                placeholder="örnek@bilsoft.com"
                                value={formData.email}
                                onChange={handleInputChange}
                            />

                            <SelectField
                                label="Firma Seç (Zorunlu)"
                                value={formData.company}
                                onChange={handleInputChange}
                                name="company"
                                placeholder="Bağlanacağınız firmayı seçiniz"
                                options={companies.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            />
                        </>
                    )}

                    {/* KURUMSAL KAYIT FORMU */}
                    {isCompanyMode && (
                        <>
                            <FormField
                                label="Firma Adı"
                                type="text"
                                name="companyName"
                                placeholder="Bilsoft A.Ş."
                                value={formData.companyName}
                                onChange={handleInputChange}
                            />
                            <FormField
                                label="Vergi Numarası"
                                type="text"
                                name="taxId"
                                placeholder="1234567890"
                                value={formData.taxId}
                                onChange={handleInputChange}
                            />
                        </>
                    )}

                    {/* ŞİFRE GRUBU (Tüm modlarda ortak) */}
                    <FormField
                        label="Şifre"
                        type="password"
                        name="password"
                        placeholder="Şifrenizi Girin"
                        value={formData.password}
                        onChange={handleInputChange}
                    />

                    <FormField
                        label="Şifre Tekrarı"
                        type="password"
                        name="confirmPassword"
                        placeholder="Şifrenizi Tekrar Girin"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                    />

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full py-3 mt-8 text-lg font-semibold text-white rounded-lg shadow-xl transition duration-200 ease-in-out flex items-center justify-center space-x-2 
                            ${isSubmitting ? 'bg-accent/70 cursor-not-allowed' : 'bg-accent hover:bg-[#d4701c]'}
                        `}
                        style={{backgroundColor: isSubmitting ? '#F48220' : '#F48220', '--tw-bg-opacity': isSubmitting ? '0.7' : '1'}}
                    >
                        {isSubmitting ? (
                            <>
                                <ArrowPathIcon className="animate-spin h-5 w-5" />
                                <span>Kayıt Yapılıyor...</span>
                            </>
                        ) : (
                            <span>Kayıt Ol ({isCompanyMode ? "Kurumsal" : "Bireysel"})</span>
                        )}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm border-t pt-4">
                    <p className="mt-3 text-gray-600">
                        Zaten hesabın var mı?
                        <a
                            href="/login"
                            className="font-medium text-primary hover:text-accent ml-1 transition duration-150"
                        >
                            Giriş Yap
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Register;