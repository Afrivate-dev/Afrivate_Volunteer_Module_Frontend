import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '../Assets/AfriVate_logo_long_white_on_navy.png';
import { CONTACT_EMAIL, SUPPORT_EMAIL, copyrightLine } from '../constants/brand';
import PublicHeader from '../components/layout/PublicHeader';
import ContactForm from '../components/common/ContactForm';

const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/afrivate_/',
  linkedin: 'https://www.linkedin.com/company/afrivate/',
  x: 'https://x.com/Afrivate_/',
};

export default function ContactUs() {
  useEffect(() => {
    document.title = 'Contact us - AfriVate';
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F0122] font-montserrat">
      <PublicHeader />

      <main className="max-w-2xl mx-auto px-4 pt-28 pb-16">
        <section className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#8D4087] mb-4">
            Get in Touch
          </h1>
          <p className="text-lg text-gray-700">
            AfriVate is elevating life in Africa through innovation, opportunity, and technology
          </p>
          <p className="mt-4 text-gray-600">
            Have questions about volunteering, partnerships, or how we can help you grow? We&apos;d love to hear from you.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-4">Send a message</h2>
          <ContactForm idPrefix="contact-page" />
        </section>

        <section className="bg-white rounded-2xl p-8 border border-[#E9E9E9] shadow-sm mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-4">Email Us</h2>
          <p className="text-gray-600 mb-4">
            For general enquiries, partnerships, or information, email {CONTACT_EMAIL}.
            For account or technical support, email {SUPPORT_EMAIL}.
          </p>
          <p className="text-[#8D4087] font-semibold mb-4 break-all">{CONTACT_EMAIL}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="inline-flex items-center gap-2 bg-[#8D4087] text-white font-bold py-3 px-6 rounded-xl hover:bg-[#5A0091] transition"
          >
            <i className="fa-solid fa-envelope"></i>
            Send Email
          </a>
        </section>

        <section className="bg-white rounded-2xl p-8 border border-[#E9E9E9] shadow-sm mb-12">
          <h2 className="text-xl font-bold text-[#8D4087] mb-6">Connect With Us</h2>
          <p className="text-gray-600 mb-6">
            Follow us on social media for the latest opportunities, success stories, and updates from the AfriVate community.
          </p>
          <div className="flex gap-6 justify-center">
            <a
              href={SOCIAL_LINKS.x}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter)"
              className="w-12 h-12 rounded-full bg-[#8D40871A] flex items-center justify-center text-[#8D4087] hover:bg-[#8D4087] hover:text-white transition"
            >
              <i className="fa-brands fa-x-twitter text-xl"></i>
            </a>
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="w-12 h-12 rounded-full bg-[#8D40871A] flex items-center justify-center text-[#8D4087] hover:bg-[#8D4087] hover:text-white transition"
            >
              <i className="fa-brands fa-linkedin-in text-xl"></i>
            </a>
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-12 h-12 rounded-full bg-[#8D40871A] flex items-center justify-center text-[#8D4087] hover:bg-[#8D4087] hover:text-white transition"
            >
              <i className="fa-brands fa-instagram text-xl"></i>
            </a>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#8D4087]/10 via-[#8500DE]/10 to-[#8D4087]/10 border border-[#8D4087]/20 p-6 mb-12">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#8D4087]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#8500DE]/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <p className="text-center text-[#8D4087] font-semibold relative z-10">
            We typically respond within 24–48 hours. For urgent matters, reach out on our social channels.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-[#f3f3f3] px-4 md:px-10 lg:px-[100px] py-6 mt-16">
        <div className="flex items-center justify-between max-w-6xl mx-auto flex-wrap gap-3">
          <div className="flex items-center">
            <img src={logoImg} alt="AfriVate Logo" className="h-7 md:h-8 w-auto object-contain" />
          </div>
          <nav className="flex gap-4 text-[#8D4087] text-xs font-extrabold">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Use</Link>
          </nav>
          <p className="text-[10px] md:text-xs text-[#8D4087] font-montserrat">{copyrightLine()}</p>
        </div>
      </footer>
    </div>
  );
}

