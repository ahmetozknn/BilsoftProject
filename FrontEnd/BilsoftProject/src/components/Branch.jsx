import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

// --- Kurumsal Renkler ---
const PRIMARY_BLUE = "#003B95"; // Ana mavi renk
// ACCENT_ORANGE = "#F48220"

// Ortak Form Alanı Bileşeni (Responsive)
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

// Ortak Seçim Alanı Bileşeni (Responsive)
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
            style={{ '--tw-ring-color': PRIMARY_BLUE, '--tw-border-color': PRIMARY_BLUE, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%236B7280'%3E%3Cpath fill-rule='evenodd' d='M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z' clip-rule='evenodd' /%3E%3C/svg%3E")` , backgroundPosition: 'right 0.75rem center', backgroundSize: '1.5em 1.5em', backgroundRepeat: 'no-repeat'}}
        >
            <option value="" disabled={isRequired}>{placeholder}</option>
            {options}
        </select>
    </div>
);


const BranchCreate = () => {
    // const navigate = useNavigate(); // Bu ortamda router kullanılmadığı için yorum satırında bırakıldı.

    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [cityId, setCityId] = useState("");
    const [districtId, setDistrictId] = useState("");
    const [cities, setCities] = useState([]);
    const [districts, setDistricts] = useState([]);
    
    // UI State'leri
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isCitiesLoading, setIsCitiesLoading] = useState(true);
    const [isDistrictsLoading, setIsDistrictsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });

    // Mesajı gösteren ve 5 saniye sonra gizleyen fonksiyon
    const showStatus = (text, type = 'success') => {
        setStatusMessage({ text, type });
        setTimeout(() => {
            setStatusMessage({ text: '', type: '' });
        }, 5000); 
    };

    // 🔹 Şehirleri çek
    useEffect(() => {
        setIsCitiesLoading(true);
        // Not: Gerçek API yolu "/api/turkey/cities/" olarak varsayılıyor
        axios.get("/api/turkey/cities/")
            .then(res => {
                setCities(Array.isArray(res.data) ? res.data : []);
            })
            .catch(err => {
                console.error("Cities fetch error:", err);
                showStatus("İl listesi yüklenemedi.", 'error');
            })
            .finally(() => {
                setIsCitiesLoading(false);
            });
    }, []);

    // 🔹 İlçeleri çek (şehir seçildiğinde)
    useEffect(() => {
        if (!cityId) {
            setDistricts([]);
            setDistrictId("");
            return;
        }

        setIsDistrictsLoading(true);
        // Not: Gerçek API yolu `/api/turkey/districts/?city_id=${cityId}` olarak varsayılıyor
        axios.get(`/api/turkey/districts/?city_id=${cityId}`)
            .then(res => {
                setDistricts(Array.isArray(res.data) ? res.data : []);
            })
            .catch(err => {
                console.error("Districts fetch error:", err);
                showStatus("İlçe listesi yüklenemedi.", 'error');
            })
            .finally(() => {
                setIsDistrictsLoading(false);
            });
    }, [cityId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        setIsSubmitting(true);
        setStatusMessage({ text: '', type: '' }); // Önceki mesajı temizle

        const selectedCity = cities.find(c => String(c.sehir_id) === cityId)?.sehir_adi || "";
        const selectedDistrict = districts.find(d => String(d.ilce_id) === districtId)?.ilce_adi || "";

        const token = localStorage.getItem("access_token"); 
        if (!token) {
            showStatus("Yetkilendirme hatası: Giriş yapınız.", 'error');
            setIsSubmitting(false);
            return;
        }

        try {
            await axios.post("http://127.0.0.1:8000/api/branches/create/", {
                name,
                address,
                phone,
                city: selectedCity,
                district: selectedDistrict
            }, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            showStatus("Şube başarıyla oluşturuldu!");
            
            // Formu temizle
            setName(""); setAddress(""); setPhone(""); setCityId(""); setDistrictId("");
            setDistricts([]);
            // navigate("/branches"); // Router navigasyonu burada olurdu

        } catch (err) {
            console.error("🚨 Şube ekleme hatası:", err.response?.data || err);
            
            let errorMessage = "Şube eklenirken bir hata oluştu. Lütfen bilgileri kontrol edin.";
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

    // Şehir seçenekleri
    const cityOptions = isCitiesLoading ? (
        <option disabled>İller Yükleniyor...</option>
    ) : (
        cities.map(c => (
            <option key={c.sehir_id} value={String(c.sehir_id)}>
                {c.sehir_adi}
            </option>
        ))
    );

    // İlçe seçenekleri
    const districtOptions = isDistrictsLoading ? (
        <option disabled>İlçeler Yükleniyor...</option>
    ) : (
        districts.map(d => (
            <option key={d.ilce_id} value={String(d.ilce_id)}>
                {d.ilce_adi}
            </option>
        ))
    );

    return (
        // Responsive ana kapsayıcı
        <div className="flex justify-center items-start min-h-screen bg-gray-100 p-4 sm:p-8">
            <div className="w-full max-w-xl p-6 sm:p-8 bg-white border border-gray-200 rounded-2xl shadow-2xl transition duration-500 mt-4 sm:mt-10">
                
                {/* Başlık */}
                <h2 className="text-center text-2xl sm:text-3xl font-extrabold text-primary mb-2 tracking-tight">
                    Yeni Şube Kaydı
                </h2>
                <p className="text-center text-sm text-gray-500 mb-6 border-b pb-4">
                    Şirketinizin yeni şube bilgilerini girin.
                </p>

                {/* Durum Mesajı (Toast) */}
                {statusMessage.text && (
                    <div className={`p-4 mb-6 border-l-4 rounded-lg ${messageClass}`} role="alert">
                        <p className="font-semibold">{statusMessage.type === 'success' ? 'Başarılı' : 'Hata'}</p>
                        <p className="text-sm">{statusMessage.text}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    
                    {/* Şube Adı */}
                    <FormField
                        label="Şube İsmi"
                        placeholder="Örn: Ankara Merkez Şube"
                        value={name}
                        onChange={e => setName(e.target.value)}
                    />
                    
                    {/* Telefon Numarası */}
                    <FormField
                        label="Telefon Numarası"
                        type="tel" 
                        placeholder="(5xx) xxx xx xx"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        isRequired={false} 
                    />

                    {/* KONUM SEÇİM GRUBU (Responsive Grid) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField
                            label="İl Seçiniz"
                            value={cityId}
                            onChange={e => { setCityId(e.target.value); setDistrictId(""); }}
                            placeholder={isCitiesLoading ? "İller Yükleniyor..." : "İl Seçiniz"}
                            options={cityOptions}
                            isRequired={true}
                            disabled={isCitiesLoading}
                        />

                        <SelectField
                            label="İlçe Seçiniz"
                            value={districtId}
                            onChange={e => setDistrictId(e.target.value)}
                            placeholder={isDistrictsLoading ? "İlçeler Yükleniyor..." : "İlçe Seçiniz"}
                            options={districtOptions}
                            isRequired={true}
                            disabled={!cityId || districts.length === 0 || isDistrictsLoading}
                        />
                    </div>
                    
                    {/* Açık Adres (Full Genişlik) */}
                    <FormField
                        label="Açık Adres"
                        placeholder="Cadde, sokak, no, daire bilgileri"
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        type="text"
                    />

                    {/* Kaydet Butonu - Accent Orange (#F48220) */}
                    <button
                        type="submit"
                        className={`mt-4 w-full py-3 text-lg font-semibold text-white rounded-lg shadow-xl
                                    ${isSubmitting 
                                        ? 'bg-accent/70 cursor-not-allowed'
                                        : 'bg-accent hover:bg-[#d4701c] transition duration-200'}
                                    focus:outline-none focus:ring-4 focus:ring-accent focus:ring-opacity-50`}
                        disabled={isSubmitting}
                        style={{'--tw-bg-opacity': isSubmitting ? '0.7' : '1', backgroundColor: isSubmitting ? '#F48220' : '#F48220'}}
                    >
                        {isSubmitting ? (
                            <span className="flex items-center justify-center">
                                <ArrowPathIcon className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                                Şube Ekleniyor...
                            </span>
                        ) : (
                            'Şubeyi Kaydet'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default BranchCreate;