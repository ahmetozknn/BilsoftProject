/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#003B95",   // Ana mavi renk
        accent: "#F48220",    // Turuncu vurgu rengi
      },


    },
  },
  plugins: [],
}
