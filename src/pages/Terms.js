import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import PublicHeader from "../components/layout/PublicHeader";
import { copyrightLine } from "../constants/brand";

export default function Terms() {
  useEffect(() => {
    document.title = "Terms of Use - AfriVate";
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F0122] font-montserrat">
      <PublicHeader />

      <main className="max-w-3xl mx-auto px-4 pt-28 pb-12">
        <h1 className="text-3xl md:text-4xl font-extrabold text-[#8D4087] mb-2">Terms of Use</h1>
        <p className="text-sm text-gray-600 mb-8">Effective date: 14 December 2026</p>

        <section className="mb-8 space-y-3 text-gray-700 leading-relaxed">
          <p>
            These terms are the agreement between you and AfriVate Technologies Limited
            (RC: 9210092) for use of the AfriVate website and volunteer platform. By creating
            an account or using the site, you agree to them and to the Privacy Policy.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">1. Who can join</h2>
          <p className="text-gray-700 leading-relaxed">
            You must be 18 or older. You must give a real email address and keep your login
            to yourself. One person, one account. We may refuse or close an account that
            breaks these terms.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">2. What the platform is</h2>
          <p className="text-gray-700 leading-relaxed">
            AfriVate connects volunteers with organisations that post opportunities. A listing
            is an invitation from that organisation, not a job offer or a contract with
            AfriVate. We do not employ volunteers, and we do not guarantee that an application
            will be accepted.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">3. Organisations</h2>
          <p className="text-gray-700 leading-relaxed">
            If you post opportunities, you are responsible for the description, for how you
            treat applicants, and for any work you ask them to do. Do not post misleading
            roles, ask for money to apply, or collect personal documents you do not need.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">4. Acceptable use</h2>
          <p className="text-gray-700 leading-relaxed">
            Do not break the law, harass anyone, upload malware, scrape the site in a way that
            degrades it, or pretend to be another person or organisation. We may remove content
            and suspend accounts that do this.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">5. Your data</h2>
          <p className="text-gray-700 leading-relaxed">
            The Privacy Policy explains what we collect. From your settings you can download a
            copy of your account data and you can delete your account. Deleting an account that
            still owns an organisation is blocked until that organisation is removed.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">6. Payments</h2>
          <p className="text-gray-700 leading-relaxed">
            The volunteer platform does not charge you to create an account or to apply.
            Pages that describe an older payments product are information only. AfriVate will
            not take a payment until the price, the renewal, and how to cancel are shown
            before you pay.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">7. Liability</h2>
          <p className="text-gray-700 leading-relaxed">
            The site is provided as it is. We work to keep it available and accurate, and we
            do not promise that it will be uninterrupted. AfriVate is not liable for the
            conduct of a volunteer or an organisation, or for a loss that comes from relying
            on a listing. Nothing here limits liability that Nigerian law does not allow us
            to limit.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#8D4087] mb-3">8. Law and contact</h2>
          <p className="text-gray-700 leading-relaxed">
            These terms are governed by the laws of the Federal Republic of Nigeria. Questions:
            info@afrivate.africa.
          </p>
        </section>
      </main>

      <footer className="bg-white border-t border-gray-100 py-6">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <nav className="flex gap-4 text-xs text-[#8D4087] font-semibold">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Use</Link>
          </nav>
          <p className="text-[10px] md:text-xs text-[#8D4087]">{copyrightLine()}</p>
        </div>
      </footer>
    </div>
  );
}
