import { Award, Heart, Leaf, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="grid gap-8 lg:grid-cols-2 items-center">
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-600">
            Our Story
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            Tradition Meets Modern Hospitality at SaffronPlate
          </h1>
          <p className="text-slate-600 leading-relaxed">
            Founded in Bengaluru, SaffronPlate blends time-honoured Indian culinary craftsmanship with
            seamless modern dining technology. Every dish is prepared to order from hand-roasted
            spices, farm-fresh dairy, and responsibly sourced produce.
          </p>
          <p className="text-slate-600 leading-relaxed">
            Behind the scenes, our integrated Restaurant Management System connects our dining floor,
            kitchen display stations, inventory recipes, and billing counters in real time—ensuring
            your meal arrives hot, accurate, and memorable.
          </p>
          <div className="pt-2">
            <Link
              to="/reservations"
              className="inline-block rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 transition"
            >
              Reserve Your Table
            </Link>
          </div>
        </div>
        <img
          src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop"
          alt="SaffronPlate Kitchen & Dining"
          className="h-80 w-full rounded-3xl object-cover shadow-lg"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Leaf, title: 'Farm-Fresh Sourcing', desc: 'Daily morning deliveries from verified local suppliers.' },
          { icon: Award, title: 'Master Chefs', desc: 'Led by Executive Chef Vikram Kapoor with 15+ years experience.' },
          { icon: Users, title: 'Warm Service', desc: 'Dedicated stewards and cozy indoor, patio & VIP seating.' },
          { icon: Heart, title: '100% Hygiene', desc: 'Strict kitchen SOPs and traceable ingredient batches.' },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{card.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

