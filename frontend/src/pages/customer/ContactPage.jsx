import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Thank you! Your inquiry has been received by our hospitality team.');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-extrabold text-slate-900">Contact SaffronPlate</h1>
        <p className="mt-2 text-sm text-slate-500">
          Have questions about private dining, catering, allergies, or reservations? Reach out to us.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-4 rounded-3xl bg-[#0f172a] p-8 text-white">
          <h2 className="text-xl font-bold">Visit or Call Us</h2>
          <div className="space-y-4 pt-3 text-sm text-slate-300">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-orange-400 shrink-0" />
              <span>101 Saffron Tower, MG Road, Bengaluru, Karnataka - 560001</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-orange-400 shrink-0" />
              <span>+91 80 4123 9876</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-orange-400 shrink-0" />
              <span>hello@saffronplate.com</span>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-orange-400 shrink-0" />
              <span>Open Daily: 11:00 AM – 11:00 PM (Weekends from 10:00 AM)</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-8 shadow-xs space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Your Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Message</label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 transition"
          >
            <Send className="h-4 w-4" />
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}

