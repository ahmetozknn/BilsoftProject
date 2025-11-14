import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

const PRIMARY_BLUE = "#003B95";
const ACCENT_ORANGE = "#F48220";

function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const oobCode = searchParams.get("oobCode"); // Linkten gelen kod

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔹 E-posta girerken basit kontrol
  const handleEmailChange = (e) => setEmail(e.target.value);

  // 🔹 Form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      if (oobCode) {
        // Yeni şifre belirleme
        if (!newPassword || newPassword.length < 6) {
          setError("Şifre en az 6 karakter olmalı");
          setIsSubmitting(false);
          return;
        }

        const res = await fetch("http://127.0.0.1:8000/api/reset-password/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ oob_code: oobCode, new_password: newPassword }),
        });

        const data = await res.json();

        if (res.ok) {
          setMessage(data.message);
        } else {
          setError(data.error || "Şifre güncellenemedi");
        }
      } else {
        // Şifre sıfırlama linki gönder
        if (!email) {
          setError("E-posta gerekli");
          setIsSubmitting(false);
          return;
        }

        const res = await fetch("http://127.0.0.1:8000/api/request-reset-password/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });

        const data = await res.json();

        if (res.ok) {
          setMessage(
            "Şifre sıfırlama linki e-posta adresinize gönderildi. (Kod: " +
              data.oob_code +
              ")"
          );
        } else {
          setError(data.error || "İşlem başarısız oldu");
        }
      }
    } catch (err) {
      setError("Sunucu hatası. Tekrar deneyin.");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <div className="w-full max-w-md p-6 sm:p-8 bg-white shadow-2xl rounded-2xl border-t-8 border-accent transform transition duration-500">
        <h2 className="text-3xl font-extrabold text-center text-primary mb-6">
          {oobCode ? "Yeni Şifre Belirle" : "Şifremi Unuttum"}
        </h2>

        {error && (
          <p className="text-red-700 text-center font-semibold mb-4 bg-red-100 p-2 rounded-lg border border-red-300">
            {error}
          </p>
        )}
        {message && (
          <p className="text-green-700 text-center font-semibold mb-4 bg-green-100 p-2 rounded-lg border border-green-300">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!oobCode && (
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                E-posta Adresi
              </label>
              <input
                type="email"
                id="email"
                placeholder="örnek@bilsoft.com"
                value={email}
                onChange={handleEmailChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
              />
            </div>
          )}

          {oobCode && (
            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Yeni Şifre
              </label>
              <input
                type="password"
                id="newPassword"
                placeholder="Yeni şifrenizi girin"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 mt-4 text-lg font-semibold text-white rounded-lg shadow-md transition duration-200 ease-in-out flex items-center justify-center space-x-2 ${
              isSubmitting
                ? "bg-accent/70 cursor-not-allowed"
                : "bg-accent hover:bg-red-700"
            }`}
          >
            {isSubmitting ? (
              <>
                <ArrowPathIcon className="animate-spin h-5 w-5" />
                <span>{oobCode ? "Güncelleniyor..." : "Gönderiliyor..."}</span>
              </>
            ) : (
              <span>{oobCode ? "Şifreyi Güncelle" : "Şifre Sıfırlama Linki Gönder"}</span>
            )}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Hatırladın mı?{" "}
          <a
            href="/login"
            className="text-primary font-medium hover:text-accent transition duration-150"
          >
            Giriş Yap
          </a>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
