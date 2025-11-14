import React, { useState, useEffect } from "react";
import axios from "axios";
import { ArrowPathIcon, PencilSquareIcon, CheckIcon, XMarkIcon as CloseIcon } from "@heroicons/react/24/outline";

// 🌟 EditableProfileField Bileşeni (Responsive)
const EditableProfileField = ({ label, value, name, type = "text", isEditing, onChange }) => (
  // Küçük ekranlarda dikey (col), tablet ve üzerinde yatay (row) hizalama
  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 py-3 transition-all duration-300">
    {/* Etiket: Mobilde üstte */}
    <span className="text-sm font-medium text-gray-500 mb-1 sm:mb-0 w-full sm:w-1/3">
      {label}
    </span>
    {/* Değer / Input Alanı: Mobilde altta, tam genişlikte */}
    {isEditing ? (
      <input
        type={type}
        name={name}
        value={value || ""}
        onChange={onChange}
        // Input styling'i güncellendi
        className="w-full sm:w-2/3 px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-primary/50 focus:border-primary transition duration-150 text-gray-800 text-base"
        disabled={name === 'email' && !isEditing} // Email sadece düzenleme modunda güncellensin
      />
    ) : (
      <span className="text-base font-semibold text-gray-800 text-left sm:text-right w-full sm:w-2/3 break-words">
        {value || "Belirtilmemiş"}
      </span>
    )}
  </div>
);

function Profile() {
  const [profileData, setProfileData] = useState(null);
  const [isCompany, setIsCompany] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editableData, setEditableData] = useState({});
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ text: "", type: "" });

  // Profil verilerini çek
  useEffect(() => {
  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return console.warn("Token bulunamadı!");

      const res = await axios.get("http://127.0.0.1:8000/api/profile/", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const { data, type } = res.data;

      // personel ise name'i first_name + last_name ayır
      let editable = { ...data };
      if (type === "bireysel" && data.name) {
        const parts = data.name.split(" ");
        editable.first_name = parts[0];
        editable.last_name = parts.slice(1).join(" ") || "";
      }

      setProfileData(data);
      setEditableData(editable);
      setIsCompany(type === "firma");
    } catch (err) {
      console.error("Profil yükleme hatası:", err);
      setStatus({ text: "Profil bilgileri yüklenemedi.", type: "error" });
    } finally {
      setLoading(false);
    }
  };
  fetchProfile();
}, []);

  // Input değişikliklerini yönet
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditableData((prev) => ({ ...prev, [name]: value }));
  };

  // Profili kaydet
  const handleSave = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      
      // API'ye gönderilecek URL ve Veri
      const url = isCompany
        ? `http://127.0.0.1:8000/api/company-profile-update/${profileData.id}/`
        : `http://127.0.0.1:8000/api/user-profile-update/${profileData.id}/`;

      const dataToSend = isCompany
        ? { ...editableData, email: editableData.email || profileData.email }
        : {
            first_name: editableData.first_name || profileData.first_name,
            last_name: editableData.last_name || profileData.last_name,
            email: editableData.email || profileData.email,
            city: editableData.city || profileData.city,
            district: editableData.district || profileData.district,
            address: editableData.address || profileData.address,
            phone_number: editableData.phone_number || profileData.phone_number,
          };

      const res = await axios.put(url, dataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setProfileData(res.data.data);
      setEditableData(res.data.data);
      setStatus({ text: "Profil başarıyla güncellendi!", type: "success" });
      setIsEditing(false);
    } catch (err) {
      console.error("Profil güncelleme hatası:", err.response?.data || err);
      // Hata mesajını daha anlaşılır hale getirelim
      const errorMsg = err.response?.data?.detail || err.response?.data?.email?.[0] || "Profil güncellenirken bir hata oluştu.";
      setStatus({ text: errorMsg, type: "error" });
    } finally {
      setLoading(false);
      setTimeout(() => setStatus({ text: "", type: "" }), 3000);
    }
  };

  // Yükleme Durumu (Responsive Spinner)
  if (loading && !profileData) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="flex items-center space-x-3 bg-white p-6 rounded-xl shadow-lg">
          <ArrowPathIcon className="animate-spin h-6 w-6 text-primary" />
          <p className="text-lg font-medium text-gray-600">Profil yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!profileData)
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-600 font-bold bg-red-50 p-4 rounded-lg shadow">
          Profil bulunamadı. Lütfen giriş yaptığınızdan emin olun.
        </p>
      </div>
    );

  const msgClass =
    status.type === "success"
      ? "bg-green-100 border-green-400 text-green-700"
      : "bg-red-100 border-red-400 text-red-700";

  return (
    // Responsive Ana Kapsayıcı
    <div className="flex justify-center bg-gray-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-3xl bg-white shadow-2xl rounded-2xl p-6 md:p-10 border-t-8 border-primary transition duration-500">
        <h2 className="text-3xl font-extrabold text-primary text-center mb-8">
          {isCompany ? "Kurumsal Profil" : "Bireysel Profil"} Bilgileri
        </h2>

        {/* Bildirim Alanı (Responsive) */}
        {status.text && (
          <div className={`p-4 mb-6 border-l-4 rounded-lg ${msgClass} flex justify-between items-center`} role="alert">
            <div>
              <p className="font-bold">{status.type === "success" ? "Başarılı" : "Hata"}</p>
              <p className="text-sm">{status.text}</p>
            </div>
            <button onClick={() => setStatus({ text: "", type: "" })} className="text-lg opacity-75 hover:opacity-100 transition">
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="space-y-3 md:space-y-4">
          {/* Email her iki tip için de editable */}
          <EditableProfileField
            label="E-posta"
            name="email"
            value={editableData.email}
            isEditing={isEditing}
            onChange={handleInputChange}
            type="email"
          />

          {/* Dinamik Alanlar (isCompany'ye göre değişir) */}
          {!isCompany ? (
            <>
              <EditableProfileField label="Ad" name="first_name" value={editableData.first_name} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="Soyad" name="last_name" value={editableData.last_name} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="Telefon" name="phone_number" value={editableData.phone_number} isEditing={isEditing} onChange={handleInputChange} type="tel" />
              <EditableProfileField label="Şehir" name="city" value={editableData.city} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="İlçe" name="district" value={editableData.district} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="Adres" name="address" value={editableData.address} isEditing={isEditing} onChange={handleInputChange} />
            </>
          ) : (
            <>
              <EditableProfileField label="Firma Adı" name="name" value={editableData.name} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="Vergi No" name="tax_number" value={editableData.tax_number} isEditing={isEditing} onChange={handleInputChange} />
              <EditableProfileField label="Telefon" name="phone" value={editableData.phone} isEditing={isEditing} onChange={handleInputChange} type="tel" />
              <EditableProfileField label="Adres" name="address" value={editableData.address} isEditing={isEditing} onChange={handleInputChange} />
            </>
          )}
        </div>

        {/* Aksiyon Butonları (Responsive Düzenleme) */}
        <div className="mt-10 flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 border-t pt-4">
          {isEditing ? (
            <>
              <button
                onClick={() => {
                  setEditableData(profileData); // Veriyi sıfırla
                  setIsEditing(false);
                }}
                className="w-full sm:w-auto px-5 py-2 bg-gray-200 text-gray-800 rounded-lg shadow-md hover:bg-gray-300 transition duration-150 order-2 sm:order-1"
                disabled={loading}
              >
                İptal
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="w-full sm:w-auto px-5 py-2 bg-accent text-white rounded-lg shadow-lg hover:bg-primary transition duration-150 font-semibold flex items-center justify-center space-x-2 order-1 sm:order-2"
              >
                {loading ? (
                  <>
                    <ArrowPathIcon className="animate-spin h-5 w-5" />
                    <span>Kaydediliyor...</span>
                  </>
                ) : (
                  <>
                    <CheckIcon className="h-5 w-5" />
                    <span>Kaydet</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto px-6 py-3 bg-accent text-white rounded-lg shadow-lg hover:bg-primary transition duration-300 font-bold flex items-center justify-center space-x-2"
            >
              <PencilSquareIcon className="h-5 w-5" />
              <span>Profili Düzenle</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;