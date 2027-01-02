import React, { useState } from "react";
import { getApiErrorMessage, support } from "../../services/api";

export default function ContactForm({ idPrefix = "contact" }) {
  const [contactForm, setContactForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [contactStatus, setContactStatus] = useState("idle");
  const [contactError, setContactError] = useState("");

  const handleContactSubmit = async (event) => {
    event.preventDefault();
    const name = contactForm.name.trim();
    const email = contactForm.email.trim();
    const phone = contactForm.phone.trim();
    const message = contactForm.message.trim();
    if (!name || !email || !message) {
      setContactError("Name, email, and a message are required.");
      setContactStatus("idle");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setContactError("Enter a valid email address.");
      setContactStatus("idle");
      return;
    }
    setContactStatus("sending");
    setContactError("");
    try {
      await support.feedbackCreate({
        topic: "general",
        name,
        email,
        message: phone ? `${message}\n\nPhone: ${phone}` : message,
      });
      setContactForm({ name: "", phone: "", email: "", message: "" });
      setContactStatus("sent");
    } catch (err) {
      setContactStatus("idle");
      setContactError(getApiErrorMessage(err));
    }
  };

  return (
    <form
      onSubmit={handleContactSubmit}
      className="bg-white p-8 rounded-3xl border border-[#E4D4E6] shadow-md shadow-purple-900/10 flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-name`} className="text-xs font-bold text-gray-600">Full name</label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          placeholder="Your name"
          value={contactForm.name}
          onChange={(event) => setContactForm((current) => ({ ...current, name: event.target.value }))}
          className="p-3.5 rounded-xl border border-gray-200 outline-none focus:border-[#843A7F] text-sm bg-[#FAF8FB]"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-phone`} className="text-xs font-bold text-gray-600">Phone number</label>
        <input
          id={`${idPrefix}-phone`}
          type="tel"
          placeholder="Phone number"
          value={contactForm.phone}
          onChange={(event) => setContactForm((current) => ({ ...current, phone: event.target.value }))}
          className="p-3.5 rounded-xl border border-gray-200 outline-none focus:border-[#843A7F] text-sm bg-[#FAF8FB]"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-email`} className="text-xs font-bold text-gray-600">Email address</label>
        <input
          id={`${idPrefix}-email`}
          type="email"
          placeholder="you@example.com"
          value={contactForm.email}
          onChange={(event) => setContactForm((current) => ({ ...current, email: event.target.value }))}
          className="p-3.5 rounded-xl border border-gray-200 outline-none focus:border-[#843A7F] text-sm bg-[#FAF8FB]"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-message`} className="text-xs font-bold text-gray-600">Message</label>
        <textarea
          id={`${idPrefix}-message`}
          rows="4"
          placeholder="How can we help you?"
          value={contactForm.message}
          onChange={(event) => setContactForm((current) => ({ ...current, message: event.target.value }))}
          className="p-3.5 rounded-xl border border-gray-200 outline-none focus:border-[#843A7F] text-sm bg-[#FAF8FB] resize-none"
        />
      </div>
      {contactError ? <p className="text-sm text-red-600">{contactError}</p> : null}
      {contactStatus === "sent" ? (
        <p className="text-sm text-[#843A7F]">Message sent. We will reply by email.</p>
      ) : null}
      <button
        type="submit"
        disabled={contactStatus === "sending"}
        className="mt-2 w-full rounded-xl bg-[#843A7F] text-white font-bold py-4 hover:bg-[#6f3069] transition text-sm disabled:opacity-60"
      >
        {contactStatus === "sending" ? "Sending..." : "Submit message"}
      </button>
    </form>
  );
}
