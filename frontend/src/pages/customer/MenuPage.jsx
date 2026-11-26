import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Star, Clock, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, resolveImageUrl, FALLBACK_FOOD_IMG } from '../../utils/format';

export default function MenuPage() {
  const { addToCart } = useCart();
  const [searchParams] = useSearchParams();
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [vegFilter, setVegFilter] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/categories', { params: { activeOnly: true } }).then((res) => {
      setCategories(res.data.data || []);
    });
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/foods', {
          params: {
            page,
            limit: 9,
            isAvailable: true,
            search: search || undefined,
            category: category || undefined,
            isVeg: vegFilter || undefined,
            sort: sort || undefined,
          },
        });
        setFoods(res.data.data || []);
        setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
      } catch {
        toast.error('Failed to load food menu');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, search, category, vegFilter, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Our Food Menu</h1>
        <p className="text-sm text-slate-500">Freshly prepared dishes available for dine-in, takeaway, and delivery.</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search dishes..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={vegFilter}
          onChange={(e) => {
            setPage(1);
            setVegFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        >
          <option value="">Veg & Non-Veg</option>
          <option value="true">Pure Veg Only</option>
          <option value="false">Non-Veg Only</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        >
          <option value="">Sort: Default</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading dishes..." />
      ) : foods.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500">
          No dishes match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {foods.map((food) => (
            <div
              key={food._id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-lg transition"
            >
              <Link to={`/menu/${food._id}`} className="block relative h-48 bg-slate-100">
                <img
                  src={resolveImageUrl(food.image)}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_FOOD_IMG;
                  }}
                  alt={food.name}
                  className="h-full w-full object-cover"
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
                <p className="text-xs font-semibold text-orange-600">{food.category?.name}</p>
                <div className="mt-0.5 flex items-start justify-between gap-2">
                  <Link to={`/menu/${food._id}`} className="font-bold text-slate-900 hover:text-orange-600">
                    {food.name}
                  </Link>
                  <span className="font-extrabold text-slate-900">{formatCurrency(food.price)}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{food.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {food.averageRating || 'New'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {food.preparationTime}m
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      addToCart(food, 1);
                      toast.success(`${food.name} added to cart`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600 transition"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPageChange={setPage} />
    </div>
  );
}

