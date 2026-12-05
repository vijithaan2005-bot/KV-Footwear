import { Link } from 'react-router-dom';
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import Logo from '../ui/Logo';

const col = 'mb-4 font-display text-lg font-semibold text-gold';
const link = 'block py-1 text-sm text-beige/70 transition hover:text-gold';

export default function Footer() {
  return (
    <footer className="relative z-20 mt-24 border-t border-white/10 bg-choc-900/80 backdrop-blur">
      <div className="section grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo size="lg" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-beige/70">Premium footwear that blends comfort, quality and modern fashion. Walk Bold. Walk Different. Walk with KV.</p>
          <div className="mt-6 flex gap-3">
            {[[FaInstagram, 'Instagram', 'https://instagram.com'], [FaFacebookF, 'Facebook', 'https://facebook.com'], [FaXTwitter, 'X', 'https://x.com'], [FaYoutube, 'YouTube', 'https://youtube.com']].map(([Icon, label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-choc-900"><Icon /></a>
            ))}
          </div>
        </div>
        <div>
          <h4 className={col}>Quick Links</h4>
          <Link className={link} to="/">Home</Link><Link className={link} to="/about">About Us</Link>
          <Link className={link} to="/wishlist">Wishlist</Link><Link className={link} to="/cart">Cart</Link><Link className={link} to="/orders">My Orders</Link>
        </div>
        <div>
          <h4 className={col}>Shop</h4>
          <Link className={link} to="/men">Men's Collection</Link><Link className={link} to="/women">Women's Collection</Link>
        </div>
        <div>
          <h4 className={col}>Support</h4>
          <Link className={link} to="/contact">Customer Support</Link><Link className={link} to="/privacy">Privacy Policy</Link><Link className={link} to="/terms">Terms &amp; Conditions</Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-beige/50">
        <p>© {new Date().getFullYear()} KV Footwear. All rights reserved.</p>
        <p className="mt-1">3D shoe model “MaterialsVariantsShoe” by Wayfair, licensed <a className="underline hover:text-gold" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · <a className="underline hover:text-gold" href="https://github.com/KhronosGroup/glTF-Sample-Models/tree/main/2.0/MaterialsVariantsShoe" target="_blank" rel="noreferrer">source</a></p>
      </div>
    </footer>
  );
}
