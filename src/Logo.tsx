import { Link } from 'react-router-dom'

export default function Logo({ size = 40 }: { size?: number }) {
  return (
    <Link to="/" className="logo" aria-label="Gantian, ke beranda">
      <img src="/favicon.svg" width={size} height={size} alt="" />
    </Link>
  )
}
