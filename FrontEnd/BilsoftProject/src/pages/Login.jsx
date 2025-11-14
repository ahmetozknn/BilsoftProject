import React, { useState } from "react";
import axios from "axios";
import { useNavigate ,Link } from "react-router-dom";
import { auth, googleProvider } from "../firebase";
import { signInWithPopup ,signInWithEmailAndPassword} from "firebase/auth";
import { FcGoogle } from "react-icons/fc"; // Google logosu
import { ArrowPathIcon } from "@heroicons/react/24/outline"; // Loading ikonu için

// --- Kurumsal Renkler (Tailwind'de tanımlı varsayılıyor) ---
const PRIMARY_BLUE = "#003B95";
const ACCENT_ORANGE = "#F48220";

function Login({ setUser }) {
  const [mode, setMode] = useState("bireysel"); // bireysel / firma / companyUser
  const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    companyName: "",
    passwordCompany: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);


  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMessage("");
  };

  // Google ile giriş (sadece bireysel)
  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const token = await user.getIdToken();

      const response = await axios.post("http://127.0.0.1:8000/api/google-login/", {
        token: token,
      });

      localStorage.setItem("access_token", response.data.access);
      if (response.data.refresh) {
        localStorage.setItem("refresh_token", response.data.refresh);
      }
      localStorage.setItem("userType", "bireysel");

      setUser({
        type: "bireysel",
        id: response.data.user_id,
        name: response.data.name,
      });

      navigate("/home");
    } catch (error) {
      console.error("Google Sign-In Hatası:", error);
      setErrorMessage("Google ile giriş başarısız oldu.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    let url = "";
    let payload = {};

    if (mode === "bireysel") {
      url = "http://127.0.0.1:8000/api/login/";
      payload = {
        email: formData.email,
        password: formData.password,
      };
    } else if (mode === "firma") {
      url = "http://127.0.0.1:8000/api/company-login/";
      payload = {
        username: formData.companyName.toLowerCase().replace(" ", "_"),
        password: formData.passwordCompany,
      };
    } else if (mode === "companyUser") {
      url = "http://127.0.0.1:8000/api/company-users-login/";
      payload = {
        email: formData.email,
        password: formData.password,
      };
    }

    try {
      const response = await axios.post(url, payload);

      localStorage.setItem("access_token", response.data.access);
      if (response.data.refresh) {
        localStorage.setItem("refresh_token", response.data.refresh);
      }

      if (mode === "bireysel") {
  localStorage.setItem("userType", "bireysel");

  const newUser = {
    type: "bireysel",
    id: response.data.user_id,
    name: `${response.data.first_name || ""} ${response.data.last_name || ""}`.trim(),
    company: response.data.company || null,
    company_name: response.data.company_name || "",
  };

  setUser(newUser);
  localStorage.setItem("user", JSON.stringify(newUser));
      } else if (mode === "firma") {
        localStorage.setItem("userType", "firma");
        const newUser = {
          type: "firma",
          companyId: response.data.company_id,
          name: response.data.company_name,
        };
        setUser(newUser);
        localStorage.setItem("user", JSON.stringify(newUser));
      } else if (mode === "companyUser") {
        localStorage.setItem("userType", "companyUser");
        const newUser = {
          type: "companyUser",
          userId: response.data.user_id,
          name: response.data.name,
          companyId: response.data.companyId,
          branchId: response.data.branchId,
          role: response.data.role,
          
          company: response.data.company || null,
        };
        setUser(newUser);
        localStorage.setItem("user", JSON.stringify(newUser));
      }

      navigate("/home");
    } catch (error) {
      if (error.response && error.response.data?.detail) {
        setErrorMessage(error.response.data.detail);
      } else if (error.response && error.response.data?.error) {
        setErrorMessage(error.response.data.error);
      } else {
        setErrorMessage("Giriş sırasında bir hata oluştu. Bilgileri kontrol edin.");
      }
      console.error(error);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <div className="w-full max-w-md p-6 sm:p-8 bg-white shadow-2xl rounded-2xl border-t-8 border-accent transform transition duration-500">
        <h2 className="text-3xl font-extrabold text-center text-primary mb-6 tracking-tight">
          {mode === "bireysel"
            ? "Bireysel Giriş"
            : mode === "firma"
            ? "Firma Girişi"
            : "Personel Girişi"}
        </h2>

        {/* Mod Seçim Butonları (Responsive) */}
        <div className="flex justify-center flex-wrap gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("bireysel");
              setFormData({ email: "", password: "", companyName: "", passwordCompany: "" });
              setErrorMessage("");
            }}
            className={`flex-1 px-4 py-2 font-semibold rounded-lg transition duration-150 text-sm sm:text-base ${
              mode === "bireysel" ? "bg-primary text-white shadow-md" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Bireysel
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("firma");
              setFormData({ email: "", password: "", companyName: "", passwordCompany: "" });
              setErrorMessage("");
            }}
            className={`flex-1 px-4 py-2 font-semibold rounded-lg transition duration-150 text-sm sm:text-base ${
              mode === "firma" ? "bg-primary text-white shadow-md" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Firma
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("companyUser");
              setFormData({ email: "", password: "", companyName: "", passwordCompany: "" });
              setErrorMessage("");
            }}
            className={`flex-1 px-4 py-2 font-semibold rounded-lg transition duration-150 text-sm sm:text-base ${
              mode === "companyUser" ? "bg-primary text-white shadow-md" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Personel
          </button>
        </div>

        {errorMessage && (
            <p className="text-red-700 text-center font-semibold mb-4 bg-red-100 p-2 rounded-lg border border-red-300">
                {errorMessage}
            </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {(mode === "bireysel" || mode === "companyUser") && (
            <>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  E-posta Adresi
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="örnek@bilsoft.com"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Şifre
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Şifrenizi Girin"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
                />
              </div>
            </>
          )}

          {mode === "firma" && (
            <>
              <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">
                  Firma Adı
                </label>
                <input
                  type="text"
                  id="companyName"
                  name="companyName"
                  placeholder="Bilsoft A.Ş."
                  required
                  value={formData.companyName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
                />
              </div>
              <div>
                <label htmlFor="passwordCompany" className="block text-sm font-medium text-gray-700 mb-1">
                  Şifre
                </label>
                <input
                  type="password"
                  id="passwordCompany"
                  name="passwordCompany"
                  placeholder="Şifrenizi Girin"
                  required
                  value={formData.passwordCompany}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent focus:border-accent transition duration-150"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 mt-8 text-lg font-semibold text-white rounded-lg shadow-md transition duration-200 ease-in-out flex items-center justify-center space-x-2 ${isSubmitting ? 'bg-accent/70 cursor-not-allowed' : 'bg-accent hover:bg-red-700'}`}
          >
                {isSubmitting ? (
                    <>
                        <ArrowPathIcon className="animate-spin h-5 w-5" />
                        <span>Giriş Yapılıyor...</span>
                    </>
                ) : (
                    <span>Giriş Yap</span>
                )}
          </button>
        </form>

        {/* Google ile giriş sadece bireysel */}
        {mode === "bireysel" && (
          <div className="mt-4 text-center">
            <div className="relative flex justify-center items-center my-6">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative bg-white px-3 text-sm text-gray-500">
                    VEYA
                </div>
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className={`w-full py-3 flex items-center justify-center bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-100 transition duration-150 shadow-sm ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              <FcGoogle className="mr-3 text-xl" /> Google ile Giriş Yap
            </button>
          </div>
        )}

        <div className="mt-8 text-center text-sm border-t pt-4">
            <Link
    to="/forgot-password"
    className="font-medium text-primary hover:text-accent transition duration-150"
  >
    Şifremi Unuttum
  </Link>
          <p className="mt-3 text-gray-600">
            Hesabın yok mu?
            <a href="/register" className="font-medium text-accent hover:text-primary ml-1 transition duration-150">
              Hemen Kayıt Ol
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;