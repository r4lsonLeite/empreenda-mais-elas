/** @type {import('tailwindcss').Config} */
// Identidade visual derivada do cartaz "O sucesso é construído juntas":
// tinta marrom-escura, fundo creme, terracota como cor de ação e sálvia como apoio.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        tinta: { DEFAULT: '#2B1E17', suave: '#5C4A40', fraca: '#8A786D' },
        creme: { DEFAULT: '#FAF7F2', escuro: '#F1EADF' },
        terracota: { DEFAULT: '#AB332A', escuro: '#8A231C', claro: '#FBE3DF' },
        salvia: { DEFAULT: '#5E7D6B', escuro: '#3F5A4A', claro: '#E3ECE5' },
        areia: '#E8DCCB',
      },
      fontFamily: {
        display: ['Montserrat', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { cartao: '0 1px 2px rgba(43,30,23,.06), 0 4px 16px rgba(43,30,23,.05)' },
    },
  },
  plugins: [],
}
