import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Clock, Utensils, CalendarCheck, ShieldCheck, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { formatCurrency, resolveImageUrl, FALLBACK_FOOD_IMG } from '../../utils/format';

export default function HomePage() {
  const { addToCart } = useCart();
  const [featuredFoods, setFeaturedFoods] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [fRes, cRes] = await Promise.all([
          api.get('/foods', { params: { featured: true, isAvailable: true, limit: 6 } }),
          api.get('/categories', { params: { activeOnly: true } }),
        ]);
        setFeaturedFoods(fRes.data.data || []);
        setCategories(cRes.data.data || []);
      } catch {
        // Silent fallback on landing page if backend is starting
      }
    };
    load();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0f172a] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-orange-400">
              Authentic Culinary Experience
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-tight">
              Crafted Fresh, <span className="text-orange-500">Served With Warmth</span>
            </h1>
            <p className="max-w-xl text-base text-slate-300 sm:text-lg">
              Explore our curated menu of tandoori platters, slow-cooked dum biryanis, and artisan
              desserts. Order online for dine-in, takeaway, or doorstep delivery—or reserve your
              favourite table in seconds.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/30 hover:bg-orange-600 transition"
              >
                Explore Food Menu
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/reservations"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3.5 text-sm font-bold text-white hover:bg-slate-800 transition"
              >
                <CalendarCheck className="h-4 w-4 text-orange-400" />
                Book a Table
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-slate-800 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&auto=format&fit=crop"
                alt="SaffronPlate Dining Hall"
                className="h-80 w-full object-cover sm:h-96"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="border-b border-slate-100 bg-slate-50 py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 rounded-2xl bg-white p-5 border border-slate-200/80">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Utensils className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Chef-Crafted Recipes</h3>
              <p className="mt-1 text-xs text-slate-500">
                Fresh ingredients sourced daily from trusted local farms and spice traders.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-2xl bg-white p-5 border border-slate-200/80">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Live Order Tracking</h3>
              <p className="mt-1 text-xs text-slate-500">
                Real-time Socket.IO updates straight from our kitchen display to your screen.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-2xl bg-white p-5 border border-slate-200/80">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Instant Table Booking</h3>
              <p className="mt-1 text-xs text-slate-500">
                Conflict-free reservation slots with instant confirmation for your group.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-slate-900">Browse by Category</h2>
            <Link to="/menu" className="text-sm font-bold text-orange-600 hover:underline">
              Full Menu →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => (
              <Link
                key={c._id}
                to={`/menu?category=${c._id}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-center hover:border-orange-400 hover:shadow-md transition"
              >
                <p className="font-bold text-slate-900 text-sm">{c.name}</p>
                <p className="mt-1 text-xs font-semibold text-orange-600">{c.foodCount} dishes</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Dishes */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Chef’s Featured Dishes</h2>
            <p className="text-sm text-slate-500">Our highest-rated guest favourites</p>
          </div>
          <Link to="/menu" className="text-sm font-bold text-orange-600 hover:underline">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredFoods.map((food) => (
            <div
              key={food._id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-lg transition"
            >
              <Link to={`/menu/${food._id}`} className="block relative h-48 overflow-hidden bg-slate-100">
                <img
                  src={resolveImageUrl(food.image)}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_FOOD_IMG;
                  }}
                  alt={food.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span
                  className={`absolute left-3 top-3 rounded-lg px-2.5 py-0.5 text-[11px] font-bold text-white ${
                    food.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  {food.isVeg ? 'VEG' : 'NON-VEG'}
                </span>
              </Link>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/menu/${food._id}`} className="font-bold text-slate-900 hover:text-orange-600">
                    {food.name}
                  </Link>
                  <span className="font-extrabold text-orange-600">{formatCurrency(food.price)}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{food.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {food.averageRating || '4.5'} ({food.totalReviews || 0})
                  </span>
                  <button
                    onClick={() => {
                      addToCart(food, 1);
                      toast.success(`${food.name} added to cart`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600 transition"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

