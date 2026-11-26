import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency, resolveImageUrl, FALLBACK_FOOD_IMG } from '../../utils/format';

export default function CartPage() {
  const { items, subtotal, updateQuantity, updateInstructions, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const gst = subtotal * 0.05;
  const total = subtotal + gst;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <ShoppingCart className="mx-auto h-14 w-14 text-slate-300" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Add some delicious dishes from our menu to get started.
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 transition"
        >
          Browse Menu <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Your Order Cart</h1>
        <button onClick={clearCart} className="text-xs font-bold text-rose-600 hover:underline">
          Clear Cart
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <img
                src={resolveImageUrl(item.image)}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_FOOD_IMG;
                }}
                alt={item.name}
                className="h-24 w-24 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{item.name}</h3>
                    <p className="text-xs font-semibold text-orange-600">
                      {formatCurrency(item.price)} each
                    </p>
                  </div>
                  <button
                    onClick={() => removeFromCart(item._id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <input
                  type="text"
                  value={item.specialInstructions || ''}
                  onChange={(e) => updateInstructions(item._id, e.target.value)}
                  placeholder="Special instructions (e.g. extra butter, mild spice)..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1">
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="rounded p-1 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="rounded p-1 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="font-extrabold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Bill Summary</h2>
          <div className="space-y-2 border-y border-slate-100 py-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST (5%)</span>
              <span>{formatCurrency(gst)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-extrabold text-slate-900">
              <span>Estimated Total</span>
              <span className="text-orange-600">{formatCurrency(total)}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600 transition"
          >
            Proceed to Checkout <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

