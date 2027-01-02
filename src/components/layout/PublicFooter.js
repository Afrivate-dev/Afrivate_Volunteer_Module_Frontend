import React from "react";
import { Link } from "react-router-dom";
import logoImg from "../../Assets/AfriVate_logo_long_white_on_navy.png";
import { copyrightLine } from "../../constants/brand";

export default function PublicFooter() {
  return (
    <footer className="bg-white border-t border-gray-100 font-montserrat w-full">
      <div className="mx-auto w-[min(1100px,94%)] py-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <Link to="/" className="flex items-center">
          <img src={logoImg} alt="AfriVate Logo" className="h-8 md:h-9 w-auto object-contain" />
        </Link>
        <nav className="flex items-center gap-6 sm:gap-8 text-sm font-semibold text-gray-500 flex-wrap justify-center">
          <Link to="/" className="hover:text-[#843A7F] transition">
            Home
          </Link>
          <Link to="/about" className="hover:text-[#843A7F] transition">
            About us
          </Link>
          <Link to="/contact" className="hover:text-[#843A7F] transition">
            Contact us
          </Link>
          <Link to="/privacy" className="hover:text-[#843A7F] transition">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[#843A7F] transition">
            Terms of Use
          </Link>
        </nav>
      </div>
      <div className="mx-auto w-[min(1100px,94%)] border-t border-gray-50 py-8 flex items-center justify-center text-xs text-gray-800">
        <span>{copyrightLine()}</span>
      </div>
    </footer>
  );
}
