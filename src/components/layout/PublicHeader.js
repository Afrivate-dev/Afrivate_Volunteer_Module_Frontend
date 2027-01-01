import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logoImg from "../../Assets/AfriVate_logo_long_white_on_navy.png";

export default function PublicHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[min(1100px,94%)] font-montserrat">
        <div className="flex items-center justify-between rounded-full bg-white px-5 py-3 md:py-4 shadow-[0_4px_24px_rgba(132,58,127,0.12)] border border-gray-100">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoImg} alt="AfriVate Logo" className="h-8 md:h-9 lg:h-10 w-auto object-contain" />
          </Link>
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-[#843A7F]">
            <Link to="/available-opportunities" className="hover:opacity-75 transition-all">Volunteering</Link>
            <Link to="/contact" className="hover:opacity-75 transition-all">Contact us</Link>
            <Link to="/about" className="hover:opacity-75 transition-all">About us</Link>
          </nav>
          <div className="hidden lg:flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-[#843A7F] hover:opacity-75 transition">
              Log in
            </Link>
            <Link to="/signup">
              <button className="bg-[#843A7F] text-white py-2.5 px-6 rounded-full text-sm font-semibold hover:bg-[#6f3069] transition shadow-[0_4px_14px_rgba(132,58,127,0.15)]">
                Sign up
              </button>
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 text-[#843A7F] hover:bg-[#843A7F]/10 rounded-full transition"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-40"
          onClick={() => setIsMenuOpen(false)}
        />
      )}
      <div
        className={`lg:hidden fixed top-0 right-0 h-full w-[310px] max-w-[85vw] bg-white border-l border-gray-100 shadow-2xl z-50 transform transition-transform duration-300 ease-out flex flex-col justify-between p-6 ${
          isMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-gray-100 pb-6 pt-4">
            <img src={logoImg} alt="AfriVate Logo" className="h-8 w-auto object-contain" />
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className="p-1.5 rounded-full bg-[#F4E0F1] text-[#843A7F]"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>
          <nav className="flex flex-col gap-2 mt-8 text-sm font-semibold text-gray-800">
            <Link to="/available-opportunities" onClick={() => setIsMenuOpen(false)} className="py-3 px-4 rounded-xl hover:bg-[#843A7F]/10">
              Volunteering
            </Link>
            <Link to="/contact" onClick={() => setIsMenuOpen(false)} className="py-3 px-4 rounded-xl hover:bg-[#843A7F]/10">
              Contact us
            </Link>
            <Link to="/about" onClick={() => setIsMenuOpen(false)} className="py-3 px-4 rounded-xl hover:bg-[#843A7F]/10">
              About us
            </Link>
            <Link to="/login" onClick={() => setIsMenuOpen(false)} className="py-3 px-4 rounded-xl hover:bg-[#843A7F]/10">
              Log in
            </Link>
          </nav>
        </div>
        <Link
          to="/signup"
          onClick={() => setIsMenuOpen(false)}
          className="w-full text-center py-3.5 rounded-full bg-[#843A7F] text-white font-bold"
        >
          Sign up
        </Link>
      </div>
    </>
  );
}
