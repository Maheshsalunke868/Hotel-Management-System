import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, Clock, ShoppingBag, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate, resolveImageUrl, FALLBACK_FOOD_IMG } from '../../utils/format';

export default function FoodDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [food, setFood] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [instructions, setInstructions] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/foods/${id}`);
      setFood(res.data.data.food);
      setReviews(res.data.data.reviews || []);
    } catch {
      toast.error('Food item not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post(`/foods/${id}/reviews`, { rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading dish details..." />;
  if (!food) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link to="/menu" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600">
        <ArrowLeft className="h-4 w-4" /> Back to Menu
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
          <img
            src={resolveImageUrl(food.image)}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_FOOD_IMG;
            }}
            alt={food.name}
            className="h-80 w-full object-cover sm:h-96"
          />
        </div>

        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600">
              {food.category?.name}
            </span>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                food.isVeg ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {food.isVeg ? 'Pure Veg' : 'Non-Veg'}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-900">{food.name}</h1>
          <p className="text-slate-600 leading-relaxed">{food.description}</p>

          <div className="flex items-center gap-6 text-sm">
            <span className="text-2xl font-extrabold text-orange-600">{formatCurrency(food.price)}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {food.averageRating || 'No ratings'} ({food.totalReviews} reviews)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-4 w-4" /> {food.preparationTime} mins
            </span>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Special Cooking Instructions (optional)
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Extra spicy, no onion..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="1"
                max="20"
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-sm font-bold"
              />
              <button
                onClick={() => {
                  addToCart(food, qty, instructions);
                  toast.success(`Added ${qty} × ${food.name} to cart`);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600 transition"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart — {formatCurrency(food.price * qty)}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="grid gap-8 border-t border-slate-200 pt-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Guest Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">Be the first to review this dish!</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{rev.customer?.name || 'Guest'}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-slate-600">{rev.comment}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{formatDate(rev.createdAt)}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> Verified Order
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 h-fit">
          <h3 className="text-lg font-bold text-slate-900">Write a Review</h3>
          {user ? (
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Rating</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Comment</label>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the dish tasted..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              Please{' '}
              <Link to="/login" className="font-bold text-orange-600 hover:underline">
                sign in
              </Link>{' '}
              to rate and review this dish.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

