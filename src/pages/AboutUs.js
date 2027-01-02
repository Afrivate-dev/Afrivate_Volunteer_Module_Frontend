import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';

export default function AboutUs() {
  useEffect(() => {
    document.title = 'About us - AfriVate';
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F0122] font-montserrat">
      <PublicHeader />

      <main className="max-w-4xl mx-auto px-4 pt-28 pb-12">
        {/* Hero */}
        <section className="text-center mb-16">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#8D4087] mb-4">
            About AfriVate
          </h1>
          <p className="text-xl text-[#8D4087] font-semibold mb-4">
            Elevating life in Africa through innovation, opportunity, and technology
          </p>
          <p className="text-gray-700 max-w-2xl mx-auto">
            AfriVate is a technology organisation building the future of skills-based volunteering across Africa. We connect talented Africans with meaningful opportunities to grow, contribute, and thrive.
          </p>
        </section>

        {/* What We Do */}
        <section className="mb-16">
          <h2 className="text-2xl font-extrabold text-[#8D4087] mb-6">What We Do</h2>
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E9E9E9] shadow-sm">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Connect Talent with Opportunity</h3>
              <p className="text-gray-600">We operate a platform that connects African volunteers with organisations seeking skills and impact. We curate volunteering opportunities from verified partners across tech, non-profits, and enterprises.</p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#E9E9E9] shadow-sm">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Enable Career Growth</h3>
              <p className="text-gray-600">We help Africans gain real-world experience, build portfolios, and access opportunities that value impact over borders. Our focus is on outcomes: professional growth, network expansion, and measurable impact.</p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#E9E9E9] shadow-sm">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Power organisations with impact</h3>
              <p className="text-gray-600">We help organisations discover, vet, and onboard skilled volunteers. Organisations can post opportunities, receive applications, and build teams that drive real change across the continent.</p>
            </div>
          </div>
        </section>

        {/* How We Do It */}
        <section className="mb-16">
          <h2 className="text-2xl font-extrabold text-[#8D4087] mb-6">How We Do It</h2>
          <div className="space-y-6">
            <div className="bg-[#8D40871A] rounded-2xl p-6 border border-[#8D4087]/20">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Verification & Trust</h3>
              <p className="text-gray-700">We verify every partner organisation to ensure opportunities are legitimate and valuable. Volunteers can trust that they&apos;re engaging with real projects and reputable organisations.</p>
            </div>
            <div className="bg-[#8D40871A] rounded-2xl p-6 border border-[#8D4087]/20">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Curation & Matching</h3>
              <p className="text-gray-700">We curate opportunities from TechCabal, MSME Africa, and other trusted sources. Our platform helps volunteers discover roles aligned with their skills and goals.</p>
            </div>
            <div className="bg-[#8D40871A] rounded-2xl p-6 border border-[#8D4087]/20">
              <h3 className="font-bold text-lg text-[#8D4087] mb-2">Community & Support</h3>
              <p className="text-gray-700">We foster a community of change-makers and innovators. From profile creation to application and beyond, we provide the tools and support needed for both volunteers and organisations to succeed.</p>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="text-center max-w-xl mx-auto mb-16 px-4">
          <p className="text-gray-600 text-sm leading-relaxed">
            AfriVate is growing with volunteers and organisations across Africa. We publish counts only when they come from live activity.
          </p>
        </section>

        {/* CTA */}
        <section className="text-center bg-gradient-to-br from-[#8500DE] via-[#8D4087] to-[#1F0133] rounded-2xl p-10 text-white">
          <p className="text-xl md:text-2xl font-extrabold mb-4">Ready to Start Your Journey?</p>
          <p className="mb-6">Join a growing community of change-makers and innovators across Africa. Your next opportunity is just a click away.</p>
          <Link to="/signup">
            <button className="bg-white text-[#8D4087] font-bold py-3 px-8 rounded-xl hover:bg-purple-50 transition">
              Create Account
            </button>
          </Link>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

