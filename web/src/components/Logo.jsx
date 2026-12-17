import { Link } from 'react-router-dom'
import logo from '../assets/logo-icon.png'

export default function Logo({ para = '/', compacto = false, className = '' }) {
  return (
    <Link to={para} className={`flex items-center gap-2.5 ${className}`} aria-label="Empreenda Mais Elas – início">
      <img src={logo} alt="" className={compacto ? 'h-8 w-8' : 'h-10 w-10'} />
      <span className={`hidden font-display min-[400px]:inline font-extrabold uppercase leading-[0.9] tracking-tight ${compacto ? 'text-[13px]' : 'text-[15px]'}`}>
        Empreenda<br />Mais Elas
      </span>
    </Link>
  )
}
